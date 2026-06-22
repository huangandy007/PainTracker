"use client";

import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TagDeleteConfirmDialogProps {
  open: boolean;
  tagName: string;
  affectedPains: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function TagDeleteConfirmDialog({
  open,
  tagName,
  affectedPains,
  onConfirm,
  onCancel,
}: TagDeleteConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent
        className="max-w-sm"
        style={{
          backgroundColor: "var(--color-surface-container-low)",
          borderRadius: "var(--design-rounded-xl, 24px)",
          border: "1px solid var(--color-outline-variant)",
        }}
      >
        <DialogHeader>
          <DialogTitle style={{ color: "var(--color-error)" }}>
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              确认删除标签？
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
            标签 <strong style={{ color: "var(--color-error)" }}>{tagName}</strong> 将被永久删除。
          </p>
          <div
            className="p-3 rounded-lg text-xs"
            style={{
              backgroundColor: "var(--color-error-container)",
              color: "var(--color-on-error-container)",
            }}
          >
            ⚠ {affectedPains} 条关联痛点不会被删除，仅移除该标签关联
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: "var(--color-surface-container-high)",
                color: "var(--color-on-surface-variant)",
                border: "1px solid var(--color-outline-variant)",
              }}
            >
              取消
            </button>
            <button
              onClick={onConfirm}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--color-error)",
                color: "var(--color-on-error)",
              }}
            >
              确认删除
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
