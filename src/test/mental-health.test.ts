import { describe, expect, it } from "vitest";
import { emptyMentalHealthData, isMentalHealthComplete, mentalHealthDataSchema, MENTAL_HEALTH_ASSESSMENTS, type MentalHealthData } from "@/lib/mental-health";
import { emptyParticipantInfo, parseParticipantSession } from "@/lib/participant-info";

const completeData = (): MentalHealthData => ({ gds15: Array.from({ length: 15 }, () => "No" as const), gad7: Array.from({ length: 7 }, () => 0), somatic: Array.from({ length: 8 }, () => 0) });

describe("Mental health assessment rules", () => {
  it("requires all 15 GDS-15 responses", () => {
    const data = completeData();
    data.gds15[14] = null;
    expect(isMentalHealthComplete(data)).toBe(false);
    data.gds15[14] = "Yes";
    expect(isMentalHealthComplete(data)).toBe(true);
  });
  it("requires all 7 GAD-7 responses and accepts zero as answered", () => {
    const data = completeData();
    data.gad7[6] = null;
    expect(isMentalHealthComplete(data)).toBe(false);
    data.gad7[6] = 0;
    expect(isMentalHealthComplete(data)).toBe(true);
  });
  it("requires all 8 Somatic responses and accepts zero as answered", () => {
    const data = completeData();
    data.somatic[7] = null;
    expect(isMentalHealthComplete(data)).toBe(false);
    data.somatic[7] = 0;
    expect(isMentalHealthComplete(data)).toBe(true);
  });
  it("validates GAD-7 numeric values 0 through 3", () => {
    const data = completeData();
    for (const value of [0, 1, 2, 3]) {
      data.gad7[0] = value;
      expect(mentalHealthDataSchema.safeParse(data).success).toBe(true);
    }
    data.gad7[0] = 4;
    expect(mentalHealthDataSchema.safeParse(data).success).toBe(false);
    expect(MENTAL_HEALTH_ASSESSMENTS[1]?.options.map(({ value }) => value)).toEqual([0, 1, 2, 3]);
  });
  it("validates Somatic numeric values 0 through 4", () => {
    const data = completeData();
    for (const value of [0, 1, 2, 3, 4]) {
      data.somatic[0] = value;
      expect(mentalHealthDataSchema.safeParse(data).success).toBe(true);
    }
    data.somatic[0] = 5;
    expect(mentalHealthDataSchema.safeParse(data).success).toBe(false);
  });
  it("initializes 30 unanswered items without completing the section", () => {
    const data = emptyMentalHealthData();
    expect(data.gds15).toHaveLength(15);
    expect(data.gad7).toHaveLength(7);
    expect(data.somatic).toHaveLength(8);
    expect(isMentalHealthComplete(data)).toBe(false);
    expect(isMentalHealthComplete(undefined)).toBe(false);
  });
  it("restores existing participant-only drafts without losing answers", () => {
    const participantInfo = { ...emptyParticipantInfo("HM-K7R4P9"), age: "70" };
    const restored = parseParticipantSession(JSON.stringify({ participantInfo, step: 2 }));
    expect(restored?.participantInfo.age).toBe("70");
    expect(restored?.mentalHealthByParticipantId).toEqual({});
    expect(restored?.mentalHealthPosition).toEqual({ group: 0, step: 0, view: "intro" });
  });
});