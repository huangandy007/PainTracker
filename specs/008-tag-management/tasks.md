# Tasks: F8 标签管理

**Input**: Design documents from `specs/008-tag-management/`

**Design System**: `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/clay_inspired_pain_management/DESIGN.md`

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: Not explicitly requested in spec — test tasks are included as recommended verification points per project discipline (CLAUDE.md §3.3).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Scope] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Scope]**: `[FE]` frontend / `[BE]` backend / `[INT]` integration — determines task discipline
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- **[FE] tasks MUST cite**: DESIGN.md §Section + reference page path (per Constitution §IV)
- Include exact file paths in descriptions

## Design Reference Pages

| 界面 | 参考页面 | 复用模式 |
|------|---------|---------|
| 抽屉布局 | `card_details_painmanager/code.html` | Sheet 滑出、header、关闭交互 |
| 列表/筛选 | `search_results_painmanager/code.html` | 搜索结果卡片、空状态 |
| 侧边导航 | `kanban_board_painmanager/code.html` | 导航激活态、图标 |
| 中文 UI | `painmanager_cn_5/code.html`, `painmanager_cn_6/code.html` | 中文表单密度 |

## Path Conventions

- **Web app**: `backend/internal/`, `frontend/`
- Based on plan.md project structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize tag package structure and database migration

