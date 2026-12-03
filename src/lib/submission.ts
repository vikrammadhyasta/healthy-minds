import type { ParticipantSession } from "./participant-info";
import { postSubmission } from "./api-client";
import { calculateStudyProgress, type ActiveSectionId } from "./study-progress";

export const REQUIRED_SECTION_IDS = ["participant-info", "mental-health", "digital-literacy", "app-feedback"] as const satisfies readonly ActiveSectionId[];

export function getIncompleteRequiredSections(session: ParticipantSession | null): ActiveSectionId[] {
  const progress = calculateStudyProgress(session);
  return REQUIRED_SECTION_IDS.filter((id) => {
    const section = progress.sections[id];
    return section.answered < section.total;
  });
}

/**
 * Assemble the frontend-only submission. A future backend can send this object
 * unchanged with POST /api/v1/submissions.
 */
export function buildSurveyPayload(session: ParticipantSession, submittedAt = new Date().toISOString()) {
  const incomplete = getIncompleteRequiredSections(session);
  if (incomplete.length > 0) throw new Error(`Required sections are incomplete: ${incomplete.join(", ")}`);

  const id = session.participantInfo.participantId;
  const mentalHealth = session.mentalHealthByParticipantId[id];
  const digitalLiteracy = session.digitalLiteracyByParticipantId[id];
  const appFeedback = session.appFeedbackByParticipantId[id];
  if (!mentalHealth || !digitalLiteracy || !appFeedback) throw new Error("Required responses are missing.");

  return {
    participantId: id,
    submittedAt,
    consentAccepted: true as const,
    language: "en" as const,
    participantInfo: { ...session.participantInfo },
    mentalHealth,
    digitalLiteracy,
    appFeedback,
  };
}

export type SurveySubmissionPayload = ReturnType<typeof buildSurveyPayload>;

/** Validates, then POSTs to /api/v1/submissions (or the mock when the backend is unreachable / mock mode). */
export async function submitSurveyPayload(session: ParticipantSession) {
  const payload = buildSurveyPayload(session);
  const result = await postSubmission(payload);
  return { payload, ...result };
}
