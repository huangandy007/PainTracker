"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createTag } from "@/lib/tag/api";

interface TagCreateDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function TagCreateDialog({ open, onClose, onCreated }: TagCreateDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = (value: string): string => {
    if (!value) return "标签名不能为空";
    if (!value.startsWith("#")) return "标签必须以 # 开头";
    if (value.endsWith("/")) return "标签名不能以 / 结尾";
    if (value.length < 2) return "标签名至少需要 # 后面有一个字符";
    if (value.length > 100) return "标签名不能超过 100 个字符";
    if (!/^#[a-zA-Z0-9一-鿿/_.\-]{0,99}$/.test(value))
      return "标签名只能包含中文、字母、数字、/、_、-、.";
    return "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validate(name);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await createTag({ name });
      toast.success("标签创建成功");
      setName("");
      onCreated();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "创建标签失败";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setName("");
    setError("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent
        className="max-w-sm"
        style={{
          backgroundColor: "var(--color-surface-container-low)",
          borderRadius: "var(--design-rounded-xl, 24px)",
          border: "1px solid var(--color-outline-variant)",
        }}
      >
        <DialogHeader>
          <DialogTitle style={{ color: "var(--color-primary)" }}>
            新建标签
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <Input
              value={name}
              onChange={(e) => { setName(e.target.value); if (error) setError(""); }}
              placeholder="#领域/类别"
              autoFocus
              className="h-11 rounded-xl text-sm"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: error
                  ? "var(--color-error)"
                  : "var(--color-outline-variant)",
              }}
            />
            {error && (
              <p className="text-xs mt-1.5 ml-1" style={{ color: "var(--color-error)" }}>
                {error}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: "var(--color-surface-container-high)",
                color: "var(--color-on-surface-variant)",
                border: "1px solid var(--color-outline-variant)",
              }}
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: "var(--color-primary)",
                color: "var(--color-on-primary)",
              }}
            >
              {submitting ? "创建中…" : "创建"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
