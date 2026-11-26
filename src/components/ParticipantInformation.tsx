import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Home, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionProgressStrip } from "@/components/StudyProgress";
import { useParticipantSession } from "@/components/ParticipantSession";
import { fieldError, isParticipantComplete, PARTICIPANT_QUESTIONS } from "@/lib/participant-info";

export function ParticipantInformation() {
  const { session, storageError, setAnswer, setStep, regenerateId } = useParticipantSession();
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  const step = session?.step ?? 0;

  useEffect(() => {
    setAttempted(false);
    heading.current?.focus();
  }, [step]);

  if (!session) return <main className="mx-auto max-w-2xl px-4 py-10" aria-busy="true">Loading Participant Information…</main>;
  const question = PARTICIPANT_QUESTIONS[step];
  if (!question) return null;
  const value = session.participantInfo[question.key];
  const error = fieldError(question.key, value);
  const showError = Boolean(error && (attempted || (value && !question.options)));
  const last = step === 12;
  const complete = isParticipantComplete(session.participantInfo);

  function next() {
    if (error) { setAttempted(true); return; }
    if (last) {
      if (!complete) {
        const missing = PARTICIPANT_QUESTIONS.findIndex(({ key }) => fieldError(key, session?.participantInfo[key] ?? "") !== null);
        setStep(missing);
        setAttempted(true);
        return;
      }
      void navigate({ to: "/main-menu" });
    } else setStep(step + 1);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Back to Main Menu" title="Back to Main Menu"><ArrowLeft /></Link>
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">Participant Information</h1>
            <p className="mt-1 text-lg text-muted-foreground" aria-label={`Question ${step + 1} of 13`}>{step + 1} / 13</p>
          </div>
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Home — Main Menu" title="Main Menu"><Home /></Link>
          </Button>
        </div>
        <SectionProgressStrip sectionId="participant-info" />
        <div className="grid h-1.5 grid-cols-13 gap-0.5" aria-hidden="true">
          {PARTICIPANT_QUESTIONS.map((q, index) => <span key={q.key} className={index <= step ? "bg-primary" : "bg-secondary"} />)}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-7 sm:px-6 sm:py-10">
        {storageError && <p role="alert" className="mb-5 text-lg font-bold text-destructive">Your browser cannot save answers. Keep this page open to avoid losing your progress.</p>}
        <h2 ref={heading} tabIndex={-1} className="mb-7 text-3xl font-bold leading-snug outline-none" id="question-title">{question.title}</h2>
        {question.key === "participantId" ? (
          <div>
            <output aria-labelledby="question-title" className="block rounded-lg border-2 border-border bg-tint-blue px-4 py-7 text-center text-4xl font-bold text-primary sm:text-5xl">{value}</output>
            <Button type="button" variant="outline" onClick={regenerateId} disabled={session.submitted} className="mt-5 min-h-14 w-full whitespace-normal text-xl text-primary [&_svg]:size-6"><RefreshCw /> Regenerate ID</Button>
          </div>
        ) : question.options ? (
          <fieldset aria-labelledby="question-title" aria-describedby={showError ? "answer-error" : undefined} className="grid gap-3" disabled={session.submitted}>
            {question.options.map((option) => (
              <label key={option} className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-lg border-2 px-4 py-3 text-xl leading-snug ${value === option ? "border-primary bg-tint-blue font-bold" : "border-border bg-card hover:border-primary"}`}>
                <input type="radio" name={question.key} value={option} checked={value === option} onChange={() => setAnswer(question.key, option)} className="h-6 w-6 shrink-0 accent-primary" />
                <span className="flex-1">{option}</span>
                {value === option && <Check className="size-6 shrink-0 text-primary" aria-hidden="true" />}
              </label>
            ))}
          </fieldset>
        ) : (
          <div>
            <label htmlFor="participant-number" className="mb-3 block text-xl font-bold">{question.key === "age" ? "Age (in years)" : "Monthly household income"}</label>
            <div className="relative">
              {question.key === "monthlyHouseholdIncome" && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl" aria-hidden="true">₹</span>}
              <Input id="participant-number" key={question.key} type="text" inputMode={question.key === "age" ? "numeric" : "decimal"} maxLength={20} value={value} disabled={session.submitted} onChange={(event) => setAnswer(question.key, event.target.value)} aria-invalid={showError} aria-describedby={showError ? "answer-error" : undefined} className={`h-16 border-2 bg-card text-2xl md:text-2xl ${question.key === "monthlyHouseholdIncome" ? "pl-10" : ""}`} />
            </div>
          </div>
        )}
        {showError && <p id="answer-error" role="alert" className="mt-4 text-xl font-bold text-destructive">{error}</p>}
        <div className="mt-auto pt-10">
          <div className={`grid gap-3 ${last ? "grid-cols-1" : "grid-cols-2"}`}>
            <Button type="button" variant="outline" onClick={() => step === 0 ? void navigate({ to: "/main-menu" }) : setStep(step - 1)} className="min-h-14 whitespace-normal border-2 text-xl text-primary [&_svg]:size-6"><ArrowLeft /> Back</Button>
            <Button type="button" onClick={next} className="min-h-14 whitespace-normal py-3 text-xl [&_svg]:size-6">{last ? <><Save /> Save &amp; Return to Menu</> : <>Next <ArrowRight /></>}</Button>
          </div>
        </div>
      </main>
    </div>
  );
}