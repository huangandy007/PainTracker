/**
 * L0/L1 + L3 tests for 006-kanban-reorder-password
 * Covers: KanbanColumnHeader manual mode, PasswordChangeDialog form
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

// Mock sonner
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// Mock auth API
vi.mock("@/lib/auth/api", () => ({ changePassword: vi.fn().mockResolvedValue({ success: true }) }));

import { KanbanColumnHeader } from "@/components/kanban/kanban-column-header";
import { PasswordChangeDialog } from "@/components/password-change/password-change-dialog";
import type { ColumnDef } from "@/lib/kanban/constants";

const sampleColumn: ColumnDef = {
  id: "col-recorded", status: "recorded", label: "📝 已记录",
  icon: (() => null) as any, brandColor: "brand-mint",
};

describe("KanbanColumnHeader — manual mode (006-US1)", () => {
  it("shows column label and count", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={3} />);
    expect(screen.getByText("📝 已记录")).toBeDefined();
    expect(screen.getByText("3")).toBeDefined();
  });

  it("shows 手动 badge when sortMode='manual'", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={5} sortMode="manual" />);
    expect(screen.getByText("手动")).toBeDefined();
  });

  it("hides 手动 badge when sortMode='auto'", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={3} sortMode="auto" />);
    expect(screen.queryByText("手动")).toBeNull();
  });

  it("renders reset button in manual mode", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={5} sortMode="manual" onResetSort={vi.fn()} />);
    expect(screen.getAllByRole("button").length).toBeGreaterThanOrEqual(1);
  });

  it("does not render reset button in auto mode", () => {
    render(<KanbanColumnHeader column={sampleColumn} count={3} sortMode="auto" onResetSort={vi.fn()} />);
    // Only the count badge, no reset button
    const buttons = screen.queryAllByRole("button");
    expect(buttons.length).toBe(0);
  });
});

describe("PasswordChangeDialog — form validation (006-US2)", () => {
  it("renders all fields when open", () => {
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    expect(screen.getByText("修改密码")).toBeDefined();
    expect(screen.getByPlaceholderText("输入当前密码")).toBeDefined();
    expect(screen.getByPlaceholderText("至少 4 位")).toBeDefined();
    expect(screen.getByPlaceholderText("再次输入新密码")).toBeDefined();
    expect(screen.getByText("保存")).toBeDefined();
    expect(screen.getByText("取消")).toBeDefined();
  });

  it("hidden when closed", () => {
    render(<PasswordChangeDialog open={false} onClose={vi.fn()} />);
    expect(screen.queryByText("修改密码")).toBeNull();
  });

  it("shows error with empty current password", async () => {
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    await userEvent.click(screen.getByText("保存"));
    expect(screen.getByText("请输入当前密码")).toBeDefined();
  });

  it("shows error when new password < 4 chars", async () => {
    const user = userEvent.setup();
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("输入当前密码"), "correct");
    await user.type(screen.getByPlaceholderText("至少 4 位"), "ab");
    await user.click(screen.getByText("保存"));
    expect(screen.getByText("新密码至少 4 位")).toBeDefined();
  });

  it("shows error when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<PasswordChangeDialog open={true} onClose={vi.fn()} />);
    await user.type(screen.getByPlaceholderText("输入当前密码"), "correct");
    await user.type(screen.getByPlaceholderText("至少 4 位"), "newpassword");
    await user.type(screen.getByPlaceholderText("再次输入新密码"), "different");
    await user.click(screen.getByText("保存"));
    expect(screen.getByText("两次输入的密码不一致")).toBeDefined();
  });

  it("calls close on cancel button", async () => {
    const onClose = vi.fn();
    render(<PasswordChangeDialog open={true} onClose={onClose} />);
    await userEvent.click(screen.getByText("取消"));
    expect(onClose).toHaveBeenCalled();
  });
});
