import type { SurveySubmissionPayload } from "./submission";
import { scoreMentalHealth } from "./scoring";
import { DIGITAL_LITERACY_QUESTIONS } from "./digital-literacy";

export const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] as string | undefined) || "http://127.0.0.1:8000";
export const FORCE_MOCK_API = import.meta.env["VITE_USE_MOCK_API"] === "true";
export const RESEARCHER_TOKEN_KEY = "healthy-minds-researcher-token";
const MOCK_SUBMISSIONS_KEY = "healthy-minds-mock-submissions";
const MOCK_TOKEN = "mock-researcher-token";

export const STUDY_AREAS = ["Alevoor", "Kadekar", "Kaup"] as const;

export interface ResearcherUser { id: string; email: string; name?: string }
export interface LoginResponse { access_token: string; token_type: string; user: ResearcherUser }
export interface ResearcherSummary {
  totalParticipants: number;
  byStudyArea: Record<string, number>;
  averageScores: { gds15: number; gad7: number; somatic: number };
}
export interface ParticipantRow {
  participantId: string; studyArea: string; age: number | string; gender: string;
  gds15Score: number; gad7Score: number; somaticScore: number; submittedAt: string;
}
export interface ParticipantDetail extends SurveySubmissionPayload {
  scores: { gds15: number; gad7: number; somatic: number };
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// ---------- token ----------
export function getResearcherToken(): string | null {
  try { return typeof window === "undefined" ? null : window.localStorage.getItem(RESEARCHER_TOKEN_KEY); } catch { return null; }
}
export function setResearcherToken(token: string) { window.localStorage.setItem(RESEARCHER_TOKEN_KEY, token); }
export function clearResearcherToken() { try { window.localStorage.removeItem(RESEARCHER_TOKEN_KEY); } catch { /* ignore */ } }
export const isMockToken = (token: string | null) => token === MOCK_TOKEN;

// ---------- transport ----------
/** Runs the real request; uses the mock when forced or when the backend cannot be reached at all. */
async function withMock<T>(real: () => Promise<T>, mock: () => T | Promise<T>, allowFallback = true): Promise<T> {
  if (FORCE_MOCK_API) return mock();
  try {
    return await real();
  } catch (error) {
    if (allowFallback && error instanceof TypeError) return mock(); // network failure / unreachable
    throw error;
  }
}

async function request(path: string, init: RequestInit = {}, auth = false): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (auth) {
    const token = getResearcherToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try { const body = await response.json(); if (typeof body?.detail === "string") message = body.detail; } catch { /* non-JSON */ }
    if (response.status === 401 && auth) clearResearcherToken();
    throw new ApiError(message, response.status);
  }
  return response;
}

// ---------- mock data ----------
function readMockSubmissions(): SurveySubmissionPayload[] {
  try { return JSON.parse(window.localStorage.getItem(MOCK_SUBMISSIONS_KEY) ?? "[]"); } catch { return []; }
}

function seedSubmission(index: number): SurveySubmissionPayload {
  const pick = <T,>(values: readonly T[], offset = 0) => values[(index + offset) % values.length]!;
  const id = `HM-DEMO${String.fromCharCode(65 + index)}${index + 2}`.slice(0, 9);
  return {
    participantId: id,
    submittedAt: new Date(Date.UTC(2026, 10, 10 + index * 2, 9 + index)).toISOString(),
    consentAccepted: true, language: "en",
    participantInfo: {
      participantId: id, studyArea: pick(STUDY_AREAS), age: String(54 + index * 4), gender: pick(["Female", "Male"] as const),
      maritalStatus: pick(["Married", "Widowed", "Single"] as const), education: pick(["Primary school", "High school", "Graduate"] as const),
      religion: pick(["Hindu", "Muslim", "Christian"] as const), employment: pick(["Retired", "Homemaker", "Self-employed"] as const),
      monthlyHouseholdIncome: String(15000 + index * 5000), familyType: pick(["Nuclear family", "Joint or extended family"] as const),
      livingArrangement: "With family", healthInsurance: pick(["Yes", "No"] as const), medicalCondition: pick(["No", "Yes"] as const),
    },
    mentalHealth: {
      gds15: Array.from({ length: 15 }, (_, i) => ((i + index) % 3 === 0 ? "Yes" : "No")),
      gad7: Array.from({ length: 7 }, (_, i) => (i + index) % 4),
      somatic: Array.from({ length: 8 }, (_, i) => (i * index) % 5),
    },
    digitalLiteracy: { answers: DIGITAL_LITERACY_QUESTIONS.map((q, i) => ({ selected: [q.options[(i + index) % q.options.length]!], other: "" })) },
    appFeedback: { answers: Array.from({ length: 12 }, (_, i) => 3 + ((i + index) % 3)) },
  } as SurveySubmissionPayload;
}

