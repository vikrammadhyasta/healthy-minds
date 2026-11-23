import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ParticipantSessionProvider, useParticipantSession } from "@/components/ParticipantSession";
import { emptyParticipantInfo, PARTICIPANT_STORAGE_KEY } from "@/lib/participant-info";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Participant session persistence", () => {
  it("keeps the generated ID and answers after stepping and remounting", () => {
    const first = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const id = first.result.current.session?.participantInfo.participantId;
    expect(id).toMatch(/^HM-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/);
    act(() => first.result.current.setAnswer("studyArea", "Kaup"));
    act(() => first.result.current.setStep(2));
    act(() => first.result.current.setAnswer("age", "75"));
    act(() => first.result.current.setStep(1));
    first.unmount();
    const restored = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    expect(restored.result.current.session?.participantInfo.participantId).toBe(id);
    expect(restored.result.current.session?.participantInfo.studyArea).toBe("Kaup");
    expect(restored.result.current.session?.participantInfo.age).toBe("75");
    expect(restored.result.current.session?.step).toBe(1);
  });

  it("regenerates the session ID before submission without clearing answers", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    act(() => hook.result.current.setAnswer("age", "50"));
    const oldId = hook.result.current.session?.participantInfo.participantId;
    act(() => hook.result.current.regenerateId());
    expect(hook.result.current.session?.participantInfo.participantId).not.toBe(oldId);
    expect(hook.result.current.session?.participantInfo.age).toBe("50");
  });

  it("prevents ID regeneration after submission", () => {
    localStorage.setItem(PARTICIPANT_STORAGE_KEY, JSON.stringify({ participantInfo: emptyParticipantInfo("HM-K7R4P9"), submitted: true, step: 0 }));
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    act(() => hook.result.current.regenerateId());
    expect(hook.result.current.session?.participantInfo.participantId).toBe("HM-K7R4P9");
    expect(JSON.parse(localStorage.getItem(PARTICIPANT_STORAGE_KEY) ?? "{}").participantInfo.participantId).toBe("HM-K7R4P9");
  });
});