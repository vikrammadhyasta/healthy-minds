import { describe, expect, it } from "vitest";
import { emptyParticipantInfo, participantSessionSchema } from "@/lib/participant-info";
import { emptyMentalHealthData } from "@/lib/mental-health";
import { emptyDigitalLiteracyData } from "@/lib/digital-literacy";
import { emptyAppFeedbackData } from "@/lib/app-feedback";
import { calculateStudyProgress } from "@/lib/study-progress";

const id = "HM-234567";
const draft = () => participantSessionSchema.parse({ participantInfo: emptyParticipantInfo(id) });

describe("Shared study progress", () => {
  it("counts the generated ID within 13 participant items, but excludes invalid numeric drafts", () => {
    const session = draft();
    session.participantInfo.age = "49";
    session.participantInfo.monthlyHouseholdIncome = "-1";
    expect(calculateStudyProgress(session).sections["participant-info"]).toEqual({ answered: 1, total: 13, remaining: 12, percentage: 8 });
    session.participantInfo.age = "50";
    session.participantInfo.monthlyHouseholdIncome = "0";
    expect(calculateStudyProgress(session).sections["participant-info"].answered).toBe(3);
  });

  it("counts all 30 mental health items including numeric zero, not null", () => {
    const session = draft();
    session.mentalHealthByParticipantId[id] = { gds15: Array.from({ length: 15 }, () => "No" as const), gad7: Array.from({ length: 7 }, () => 0), somatic: Array.from({ length: 8 }, () => 0) };
    expect(calculateStudyProgress(session).sections["mental-health"]).toEqual({ answered: 30, total: 30, remaining: 0, percentage: 100 });
    session.mentalHealthByParticipantId[id] = emptyMentalHealthData();
    expect(calculateStudyProgress(session).sections["mental-health"].answered).toBe(0);
  });

  it("never treats optional Thinking and Memory as 100% or adds it to the 68 active questions", () => {
    const progress = calculateStudyProgress(draft());
    expect(progress.sections["thinking-memory"]).toEqual({ answered: 0, total: 0, remaining: 0, percentage: 0 });
    expect(progress.overall.total).toBe(68);
  });

  it.each([2, 4])("counts digital multi-select Q%s once and requires non-empty Other text", (index) => {
    const session = draft();
    const data = emptyDigitalLiteracyData();
    session.digitalLiteracyByParticipantId[id] = data;
    data.answers[index] = { selected: index === 2 ? ["Family members", "Self-taught"] : ["Cost", "Language"], other: "" };
    expect(calculateStudyProgress(session).sections["digital-literacy"]).toEqual({ answered: 1, total: 13, remaining: 12, percentage: 8 });
    data.answers[index] = { selected: [index === 2 ? "Other (please specify)" : "Any other, specify"], other: "  " };
    expect(calculateStudyProgress(session).sections["digital-literacy"].answered).toBe(0);
    data.answers[index] = { selected: [index === 2 ? "Other (please specify)" : "Any other, specify"], other: "Neighbour" };
    expect(calculateStudyProgress(session).sections["digital-literacy"].answered).toBe(1);
  });

  it("counts exactly 12 feedback statements and updates progress when an answer is cleared", () => {
    const session = draft();
    const data = emptyAppFeedbackData();
    session.appFeedbackByParticipantId[id] = data;
    data.answers.fill(5);
    expect(calculateStudyProgress(session).sections["app-feedback"]).toEqual({ answered: 12, total: 12, remaining: 0, percentage: 100 });
    data.answers[0] = null;
    expect(calculateStudyProgress(session).sections["app-feedback"].answered).toBe(11);
  });

  it("rounds 17 of 68 to 25% and reports 51 remaining from only the active ID", () => {
    const session = draft();
    session.appFeedbackByParticipantId[id] = { answers: Array.from({ length: 12 }, () => 1) };
    session.mentalHealthByParticipantId[id] = { ...emptyMentalHealthData(), gds15: ["Yes", "No", "Yes", "No", ...Array.from({ length: 11 }, () => null)] };
    session.mentalHealthByParticipantId["HM-ABCDEF"] = { gds15: Array.from({ length: 15 }, () => "Yes" as const), gad7: Array.from({ length: 7 }, () => 3), somatic: Array.from({ length: 8 }, () => 4) };
    expect(calculateStudyProgress(session).overall).toEqual({ answered: 17, total: 68, remaining: 51, percentage: 25 });
    expect(calculateStudyProgress(participantSessionSchema.parse(JSON.parse(JSON.stringify(session)))).overall.answered).toBe(17);
  });
});