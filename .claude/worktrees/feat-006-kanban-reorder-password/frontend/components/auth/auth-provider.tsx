"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getStatus } from "@/lib/auth/api";
import type {
  AuthContextValue,
  LockImminentCallback,
  UnlockedCallback,
} from "@/lib/auth/types";

// ── Context ──

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within <AuthProvider>");
  }
  return ctx;
}

// ── Provider ──

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [lockTimeout, setLockTimeout] = useState(5); // minutes, default 5

  const lockImminentRef = useRef<Set<LockImminentCallback>>(new Set());
  const unlockedRef = useRef<Set<UnlockedCallback>>(new Set());
  const lastActivityRef = useRef<number>(Date.now());
  const hiddenAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Dark mode initialization ──
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    if (stored === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  // ── Check backend status on mount ──
  useEffect(() => {
    let cancelled = false;
    getStatus()
      .then((status) => {
        if (cancelled) return;
        if (status.hasPassword && !status.isLocked) {
          // Session might be active from a previous unlock (stored in DB).
          // If locked, user needs to enter password.
          // The actual "unlocked" state is determined by successful password entry,
          // so we start as locked regardless — the user must enter password.
        }
        if (status.lockedRemaining > 0) {
          setIsUnlocked(false);
        }
      })
      .catch(() => {
        // Backend not running — LockScreen will show "无法连接到服务".
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Auto-lock timer ──
  useEffect(() => {
    if (!isUnlocked || lockTimeout === 0) {
      // Not unlocked, or auto-lock disabled ("never" = 0).
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    lastActivityRef.current = Date.now();

    timerRef.current = setInterval(() => {
      const elapsed =
        (Date.now() - lastActivityRef.current) / 1000 / 60; // minutes
      if (elapsed >= lockTimeout) {
        triggerLock();
      }
    }, 1000); // check every second

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnlocked, lockTimeout]);

  // ── User activity listeners ──
  useEffect(() => {
    if (!isUnlocked) return;

    const onActivity = () => {
      lastActivityRef.current = Date.now();
    };

    document.addEventListener("click", onActivity);
    document.addEventListener("keydown", onActivity);
    document.addEventListener("touchstart", onActivity);

    return () => {
      document.removeEventListener("click", onActivity);
      document.removeEventListener("keydown", onActivity);
      document.removeEventListener("touchstart", onActivity);
    };
  }, [isUnlocked]);

  // ── Page visibility ──
  useEffect(() => {
    if (!isUnlocked) return;

    const onVisibilityChange = () => {
      if (document.hidden) {
        // Pause: record when we went hidden.
        hiddenAtRef.current = Date.now();
      } else {
        // Resume: check if we were hidden longer than lock timeout.
        if (hiddenAtRef.current) {
          const hiddenDuration =
            (Date.now() - hiddenAtRef.current) / 1000 / 60;
          if (hiddenDuration >= lockTimeout && lockTimeout > 0) {
            triggerLock();
            return;
          }
        }
        // Reset activity timer.
        lastActivityRef.current = Date.now();
        hiddenAtRef.current = null;
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnlocked, lockTimeout]);

  // ── Lock sequence ──
  const triggerLock = useCallback(() => {
    // 1. Broadcast "lock-imminent" to registered callbacks.
    lockImminentRef.current.forEach((cb) => cb());

    // 2. Wait 500ms for modules to save drafts.
    setTimeout(() => {
      setIsUnlocked(false);
    }, 500);
  }, []);

  // ── Callback registration ──
  const onLockImminent = useCallback(
    (callback: LockImminentCallback): (() => void) => {
      lockImminentRef.current.add(callback);
      return () => {
        lockImminentRef.current.delete(callback);
      };
    },
    []
  );

  const onUnlocked = useCallback(
    (callback: UnlockedCallback): (() => void) => {
      unlockedRef.current.add(callback);
      return () => {
        unlockedRef.current.delete(callback);
      };
    },
    []
  );

  // ── Public unlock method (called by LockScreen after successful auth) ──
  const handleUnlock = useCallback(
    (timeout: number) => {
      setLockTimeout(timeout);
      setIsUnlocked(true);
      // Notify subscribers that we unlocked.
      unlockedRef.current.forEach((cb) => cb());
    },
    []
  );

  // Expose handleUnlock via a setter on the context value.
  const value: AuthContextValue & {
    handleUnlock: (timeout: number) => void;
    handleLock: () => void;
  } = {
    isUnlocked,
    lockTimeout,
    onLockImminent,
    onUnlocked,
    handleUnlock,
    handleLock: triggerLock,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Re-export the extended context for internal auth components.
export type AuthContextExtended = AuthContextValue & {
  handleUnlock: (timeout: number) => void;
  handleLock: () => void;
};

export function useAuthExtended(): AuthContextExtended {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthExtended must be used within <AuthProvider>");
  }
  return ctx as AuthContextExtended;
}
