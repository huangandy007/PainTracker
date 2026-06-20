# Implementation Plan: 看板列内拖拽排序 + 修改密码

**Branch**: `006-kanban-reorder-password` | **Date**: 2026-06-20 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-kanban-reorder-password/spec.md`

## Summary

实现两项用户能力：(1) 看板泳道内卡片自由上下拖拽排序——同一列内卡片支持通过 dnd-kit `SortableContext` 实现垂直重排，手动排序状态持久化到 localStorage；(2) 侧边栏底部新增修改密码入口——弹出模态对话框，验证当前密码后通过新 API 端点更新 bcrypt 哈希。

## Technical Context

**Language/Version**: Go 1.x (backend), TypeScript 5 + React 19 (frontend)

**Primary Dependencies**: Echo v4 (backend), Next.js 16 (frontend), dnd-kit (@dnd-kit/core + @dnd-kit/sortable), shadcn/ui, lucide-react, sonner (toast)

**Storage**: SQLite (auth/pain_points), localStorage (manual sort order per column)

**Testing**: go test (backend), vitest + @testing-library/react (frontend)

**Target Platform**: Web browser (localhost), Windows desktop

**Project Type**: Web application (Go backend + Next.js frontend)

**Performance Goals**: Drag 30fps, sort persistence <100ms write, dialog open <200ms

**Constraints**: Pure local, no cloud sync, offline-capable, Chinese-only UI

**Scale/Scope**: Single user, ≤10,000 cards across 6 columns

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|:------:|-------|
| I. 本地优先 | ✅ | 排序数据存 localStorage；密码修改纯本地 bcrypt 操作 |
| II. 中文优先 | ✅ | 全部文案中文："恢复自动排序""修改密码""当前密码错误"等 |
| III. 无协作/云端 | ✅ | 无协作/同步/OAuth 引入 |
| IV. 视觉规范 | ✅ | 使用 DESIGN.md token，引用 var(--color-*)；无内联 hex |
| V. 视觉参考 | ✅ | 修改密码对话框参考 login_painmanager 参考页风格 |
| VII. 组件策略 | ✅ | 对话框使用 shadcn/ui Dialog；图标使用 lucide-react (Key, Lock) |
| VIII. 设计哲学 | ✅ | 拖拽动画仅微交互（半透明+scale 1.02）；无 heavy shadow |
| IX. 暗色/亮色 | ✅ | 对话框和指示线支持双模式 |
| X. 密码安全 | ✅ | bcrypt 哈希存储，暴力锁定（5 次/1分钟），与 F1 一致 |

## Project Structure

### Documentation (this feature)

```text
specs/006-kanban-reorder-password/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── internal/
│   ├── auth/
│   │   ├── handler.go      # [MODIFY] Add POST /api/auth/change-password
│   │   ├── service.go       # [MODIFY] Add ChangePassword method
│   │   └── store.go         # [MODIFY] Add UpdatePasswordHash method
│   └── middleware/
│       └── auth.go          # [No change — reuse RequireUnlock]

frontend/
├── components/
│   ├── kanban/
│   │   ├── kanban-board.tsx      # [MODIFY] Replace DndContext → sortable columns
│   │   ├── kanban-column.tsx     # [MODIFY] Wrap cards in SortableContext
│   │   ├── kanban-card.tsx       # [MODIFY] Add useSortable hook
│   │   └── sortable-kanban-card.tsx  # [NEW] Sortable card wrapper
│   ├── sidebar/
│   │   └── sidebar.tsx           # [MODIFY] Add "修改密码" button at bottom
│   ├── password-change/
│   │   └── password-change-dialog.tsx  # [NEW] Password change modal
│   └── ui/
│       └── dialog.tsx            # [EXISTING] shadcn/ui Dialog for modal
├── lib/
│   └── kanban/
│       ├── sort-store.ts         # [NEW] localStorage sort order persistence
│       └── constants.ts          # [MODIFY] Add manual sort mode types
└── hooks/
    └── use-manual-sort.ts        # [NEW] Manual sort state hook
