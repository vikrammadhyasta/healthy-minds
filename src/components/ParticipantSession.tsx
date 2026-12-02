import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { emptyParticipantInfo, generateParticipantId, parseParticipantSession, PARTICIPANT_STORAGE_KEY, participantInfoSchema, type ParticipantField, type ParticipantSession } from "@/lib/participant-info";
import { emptyMentalHealthData, mentalHealthDataSchema, mentalHealthPositionSchema, MENTAL_HEALTH_ASSESSMENTS, type MentalHealthGroup, type MentalHealthPosition } from "@/lib/mental-health";
import { emptyDigitalLiteracyData, digitalLiteracyDataSchema, digitalLiteracyPositionSchema, type DigitalLiteracyAnswer, type DigitalLiteracyPosition } from "@/lib/digital-literacy";
import { emptyAppFeedbackData, appFeedbackDataSchema, appFeedbackPositionSchema, type AppFeedbackAnswer, type AppFeedbackPosition } from "@/lib/app-feedback";

interface SessionContext {
  session: ParticipantSession | null;
  storageError: boolean;
  setAnswer: (key: ParticipantField, value: string) => void;
  setStep: (step: number) => void;
  regenerateId: () => void;
  setMentalHealthAnswer: (group: MentalHealthGroup, step: number, value: string | number) => void;
  setMentalHealthPosition: (position: MentalHealthPosition) => void;
  setDigitalLiteracyAnswer: (step: number, answer: DigitalLiteracyAnswer) => void;
  setDigitalLiteracyPosition: (position: DigitalLiteracyPosition) => void;
  setAppFeedbackAnswer: (step: number, value: AppFeedbackAnswer) => void;
  setAppFeedbackPosition: (position: AppFeedbackPosition) => void;
  markSubmitted: () => void;
  startNewParticipant: () => void;
}

const Context = createContext<SessionContext | null>(null);

function createInitialSession(): ParticipantSession {
  return {
    participantInfo: emptyParticipantInfo(generateParticipantId()),
    submitted: false,
    step: 0,
    mentalHealthByParticipantId: {},
    mentalHealthPosition: { group: 0, step: 0, view: "intro" },
    digitalLiteracyByParticipantId: {},
    digitalLiteracyPosition: { step: 0, view: "question" },
    appFeedbackByParticipantId: {},
    appFeedbackPosition: { step: 0, view: "question" },
  };
}

