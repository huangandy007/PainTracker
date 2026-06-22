"use client";

import { useEffect, useState, useCallback, type ReactNode } from "react";
import { X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchTags } from "@/lib/tag/api";
import type { TagTreeNode } from "@/lib/tag/types";
import { TagTree } from "./tag-tree";
import { TagCreateDialog } from "./tag-create-dialog";

interface TagManagementDrawerProps {
  open: boolean;
  onClose: () => void;
  onTagClick: (name: string) => void;
  selectedTags: Set<string>;
  onSelectTag: (name: string) => void;
  children?: ReactNode;
}

export function TagManagementDrawer({
  open,
  onClose,
  onTagClick,
  selectedTags,
  onSelectTag,
  children,
}: TagManagementDrawerProps) {
  const [tree, setTree] = useState<TagTreeNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const loadTags = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTags();
      setTree(data.tags);
    } catch {
      // Silently handle — toast in caller
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) loadTags();
  }, [open, loadTags]);

  const handleMenuClick = (_name: string, _el: HTMLElement) => {
    // ⋯ menu will be wired in T028
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full max-w-[320px] p-0 flex flex-col"
          style={{
            backgroundColor: "var(--color-surface-container-low)",
            borderLeft: "1px solid var(--color-outline-variant)",
          }}
        >
          {/* Header */}
          <SheetHeader className="px-5 py-4 border-b flex-shrink-0" style={{ borderColor: "var(--color-outline-variant)" }}>
            <div className="flex items-center justify-between">
              <SheetTitle
                className="text-base font-semibold tracking-tight"
                style={{ color: "var(--color-primary)" }}
              >
                🏷 标签管理
              </SheetTitle>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-surface-container-highest transition-colors"
                style={{ color: "var(--color-on-surface-variant)" }}
                aria-label="关闭"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Create button */}
            <div className="mt-3">
              <button
                onClick={() => setCreateOpen(true)}
                className="w-full py-2 px-4 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--color-primary)",
                  color: "var(--color-on-primary)",
                }}
              >
                + 新建标签
              </button>
            </div>
          </SheetHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-3 py-2">
            {children ? (
              children
            ) : loading ? (
              <div className="text-center py-10">
                <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                  加载中…
                </p>
              </div>
            ) : (
              <TagTree
                tree={tree}
                selectedTags={selectedTags}
                onTagClick={onSelectTag}
                onMenuClick={handleMenuClick}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      <TagCreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          loadTags();
        }}
      />
    </>
  );
}
