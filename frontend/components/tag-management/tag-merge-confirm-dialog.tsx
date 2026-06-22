"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TagMergeConfirmDialogProps {
  open: boolean;
  source: string;
  target: string;
  affectedPains: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function TagMergeConfirmDialog({
  open,
  source,
  target,
  affectedPains,
  onConfirm,
  onCancel,
}: TagMergeConfirmDialogProps) {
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
          <DialogTitle style={{ color: "var(--color-primary)" }}>
            合并标签
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
            将 <strong style={{ color: "var(--color-brand-ochre)" }}>{source}</strong> 合并到
            <strong style={{ color: "var(--color-brand-teal)" }}> {target}</strong>？
          </p>
          <ul className="text-xs space-y-1" style={{ color: "var(--color-on-surface-variant)" }}>
            <li>· {affectedPains} 条痛点标签将更新为 {target}</li>
            <li>· {source} 将被永久删除</li>
          </ul>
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
                backgroundColor: "var(--color-primary)",
                color: "var(--color-on-primary)",
              }}
            >
              确认合并
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
