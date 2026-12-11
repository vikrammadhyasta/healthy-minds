import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Download, Eye, Loader2, LogOut, Search, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import {
  ApiError, STUDY_AREAS, clearResearcherToken, downloadExport, fetchParticipantDetail, fetchParticipants, fetchSummary,
  getResearcherToken, isMockToken, type ParticipantDetail,
} from "@/lib/api-client";
import { PARTICIPANT_QUESTIONS } from "@/lib/participant-info";
import { MENTAL_HEALTH_ASSESSMENTS } from "@/lib/mental-health";
import { DIGITAL_LITERACY_QUESTIONS } from "@/lib/digital-literacy";
import { APP_FEEDBACK_OPTIONS, APP_FEEDBACK_STATEMENTS } from "@/lib/app-feedback";

export const Route = createFileRoute("/researcher/dashboard")({
  head: () => ({ meta: [{ title: "Researcher Dashboard — Healthy Minds" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const t = getResearcherToken();
    if (!t) void navigate({ to: "/researcher/login", replace: true });
    setToken(t);
  }, [navigate]);

  if (!token) return <div className="flex min-h-dvh items-center justify-center text-muted-foreground"><Loader2 className="animate-spin" /></div>;
  return <DashboardContent mock={isMockToken(token)} onLogout={() => { clearResearcherToken(); void navigate({ to: "/researcher/login" }); }} />;
}

function DashboardContent({ mock, onLogout }: { mock: boolean; onLogout: () => void }) {
  const navigate = useNavigate();
  const summary = useQuery({ queryKey: ["researcher", "summary"], queryFn: fetchSummary });
  const participants = useQuery({ queryKey: ["researcher", "participants"], queryFn: fetchParticipants });
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState("");

  const unauthorized = [summary.error, participants.error].some((e) => e instanceof ApiError && e.status === 401);
  useEffect(() => { if (unauthorized) { clearResearcherToken(); void navigate({ to: "/researcher/login" }); } }, [unauthorized, navigate]);

  const rows = useMemo(() => {
    const list = Array.isArray(participants.data) ? participants.data : [];
    return list.filter(
      (r) =>
        r.participantId.toLowerCase().includes(search.trim().toLowerCase()) &&
        (area === "All" || r.studyArea === area),
    );
  }, [participants.data, search, area]);

  async function onExport(format: "csv" | "xlsx") {
    setExporting(format); setExportError("");
    try { await downloadExport(format); } catch (e) { setExportError(e instanceof Error ? e.message : "Export failed."); } finally { setExporting(null); }
  }

  const s = summary.data;
  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Logo size={36} />
          <div className="min-w-0 flex-1"><p className="font-semibold">Healthy Minds</p><p className="text-xs text-muted-foreground">Researcher Dashboard</p></div>
          {mock && <span className="rounded-full bg-tint-orange px-2.5 py-1 text-xs font-medium">Preview data</span>}
          <button type="button" onClick={onLogout} className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted"><LogOut size={16} /> Logout</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {(summary.error || participants.error) && !unauthorized && <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">Could not load data: {(summary.error ?? participants.error)?.message}</p>}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Total Participants" value={s?.totalParticipants} />
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">By Study Area</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {STUDY_AREAS.map((a) => <div key={a}><p className="text-2xl font-semibold">{s ? s.byStudyArea[a] ?? 0 : "–"}</p><p className="text-xs text-muted-foreground">{a}</p></div>)}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Average Scores</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {([["GDS-15", s?.averageScores.gds15, 15], ["GAD-7", s?.averageScores.gad7, 21], ["Somatic", s?.averageScores.somatic, 32]] as const).map(([l, v, max]) =>
                <div key={l}><p className="text-2xl font-semibold">{v ?? "–"}<span className="text-xs font-normal text-muted-foreground">/{max}</span></p><p className="text-xs text-muted-foreground">{l}</p></div>)}
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
            <h2 className="text-lg font-semibold md:flex-1">Participants</h2>
            <label className="relative"><span className="sr-only">Search by Participant ID</span>
              <Search size={16} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Participant ID" className="h-9 w-full rounded-lg border border-input pr-3 pl-8 text-sm md:w-56" />
            </label>
            <label><span className="sr-only">Filter by Study Area</span>
              <select value={area} onChange={(e) => setArea(e.target.value)} className="h-9 w-full rounded-lg border border-input bg-card px-2 text-sm md:w-36">
                {["All", ...STUDY_AREAS].map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => onExport("csv")} disabled={!!exporting} className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted disabled:opacity-60">{exporting === "csv" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Download CSV</button>
              <button type="button" onClick={() => onExport("xlsx")} disabled={!!exporting} className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-60">{exporting === "xlsx" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Download Excel (.xlsx)</button>
            </div>
          </div>
          {exportError && <p role="alert" className="px-4 pt-3 text-sm text-destructive">{exportError}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-xs text-muted-foreground uppercase">
                <tr>{["Participant ID", "Study Area", "Age", "Gender", "GDS-15", "GAD-7", "Somatic", "Submitted", ""].map((h) => <th key={h} className="px-4 py-2.5 font-medium whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {participants.isLoading && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>}
                {!participants.isLoading && rows.length === 0 && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">No participants match.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.participantId} className="border-t border-border">
                    <td className="px-4 py-2.5 font-mono font-medium">{r.participantId}</td>
                    <td className="px-4 py-2.5">{r.studyArea}</td><td className="px-4 py-2.5">{r.age}</td><td className="px-4 py-2.5">{r.gender}</td>
                    <td className="px-4 py-2.5">{r.gds15Score}</td><td className="px-4 py-2.5">{r.gad7Score}</td><td className="px-4 py-2.5">{r.somaticScore}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{new Date(r.submittedAt).toLocaleDateString()}</td>
                    <td className="px-4 py-2.5"><button type="button" onClick={() => setSelected(r.participantId)} className="flex items-center gap-1 whitespace-nowrap text-primary hover:underline"><Eye size={15} /> View Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      {selected && <DetailDrawer participantId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return <div className="rounded-xl border border-border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-4xl font-semibold">{value ?? "–"}</p></div>;
}

function DetailDrawer({ participantId, onClose }: { participantId: string; onClose: () => void }) {
  const detail = useQuery({ queryKey: ["researcher", "participant", participantId], queryFn: () => fetchParticipantDetail(participantId) });
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-foreground/30" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={`Participant ${participantId}`} className="h-full w-full max-w-2xl overflow-y-auto bg-card shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-5 py-3">
          <h2 className="font-mono text-lg font-semibold">{participantId}</h2>
          <button type="button" onClick={onClose} aria-label="Close details" className="rounded-md p-1.5 hover:bg-muted"><X size={20} /></button>
        </div>
        <div className="space-y-6 p-5 text-sm">
          {detail.isLoading && <p className="text-muted-foreground">Loading…</p>}
          {detail.error && <p className="text-destructive">{detail.error.message}</p>}
          {detail.data && <DetailBody d={detail.data} />}
        </div>
      </aside>
    </div>
  );
}

function Block({ title, children, badge }: { title: string; children: React.ReactNode; badge?: string }) {
  return <section><h3 className="mb-2 flex items-center gap-2 font-semibold">{title}{badge && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">{badge}</span>}</h3><div className="divide-y divide-border rounded-lg border border-border">{children}</div></section>;
}
function Row({ q, a }: { q: string; a: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-3 py-2"><span className="min-w-0 text-muted-foreground">{q}</span><span className="text-right font-medium">{a}</span></div>;
}

function DetailBody({ d }: { d: ParticipantDetail }) {
  const maxes = { gds15: 15, gad7: 21, somatic: 32 } as const;
  return (
    <>
      <p className="text-muted-foreground">Submitted {new Date(d.submittedAt).toLocaleString()} · Language: {d.language} · Consent: {d.consentAccepted ? "Yes" : "No"}</p>
      <Block title="Socio-Demographic">{PARTICIPANT_QUESTIONS.filter((q) => q.key !== "participantId").map((q) => <Row key={q.key} q={q.title} a={d.participantInfo[q.key] || "—"} />)}</Block>
      {MENTAL_HEALTH_ASSESSMENTS.map((a) => (
        <Block key={a.key} title={a.title} badge={`Score ${d.scores[a.key]}/${maxes[a.key]}`}>
          {a.questions.map((q, i) => { const v = d.mentalHealth[a.key][i]; return <Row key={q} q={`${i + 1}. ${q}`} a={a.options.find((o) => o.value === v)?.label ?? String(v ?? "—")} />; })}
        </Block>
      ))}
      <Block title="Technology Use & Digital Literacy">
        {DIGITAL_LITERACY_QUESTIONS.map((q, i) => { const ans = d.digitalLiteracy.answers[i]; return <Row key={q.title} q={`${i + 1}. ${q.title}`} a={ans ? [...ans.selected.filter((s) => s !== q.otherOption), ...(ans.other ? [`Other: ${ans.other}`] : [])].join(", ") || "—" : "—"} />; })}
      </Block>
      <Block title="App Feedback">
        {APP_FEEDBACK_STATEMENTS.map((q, i) => { const v = d.appFeedback.answers[i]; return <Row key={q} q={`${i + 1}. ${q}`} a={v ? `${v} · ${APP_FEEDBACK_OPTIONS.find((o) => o.value === v)?.label}` : "—"} />; })}
      </Block>
    </>
  );
}
