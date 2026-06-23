"use client";

import type { PainPoint } from "@/lib/pain/types";
import { KanbanCard } from "@/components/kanban/kanban-card";

interface TagFilteredPainListProps {
  selectedTags: string[];
  pains: PainPoint[];
  onBack: () => void;
  onCardClick: (id: string) => void;
}

export function TagFilteredPainList({
  selectedTags,
  pains,
  onBack,
  onCardClick,
}: TagFilteredPainListProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 px-1 py-1 mb-3">
        <button
          onClick={onBack}
          className="text-sm font-medium hover:opacity-80 transition-opacity"
          style={{ color: "var(--color-primary)" }}
        >
          ← 返回
        </button>
        <span className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
          {selectedTags.join(" + ")} 筛选
        </span>
      </div>

      {/* Count */}
      <p className="text-xs mb-3" style={{ color: "var(--color-on-surface-variant)" }}>
        共 {pains.length} 条痛点
      </p>

      {/* Results */}
      {pains.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
            没有同时包含这些标签的痛点
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2 overflow-y-auto">
          {pains.map((pain) => (
            <KanbanCard
              key={pain.id}
              pain={pain}
              onClick={() => onCardClick(pain.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
