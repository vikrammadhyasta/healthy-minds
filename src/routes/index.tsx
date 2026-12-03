import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Healthy Minds — Select your language" },
      { name: "description", content: "Healthy Minds: a research study for adults aged 50+. Choose your language to begin." },
      { property: "og:title", content: "Healthy Minds — Research Study for Adults 50+" },
      { property: "og:description", content: "Choose your language to begin the Healthy Minds study." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
        <Link to="/consent" className="btn-big min-h-16 bg-primary text-2xl text-primary-foreground shadow-card hover:opacity-90">
          English
        </Link>
      </div>
      <footer className="mt-16 text-center">
        <Link to="/researcher/login" className="text-base text-muted-foreground underline-offset-4 hover:underline">Researcher Login</Link>
      </footer>
    </main>
  );
}
