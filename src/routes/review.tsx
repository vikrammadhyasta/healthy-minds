import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, CircleCheck, Loader2, Pencil, Send } from "lucide-react";
import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { SECTIONS, TINT_CLASSES } from "@/lib/sections";
import { useParticipantSession } from "@/components/ParticipantSession";
import { calculateStudyProgress, type ProgressSectionId } from "@/lib/study-progress";
import { getIncompleteRequiredSections, submitSurveyPayload } from "@/lib/submission";

export const Route = createFileRoute("/review")({
  head: () => ({
    meta: [
      { title: "Review & Submit — Healthy Minds" },
      { name: "description", content: "Review your Healthy Minds study sections before submitting." },
      { property: "og:title", content: "Review & Submit — Healthy Minds" },
      { property: "og:description", content: "Review your Healthy Minds study sections before submitting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Review,
});

function Review() {
  const { session, storageError, markSubmitted } = useParticipantSession();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const progress = calculateStudyProgress(session);
  const incomplete = getIncompleteRequiredSections(session);
  const incompleteTitles = incomplete.map((id) => SECTIONS.find((section) => section.id === id)?.title ?? id);

  async function handleSubmit() {
    if (!session || session.submitted || submitting) return;
    if (getIncompleteRequiredSections(session).length > 0) {
      setSubmitError("Please complete all required sections before submitting.");
      return;
    }
    setSubmitError("");
    setSubmitting(true);
    try {
      await submitSurveyPayload(session);
      markSubmitted();
      void navigate({ to: "/thank-you" });
    } catch {
      setSubmitError("We could not send your answers. Please check the internet connection and press Submit again. Your answers are still saved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <AppHeader title="Review & Submit" back />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <section className="rounded-2xl border-2 border-border bg-card p-5 shadow-card" aria-labelledby="participant-reference">
          <p id="participant-reference" className="text-lg text-muted-foreground">Participant ID</p>
          <p className="mt-1 break-all text-3xl font-bold tracking-wide text-primary">{session?.participantInfo.participantId ?? "Loading…"}</p>
        </section>

        <h2 className="mt-8 text-2xl font-bold text-foreground">Your study sections</h2>
        <ul className="mt-4 flex flex-col gap-4">
          {SECTIONS.map((section) => {
            const sectionId = section.id as ProgressSectionId;
            const sectionProgress = progress.sections[sectionId];
            const complete = sectionProgress.total > 0 && sectionProgress.answered === sectionProgress.total;
            const tint = TINT_CLASSES[section.tint];
            return (
              <li key={section.id} className={`rounded-2xl border-2 border-border p-5 shadow-card ${tint.bg}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold leading-snug text-foreground">{section.number}. {section.title}</h3>
                    {sectionProgress.total === 0 ? (
                      <p className="mt-2 text-lg font-bold text-muted-foreground">Optional / Skipped for now</p>
                    ) : (
                      <>
                        <p className="mt-2 text-lg text-foreground">{sectionProgress.answered} of {sectionProgress.total} answered</p>
                        <p className={`mt-1 flex items-center gap-2 text-lg font-bold ${complete ? "text-tint-green-strong" : "text-muted-foreground"}`}>
                          {complete && <CircleCheck size={22} aria-hidden />}
                          {complete ? "Complete" : `${sectionProgress.remaining} answers still needed`}
                        </p>
                      </>
                    )}
                  </div>
                  <Link to="/section/$sectionId" params={{ sectionId: section.id }} className="flex min-h-14 shrink-0 items-center gap-2 rounded-xl border-2 border-primary bg-card px-4 text-lg font-bold text-primary hover:bg-secondary" aria-label={`Edit ${section.title}`}>
                    <Pencil size={22} aria-hidden /> Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        {incompleteTitles.length > 0 && !session?.submitted && (
          <div role="alert" className="mt-7 rounded-2xl border-2 border-tint-orange-strong bg-tint-orange p-5">
            <p className="flex items-center gap-3 text-xl font-bold text-foreground"><AlertTriangle size={28} aria-hidden /> Answers still needed</p>
            <p className="mt-3 text-lg leading-relaxed text-foreground">Please complete these sections before final submission:</p>
            <ul className="mt-2 list-disc pl-7 text-lg font-bold leading-relaxed text-foreground">
              {incompleteTitles.map((title) => <li key={title}>{title}</li>)}
            </ul>
          </div>
        )}
        {(submitError || storageError) && <p role="alert" className="mt-5 text-lg font-bold text-destructive">{submitError || "Your browser could not save this session. Please check your browser storage settings."}</p>}
        {session?.submitted && <p className="mt-6 text-center text-xl font-bold text-tint-green-strong">These responses have already been submitted.</p>}

        <button type="button" onClick={handleSubmit} disabled={!session || session.submitted || submitting || incomplete.length > 0} aria-busy={submitting} className="btn-big mt-8 min-h-16 w-full bg-tint-green-strong text-xl text-card shadow-card hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
          {submitting ? <Loader2 size={28} className="animate-spin" aria-hidden /> : <Send size={28} aria-hidden />} {session?.submitted ? "Responses Submitted" : submitting ? "Sending…" : "Submit All Data"}
        </button>
        <Link to="/main-menu" className="btn-big mt-5 min-h-14 w-full border-2 border-primary bg-card text-primary hover:bg-secondary">
          <ArrowLeft size={28} aria-hidden /> Back to Main Menu
        </Link>
      </main>
    </div>
  );
}
