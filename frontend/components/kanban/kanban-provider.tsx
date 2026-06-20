"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-provider";
import { fetchPains, updatePainStatus } from "@/lib/pain/api";
import { useManualSort, type SortMode } from "@/hooks/use-manual-sort";
import { COLUMNS } from "@/lib/kanban/constants";
import type { PainPoint } from "@/lib/pain/types";

// ── Context ──

interface KanbanContextValue {
  painPoints: PainPoint[];
  groupedPains: Record<string, PainPoint[]>;
  selectedPainId: string | null;
  setSelectedPainId: (id: string | null) => void;
  movePain: (painId: string, newStatus: string, insertIndex?: number) => void;
  handlePainCreated: (pain: PainPoint) => void;
  handlePainUpdated: (pain: PainPoint) => void;
  handlePainDeleted: (deletedId: string) => void;
  updateManualOrder: (columnId: string, cardId: string, newIndex: number) => void;
  getManualSortMode: (columnId: string) => SortMode;
  resetManualSort: (columnId: string) => void;
  isLoading: boolean;
}

const KanbanContext = createContext<KanbanContextValue | null>(null);

export function useKanban(): KanbanContextValue {
  const ctx = useContext(KanbanContext);
  if (!ctx) throw new Error("useKanban must be used within <KanbanProvider>");
  return ctx;
}

// ── Provider ──

export function KanbanProvider({ children }: { children: ReactNode }) {
  const { isUnlocked } = useAuth();
  const [painPoints, setPainPoints] = useState<PainPoint[]>([]);
  const [selectedPainId, setSelectedPainId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const syncTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const manualSort = useManualSort();

  // ── Load pains on unlock ──
  useEffect(() => {
    if (!isUnlocked) {
      setPainPoints([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    fetchPains()
      .then((pains) => {
        if (!cancelled) setPainPoints(pains);
      })
      .catch(() => {
        if (!cancelled) toast.error("加载失败，请确认后端服务已启动");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => { cancelled = true; };
  }, [isUnlocked]);

  // ── 30-second background sync ──
  useEffect(() => {
    if (!isUnlocked) return;

    syncTimerRef.current = setInterval(() => {
      fetchPains()
        .then((serverPains) => {
          setPainPoints((local) => {
            const serverMap = new Map(serverPains.map((p) => [p.id, p]));

            // Merge: server always provides the base; keep local-only items.
            const merged = serverPains.slice();
            for (const lp of local) {
              if (!serverMap.has(lp.id)) {
                merged.push(lp);
              }
            }
            return merged;
          });
        })
        .catch((err) => {
          if (process.env.NODE_ENV === "development") {
            console.warn("[KanbanProvider] Background sync failed:", err);
          }
        });
    }, 30_000);

    return () => {
      if (syncTimerRef.current) clearInterval(syncTimerRef.current);
    };
  }, [isUnlocked]);

  // ── Group by status (manual order > ICE descending > created_at descending) ──
  const groupedPains = useMemo(() => {
    const groups: Record<string, PainPoint[]> = {};
    for (const p of painPoints) {
      const status = p.status || "pending";
      if (!groups[status]) groups[status] = [];
      groups[status].push(p);
    }
    for (const key of Object.keys(groups)) {
      const colDef = COLUMNS.find((c) => c.status === key);
      const colId = colDef?.id ?? key;
      const mode = manualSort.getMode(colId);
      if (mode === "manual") {
        groups[key] = manualSort.sortedCards(colId, groups[key]);
      } else {
        groups[key].sort((a, b) => {
          if (a.iceScore > 0 && b.iceScore > 0) return b.iceScore - a.iceScore;
          if (a.iceScore > 0) return -1;
          if (b.iceScore > 0) return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      }
    }
    return groups;
  }, [painPoints, manualSort]);

  // ── Optimistic move (stable ref to avoid cascading re-renders) ──
  const painPointsRef = useRef(painPoints);
  painPointsRef.current = painPoints;

  const movePain = useCallback(
    async (painId: string, newStatus: string, insertIndex?: number) => {
      const oldPain = painPointsRef.current.find((p) => p.id === painId);
      const snap = [...painPointsRef.current];
      setPainPoints((prev) =>
        prev.map((p) => (p.id === painId ? { ...p, status: newStatus } : p))
      );
      try {
        await updatePainStatus(painId, newStatus);
        // If dropped in a manually-sorted column at a specific position, insert there.
        if (insertIndex !== undefined && oldPain) {
          const destCol = COLUMNS.find((c) => c.status === newStatus);
          if (destCol) {
            manualSort.insertCard(destCol.id, painId, insertIndex, painPointsRef.current);
          }
        }
        // Remove from old column if it was manually sorted.
        if (oldPain) {
          const srcCol = COLUMNS.find((c) => c.status === oldPain.status);
          if (srcCol) {
            manualSort.removeCard(srcCol.id, painId);
          }
        }
      } catch {
        setPainPoints(snap);
        toast.error("状态更新失败，请重试");
      }
    },
    [manualSort]
  );

  const updateManualOrder = useCallback(
    (columnId: string, cardId: string, newIndex: number) => {
      manualSort.moveCard(columnId, cardId, newIndex, painPointsRef.current);
    },
    [manualSort]
  );

  const getManualSortMode = useCallback(
    (columnId: string): SortMode => manualSort.getMode(columnId),
    [manualSort]
  );

  const resetManualSort = useCallback(
    (columnId: string) => manualSort.resetToAuto(columnId),
    [manualSort]
  );

  // ── F2 integration: handle pain created ──
  const handlePainCreated = useCallback((pain: PainPoint) => {
    setPainPoints((prev) => [pain, ...prev]);
  }, []);

  // ── F5 integration: handle pain updated ──
  const handlePainUpdated = useCallback((updated: PainPoint) => {
    setPainPoints((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  }, []);

  // ── F5 integration: handle pain deleted ──
  const handlePainDeleted = useCallback((deletedId: string) => {
    setPainPoints((prev) => prev.filter((p) => p.id !== deletedId));
  }, []);

  const value: KanbanContextValue = {
    painPoints,
    groupedPains,
    selectedPainId,
    setSelectedPainId,
    movePain,
    handlePainCreated,
    handlePainUpdated,
    handlePainDeleted,
    updateManualOrder,
    getManualSortMode,
    resetManualSort,
    isLoading,
  };

  return (
    <KanbanContext.Provider value={value}>{children}</KanbanContext.Provider>
  );
}
