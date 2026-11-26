import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CircleCheck, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionProgressStrip } from "@/components/StudyProgress";
import { useParticipantSession } from "@/components/ParticipantSession";
import { MENTAL_HEALTH_ASSESSMENTS, isMentalHealthComplete } from "@/lib/mental-health";

export function MentalHealthAssessment() {
  const { session, storageError, setMentalHealthAnswer, setMentalHealthPosition } = useParticipantSession();
  const [attempted, setAttempted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const position = session?.mentalHealthPosition;

  useEffect(() => {
    setAttempted(false);
    heading.current?.focus();
  }, [position?.group, position?.step, position?.view]);

  if (!session || !position) return <main className="mx-auto max-w-2xl px-4 py-10" aria-busy="true">Loading Mental Health Assessment…</main>;
  const { group, step, view } = position;
  const assessment = MENTAL_HEALTH_ASSESSMENTS[group];
  if (!assessment) return null;
  const data = session.mentalHealthByParticipantId[session.participantInfo.participantId];
  const answer = data?.[assessment.key][step] ?? null;
  const answered = data?.[assessment.key].filter((value) => value !== null).length ?? 0;
  const total = assessment.questions.length;
  const final = group === 2;
  const complete = isMentalHealthComplete(data);
  const nextAssessment = MENTAL_HEALTH_ASSESSMENTS[group + 1];

  function next() {
    if (answer === null) { setAttempted(true); return; }
    if (step + 1 < total) setMentalHealthPosition({ group, step: step + 1, view: "question" });
    else setMentalHealthPosition({ group, step, view: "summary" });
  }

  function back() {
    if (view === "summary") setMentalHealthPosition({ group, step: total - 1, view: "question" });
    else if (view === "question" && step > 0) setMentalHealthPosition({ group, step: step - 1, view: "question" });
    else if (view === "question") setMentalHealthPosition({ group, step: 0, view: "intro" });
    else if (group > 0) {
      const previous = MENTAL_HEALTH_ASSESSMENTS[group - 1];
      if (previous) setMentalHealthPosition({ group: group - 1, step: previous.questions.length - 1, view: "summary" });
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Back to Main Menu" title="Back to Main Menu"><ArrowLeft /></Link>
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">Mental Health Assessment</h1>
            <p className="mt-1 text-lg font-bold text-primary">{assessment.title}</p>
            {view === "question" && <p className="text-lg text-muted-foreground" aria-label={`Question ${step + 1} of ${total}`}>{step + 1} / {total}</p>}
          </div>
          <Button asChild variant="ghost" size="icon" className="h-14 w-14 shrink-0 text-primary [&_svg]:size-7">
            <Link to="/main-menu" aria-label="Home — Main Menu" title="Main Menu"><Home /></Link>
          </Button>
        </div>
        <SectionProgressStrip sectionId="mental-health" />
        <div className="flex h-1.5 gap-0.5" aria-hidden="true">
          {assessment.questions.map((question, index) => <span key={question} className={`flex-1 ${data?.[assessment.key][index] != null ? "bg-tint-green-strong" : "bg-secondary"}`} />)}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-7 sm:px-6 sm:py-10">
        {storageError && <p role="alert" className="mb-5 text-lg font-bold text-destructive">Your browser cannot save answers. Keep this page open to avoid losing your progress.</p>}
        {view === "intro" ? (
          <>
            <p className="mb-3 text-lg font-bold text-tint-green-strong">Part {group + 1} of 3</p>
            <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-snug outline-none">{assessment.title}</h2>
            <p className="mt-6 text-2xl leading-relaxed">{assessment.instruction}</p>
            <p className="mt-6 text-xl text-muted-foreground">{total} questions{answered > 0 ? ` · ${answered} answered` : ""}</p>
          </>
        ) : view === "question" ? (
          <>
            <p className="mb-5 text-xl text-muted-foreground">{assessment.instruction}</p>
            <h2 ref={heading} tabIndex={-1} id="mental-question" className="mb-7 text-3xl font-bold leading-snug outline-none">{assessment.questions[step]}</h2>
            <fieldset aria-labelledby="mental-question" aria-describedby={attempted ? "mental-error" : undefined} disabled={session.submitted} className="grid gap-3">
              {assessment.options.map((option) => (
                <label key={option.label} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-xl leading-snug ${answer === option.value ? "border-primary bg-tint-blue font-bold" : "border-border bg-card hover:border-primary"}`}>
                  <input type="radio" name={`${assessment.key}-${step}`} checked={answer === option.value} onChange={() => { setMentalHealthAnswer(assessment.key, step, option.value); setAttempted(false); }} className="h-6 w-6 shrink-0 accent-primary" />
                  <span className="min-w-0 flex-1">{option.label}</span>
                  {assessment.key === "gad7" && <span className="flex shrink-0 gap-1" aria-hidden="true">{[1, 2, 3].map((segment) => <span key={segment} className={`h-5 w-3 rounded-sm border border-primary ${typeof option.value === "number" && segment <= option.value ? "bg-primary" : "bg-card"}`} />)}</span>}
                  {answer === option.value && <Check className="size-6 shrink-0 text-primary" aria-hidden="true" />}
                </label>
              ))}
            </fieldset>
            {attempted && <p id="mental-error" role="alert" className="mt-4 text-xl font-bold text-destructive">Please choose an answer before continuing.</p>}
          </>
        ) : (
          <>
            <CircleCheck className="mb-5 size-14 text-tint-green-strong" aria-hidden="true" />
            <h2 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-snug outline-none">{final && complete ? "Mental Health Assessment completed" : `${assessment.title} completed`}</h2>
            <p className="mt-5 text-xl text-muted-foreground">{answered} / {total} answered</p>
            {nextAssessment && <p className="mt-6 text-2xl font-bold">Next: {nextAssessment.title}</p>}
            {final && <div className="mt-6 divide-y-2 divide-border">{MENTAL_HEALTH_ASSESSMENTS.map((item) => <p key={item.key} className="flex flex-wrap justify-between gap-2 py-3 text-xl"><span>{item.title}</span><span className="font-bold text-tint-green-strong">{data?.[item.key].filter((value) => value !== null).length ?? 0} / {item.questions.length}</span></p>)}</div>}
          </>
        )}
        <div className="mt-auto pt-10">
          <div className="grid grid-cols-2 gap-3">
            {view === "intro" && group === 0 ? <Button asChild variant="outline" className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><Link to="/main-menu"><ArrowLeft /> Back</Link></Button> : <Button variant="outline" onClick={back} className="min-h-14 border-2 text-xl text-primary [&_svg]:size-6"><ArrowLeft /> Back</Button>}
            {view === "question" ? <Button onClick={next} className="min-h-14 text-xl [&_svg]:size-6">Next <ArrowRight /></Button> : view === "intro" ? <Button onClick={() => setMentalHealthPosition({ group, step: 0, view: "question" })} className="min-h-14 whitespace-normal py-3 text-xl [&_svg]:size-6">{answered > 0 ? "Review answers" : "Begin"} <ArrowRight /></Button> : !final ? <Button onClick={() => setMentalHealthPosition({ group: group + 1, step: 0, view: "intro" })} className="min-h-14 text-xl [&_svg]:size-6">Continue <ArrowRight /></Button> : <Button asChild className="min-h-14 whitespace-normal py-3 text-xl [&_svg]:size-6"><Link to="/main-menu"><Home /> Main Menu</Link></Button>}
          </div>
          {view === "summary" && !final && <Button asChild variant="outline" className="mt-3 min-h-14 w-full text-xl text-primary [&_svg]:size-6"><Link to="/main-menu"><Home /> Return to Main Menu</Link></Button>}
        </div>
      </main>
    </div>
  );
}