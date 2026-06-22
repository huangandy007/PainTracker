"use client";

import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";

interface TagRenameInlineProps {
  currentName: string;
  onSave: (newName: string) => void;
  onCancel: () => void;
}

export function TagRenameInline({ currentName, onSave, onCancel }: TagRenameInlineProps) {
  const [value, setValue] = useState(currentName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") onSave(value);
    if (e.key === "Escape") onCancel();
  };

  return (
    <Input
      ref={inputRef}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => onCancel()}
      className="h-9 rounded-lg text-sm"
      style={{
        backgroundColor: "var(--color-surface)",
        borderColor: "var(--color-primary)",
        color: "var(--color-ink)",
      }}
    />
  );
}
