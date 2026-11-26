import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, CircleCheck } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { SECTIONS, TINT_CLASSES } from "@/lib/sections";
import { useParticipantSession } from "@/components/ParticipantSession";
import { StudyProgress } from "@/components/StudyProgress";
import { calculateStudyProgress, type ProgressSectionId } from "@/lib/study-progress";

export const Route = createFileRoute("/main-menu")({
  head: () => ({
    meta: [
      { title: "Main Menu — Healthy Minds" },
      { name: "description", content: "Choose a section of the Healthy Minds study to complete." },
      { property: "og:title", content: "Main Menu — Healthy Minds" },
      { property: "og:description", content: "Choose a section of the Healthy Minds study to complete." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MainMenu,
});

function MainMenu() {
  const { session } = useParticipantSession();
  const progress = calculateStudyProgress(session);
  return (
    <div className="min-h-dvh">
      <AppHeader title="Main Menu" />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="mb-6 border-b-2 border-border pb-6"><StudyProgress overall /></div>
        <ul className="flex flex-col gap-4">
          {SECTIONS.map((s) => {
            const t = TINT_CLASSES[s.tint];
            const Icon = s.icon;
             const sectionId = s.id as ProgressSectionId;
             const sectionProgress = progress.sections[sectionId];
            return (
              <li key={s.id}>
                <Link
                  to="/section/$sectionId"
                  params={{ sectionId: s.id }}
                  className={`flex min-h-24 items-center gap-4 rounded-2xl border-2 border-border p-4 shadow-card hover:border-primary ${t.bg}`}
                >
                  <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-card ${t.icon}`}>
                    <Icon size={38} strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xl font-bold leading-snug text-foreground">
                      {s.number}. {s.title}
                    </span>
                    <StudyProgress sectionId={sectionId} compact />
                    {sectionProgress.total > 0 && sectionProgress.answered === sectionProgress.total && (
                      <span className="mt-1 flex items-center gap-2 text-lg font-bold text-tint-green-strong"><CircleCheck size={22} /> Completed</span>
                    )}
                  </div>
                  <ChevronRight size={30} className="shrink-0 text-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
        <Link to="/review" className="btn-big mt-8 w-full bg-primary text-primary-foreground shadow-card hover:opacity-90">
          Review &amp; Submit <ArrowRight size={28} />
        </Link>
      </main>
    </div>
  );
}
