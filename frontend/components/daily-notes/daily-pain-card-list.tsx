"use client";

import type { PainPoint } from "@/lib/pain/types";
import { KanbanCard } from "@/components/kanban/kanban-card";
import { COLUMNS } from "@/lib/kanban/constants";

interface DailyPainCardListProps {
  pains: PainPoint[];
  reviewDueIds: Set<string>;
  emptyMessage?: string;
  onCardClick: (pain: PainPoint) => void;
  onReviewClick: (pain: PainPoint) => void;
}

export function DailyPainCardList({
  pains,
  reviewDueIds,
  emptyMessage = "这天没有记录",
  onCardClick,
  onReviewClick,
}: DailyPainCardListProps) {
  if (pains.length === 0) {
    return (
      <p
        className="py-4 text-center"
        style={{
          fontFamily: "Inter, sans-serif",
          fontSize: "var(--design-font-body-md, 1rem)",
          color: "var(--color-muted)",
        }}
      >
        {emptyMessage}
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--design-spacing-sm, 12px)" }}>
      {pains.map((pain) => {
        const isReviewDue = reviewDueIds.has(pain.id);
        const column = COLUMNS.find((c) => c.id === pain.status);
        const accentColor = column?.brandColor ?? "var(--color-outline-variant)";

        return (
          <div key={pain.id} className="relative group">
            {/* Review badge */}
            {isReviewDue && (
              <div
                className="absolute top-2 right-2 z-10"
                style={{
                  backgroundColor: "var(--color-brand-ochre)",
                  color: "var(--color-on-dark)",
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-caption, 13px)",
                  fontWeight: 600,
                  padding: "1px 8px",
                  borderRadius: "var(--design-rounded-pill, 9999px)",
                  letterSpacing: "0.5px",
                }}
              >
                回顾
              </div>
            )}
            {/* Wrapper with orange left border for review-due cards */}
            <div
              onClick={() => (isReviewDue ? onReviewClick(pain) : onCardClick(pain))}
              className="cursor-pointer rounded-lg"
              style={{
                borderLeft: isReviewDue
                  ? `4px solid var(--color-brand-ochre)`
                  : `4px solid ${accentColor}`,
              }}
            >
              <KanbanCard
                pain={pain}
                onClick={() => {}}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
