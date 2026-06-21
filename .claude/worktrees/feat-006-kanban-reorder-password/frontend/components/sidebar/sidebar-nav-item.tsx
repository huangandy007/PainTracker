"use client";

import type { LucideIcon } from "lucide-react";

interface SidebarNavItemProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function SidebarNavItem({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  onClick,
}: SidebarNavItemProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-3 px-4 py-3 w-full text-left rounded-lg transition-all duration-200"
      style={{
        backgroundColor: active ? "var(--color-brand-peach)" : "transparent",
        color: active ? "var(--color-primary)" : "var(--color-on-surface-variant)",
        fontWeight: active ? 700 : 400,
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <span className="text-xs font-semibold uppercase tracking-widest">
        {label}
      </span>
    </button>
  );
}
