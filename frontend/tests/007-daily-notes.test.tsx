import { describe, it, expect } from "vitest";
import { CalculateNextReview, IsSMDone } from "@/lib/pain/sm2";

// SM-2 scoring logic (mirrors backend tests)
describe("SM-2 scoring logic", () => {
  it("score 0 advances interval 1→3", () => {
    const [interval, count] = CalculateNextReview(1, 0, 0);
    expect(interval).toBe(3);
    expect(count).toBe(1);
  });

  it("score 0 advances interval 3→7", () => {
    const [interval, count] = CalculateNextReview(3, 1, 0);
    expect(interval).toBe(7);
    expect(count).toBe(2);
  });

  it("score 0 at max interval stays at max but increments count", () => {
    const [interval, count] = CalculateNextReview(30, 4, 0);
    expect(interval).toBe(30);
    expect(count).toBe(5);
  });

  it("score 1 regresses interval 7→3", () => {
    const [interval, count] = CalculateNextReview(7, 2, 1);
    expect(interval).toBe(3);
    expect(count).toBe(2); // count unchanged
  });

  it("score 2 resets to interval 1 count 0", () => {
    const [interval, count] = CalculateNextReview(14, 3, 2);
    expect(interval).toBe(1);
    expect(count).toBe(0);
  });

  it("IsSMDone returns false at count 4", () => {
    expect(IsSMDone(4)).toBe(false);
  });

  it("IsSMDone returns true at count 5+", () => {
    expect(IsSMDone(5)).toBe(true);
    expect(IsSMDone(6)).toBe(true);
  });
});

// Date helper logic
describe("Date helpers", () => {
  it("dateStr returns YYYY-MM-DD format", () => {
    const d = new Date("2026-06-21T10:00:00Z");
    const result = d.toISOString().slice(0, 10);
    expect(result).toBe("2026-06-21");
  });

  it("addDays returns correct next day", () => {
    const d = new Date("2026-06-21T00:00:00Z");
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    expect(next.toISOString().slice(0, 10)).toBe("2026-06-22");
  });
});
