"use client";

import { useCallback, useState } from "react";
import type { PainPoint } from "@/lib/pain/types";
import { getSortOrder, setSortOrder, clearSortOrder } from "@/lib/kanban/sort-store";

export type SortMode = "auto" | "manual";

interface ManualSortState { mode: SortMode; order: string[] }

export function useManualSort() {
  const [sortStates, setSortStates] = useState<Record<string, ManualSortState>>({});

  const getMode = useCallback((columnId: string): SortMode => {
    if (sortStates[columnId]) return sortStates[columnId].mode;
    const stored = getSortOrder(columnId);
    if (stored && stored.length > 0) {
      setSortStates((prev) => ({ ...prev, [columnId]: { mode: "manual", order: stored } }));
      return "manual";
    }
    return "auto";
  }, [sortStates]);

  const getOrder = useCallback((columnId: string): string[] | null => {
    if (sortStates[columnId]?.mode === "manual") return sortStates[columnId].order;
    const stored = getSortOrder(columnId);
    if (stored && stored.length > 0) return stored;
    return null;
  }, [sortStates]);

  const sortedCards = useCallback((columnId: string, cards: PainPoint[]): PainPoint[] => {
    const order = getOrder(columnId);
    if (!order || order.length === 0) return cards;
    const cardMap = new Map(cards.map((c) => [c.id, c]));
    const ordered: PainPoint[] = [];
    const seen = new Set<string>();
    for (const id of order) { const c = cardMap.get(id); if (c) { ordered.push(c); seen.add(id); } }
    for (const c of cards) { if (!seen.has(c.id)) ordered.push(c); }
    return ordered;
  }, [getOrder]);

  const moveCard = useCallback((columnId: string, cardId: string, newIndex: number, cards: PainPoint[]) => {
    const currentOrder = getOrder(columnId) ?? cards.map((c) => c.id);
    const filtered = currentOrder.filter((id) => id !== cardId);
    filtered.splice(Math.max(0, Math.min(newIndex, filtered.length)), 0, cardId);
    setSortOrder(columnId, filtered);
    setSortStates((prev) => ({ ...prev, [columnId]: { mode: "manual", order: filtered } }));
  }, [getOrder]);

  const insertCard = useCallback((columnId: string, cardId: string, newIndex: number, cards: PainPoint[]) => {
    const currentOrder = getOrder(columnId) ?? cards.map((c) => c.id);
    const filtered = currentOrder.filter((id) => id !== cardId);
    filtered.splice(Math.max(0, Math.min(newIndex, filtered.length)), 0, cardId);
    setSortOrder(columnId, filtered);
    setSortStates((prev) => ({ ...prev, [columnId]: { mode: "manual", order: filtered } }));
  }, [getOrder]);

  const removeCard = useCallback((columnId: string, cardId: string) => {
    const currentOrder = getSortOrder(columnId);
    if (!currentOrder) return;
    const filtered = currentOrder.filter((id) => id !== cardId);
    if (filtered.length === 0) { clearSortOrder(columnId); setSortStates((prev) => { const n = { ...prev }; delete n[columnId]; return n; }); }
    else { setSortOrder(columnId, filtered); setSortStates((prev) => ({ ...prev, [columnId]: { mode: "manual", order: filtered } })); }
  }, []);

  const resetToAuto = useCallback((columnId: string) => {
    clearSortOrder(columnId);
    setSortStates((prev) => { const n = { ...prev }; delete n[columnId]; return n; });
  }, []);

  return { getMode, sortedCards, moveCard, insertCard, removeCard, resetToAuto };
}
