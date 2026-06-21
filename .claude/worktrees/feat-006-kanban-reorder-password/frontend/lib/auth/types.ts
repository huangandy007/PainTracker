// ── Request types (aligns with backend/internal/auth/model.go) ──

export interface SetupRequest {
  password: string;
  lockTimeout: number; // minutes: 1/3/5/10/30, or 0 for never
}

export interface UnlockRequest {
  password: string;
}

// ── Response types ──

export interface StatusResponse {
  hasPassword: boolean;
  isLocked: boolean;
  lockedRemaining: number; // seconds, 0 if not locked
  lockTimeout: number; // minutes, 0 = never
}

export interface UnlockResponse {
  success: boolean;
  error?: string;
  attemptsLeft: number;
  lockedRemaining: number; // seconds, 0 if not locked
}

// ── Auth context value (plan.md §4.1 integration contract) ──

export type LockImminentCallback = () => void;
export type UnlockedCallback = () => void;

export interface AuthContextValue {
  isUnlocked: boolean;
  lockTimeout: number;
  onLockImminent: (callback: LockImminentCallback) => () => void;
  onUnlocked: (callback: UnlockedCallback) => () => void;
}
