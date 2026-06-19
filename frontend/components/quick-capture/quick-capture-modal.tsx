"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { X, Zap, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface QuickCaptureModalProps {
  open: boolean;
  initialTitle?: string;
  initialDescription?: string;
  onSave: (title: string, description: string) => void;
  onClose: () => void;
  onContentChange?: (title: string, description: string) => void;
}

export function QuickCaptureModal({
  open,
  initialTitle = "",
  initialDescription = "",
  onSave,
  onClose,
  onContentChange,
}: QuickCaptureModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [titleError, setTitleError] = useState("");

  const titleRef = useRef<HTMLInputElement>(null);
  const hasUnsavedContent = title.trim() !== "" || description.trim() !== "";

  // Sync initial values when opening.
  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(initialDescription);
      setTitleError("");
      // Auto-focus title input.
      setTimeout(() => titleRef.current?.focus(), 100);
    }
  }, [open, initialTitle, initialDescription]);

  // Notify parent of content changes (for lock-imminent draft saving).
  useEffect(() => {
    if (open && onContentChange) {
      onContentChange(title, description);
    }
  }, [title, description, open, onContentChange]);

  // Keyboard shortcuts.
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      handleClose();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
  };

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError("标题不能为空");
      titleRef.current?.focus();
      return;
    }
    if (trimmed.length > 200) {
      setTitleError("标题最多 200 字");
      return;
    }
    setTitleError("");
    onSave(trimmed, description.trim());
  };

  const handleClose = () => {
    onClose();
  };

  if (!open) return null;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "color-mix(in oklab, var(--color-primary) 20%, transparent)" }}
      onClick={(e) => {
        // Click backdrop → close (handled via onClose).
        if (e.target === e.currentTarget) handleClose();
      }}
      onKeyDown={handleKeyDown}
    >
      {/* Card */}
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-outline-variant)",
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-5 flex justify-between items-center"
          style={{
            backgroundColor: "var(--color-primary)",
            color: "var(--color-on-primary)",
          }}
        >
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5" />
            <h2 className="text-2xl font-semibold tracking-tight">
              快速捕获
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Title field */}
          <div className="flex flex-col gap-2">
            <label
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              标题
            </label>
            <Input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => {
                if (e.target.value.length <= 200) {
                  setTitle(e.target.value);
                  setTitleError("");
                }
              }}
              placeholder="输入痛点标题"
              className="h-12 rounded-xl"
              style={{
                backgroundColor: "var(--color-surface-container-low)",
                borderColor: titleError
                  ? "var(--color-error)"
                  : "var(--color-outline-variant)",
              }}
            />
            {titleError && (
              <p
                className="text-sm"
                style={{ color: "var(--color-error)" }}
                role="alert"
              >
                {titleError}
              </p>
            )}
          </div>

          {/* Description field */}
          <div className="flex flex-col gap-2">
            <label
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              描述（可选）
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                if (e.target.value.length <= 10_000) {
                  setDescription(e.target.value);
                }
              }}
              placeholder="补充描述痛点背景…"
              rows={4}
              className="w-full rounded-xl p-4 resize-none focus:ring-2 focus:outline-none"
              style={{
                backgroundColor: "var(--color-surface-container-low)",
                border: `1px solid var(--color-outline-variant)`,
                fontSize: "var(--design-font-body-md, 1rem)",
                lineHeight: "1.55",
              }}
            />
          </div>

          {/* Footer buttons */}
          <div className="flex gap-4 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 h-12 font-semibold rounded-xl"
              style={{ borderColor: "var(--color-outline-variant)" }}
            >
              取消
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              className="flex-1 h-12 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm"
              style={{
                backgroundColor: "var(--color-brand-peach)",
                color: "var(--color-primary)",
              }}
            >
              <Save className="h-4 w-4" />
              保存
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
