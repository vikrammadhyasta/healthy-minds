import { describe, expect, it } from "vitest";
import { digitalAnswerError, digitalLiteracyDataSchema, emptyDigitalLiteracyData, isDigitalLiteracyComplete } from "@/lib/digital-literacy";

function completedData() {
  const data = emptyDigitalLiteracyData();
  const values = ["Yes", "Daily", "Family members", "No", "Cost", ...Array.from({ length: 8 }, () => "Never tried")];
  data.answers = values.map((value) => ({ selected: [value], other: "" }));
  return data;
}

describe("Digital literacy validation", () => {
  it("requires all 13 answers for completion, including Never tried as a valid answer", () => {
    const data = completedData();
    expect(data.answers).toHaveLength(13);
    expect(isDigitalLiteracyComplete(data)).toBe(true);
    for (let index = 0; index < 13; index++) {
      const incomplete = completedData();
      incomplete.answers[index] = { selected: [], other: "" };
      expect(isDigitalLiteracyComplete(incomplete)).toBe(false);
    }
  });

  it.each([[2, "Other (please specify)"], [4, "Any other, specify"]] as const)("requires non-empty other text on question index %i", (step, option) => {
    const data = completedData();
    data.answers[step] = { selected: [option], other: "   " };
    expect(isDigitalLiteracyComplete(data)).toBe(false);
    expect(digitalAnswerError(step, data.answers[step])).not.toBeNull();
    data.answers[step] = { selected: [option], other: "Community centre" };
    expect(isDigitalLiteracyComplete(data)).toBe(true);
  });

  it("allows multiple selections for questions 3 and 5 only", () => {
    const data = completedData();
    data.answers[2] = { selected: ["Family members", "Friends", "Self-taught"], other: "" };
    data.answers[4] = { selected: ["Cost", "Language", "Lack of training"], other: "" };
    expect(isDigitalLiteracyComplete(data)).toBe(true);
    data.answers[0] = { selected: ["Yes", "No"], other: "" };
    expect(digitalLiteracyDataSchema.safeParse(data).success).toBe(false);
  });

  it("rejects invalid selections and incorrect response counts", () => {
    const data = completedData();
    data.answers[5] = { selected: ["Daily"], other: "" };
    expect(digitalLiteracyDataSchema.safeParse(data).success).toBe(false);
    expect(digitalLiteracyDataSchema.safeParse({ answers: completedData().answers.slice(0, 12) }).success).toBe(false);
  });
});