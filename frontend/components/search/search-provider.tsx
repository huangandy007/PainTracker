"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { searchPains } from "@/lib/pain/api";
import { useKanban } from "@/components/kanban/kanban-provider";
import { toast } from "sonner";
import type { SearchResult } from "@/lib/pain/types";

interface SearchContextValue {
  query: string;
  setQuery: (q: string) => void;
  results: SearchResult[];
  isSearching: boolean;
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  selectedIndex: number;
  setSelectedIndex: (i: number) => void;
  selectResult: (painId: string) => void;
  clearSearch: () => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

export function useSearch(): SearchContextValue {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error("useSearch must be used within <SearchProvider>");
  return ctx;
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const { setSelectedPainId } = useKanban();

  // Debounced search.
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setIsOpen(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const r = await searchPains(trimmed);
        setResults(r);
        setIsOpen(true);
        setSelectedIndex(-1);
      } catch {
        toast.error("搜索失败，请重试");
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const selectResult = useCallback(
    (painId: string) => {
      setSelectedPainId(painId);
      // F5 integration: will open detail panel once F5 is implemented.
      toast("已定位到卡片", { description: "详情面板将在 F5 实现" });
      clearSearch();
    },
    [setSelectedPainId]
  );

  const clearSearch = useCallback(() => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setSelectedIndex(-1);
  }, []);

  const value: SearchContextValue = {
    query, setQuery, results, isSearching, isOpen, setIsOpen,
    selectedIndex, setSelectedIndex, selectResult, clearSearch,
  };

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}
