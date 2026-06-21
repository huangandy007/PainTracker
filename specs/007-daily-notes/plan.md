# Implementation Plan: 每日记录

**Branch**: `007-daily-notes` | **Date**: 2026-06-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-daily-notes/spec.md`

## Summary

为痛点管理系统添加"每日记录"页面——月度热力图索引 + 按创建日期分组的时间线视图 + SM-2 间隔回顾系统。用户打开页面即可看到按日期组织的痛点卡片，SM-2 到期卡片自动橙色高亮提醒。技术方案：前端新建 `/daily-notes` 路由页面，后端在 PainPoint 实体上新增 5 个 SM-2 字段 + 4 个 API 端点。

## Technical Context

**Language/Version**: Go 1.x (backend), TypeScript 5.x + React 19 (frontend)

**Primary Dependencies**: Echo v4 (backend), Next.js 16 (frontend), shadcn/ui (components)

**Storage**: SQLite via `modernc.org/sqlite` — 新增 `review_interval`, `review_count`, `next_review_date`, `last_review_date`, `last_review_score` 字段到 `pain_points` 表

**Testing**: `go test ./...` (backend), Vitest + RTL (frontend)

**Target Platform**: Web (localhost:3000 frontend, :57080 backend)

**Project Type**: Web application (Go backend + Next.js frontend)

**Performance Goals**: 每日记录页面加载 ≤ 1s (SC-001), 回顾打分 ≤ 3s (SC-002)

**Constraints**: 纯本地 SQLite, 无外网依赖, ≤ 500 条痛点数据量

**Scale/Scope**: 单用户, 1 个新路由 + 4 个新 API + 5 个新组件 + PainPoint Schema 扩展

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 本地优先 | ✅ | 所有数据本地 SQLite — SM-2 状态存储在同库 |
| II. 中文优先 | ✅ | 全部 UI 文案使用中文（"今天"/"昨天"/"待回顾"等） |
| III. 无协作 | ✅ | 纯本地单用户，无任何协作能力 |
| IV. 视觉 token 真理来源 | ✅ | 热力图使用 `var(--color-brand-teal)`，回顾高亮使用 `var(--color-brand-ochre)` |
| V. 视觉参考样本 | ✅ | 本 feature 无对应 `code.html` 参考页——spec Assumptions 已记录，按 DESIGN.md token 自由实现 |
| VI. 目标用户视觉约束 | ✅ | 信息密度适中（时间线列表），无 heavy 动画，微交互仅 hover 过渡 + 面板滑入 |
| VII. 组件库基底 | ✅ | Tailwind CSS + shadcn/ui 组件（Select, Dialog）+ lucide-react 图标 |
| VIII. 设计哲学 | ✅ | 暖色基底，饱和度对比区分层级，无 heavy shadow，圆角统一 |
| IX. 暗色/亮色 | ✅ | 继承现有双模式，所有新组件使用 token（自动适配暗色） |
| X. 密码安全 | ✅ | `/daily-notes` 路由受现有密码保护 |

**Gate Result**: PASS — 零违规，无需复杂度豁免。

## Project Structure

### Documentation (this feature)

```text
specs/007-daily-notes/
├── plan.md              # This file
├── research.md          # Phase 0: SM-2 algorithm + heatmap pattern
├── data-model.md        # Phase 1: PainPoint SM-2 fields + migration
├── quickstart.md        # Phase 1: manual validation scenarios
├── contracts/           # Phase 1: API contracts
│   └── daily-notes-api.md
└── tasks.md             # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
backend/
├── internal/pain/
│   ├── model.go            # [MODIFY] Add SM-2 fields to PainPoint + PatchPainRequest
│   ├── store.go            # [MODIFY] Add ReviewDue, ListByDateRange, SM-2 CRUD
│   ├── service.go          # [MODIFY] Add SM-2 scoring logic, auto-init on create
│   └── handler.go          # [MODIFY] Add 4 new routes + handlers
├── internal/db/
│   └── sqlite.go           # [MODIFY] Add SM-2 columns to pain_points schema migration
└── internal/pain/
    └── sm2_service_test.go  # [NEW] SM-2 scoring unit tests

frontend/
├── app/daily-notes/
│   └── page.tsx             # [NEW] Daily notes page entry
├── components/daily-notes/
│   ├── daily-notes-provider.tsx    # [NEW] State: selected date, groups, review queue
│   ├── month-heatmap.tsx            # [NEW] Month calendar heatmap
│   ├── daily-date-group.tsx         # [NEW] Collapsible date group
│   ├── review-rating-dialog.tsx     # [NEW] SM-2 rating dialog
│   └── daily-pain-card-list.tsx     # [NEW] Pain card list (reuses KanbanCard)
├── components/sidebar/
│   └── sidebar.tsx           # [MODIFY] Enable "📅 每日记录" button (route to /daily-notes)
├── lib/pain/
│   ├── types.ts              # [MODIFY] Add SM-2 fields to PainPoint interface
│   └── api.ts                # [MODIFY] Add daily-notes API functions
└── tests/
    └── 007-daily-notes.test.tsx  # [NEW] Frontend component tests
