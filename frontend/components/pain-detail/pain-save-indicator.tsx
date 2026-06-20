"use client";

import { Check, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SaveState } from "@/lib/pain/types";

interface PainSaveIndicatorProps {
  saveState: SaveState;
  onSave?: () => void;
}

export function PainSaveIndicator({ saveState, onSave }: PainSaveIndicatorProps) {
  switch (saveState) {
    case "saved":
      return (
        <span className="inline-flex items-center gap-1 text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
          <Check className="h-3.5 w-3.5" />
          已保存
        </span>
      );
    case "dirty":
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={onSave}
          className="h-8 px-3 text-xs rounded-xl"
          style={{ borderColor: "var(--color-primary)", color: "var(--color-primary)" }}
        >
          保存
        </Button>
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
        <Button
          variant="outline"
          size="sm"
          onClick={onSave}
          className="h-8 px-3 text-xs rounded-xl"
          style={{ borderColor: "var(--color-error)", color: "var(--color-error)" }}
        >
          <AlertTriangle className="h-3.5 w-3.5 mr-1" />
          重试
        </Button>
      );
  }
}
