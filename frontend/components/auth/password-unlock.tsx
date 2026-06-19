"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getStatus, unlock } from "@/lib/auth/api";
import { BruteForceTimer } from "./brute-force-timer";

interface PasswordUnlockProps {
  onUnlock: () => void;
}

export function PasswordUnlock({ onUnlock }: PasswordUnlockProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [backendDown, setBackendDown] = useState(false);

  // Brute-force lock state.
  const [lockedRemaining, setLockedRemaining] = useState(0);
  const [isLockedOut, setIsLockedOut] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Check lock status on mount.
  useEffect(() => {
    getStatus()
      .then((status) => {
        if (status.isLocked && status.lockedRemaining > 0) {
          setIsLockedOut(true);
          setLockedRemaining(status.lockedRemaining);
        }
      })
      .catch(() => setBackendDown(true));
  }, []);

  // Focus input on mount.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async () => {
    setError("");

    if (!password.trim()) {
      setError("请输入密码");
      return;
    }

    setLoading(true);
    try {
      const result = await unlock(password);
      if (result.success) {
        onUnlock();
      } else {
        setPassword("");
        setAttemptsLeft(result.attemptsLeft);

        if (result.error === "已锁定" || result.lockedRemaining > 0) {
          setIsLockedOut(true);
          setLockedRemaining(result.lockedRemaining);
        } else {
          setError(
            result.attemptsLeft > 0
              ? `密码错误，剩余 ${result.attemptsLeft} 次尝试`
              : "密码错误"
          );
        }
      }
    } catch {
      setBackendDown(true);
    } finally {
      setLoading(false);
    }
  };

  // Backend not running.
  if (backendDown) {
    return (
      <div className="text-center">
        <p style={{ color: "var(--color-error)" }}>
          无法连接到服务，请确认应用已启动
        </p>
      </div>
    );
  }

  // Brute-force lock overlay.
  if (isLockedOut) {
    return <BruteForceTimer remainingSeconds={lockedRemaining} />;
  }

  return (
    <div
      className="w-full max-w-[420px] p-8 rounded-[24px] border shadow-sm"
      style={{
        backgroundColor: "var(--color-surface-container-low)",
        borderColor: "var(--color-outline-variant)",
      }}
    >
      {/* Header */}
      <div className="mb-8">
        <h2
          className="mb-2"
          style={{
            fontSize: "var(--font-size-title-lg)",
            lineHeight: "var(--line-height-title-lg)",
            fontWeight: "var(--font-weight-title-lg)",
            letterSpacing: "var(--letter-spacing-title-lg)",
            color: "var(--color-primary)",
          }}
        >
          欢迎回来
        </h2>
        <p
          style={{
            fontSize: "var(--font-size-body-md)",
            lineHeight: "var(--line-height-body-md)",
            color: "var(--color-on-surface-variant)",
          }}
        >
          请输入密码解锁您的痛点管理面板
        </p>
      </div>

      {/* Form */}
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        {/* Password field */}
        <div className="space-y-2">
          <label
            className="block uppercase tracking-wider"
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              letterSpacing: "0.125em",
              color: "var(--color-on-surface-variant)",
            }}
          >
            密码
          </label>
          <div className="relative">
            <Input
              ref={inputRef}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              placeholder="••••••••"
              className="h-12 pr-12 rounded-xl"
              disabled={loading}
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-outline-variant)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <p
            className="text-sm"
            style={{ color: "var(--color-error)" }}
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Encryption info badge */}
        <div
          className="flex items-center gap-2 p-2 rounded-lg"
          style={{
            backgroundColor: "var(--color-surface-container)",
          }}
        >
          <ShieldCheck
            className="h-4 w-4 flex-shrink-0"
            style={{ color: "var(--color-brand-mint)" }}
          />
          <p
            className="text-xs"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            bcrypt 加密保护中
          </p>
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          disabled={loading || !password.trim()}
          className="w-full h-12 font-semibold rounded-xl flex items-center justify-center gap-2"
          style={{
            backgroundColor: "var(--color-primary)",
            color: "var(--color-on-primary)",
          }}
        >
          <Lock className="h-4 w-4" />
          <span>解锁</span>
        </Button>
      </form>
    </div>
  );
}
