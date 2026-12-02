import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CircleCheck, UserPlus } from "lucide-react";
import { useParticipantSession } from "@/components/ParticipantSession";

export const Route = createFileRoute("/thank-you")({
  head: () => ({
    meta: [
      { title: "Thank You — Healthy Minds" },
      { name: "description", content: "Your Healthy Minds study responses have been saved." },
      { property: "og:title", content: "Thank You — Healthy Minds" },
      { property: "og:description", content: "Your Healthy Minds study responses have been saved." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ThankYou,
});

function ThankYou() {
  const { session, startNewParticipant } = useParticipantSession();
  const navigate = useNavigate();

  function handleStartNewParticipant() {
    startNewParticipant();
    void navigate({ to: "/consent" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center px-5 py-10 text-center">
      <CircleCheck size={112} strokeWidth={1.8} className="text-tint-green-strong" aria-hidden />
      <h1 className="mt-7 text-4xl font-bold text-foreground">Thank you!</h1>
      <p className="mt-4 text-2xl leading-relaxed text-foreground">Your responses have been saved.</p>
      <div className="mt-8 w-full rounded-2xl border-2 border-border bg-card p-5 shadow-card">
        <p className="text-lg text-muted-foreground">Participant ID for your reference</p>
        <p className="mt-2 break-all text-3xl font-bold tracking-wide text-primary">{session?.participantInfo.participantId ?? "Loading…"}</p>
      </div>
      <button type="button" onClick={handleStartNewParticipant} className="btn-big mt-9 min-h-16 w-full bg-primary text-xl text-primary-foreground shadow-card hover:opacity-90">
        <UserPlus size={30} aria-hidden /> Start New Participant
      </button>
    </main>
  );
}