export function ParticipantSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ParticipantSession | null>(null);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    let saved: ParticipantSession | null = null;
    try {
      const raw = localStorage.getItem(PARTICIPANT_STORAGE_KEY);
      if (raw) saved = parseParticipantSession(raw);
    } catch {
      setStorageError(true);
    }
    const initial = saved ?? createInitialSession();
    setSession(initial);
    try {
      localStorage.setItem(PARTICIPANT_STORAGE_KEY, JSON.stringify(initial));
    } catch {
      setStorageError(true);
    }
  }, []);

  function persist(next: ParticipantSession) {
    setSession(next);
    try {
      localStorage.setItem(PARTICIPANT_STORAGE_KEY, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function setAnswer(key: ParticipantField, value: string) {
    if (!session || session.submitted || key === "participantId") return;
    const result = participantInfoSchema.safeParse({ ...session.participantInfo, [key]: value });
    if (result.success) persist({ ...session, participantInfo: result.data });
  }

  function setStep(step: number) {
    if (session && Number.isInteger(step) && step >= 0 && step < 13) persist({ ...session, step });
  }

  function regenerateId() {
    if (!session || session.submitted) return;
    const oldId = session.participantInfo.participantId;
    const participantId = generateParticipantId();
    const mentalHealthByParticipantId = { ...session.mentalHealthByParticipantId };
    const answers = mentalHealthByParticipantId[oldId];
    delete mentalHealthByParticipantId[oldId];
    if (answers) mentalHealthByParticipantId[participantId] = answers;
    const digitalLiteracyByParticipantId = { ...session.digitalLiteracyByParticipantId };
    const digitalAnswers = digitalLiteracyByParticipantId[oldId];
    delete digitalLiteracyByParticipantId[oldId];
    if (digitalAnswers) digitalLiteracyByParticipantId[participantId] = digitalAnswers;
    const appFeedbackByParticipantId = { ...session.appFeedbackByParticipantId };
    const feedbackAnswers = appFeedbackByParticipantId[oldId];
    delete appFeedbackByParticipantId[oldId];
    if (feedbackAnswers) appFeedbackByParticipantId[participantId] = feedbackAnswers;
    persist({ ...session, participantInfo: { ...session.participantInfo, participantId }, mentalHealthByParticipantId, digitalLiteracyByParticipantId, appFeedbackByParticipantId });
  }

  function setMentalHealthAnswer(group: MentalHealthGroup, step: number, value: string | number) {
    if (!session || session.submitted) return;
    const id = session.participantInfo.participantId;
    const data = session.mentalHealthByParticipantId[id] ?? emptyMentalHealthData();
    if (!Number.isInteger(step) || step < 0 || step >= data[group].length) return;
    const result = mentalHealthDataSchema.safeParse({ ...data, [group]: data[group].map((answer, index) => index === step ? value : answer) });
    if (result.success) persist({ ...session, mentalHealthByParticipantId: { ...session.mentalHealthByParticipantId, [id]: result.data } });
  }

  function setMentalHealthPosition(position: MentalHealthPosition) {
    if (!session || !mentalHealthPositionSchema.safeParse(position).success) return;
    const assessment = MENTAL_HEALTH_ASSESSMENTS[position.group];
    if (!assessment || position.step >= assessment.questions.length) return;
    persist({ ...session, mentalHealthPosition: position });
  }

  function setDigitalLiteracyAnswer(step: number, answer: DigitalLiteracyAnswer) {
    if (!session || session.submitted || !Number.isInteger(step) || step < 0 || step > 12) return;
    const id = session.participantInfo.participantId;
    const data = session.digitalLiteracyByParticipantId[id] ?? emptyDigitalLiteracyData();
    const result = digitalLiteracyDataSchema.safeParse({ answers: data.answers.map((previous, index) => index === step ? answer : previous) });
    if (result.success) persist({ ...session, digitalLiteracyByParticipantId: { ...session.digitalLiteracyByParticipantId, [id]: result.data } });
  }

  function setDigitalLiteracyPosition(position: DigitalLiteracyPosition) {
    if (session && digitalLiteracyPositionSchema.safeParse(position).success) persist({ ...session, digitalLiteracyPosition: position });
  }

  function setAppFeedbackAnswer(step: number, value: AppFeedbackAnswer) {
    if (!session || session.submitted || !Number.isInteger(step) || step < 0 || step > 11) return;
    const id = session.participantInfo.participantId;
    const data = session.appFeedbackByParticipantId[id] ?? emptyAppFeedbackData();
    const result = appFeedbackDataSchema.safeParse({ answers: data.answers.map((answer, index) => index === step ? value : answer) });
    if (result.success) persist({ ...session, appFeedbackByParticipantId: { ...session.appFeedbackByParticipantId, [id]: result.data } });
  }

  function setAppFeedbackPosition(position: AppFeedbackPosition) {
    if (session && appFeedbackPositionSchema.safeParse(position).success) persist({ ...session, appFeedbackPosition: position });
  }

  function markSubmitted() {
    if (session && !session.submitted) persist({ ...session, submitted: true });
  }

  function startNewParticipant() {
    persist(createInitialSession());
  }

  return <Context.Provider value={{ session, storageError, setAnswer, setStep, regenerateId, setMentalHealthAnswer, setMentalHealthPosition, setDigitalLiteracyAnswer, setDigitalLiteracyPosition, setAppFeedbackAnswer, setAppFeedbackPosition, markSubmitted, startNewParticipant }}>{children}</Context.Provider>;
}

export function useParticipantSession() {
  const context = useContext(Context);
  if (!context) throw new Error("Participant session provider is required.");
  return context;
}
