import { useParticipantSession } from "./ParticipantSession";
import { calculateStudyProgress, type ProgressSectionId } from "@/lib/study-progress";

export function StudyProgress({ sectionId, overall = false, compact = false }: { sectionId?: ProgressSectionId; overall?: boolean; compact?: boolean }) {
  const { session } = useParticipantSession();
  const progress = calculateStudyProgress(session);
  const value = sectionId ? progress.sections[sectionId] : progress.overall;
  if (value.total === 0) return <p className="text-lg font-bold text-muted-foreground">Optional / Skipped for now</p>;
  return (
    <div aria-label={overall ? "Overall study progress" : "Section progress"} aria-live="polite" aria-atomic="true" className={compact ? "text-lg leading-relaxed" : "text-xl leading-relaxed"}>
      {overall ? (
        <>
          <p className="text-2xl font-bold text-primary">{value.percentage}% Complete</p>
          <progress className="study-progress my-3 block h-3 w-full" max={value.total} value={value.answered} aria-label="Overall completion" />
          <p className="text-muted-foreground">{value.answered} of {value.total} questions answered • {value.remaining} left to answer</p>
        </>
      ) : (
        <p className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground">
          <span className="font-bold text-primary">{value.percentage}%</span>
          <span>• {value.answered}/{value.total} answered</span>
          <span>• {value.remaining} left</span>
        </p>
      )}
    </div>
  );
}

export function SectionProgressStrip({ sectionId }: { sectionId: ProgressSectionId }) {
  return <div className="mx-auto max-w-2xl px-5 pb-3 sm:px-6"><StudyProgress sectionId={sectionId} compact /></div>;
}