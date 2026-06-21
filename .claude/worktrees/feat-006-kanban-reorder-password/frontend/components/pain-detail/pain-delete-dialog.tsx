"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PainDeleteDialogProps {
  open: boolean;
  painTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PainDeleteDialog({ open, painTitle, onConfirm, onCancel }: PainDeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="sm:max-w-md rounded-3xl">
        <DialogHeader className="items-center text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
            style={{ backgroundColor: "var(--color-error-container)" }}
          >
            <AlertTriangle className="h-7 w-7" style={{ color: "var(--color-error)" }} />
          </div>
          <DialogTitle className="text-xl" style={{ color: "var(--color-primary)" }}>
            确定删除「{painTitle}」？
          </DialogTitle>
          <DialogDescription className="text-base pt-2" style={{ color: "var(--color-on-surface-variant)" }}>
            删除后可在数据库中恢复，但看板不再显示此卡片。
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-3 sm:gap-3">
          <Button variant="outline" onClick={onCancel} className="flex-1" style={{ borderColor: "var(--color-outline-variant)" }}>
            取消
          </Button>
          <Button
            onClick={onConfirm}
            className="flex-1"
            style={{ backgroundColor: "var(--color-error)", color: "var(--color-on-error)" }}
          >
            确认删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
