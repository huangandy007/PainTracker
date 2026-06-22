"use client";

import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  PanelLeftClose, PanelLeft, Kanban, CalendarDays, Tag, Zap, Lock,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useQuickCapture } from "@/components/quick-capture/quick-capture-provider";
import { PasswordChangeDialog } from "@/components/password-change/password-change-dialog";
import { SidebarNavItem } from "./sidebar-nav-item";
import { SidebarSearchBox } from "./sidebar-search-box";

export type AppView = "kanban" | "daily-notes";

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onTagManagementClick?: () => void;
}

export function Sidebar({ activeView, onNavigate, onTagManagementClick }: SidebarProps) {
  const { isUnlocked } = useAuth();
  const { openEditor } = useQuickCapture();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  // Load collapse preference from localStorage.
  useEffect(() => {
    const stored = localStorage.getItem("sidebarCollapsed");
    if (stored === "true") setCollapsed(true);
    setMounted(true);
  }, []);

  // Persist collapse preference.
  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebarCollapsed", String(next));
      return next;
    });
  };

  if (!isUnlocked || !mounted) return null;

  const width = collapsed ? 48 : 240;

  return (
    <aside
      className="flex flex-col h-screen shrink-0 rounded-r-xl shadow-sm transition-all duration-200"
      style={{
        width,
        backgroundColor: "var(--color-surface-container-low)",
        padding: collapsed ? "0.5rem 0.25rem" : "1rem 0.75rem",
        gap: "0.5rem",
      }}
    >
      {/* Collapse toggle */}
      <button
        onClick={toggleCollapsed}
        className="flex items-center justify-center p-2 rounded-lg hover:bg-surface-container-highest transition-colors w-full"
        style={{ color: "var(--color-on-surface-variant)" }}
        title={collapsed ? "展开侧边栏" : "折叠侧边栏"}
      >
        {collapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
      </button>

      {!collapsed && (
        <>
          {/* App title */}
          <div className="mb-4 px-2">
            <h1 className="text-2xl font-bold" style={{ color: "var(--color-brand-teal)" }}>
              痛点梳理
            </h1>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-on-surface-variant)" }}>
              看板视图
            </p>
          </div>

          {/* F2 Quick Capture button */}
          <button
            onClick={openEditor}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold w-full transition-all hover:opacity-90"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            <Zap className="h-4 w-4" />
            <span className="text-sm font-semibold">📥 快速捕获</span>
          </button>

          {/* Separator */}
          <div className="my-2 border-t" style={{ borderColor: "var(--color-outline-variant)" }} />

          {/* F4 Search box */}
          <SidebarSearchBox />

          {/* Navigation */}
          <nav className="flex flex-col gap-1 flex-grow mt-2">
            <SidebarNavItem
              icon={Kanban}
              label="📌 看板视图"
              active={activeView === "kanban"}
              onClick={() => onNavigate("kanban")}
            />
            <SidebarNavItem
              icon={CalendarDays}
              label="📅 每日记录"
              active={activeView === "daily-notes"}
              onClick={() => onNavigate("daily-notes")}
            />
            <SidebarNavItem
              icon={Tag}
              label="🏷 标签管理"
              active={false}
              onClick={() => onTagManagementClick?.()}
            />
          </nav>

          {/* Spacer */}
          <div className="flex-grow" />

          {/* Password change entry */}
          <div className="border-t pt-3" style={{ borderColor: "var(--color-outline-variant)" }}>
            <button
              onClick={() => setPasswordDialogOpen(true)}
              className="flex items-center gap-2 px-3 py-2 w-full rounded-lg hover:bg-surface-container-highest transition-colors text-sm font-medium"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              <Lock className="h-4 w-4" />修改密码
            </button>
          </div>
        </>
      )}

      {collapsed && (
        <nav className="flex flex-col items-center gap-2 flex-grow mt-2">
          <button
            onClick={openEditor}
            className="p-2 rounded-lg hover:bg-surface-container-highest transition-colors"
            title="快速捕获"
            style={{ color: "var(--color-primary)" }}
          >
            <Zap className="h-5 w-5" />
          </button>
          <button
            onClick={() => onNavigate("kanban")}
            className="p-2 rounded-lg transition-colors"
            title="看板视图"
            style={{
              backgroundColor: activeView === "kanban" ? "var(--color-brand-peach)" : "transparent",
              color: "var(--color-primary)",
            }}
          >
            <Kanban className="h-5 w-5" />
          </button>
          <button
            onClick={() => onNavigate("daily-notes")}
            className="p-2 rounded-lg hover:bg-surface-container-highest transition-colors"
            title="每日记录"
            style={{
              backgroundColor: activeView === "daily-notes" ? "var(--color-brand-peach)" : "transparent",
              color: "var(--color-primary)",
            }}
          >
            <CalendarDays className="h-5 w-5" />
          </button>
          <button
            className="p-2 rounded-lg hover:bg-surface-container-highest transition-colors opacity-50"
            title="每日记录 — 即将推出"
          >
            <CalendarDays className="h-5 w-5" />
          </button>
          <button
            onClick={() => onTagManagementClick?.()}
            className="p-2 rounded-lg hover:bg-surface-container-highest transition-colors"
            title="标签管理"
            style={{ color: "var(--color-primary)" }}
          >
            <Tag className="h-5 w-5" />
          </button>
        </nav>
      )}

      {collapsed && (
        <button
          onClick={() => setPasswordDialogOpen(true)}
          className="p-2 rounded-lg hover:bg-surface-container-highest transition-colors mt-auto"
          title="修改密码"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          <Lock className="h-5 w-5" />
        </button>
      )}

      <PasswordChangeDialog
        open={passwordDialogOpen}
        onClose={() => setPasswordDialogOpen(false)}
      />
    </aside>
  );
}
