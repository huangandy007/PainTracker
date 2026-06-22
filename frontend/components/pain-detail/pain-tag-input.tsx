"use client";

import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { fetchTags } from "@/lib/tag/api";
import type { TagTreeNode } from "@/lib/tag/types";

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
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load existing tags from F8 for autocomplete suggestions
  useEffect(() => {
    fetchTags()
      .then((data) => {
        const names = flattenTagNames(data.tags);
        setAvailableTags(names);
      })
      .catch(() => { /* silent */ });
  }, []);

  const filtered = availableTags
    .filter((t) => !tags.includes(t) && t.toLowerCase().includes(input.toLowerCase()))
    .slice(0, 8);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const addTag = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || tags.includes(trimmed)) {
      setInput("");
      setShowSuggestions(false);
      return;
    }
    onChange([...tags, trimmed]);
    setInput("");
    setShowSuggestions(false);
  };

  const removeTag = (index: number) => {
    onChange(tags.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && !input && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  return (
    <div ref={containerRef}>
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
          onChange={(e) => { setInput(e.target.value); setShowSuggestions(true); }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={handleKeyDown}
          placeholder={availableTags.length > 0 ? "搜索或添加标签…" : "添加标签…"}
          className="pl-9 h-9 rounded-lg text-sm border-dashed"
          style={{
            backgroundColor: "var(--color-surface-container-low)",
            borderColor: "var(--color-outline-variant)",
          }}
        />

        {/* Autocomplete dropdown */}
        {showSuggestions && input && filtered.length > 0 && (
          <div
            className="absolute left-0 right-0 top-full mt-1 z-50 rounded-lg shadow-sm max-h-40 overflow-y-auto"
            style={{
              backgroundColor: "var(--color-surface-container-high)",
              border: "1px solid var(--color-outline-variant)",
            }}
          >
            {filtered.map((name) => (
              <button
                key={name}
                onClick={() => addTag(name)}
                className="w-full text-left px-3 py-2 text-sm hover:opacity-80 transition-opacity"
                style={{ color: "var(--color-ink)" }}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function flattenTagNames(tree: TagTreeNode[]): string[] {
  const result: string[] = [];
  for (const node of tree) {
    result.push(node.name);
    result.push(...flattenTagNames(node.children));
  }
  return result;
}
