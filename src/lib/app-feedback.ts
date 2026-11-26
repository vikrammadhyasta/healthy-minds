import { z } from "zod";

export const APP_FEEDBACK_INSTRUCTION = "Please answer the following questions based on your experience of using the app today.";

export const APP_FEEDBACK_STATEMENTS = [
  "The questions in this app helped me think about my mental health.",
  "I think this app could help adults aged 50 years and above recognise possible mental health concerns.",
  "I think this app could encourage adults aged 50 years and above to seek help for mental health concerns when needed.",
  "The app was easy to understand.",
  "The instructions in the app were clear.",
  "The buttons, text, and icons were easy to see and use.",
  "I would be able to use this app on my own.",
  "I felt comfortable answering questions in the app.",
  "I would trust the information provided by this app.",
  "I would feel comfortable sharing my mental health concerns through this app.",
  "If this app were available, I would be willing to use it in the future.",
  "I would recommend this app to other adults aged 50 years and above.",
] as const;

export const APP_FEEDBACK_OPTIONS = [
  { value: 1, label: "Strongly Disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly Agree" },
] as const;

const appFeedbackAnswerSchema = z.number().int().min(1).max(5).nullable();
export const appFeedbackDataSchema = z.object({
  answers: z.array(appFeedbackAnswerSchema).length(12),
});
export type AppFeedbackData = z.infer<typeof appFeedbackDataSchema>;
export type AppFeedbackAnswer = Exclude<AppFeedbackData["answers"][number], null>;

export const appFeedbackPositionSchema = z.object({
  step: z.number().int().min(0).max(11),
  view: z.enum(["question", "completion"]),
});
export type AppFeedbackPosition = z.infer<typeof appFeedbackPositionSchema>;

export function emptyAppFeedbackData(): AppFeedbackData {
  return { answers: Array.from({ length: 12 }, () => null) };
}

export function appFeedbackAnswerError(answer: AppFeedbackData["answers"][number] | undefined): string | null {
  if (answer === null || answer === undefined) return "Please choose an answer before continuing.";
  return appFeedbackAnswerSchema.safeParse(answer).success ? null : "Please choose a valid answer.";
}

export function isAppFeedbackComplete(data: AppFeedbackData | undefined): boolean {
  return Boolean(data && appFeedbackDataSchema.safeParse(data).success && data.answers.every((answer) => answer !== null));
}
