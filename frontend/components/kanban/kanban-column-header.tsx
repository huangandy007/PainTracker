"use client";

import type { ColumnDef } from "@/lib/kanban/constants";
import { BRAND_BG_MAP } from "@/lib/kanban/constants";

interface KanbanColumnHeaderProps {
  column: ColumnDef;
  count: number;
}

export function KanbanColumnHeader({ column, count }: KanbanColumnHeaderProps) {
  const dotColor = BRAND_BG_MAP[column.brandColor] ?? "var(--color-primary)";

  return (
    <div className="flex items-center justify-between px-2 py-3 sticky top-0 z-10"
      style={{ backgroundColor: "var(--color-background)" }}
    >
      <div className="flex items-center gap-2">
        {/* Brand color dot */}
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
      </div>
      {/* Card count badge */}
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
  );
}
