"use client";

import { useDraggable } from "@dnd-kit/core";
import type { PainPoint } from "@/lib/pain/types";
import { COLUMNS } from "@/lib/kanban/constants";

interface KanbanCardProps {
  pain: PainPoint;
  isSelected?: boolean;
  onClick?: () => void;
  accentColor?: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "var(--color-error)",
  high:     "var(--color-brand-ochre)", // DESIGN.md brand-ochre
  medium:   "var(--color-brand-peach)", // DESIGN.md brand-peach
  low:      "var(--color-outline-variant)",
};

const SEVERITY_LABELS: Record<string, string> = {
  critical: "严重", high: "高", medium: "中", low: "低",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(iso).toLocaleDateString("zh-CN");
}

export function KanbanCard({ pain, isSelected = false, onClick, accentColor }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: pain.id, data: { pain } });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 50 : "auto",
        scale: isDragging ? "1.03" : "1",
      }
    : undefined;

  const severityColor = SEVERITY_COLORS[pain.severity] ?? SEVERITY_COLORS.low;
  const leftBorderColor = accentColor ?? severityColor;
  const tags = pain.tags ?? [];
  const visibleTags = tags.slice(0, 3);
  const extraTagCount = tags.length - 3;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className="rounded-xl p-4 cursor-grab active:cursor-grabbing transition-shadow hover:shadow-md select-none"
      style={{
        ...style,
        backgroundColor: "var(--color-surface-container-low)",
        borderTop: isSelected ? "2px solid var(--color-brand-peach)" : "1px solid var(--color-outline-variant)",
        borderRight: isSelected ? "2px solid var(--color-brand-peach)" : "1px solid var(--color-outline-variant)",
        borderBottom: isSelected ? "2px solid var(--color-brand-peach)" : "1px solid var(--color-outline-variant)",
        borderLeft: `4px solid ${leftBorderColor}`,
        touchAction: "none",
      }}
    >
      {/* ICE score */}
      {pain.iceScore > 0 && (
        <div className="flex justify-end mb-1">
          <span
            className="text-xs font-bold px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: "var(--color-surface-container-high)",
              color: "var(--color-on-surface-variant)",
            }}
          >
            {pain.iceScore}
          </span>
        </div>
      )}

      {/* Title */}
      <h3
        className="text-base font-semibold leading-snug line-clamp-2 mb-2"
        style={{ color: "var(--color-primary)" }}
      >
        {pain.title}
      </h3>

      {/* Tags */}
      {visibleTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {visibleTags.map((tag, i) => (
            <span
              key={i}
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: "var(--color-brand-mint)",
                color: "var(--color-primary)",
                opacity: 0.7,
              }}
            >
              {tag}
            </span>
          ))}
          {extraTagCount > 0 && (
            <span className="text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
              +{extraTagCount}
            </span>
          )}
        </div>
      )}

      {/* Bottom row: attributes (left) + time (right) */}
      <div className="flex items-center justify-between mt-1">
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: "var(--color-surface-container-high)",
              color: "var(--color-on-surface-variant)",
            }}
          >
            {pain.department}
          </span>
          <span
            className="text-xs font-medium"
            style={{ color: severityColor }}
          >
            {SEVERITY_LABELS[pain.severity] ?? pain.severity}
          </span>
        </div>
        <span
          className="text-xs"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          {relativeTime(pain.createdAt)}
        </span>
      </div>
    </div>
  );
}
