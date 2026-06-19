"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Trash2 } from "lucide-react";

interface DraftRecoveryDialogProps {
  open: boolean;
  draftTitle: string;
  onResolve: (choice: "restore" | "discard") => void;
}

export function DraftRecoveryDialog({
  open,
  draftTitle,
  onResolve,
}: DraftRecoveryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle
            className="text-xl font-semibold"
            style={{ color: "var(--color-primary)" }}
          >
            检测到未完成的草稿
          </DialogTitle>
          <DialogDescription
            className="text-base leading-relaxed pt-2"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            上次编辑的内容尚未保存：
            <span
              className="block mt-2 px-3 py-2 rounded-lg text-sm font-medium"
              style={{
                backgroundColor: "var(--color-surface-container)",
                color: "var(--color-on-surface)",
              }}
            >
              {draftTitle || "（无标题）"}
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onResolve("discard")}
            className="flex items-center gap-2"
            style={{
              borderColor: "var(--color-outline-variant)",
            }}
          >
            <Trash2 className="h-4 w-4" />
            丢弃
          </Button>
          <Button
            onClick={() => onResolve("restore")}
            className="flex items-center gap-2"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            <FileText className="h-4 w-4" />
            恢复
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