```

**Structure Decision**: 沿用项目现有的 `backend/internal/` + `frontend/` 分层。每日记录是独立页面，归入 `frontend/app/daily-notes/`（Next.js App Router 约定）。SM-2 逻辑内聚在 `backend/internal/pain/` 下（与现有 PainPoint 模型同模块），不单独拆模块（YAGNI——当前只有 PainPoint 需要 SM-2）。

## Frontend Design

> 本节遵循 Constitution §IV（视觉 token 真理来源）和 §VII（组件库基底）。
> 所有视觉值必须引用 DESIGN.md token，禁止内联 hex/字号/间距。

### 视觉参考样本

⚠️ 本 feature 无直接对应的 `code.html` 参考页面。实现时可参考以下最接近的页面以理解设计语言：

| 页面 | 路径 | 参考用途 |
|------|------|---------|
| 看板 | `design-reference/stitch-export/stitch_colorful_design_system_web_gui/kanban_board_painmanager/code.html` | 卡片布局、列间距、颜色使用 |
| 卡片详情 | `design-reference/stitch-export/stitch_colorful_design_system_web_gui/card_details_painmanager/code.html` | 面板滑入动画、表单字段样式 |
| 中文参考 | `design-reference/stitch-export/stitch_colorful_design_system_web_gui/painmanager_cn_1~4/` | 中文 UI 文案排版参考 |

### DESIGN.md Token 映射

#### 颜色 (from DESIGN.md §colors)

| 用途 | Token | CSS Variable |
|------|-------|-------------|
| 热力图色块（有痛点） | `colors.brand-teal` | `var(--color-brand-teal)` |
| 待回顾卡片左边框 + 角标 | `colors.brand-ochre` | `var(--color-brand-ochre)` |
| 日期分组背景 | `colors.surface-soft` | `var(--color-surface-container-low)` |
| 页面底色 | `colors.canvas` | `var(--color-canvas)` |
| 标签/辅助文字 | `colors.muted` | `var(--color-on-surface-variant)` |
| 主按钮 | `colors.primary` → `colors.on-primary` | `var(--color-primary)` / `var(--color-on-primary)` |
| 今天日期高亮边框 | `colors.brand-pink` | `var(--color-primary)` |
| 错误/删除文字 | `colors.error` | `var(--color-error)` |

#### 字体 (from DESIGN.md §typography)

| 用途 | Typography Token | 预期效果 |
|------|-----------------|---------|
| 页面标题 "每日记录" | `title-lg` (24px, 600, Inter) | 页面顶部主标题 |
| 日期分组头 "今天"/"昨天" | `title-md` (18px, 600, Inter) | 分组折叠/展开标题 |
| 卡片标题/正文 | `body-md` (16px, 400, Inter) | 复用 KanbanCard 现有样式 |
| 标签文字 ("待回顾") | `caption-uppercase` (12px, 600, 1.5px ls) | 角标 + 表单标签 |
| 按钮文字 | `button` (14px, 600, Inter) | 评分对话框按钮 |

#### 间距 (from DESIGN.md §spacing)

| 用途 | Token | 值 |
|------|-------|-----|
| 卡片之间 gap | `spacing.md` | 16px |
| 日期分组内 padding | `spacing.lg` | 24px |
| 热力图单元格 padding | `spacing.xs` | 8px |
| 页面 section 间距 | `spacing.xl` | 32px |

#### 圆角 (from DESIGN.md §rounded)

| 用途 | Token | 值 |
|------|-------|-----|
| 热力图容器 | `rounded.xl` | 24px |
| 日期分组卡片 | `rounded.lg` | 16px |
| 按钮/输入框 | `rounded.md` | 12px |
| 角标 | `rounded.pill` | 9999px |

#### 使用的 shadcn/ui 组件

| 组件 | 来源 | 用途 |
|------|------|------|
| `Dialog` | shadcn/ui (已在项目内) | 回顾打分对话框 (`ReviewRatingDialog`) |
| `Select` | shadcn/ui (已在项目内) | 状态下拉按钮 |
| `Button` | shadcn/ui (已在项目内) | 评分确认/取消按钮 |
| `KanbanCard` | 项目现有组件 | 痛点卡片（复用，不改样式） |
| `PainDetailPanel` | 项目现有组件 | 卡片详情面板（复用） |

## Complexity Tracking

> Constitution Check 零违规，本节为空。
