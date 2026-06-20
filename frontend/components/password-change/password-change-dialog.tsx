"use client";

import { useState } from "react";
import { Key, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { changePassword } from "@/lib/auth/api";

interface PasswordChangeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PasswordChangeDialog({ open, onClose }: PasswordChangeDialogProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSaving(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSave = async () => {
    setError("");

    // Client-side validation
    if (!currentPassword) {
      setError("请输入当前密码");
      return;
    }
    if (newPassword.length < 4) {
      setError("新密码至少 4 位");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的密码不一致");
      return;
    }

    setSaving(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (result.success) {
        toast.success("密码已更新");
        handleClose();
      } else {
        setError(result.error ?? "修改失败");
      }
    } catch {
      setError("网络错误，请重试");
    } finally {
      setSaving(false);
    }
  };

  const labelStyle = {
    color: "var(--color-on-surface-variant)",
  } as const;

  const inputStyle = {
    backgroundColor: "var(--color-surface-container-low)",
    borderColor: "var(--color-outline-variant)",
  } as const;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-outline-variant)",
          borderRadius: "var(--design-rounded-xl, 24px)",
        }}
      >
        <DialogHeader className="items-center text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
            style={{ backgroundColor: "var(--color-surface-container-high)" }}
          >
            <Key className="h-7 w-7" style={{ color: "var(--color-primary)" }} />
          </div>
          <DialogTitle
            className="text-xl"
            style={{ color: "var(--color-primary)" }}
          >
            修改密码
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 mt-2">
          {/* Current password */}
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={labelStyle}
            >
              当前密码
            </label>
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="输入当前密码"
              className="h-11 rounded-xl"
              style={inputStyle}
            />
          </div>

          {/* New password */}
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={labelStyle}
            >
              新密码
            </label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="至少 4 位"
              className="h-11 rounded-xl"
              style={inputStyle}
            />
          </div>

          {/* Confirm new password */}
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={labelStyle}
            >
              确认新密码
            </label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="再次输入新密码"
              className="h-11 rounded-xl"
              style={inputStyle}
            />
          </div>

          {/* Error message */}
          {error && (
            <p
              className="text-sm text-center"
              style={{ color: "var(--color-error)" }}
              role="alert"
            >
              {error}
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="flex gap-3 mt-4">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={saving}
            className="flex-1 h-11 font-semibold rounded-xl"
            style={{ borderColor: "var(--color-outline-variant)" }}
          >
            取消
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 h-11 font-semibold rounded-xl"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            {saving ? "保存中…" : "保存"}
          </Button>
        </div>

        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-surface-container-highest transition-colors"
          style={{ color: "var(--color-on-surface-variant)" }}
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>
      </DialogContent>
    </Dialog>
  );
}