- [ ] T001 [BE] Create backend tag package skeleton: `backend/internal/tag/model.go` with Tag, TagTreeNode, CreateTagRequest, RenameTagRequest, MergeTagRequest types per contracts/tag-api.md §4
- [ ] T002 [P] [FE] Create frontend tag lib skeleton: `frontend/lib/tag/types.ts` (TagTreeNode, CreateTagRequest, etc.) and `frontend/lib/tag/api.ts` (fetchTags, createTag, renameTag, mergeTag, deleteTag function stubs) — **DESIGN.md**: §Typography (Inter font for UI), **Ref**: `card_details_painmanager/code.html` (了解抽屉数据模型)
- [ ] T003 [BE] Add tags table migration in `backend/internal/db/sqlite.go` — idempotent CREATE TABLE IF NOT EXISTS tags (name TEXT PK, created_at TEXT, updated_at TEXT) + ALTER TABLE pain_points ADD COLUMN tags TEXT NOT NULL DEFAULT '[]' (if not exists)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [ ] T004 [BE] Implement TagStore in `backend/internal/tag/store.go`: Create(name), GetByName(name), ListAll(), Delete(name), UpdateName(oldName, newName) — with SQLite queries per data-model.md §2
- [ ] T005 [BE] Implement TagService in `backend/internal/tag/service.go`: ValidateName(name string) error (regex `^#[a-zA-Z0-9一-鿿/_.\-]{1,99}$`, must start with #), CreateTag(name) (call store after validation, check duplicates), GetTagTree() (ListAll + build tree by / splitting + sort by painCount descending)
- [ ] T006 [P] [BE] Implement TagHandler in `backend/internal/tag/handler.go`: GET /api/tags → GetTagTree, POST /api/tags → CreateTag (initial two endpoints only; remaining endpoints added in later phases)
- [ ] T007 [BE] Register tag routes in `backend/cmd/server/main.go`: /api/tags (GET, POST) — before /api/tags/:name routes to avoid param capture (same pattern as 007-daily-notes lessons)
- [ ] T008 [P] [FE] Implement real fetchTags() and createTag() in `frontend/lib/tag/api.ts` — call /api/tags endpoints with session auth — **DESIGN.md**: N/A (pure logic), **Ref**: N/A
- [ ] T009 [P] [FE] Create tag-management frontend component directory with empty placeholder files: `frontend/components/tag-management/tag-management-drawer.tsx`, `tag-tree.tsx`, `tag-create-dialog.tsx`, `tag-operations-menu.tsx` — **DESIGN.md**: §Layout & Spacing (base unit 4px, 24px gutters), **Ref**: `card_details_painmanager/code.html` (抽屉结构)

**Checkpoint**: GET /api/tags returns 200 with empty tags array. POST /api/tags creates a tag and returns 201.

---

## Phase 3: User Story 1 — 浏览标签树 (Priority: P1) 🎯 MVP

**Goal**: 用户点击侧边栏"🏷 标签管理"→ 右侧滑出抽屉，显示层级标签树，每个标签旁有关联痛点计数

**Independent Test**: 点击侧边栏 → 抽屉滑出 → 标签树正常显示（AC-F8-01, AC-F8-02, AC-F8-12）

### Backend

- [ ] T010 [BE] [US1] Implement GetTagTree with pain counts in `backend/internal/tag/service.go` — LEFT JOIN pain_points ON tags LIKE pattern to compute painCount per tag, build TagTreeNode with Children recursively, sort by painCount desc per spec §FR-003/FR-004
- [ ] T011 [BE] [US1] Update GET /api/tags handler in `backend/internal/tag/handler.go` to return full TagTreeNode[] response per contracts/tag-api.md §3.1

### Frontend

- [ ] T012 [P] [FE] [US1] Implement TagTree component in `frontend/components/tag-management/tag-tree.tsx` — recursive tree rendering with indent (16px per / depth), 📊painCount display, click to select (for US6), ⋯ button per tag row. **DESIGN.md**: §Colors: Saturated Palette (`--color-brand-teal` for counts, `--color-brand-ochre` for selected border-left), §Typography: Body & UI Logic (600 weight labels, 1.55 line-height), §Shapes: Badges & Pills (rounded-full for count badge). **Ref**: `search_results_painmanager/code.html` (列表项 hover/选中态)
- [ ] T013 [P] [FE] [US1] Implement TagManagementDrawer container in `frontend/components/tag-management/tag-management-drawer.tsx` — right-side Sheet (width 320px, matching F5), title "🏷 标签管理", close on × / Esc / outside click per FR-001, render TagTree + "新建标签" button. **DESIGN.md**: §Components: Cards (24px rounded-xl drawer), §Elevation: Hairline Borders (1px `--color-outline-variant` left border), §Colors: surface-container-low bg. **Ref**: `card_details_painmanager/code.html` (Sheet layout + header + close button)
- [ ] T014 [FE] [US1] Integrate TagManagementDrawer into `frontend/app/page.tsx` — add tag drawer state, mutual exclusion with PainDetailPanel (FR-019: close detail panel when tag drawer opens), place at same level as PainDetailPanel. **DESIGN.md**: §Layout & Spacing (maintain 24px gutter between sidebar and content). **Ref**: `kanban_board_painmanager/code.html` (整体布局结构)
- [ ] T015 [FE] [US1] Activate sidebar entry in `frontend/components/sidebar/sidebar.tsx` — remove `disabled` from "🏷 标签管理" sidebar item, wire onClick to open TagManagementDrawer. Keep collapsed view tag button (remove opacity-50 disabled style). **DESIGN.md**: §Colors: `--color-brand-peach` for active nav bg (与看板/每日记录一致). **Ref**: `kanban_board_painmanager/code.html` (侧边栏导航激活态)

**Checkpoint**: 点击侧边栏"🏷 标签管理"→ 抽屉滑出，显示空状态"暂无标签"+ "新建标签"按钮。有关联痛点时显示标签计数。

---

## Phase 4: User Story 2 — 创建标签 (Priority: P1) 🎯 MVP

**Goal**: 用户在标签抽屉中创建新的层级标签（如 `#数据/口径`），支持实时校验

**Independent Test**: 点击"新建标签"→ 输入合法/非法标签名 → 验证创建成功/拒绝（AC-F8-03, AC-F8-04, AC-F8-05）

### Backend

- [ ] T016 [BE] [US2] Implement ValidateName in `backend/internal/tag/service.go` — check: starts with #, only allowed chars (中文/字母/数字/`/`/`_`/`-`/`.`), length ≤ 100, no trailing `/`. Return specific error messages per contracts/tag-api.md §3.2 error table
- [ ] T017 [BE] [US2] Implement CreateTag endpoint logic in `backend/internal/tag/handler.go` — validate name → check duplicate → store.Create → return 201 with name + createdAt per contracts/tag-api.md §3.2

### Frontend

- [ ] T018 [P] [FE] [US2] Implement TagCreateDialog in `frontend/components/tag-management/tag-create-dialog.tsx` — Dialog with text Input, real-time validation feedback (red `--color-error` border + error text when invalid), submit on Enter, cancel on Esc/button. **DESIGN.md**: §Components: Input Fields (`--color-surface-container-low` bg, `--color-outline-variant` hairline border), §Components: Buttons (Primary: `--color-primary` bg + `--color-on-primary` text, 12px rounded-xl), §Shapes: Cards (16-24px for dialog body). **Ref**: `painmanager_cn_5/code.html` (中文表单布局). **A11y**: dialog label "新建标签", input aria-describedby for error messages
- [ ] T019 [FE] [US2] Wire TagCreateDialog into TagManagementDrawer — "新建标签" button in drawer header → open dialog → on success: refetch tag tree and show new tag. **DESIGN.md**: §Typography: 600 weight for button label. **Ref**: `card_details_painmanager/code.html` (header 按钮位置)

**Checkpoint**: 创建 `#测试/示例` → 标签树显示新标签 📊0。创建 `数据`（无#）→ 提示"标签必须以 # 开头"。

---

## Phase 5: User Story 6 — 按标签筛选痛点 (Priority: P1) 🎯 MVP

**Goal**: 点击标签 → 抽屉切换为筛选结果视图；支持多标签 AND 组合

**Independent Test**: 点击标签 → 显示关联痛点列表；再点击另一标签 → AND 缩小结果（AC-F8-06, AC-F8-07）

### Backend

- [ ] T020 [BE] [US6] Implement ListByTags in `backend/internal/pain/store.go` — SQL: SELECT * FROM pain_points WHERE tags LIKE '%"#tag1"%"' AND tags LIKE '%"#tag2"%"' (dynamic AND concatenation), parameterized queries to prevent injection. Return []PainPoint
- [ ] T021 [BE] [US6] Add ?tags= query param support in `backend/internal/pain/handler.go` — parse comma-separated tags from query string → call store.ListByTags → return filtered pains. If ?tags= absent, fall through to existing ListAll. Order by created_at DESC

### Frontend

- [ ] T022 [P] [FE] [US6] Implement TagFilteredPainList in `frontend/components/tag-management/tag-filtered-pain-list.tsx` — display filtered pains as cards (title + status badge + severity color dot + created date per FR-017). "← 返回" header with current tag names + pain count. Reuse existing `KanbanCard` component. **DESIGN.md**: §Components: Cards (full-bleed saturated bg for feature cards, use `--color-surface-container-low` for list items), §Typography: font-semibold for title, text-xs for meta. **Ref**: `search_results_painmanager/code.html` (搜索结果列表 + 高亮匹配)
- [ ] T023 [P] [FE] [US6] Add multi-tag AND selection state to TagTree in `frontend/components/tag-management/tag-tree.tsx` — highlight selected tags (`--color-brand-ochre` 2px border-left per DESIGN.md §Colors: Saturated Palette), maintain Set<string> of selected tag names. **DESIGN.md**: §Elevation: no shadow, use color layering for depth. **Ref**: `search_results_painmanager/code.html` (选中态)
- [ ] T024 [FE] [US6] Wire tag selection to filter view in TagManagementDrawer — clicking a tag row (not ⋯) → add to selection → switch drawer content to TagFilteredPainList. Clicking "← 返回" → clear selection → back to tree. Clicking a pain result → open PainDetailPanel + close drawer (FR-018). **DESIGN.md**: §Animation: 仅微交互（内容切换使用 opacity+fade，不用 heavy transition）. **Ref**: `card_details_painmanager/code.html` (panel 切换交互)

**Checkpoint**: 给 2 条痛点打上同一标签 → 点击该标签 → 显示 2 条结果。多标签选择 → AND 缩小结果。

---

## Phase 6: User Story 3 — 重命名标签 (Priority: P2)

**Goal**: 内联编辑标签名，确认后自动更新所有关联痛点引用

**Independent Test**: 重命名一个有 N 条痛点的标签 → 标签名更新 + N 条痛点的 tags 字段同步（AC-F8-08）

### Backend

- [ ] T025 [BE] [US3] Implement RenameTag in `backend/internal/tag/service.go` — validate newName → check newName not already taken → transaction: update tags table name + updated_at, iterate pain_points and replace old tag name in JSON tags array, cascade rename child tags (e.g., `#数据/口径` → `#数据治理/口径`). Return oldName, newName, affectedPains count per contracts/tag-api.md §3.3
- [ ] T026 [BE] [US3] Add PUT /api/tags/:name/rename handler in `backend/internal/tag/handler.go` — parse :name from path (URL decode), parse RenameTagRequest body → call service.RenameTag → return 200 or error per contracts/tag-api.md §3.3

### Frontend

- [ ] T027 [P] [FE] [US3] Implement TagRenameInline in `frontend/components/tag-management/tag-rename-inline.tsx` — inline Input replacing tag name display when editing, pre-fill current name, Enter to save / Esc to cancel. **DESIGN.md**: §Components: Input Fields (`--color-surface-container-low` bg, `--color-outline-variant` border default, `--color-primary` focus ring), §Typography: font-medium for tag name. **Ref**: `painmanager_cn_5/code.html` (内联编辑模式)
- [ ] T028 [FE] [US3] Implement TagOperationsMenu in `frontend/components/tag-management/tag-operations-menu.tsx` — DropdownMenu (⋮ → "✏️ 重命名" | "🔗 合并到…" | "🗑 删除"). Wire "重命名" → TagRenameInline. **DESIGN.md**: §Colors: `--color-surface-container-high` for hover bg, `--color-on-surface-variant` for text. **Ref**: `card_details_painmanager/code.html` (⋯ 菜单交互)

**Checkpoint**: 重命名标签 → 标签名更新，刷新后关联痛点 tags 字段一致。

---

## Phase 7: User Story 4 — 合并标签 (Priority: P2)

**Goal**: 拖拽标签 A 到标签 B → 确认 → A 下的痛点归入 B，A 被删除

**Independent Test**: 拖拽合并 → 确认 → 源标签消失 + 目标标签计数增加（AC-F8-09）

### Backend

- [ ] T029 [BE] [US4] Implement MergeTag in `backend/internal/tag/service.go` — validate source and target exist → check target is not a child of source (cycle detection: target name is NOT prefix of source name) → transaction: update pain_points tags JSON (replace source name with target), cascade child tags (rename source prefix to target prefix in child tag names + update tags table), delete source tag. Return source, target, affectedPains per contracts/tag-api.md §3.4
- [ ] T030 [BE] [US4] Add PUT /api/tags/:name/merge handler in `backend/internal/tag/handler.go` — parse MergeTagRequest, call service.MergeTag, return 200 or error per contracts/tag-api.md §3.4

### Frontend

- [ ] T031 [P] [FE] [US4] Implement TagMergeConfirmDialog in `frontend/components/tag-management/tag-merge-confirm-dialog.tsx` — Dialog showing "将 #A 合并到 #B？" + affected pain count + warning. Confirm (Primary Button) / Cancel (Secondary Button). **DESIGN.md**: §Components: Buttons (Primary: `--color-primary` bg, Secondary: `--color-surface-container-low` bg + 1px `--color-outline-variant` border, both 12px rounded-xl), §Colors: `--color-error` for ⚠️ icon. **Ref**: `painmanager_cn_5/code.html` (中文确认对话框)
- [ ] T032 [FE] [US4] Add drag-and-drop merge to TagTree in `frontend/components/tag-management/tag-tree.tsx` — use @dnd-kit/core `useDraggable` + `useDroppable`. Drag source → target highlights (`--color-brand-peach` 2px border per DESIGN.md §Colors: Saturated Palette) → on drop: open TagMergeConfirmDialog. **DESIGN.md**: §Elevation: 仅 active interactive states 用 soft large-radius low-opacity shadow. **Ref**: `kanban_board_painmanager/code.html` (拖拽交互模式)
- [ ] T033 [FE] [US4] Add "合并到…" entry in TagOperationsMenu — as alternative to drag, opens a tag selector to pick merge target, then TagMergeConfirmDialog. Use shadcn/ui Command for target selection. **DESIGN.md**: §Colors: `--color-surface-container-highest` for Command list hover. **Ref**: `search_results_painmanager/code.html` (搜索/选择模式)

**Checkpoint**: 拖拽标签 A 到 B → 确认 → A 消失，B 计数 = A+B，关联痛点标签更新。

---

## Phase 8: User Story 5 — 删除标签 (Priority: P3)

**Goal**: 删除标签 → 从关联痛点移除引用，不删除痛点；有子标签时阻止删除

**Independent Test**: 删除标签 → 标签消失 + 痛点保留（AC-F8-10, AC-F8-11）

### Backend

- [ ] T034 [BE] [US5] Implement DeleteTag in `backend/internal/tag/service.go` — check tag exists → check no child tags (SELECT FROM tags WHERE name LIKE parentName||'/%') → if has children, return 400 error "该标签下有子标签..." per contracts/tag-api.md §3.5 → transaction: delete from tags table, remove tag name from all associated pain_points.tags JSON arrays. Return name, deleted=true, affectedPains count
- [ ] T035 [BE] [US5] Add DELETE /api/tags/:name handler in `backend/internal/tag/handler.go` — parse :name, call service.DeleteTag, return 200 or error per contracts/tag-api.md §3.5

### Frontend

- [ ] T036 [P] [FE] [US5] Implement TagDeleteConfirmDialog in `frontend/components/tag-management/tag-delete-confirm-dialog.tsx` — Dialog with ⚠️ `--color-error` icon, "标签 #X 将被永久删除" + "N 条关联痛点不会被删除，仅移除该标签". Primary destructive button + Cancel. **DESIGN.md**: §Components: Buttons (destructive variant: `--color-error` bg + `--color-on-error` text), §Colors: error-container for warning bg tint. **Ref**: `painmanager_cn_5/code.html` (中文二次确认)
- [ ] T037 [FE] [US5] Wire "删除" in TagOperationsMenu → open TagDeleteConfirmDialog → on confirm: call delete API + refetch tree. Handle has-children error → toast (sonner) with Chinese error message per Constitution §II. **DESIGN.md**: N/A. **Ref**: N/A

**Checkpoint**: 删除无子标签的标签 → 标签消失。删除有子标签的标签 → 被阻止 + 错误提示。

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Integration testing, sidebar integration, and edge case hardening

- [ ] T038 [P] [INT] Create backend integration test script `backend/tests/integration_008_tags.sh` — 33 curl assertions covering all 6 endpoints: contract fidelity (GET shape, POST validation errors, PUT rename cascade, PUT merge cycle rejection, DELETE child block) + seam gluing (auth lock check, error response format). Follow pattern from `backend/tests/integration_007_daily_notes.sh`
- [ ] T039 [P] [FE] Create frontend component tests `frontend/tests/008-tag-management.test.tsx` — L1 rendering tests: TagTree (empty state, tree with data, click handler), TagCreateDialog (validation errors, success submit), TagFilteredPainList (empty result, pain list), TagDeleteConfirmDialog (confirm/cancel). Mock API calls with vi.fn(). **DESIGN.md**: §Colors (verify token references in getComputedStyle assertions — no inline hex per Constitution §IV). Follow pattern from `frontend/tests/007-daily-notes.test.tsx`
- [ ] T040 [P] [INT] Handle edge cases across all components — loading state (TagTree skeleton while fetching per DESIGN.md §Elevation: use color layering not shadow), error toast on API failures (sonner toast per Constitution §II 中文), empty state refinements ("暂无标签" illustration area, "没有同时包含这些标签的痛点"), accessible labels on ⋯ buttons and drag handles (aria-labels in Chinese per Constitution §II). **Design ref for empty states**: `search_results_painmanager/code.html` (空结果)

**Checkpoint**: `go test ./...` all pass. Frontend tests all pass. Manual quickstart S1–S8 verified.

---

## Dependencies & Execution Order

### User Story Completion Order

```
Phase 1 (Setup: T001-T003)
    │
    ▼
Phase 2 (Foundational: T004-T009)
    │
    ├──────────────────────────────────────┐
    ▼                                      ▼
Phase 3 (US1: T010-T015)            Phase 5 (US6: T020-T024)
  浏览标签树                           按标签筛选
    │                                      │
    ├──────────┬──────────┐                 │
    ▼          ▼          ▼                 │
Phase 4    Phase 6    Phase 7               │
(US2)      (US3)      (US4)                │
 创建      重命名      合并                  │
    │          │          │                  │
    └──────────┴──────────┴─────────────────┘
                       │
                       ▼
                Phase 8 (US5: T034-T037)
                  删除标签
                       │
                       ▼
                Phase 9 (Polish: T038-T040)
```

### Parallel Opportunities

| Phase | Scope | Parallel Group |
|-------|-------|---------------|
| Phase 1 | [BE] ∥ [FE] | T001, T002 ∥ T003 |
| Phase 2 | [BE] ∥ [FE] | T004-T005-T006-T007 (BE sequential) ∥ T008-T009 (FE independent) |
| Phase 3 | [FE] components | T012 ∥ T013 (different files, no dependency) |
| Phase 4 | [BE] ∥ [FE] | T016-T017 (BE) ∥ T018-T019 (FE) |
| Phase 5 | [BE] ∥ [FE] | T020-T021 (BE) ∥ T022-T023-T024 (FE) |
| Phase 6 | [BE] ∥ [FE] | T025-T026 (BE) ∥ T027-T028 (FE) |
| Phase 7 | [BE] ∥ [FE] | T029-T030 (BE) ∥ T031-T032-T033 (FE) |
| Phase 8 | [BE] ∥ [FE] | T034-T035 (BE) ∥ T036-T037 (FE) |
| Phase 9 | All independent | T038 (BE test) ∥ T039 (FE test) ∥ T040 (edge cases) |

### Scope Distribution

| Scope | Count | Tasks |
|-------|:--:|------|
| [BE] | 18 | T001, T003-T007, T010-T011, T016-T017, T020-T021, T025-T026, T029-T030, T034-T035 |
| [FE] | 20 | T002, T008-T009, T012-T015, T018-T019, T022-T024, T027-T028, T031-T033, T036-T037, T039 |
| [INT] | 2 | T038, T040 |
| **Total** | **40** | |

### Critical Path (Minimum to MVP)

```
T001 [BE] → T004 [BE] → T005 [BE] → T006 [BE] → T007 [BE] → T010 [BE] → T011 [BE]
                                                                             │
                              ┌──────────────────────────────────────────────┘
                              ▼
T002 [FE] → T008 [FE] → T009 [FE] → T012 [FE] ∥ T013 [FE] → T014 [FE] → T015 [FE]
                                                                              │
                                                       (US1 Complete = MVP Core)
```

US2 and US6 can be implemented in parallel after US1 is complete. [BE] and [FE] of the same phase can run in parallel.

---

## Implementation Strategy

### MVP First (Phase 1–3: US1 only)

Deliverable: 标签管理抽屉可打开，显示标签树（含空状态），但还不能创建/筛选。
- Value: 建立标签管理入口，验证抽屉交互和树形渲染
- Tasks: T001–T015 (15 tasks: 8 BE + 7 FE)
- Estimated: 3-4 hours
- **Design checkpoint**: 抽屉动画、圆角 (24px rounded-xl)、hairline 边框、暖色背景 — 全部走 token

### Incremental Delivery

1. **MVP + Create** (Phase 1–4): 能看标签树 + 能创建标签 → 标签体系可启动
2. **MVP + Create + Filter** (Phase 1–5): + 按标签筛选痛点 → 标签开始产生检索价值
3. **Full CRUD** (Phase 1–8): + 重命名/合并/删除 → 完整标签生命周期管理
4. **Production Ready** (Phase 1–9): + 测试 + a11y + edge case 加固

### Suggested MVP Scope

Phase 1–3 (US1: 浏览标签树) = 标签管理的**最小可验证单元**。单这个就能打开抽屉看到标签树，虽然还不能创建标签，但验证了整个前后端链路 + 视觉合规。
