"use client";

import { useState, type KeyboardEvent } from "react";
import { X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

const TAG_COLORS = [
  "var(--color-brand-lavender)",
  "var(--color-brand-mint)",
  "var(--color-brand-peach)",
  "var(--color-brand-ochre)",
  "var(--color-brand-pink)",
];

interface PainTagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

export function PainTagInput({ tags, onChange }: PainTagInputProps) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (!trimmed || tags.includes(trimmed)) {
      setInput("");
      return;
    }
    onChange([...tags, trimmed]);
    setInput("");
  };

  const removeTag = (index: number) => {
    onChange(tags.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    } else if (e.key === "Backspace" && !input && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--color-on-surface-variant)" }}>
        标签
      </label>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {tags.map((tag, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium"
            style={{
              backgroundColor: TAG_COLORS[i % TAG_COLORS.length] + "20",
              color: TAG_COLORS[i % TAG_COLORS.length],
              border: `1px solid ${TAG_COLORS[i % TAG_COLORS.length]}30`,
            }}
          >
            {tag}
            <button onClick={() => removeTag(i)} className="hover:opacity-70">
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="relative">
        <Plus className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: "var(--color-on-surface-variant)" }} />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="添加标签…"
          className="pl-9 h-9 rounded-lg text-sm border-dashed"
          style={{
            backgroundColor: "var(--color-surface-container-low)",
            borderColor: "var(--color-outline-variant)",
          }}
        />
      </div>
    </div>
  );
}
