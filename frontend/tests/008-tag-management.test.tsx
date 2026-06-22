import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TagTree } from "@/components/tag-management/tag-tree";
import { TagCreateDialog } from "@/components/tag-management/tag-create-dialog";
import { TagDeleteConfirmDialog } from "@/components/tag-management/tag-delete-confirm-dialog";
import type { TagTreeNode } from "@/lib/tag/types";

// Mock sonner toast
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Mock createTag API
vi.mock("@/lib/tag/api", () => ({
  createTag: vi.fn().mockResolvedValue({ name: "#测试", createdAt: "2026-01-01T00:00:00Z" }),
  fetchTags: vi.fn().mockResolvedValue({ tags: [] }),
  fetchPainsByTags: vi.fn().mockResolvedValue([]),
  renameTag: vi.fn().mockResolvedValue({}),
  mergeTag: vi.fn().mockResolvedValue({}),
  deleteTag: vi.fn().mockResolvedValue({ name: "#x", deleted: true, affectedPains: 0 }),
}));

const mockTree: TagTreeNode[] = [
  { name: "#数据", painCount: 8, children: [
    { name: "#数据/口径", painCount: 3, children: [] },
  ]},
  { name: "#流程", painCount: 5, children: [] },
];

describe("TagTree", () => {
  it("renders empty state when no tags", () => {
    render(<TagTree tree={[]} selectedTags={new Set()} onTagClick={vi.fn()} onMenuClick={vi.fn()} />);
    expect(screen.getByText("暂无标签")).toBeDefined();
  });

  it("renders tree with tags", () => {
    render(<TagTree tree={mockTree} selectedTags={new Set()} onTagClick={vi.fn()} onMenuClick={vi.fn()} />);
    expect(screen.getByText("#数据")).toBeDefined();
    expect(screen.getByText("#流程")).toBeDefined();
    expect(screen.getByText("#数据/口径")).toBeDefined();
  });

  it("displays pain counts", () => {
    render(<TagTree tree={mockTree} selectedTags={new Set()} onTagClick={vi.fn()} onMenuClick={vi.fn()} />);
    expect(screen.getByText("8")).toBeDefined();
    expect(screen.getByText("5")).toBeDefined();
    expect(screen.getByText("3")).toBeDefined();
  });

  it("calls onTagClick when tag is clicked", () => {
    const onClick = vi.fn();
    render(<TagTree tree={mockTree} selectedTags={new Set()} onTagClick={onClick} onMenuClick={vi.fn()} />);
    fireEvent.click(screen.getByText("#流程"));
    expect(onClick).toHaveBeenCalledWith("#流程");
  });

  it("renders selected tags with ochre border", () => {
    const selected = new Set(["#流程"]);
    const { container } = render(<TagTree tree={mockTree} selectedTags={selected} onTagClick={vi.fn()} onMenuClick={vi.fn()} />);
    // The container should have an element with brand-ochre border
    expect(container.innerHTML).toContain("brand-ochre");
  });
});

describe("TagCreateDialog", () => {
  it("renders dialog when open", () => {
    render(<TagCreateDialog open={true} onClose={vi.fn()} onCreated={vi.fn()} />);
    expect(screen.getByText("新建标签")).toBeDefined();
  });

  it("does not render when closed", () => {
    render(<TagCreateDialog open={false} onClose={vi.fn()} onCreated={vi.fn()} />);
    expect(screen.queryByText("新建标签")).toBeNull();
  });

  it("shows validation error for missing #", async () => {
    render(<TagCreateDialog open={true} onClose={vi.fn()} onCreated={vi.fn()} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "无井号" } });
    fireEvent.submit(screen.getByText("创建").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("标签必须以 # 开头")).toBeDefined();
    });
  });
});

describe("TagDeleteConfirmDialog", () => {
  it("renders confirmation dialog", () => {
    render(<TagDeleteConfirmDialog open={true} tagName="#测试" affectedPains={5}
      onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("确认删除标签？")).toBeDefined();
    expect(screen.getByText("确认删除")).toBeDefined();
  });

  it("calls onConfirm when confirmed", () => {
    const onConfirm = vi.fn();
    render(<TagDeleteConfirmDialog open={true} tagName="#测试" affectedPains={5}
      onConfirm={onConfirm} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByText("确认删除"));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("calls onCancel when cancelled", () => {
    const onCancel = vi.fn();
    render(<TagDeleteConfirmDialog open={true} tagName="#测试" affectedPains={5}
      onConfirm={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByText("取消"));
    expect(onCancel).toHaveBeenCalled();
  });
});
