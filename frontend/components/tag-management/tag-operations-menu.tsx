"use client";

import { useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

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

  // Stable close handler to avoid effect re-run on every render
  const stableOnClose = useCallback(onClose, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        stableOnClose();
      }
    };
    // Delay listener attachment to avoid the same mousedown that opened
    // the menu from immediately closing it
    const id = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handler);
    };
  }, [open, stableOnClose]);

  if (!open || !anchor) return null;

  const rect = anchor.getBoundingClientRect();
  const menuWidth = 130; // min-w-[120px] + padding

  // Right-align menu with anchor button. If this would push past left edge,
  // flip to open to the right of the anchor instead.
  let left = rect.right - menuWidth;
  if (left < 8) left = rect.left; // fallback: open to the right

  // Render to document.body via portal to escape all stacking contexts
  return createPortal(
    <div
      ref={ref}
      className="fixed py-1 rounded-lg shadow-sm"
      style={{
        minWidth: 120,
        top: rect.bottom + 4,
        left: left,
        zIndex: 9999,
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
    </div>,
    document.body
  );
}
