import type { LucideIcon } from "lucide-react";
import {
  Lightbulb, ClipboardList, Search, Target, Rocket, CheckCircle2,
} from "lucide-react";

export interface ColumnDef {
  id: string;
  status: string;
  label: string;
  icon: LucideIcon;
  brandColor: string; // DESIGN.md brand color token name
}

export const COLUMNS: ColumnDef[] = [
  { id: "col-pending",   status: "pending",   label: "💭 待收集", icon: Lightbulb,      brandColor: "brand-lavender" },
  { id: "col-recorded",  status: "recorded",  label: "📝 已记录", icon: ClipboardList,  brandColor: "brand-mint" },
  { id: "col-analyzing", status: "analyzing", label: "🔍 分析中", icon: Search,         brandColor: "brand-peach" },
  { id: "col-planning",  status: "planning",  label: "🎯 方案中", icon: Target,         brandColor: "brand-ochre" },
  { id: "col-pushing",   status: "pushing",   label: "🚀 推动中", icon: Rocket,         brandColor: "brand-pink" },
  { id: "col-resolved",  status: "resolved",  label: "✅ 已解决", icon: CheckCircle2,    brandColor: "primary" },
];

export const COLUMN_STATUS_MAP: Record<string, ColumnDef> = {};
COLUMNS.forEach((c) => { COLUMN_STATUS_MAP[c.status] = c; });

export const BRAND_BG_MAP: Record<string, string> = {
  "brand-lavender": "var(--color-brand-lavender)",
  "brand-mint":     "var(--color-brand-mint)",
  "brand-peach":    "var(--color-brand-peach)",
  "brand-ochre":    "var(--color-brand-ochre)",
  "brand-pink":     "var(--color-brand-pink)",
  "primary":        "var(--color-primary)",
};
