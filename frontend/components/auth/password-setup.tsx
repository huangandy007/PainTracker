"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setupPassword } from "@/lib/auth/api";

const LOCK_TIMEOUT_OPTIONS = [
  { value: "1", label: "1 分钟" },
  { value: "3", label: "3 分钟" },
  { value: "5", label: "5 分钟" },
  { value: "10", label: "10 分钟" },
  { value: "30", label: "30 分钟" },
  { value: "0", label: "永不" },
];

interface PasswordSetupProps {
  onSetupComplete: (lockTimeout: number) => void;
}

export function PasswordSetup({ onSetupComplete }: PasswordSetupProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [lockTimeout, setLockTimeout] = useState("5");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const trimmedPassword = password.trim();
  const trimmedConfirm = confirm.trim();

  const canSubmit =
    trimmedPassword.length >= 4 && trimmedPassword.length <= 128 && !loading;

  const handleSubmit = async () => {
    setError("");

    // Client-side validation.
    if (trimmedPassword.length < 4) {
      setError("密码至少 4 位");
      return;
    }
    if (trimmedPassword !== trimmedConfirm) {
      setError("两次密码不一致");
      setPassword("");
      setConfirm("");
      return;
    }

    setLoading(true);
    try {
      const result = await setupPassword(
        trimmedPassword,
        parseInt(lockTimeout, 10)
      );
      if (result.error) {
        setError(result.error);
      } else {
        onSetupComplete(parseInt(lockTimeout, 10));
      }
    } catch {
      setError("无法连接到服务，请确认应用已启动");
    } finally {
      setLoading(false);
    }
  };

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
          设置密码
        </h2>
        <p
          style={{
            fontSize: "var(--font-size-body-md)",
            lineHeight: "var(--line-height-body-md)",
            color: "var(--color-on-surface-variant)",
          }}
        >
          首次使用，请为您的痛点数据创建一个访问密码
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
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 4 位字符"
              className="h-12 pr-12 rounded-xl"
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

        {/* Confirm password field */}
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
            确认密码
          </label>
          <div className="relative">
            <Input
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="再次输入密码"
              className="h-12 pr-12 rounded-xl"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-outline-variant)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-4 top-1/2 -translate-y-1/2"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              {showConfirm ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Lock timeout selector */}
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
            自动锁定时间
          </label>
          <Select value={lockTimeout} onValueChange={(v) => v && setLockTimeout(v)}>
            <SelectTrigger
              className="h-12 rounded-xl"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-outline-variant)",
              }}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCK_TIMEOUT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

        {/* Security info badge */}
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
            密码使用 bcrypt 加密存储，数据保留在本地
          </p>
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          disabled={!canSubmit}
          className="w-full h-12 font-semibold rounded-xl flex items-center justify-center gap-2"
          style={{
            backgroundColor: "var(--color-primary)",
            color: "var(--color-on-primary)",
          }}
        >
          <Lock className="h-4 w-4" />
          <span>创建密码并进入</span>
        </Button>
      </form>
    </div>
  );
}
