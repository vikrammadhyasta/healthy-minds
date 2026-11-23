import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Healthy Minds — Select your language" },
      { name: "description", content: "Healthy Minds: a research study for adults aged 50+. Choose your language to begin." },
      { property: "og:title", content: "Healthy Minds — Research Study for Adults 50+" },
      { property: "og:description", content: "Choose your language to begin the Healthy Minds study." },
    ],
  }),
  component: LanguageSelect,
});

function LanguageSelect() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-12">
      <div className="flex items-center gap-4">
        <Logo size={96} />
        <div>
          <h1 className="text-4xl font-bold text-foreground">Healthy Minds</h1>
          <p className="mt-1 text-xl text-muted-foreground">A Research Study for Adults Aged 50+</p>
        </div>
      </div>
      <h2 className="mt-14 text-center text-3xl font-bold">Please select your language</h2>
      <div className="mt-8 flex flex-col gap-5">
        <Link to="/main-menu" className="btn-big min-h-16 bg-primary text-2xl text-primary-foreground shadow-card hover:opacity-90">
          English
        </Link>
        <button type="button" disabled aria-disabled="true" className="btn-big min-h-16 cursor-not-allowed border-2 border-dashed border-input bg-muted text-2xl text-muted-foreground">
          ಕನ್ನಡ Kannada <span className="rounded-full bg-secondary px-3 py-1 text-base">Coming Soon</span>
        </button>
      </div>
    </main>
  );
}