function mockAll(): ParticipantDetail[] {
  return [...readMockSubmissions(), ...Array.from({ length: 6 }, (_, i) => seedSubmission(i))]
    .map((s) => ({ ...s, scores: scoreMentalHealth(s.mentalHealth) }));
}

function toRow(d: ParticipantDetail): ParticipantRow {
  return { participantId: d.participantId, studyArea: d.participantInfo.studyArea, age: d.participantInfo.age, gender: d.participantInfo.gender,
    gds15Score: d.scores.gds15, gad7Score: d.scores.gad7, somaticScore: d.scores.somatic, submittedAt: d.submittedAt };
}

export function buildSummary(rows: ParticipantRow[]): ResearcherSummary {
  const avg = (key: "gds15Score" | "gad7Score" | "somaticScore") => rows.length ? Math.round((rows.reduce((t, r) => t + r[key], 0) / rows.length) * 10) / 10 : 0;
  return {
    totalParticipants: rows.length,
    byStudyArea: Object.fromEntries(STUDY_AREAS.map((area) => [area, rows.filter((r) => r.studyArea === area).length])),
    averageScores: { gds15: avg("gds15Score"), gad7: avg("gad7Score"), somatic: avg("somaticScore") },
  };
}

export function rowsToCsv(rows: ParticipantRow[]): string {
  const header = ["participant_id", "study_area", "age", "gender", "gds15_score", "gad7_score", "somatic_score", "submitted_at"];
  const escape = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  return [header.join(","), ...rows.map((r) => [r.participantId, r.studyArea, r.age, r.gender, r.gds15Score, r.gad7Score, r.somaticScore, r.submittedAt].map(escape).join(","))].join("\n");
}

// ---------- normalizers ----------
function normalizeSummary(raw: Record<string, unknown>): ResearcherSummary {
  if ("totalParticipants" in raw && typeof raw.averageScores === "object" && raw.averageScores !== null) {
    return raw as unknown as ResearcherSummary;
  }
  const byAreaRaw = (raw.by_study_area ?? {}) as Record<string, number>;
  const byStudyArea = Object.fromEntries(STUDY_AREAS.map((a) => [a, byAreaRaw[a] ?? 0]));
  return {
    totalParticipants: Number(raw.total_participants ?? 0),
    byStudyArea,
    averageScores: {
      gds15: Number(raw.average_gds15_score ?? 0),
      gad7: Number(raw.average_gad7_score ?? 0),
      somatic: Number(raw.average_somatic_score ?? 0),
    },
  };
}

function normalizeParticipantRow(r: Record<string, unknown>): ParticipantRow {
  return {
    participantId: String(r.participantId ?? r.participant_id ?? ""),
    studyArea: String(r.studyArea ?? r.study_area ?? ""),
    age: (r.age as number | string) ?? "",
    gender: String(r.gender ?? ""),
    gds15Score: Number(r.gds15Score ?? r.gds15_score ?? 0),
    gad7Score: Number(r.gad7Score ?? r.gad7_score ?? 0),
    somaticScore: Number(r.somaticScore ?? r.somatic_score ?? 0),
    submittedAt: String(r.submittedAt ?? r.submitted_at ?? ""),
  };
}

