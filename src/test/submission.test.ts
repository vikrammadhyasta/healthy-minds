import { describe, expect, it } from "vitest";
import { emptyParticipantInfo, participantSessionSchema, type ParticipantSession } from "@/lib/participant-info";
import { emptyMentalHealthData } from "@/lib/mental-health";
import { DIGITAL_LITERACY_QUESTIONS, emptyDigitalLiteracyData } from "@/lib/digital-literacy";
import { emptyAppFeedbackData } from "@/lib/app-feedback";
import { getIncompleteRequiredSections, buildSurveyPayload } from "@/lib/submission";

const id = "HM-234567";

function completeSession(): ParticipantSession {
  const session = participantSessionSchema.parse({ participantInfo: emptyParticipantInfo(id) });
  Object.assign(session.participantInfo, {
    studyArea: "Kaup", age: "65", gender: "Female", maritalStatus: "Married",
    education: "Graduate", religion: "Hindu", employment: "Retired",
    monthlyHouseholdIncome: "25000", familyType: "Nuclear family",
    livingArrangement: "With family", healthInsurance: "Yes", medicalCondition: "No",
  });
  session.mentalHealthByParticipantId[id] = {
    ...emptyMentalHealthData(),
    gds15: Array.from({ length: 15 }, () => "No" as const),
    gad7: Array.from({ length: 7 }, () => 0),
    somatic: Array.from({ length: 8 }, () => 0),
  };
  const digital = emptyDigitalLiteracyData();
  digital.answers = DIGITAL_LITERACY_QUESTIONS.map((question) => ({ selected: [question.options[0] ?? "Yes"], other: "" }));
  session.digitalLiteracyByParticipantId[id] = digital;
  session.appFeedbackByParticipantId[id] = { ...emptyAppFeedbackData(), answers: Array.from({ length: 12 }, () => 5) };
  return session;
}

describe("Survey submission", () => {
  it("lists only required sections that still need answers and excludes Thinking and Memory", () => {
    const session = completeSession();
    session.appFeedbackByParticipantId[id]!.answers[0] = null;
    expect(getIncompleteRequiredSections(session)).toEqual(["app-feedback"]);
    session.participantInfo.age = "";
    expect(getIncompleteRequiredSections(session)).toEqual(["participant-info", "app-feedback"]);
  });

  it("blocks submission until all four required sections are complete", () => {
    expect(() => buildSurveyPayload(participantSessionSchema.parse({ participantInfo: emptyParticipantInfo(id) }))).toThrow("Required sections are incomplete");
  });

  it("assembles the six requested JSON fields with the supplied timestamp", () => {
    const payload = buildSurveyPayload(completeSession(), "2026-12-02T18:00:00.000Z");
    expect(Object.keys(payload)).toEqual(["participantId", "submittedAt", "consentAccepted", "language", "participantInfo", "mentalHealth", "digitalLiteracy", "appFeedback"]);
    expect(payload.participantId).toBe(id);
    expect(payload.consentAccepted).toBe(true);
    expect(payload.language).toBe("en");
    expect(payload.submittedAt).toBe("2026-12-02T18:00:00.000Z");
    expect(payload.participantInfo.age).toBe("65");
    expect(payload.mentalHealth.gad7).toHaveLength(7);
    expect(payload.digitalLiteracy.answers).toHaveLength(13);
    expect(payload.appFeedback.answers).toHaveLength(12);
  });
});
