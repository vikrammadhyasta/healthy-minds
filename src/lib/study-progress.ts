import { PARTICIPANT_QUESTIONS, fieldError, type ParticipantSession } from "./participant-info";
import { MENTAL_HEALTH_ASSESSMENTS } from "./mental-health";
import { DIGITAL_LITERACY_QUESTIONS, digitalAnswerError } from "./digital-literacy";
import { APP_FEEDBACK_STATEMENTS, appFeedbackAnswerError } from "./app-feedback";

export interface QuestionProgress {
  answered: number;
  total: number;
  remaining: number;
  percentage: number;
}

export type ActiveSectionId = "participant-info" | "mental-health" | "digital-literacy" | "app-feedback";
export type ProgressSectionId = ActiveSectionId | "thinking-memory";

/** Count validated answers from the hydrated, persisted active participant session. */
export function calculateStudyProgress(session: ParticipantSession | null) {
  const id = session?.participantInfo.participantId;
  const mental = id ? session?.mentalHealthByParticipantId[id] : undefined;
  const digital = id ? session?.digitalLiteracyByParticipantId[id] : undefined;
  const feedback = id ? session?.appFeedbackByParticipantId[id] : undefined;
  const counts: Record<ProgressSectionId, { answered: number; total: number }> = {
    "participant-info": {
      total: 13,
      answered: session ? PARTICIPANT_QUESTIONS.filter(({ key }) => fieldError(key, session.participantInfo[key]) === null).length : 0,
    },
    "mental-health": {
      total: 30,
      answered: MENTAL_HEALTH_ASSESSMENTS.reduce((count, assessment) => count + assessment.questions.filter((_, index) => {
        const answer = mental?.[assessment.key][index];
        return answer != null && assessment.options.some((option) => option.value === answer);
      }).length, 0),
    },
    "thinking-memory": { answered: 0, total: 0 },
    "digital-literacy": {
      total: 13,
      answered: DIGITAL_LITERACY_QUESTIONS.filter((_, index) => digitalAnswerError(index, digital?.answers[index]) === null).length,
    },
    "app-feedback": {
      total: 12,
      answered: APP_FEEDBACK_STATEMENTS.filter((_, index) => appFeedbackAnswerError(feedback?.answers[index]) === null).length,
    },
  };
  const summarize = ({ answered, total }: { answered: number; total: number }): QuestionProgress => ({
    answered, total, remaining: total - answered,
    percentage: total > 0 ? Math.round((answered / total) * 100) : 0,
  });
  const sections = Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, summarize(value)])) as Record<ProgressSectionId, QuestionProgress>;
  const answered = Object.values(counts).reduce((sum, value) => sum + value.answered, 0);
  return { sections, overall: summarize({ answered, total: 68 }) };
}