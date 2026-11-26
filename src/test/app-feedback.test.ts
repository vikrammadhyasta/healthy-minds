import { describe, expect, it } from "vitest";
import { APP_FEEDBACK_OPTIONS, APP_FEEDBACK_STATEMENTS, appFeedbackAnswerError, appFeedbackDataSchema, emptyAppFeedbackData, isAppFeedbackComplete, type AppFeedbackData } from "@/lib/app-feedback";

function completedData(): AppFeedbackData {
  return { answers: Array.from({ length: 12 }, (_, index) => (index % 5) + 1) };
}

describe("App Feedback validation", () => {
  it("uses the exact 12 statements and numeric response options 1 through 5", () => {
    expect(APP_FEEDBACK_STATEMENTS).toHaveLength(12);
    expect(APP_FEEDBACK_OPTIONS.map((option) => option.value)).toEqual([1, 2, 3, 4, 5]);
    expect(APP_FEEDBACK_OPTIONS.map((option) => option.label)).toEqual(["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"]);
  });

  it("requires all 12 statements to be answered before completion", () => {
    const data = completedData();
    expect(isAppFeedbackComplete(data)).toBe(true);
    for (let index = 0; index < 12; index++) {
      const incomplete = completedData();
      incomplete.answers[index] = null;
      expect(isAppFeedbackComplete(incomplete)).toBe(false);
      expect(appFeedbackAnswerError(incomplete.answers[index])).toBe("Please choose an answer before continuing.");
    }
  });

  it("accepts every numeric response from 1 to 5, including Strongly Disagree", () => {
    for (let value = 1; value <= 5; value++) {
      const data = emptyAppFeedbackData();
      data.answers = data.answers.map(() => value);
      expect(isAppFeedbackComplete(data)).toBe(true);
    }
  });

  it("rejects out-of-range answers and incorrect response counts", () => {
    expect(appFeedbackDataSchema.safeParse({ answers: [...completedData().answers.slice(0, 11), 0] }).success).toBe(false);
    expect(appFeedbackDataSchema.safeParse({ answers: [...completedData().answers.slice(0, 11), 6] }).success).toBe(false);
    expect(appFeedbackDataSchema.safeParse({ answers: completedData().answers.slice(0, 11) }).success).toBe(false);
  });
});
