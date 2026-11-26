import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CircleCheck, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionProgressStrip } from "@/components/StudyProgress";
import { useParticipantSession } from "@/components/ParticipantSession";
import { DIGITAL_LITERACY_QUESTIONS, digitalAnswerError, isDigitalLiteracyComplete } from "@/lib/digital-literacy";

export function DigitalLiteracy() {
  const { session, storageError, setDigitalLiteracyAnswer, setDigitalLiteracyPosition } = useParticipantSession();
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const position = session?.digitalLiteracyPosition;
  useEffect(() => {
    setAttempted(false);
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [position?.step, position?.view]);

  if (!session || !position) return <main className="mx-auto max-w-2xl px-4 py-10" aria-busy="true">Loading Technology Use and Digital Literacy…</main>;
  const { step, view } = position;
  const question = DIGITAL_LITERACY_QUESTIONS[step];
  if (!question) return null;
  const data = session.digitalLiteracyByParticipantId[session.participantInfo.participantId];
  const answer = data?.answers[step] ?? { selected: [], other: "" };
  const error = digitalAnswerError(step, answer);
  const complete = isDigitalLiteracyComplete(data);
  const showCompletion = view === "completion" && complete;

  function next() {
    if (error) { setAttempted(true); return; }
    if (step < 12) setDigitalLiteracyPosition({ step: step + 1, view: "question" });
    else if (complete) setDigitalLiteracyPosition({ step, view: "completion" });
    else {
      const missing = DIGITAL_LITERACY_QUESTIONS.findIndex((_, index) => digitalAnswerError(index, data?.answers[index]) !== null);
      setDigitalLiteracyPosition({ step: Math.max(0, missing), view: "question" });
    }
  }

  function select(option: string) {
    const selected = question?.multiple ? answer.selected.includes(option) ? answer.selected.filter((value) => value !== option) : [...answer.selected, option] : [option];
    setDigitalLiteracyAnswer(step, { ...answer, selected });
    setAttempted(false);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7"><Link to="/main-menu" aria-label="Back to Main Menu" title="Back to Main Menu"><ArrowLeft /></Link></Button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">Technology Use and Digital Literacy</h1>
            <p className="mt-1 text-lg text-muted-foreground" aria-label={`Question ${step + 1} of 13`}>{step + 1} / 13</p>
          </div>
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7"><Link to="/main-menu" aria-label="Home — Main Menu" title="Main Menu"><Home /></Link></Button>
        </div>
        <SectionProgressStrip sectionId="digital-literacy" />
        <div className="flex h-1.5 gap-0.5" aria-hidden="true">{DIGITAL_LITERACY_QUESTIONS.map((item, index) => <span key={item.title} className={`flex-1 ${digitalAnswerError(index, data?.answers[index]) === null ? "bg-tint-orange-strong" : "bg-secondary"}`} />)}</div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-7 sm:px-6 sm:py-10">
        {storageError && <p role="alert" className="mb-5 text-lg font-bold text-destructive">Your browser cannot save answers. Keep this page open to avoid losing your progress.</p>}
        {showCompletion ? <>
          <CircleCheck className="mb-5 size-14 text-tint-green-strong" aria-hidden="true" />
          <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-snug outline-none">Technology Use and Digital Literacy completed</h2>
          <p className="mt-5 text-xl text-muted-foreground">13 / 13 answered</p>
        </> : <>
          <h2 ref={heading} tabIndex={-1} id="digital-question" className="mb-7 text-3xl font-bold leading-snug outline-none">{question.title}</h2>
          <fieldset aria-labelledby="digital-question" aria-describedby={attempted && error ? "digital-error" : undefined} disabled={session.submitted} className="grid gap-3">
            {question.options.map((option) => {
              const checked = answer.selected.includes(option);
              return <label key={option} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-xl leading-snug ${checked ? "border-primary bg-tint-orange font-bold" : "border-border bg-card hover:border-primary"}`}>
                <input type={question.multiple ? "checkbox" : "radio"} name={`digital-${step}`} checked={checked} onChange={() => select(option)} className="h-6 w-6 shrink-0 accent-primary" />
                <span className="min-w-0 flex-1">{option}</span>
                {checked && <Check className="size-6 shrink-0 text-primary" aria-hidden="true" />}
              </label>;
            })}
            {question.otherOption && answer.selected.includes(question.otherOption) && <div className="mt-2">
              <label htmlFor="digital-other" className="mb-2 block text-xl font-bold">Please specify</label>
              <Input id="digital-other" value={answer.other} onChange={(event) => setDigitalLiteracyAnswer(step, { ...answer, other: event.target.value })} aria-invalid={attempted && !!error} aria-describedby={attempted && error ? "digital-error" : undefined} className="min-h-14 border-2 bg-card text-xl md:text-xl" />
            </div>}
          </fieldset>
          {attempted && error && <p id="digital-error" role="alert" className="mt-4 text-xl font-bold text-destructive">{error}</p>}
        </>}
        <div className="mt-auto pt-10">
          <div className={showCompletion ? "grid gap-3" : "grid grid-cols-2 gap-3"}>
            {step === 0 && !showCompletion ? <Button asChild variant="outline" className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><Link to="/main-menu"><ArrowLeft /> Back</Link></Button> : <Button variant="outline" onClick={() => setDigitalLiteracyPosition({ step: showCompletion ? 12 : Math.max(0, step - 1), view: "question" })} className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><ArrowLeft /> Back</Button>}
            {showCompletion ? <Button asChild className="min-h-14 whitespace-normal py-3 text-xl [&_svg]:size-6"><Link to="/main-menu"><Home /> Save &amp; Return to Menu</Link></Button> : <Button onClick={next} className="min-h-14 text-xl [&_svg]:size-6">Next <ArrowRight /></Button>}
          </div>
        </div>
      </main>
    </div>
  );
}