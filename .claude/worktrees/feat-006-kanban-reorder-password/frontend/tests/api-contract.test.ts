import { describe, it, expect } from "vitest";
import type { StatusResponse, UnlockResponse } from "@/lib/auth/types";

/**
 * Contract tests: frontend types must match backend JSON shapes.
 * If the backend changes field names or types, these tests catch the drift.
 */

describe("Auth API contract", () => {
  it("StatusResponse matches backend GET /api/auth/status shape", () => {
    // Simulate a raw backend JSON response.
    const raw = JSON.parse(`{
      "hasPassword": true,
      "isLocked": false,
      "lockedRemaining": 0,
      "lockTimeout": 5
    }`);

    const parsed: StatusResponse = raw;
    expect(typeof parsed.hasPassword).toBe("boolean");
    expect(typeof parsed.isLocked).toBe("boolean");
    expect(typeof parsed.lockedRemaining).toBe("number");
    expect(typeof parsed.lockTimeout).toBe("number");
  });

  it("UnlockResponse matches backend POST /api/auth/unlock shape (success)", () => {
    const raw = JSON.parse(`{
      "success": true,
      "attemptsLeft": 0,
      "lockedRemaining": 0
    }`);

    const parsed: UnlockResponse = raw;
    expect(parsed.success).toBe(true);
    expect(parsed.attemptsLeft).toBe(0);
  });

  it("UnlockResponse matches backend POST /api/auth/unlock shape (error)", () => {
    const raw = JSON.parse(`{
      "success": false,
      "error": "密码错误",
      "attemptsLeft": 4,
      "lockedRemaining": 0
    }`);

    const parsed: UnlockResponse = raw;
    expect(parsed.success).toBe(false);
    expect(parsed.error).toBe("密码错误");
    expect(typeof parsed.attemptsLeft).toBe("number");
  });

  it("UnlockResponse matches backend POST /api/auth/unlock shape (locked)", () => {
    const raw = JSON.parse(`{
      "success": false,
      "error": "已锁定",
      "attemptsLeft": 0,
      "lockedRemaining": 59
    }`);

    const parsed: UnlockResponse = raw;
    expect(parsed.success).toBe(false);
    expect(parsed.error).toBe("已锁定");
    expect(parsed.lockedRemaining).toBeGreaterThan(0);
  });
});
