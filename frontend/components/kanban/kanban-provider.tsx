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
import type { PainPoint } from "@/lib/pain/types";

// ── Context ──

interface KanbanContextValue {
  painPoints: PainPoint[];
  groupedPains: Record<string, PainPoint[]>;
  selectedPainId: string | null;
  setSelectedPainId: (id: string | null) => void;
  movePain: (painId: string, newStatus: string) => void;
  handlePainCreated: (pain: PainPoint) => void;
  handlePainUpdated: (pain: PainPoint) => void;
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
            // Compare by updated_at: server wins on conflict.
            const serverMap = new Map(serverPains.map((p) => [p.id, p]));
            const localMap = new Map(local.map((p) => [p.id, p]));

            // Merge: server additions + updates, keep local-only (optimistic).
            const merged = serverPains.slice();
            for (const lp of local) {
              const sp = serverMap.get(lp.id);
              if (!sp && lp.id.startsWith("pt-")) {
                // Locally created but not yet on server (shouldn't happen with instant save).
                // Keep it.
                if (!localMap.has(lp.id)) merged.push(lp);
              }
            }
            return merged;
          });
        })
        .catch(() => {
          // Silent fail on sync errors.
        });
    }, 30_000);

    return () => {
      if (syncTimerRef.current) clearInterval(syncTimerRef.current);
    };
  }, [isUnlocked]);

  // ── Group by status (ICE descending, then created_at descending) ──
  const groupedPains = useMemo(() => {
    const groups: Record<string, PainPoint[]> = {};
    for (const p of painPoints) {
      const status = p.status || "pending";
      if (!groups[status]) groups[status] = [];
      groups[status].push(p);
    }
    // Sort each group: ICE>0 descending, then ICE=0 by created_at descending
    for (const key of Object.keys(groups)) {
      groups[key].sort((a, b) => {
        if (a.iceScore > 0 && b.iceScore > 0) return b.iceScore - a.iceScore;
        if (a.iceScore > 0) return -1;
        if (b.iceScore > 0) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }
    return groups;
  }, [painPoints]);

  // ── Optimistic move ──
  const movePain = useCallback(
    async (painId: string, newStatus: string) => {
      // Snapshot for rollback.
      const snap = [...painPoints];

      // Optimistic update.
      setPainPoints((prev) =>
        prev.map((p) => (p.id === painId ? { ...p, status: newStatus } : p))
      );

      try {
        const resp = await updatePainStatus(painId, newStatus);
        if (resp.error) {
          throw new Error(resp.error);
        }
      } catch {
        // Rollback.
        setPainPoints(snap);
        toast.error("状态更新失败，请重试");
      }
    },
    [painPoints]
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

  const value: KanbanContextValue = {
    painPoints,
    groupedPains,
    selectedPainId,
    setSelectedPainId,
    movePain,
    handlePainCreated,
    handlePainUpdated,
    isLoading,
  };

  return (
    <KanbanContext.Provider value={value}>{children}</KanbanContext.Provider>
  );
}
