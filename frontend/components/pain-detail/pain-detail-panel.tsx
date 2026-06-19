"use client";

import { X, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { COLUMN_STATUS_MAP } from "@/lib/kanban/constants";
import { usePainDetail } from "./pain-detail-provider";
import { PainSaveIndicator } from "./pain-save-indicator";
import { PainFieldEditors } from "./pain-field-editors";
import { PainDeleteDialog } from "./pain-delete-dialog";
import { useState } from "react";

export function PainDetailPanel() {
  const {
    painId, pain, saveState, impact, confidence, ease, tags,
    updateField, deletePain, closePanel,
  } = usePainDetail();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const colDef = pain ? COLUMN_STATUS_MAP[pain.status] : null;

  return (
    <>
      <Sheet open={!!painId} onOpenChange={(open) => { if (!open) closePanel(); }}>
        <SheetContent
          side="right"
          className="w-full max-w-lg p-0 flex flex-col"
          style={{
            backgroundColor: "var(--color-surface)",
            borderLeft: "1px solid var(--color-outline-variant)",
          }}
        >
          {pain && (
            <>
              {/* Header */}
              <SheetHeader className="px-6 py-4 border-b flex-shrink-0" style={{ borderColor: "var(--color-outline-variant)" }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <SheetTitle className="text-base font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
                      {pain.title.slice(0, 30)}{pain.title.length > 30 ? "…" : ""}
                    </SheetTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <PainSaveIndicator saveState={saveState} onRetry={() => updateField("_retry", true)} />
                    <button
                      onClick={() => setDeleteOpen(true)}
                      className="p-1.5 rounded-lg hover:bg-error-container transition-colors"
                      style={{ color: "var(--color-error)" }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={closePanel}
                      className="p-1.5 rounded-lg hover:bg-surface-container-highest transition-colors"
                      style={{ color: "var(--color-on-surface-variant)" }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Meta info */}
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs font-mono" style={{ color: "var(--color-on-surface-variant)" }}>
                    {pain.id}
                  </span>
                  {colDef && (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "var(--color-surface-container-high)", color: "var(--color-on-surface-variant)" }}>
                      {colDef.label}
                    </span>
                  )}
                  <span className="text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
                    创建于 {new Date(pain.createdAt).toLocaleDateString("zh-CN")}
                  </span>
                </div>
              </SheetHeader>

              {/* Editable fields */}
              <div className="flex-1 overflow-y-auto px-6 py-5">
                <PainFieldEditors
                  title={pain.title}
                  description={pain.description}
                  department={pain.department}
                  severity={pain.severity}
                  urgency={pain.urgency}
                  impactScope={pain.impactScope}
                  tags={tags}
                  impact={impact}
                  confidence={confidence}
                  ease={ease}
                  onFieldChange={updateField}
                />
              </div>

              {/* Footer: read-only info */}
              <div className="px-6 py-3 border-t flex-shrink-0" style={{ borderColor: "var(--color-outline-variant)" }}>
                <p className="text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
                  拖拽卡片到其他列可改变状态
                </p>
                {pain.linkedPains && pain.linkedPains.length > 0 && (
                  <p className="text-xs mt-1" style={{ color: "var(--color-on-surface-variant)" }}>
                    关联痛点：{pain.linkedPains.join(", ")}
                  </p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <PainDeleteDialog
        open={deleteOpen}
        painTitle={pain?.title ?? ""}
        onConfirm={() => { deletePain(); setDeleteOpen(false); }}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}
