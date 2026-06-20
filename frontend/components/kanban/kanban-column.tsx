"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { PainPoint } from "@/lib/pain/types";
import type { ColumnDef } from "@/lib/kanban/constants";
import { BRAND_BG_MAP } from "@/lib/kanban/constants";
import { useKanban } from "./kanban-provider";
import { KanbanColumnHeader } from "./kanban-column-header";
import { SortableKanbanCard } from "./sortable-kanban-card";
import { KanbanEmptyState } from "./kanban-empty-state";

interface KanbanColumnProps {
  column: ColumnDef;
  pains: PainPoint[];
  selectedPainId: string | null;
  onCardClick: (id: string) => void;
  isFirstColumn?: boolean;
}

export function KanbanColumn({
  column,
  pains,
  selectedPainId,
  onCardClick,
  isFirstColumn = false,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const { getManualSortMode, resetManualSort } = useKanban();
  const sortMode = getManualSortMode(column.id);
  const cardIds = pains.map((p) => p.id);

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col w-full min-w-[220px] max-w-[400px] rounded-xl transition-colors"
      style={{
        backgroundColor: isOver
          ? "color-mix(in oklab, var(--color-brand-peach) 10%, transparent)"
          : "var(--color-surface-container-low)",
        border: isOver ? "2px dashed var(--color-brand-peach)" : "2px dashed transparent",
      }}
    >
      <KanbanColumnHeader
        column={column}
        count={pains.length}
        sortMode={sortMode}
        onResetSort={() => resetManualSort(column.id)}
      />

      <div className="flex flex-col gap-3 px-2 pb-4 flex-grow overflow-y-auto">
        {pains.length === 0 ? (
          <KanbanEmptyState showGuide={isFirstColumn} />
        ) : (
          <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
            {pains.map((pain) => (
              <SortableKanbanCard
                key={pain.id}
                pain={pain}
                isSelected={selectedPainId === pain.id}
                onClick={() => onCardClick(pain.id)}
                accentColor={BRAND_BG_MAP[column.brandColor]}
              />
            ))}
          </SortableContext>
        )}
      </div>
    </div>
  );
}
