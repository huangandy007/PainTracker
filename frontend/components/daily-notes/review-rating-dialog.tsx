"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ReviewRatingDialogProps {
  open: boolean;
  painTitle: string;
  onConfirm: (score: number) => void;
  onClose: () => void;
}

const OPTIONS = [
  { score: 0, label: "完全记得 — 轻松", desc: "对进展一清二楚" },
  { score: 1, label: "有些模糊 — 需重温", desc: "记得大概但不清楚最新进展" },
  { score: 2, label: "完全忘了 — 重新开始", desc: "这条痛点怎么来的都想不起来了" },
];

export function ReviewRatingDialog({
  open,
  painTitle,
  onConfirm,
  onClose,
}: ReviewRatingDialogProps) {
  const [selected, setSelected] = useState<number | null>(null);

  function handleConfirm() {
    if (selected !== null) {
      onConfirm(selected);
    }
  }

  function handleOpenChange(o: boolean) {
    if (!o) {
      setSelected(null);
      onClose();
    }
  }

  const labelStyle = { color: "var(--color-on-surface-variant)" } as const;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-outline-variant)",
          borderRadius: "var(--design-rounded-xl, 24px)",
        }}
      >
        <DialogHeader className="items-center text-center">
          <DialogTitle
            className="text-xl"
            style={{ color: "var(--color-primary)" }}
          >
            回顾
          </DialogTitle>
          <p
            className="text-sm mt-1"
            style={labelStyle}
          >
            {painTitle}
          </p>
        </DialogHeader>

        <div className="flex flex-col gap-3 mt-2">
          <p
            className="text-xs font-semibold uppercase tracking-widest text-center"
            style={labelStyle}
          >
            你对该痛点的现状有多清楚？
          </p>

          {OPTIONS.map((opt) => (
            <button
              key={opt.score}
              onClick={() => setSelected(opt.score)}
              className="w-full text-left px-4 py-3 rounded-xl border-2 transition-all"
              style={{
                borderColor:
                  selected === opt.score
                    ? "var(--color-primary)"
                    : "var(--color-outline-variant)",
                backgroundColor:
                  selected === opt.score
                    ? "var(--color-surface-container-high)"
                    : "var(--color-surface-container-low)",
                color: "var(--color-ink)",
              }}
            >
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-body-md, 1rem)",
                  fontWeight: 500,
                }}
              >
                {opt.label}
              </div>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-body-sm, 14px)",
                  color: "var(--color-on-surface-variant)",
                }}
              >
                {opt.desc}
              </div>
            </button>
          ))}
        </div>

        <div className="flex gap-3 mt-4">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1 h-11 font-semibold rounded-xl"
            style={{ borderColor: "var(--color-outline-variant)" }}
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selected === null}
            className="flex-1 h-11 font-semibold rounded-xl"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            保存
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
