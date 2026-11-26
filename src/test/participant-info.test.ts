import { describe, expect, it } from "vitest";
import { emptyParticipantInfo, fieldError, generateParticipantId, isParticipantComplete, parseParticipantSession, PARTICIPANT_QUESTIONS, type ParticipantInfoData } from "@/lib/participant-info";

const filled: ParticipantInfoData = {
  participantId: "HM-K7R4P9", studyArea: "Alevoor", age: "50", gender: "Female", maritalStatus: "Married", education: "Graduate", religion: "Hindu", employment: "Retired", monthlyHouseholdIncome: "0", familyType: "Nuclear family", livingArrangement: "With family", healthInsurance: "Yes", medicalCondition: "No",
};

describe("Participant Information rules", () => {
  it("generates HM- plus six uppercase non-confusable characters", () => {
    const ids = Array.from({ length: 100 }, generateParticipantId);
    for (const id of ids) expect(id).toMatch(/^HM-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/);
    expect(new Set(ids).size).toBeGreaterThan(1);
  });

  it("uses exactly the 13 fields in the requested order", () => {
    expect(PARTICIPANT_QUESTIONS.map((q) => q.key)).toEqual(["participantId", "studyArea", "age", "gender", "maritalStatus", "education", "religion", "employment", "monthlyHouseholdIncome", "familyType", "livingArrangement", "healthInsurance", "medicalCondition"]);
  });

  const options = [
    ["studyArea", ["Alevoor", "Kadekar", "Kaup"]],
    ["gender", ["Male", "Female"]],
    ["maritalStatus", ["Married", "Widowed", "Divorced or Separated", "Single"]],
    ["education", ["No schooling", "Primary school", "High school", "Higher secondary", "Diploma", "Graduate", "Postgraduate or above"]],
    ["religion", ["Hindu", "Muslim", "Christian", "Other"]],
    ["employment", ["Employed", "Self-employed", "Homemaker", "Retired", "Unemployed"]],
    ["familyType", ["Nuclear family", "Joint or extended family"]],
    ["livingArrangement", ["With family", "Away from family"]],
    ["healthInsurance", ["Yes", "No"]],
    ["medicalCondition", ["Yes", "No"]],
  ] as const;
  it.each(options)("allows only the specified options for %s", (key, values) => {
    expect(PARTICIPANT_QUESTIONS.find((q) => q.key === key)?.options).toEqual(values);
    for (const value of values) expect(fieldError(key, value)).toBeNull();
    expect(fieldError(key, "Invented option")).not.toBeNull();
  });

  it("accepts whole ages 50 through 120 and warns outside the range", () => {
    expect(fieldError("age", "50")).toBeNull();
    expect(fieldError("age", "120")).toBeNull();
    expect(fieldError("age", "49")).toBe("Age must be between 50 and 120 years.");
    expect(fieldError("age", "121")).toBe("Age must be between 50 and 120 years.");
    expect(fieldError("age", "50.5")).toBe("Please enter your age as a whole number.");
  });

  it("accepts non-negative household income, including zero", () => {
    expect(fieldError("monthlyHouseholdIncome", "0")).toBeNull();
    expect(fieldError("monthlyHouseholdIncome", "12500.50")).toBeNull();
    expect(fieldError("monthlyHouseholdIncome", "-1")).not.toBeNull();
    expect(fieldError("monthlyHouseholdIncome", "NaN")).not.toBeNull();
  });

  it("marks completion only when all 13 fields are filled and valid", () => {
    expect(isParticipantComplete(emptyParticipantInfo("HM-K7R4P9"))).toBe(false);
    expect(isParticipantComplete(filled)).toBe(true);
    for (const { key } of PARTICIPANT_QUESTIONS) expect(isParticipantComplete({ ...filled, [key]: "" })).toBe(false);
    expect(isParticipantComplete({ ...filled, age: "49" })).toBe(false);
  });

  it("restores ID, answers, step and submission lock from the stored session", () => {
    const saved = { participantInfo: filled, step: 12, submitted: true };
    expect(parseParticipantSession(JSON.stringify(saved))).toEqual({ ...saved, mentalHealthByParticipantId: {}, mentalHealthPosition: { group: 0, step: 0, view: "intro" }, digitalLiteracyByParticipantId: {}, digitalLiteracyPosition: { step: 0, view: "question" }, appFeedbackByParticipantId: {}, appFeedbackPosition: { step: 0, view: "question" } });
    expect(parseParticipantSession("invalid json")).toBeNull();
    expect(parseParticipantSession(JSON.stringify({ ...saved, participantInfo: { ...filled, studyArea: "Unknown" } }))).toBeNull();
  });
});