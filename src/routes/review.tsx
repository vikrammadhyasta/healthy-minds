import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { SECTIONS } from "@/lib/sections";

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
  return (
    <div className="min-h-dvh">
      <AppHeader title="Review & Submit" back />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-xl text-muted-foreground">Review & Submit — Coming in next step</p>
        <ul className="mt-6 flex flex-col gap-3">
          {SECTIONS.map((s) => (
            <li key={s.id} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card px-5 py-3">
              <span className="text-xl font-bold">{s.number}. {s.title}</span>
              <span className="text-lg text-muted-foreground">Not started</span>
            </li>
          ))}
        </ul>
        <Link to="/main-menu" className="btn-big mt-8 w-full border-2 border-primary bg-card text-primary hover:bg-secondary">
          <ArrowLeft size={28} /> Back to Main Menu
        </Link>
      </main>
    </div>
  );
}
