"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

interface DailyDateGroupProps {
  label: string;
  dateRange?: string;
  reviewDueCount?: number;
  defaultExpanded?: boolean;
  children: ReactNode;
}

export function DailyDateGroup({
  label,
  dateRange,
  reviewDueCount = 0,
  defaultExpanded = false,
  children,
}: DailyDateGroupProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div
      style={{
        backgroundColor: "var(--color-surface-container-low)",
        borderRadius: "var(--design-rounded-lg, 16px)",
        overflow: "hidden",
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-5 py-4 hover:opacity-80 transition-opacity"
        style={{ color: "var(--color-ink)" }}
      >
        {expanded ? (
          <ChevronDown className="h-5 w-5" style={{ color: "var(--color-on-surface-variant)" }} />
        ) : (
          <ChevronRight className="h-5 w-5" style={{ color: "var(--color-on-surface-variant)" }} />
        )}
        <span
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "var(--design-font-title-md, 18px)",
            fontWeight: 600,
          }}
        >
          {label}
        </span>
        {dateRange && (
          <span
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "var(--design-font-body-sm, 14px)",
              fontWeight: 400,
              color: "var(--color-on-surface-variant)",
            }}
          >
            {dateRange}
          </span>
        )}
        {reviewDueCount > 0 && (
          <span
            className="ml-auto"
            style={{
              backgroundColor: "var(--color-brand-ochre)",
              color: "var(--color-on-dark)",
              fontFamily: "Inter, sans-serif",
              fontSize: "var(--design-font-caption, 13px)",
              fontWeight: 600,
              padding: "2px 10px",
              borderRadius: "var(--design-rounded-pill, 9999px)",
            }}
          >
            待回顾 {reviewDueCount}
          </span>
        )}
      </button>
      {expanded && (
        <div
          className="px-5 pb-4"
          style={{ display: "flex", flexDirection: "column", gap: "var(--design-spacing-md, 16px)" }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
