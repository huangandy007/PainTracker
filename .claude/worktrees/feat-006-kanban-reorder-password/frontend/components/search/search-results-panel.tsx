"use client";

import { useSearch } from "./search-provider";
import { SearchResultItem } from "./search-result-item";

export function SearchResultsPanel() {
  const { results, isSearching, isOpen, setIsOpen, selectedIndex, selectResult } = useSearch();

  if (!isOpen && !isSearching) return null;

  return (
    <>
      {/* Backdrop to close on click outside */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}

      {/* Panel */}
      <div
        className="absolute top-full left-0 mt-2 z-50 w-[480px] rounded-xl shadow-2xl overflow-hidden"
        style={{
          backgroundColor: "var(--color-surface)",
          border: "1px solid var(--color-outline-variant)",
        }}
      >
        {/* Loading skeleton */}
        {isSearching && (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--color-outline-variant)" }} />
                <div className="flex-1 space-y-2">
                  <div className="h-4 rounded w-3/4" style={{ backgroundColor: "var(--color-surface-container-high)" }} />
                  <div className="h-3 rounded w-1/2" style={{ backgroundColor: "var(--color-surface-container-high)" }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty result */}
        {!isSearching && isOpen && results.length === 0 && (
          <div className="p-6 text-center">
            <p className="text-base" style={{ color: "var(--color-on-surface-variant)" }}>
              没有找到相关痛点
            </p>
            <p className="text-sm mt-1" style={{ color: "var(--color-on-surface-variant)", opacity: 0.6 }}>
              尝试其他关键词
            </p>
          </div>
        )}

        {/* Results */}
        {!isSearching && results.length > 0 && (
          <>
            <div className="px-4 py-2 text-xs" style={{ color: "var(--color-on-surface-variant)" }}>
              共 {results.length} 条结果
            </div>
            <div className="max-h-80 overflow-y-auto">
              {results.map((r, i) => (
                <SearchResultItem
                  key={r.id}
                  result={r}
                  isActive={i === selectedIndex}
                  onClick={() => selectResult(r.id)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
