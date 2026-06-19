"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Mountain } from "lucide-react";
import { getStatus } from "@/lib/auth/api";
import { useAuthExtended } from "./auth-provider";
import { PasswordSetup } from "./password-setup";
import { PasswordUnlock } from "./password-unlock";

type LockState =
  | { kind: "loading" }
  | { kind: "backend-down" }
  | { kind: "no-password" }
  | {
      kind: "has-password";
      lockedRemaining: number;
      isBruteForced: boolean;
      lockTimeout: number;
    };

export function LockScreen() {
  const [state, setState] = useState<LockState>({ kind: "loading" });
  const [isDark, setIsDark] = useState(false);
  const { handleUnlock } = useAuthExtended();

  // Initialize dark mode from localStorage.
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    if (stored === "dark") {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  // Check auth status.
  useEffect(() => {
    getStatus()
      .then((status) => {
        if (!status.hasPassword) {
          setState({ kind: "no-password" });
        } else if (status.isLocked) {
          setState({
            kind: "has-password",
            lockedRemaining: status.lockedRemaining,
            isBruteForced: status.lockedRemaining > 0,
            lockTimeout: status.lockTimeout,
          });
        } else {
          setState({
            kind: "has-password",
            lockedRemaining: 0,
            isBruteForced: false,
            lockTimeout: status.lockTimeout,
          });
        }
      })
      .catch(() => {
        setState({ kind: "backend-down" });
      });
  }, []);

  const toggleDark = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  // ── Render ──

  if (state.kind === "loading") {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--color-on-surface-variant)" }}>加载中…</p>
      </main>
    );
  }

  if (state.kind === "backend-down") {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p
            className="text-lg font-semibold mb-2"
            style={{ color: "var(--color-error)" }}
          >
            无法连接到服务
          </p>
          <p style={{ color: "var(--color-on-surface-variant)" }}>
            请确认应用已启动
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      {/* Dark/Light toggle */}
      <div className="fixed top-6 right-6 z-50">
        <button
          onClick={toggleDark}
          className="p-2 rounded-full transition-transform hover:scale-110 active:scale-95 shadow-sm"
          style={{
            backgroundColor: "var(--color-surface-container-high)",
            color: "var(--color-primary)",
          }}
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>

      {/* Main content */}
      <main
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: "var(--color-background)" }}
      >
        <div className="w-full max-w-[1100px] grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          {/* Branding side (hidden on mobile, matches reference page) */}
          <div className="hidden md:flex flex-col items-center text-center space-y-6">
            <div className="relative">
              <div
                className="absolute -inset-4 rounded-full blur-2xl opacity-20"
                style={{ backgroundColor: "var(--color-brand-peach)" }}
              />
              <div className="relative w-64 h-64 flex items-center justify-center">
                <Mountain
                  className="w-full h-full"
                  style={{ color: "var(--color-brand-peach)" }}
                />
              </div>
            </div>
            <div className="max-w-md">
              <h1
                className="mb-2"
                style={{
                  fontSize: "var(--font-size-display-sm)",
                  lineHeight: "var(--line-height-display-sm)",
                  fontWeight: "var(--font-weight-display-sm)",
                  letterSpacing: "var(--letter-spacing-display-sm)",
                  color: "var(--color-primary)",
                }}
              >
                PainTracker
              </h1>
              <p
                style={{
                  fontSize: "var(--font-size-body-md)",
                  lineHeight: "var(--line-height-body-md)",
                  color: "var(--color-on-surface-variant)",
                }}
              >
                痛点梳理工具——纯本地跨部门痛点管理系统。
                六列看板 + ICE 优先级排序 + SM-2 回顾提醒。
              </p>
            </div>
          </div>

          {/* Form side */}
          <div className="w-full flex justify-center">
            {state.kind === "no-password" ? (
              <PasswordSetup
                onSetupComplete={(lockTimeout) => handleUnlock(lockTimeout)}
              />
            ) : (
              <PasswordUnlock
                  onUnlock={() => handleUnlock(state.lockTimeout)}
                />
            )}
          </div>
        </div>
      </main>
    </>
  );
}
