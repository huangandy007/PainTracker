"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface SidebarSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SidebarSearchBox({
  value,
  onChange,
  placeholder = "搜索痛点…",
}: SidebarSearchBoxProps) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: "var(--color-on-surface-variant)" }} />
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-10 h-10 rounded-lg text-sm"
        style={{
          backgroundColor: "var(--color-surface-container-high)",
          borderColor: "var(--color-outline-variant)",
        }}
      />
    </div>
  );
}
