"use client";

import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { useQuickCapture } from "./quick-capture-provider";

export function QuickCaptureTrigger() {
  const { isUnlocked } = useAuth();
  const { openEditor, isOpen } = useQuickCapture();

  if (!isUnlocked) return null;

  return (
    <Button
      onClick={openEditor}
      disabled={isOpen}
      className="w-full h-12 font-semibold rounded-xl flex items-center justify-center gap-2"
      style={{
        backgroundColor: "var(--color-primary)",
        color: "var(--color-on-primary)",
      }}
    >
      <Zap className="h-4 w-4" />
      <span>📥 快速捕获</span>
    </Button>
  );
}
