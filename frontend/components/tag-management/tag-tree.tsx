"use client";

import type { TagTreeNode } from "@/lib/tag/types";

interface TagTreeProps {
  tree: TagTreeNode[];
  selectedTags: Set<string>;
  onTagClick: (name: string) => void;
  onMenuClick: (name: string, el: HTMLElement) => void;
}

export function TagTree({ tree, selectedTags, onTagClick, onMenuClick }: TagTreeProps) {
  if (tree.length === 0) {
    return (
      <div className="text-center py-10 px-4">
        <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
          暂无标签
        </p>
        <p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>
          点击上方"新建标签"开始创建
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {tree.map((node) => (
        <TagTreeItem
          key={node.name}
          node={node}
          depth={0}
          selectedTags={selectedTags}
          onTagClick={onTagClick}
          onMenuClick={onMenuClick}
        />
      ))}
    </div>
  );
}

function TagTreeItem({
  node,
  depth,
  selectedTags,
  onTagClick,
  onMenuClick,
}: {
  node: TagTreeNode;
  depth: number;
  selectedTags: Set<string>;
  onTagClick: (name: string) => void;
  onMenuClick: (name: string, el: HTMLElement) => void;
}) {
  const isSelected = selectedTags.has(node.name);
  const hasChildren = node.children.length > 0;
  const indent = depth * 16; // 4× base unit per depth level — DESIGN.md §Spacing

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => onTagClick(node.name)}
        onKeyDown={(e) => { if (e.key === "Enter") onTagClick(node.name); }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors group"
        style={{
          paddingLeft: `${12 + indent}px`,
          backgroundColor: isSelected
            ? "var(--color-surface-container-high)"
            : "transparent",
          borderLeft: isSelected
            ? "2px solid var(--color-brand-ochre)"
            : "2px solid transparent",
          fontSize: "var(--design-font-body-sm, 14px)",
        }}
      >
        {/* Expand indicator for parent tags */}
        <span className="w-4 text-xs" style={{ color: "var(--color-muted)" }}>
          {hasChildren ? "▾" : "·"}
        </span>

        {/* Tag name */}
        <span
          className="flex-1 truncate"
          style={{
            color: "var(--color-ink)",
            fontFamily: "Inter, sans-serif",
            fontWeight: hasChildren ? 600 : 400,
          }}
        >
          {node.name}
        </span>

        {/* Pain count badge */}
        <span
          className="inline-flex items-center justify-center min-w-[24px] h-5 px-1.5 rounded-full text-xs font-semibold"
          style={{
            backgroundColor: "var(--color-brand-teal)",
            color: "var(--color-on-dark)",
            fontFamily: "Inter, sans-serif",
          }}
        >
          {node.painCount}
        </span>

        {/* ⋯ menu button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onMenuClick(node.name, e.currentTarget);
          }}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:opacity-80 transition-opacity"
          style={{ color: "var(--color-on-surface-variant)" }}
          aria-label={`${node.name} 操作菜单`}
        >
          ⋯
        </button>
      </div>

      {/* Children */}
      {node.children.map((child) => (
        <TagTreeItem
          key={child.name}
          node={child}
          depth={depth + 1}
          selectedTags={selectedTags}
          onTagClick={onTagClick}
          onMenuClick={onMenuClick}
        />
      ))}
    </>
  );
}
