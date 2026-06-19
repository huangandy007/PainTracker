"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-provider";
import { useKanban } from "@/components/kanban/kanban-provider";
import { getPain, patchPain } from "@/lib/pain/api";
import type { PainPoint, PatchPainRequest, SaveState } from "@/lib/pain/types";

interface PainDetailContextValue {
  painId: string | null;
  pain: PainPoint | null;
  saveState: SaveState;
  impact: number;
  confidence: number;
  ease: number;
  tags: string[];
  updateField: (field: string, value: unknown) => void;
  deletePain: () => void;
  closePanel: () => void;
}

const PainDetailContext = createContext<PainDetailContextValue | null>(null);

export function usePainDetail(): PainDetailContextValue {
  const ctx = useContext(PainDetailContext);
  if (!ctx) throw new Error("usePainDetail must be used within <PainDetailProvider>");
  return ctx;
}

export function PainDetailProvider({ children }: { children: ReactNode }) {
  const { selectedPainId, setSelectedPainId, handlePainUpdated } = useKanban();
  const { onLockImminent } = useAuth();

  const [painId, setPainId] = useState<string | null>(null);
  const [pain, setPain] = useState<PainPoint | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [impact, setImpact] = useState(5);
  const [confidence, setConfidence] = useState(5);
  const [ease, setEase] = useState(5);
  const [tags, setTags] = useState<string[]>([]);

  const draftRef = useRef<PatchPainRequest>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const painRef = useRef<PainPoint | null>(null);
  painRef.current = pain;

  // Load pain when selectedPainId changes.
  useEffect(() => {
    if (!selectedPainId) {
      setPainId(null);
      setPain(null);
      return;
    }
    if (selectedPainId === painId) return; // same card

    // Flush pending save for previous card.
    if (draftRef.current && Object.keys(draftRef.current).length > 0) {
      doSave(painId!, draftRef.current);
    }

    getPain(selectedPainId)
      .then((p) => {
        if (!p || (p as { error?: string }).error) {
          toast.error("卡片不存在，可能已被删除");
          setSelectedPainId(null);
          return;
        }
        setPainId(p.id);
        setPain(p);
        setImpact(p.iceScore > 0 ? 5 : 5); // Default, actual I/C/E not persisted
        setConfidence(5);
        setEase(5);
        setTags(p.tags ?? []);
        setSaveState("saved");
        draftRef.current = {};
      })
      .catch(() => toast.error("加载卡片失败"));
  }, [selectedPainId]);

  // F1 lock-imminent: force save.
  useEffect(() => {
    const unreg = onLockImminent(() => {
      if (draftRef.current && Object.keys(draftRef.current).length > 0 && painId) {
        doSave(painId, draftRef.current);
      }
    });
    return unreg;
  }, [painId, onLockImminent]);

  const doSave = useCallback(async (id: string, draft: PatchPainRequest) => {
    setSaveState("saving");
    try {
      const updated = await patchPain(id, draft);
      setPain(updated);
      setSaveState("saved");
      handlePainUpdated(updated);
      draftRef.current = {};
    } catch {
      setSaveState("error");
    }
  }, [handlePainUpdated]);

  const debouncedSave = useCallback((id: string, draft: PatchPainRequest) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSave(id, draft), 1000);
  }, [doSave]);

  const updateField = useCallback((field: string, value: unknown) => {
    if (!painId) return;

    // Handle special fields.
    if (field === "impact") {
      setImpact(value as number);
      draftRef.current.impact = value as number;
    } else if (field === "confidence") {
      setConfidence(value as number);
      draftRef.current.confidence = value as number;
    } else if (field === "ease") {
      setEase(value as number);
      draftRef.current.ease = value as number;
    } else if (field === "tags") {
      setTags(value as string[]);
      (draftRef.current as Record<string, unknown>).tags = value;
    } else {
      (draftRef.current as Record<string, unknown>)[field] = value;
    }

    setSaveState("saving");
    debouncedSave(painId, { ...draftRef.current });
  }, [painId, debouncedSave]);

  const deletePain = useCallback(async () => {
    if (!painId) return;
    try {
      await patchPain(painId, { status: "deleted" });
      setSelectedPainId(null);
      toast.success("已删除");
    } catch {
      toast.error("删除失败");
    }
  }, [painId, setSelectedPainId]);

  const closePanel = useCallback(() => {
    if (draftRef.current && Object.keys(draftRef.current).length > 0 && painId) {
      doSave(painId, draftRef.current);
    }
    setSelectedPainId(null);
  }, [painId, setSelectedPainId, doSave]);

  return (
    <PainDetailContext.Provider
      value={{ painId, pain, saveState, impact, confidence, ease, tags, updateField, deletePain, closePanel }}
    >
      {children}
    </PainDetailContext.Provider>
  );
}
