"use client";

import { Check, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import type { SaveState } from "@/lib/pain/types";

interface PainSaveIndicatorProps {
  saveState: SaveState;
  onRetry?: () => void;
}

export function PainSaveIndicator({ saveState, onRetry }: PainSaveIndicatorProps) {
  switch (saveState) {
    case "saved":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "#22c55e" }}>
          <Check className="h-3.5 w-3.5" />
          已保存
        </span>
      );
    case "saving":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          保存中…
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--color-error)" }}>
          <AlertTriangle className="h-3.5 w-3.5" />
          保存失败
          {onRetry && (
            <button onClick={onRetry} className="ml-1 underline hover:opacity-80">
              <RefreshCw className="h-3 w-3 inline" /> 重试
            </button>
          )}
        </span>
      );
  }
}
