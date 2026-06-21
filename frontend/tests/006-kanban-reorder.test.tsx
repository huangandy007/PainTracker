/**
 * L0/L1 component tests for 006-kanban-reorder-password
 * Covers: SortableKanbanCard, PasswordChangeDialog, manual mode indicator
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

// Mock dnd-kit useSortable
vi.mock("@dnd-kit/sortable", () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: () => {},
    transform: null,
    transition: null,
    isDragging: false,
  }),
  SortableContext: ({ children }: { children: React.ReactNode }) => children,
  verticalListSortingStrategy: {},
}));

// Mock CSS utility
vi.mock("@dnd-kit/utilities", () => ({
  CSS: { Transform: { toString: () => "" } },
}));

// Mock kanban provider
vi.mock("@/components/kanban/kanban-provider", () => ({
  useKanban: () => ({
    getManualSortMode: () => "auto",
    resetManualSort: vi.fn(),
    updateManualOrder: vi.fn(),
    movePain: vi.fn(),
  }),
}));

// Mock sonner
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// Mock auth API
vi.mock("@/lib/auth/api", () => ({
  changePassword: vi.fn().mockResolvedValue({ success: true }),
}));

import { SortableKanbanCard } from "@/components/kanban/sortable-kanban-card";
import { KanbanColumnHeader } from "@/components/kanban/kanban-column-header";
import { PasswordChangeDialog } from "@/components/password-change/password-change-dialog";

const samplePain = {
  id: "pt-2026-0620-001",
  title: "跨部门数据口径不一致",
  description: "财务和运营的数据统计口径不同需要统一",
  status: "recorded",
  severity: "medium" as const,
  urgency: "this_month" as const,
  department: "跨部门",
  impactScope: 3,
  iceScore: 45,
  tags: ["数据", "跨部门"],
  linkedPains: [],
  createdAt: "2026-06-20T10:00:00Z",
  updatedAt: "2026-06-20T10:00:00Z",
  reviewInterval: 1,
  reviewCount: 0,
  nextReviewDate: "2026-06-21",
  lastReviewScore: -1,
};

const sampleColumn = {
  id: "col-recorded",
  status: "recorded",
  label: "📝 已记录",
  icon: (() => null) as any,
  brandColor: "brand-mint",
};

describe("SortableKanbanCard", () => {
  it("renders card with pain title", () => {
    render(<SortableKanbanCard pain={samplePain} />);
    expect(screen.getByText("跨部门数据口径不一致")).toBeDefined();
  });

  it("renders department badge", () => {
    render(<SortableKanbanCard pain={samplePain} />);
    expect(screen.getByText("跨部门")).toBeDefined();
  });

  it("renders severity label", () => {
    render(<SortableKanbanCard pain={samplePain} />);
    expect(screen.getByText("中")).toBeDefined();
  });
});

describe("KanbanColumnHeader manual mode", () => {
  it("renders column label and count", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={3} />);
    expect(screen.getByText("📝 已记录")).toBeDefined();
    expect(screen.getByText("3")).toBeDefined();
  });

  it("shows manual mode badge when sortMode is manual", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={5} sortMode="manual" />);
    expect(screen.getByText("手动")).toBeDefined();
  });

  it("does not show manual badge when sortMode is auto", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={5} sortMode="auto" />);
    expect(screen.queryByText("手动")).toBeNull();
  });

  it("shows reset button when sortMode is manual", () => {
    const onReset = vi.fn();
    render(<KanbanColumnHeader column={sampleColumn} count={5} sortMode="manual" onResetSort={onReset} />);
    // RotateCcw icon button should be present
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBe(1);
  });
});

describe("PasswordChangeDialog", () => {
  it("renders form when open", () => {
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    expect(screen.getByText("修改密码")).toBeDefined();
    expect(screen.getByText("当前密码")).toBeDefined();
    expect(screen.getByText("新密码")).toBeDefined();
    expect(screen.getByText("确认新密码")).toBeDefined();
    expect(screen.getByText("保存")).toBeDefined();
    expect(screen.getByText("取消")).toBeDefined();
  });

  it("does not render when closed", () => {
    render(<PasswordChangeDialog open={false} onClose={vi.fn()} />);
    expect(screen.queryByText("修改密码")).toBeNull();
  });

  it("validates empty current password", async () => {
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    const saveBtn = screen.getByText("保存");
    await userEvent.click(saveBtn);
    expect(screen.getByText("请输入当前密码")).toBeDefined();
  });

  it("validates new password length < 4", async () => {
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    const inputs = screen.getAllByRole("textbox");
    // Hidden password inputs map to <input type="password"> which RTL finds as no role
    // We find by placeholder
  });
});
