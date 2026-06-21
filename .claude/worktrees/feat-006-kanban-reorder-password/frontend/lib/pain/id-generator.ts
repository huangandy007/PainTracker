import { getTodayPainCount } from "./api";

// In-memory daily counter (resets on date change).
let todayDate = "";
let todayCounter = 0;
let initialized = false;

/** Format today's date as YYYY-MMDD (local time), e.g. "2026-0619". */
function getTodayPrefix(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}${dd}`;
}

/** Initialize the counter from backend (today's max seq). */
export async function initIdGenerator(): Promise<void> {
  const prefix = getTodayPrefix();
  try {
    const resp = await getTodayPainCount();
    todayDate = prefix;
    todayCounter = resp.count;
    initialized = true;
  } catch {
    // Backend not available — start from 0.
    todayDate = prefix;
    todayCounter = 0;
    initialized = true;
  }
}

/**
 * Generate a new pain point ID.
 * Format: pt-YYYY-MMDD-NNN (NNN = 3-digit zero-padded sequence).
 */
export function generateId(): string {
  if (!initialized) {
    throw new Error("ID generator not initialized. Call initIdGenerator() first.");
  }

  const prefix = getTodayPrefix();

  // Reset counter on date change.
  if (prefix !== todayDate) {
    todayDate = prefix;
    todayCounter = 0;
  }

  todayCounter++;
  const seq = String(todayCounter).padStart(3, "0");
  return `pt-${prefix}-${seq}`;
}

/** Get the current counter value (for testing). */
export function getCurrentCounter(): number {
  return todayCounter;
}
