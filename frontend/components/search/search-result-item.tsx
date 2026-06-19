"use client";

import { COLUMN_STATUS_MAP } from "@/lib/kanban/constants";
import { BRAND_BG_MAP } from "@/lib/kanban/constants";
import type { SearchResult } from "@/lib/pain/types";

interface SearchResultItemProps {
  result: SearchResult;
  isActive: boolean;
  onClick: () => void;
}

/** Split snippet on «» delimiters and render <mark> for highlighted spans. */
function HighlightSnippet({ text }: { text: string }) {
  if (!text.includes("«")) {
    return <>{text}</>;
  }
  const parts = text.split(/[«»]/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark
            key={i}
            style={{
              backgroundColor: "var(--color-brand-peach)",
              color: "var(--color-primary)",
              fontWeight: 700,
              borderRadius: "2px",
            }}
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export function SearchResultItem({ result, isActive, onClick }: SearchResultItemProps) {
  const colDef = COLUMN_STATUS_MAP[result.status];
  const dotColor = BRAND_BG_MAP[colDef?.brandColor] ?? "var(--color-primary)";

  return (
    <button
      onClick={onClick}
      className="w-full text-left px-4 py-3 transition-colors rounded-lg"
      style={{
        backgroundColor: isActive ? "var(--color-surface-container-high)" : "transparent",
      }}
    >
      <div className="flex items-center gap-2 mb-1">
        {/* Column dot */}
        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: dotColor }} />
        {/* Title with highlight */}
        <span
          className="text-base font-semibold truncate"
          style={{ color: "var(--color-primary)" }}
        >
          <HighlightSnippet text={result.title} />
        </span>
      </div>

      {/* Snippet */}
      {result.snippet && (
        <p
          className="text-sm truncate mt-0.5 ml-5"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          <HighlightSnippet text={result.snippet} />
        </p>
      )}

      {/* Meta: department + status */}
      <div className="flex items-center gap-2 mt-1.5 ml-5">
        <span
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{
            backgroundColor: "var(--color-surface-container-high)",
            color: "var(--color-on-surface-variant)",
          }}
        >
          {result.department}
        </span>
        <span className="text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
          {colDef?.label ?? result.status}
        </span>
      </div>
    </button>
  );
}
