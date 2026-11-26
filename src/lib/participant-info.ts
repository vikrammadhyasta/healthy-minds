import { z } from "zod";
import { mentalHealthDataSchema, mentalHealthPositionSchema } from "./mental-health";
import { digitalLiteracyDataSchema, digitalLiteracyPositionSchema } from "./digital-literacy";
import { appFeedbackDataSchema, appFeedbackPositionSchema } from "./app-feedback";

export const PARTICIPANT_STORAGE_KEY = "healthy-minds-session";
export const ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

const choice = <T extends [string, ...string[]]>(values: T) => z.union([z.enum(values), z.literal("")]);
const numericText = z.string().max(20);

export const participantInfoSchema = z.object({
  participantId: z.string().regex(/^HM-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/),
  studyArea: choice(["Alevoor", "Kadekar", "Kaup"]),
  age: numericText,
  gender: choice(["Male", "Female"]),
  maritalStatus: choice(["Married", "Widowed", "Divorced or Separated", "Single"]),
  education: choice(["No schooling", "Primary school", "High school", "Higher secondary", "Diploma", "Graduate", "Postgraduate or above"]),
  religion: choice(["Hindu", "Muslim", "Christian", "Other"]),
  employment: choice(["Employed", "Self-employed", "Homemaker", "Retired", "Unemployed"]),
  monthlyHouseholdIncome: numericText,
  familyType: choice(["Nuclear family", "Joint or extended family"]),
  livingArrangement: choice(["With family", "Away from family"]),
  healthInsurance: choice(["Yes", "No"]),
  medicalCondition: choice(["Yes", "No"]),
});

export interface ParticipantInfoData extends z.infer<typeof participantInfoSchema> {}
export type ParticipantField = keyof ParticipantInfoData;

export interface ParticipantQuestion {
  key: ParticipantField;
  title: string;
  options?: readonly string[];
}

export const PARTICIPANT_QUESTIONS: readonly ParticipantQuestion[] = [
  { key: "participantId", title: "Participant ID" },
  { key: "studyArea", title: "Study area", options: ["Alevoor", "Kadekar", "Kaup"] },
  { key: "age", title: "Age" },
  { key: "gender", title: "Gender", options: ["Male", "Female"] },
  { key: "maritalStatus", title: "Marital status", options: ["Married", "Widowed", "Divorced or Separated", "Single"] },
  { key: "education", title: "Education", options: ["No schooling", "Primary school", "High school", "Higher secondary", "Diploma", "Graduate", "Postgraduate or above"] },
  { key: "religion", title: "Religion", options: ["Hindu", "Muslim", "Christian", "Other"] },
  { key: "employment", title: "Employment", options: ["Employed", "Self-employed", "Homemaker", "Retired", "Unemployed"] },
  { key: "monthlyHouseholdIncome", title: "Monthly household income" },
  { key: "familyType", title: "Family type", options: ["Nuclear family", "Joint or extended family"] },
  { key: "livingArrangement", title: "Living arrangement", options: ["With family", "Away from family"] },
  { key: "healthInsurance", title: "Health insurance coverage", options: ["Yes", "No"] },
  { key: "medicalCondition", title: "Any diagnosed medical condition", options: ["Yes", "No"] },
];

export function generateParticipantId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `HM-${Array.from(bytes, (byte) => ID_ALPHABET.charAt(byte % ID_ALPHABET.length)).join("")}`;
}

export function emptyParticipantInfo(participantId: string): ParticipantInfoData {
  return { participantId, studyArea: "", age: "", gender: "", maritalStatus: "", education: "", religion: "", employment: "", monthlyHouseholdIncome: "", familyType: "", livingArrangement: "", healthInsurance: "", medicalCondition: "" };
}

const ageSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(50).max(120));
const incomeSchema = z.string().regex(/^\d+(\.\d+)?$/).transform(Number).pipe(z.number().finite().nonnegative());

export function fieldError(key: ParticipantField, value: string): string | null {
  if (!value.trim()) return key === "age" || key === "monthlyHouseholdIncome" ? "Please enter a value before continuing." : "Please choose an answer before continuing.";
  if (key === "age") {
    if (!/^\d+$/.test(value)) return "Please enter your age as a whole number.";
    if (!ageSchema.safeParse(value).success) return "Age must be between 50 and 120 years.";
  } else if (key === "monthlyHouseholdIncome") {
    if (!incomeSchema.safeParse(value).success) return "Please enter a non-negative amount (0 or more).";
  } else if (!participantInfoSchema.shape[key].safeParse(value).success) {
    return "Please choose a valid answer.";
  }
  return null;
}

export function isParticipantComplete(data: ParticipantInfoData): boolean {
  return PARTICIPANT_QUESTIONS.every(({ key }) => fieldError(key, data[key]) === null);
}

export const participantSessionSchema = z.object({
  participantInfo: participantInfoSchema,
  submitted: z.boolean().default(false),
  step: z.number().int().min(0).max(12).default(0),
  mentalHealthByParticipantId: z.record(mentalHealthDataSchema).default({}),
  mentalHealthPosition: mentalHealthPositionSchema.default({ group: 0, step: 0, view: "intro" }),
  digitalLiteracyByParticipantId: z.record(digitalLiteracyDataSchema).default({}),
  digitalLiteracyPosition: digitalLiteracyPositionSchema.default({ step: 0, view: "question" }),
  appFeedbackByParticipantId: z.record(appFeedbackDataSchema).default({}),
  appFeedbackPosition: appFeedbackPositionSchema.default({ step: 0, view: "question" }),
});
export type ParticipantSession = z.infer<typeof participantSessionSchema>;

export function parseParticipantSession(raw: string): ParticipantSession | null {
  try {
    const result = participantSessionSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}