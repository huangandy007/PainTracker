"use client";

import { useRef, useEffect } from "react";

interface TagOperationsMenuProps {
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  onRename: () => void;
  onMerge: () => void;
  onDelete: () => void;
}

export function TagOperationsMenu({
  open,
  anchor,
  onClose,
  onRename,
  onMerge,
  onDelete,
}: TagOperationsMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);

  if (!open || !anchor) return null;

  const rect = anchor.getBoundingClientRect();

  return (
    <div
      ref={ref}
      className="fixed z-50 py-1 min-w-[120px] rounded-lg shadow-sm"
      style={{
        top: rect.bottom + 4,
        left: rect.left,
        backgroundColor: "var(--color-surface-container-high)",
        border: "1px solid var(--color-outline-variant)",
        borderRadius: "var(--design-rounded-lg, 16px)",
      }}
    >
      <button
        onClick={onRename}
        className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-opacity"
        style={{ color: "var(--color-on-surface)" }}
      >
        ✏️ 重命名
      </button>
      <button
        onClick={onMerge}
        className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-opacity"
        style={{ color: "var(--color-on-surface)" }}
      >
        🔗 合并到…
      </button>
      <button
        onClick={onDelete}
        className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-opacity"
        style={{ color: "var(--color-error)" }}
      >
        🗑 删除
      </button>
    </div>
  );
}
