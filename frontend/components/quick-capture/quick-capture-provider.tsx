"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useKanban } from "@/components/kanban/kanban-provider";
import { saveDraft, loadDraft, clearDraft } from "@/lib/auth/draft-store";
import { createPain, getTodayPainCount } from "@/lib/pain/api";
import { generateId, initIdGenerator } from "@/lib/pain/id-generator";
import type { QuickCaptureDraft, PainPoint } from "@/lib/pain/types";
import { DraftRecoveryDialog } from "./draft-recovery-dialog";
import { QuickCaptureModal } from "./quick-capture-modal";

// ── Context ──

interface QuickCaptureContextValue {
  openEditor: () => void;
  isOpen: boolean;
  lastCreatedPainId: string | null;
}

const QuickCaptureContext = createContext<QuickCaptureContextValue | null>(null);

export function useQuickCapture(): QuickCaptureContextValue {
  const ctx = useContext(QuickCaptureContext);
  if (!ctx) {
    throw new Error(
      "useQuickCapture must be used within <QuickCaptureProvider>"
    );
  }
  return ctx;
}

// ── Provider ──

export function QuickCaptureProvider({ children }: { children: ReactNode }) {
  const { isUnlocked, onLockImminent } = useAuth();
  const { handlePainCreated } = useKanban();

  const [isOpen, setIsOpen] = useState(false);
  const [lastCreatedPainId, setLastCreatedPainId] = useState<string | null>(null);

  // Draft recovery state.
  const [draftDialogOpen, setDraftDialogOpen] = useState(false);
  const [draftData, setDraftData] = useState<QuickCaptureDraft | null>(null);

  // Modal initial values (from restored draft).
  const [initialTitle, setInitialTitle] = useState("");
  const [initialDescription, setInitialDescription] = useState("");

  // Ref for modal content (used by lock-imminent callback).
  const modalContentRef = useRef<{ title: string; description: string }>({
    title: "",
    description: "",
  });

  // Initialize ID generator on mount.
  useEffect(() => {
    if (isUnlocked) {
      initIdGenerator();
    }
  }, [isUnlocked]);

  // ── F1 lock-imminent integration (T11) ──
  useEffect(() => {
    const unregister = onLockImminent(() => {
      const content = modalContentRef.current;
      if (content.title.trim() || content.description.trim()) {
        saveDraft("quick-capture", {
          title: content.title,
          description: content.description,
          savedAt: new Date().toISOString(),
        });
      }
    });
    return unregister;
  }, [onLockImminent]);

  // ── Open editor (check draft first) ──
  const openEditor = useCallback(() => {
    if (!isUnlocked) return;

    const draft = loadDraft<QuickCaptureDraft>("quick-capture");
    if (draft && (draft.title || draft.description)) {
      // Show recovery dialog.
      setDraftData(draft);
      setDraftDialogOpen(true);
    } else {
      // Open blank editor.
      setInitialTitle("");
      setInitialDescription("");
      setIsOpen(true);
    }
  }, [isUnlocked]);

  // ── Draft dialog resolution ──
  const handleDraftResolve = useCallback(
    (choice: "restore" | "discard") => {
      setDraftDialogOpen(false);
      if (choice === "restore" && draftData) {
        setInitialTitle(draftData.title);
        setInitialDescription(draftData.description);
        setIsOpen(true);
      } else {
        clearDraft("quick-capture");
        setInitialTitle("");
        setInitialDescription("");
        setIsOpen(true);
      }
      setDraftData(null);
    },
    [draftData]
  );

  // ── Save handler ──
  const handleSave = useCallback(
    async (title: string, description: string) => {
      try {
        const id = generateId();
        const now = new Date().toISOString();

        await createPain({
          id,
          title,
          description,
          status: "recorded",
          severity: "medium",
          urgency: "this_month",
          department: "跨部门",
          impactScope: 1,
          iceScore: 0,
          tags: "[]",
          linkedPains: "[]",
          createdAt: now,
          updatedAt: now,
        });

        // Immediately add to kanban so it appears without waiting for sync.
        handlePainCreated({
          id,
          title,
          description,
          status: "recorded",
          severity: "medium",
          urgency: "this_month",
          department: "跨部门",
          impactScope: 1,
          iceScore: 0,
          tags: [],
          linkedPains: [],
          createdAt: now,
          updatedAt: now,
          reviewInterval: 1,
          reviewCount: 0,
          nextReviewDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
          lastReviewScore: -1,
        });

        setLastCreatedPainId(id);
        clearDraft("quick-capture");
        setIsOpen(false);
        modalContentRef.current = { title: "", description: "" };
      } catch {
        throw new Error("保存失败，请重试");
      }
    },
    [handlePainCreated]
  );

  // ── Close handler ──
  const handleClose = useCallback(() => {
    const content = modalContentRef.current;
    // If has content, save as draft before closing (AC-F2-04).
    if (content.title.trim() || content.description.trim()) {
      saveDraft("quick-capture", {
        title: content.title,
        description: content.description,
        savedAt: new Date().toISOString(),
      });
    }
    setIsOpen(false);
  }, []);

  const value: QuickCaptureContextValue = {
    openEditor,
    isOpen,
    lastCreatedPainId,
  };

  return (
    <QuickCaptureContext.Provider value={value}>
      {children}

      {/* Draft recovery dialog */}
      <DraftRecoveryDialog
        open={draftDialogOpen}
        draftTitle={draftData?.title ?? ""}
        onResolve={handleDraftResolve}
      />

      {/* Quick capture modal */}
      <QuickCaptureModal
        open={isOpen}
        initialTitle={initialTitle}
        initialDescription={initialDescription}
        onSave={handleSave}
        onClose={handleClose}
        onContentChange={(t, d) => {
          modalContentRef.current = { title: t, description: d };
        }}
      />
    </QuickCaptureContext.Provider>
  );
}
