import type { MentalHealthData } from "./mental-health";

/** GDS-15 items (1-based 1, 5, 7, 11, 13) score 1 for "No"; all others score 1 for "Yes". */
const GDS_REVERSED = new Set([0, 4, 6, 10, 12]);

export function scoreGds15(answers: MentalHealthData["gds15"]): number {
  return answers.reduce((total, answer, index) => total + ((GDS_REVERSED.has(index) ? answer === "No" : answer === "Yes") ? 1 : 0), 0);
}

const sum = (values: (number | null)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
export const scoreGad7 = (answers: MentalHealthData["gad7"]) => sum(answers);
export const scoreSomatic = (answers: MentalHealthData["somatic"]) => sum(answers);

export function scoreMentalHealth(data: MentalHealthData) {
  return { gds15: scoreGds15(data.gds15), gad7: scoreGad7(data.gad7), somatic: scoreSomatic(data.somatic) };
}
