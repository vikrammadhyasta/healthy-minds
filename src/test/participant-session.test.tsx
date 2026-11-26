import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ParticipantSessionProvider, useParticipantSession } from "@/components/ParticipantSession";
import { emptyParticipantInfo, PARTICIPANT_STORAGE_KEY } from "@/lib/participant-info";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Participant session persistence", () => {
  it("persists digital literacy multi-selections, other text, and navigation under the participant ID", () => {
    const first = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const id = first.result.current.session?.participantInfo.participantId;
    if (!id) throw new Error("Missing participant ID");
    act(() => first.result.current.setDigitalLiteracyAnswer(2, { selected: ["Family members", "Other (please specify)"], other: "Neighbour" }));
    act(() => first.result.current.setDigitalLiteracyPosition({ step: 4, view: "question" }));
    first.unmount();
    const restored = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    expect(restored.result.current.session?.digitalLiteracyByParticipantId[id]?.answers[2]).toEqual({ selected: ["Family members", "Other (please specify)"], other: "Neighbour" });
    expect(restored.result.current.session?.digitalLiteracyPosition).toEqual({ step: 4, view: "question" });
  });

  it("migrates digital literacy responses when regenerating the participant ID", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const oldId = hook.result.current.session?.participantInfo.participantId;
    if (!oldId) throw new Error("Missing participant ID");
    act(() => hook.result.current.setDigitalLiteracyAnswer(0, { selected: ["No"], other: "" }));
    act(() => hook.result.current.regenerateId());
    const newId = hook.result.current.session?.participantInfo.participantId;
    if (!newId) throw new Error("Missing regenerated participant ID");
    expect(hook.result.current.session?.digitalLiteracyByParticipantId[newId]?.answers[0]?.selected).toEqual(["No"]);
    expect(hook.result.current.session?.digitalLiteracyByParticipantId[oldId]).toBeUndefined();
  });

  it("rejects invalid digital literacy positions and selections", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    act(() => hook.result.current.setDigitalLiteracyAnswer(0, { selected: ["Daily"], other: "" }));
    act(() => hook.result.current.setDigitalLiteracyAnswer(13, { selected: ["Yes"], other: "" }));
    act(() => hook.result.current.setDigitalLiteracyPosition({ step: 13, view: "question" }));
    expect(hook.result.current.session?.digitalLiteracyByParticipantId).toEqual({});
    expect(hook.result.current.session?.digitalLiteracyPosition).toEqual({ step: 0, view: "question" });
  });

  it("persists App Feedback numeric answers and navigation under the participant ID", () => {
    const first = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const id = first.result.current.session?.participantInfo.participantId;
    if (!id) throw new Error("Missing participant ID");
    act(() => first.result.current.setAppFeedbackAnswer(0, 1));
    act(() => first.result.current.setAppFeedbackAnswer(11, 5));
    act(() => first.result.current.setAppFeedbackPosition({ step: 11, view: "question" }));
    first.unmount();
    const restored = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    expect(restored.result.current.session?.appFeedbackByParticipantId[id]?.answers[0]).toBe(1);
    expect(restored.result.current.session?.appFeedbackByParticipantId[id]?.answers[11]).toBe(5);
    expect(restored.result.current.session?.appFeedbackPosition).toEqual({ step: 11, view: "question" });
  });

  it("migrates App Feedback responses on ID regeneration and rejects invalid values", () => {
    const hook = renderHook(useParticipantSession, { wrapper: ParticipantSessionProvider });
    const oldId = hook.result.current.session?.participantInfo.participantId;
    if (!oldId) throw new Error("Missing participant ID");
    act(() => hook.result.current.setAppFeedbackAnswer(0, 4));
    act(() => hook.result.current.setAppFeedbackAnswer(1, 0));
    act(() => hook.result.current.setAppFeedbackAnswer(12, 5));
    act(() => hook.result.current.setAppFeedbackPosition({ step: 12, view: "question" }));
    act(() => hook.result.current.regenerateId());
    const newId = hook.result.current.session?.participantInfo.participantId;
    if (!newId) throw new Error("Missing regenerated participant ID");
    expect(hook.result.current.session?.appFeedbackByParticipantId[newId]?.answers[0]).toBe(4);
    expect(hook.result.current.session?.appFeedbackByParticipantId[newId]?.answers[1]).toBeNull();
    expect(hook.result.current.session?.appFeedbackByParticipantId[oldId]).toBeUndefined();
    expect(hook.result.current.session?.appFeedbackPosition).toEqual({ step: 0, view: "question" });
  });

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