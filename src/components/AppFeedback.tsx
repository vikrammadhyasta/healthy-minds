import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CircleCheck, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionProgressStrip } from "@/components/StudyProgress";
import { useParticipantSession } from "@/components/ParticipantSession";
import {
  APP_FEEDBACK_INSTRUCTION,
  APP_FEEDBACK_OPTIONS,
  APP_FEEDBACK_STATEMENTS,
  appFeedbackAnswerError,
  isAppFeedbackComplete,
  type AppFeedbackAnswer,
} from "@/lib/app-feedback";

export function AppFeedback() {
  const { session, storageError, setAppFeedbackAnswer, setAppFeedbackPosition } = useParticipantSession();
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const position = session?.appFeedbackPosition;

  useEffect(() => {
    setAttempted(false);
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [position?.step, position?.view]);

  if (!session || !position) {
    return <main className="mx-auto max-w-2xl px-4 py-10" aria-busy="true">Loading App Feedback…</main>;
  }

  const { step, view } = position;
  const statement = APP_FEEDBACK_STATEMENTS[step];
  if (!statement) return null;
  const data = session.appFeedbackByParticipantId[session.participantInfo.participantId];
  const answer = data?.answers[step] ?? null;
  const error = appFeedbackAnswerError(answer);
  const complete = isAppFeedbackComplete(data);
  const showCompletion = view === "completion" && complete;

  function next() {
    if (error) {
      setAttempted(true);
      return;
    }
    if (step < 11) {
      setAppFeedbackPosition({ step: step + 1, view: "question" });
    } else if (complete) {
      setAppFeedbackPosition({ step, view: "completion" });
    } else {
      const missing = data?.answers.findIndex((value) => value === null) ?? 0;
      setAppFeedbackPosition({ step: Math.max(0, missing), view: "question" });
    }
  }

  function select(value: AppFeedbackAnswer) {
    setAppFeedbackAnswer(step, value);
    setAttempted(false);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Back to Main Menu" title="Back to Main Menu"><ArrowLeft /></Link>
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">App Feedback</h1>
            <p className="mt-1 text-lg text-muted-foreground" aria-label={`Statement ${step + 1} of 12`}>{step + 1} / 12</p>
          </div>
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Home — Main Menu" title="Main Menu"><Home /></Link>
          </Button>
        </div>
        <SectionProgressStrip sectionId="app-feedback" />
        <div className="flex h-1.5 gap-0.5" aria-hidden="true">
          {APP_FEEDBACK_STATEMENTS.map((item, index) => (
            <span key={item} className={`flex-1 ${data?.answers[index] != null ? "bg-tint-pink-strong" : "bg-secondary"}`} />
          ))}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-7 sm:px-6 sm:py-10">
        {storageError && <p role="alert" className="mb-5 text-lg font-bold text-destructive">Your browser cannot save answers. Keep this page open to avoid losing your progress.</p>}
        <p className="mb-7 text-xl leading-relaxed text-muted-foreground">{APP_FEEDBACK_INSTRUCTION}</p>
        {showCompletion ? (
          <>
            <CircleCheck className="mb-5 size-14 text-tint-green-strong" aria-hidden="true" />
            <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-snug outline-none">App Feedback completed</h2>
            <p className="mt-5 text-xl text-muted-foreground">12 / 12 answered</p>
          </>
        ) : (
          <>
            <h2 ref={heading} tabIndex={-1} id="feedback-statement" className="mb-7 text-3xl font-bold leading-snug outline-none">{statement}</h2>
            <fieldset aria-labelledby="feedback-statement" aria-describedby={attempted && error ? "feedback-error" : undefined} disabled={session.submitted} className="grid gap-3">
              {APP_FEEDBACK_OPTIONS.map((option) => {
                const checked = answer === option.value;
                return (
                  <label key={option.value} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-xl leading-snug ${checked ? "border-primary bg-tint-pink font-bold" : "border-border bg-card hover:border-primary"}`}>
                    <input type="radio" name={`feedback-${step}`} value={option.value} checked={checked} onChange={() => select(option.value)} className="h-6 w-6 shrink-0 accent-primary" />
                    <span className="min-w-0 flex-1">{option.label}</span>
                    {checked && <Check className="size-6 shrink-0 text-primary" aria-hidden="true" />}
                  </label>
                );
              })}
            </fieldset>
            {attempted && error && <p id="feedback-error" role="alert" className="mt-4 text-xl font-bold text-destructive">{error}</p>}
          </>
        )}
        <div className="mt-auto pt-10">
          <div className={showCompletion ? "grid gap-3" : "grid grid-cols-2 gap-3"}>
            {step === 0 && !showCompletion ? (
              <Button asChild variant="outline" className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><Link to="/main-menu"><ArrowLeft /> Back</Link></Button>
            ) : (
              <Button variant="outline" onClick={() => setAppFeedbackPosition({ step: showCompletion ? 11 : Math.max(0, step - 1), view: "question" })} className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><ArrowLeft /> Back</Button>
            )}
            {showCompletion ? (
              <Button asChild className="min-h-14 whitespace-normal py-3 text-xl [&_svg]:size-6"><Link to="/main-menu"><Home /> Save &amp; Return to Menu</Link></Button>
            ) : (
              <Button onClick={next} className="min-h-14 text-xl [&_svg]:size-6">Next <ArrowRight /></Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
