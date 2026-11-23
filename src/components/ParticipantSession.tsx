import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { emptyParticipantInfo, generateParticipantId, parseParticipantSession, PARTICIPANT_STORAGE_KEY, participantInfoSchema, type ParticipantField, type ParticipantSession } from "@/lib/participant-info";

interface SessionContext {
  session: ParticipantSession | null;
  storageError: boolean;
  setAnswer: (key: ParticipantField, value: string) => void;
  setStep: (step: number) => void;
  regenerateId: () => void;
}

const Context = createContext<SessionContext | null>(null);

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
    const initial = saved ?? { participantInfo: emptyParticipantInfo(generateParticipantId()), submitted: false, step: 0 };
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
    persist({ ...session, participantInfo: { ...session.participantInfo, participantId: generateParticipantId() } });
  }

  return <Context.Provider value={{ session, storageError, setAnswer, setStep, regenerateId }}>{children}</Context.Provider>;
}

export function useParticipantSession() {
  const context = useContext(Context);
  if (!context) throw new Error("Participant session provider is required.");
  return context;
}