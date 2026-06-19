"use client";

import { useEffect, useState } from "react";

interface BruteForceTimerProps {
  remainingSeconds: number; // initial remaining seconds from API
}

export function BruteForceTimer({ remainingSeconds }: BruteForceTimerProps) {
  const [remaining, setRemaining] = useState(remainingSeconds);

  useEffect(() => {
    setRemaining(remainingSeconds);
  }, [remainingSeconds]);

  useEffect(() => {
    if (remaining <= 0) return;

    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [remaining <= 0]); // restart interval when remaining changes

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
        style={{
          backgroundColor: "var(--color-error-container)",
          color: "var(--color-on-error-container)",
        }}
      >
        <span
          className="text-sm font-semibold"
          style={{ fontFeatureSettings: "'tnum'" }}
        >
          已锁定 {display}
        </span>
      </div>
      <p
        className="text-xs"
        style={{ color: "var(--color-on-surface-variant)" }}
      >
        连续 5 次密码错误，请等待倒计时结束
      </p>
    </div>
  );
}
