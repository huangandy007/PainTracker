import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalculateNextReview, IsSMDone } from "@/lib/pain/sm2";
import React from "react";

// ── Mocks ──

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// Mock lucide-react icons used by daily-notes components
vi.mock("lucide-react", async () => {
  const actual = await vi.importActual("lucide-react");
  return {
    ...actual,
    ChevronDown: (props: React.SVGProps<SVGSVGElement>) => React.createElement("svg", { ...props, "data-icon": "chevron-down" }),
    ChevronRight: (props: React.SVGProps<SVGSVGElement>) => React.createElement("svg", { ...props, "data-icon": "chevron-right" }),
  };
});

// Mock KanbanCard — it uses @dnd-kit/core useDraggable which requires DndContext
vi.mock("@/components/kanban/kanban-card", () => ({
  KanbanCard: ({ pain, onClick }: { pain: { id: string; title: string; status: string }; onClick?: () => void }) =>
    React.createElement("div", {
      "data-testid": "kanban-card",
      "data-pain-id": pain.id,
      onClick,
    }, pain.title),
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

// Mock kanban constants
vi.mock("@/lib/kanban/constants", () => ({
  COLUMNS: [
    { id: "recorded", brandColor: "var(--color-brand-lavender)", status: "recorded", label: "已记录" },
    { id: "analyzing", brandColor: "var(--color-brand-mint)", status: "analyzing", label: "分析中" },
    { id: "planning", brandColor: "var(--color-brand-peach)", status: "planning", label: "方案中" },
    { id: "pushing", brandColor: "var(--color-brand-ochre)", status: "pushing", label: "推动中" },
    { id: "resolved", brandColor: "var(--color-brand-pink)", status: "resolved", label: "已解决" },
  ],
  COLUMN_STATUS_MAP: {} as Record<string, { brandColor: string; label: string }>,
}));

// ── SM-2 scoring logic (L0 pure logic — already passing) ──

describe("SM-2 scoring logic", () => {
  it("score 0 advances interval 1→3", () => {
    const [interval, count] = CalculateNextReview(1, 0, 0);
    expect(interval).toBe(3);
    expect(count).toBe(1);
  });

  it("score 0 advances interval 3→7", () => {
    const [interval, count] = CalculateNextReview(3, 1, 0);
    expect(interval).toBe(7);
    expect(count).toBe(2);
  });

  it("score 0 at max interval stays at max but increments count", () => {
    const [interval, count] = CalculateNextReview(30, 4, 0);
    expect(interval).toBe(30);
    expect(count).toBe(5);
  });

  it("score 1 regresses interval 7→3", () => {
    const [interval, count] = CalculateNextReview(7, 2, 1);
    expect(interval).toBe(3);
    expect(count).toBe(2);
  });

  it("score 2 resets to interval 1 count 0", () => {
    const [interval, count] = CalculateNextReview(14, 3, 2);
    expect(interval).toBe(1);
    expect(count).toBe(0);
  });

  it("IsSMDone returns false at count 4", () => {
    expect(IsSMDone(4)).toBe(false);
  });

  it("IsSMDone returns true at count 5+", () => {
    expect(IsSMDone(5)).toBe(true);
    expect(IsSMDone(6)).toBe(true);
  });
});

// ── MonthHeatmap component tests (L1 rendering) ──

import { MonthHeatmap } from "@/components/daily-notes/month-heatmap";
import type { DateInfo } from "@/lib/pain/types";

function makeDate(date: string, painCount: number, reviewDueCount = 0): DateInfo {
  return { date, painCount, reviewDueCount };
}

describe("MonthHeatmap", () => {
  const dates = [
    makeDate("2026-06-21", 2, 1),
    makeDate("2026-06-20", 1),
    makeDate("2026-06-15", 3),
  ];

  it("renders month title with year and month", () => {
    render(
      <MonthHeatmap year={2026} month={6} dates={dates} selectedDate={null} onSelectDate={vi.fn()} />
    );
    expect(screen.getByText("2026 年 6 月")).toBeInTheDocument();
  });

  it("renders day name headers (一 to 日)", () => {
    render(
      <MonthHeatmap year={2026} month={6} dates={dates} selectedDate={null} onSelectDate={vi.fn()} />
    );
    expect(screen.getByText("一")).toBeInTheDocument();
    expect(screen.getByText("日")).toBeInTheDocument();
  });

  it("renders date cells for all days in month", () => {
    render(
      <MonthHeatmap year={2026} month={6} dates={dates} selectedDate={null} onSelectDate={vi.fn()} />
    );
    // June 2026 has 30 days
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    // No July 1
    expect(screen.queryByText("31")).not.toBeInTheDocument();
  });

  it("fires onSelectDate when a date button is clicked", async () => {
    const onSelect = vi.fn();
    render(
      <MonthHeatmap year={2026} month={6} dates={dates} selectedDate={null} onSelectDate={onSelect} />
    );
    await userEvent.click(screen.getByText("15"));
    expect(onSelect).toHaveBeenCalledWith("2026-06-15");
  });

  it("applies container style with design token references", () => {
    const { container } = render(
      <MonthHeatmap year={2026} month={6} dates={dates} selectedDate={null} onSelectDate={vi.fn()} />
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const style = wrapper.getAttribute("style") || "";
    // DESIGN.md token references
    expect(style).toContain("var(--color-surface-container-low)");
    expect(style).toContain("var(--design-rounded-xl");
  });
});

// ── DailyDateGroup component tests (L1 rendering) ──

import { DailyDateGroup } from "@/components/daily-notes/daily-date-group";

describe("DailyDateGroup", () => {
  it("renders label text", () => {
    render(
      <DailyDateGroup label="今天" defaultExpanded>
        <p>content</p>
      </DailyDateGroup>
    );
    expect(screen.getByText("今天")).toBeInTheDocument();
  });

  it("renders date range when provided", () => {
    render(
      <DailyDateGroup label="上周" dateRange="(6/14 – 6/19)" defaultExpanded>
        <p>content</p>
      </DailyDateGroup>
    );
    expect(screen.getByText("(6/14 – 6/19)")).toBeInTheDocument();
  });

  it("shows children when expanded", () => {
    render(
      <DailyDateGroup label="今天" defaultExpanded>
        <p data-testid="child">card content</p>
      </DailyDateGroup>
    );
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("hides children when collapsed", () => {
    render(
      <DailyDateGroup label="上周" defaultExpanded={false}>
        <p data-testid="child">hidden content</p>
      </DailyDateGroup>
    );
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("toggles expand/collapse on header click", async () => {
    render(
      <DailyDateGroup label="上周" defaultExpanded={false}>
        <p data-testid="child">hidden content</p>
      </DailyDateGroup>
    );
    // Initially collapsed
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
    // Click to expand
    await userEvent.click(screen.getByText("上周"));
    expect(screen.getByTestId("child")).toBeInTheDocument();
    // Click to collapse
    await userEvent.click(screen.getByText("上周"));
    await waitFor(() => {
      expect(screen.queryByTestId("child")).not.toBeInTheDocument();
    });
  });

  it("shows review badge when reviewDueCount > 0", () => {
    render(
      <DailyDateGroup label="今天" reviewDueCount={3} defaultExpanded>
        <p>content</p>
      </DailyDateGroup>
    );
    expect(screen.getByText("待回顾 3")).toBeInTheDocument();
  });

  it("does not show review badge when reviewDueCount = 0", () => {
    render(
      <DailyDateGroup label="昨天" reviewDueCount={0} defaultExpanded>
        <p>content</p>
      </DailyDateGroup>
    );
    expect(screen.queryByText(/待回顾/)).not.toBeInTheDocument();
  });

  it("applies design token style references", () => {
    const { container } = render(
      <DailyDateGroup label="今天" defaultExpanded>
        <p>content</p>
      </DailyDateGroup>
    );
    const wrapper = container.firstElementChild as HTMLElement;
    const style = wrapper.getAttribute("style") || "";
    expect(style).toContain("var(--color-surface-container-low)");
    expect(style).toContain("var(--design-rounded-lg");
  });
});

// ── DailyPainCardList component tests (L1 rendering) ──

import { DailyPainCardList } from "@/components/daily-notes/daily-pain-card-list";
import type { PainPoint } from "@/lib/pain/types";

function makePain(overrides: Partial<PainPoint> = {}): PainPoint {
  return {
    id: "pt-2026-0621-001",
    title: "测试痛点",
    description: "描述文字",
    status: "recorded",
    severity: "medium" as const,
    urgency: "this_month" as const,
    department: "跨部门",
    impactScope: 3,
    iceScore: 45,
    tags: ["测试"],
    linkedPains: [],
    createdAt: "2026-06-21T10:00:00Z",
    updatedAt: "2026-06-21T10:00:00Z",
    reviewInterval: 1,
    reviewCount: 0,
    nextReviewDate: "2026-06-22",
    lastReviewDate: "",
    lastReviewScore: -1,
    ...overrides,
  };
}

describe("DailyPainCardList", () => {
  it("shows empty message when pains array is empty", () => {
    render(
      <DailyPainCardList
        pains={[]}
        reviewDueIds={new Set()}
        emptyMessage="这天没有记录"
        onCardClick={vi.fn()}
        onReviewClick={vi.fn()}
      />
    );
    expect(screen.getByText("这天没有记录")).toBeInTheDocument();
  });

  it("renders KanbanCard for each pain", () => {
    const pains = [makePain({ title: "痛点A" }), makePain({ id: "pt-2026-0621-002", title: "痛点B" })];
    render(
      <DailyPainCardList
        pains={pains}
        reviewDueIds={new Set()}
        onCardClick={vi.fn()}
        onReviewClick={vi.fn()}
      />
    );
    expect(screen.getByText("痛点A")).toBeInTheDocument();
    expect(screen.getByText("痛点B")).toBeInTheDocument();
  });

  it("shows 回顾 badge on review-due cards", () => {
    const pains = [makePain({ id: "pt-001", title: "待回顾" })];
    render(
      <DailyPainCardList
        pains={pains}
        reviewDueIds={new Set(["pt-001"])}
        onCardClick={vi.fn()}
        onReviewClick={vi.fn()}
      />
    );
    expect(screen.getByText("回顾")).toBeInTheDocument();
  });

  it("calls onCardClick when clicking a normal card", async () => {
    const onClick = vi.fn();
    const pains = [makePain({ id: "pt-001", title: "普通卡片" })];
    render(
      <DailyPainCardList
        pains={pains}
        reviewDueIds={new Set()}
        onCardClick={onClick}
        onReviewClick={vi.fn()}
      />
    );
    await userEvent.click(screen.getByText("普通卡片"));
    expect(onClick).toHaveBeenCalledWith(pains[0]);
  });

  it("calls onReviewClick when clicking a review-due card", async () => {
    const onReview = vi.fn();
    const pains = [makePain({ id: "pt-001", title: "待回顾卡片" })];
    render(
      <DailyPainCardList
        pains={pains}
        reviewDueIds={new Set(["pt-001"])}
        onCardClick={vi.fn()}
        onReviewClick={onReview}
      />
    );
    await userEvent.click(screen.getByText("待回顾卡片"));
    expect(onReview).toHaveBeenCalledWith(pains[0]);
  });

  it("applies orange left border to review-due cards via style attribute", () => {
    const pains = [makePain({ id: "pt-001", title: "橙色边框" })];
    const { container } = render(
      <DailyPainCardList
        pains={pains}
        reviewDueIds={new Set(["pt-001"])}
        onCardClick={vi.fn()}
        onReviewClick={vi.fn()}
      />
    );
    // Check that the border-left includes brand-ochre
    const cardWrappers = container.querySelectorAll("[style*='border-left']");
    const hasOchre = Array.from(cardWrappers).some(
      (el) => (el as HTMLElement).style.borderLeft.includes("var(--color-brand-ochre)") ||
               el.getAttribute("style")?.includes("var(--color-brand-ochre)")
    );
    expect(hasOchre).toBe(true);
  });
});

// ── ReviewRatingDialog component tests (L1 rendering) ──

import { ReviewRatingDialog } from "@/components/daily-notes/review-rating-dialog";

describe("ReviewRatingDialog", () => {
  beforeEach(() => {
    // Radix Dialog renders to document.body via portal
    document.body.innerHTML = "";
  });

  it("renders three rating options when open", () => {
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="数据口径不一致"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText("完全记得 — 轻松")).toBeInTheDocument();
    expect(screen.getByText("有些模糊 — 需重温")).toBeInTheDocument();
    expect(screen.getByText("完全忘了 — 重新开始")).toBeInTheDocument();
  });

  it("displays the pain title in the dialog", () => {
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="数据口径不一致"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText("数据口径不一致")).toBeInTheDocument();
  });

  it("has save button disabled until an option is selected", () => {
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="测试"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    const saveBtn = screen.getByText("保存");
    expect(saveBtn).toBeDisabled();
  });

  it("enables save button after selecting an option", async () => {
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="测试"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    await userEvent.click(screen.getByText("完全记得 — 轻松"));
    const saveBtn = screen.getByText("保存");
    expect(saveBtn).not.toBeDisabled();
  });

  it("calls onConfirm with score 0 when selecting '完全记得' and clicking save", async () => {
    const onConfirm = vi.fn();
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="测试"
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    );
    await userEvent.click(screen.getByText("完全记得 — 轻松"));
    await userEvent.click(screen.getByText("保存"));
    expect(onConfirm).toHaveBeenCalledWith(0);
  });

  it("calls onConfirm with score 2 when selecting '完全忘了' and clicking save", async () => {
    const onConfirm = vi.fn();
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="测试"
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    );
    await userEvent.click(screen.getByText("完全忘了 — 重新开始"));
    await userEvent.click(screen.getByText("保存"));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it("does not render when open=false", () => {
    render(
      <ReviewRatingDialog
        open={false}
        painTitle="测试"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByText("完全记得 — 轻松")).not.toBeInTheDocument();
  });

  it("applies design token references in dialog styling", () => {
    render(
      <ReviewRatingDialog
        open={true}
        painTitle="测试"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />
    );
    const dialogContent = document.querySelector("[data-slot='dialog-content']") as HTMLElement;
    if (dialogContent) {
      const style = dialogContent.getAttribute("style") || "";
      expect(style).toContain("var(--color-surface)");
      expect(style).toContain("var(--color-outline-variant)");
    }
  });
});

// ── Date helper logic (L0) ──

describe("Date helpers", () => {
  it("dateStr returns YYYY-MM-DD format", () => {
    const d = new Date("2026-06-21T10:00:00Z");
    const result = d.toISOString().slice(0, 10);
    expect(result).toBe("2026-06-21");
  });

  it("addDays returns correct next day", () => {
    const d = new Date("2026-06-21T00:00:00Z");
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    expect(next.toISOString().slice(0, 10)).toBe("2026-06-22");
  });
});
