import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ParticipantSessionProvider, useParticipantSession } from "@/components/ParticipantSession";
import { emptyParticipantInfo, PARTICIPANT_STORAGE_KEY } from "@/lib/participant-info";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Participant session persistence", () => {
  it("persists mental health answers under the active ID and restores the cursor", () => {
    const first = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const id = first.result.current.session?.participantInfo.participantId;
    if (!id) throw new Error("Missing participant ID");
    act(() => first.result.current.setMentalHealthAnswer("gds15", 0, "Yes"));
    act(() => first.result.current.setMentalHealthAnswer("gad7", 0, 0));
    act(() => first.result.current.setMentalHealthAnswer("somatic", 7, 4));
    act(() => first.result.current.setMentalHealthPosition({ group: 2, step: 7, view: "question" }));
    first.unmount();
    const restored = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    expect(restored.result.current.session?.mentalHealthByParticipantId[id]?.gds15[0]).toBe("Yes");
    expect(restored.result.current.session?.mentalHealthByParticipantId[id]?.gad7[0]).toBe(0);
    expect(restored.result.current.session?.mentalHealthByParticipantId[id]?.somatic[7]).toBe(4);
    expect(restored.result.current.session?.mentalHealthPosition).toEqual({ group: 2, step: 7, view: "question" });
  });

  it("keeps mental health responses attached to a regenerated participant ID", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const oldId = hook.result.current.session?.participantInfo.participantId;
    if (!oldId) throw new Error("Missing participant ID");
    act(() => hook.result.current.setMentalHealthAnswer("gds15", 0, "No"));
    act(() => hook.result.current.regenerateId());
    const id = hook.result.current.session?.participantInfo.participantId;
    if (!id) throw new Error("Missing regenerated ID");
    expect(hook.result.current.session?.mentalHealthByParticipantId[id]?.gds15[0]).toBe("No");
    expect(hook.result.current.session?.mentalHealthByParticipantId[oldId]).toBeUndefined();
  });

  it("rejects invalid response values and out-of-range question positions", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    act(() => hook.result.current.setMentalHealthAnswer("gad7", 0, 4));
    act(() => hook.result.current.setMentalHealthAnswer("gds15", 15, "Yes"));
    act(() => hook.result.current.setMentalHealthPosition({ group: 1, step: 7, view: "question" }));
    expect(hook.result.current.session?.mentalHealthByParticipantId).toEqual({});
    expect(hook.result.current.session?.mentalHealthPosition).toEqual({ group: 0, step: 0, view: "intro" });
  });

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