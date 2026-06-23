"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchTags, fetchPainsByTags, renameTag, mergeTag, deleteTag } from "@/lib/tag/api";
import type { TagTreeNode } from "@/lib/tag/types";
import type { PainPoint as PainPointType } from "@/lib/pain/types";
import { TagTree } from "./tag-tree";
import { TagCreateDialog } from "./tag-create-dialog";
import { TagRenameInline } from "./tag-rename-inline";
import { TagMergeConfirmDialog } from "./tag-merge-confirm-dialog";
import { TagDeleteConfirmDialog } from "./tag-delete-confirm-dialog";
import { TagFilteredPainList } from "./tag-filtered-pain-list";
import { TagOperationsMenu } from "./tag-operations-menu";
import { useKanban } from "@/components/kanban/kanban-provider";

interface TagManagementDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function TagManagementDrawer({ open, onClose }: TagManagementDrawerProps) {
  const { setSelectedPainId } = useKanban();

  // Tree data
  const [tree, setTree] = useState<TagTreeNode[]>([]);
  const [loading, setLoading] = useState(false);

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);

  // Multi-tag selection
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());

  // Filter view
  const [filterPains, setFilterPains] = useState<PainPointType[] | null>(null);

  // Operations menu
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuTagName, setMenuTagName] = useState("");

  // Rename
  const [renameTagName, setRenameTagName] = useState<string | null>(null);

  // Merge
  const [mergeSource, setMergeSource] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);

  // Delete
  const [deleteTagName, setDeleteTagName] = useState<string | null>(null);

  const loadTags = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTags();
      setTree(data.tags);
    } catch {
      toast.error("加载标签列表失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadTags();
      setSelectedTags(new Set());
      setFilterPains(null);
    }
  }, [open, loadTags]);

  // US6: Tag click → update multi-tag selection + fetch filtered pains
  const handleTagClick = useCallback(async (name: string) => {
    const next = new Set(selectedTags);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setSelectedTags(next);

    if (next.size === 0) {
      setFilterPains(null);
      return;
    }

    try {
      const pains = await fetchPainsByTags(Array.from(next));
      setFilterPains(pains);
    } catch {
      toast.error("筛选失败");
    }
  }, [selectedTags]);

  const handleBackToTree = () => {
    setSelectedTags(new Set());
    setFilterPains(null);
  };

  // US3: Rename
  const handleRenameClick = (name: string) => {
    setMenuOpen(false);
    setRenameTagName(name);
  };

  const handleRenameSave = async (newName: string) => {
    const oldName = renameTagName;
    if (!oldName || oldName === newName) { setRenameTagName(null); return; }
    try {
      await renameTag(oldName, { newName });
      toast.success("重命名成功");
      setRenameTagName(null);
      loadTags();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "重命名失败");
    }
  };

  // US4: Merge
  const handleMenuClick = (name: string, el: HTMLElement) => {
    setMenuTagName(name);
    setMenuAnchor(el);
    setMenuOpen(true);
  };

  const handleMergeFromMenu = () => {
    setMenuOpen(false);
    setMergeSource(menuTagName);
    // Pick target from tree: prompt user to click another tag
    toast("请点击目标标签", { description: "选择要合并到的目标标签" });
  };

  // After merge source is set, clicking a tag becomes the merge target
  const handleTagClickForMerge = useCallback(async (name: string) => {
    if (!mergeSource) return;
    if (name === mergeSource) return;
    setMergeTarget(name);
  }, [mergeSource]);

  const handleMergeConfirm = async () => {
    if (!mergeSource || !mergeTarget) return;
    try {
      await mergeTag(mergeSource, { target: mergeTarget });
      toast.success(`已合并到 ${mergeTarget}`);
      setMergeSource(null);
      setMergeTarget(null);
      loadTags();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "合并失败");
    }
  };

  // US5: Delete
  const handleDeleteClick = () => {
    setMenuOpen(false);
    setDeleteTagName(menuTagName);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTagName) return;
    try {
      const resp = await deleteTag(deleteTagName);
      toast.success(`已删除标签 ${resp.name}`);
      setDeleteTagName(null);
      loadTags();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "删除失败");
    }
  };

  // Effective click handler: merge mode > tag selection mode
  const effectiveTagClick = mergeSource ? handleTagClickForMerge : handleTagClick;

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
              <SheetTitle className="text-base font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
                🏷 标签管理
              </SheetTitle>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-container-highest transition-colors"
                style={{ color: "var(--color-on-surface-variant)" }} aria-label="关闭">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3">
              <button
                onClick={() => setCreateOpen(true)}
                className="w-full py-2 px-4 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90"
                style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}
              >
                + 新建标签
              </button>
            </div>
          </SheetHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-3 py-2">
            {loading ? (
              <div className="text-center py-10">
                <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>加载中…</p>
              </div>
            ) : filterPains ? (
              <TagFilteredPainList
                selectedTags={Array.from(selectedTags)}
                pains={filterPains}
                onBack={handleBackToTree}
                onCardClick={(id) => { setSelectedPainId(id); onClose(); }}
              />
            ) : (
              <TagTree
                tree={tree}
                selectedTags={selectedTags}
                onTagClick={effectiveTagClick}
                onMenuClick={handleMenuClick}
                mergeSource={mergeSource}
                renameTagName={renameTagName}
                onRenameSave={handleRenameSave}
                onRenameCancel={() => setRenameTagName(null)}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Sub-dialogs */}
      <TagCreateDialog open={createOpen} onClose={() => setCreateOpen(false)}
        onCreated={() => { setCreateOpen(false); loadTags(); }} />

      <TagOperationsMenu
        open={menuOpen} anchor={menuAnchor} onClose={() => setMenuOpen(false)}
        onRename={() => handleRenameClick(menuTagName)}
        onMerge={handleMergeFromMenu}
        onDelete={handleDeleteClick}
      />

      {mergeSource && mergeTarget && (
        <TagMergeConfirmDialog
          open={!!mergeTarget}
          source={mergeSource} target={mergeTarget}
          affectedPains={0}
          onConfirm={handleMergeConfirm}
          onCancel={() => { setMergeSource(null); setMergeTarget(null); }}
        />
      )}

      <TagDeleteConfirmDialog
        open={!!deleteTagName}
        tagName={deleteTagName || ""} affectedPains={0}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTagName(null)}
      />
    </>
  );
}
