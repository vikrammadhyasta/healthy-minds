import { z } from "zod";

const easeOptions = ["Never tried", "Difficult", "Neither easy nor difficult", "Easy", "Very easy"] as const;

interface DigitalQuestion {
  title: string;
  options: readonly string[];
  multiple?: boolean;
  otherOption?: string;
}

export const DIGITAL_LITERACY_QUESTIONS: readonly DigitalQuestion[] = [
  { title: "Do you own a smartphone (a mobile phone that can access the internet and use apps such as WhatsApp or YouTube)?", options: ["Yes", "No"] },
  { title: "How often do you use the internet (for example, browsing websites, watching YouTube, using WhatsApp, or searching for information)?", options: ["Never", "Occasionally (1–3 days per week)", "Frequently (4–6 days per week)", "Daily"] },
  { title: "Who taught you how to use your smartphone? (Select all that apply)", options: ["Family members", "Friends", "Self-taught", "Other (please specify)", "Not applicable"], multiple: true, otherOption: "Other (please specify)" },
  { title: "Do you use apps or websites for health information or services?", options: ["Yes", "No"] },
  { title: "What makes it difficult for you to use a smartphone? (Select all that apply)", options: ["Cost", "Language", "Vision or hearing difficulty", "Lack of confidence", "Privacy concerns", "Lack of training", "I don’t find it difficult to use", "Any other, specify"], multiple: true, otherOption: "Any other, specify" },
  { title: "How easy or difficult is it for you to call someone using your phone?", options: easeOptions },
  { title: "How easy or difficult is it for you to send a text or voice message (e.g., WhatsApp)?", options: easeOptions },
  { title: "How easy or difficult is it for you to use video calling?", options: easeOptions },
  { title: "How easy or difficult is it for you to find information on the internet?", options: easeOptions },
  { title: "How easy or difficult is it for you to send money or make payments using your phone (for example, UPI, Google Pay)?", options: easeOptions },
  { title: "How easy or difficult is it for you to share photos or videos?", options: easeOptions },
  { title: "How easy or difficult is it for you to adjust phone settings (volume, brightness, font size etc.)?", options: easeOptions },
  { title: "How easy or difficult would it be for you to learn to use a new mobile app?", options: easeOptions },
];

export const digitalAnswerSchema = z.object({ selected: z.array(z.string()), other: z.string() });
export type DigitalLiteracyAnswer = z.infer<typeof digitalAnswerSchema>;
export const digitalLiteracyDataSchema = z.object({
  answers: z.array(digitalAnswerSchema).length(13),
}).superRefine(({ answers }, context) => {
  answers.forEach((answer, index) => {
    const question = DIGITAL_LITERACY_QUESTIONS[index];
    if (!question || answer.selected.some((value) => !question.options.includes(value)) ||
      new Set(answer.selected).size !== answer.selected.length || (!question.multiple && answer.selected.length > 1)) {
      context.addIssue({ code: "custom", path: ["answers", index], message: "Invalid answer selection" });
    }
  });
});
export type DigitalLiteracyData = z.infer<typeof digitalLiteracyDataSchema>;
export const digitalLiteracyPositionSchema = z.object({ step: z.number().int().min(0).max(12), view: z.enum(["question", "completion"]) });
export type DigitalLiteracyPosition = z.infer<typeof digitalLiteracyPositionSchema>;

export function emptyDigitalLiteracyData(): DigitalLiteracyData {
  return { answers: Array.from({ length: 13 }, () => ({ selected: [], other: "" })) };
}

export function digitalAnswerError(step: number, answer: DigitalLiteracyAnswer | undefined): string | null {
  const question = DIGITAL_LITERACY_QUESTIONS[step];
  if (!question || !answer || answer.selected.length === 0) return "Please choose an answer before continuing.";
  if (answer.selected.some((value) => !question.options.includes(value)) || (!question.multiple && answer.selected.length > 1)) return "Please choose a valid answer.";
  if (question.otherOption && answer.selected.includes(question.otherOption) && !answer.other.trim()) return "Please specify your other answer before continuing.";
  return null;
}

export function isDigitalLiteracyComplete(data: DigitalLiteracyData | undefined): boolean {
  return !!data && digitalLiteracyDataSchema.safeParse(data).success && DIGITAL_LITERACY_QUESTIONS.every((_, index) => digitalAnswerError(index, data.answers[index]) === null);
}