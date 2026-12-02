import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/consent")({
  head: () => ({
    meta: [
      { title: "Consent to Participate — Healthy Minds" },
      { name: "description", content: "Confirm your participation in the Healthy Minds research study for adults aged 50+." },
      { property: "og:title", content: "Consent to Participate — Healthy Minds" },
      { property: "og:description", content: "Confirm your participation before starting the Healthy Minds research study." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Consent,
});

function Consent() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
      <div className="flex items-center gap-4">
        <Logo size={72} />
        <h1 className="text-3xl font-bold text-foreground">Healthy Minds</h1>
      </div>
      <section className="mt-8 rounded-2xl border-2 border-border bg-card p-6 shadow-card" aria-labelledby="consent-heading">
        <ShieldCheck size={52} className="text-tint-green-strong" aria-hidden />
        <h2 id="consent-heading" className="mt-5 text-3xl font-bold leading-tight text-foreground">Consent to participate</h2>
        <p className="mt-5 text-xl leading-relaxed text-foreground">
          I confirm that I agree to participate in the Healthy Minds research study for adults aged 50 years and above.
        </p>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          By selecting “I Agree &amp; Start”, you confirm that you are willing to answer the study questions.
        </p>
      </section>
      <Link to="/main-menu" className="btn-big mt-8 min-h-16 w-full bg-tint-green-strong text-xl text-card shadow-card hover:opacity-90">
        I Agree &amp; Start <ArrowRight size={30} aria-hidden />
      </Link>
      <Link to="/" className="mt-5 min-h-14 text-center text-lg font-bold text-primary underline underline-offset-4">
        Back to language selection
      </Link>
    </main>
  );
}
