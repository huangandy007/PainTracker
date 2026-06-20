"use client";

import { GripVertical, RotateCcw } from "lucide-react";
import type { ColumnDef } from "@/lib/kanban/constants";
import { BRAND_BG_MAP } from "@/lib/kanban/constants";
import type { SortMode } from "@/hooks/use-manual-sort";

interface KanbanColumnHeaderProps {
  column: ColumnDef;
  count: number;
  sortMode?: SortMode;
  onResetSort?: () => void;
}

export function KanbanColumnHeader({ column, count, sortMode, onResetSort }: KanbanColumnHeaderProps) {
  const dotColor = BRAND_BG_MAP[column.brandColor] ?? "var(--color-primary)";
  const isManual = sortMode === "manual";

  return (
    <div className="flex items-center justify-between px-2 py-3 sticky top-0 z-10"
      style={{ backgroundColor: "var(--color-background)" }}
    >
      <div className="flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: dotColor }}
        />
        <h3
          className="text-sm font-semibold tracking-tight"
          style={{ color: "var(--color-primary)" }}
        >
          {column.label}
        </h3>
        {isManual && (
          <span
            className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full"
            style={{
              backgroundColor: "var(--color-surface-container-high)",
              color: "var(--color-on-surface-variant)",
            }}
          >
            <GripVertical className="h-3 w-3" />
            手动
          </span>
        )}
      </div>
      <div className="flex items-center gap-1">
        {isManual && onResetSort && (
          <button
            onClick={onResetSort}
            className="p-1 rounded-md hover:bg-surface-container-highest transition-colors"
            style={{ color: "var(--color-on-surface-variant)" }}
            title="恢复自动排序"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
        <span
          className="text-xs font-bold min-w-[1.5rem] text-center px-1.5 py-0.5 rounded-full"
          style={{
            backgroundColor: "var(--color-surface-container-highest)",
            color: "var(--color-on-surface-variant)",
          }}
        >
          {count}
        </span>
      </div>
    </div>
  );
}
