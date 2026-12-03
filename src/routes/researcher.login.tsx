import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { ArrowLeft, Loader2, LogIn } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ApiError, FORCE_MOCK_API, getResearcherToken, login, setResearcherToken } from "@/lib/api-client";

export const Route = createFileRoute("/researcher/login")({
  head: () => ({ meta: [{ title: "Researcher Login — Healthy Minds" }, { name: "robots", content: "noindex" }] }),
  component: ResearcherLogin,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

function ResearcherLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string | undefined; password?: string | undefined; form?: string | undefined }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (getResearcherToken()) void navigate({ to: "/researcher/dashboard" }); }, [navigate]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ email: f.email?.[0], password: f.password?.[0] });
      return;
    }
    setErrors({}); setLoading(true);
    try {
      const result = await login(parsed.data.email, parsed.data.password);
      setResearcherToken(result.access_token);
      void navigate({ to: "/researcher/dashboard" });
    } catch (error) {
      setErrors({ form: error instanceof ApiError && error.status === 401 ? "Incorrect email or password." : error instanceof Error ? error.message : "Sign in failed." });
    } finally { setLoading(false); }
  }

  const input = "mt-1.5 h-11 w-full rounded-lg border border-input bg-card px-3 text-base outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/30";
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3"><Logo size={44} /><div><p className="text-lg font-semibold">Healthy Minds</p><p className="text-sm text-muted-foreground">Researcher Portal</p></div></div>
        <form onSubmit={onSubmit} noValidate className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Sign in</h1>
          <label className="mt-5 block text-sm font-medium" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} aria-invalid={!!errors.email} />
          {errors.email && <p className="mt-1 text-sm text-destructive">{errors.email}</p>}
          <label className="mt-4 block text-sm font-medium" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} aria-invalid={!!errors.password} />
          {errors.password && <p className="mt-1 text-sm text-destructive">{errors.password}</p>}
          {errors.form && <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{errors.form}</p>}
          <button type="submit" disabled={loading} className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />} Sign In
          </button>
          {FORCE_MOCK_API && <p className="mt-3 text-center text-xs text-muted-foreground">Mock mode: any email and password works.</p>}
        </form>
        <Link to="/" className="mt-5 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={14} /> Back to study</Link>
      </div>
    </main>
  );
}
