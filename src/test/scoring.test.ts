import { describe, expect, it } from "vitest";
import { scoreGad7, scoreGds15, scoreSomatic } from "@/lib/scoring";

describe("clinical scoring", () => {
  it("reverse-codes GDS-15 items 1, 5, 7, 11 and 13", () => {
    expect(scoreGds15(Array.from({ length: 15 }, () => "No"))).toBe(5);
    expect(scoreGds15(Array.from({ length: 15 }, () => "Yes"))).toBe(10);
  });
  it("sums GAD-7 (max 21) and somatic (max 32)", () => {
    expect(scoreGad7(Array.from({ length: 7 }, () => 3))).toBe(21);
    expect(scoreSomatic(Array.from({ length: 8 }, () => 4))).toBe(32);
  });
});
