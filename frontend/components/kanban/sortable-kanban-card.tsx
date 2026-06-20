"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { PainPoint } from "@/lib/pain/types";
import { KanbanCard } from "./kanban-card";

interface SortableKanbanCardProps {
  pain: PainPoint;
  isSelected?: boolean;
  onClick?: () => void;
  accentColor?: string;
}

export function SortableKanbanCard({ pain, isSelected, onClick, accentColor }: SortableKanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: pain.id, data: { pain } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : "auto",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <KanbanCard
        pain={pain}
        isSelected={isSelected}
        onClick={onClick}
        accentColor={accentColor}
      />
    </div>
  );
}