```

**Structure Decision**: Web application structure (Option 2). Frontend changes dominate (dnd-kit sortable integration, new dialog). Backend change is minimal (one new endpoint for password change). No new database tables needed.

## Frontend Design

> Source of truth: [DESIGN.md](../../specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/DESIGN.md) — all tokens must be referenced via `var(--color-*)`, `var(--design-font-*)`, `var(--design-spacing-*)`, etc. **Never inline hex, font size, or spacing values.**

### Design Tokens Used

| Design Element | DESIGN.md Token | CSS Variable |
|---------------|----------------|-------------|
| Column manual mode badge | `{colors.primary}` | `var(--color-primary)` |
| Drop indicator line | `{colors.brand-peach}` | `var(--color-brand-peach)` |
| Column background | `{colors.surface-soft}` | `var(--color-surface-container-low)` |
| Card background | `{colors.surface-card}` | `var(--color-surface-container-low)` |
| Card left border (accent) | per-column brand colors | `var(--color-brand-*)` |
| Dialog background | `{colors.canvas}` | `var(--color-surface)` |
| Dialog border | `{colors.hairline}` | `var(--color-outline-variant)` |
| "恢复自动排序" button | `{colors.primary}` | `var(--color-primary)` |
| "保存" / "取消" buttons | `{component.button-primary}`, outline variant | shadcn/ui Button |
| Password fields | `{component.text-input}` (h:44px) | shadcn/ui Input |
| Error text | `{colors.error}` | `var(--color-error)` |
| Sidebar "修改密码" entry | `{colors.surface-soft}` bg | `var(--color-surface-container-low)` |

### Typography

| Element | DESIGN.md Token | Notes |
|---------|---------------|-------|
| Dialog title | `{typography.title-sm}` (16px/600) | shadcn DialogTitle |
| Field labels | `{typography.caption-uppercase}` (12px/600/1.5px) | uppercase tracking-widest |
| Input text | `{typography.body-md}` (16px/400/1.55) | Inter |
| Buttons | `{typography.button}` (14px/600) | shadcn Button |

### Spacing & Rounded

| Element | DESIGN.md Token |
|---------|---------------|
| Dialog padding | `{spacing.lg}` (24px) |
| Field gap | `{spacing.md}` (16px) |
| Button gap | `{spacing.sm}` (12px) |
| Dialog rounded | `{rounded.xl}` (24px) |
| Button rounded | `{rounded.md}` (12px) |
| Input rounded | `{rounded.md}` (12px) |

### Component Mapping

| UI Element | DESIGN.md Component | Implementation |
|-----------|-------------------|---------------|
| Password change dialog | (new — follow clay dialog pattern) | `frontend/components/ui/dialog.tsx` (shadcn/ui) |
| Password input fields | `{component.text-input}` h:44px | `frontend/components/ui/input.tsx` |
| Save/Cancel buttons | `{component.button-primary}` / outline | `frontend/components/ui/button.tsx` |
| Sortable card | Existing KanbanCard + dnd-kit `useSortable` | `sortable-kanban-card.tsx` |
| Manual mode indicator | Inline badge | `kanban-column-header.tsx` |
| Drop indicator | CSS border/background | Inline in `kanban-column.tsx` |

### Visual Reference Samples

| Feature | Reference Page | Path |
|---------|---------------|------|
| US1 看板拖拽 | `kanban_board_painmanager` | `specs/design-reference/stitch-export/kanban_board_painmanager/code.html` |
| US2 密码修改 | `login_painmanager` (form pattern) | `specs/design-reference/stitch-export/login_painmanager/code.html` |

### Design Philosophy Compliance

- **Warm surface**: Column bg uses `var(--color-surface-container-low)` (cream tint), not cool gray (§Do: "Anchor every page on the cream canvas")
- **Depth from saturation**: Manual mode indicator uses saturated brand color; drop indicator uses `brand-peach` — no heavy shadows (§Don't: "Don't use heavy shadows")
- **No hover overload**: Drag hover feedback limited to scale(1.02) + opacity change (§Don't: "Don't add hover state styling beyond what the system already encodes")
- **Rounded hierarchy**: Cards `rounded-xl` (24px), buttons/inputs `rounded-md` (12px) (§Rounded token scale)
- **Vertical rhythm**: Section gaps use `var(--design-spacing-md)` (16px) and `var(--design-spacing-lg)` (24px) consistently

## Complexity Tracking

> No constitutional violations. All design is within existing patterns.
