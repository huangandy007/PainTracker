"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { PainPoint } from "@/lib/pain/types";
import { COLUMNS, COLUMN_STATUS_MAP } from "@/lib/kanban/constants";
import { KanbanColumn } from "./kanban-column";
import { KanbanCard } from "./kanban-card";

interface KanbanBoardProps {
  groupedPains: Record<string, PainPoint[]>;
  selectedPainId: string | null;
  onCardClick: (id: string) => void;
  onMovePain: (painId: string, newStatus: string) => void;
}

export function KanbanBoard({
  groupedPains,
  selectedPainId,
  onCardClick,
  onMovePain,
}: KanbanBoardProps) {
  const [activePain, setActivePain] = useState<PainPoint | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 }, // prevent accidental drags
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
      if (!over) return; // dropped outside → bounce back

      const painId = typeof active.id === "string" ? active.id : String(active.id);
      const pain = active.data.current?.pain as PainPoint | undefined;
      if (!pain) return;

      // Determine target column.
      const targetColId = over.id as string;
      const targetCol = COLUMNS.find((c) => c.id === targetColId);
      if (!targetCol) return;

      // No-op if dropped in same column.
      if (pain.status === targetCol.status) return;

      onMovePain(painId, targetCol.status);
    },
    [onMovePain]
  );

  const handleDragCancel = useCallback(() => {
    setActivePain(null);
  }, []);

  // Check if all columns are empty.
  const totalCards = Object.values(groupedPains).reduce(
    (sum, cards) => sum + cards.length,
    0
  );

  return (
    <DndContext
      sensors={sensors}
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

      {/* Drag overlay — shows the card following the cursor */}
      <DragOverlay>
        {activePain ? <KanbanCard pain={activePain} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