function normalizeParticipantDetail(raw: Record<string, unknown>): ParticipantDetail {
  if ("participantInfo" in raw && "mentalHealth" in raw && "scores" in raw) {
    return raw as unknown as ParticipantDetail;
  }
  const demo = (raw.demographics ?? {}) as Record<string, unknown>;
  const scoresRaw = (raw.scores ?? {}) as Record<string, unknown>;
  const gdsObj = (raw.gds15 ?? {}) as Record<string, unknown>;
  const gadObj = (raw.gad7 ?? {}) as Record<string, unknown>;
  const somObj = (raw.somatic ?? {}) as Record<string, unknown>;
  const fbObj = (raw.app_feedback ?? {}) as Record<string, unknown>;
  const dlRaw = raw.digital_literacy;

  const participantId = String(raw.participant_id ?? "");
  const gds15 = Array.from({ length: 15 }, (_, i) => (gdsObj[`q${i + 1}`] ? "Yes" : "No")) as ("Yes" | "No")[];
  const gad7 = Array.from({ length: 7 }, (_, i) => Number(gadObj[`q${i + 1}`] ?? 0));
  const somatic = Array.from({ length: 8 }, (_, i) => Number(somObj[`q${i + 1}`] ?? 0));
  const feedbackAnswers = Array.from({ length: 12 }, (_, i) => {
    const val = fbObj[`q${i + 1}`];
    return val === null || val === undefined ? null : (Number(val) as 1 | 2 | 3 | 4 | 5);
  });

  const dlAnswers = Array.isArray(dlRaw)
    ? dlRaw.map((item) => ({
        selected: Array.isArray((item as { selected?: unknown[] }).selected)
          ? ((item as { selected: unknown[] }).selected.map(String))
          : [],
        other: String((item as { other?: unknown }).other ?? ""),
      }))
    : [];

  return {
    participantId,
    submittedAt: String(raw.submitted_at ?? ""),
    consentAccepted: true,
    language: String(raw.language ?? "en"),
    participantInfo: {
      participantId,
      studyArea: String(raw.study_area ?? "") as SurveySubmissionPayload["participantInfo"]["studyArea"],
      age: String(demo.age ?? ""),
      gender: String(demo.gender ?? "") as SurveySubmissionPayload["participantInfo"]["gender"],
      maritalStatus: String(demo.marital_status ?? "") as SurveySubmissionPayload["participantInfo"]["maritalStatus"],
      education: String(demo.education ?? "") as SurveySubmissionPayload["participantInfo"]["education"],
      religion: String(demo.religion ?? "") as SurveySubmissionPayload["participantInfo"]["religion"],
      employment: String(demo.employment ?? "") as SurveySubmissionPayload["participantInfo"]["employment"],
      monthlyHouseholdIncome: String(demo.monthly_household_income ?? ""),
      familyType: String(demo.family_type ?? "") as SurveySubmissionPayload["participantInfo"]["familyType"],
      livingArrangement: String(demo.living_arrangement ?? "") as SurveySubmissionPayload["participantInfo"]["livingArrangement"],
      healthInsurance: String(demo.health_insurance ?? "") as SurveySubmissionPayload["participantInfo"]["healthInsurance"],
      medicalCondition: String(demo.diagnosed_medical_condition ?? "") as SurveySubmissionPayload["participantInfo"]["medicalCondition"],
    },
    mentalHealth: { gds15, gad7, somatic },
    digitalLiteracy: { answers: dlAnswers },
    appFeedback: { answers: feedbackAnswers },
    scores: {
      gds15: Number(scoresRaw.gds15_score ?? 0),
      gad7: Number(scoresRaw.gad7_score ?? 0),
      somatic: Number(scoresRaw.somatic_score ?? 0),
    },
  };
}

// ---------- endpoints ----------
export async function postSubmission(payload: SurveySubmissionPayload): Promise<{ mock: boolean }> {
  return withMock<{ mock: boolean }>(
    async () => { await request("/api/v1/submissions", { method: "POST", body: JSON.stringify(payload) }); return { mock: false }; },
    () => {
      try { window.localStorage.setItem(MOCK_SUBMISSIONS_KEY, JSON.stringify([payload, ...readMockSubmissions()])); } catch { /* ignore */ }
      return { mock: true };
    },
  );
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  return withMock(
    async () => (await request("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) })).json(),
    () => ({ access_token: MOCK_TOKEN, token_type: "bearer", user: { id: "mock", email, name: "Preview Researcher" } }),
    false,
  );
}

/** Researcher reads use mock data when the session itself is a mock (preview) session. */
const researcherMock = <T,>(real: () => Promise<T>, mock: () => T) =>
  isMockToken(getResearcherToken()) ? Promise.resolve(mock()) : withMock(real, mock, false);

export const fetchSummary = () => researcherMock<ResearcherSummary>(
  async () => normalizeSummary(await (await request("/api/v1/researcher/summary", {}, true)).json()),
  () => buildSummary(mockAll().map(toRow)),
);

export const fetchParticipants = () => researcherMock<ParticipantRow[]>(
  async () => {
    const data = await (await request("/api/v1/researcher/participants", {}, true)).json();
    const list = Array.isArray(data) ? data : Array.isArray(data?.participants) ? data.participants : [];
    return list.map((item: Record<string, unknown>) => normalizeParticipantRow(item));
  },
  () => mockAll().map(toRow),
);

export const fetchParticipantDetail = (participantId: string) => researcherMock<ParticipantDetail>(
  async () => normalizeParticipantDetail(await (await request(`/api/v1/researcher/participants/${encodeURIComponent(participantId)}`, {}, true)).json()),
  () => { const found = mockAll().find((d) => d.participantId === participantId); if (!found) throw new ApiError("Participant not found", 404); return found; },
);

export async function downloadExport(format: "csv" | "xlsx"): Promise<{ mock: boolean }> {
  let blob: Blob; let filename = `healthy-minds-export.${format}`; let mock = false;
  if (isMockToken(getResearcherToken()) || FORCE_MOCK_API) {
    blob = new Blob([rowsToCsv(mockAll().map(toRow))], { type: "text/csv" });
    filename = "healthy-minds-export-preview.csv"; mock = true;
  } else {
    blob = await (await request(`/api/v1/researcher/export?format=${format}`, {}, true)).blob();
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  return { mock };
}
