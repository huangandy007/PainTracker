"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useSearch } from "@/components/search/search-provider";
import { SearchResultsPanel } from "@/components/search/search-results-panel";

export function SidebarSearchBox() {
  const {
    query, setQuery, isSearching, isOpen, setIsOpen,
    selectedIndex, setSelectedIndex, results, selectResult, clearSearch,
  } = useSearch();

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Ctrl+K shortcut.
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Keyboard navigation within results.
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) {
      if (e.key === "Escape") {
        clearSearch();
        inputRef.current?.blur();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(Math.min(selectedIndex + 1, results.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(Math.max(selectedIndex - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          selectResult(results[selectedIndex].id);
        } else if (results.length > 0) {
          selectResult(results[0].id);
        }
        break;
      case "Escape":
        e.preventDefault();
        clearSearch();
        inputRef.current?.blur();
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 z-10" style={{ color: "var(--color-on-surface-variant)" }} />
      <Input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => { if (query.trim()) setIsOpen(true); }}
        onKeyDown={handleKeyDown}
        placeholder="搜索痛点… Ctrl+K"
        className="pl-10 pr-10 h-10 rounded-lg text-sm"
        style={{
          backgroundColor: "var(--color-surface-container-high)",
          borderColor: "var(--color-outline-variant)",
        }}
      />
      {/* Right icon: loading spinner or clear button */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2">
        {isSearching ? (
          <Loader2 className="h-4 w-4 animate-spin" style={{ color: "var(--color-on-surface-variant)" }} />
        ) : query ? (
          <button
            onClick={clearSearch}
            className="hover:opacity-70"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Results panel */}
      <SearchResultsPanel />
    </div>
  );
}
