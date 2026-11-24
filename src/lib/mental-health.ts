import { z } from "zod";

export const mentalHealthDataSchema = z.object({
  gds15: z.array(z.enum(["Yes", "No"]).nullable()).length(15),
  gad7: z.array(z.number().int().min(0).max(3).nullable()).length(7),
  somatic: z.array(z.number().int().min(0).max(4).nullable()).length(8),
});
export type MentalHealthData = z.infer<typeof mentalHealthDataSchema>;
export type MentalHealthGroup = keyof MentalHealthData;
export const mentalHealthPositionSchema = z.object({
  group: z.number().int().min(0).max(2),
  step: z.number().int().min(0).max(14),
  view: z.enum(["intro", "question", "summary"]),
});
export type MentalHealthPosition = z.infer<typeof mentalHealthPositionSchema>;

export function emptyMentalHealthData(): MentalHealthData {
  return { gds15: Array.from({ length: 15 }, () => null), gad7: Array.from({ length: 7 }, () => null), somatic: Array.from({ length: 8 }, () => null) };
}

export function isMentalHealthComplete(data: MentalHealthData | undefined): boolean {
  return Boolean(data && mentalHealthDataSchema.safeParse(data).success &&
    [...data.gds15, ...data.gad7, ...data.somatic].every((answer) => answer !== null));
}

interface Assessment {
  key: MentalHealthGroup;
  title: string;
  instruction: string;
  questions: readonly string[];
  options: readonly { label: string; value: string | number }[];
}

export const MENTAL_HEALTH_ASSESSMENTS: readonly Assessment[] = [
  {
    key: "gds15", title: "Depression (GDS-15)",
    instruction: "Choose the best answer for how you felt over the past week.",
    questions: [
      "Are you basically satisfied with your life?",
      "Have you dropped many of your activities and interests?",
      "Do you feel that your life is empty?",
      "Do you often get bored?",
      "Are you in good spirits most of the time?",
      "Are you afraid that something bad is going to happen to you?",
      "Do you feel happy most of the time?",
      "Do you often feel helpless?",
      "Do you prefer to stay at home, rather than going out and doing new things?",
      "Do you feel you have more problems with memory than most people?",
      "Do you think it is wonderful to be alive?",
      "Do you feel pretty worthless the way you are now?",
      "Do you feel full of energy?",
      "Do you feel that your situation is hopeless?",
      "Do you think that most people are better off than you are?",
    ],
    options: [{ label: "Yes", value: "Yes" }, { label: "No", value: "No" }],
  },
  {
    key: "gad7", title: "Anxiety (GAD-7)",
    instruction: "Over the last two weeks, how often have you been bothered by the following problems?",
    questions: [
      "Feeling nervous, anxious, or on edge",
      "Not being able to stop or control worrying",
      "Worrying too much about different things",
      "Trouble relaxing",
      "Being so restless that it is hard to sit still",
      "Becoming easily annoyed or irritable",
      "Feeling afraid, as if something awful might happen",
    ],
    options: [
      { label: "Not at all", value: 0 },
      { label: "Several days", value: 1 },
      { label: "More than half the days", value: 2 },
      { label: "Nearly every day", value: 3 },
    ],
  },
  {
    key: "somatic", title: "Somatic Symptoms",
    instruction: "During the past 7 days, how much have you been bothered by any of the following problems?",
    questions: [
      "Stomach or bowel problems", "Back pain", "Pain in your arms, legs or joints",
      "Headaches", "Chest pain or shortness of breath", "Dizziness",
      "Feeling tired or having low energy", "Trouble sleeping",
    ],
    options: [
      { label: "Not at all", value: 0 }, { label: "A little", value: 1 },
      { label: "Somewhat", value: 2 }, { label: "Quite a bit", value: 3 },
      { label: "Too much", value: 4 },
    ],
  },
];