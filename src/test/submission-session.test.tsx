import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ParticipantSessionProvider, useParticipantSession } from "@/components/ParticipantSession";
import { PARTICIPANT_STORAGE_KEY } from "@/lib/participant-info";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Submitted and new participant sessions", () => {
  it("persists submission and prevents answer changes or ID regeneration", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    act(() => hook.result.current.setAnswer("age", "65"));
    const id = hook.result.current.session?.participantInfo.participantId;
    act(() => hook.result.current.markSubmitted());
    act(() => {
      hook.result.current.setAnswer("age", "70");
      hook.result.current.setAppFeedbackAnswer(0, 5);
      hook.result.current.regenerateId();
    });
    expect(hook.result.current.session?.submitted).toBe(true);
    expect(hook.result.current.session?.participantInfo.age).toBe("65");
    expect(hook.result.current.session?.participantInfo.participantId).toBe(id);
    expect(hook.result.current.session?.appFeedbackByParticipantId).toEqual({});
    expect(JSON.parse(localStorage.getItem(PARTICIPANT_STORAGE_KEY) ?? "{}").submitted).toBe(true);
  });

  it("starts a new participant with a fresh ID and no answers or submitted flag", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const oldId = hook.result.current.session?.participantInfo.participantId;
    act(() => {
      hook.result.current.setAnswer("age", "65");
      hook.result.current.setAppFeedbackAnswer(0, 5);
      hook.result.current.setStep(4);
      hook.result.current.markSubmitted();
    });
    act(() => hook.result.current.startNewParticipant());
    const next = hook.result.current.session;
    expect(next?.participantInfo.participantId).not.toBe(oldId);
    expect(next?.participantInfo.age).toBe("");
    expect(next?.submitted).toBe(false);
    expect(next?.step).toBe(0);
    expect(next?.mentalHealthByParticipantId).toEqual({});
    expect(next?.digitalLiteracyByParticipantId).toEqual({});
    expect(next?.appFeedbackByParticipantId).toEqual({});
    expect(JSON.parse(localStorage.getItem(PARTICIPANT_STORAGE_KEY) ?? "{}").participantInfo.participantId).toBe(next?.participantInfo.participantId);
  });
});
