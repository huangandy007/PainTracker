"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { PainPoint } from "@/lib/pain/types";
import { COLUMNS } from "@/lib/kanban/constants";
import { useKanban } from "./kanban-provider";
import { KanbanColumn } from "./kanban-column";
import { KanbanCard } from "./kanban-card";

interface KanbanBoardProps {
  groupedPains: Record<string, PainPoint[]>;
  selectedPainId: string | null;
  onCardClick: (id: string) => void;
}

export function KanbanBoard({
  groupedPains,
  selectedPainId,
  onCardClick,
}: KanbanBoardProps) {
  const { movePain, updateManualOrder } = useKanban();
  const [activePain, setActivePain] = useState<PainPoint | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const pain = event.active.data.current?.pain as PainPoint | undefined;
      if (pain) setActivePain(pain);
    },
    []
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActivePain(null);

      const { active, over } = event;
      if (!over) return;

      const painId = typeof active.id === "string" ? active.id : String(active.id);
      const pain = active.data.current?.pain as PainPoint | undefined;
      if (!pain) return;

      const overId = typeof over.id === "string" ? over.id : String(over.id);

      // Case 1: Dropped onto a column (cross-column move)
      const targetCol = COLUMNS.find((c) => c.id === overId);
      if (targetCol) {
        if (pain.status !== targetCol.status) {
          movePain(painId, targetCol.status);
        }
        return;
      }

      // Case 2: Dropped onto another card — could be same-column reorder or cross-column
      const overPain = over.data.current?.pain as PainPoint | undefined;
      if (!overPain) return;

      // Find which column the "over" card belongs to.
      const overCol = COLUMNS.find((c) => c.status === overPain.status);
      if (!overCol) return;

      if (pain.status === overPain.status) {
        // Same column: internal reorder.
        const columnCards = groupedPains[pain.status] ?? [];
        const overIndex = columnCards.findIndex((c) => c.id === overPain.id);
        if (overIndex >= 0) {
          updateManualOrder(overCol.id, painId, overIndex);
        }
      } else {
        // Different column: cross-column move with position.
        const destCards = groupedPains[overPain.status] ?? [];
        const insertIndex = destCards.findIndex((c) => c.id === overPain.id);
        movePain(painId, overPain.status, insertIndex >= 0 ? insertIndex : undefined);
      }
    },
    [movePain, updateManualOrder, groupedPains]
  );

  const handleDragCancel = useCallback(() => {
    setActivePain(null);
  }, []);

  const totalCards = Object.values(groupedPains).reduce(
    (sum, cards) => sum + cards.length,
    0
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto h-full pb-4">
        {COLUMNS.map((col, idx) => (
          <KanbanColumn
            key={col.id}
            column={col}
            pains={groupedPains[col.status] ?? []}
            selectedPainId={selectedPainId}
            onCardClick={onCardClick}
            isFirstColumn={idx === 0 && totalCards === 0}
          />
        ))}
      </div>

      <DragOverlay>
        {activePain ? <KanbanCard pain={activePain} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
