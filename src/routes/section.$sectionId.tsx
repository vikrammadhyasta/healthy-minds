import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { getSection, TINT_CLASSES } from "@/lib/sections";
import { ParticipantInformation } from "@/components/ParticipantInformation";
import { MentalHealthAssessment } from "@/components/MentalHealthAssessment";
import { DigitalLiteracy } from "@/components/DigitalLiteracy";
import { AppFeedback } from "@/components/AppFeedback";

export const Route = createFileRoute("/section/$sectionId")({
  loader: ({ params }) => {
    const section = getSection(params.sectionId);
    if (!section) throw notFound();
    return { id: section.id };
  },
  head: ({ loaderData }) => {
    const s = loaderData ? getSection(loaderData.id) : undefined;
    const title = s ? `${s.title} — Healthy Minds` : "Section — Healthy Minds";
    return {
      meta: [
        { title },
        { name: "description", content: s ? `${s.title} section of the Healthy Minds study.` : "Healthy Minds study section." },
        { property: "og:title", content: title },
        { property: "og:description", content: "A section of the Healthy Minds research study for adults aged 50+." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: SectionPage,
});

function SectionPage() {
  const { id } = Route.useLoaderData();
  if (id === "participant-info") return <ParticipantInformation />;
  if (id === "mental-health") return <MentalHealthAssessment />;
  if (id === "digital-literacy") return <DigitalLiteracy />;
  if (id === "app-feedback") return <AppFeedback />;
  const s = getSection(id);
  if (!s) return null;
  const Icon = s.icon;
  const t = TINT_CLASSES[s.tint];
  return (
    <div className="min-h-dvh">
      <AppHeader title={`${s.number}. ${s.title}`} back sectionId="thinking-memory" />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className={`flex flex-col items-center rounded-2xl border-2 border-border p-8 text-center ${t.bg}`}>
          <span className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-card ${t.icon}`}>
            <Icon size={48} />
          </span>
          <p className="mt-6 text-2xl font-bold leading-relaxed text-foreground">{s.placeholder}</p>
        </div>
        <Link to="/main-menu" className="btn-big mt-8 w-full border-2 border-primary bg-card text-primary hover:bg-secondary">
          <ArrowLeft size={28} /> Back to Main Menu
        </Link>
      </main>
    </div>
  );
}
