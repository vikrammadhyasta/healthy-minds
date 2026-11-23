import { Link } from "@tanstack/react-router";
import { ArrowLeft, Home } from "lucide-react";
import { Logo } from "./Logo";

export function AppHeader({ title, back }: { title: string; back?: boolean }) {
  return (
    <header className="sticky top-0 z-10 border-b-2 border-border bg-card">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        {back ? (
          <Link to="/main-menu" aria-label="Back to Main Menu" className="flex h-14 w-14 items-center justify-center rounded-xl text-primary hover:bg-secondary">
            <ArrowLeft size={30} />
          </Link>
        ) : (
          <Logo size={52} />
        )}
        <h1 className="flex-1 text-center text-2xl font-bold text-foreground">{title}</h1>
        <Link to="/" aria-label="Home" className="flex h-14 w-14 items-center justify-center rounded-xl text-primary hover:bg-secondary">
          <Home size={30} />
        </Link>
      </div>
    </header>
  );
}
