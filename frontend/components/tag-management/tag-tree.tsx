"use client";

import { useDraggable, useDroppable, DndContext, DragOverlay, type DragStartEvent, type DragEndEvent } from "@dnd-kit/core";
import { useState } from "react";
import type { TagTreeNode } from "@/lib/tag/types";
import { TagRenameInline } from "./tag-rename-inline";

interface TagTreeProps {
  tree: TagTreeNode[];
  selectedTags: Set<string>;
  onTagClick: (name: string) => void;
  onMenuClick: (name: string, el: HTMLElement) => void;
  mergeSource?: string | null;
  renameTagName?: string | null;
  onRenameSave?: (newName: string) => void;
  onRenameCancel?: () => void;
}

export function TagTree({
  tree,
  selectedTags,
  onTagClick,
  onMenuClick,
  mergeSource,
  renameTagName,
  onRenameSave,
  onRenameCancel,
}: TagTreeProps) {
  const [dragName, setDragName] = useState<string | null>(null);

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
    <DndContext
      onDragStart={(e: DragStartEvent) => setDragName(e.active.id as string)}
      onDragEnd={(e: DragEndEvent) => {
        const source = e.active.id as string;
        const over = e.over?.id as string | undefined;
        if (over && source !== over && onTagClick) {
          onTagClick(source);
          onTagClick(over);
        }
        setDragName(null);
      }}
    >
      <div className="flex flex-col">
        {tree.map((node) => (
          <TagTreeItem
            key={node.name}
            node={node}
            depth={0}
            selectedTags={selectedTags}
            onTagClick={onTagClick}
            onMenuClick={onMenuClick}
            mergeSource={mergeSource}
            renameTagName={renameTagName}
            onRenameSave={onRenameSave}
            onRenameCancel={onRenameCancel}
          />
        ))}
      </div>
      <DragOverlay>
        {dragName ? (
          <div
            className="px-3 py-2 rounded-lg text-sm font-semibold opacity-80"
            style={{
              backgroundColor: "var(--color-brand-peach)",
              color: "var(--color-on-dark)",
            }}
          >
            {dragName}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function TagTreeItem({
  node,
  depth,
  selectedTags,
  onTagClick,
  onMenuClick,
  mergeSource,
  renameTagName,
  onRenameSave,
  onRenameCancel,
}: {
  node: TagTreeNode;
  depth: number;
  selectedTags: Set<string>;
  onTagClick: (name: string) => void;
  onMenuClick: (name: string, el: HTMLElement) => void;
  mergeSource?: string | null;
  renameTagName?: string | null;
  onRenameSave?: (newName: string) => void;
  onRenameCancel?: () => void;
}) {
  const isSelected = selectedTags.has(node.name);
  const isMergeSource = mergeSource === node.name;
  const hasChildren = node.children.length > 0;
  const indent = depth * 16;

  const { attributes, listeners, setNodeRef: setDragRef, transform, isDragging } = useDraggable({ id: node.name });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: node.name });

  const dragStyle = transform ? {
    transform: `translate(${transform.x}px, ${transform.y}px)`,
    opacity: isDragging ? 0.5 : 1,
  } : undefined;

  return (
    <>
      <div
        ref={setDropRef}
        className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors group"
        style={{
          paddingLeft: `${12 + indent}px`,
          backgroundColor: isOver
            ? "var(--color-brand-peach)"
            : isSelected || isMergeSource
              ? "var(--color-surface-container-high)"
              : "transparent",
          borderLeft: isMergeSource
            ? "2px solid var(--color-brand-ochre)"
            : isSelected
              ? "2px solid var(--color-brand-ochre)"
              : "2px solid transparent",
          fontSize: "var(--design-font-body-sm, 14px)",
          opacity: isDragging ? 0.5 : 1,
          ...dragStyle,
        }}
      >
        {/* Draggable handle */}
        <span
          ref={setDragRef} {...attributes} {...listeners}
          className="cursor-grab active:cursor-grabbing text-xs px-0.5"
          style={{ color: "var(--color-muted)" }}
        >
          {hasChildren ? "▾" : "⠿"}
        </span>

        {/* Name or inline rename */}
        {renameTagName === node.name && onRenameSave && onRenameCancel ? (
          <div className="flex-1">
            <TagRenameInline currentName={node.name} onSave={onRenameSave} onCancel={onRenameCancel} />
          </div>
        ) : (
          <span
            role="button" tabIndex={0}
            onClick={() => onTagClick(node.name)}
            onKeyDown={(e) => { if (e.key === "Enter") onTagClick(node.name); }}
            className="flex-1 truncate"
            style={{
              color: "var(--color-ink)",
              fontFamily: "Inter, sans-serif",
              fontWeight: hasChildren ? 600 : 400,
            }}
          >
            {node.name}
          </span>
        )}

        {/* Pain count */}
        <span
          className="inline-flex items-center justify-center min-w-[24px] h-5 px-1.5 rounded-full text-xs font-semibold"
          style={{ backgroundColor: "var(--color-brand-teal)", color: "var(--color-on-dark)" }}
        >
          {node.painCount}
        </span>

        {/* ⋯ menu */}
        <button
          onClick={(e) => { e.stopPropagation(); onMenuClick(node.name, e.currentTarget); }}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:opacity-80 transition-opacity"
          style={{ color: "var(--color-on-surface-variant)" }}
          aria-label={`${node.name} 操作菜单`}
        >
          ⋯
        </button>
      </div>

      {node.children.map((child) => (
        <TagTreeItem
          key={child.name}
          node={child} depth={depth + 1}
          selectedTags={selectedTags}
          onTagClick={onTagClick} onMenuClick={onMenuClick}
          mergeSource={mergeSource}
          renameTagName={renameTagName}
          onRenameSave={onRenameSave} onRenameCancel={onRenameCancel}
        />
      ))}
    </>
  );
}
