# Tasks: F8 标签管理

**Input**: Design documents from `specs/008-tag-management/`

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: Not explicitly requested in spec — test tasks are included as recommended verification points per project discipline (CLAUDE.md §3.3).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/internal/`, `frontend/`
- Based on plan.md project structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize tag package structure and database migration

- [ ] T001 Create backend tag package skeleton: `backend/internal/tag/model.go` with Tag, TagTreeNode, CreateTagRequest, RenameTagRequest, MergeTagRequest types per contracts/tag-api.md §4
- [ ] T002 [P] Create frontend tag lib skeleton: `frontend/lib/tag/types.ts` (TagTreeNode, CreateTagRequest, etc.) and `frontend/lib/tag/api.ts` (fetchTags, createTag, renameTag, mergeTag, deleteTag function stubs)
- [ ] T003 Add tags table migration in `backend/internal/db/sqlite.go` — idempotent CREATE TABLE IF NOT EXISTS tags (name TEXT PK, created_at TEXT, updated_at TEXT) + ALTER TABLE pain_points ADD COLUMN tags TEXT NOT NULL DEFAULT '[]' (if not exists)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Backend tag store/service/handler foundation that ALL user stories depend on. Must be complete before any US phase.

- [ ] T004 Implement TagStore in `backend/internal/tag/store.go`: Create(name), GetByName(name), ListAll(), Delete(name), UpdateName(oldName, newName) — with SQLite queries per data-model.md §2
- [ ] T005 Implement TagService in `backend/internal/tag/service.go`: ValidateName(name string) error (regex `^#[a-zA-Z0-9一-鿿/_.\-]{1,99}$`, must start with #), CreateTag(name) (call store after validation, check duplicates), GetTagTree() (ListAll + build tree by / splitting + sort by painCount descending)
- [ ] T006 [P] Implement TagHandler in `backend/internal/tag/handler.go`: GET /api/tags → GetTagTree, POST /api/tags → CreateTag (initial two endpoints only; remaining endpoints added in later phases)
- [ ] T007 Register tag routes in `backend/cmd/server/main.go`: /api/tags (GET, POST) — before /api/tags/:name routes to avoid param capture (same pattern as 007-daily-notes lessons)
- [ ] T008 [P] Implement real fetchTags() and createTag() in `frontend/lib/tag/api.ts` — call /api/tags endpoints with session auth
- [ ] T009 [P] Create tag-management frontend component directory with empty placeholder files: `frontend/components/tag-management/tag-management-drawer.tsx`, `tag-tree.tsx`, `tag-create-dialog.tsx`, `tag-operations-menu.tsx`

**Checkpoint**: GET /api/tags returns 200 with empty tags array. POST /api/tags creates a tag and returns 201.

---

## Phase 3: User Story 1 — 浏览标签树 (Priority: P1) 🎯 MVP

**Goal**: 用户点击侧边栏"🏷 标签管理"→ 右侧滑出抽屉，显示层级标签树，每个标签旁有关联痛点计数

**Independent Test**: 点击侧边栏 → 抽屉滑出 → 标签树正常显示（AC-F8-01, AC-F8-02, AC-F8-12）

### Backend

- [ ] T010 [US1] Implement GetTagTree with pain counts in `backend/internal/tag/service.go` — LEFT JOIN pain_points ON tags LIKE pattern to compute painCount per tag, build TagTreeNode with Children recursively, sort by painCount desc per spec §FR-003/FR-004
- [ ] T011 [US1] Update GET /api/tags handler in `backend/internal/tag/handler.go` to return full TagTreeNode[] response per contracts/tag-api.md §3.1

### Frontend

- [ ] T012 [P] [US1] Implement TagTree component in `frontend/components/tag-management/tag-tree.tsx` — recursive tree rendering with indent per / depth, 📊painCount display, click to select (for US6), ⋯ button per tag row. Use DESIGN.md tokens (color-brand-teal for counts, color-ink for names, color-surface-container-low for hover)
- [ ] T013 [P] [US1] Implement TagManagementDrawer container in `frontend/components/tag-management/tag-management-drawer.tsx` — right-side slide drawer (width 320px), title "🏷 标签管理", close on × / Esc / outside click per FR-001, render TagTree inside. Reuse shadcn/ui Sheet/Drawer pattern from F5 PainDetailPanel
- [ ] T014 [US1] Integrate TagManagementDrawer into `frontend/app/page.tsx` — add tag drawer state, mutual exclusion with PainDetailPanel (FR-019: close detail panel when tag drawer opens), place at same level as PainDetailPanel
- [ ] T015 [US1] Activate sidebar entry in `frontend/components/sidebar/sidebar.tsx` — remove `disabled` from "🏷 标签管理" sidebar item, wire onClick to open TagManagementDrawer. Keep collapsed view tag button (remove opacity-50 disabled style)

**Checkpoint**: 点击侧边栏"🏷 标签管理"→ 抽屉滑出，显示空状态"暂无标签"+ "新建标签"按钮。有关联痛点时显示标签计数。

---

## Phase 4: User Story 2 — 创建标签 (Priority: P1) 🎯 MVP

**Goal**: 用户在标签抽屉中创建新的层级标签（如 `#数据/口径`），支持实时校验

**Independent Test**: 点击"新建标签"→ 输入合法/非法标签名 → 验证创建成功/拒绝（AC-F8-03, AC-F8-04, AC-F8-05）

### Backend

- [ ] T016 [US2] Implement ValidateName in `backend/internal/tag/service.go` — check: starts with #, only allowed chars (中文/字母/数字/`/`/`_`/`-`/`.`), length ≤ 100, no trailing `/`. Return specific error messages per contracts/tag-api.md §3.2 error table
- [ ] T017 [US2] Implement CreateTag endpoint logic in `backend/internal/tag/handler.go` — validate name → check duplicate → store.Create → return 201 with name + createdAt per contracts/tag-api.md §3.2

### Frontend

- [ ] T018 [P] [US2] Implement TagCreateDialog in `frontend/components/tag-management/tag-create-dialog.tsx` — popover/dialog with text input, real-time validation feedback (red border + error text when invalid), submit on Enter, cancel on Esc/button. Use DESIGN.md tokens
- [ ] T019 [US2] Wire TagCreateDialog into TagManagementDrawer — "新建标签" button in drawer header → open dialog → on success: refetch tag tree and show new tag

**Checkpoint**: 创建 `#测试/示例` → 标签树显示新标签 📊0。创建 `数据`（无#）→ 提示"标签必须以 # 开头"。

---

## Phase 5: User Story 6 — 按标签筛选痛点 (Priority: P1) 🎯 MVP

**Goal**: 点击标签 → 抽屉切换为筛选结果视图；支持多标签 AND 组合

**Independent Test**: 点击标签 → 显示关联痛点列表；再点击另一标签 → AND 缩小结果（AC-F8-06, AC-F8-07）

### Backend

- [ ] T020 [US6] Implement ListByTags in `backend/internal/pain/store.go` — SQL: SELECT * FROM pain_points WHERE tags LIKE '%"#tag1"%"' AND tags LIKE '%"#tag2"%"' (dynamic AND concatenation), parameterized queries to prevent injection. Return []PainPoint
- [ ] T021 [US6] Add ?tags= query param support in `backend/internal/pain/handler.go` — parse comma-separated tags from query string → call store.ListByTags → return filtered pains. If ?tags= absent, fall through to existing ListAll. Order by created_at DESC

### Frontend

- [ ] T022 [P] [US6] Implement TagFilteredPainList in `frontend/components/tag-management/tag-filtered-pain-list.tsx` — display filtered pains as cards (title + status badge + severity color dot + created date per FR-017). Show "← 返回" header with current tag names, pain count summary. Reuse KanbanCard component
- [ ] T023 [P] [US6] Add multi-tag AND selection state to TagTree in `frontend/components/tag-management/tag-tree.tsx` — highlight selected tags (use color-brand-ochre border-left), maintain Set<string> of selected tag names
- [ ] T024 [US6] Wire tag selection to filter view in TagManagementDrawer — clicking a tag row (not ⋯) → add to selection → switch drawer content to TagFilteredPainList. Clicking "← 返回" → clear selection → back to tree. Clicking a pain result → open PainDetailPanel + close drawer (FR-018)

**Checkpoint**: 给 2 条痛点打上同一标签 → 点击该标签 → 显示 2 条结果。多标签选择 → AND 缩小结果。

---

## Phase 6: User Story 3 — 重命名标签 (Priority: P2)

**Goal**: 内联编辑标签名，确认后自动更新所有关联痛点引用

**Independent Test**: 重命名一个有 N 条痛点的标签 → 标签名更新 + N 条痛点的 tags 字段同步（AC-F8-08）

### Backend

- [ ] T025 [US3] Implement RenameTag in `backend/internal/tag/service.go` — validate newName → check newName not already taken → transaction: update tags table name + updated_at, iterate pain_points and replace old tag name in JSON tags array, cascade rename child tags (e.g., `#数据/口径` → `#数据治理/口径`). Return oldName, newName, affectedPains count per contracts/tag-api.md §3.3
- [ ] T026 [US3] Add PUT /api/tags/:name/rename handler in `backend/internal/tag/handler.go` — parse :name from path (URL decode), parse RenameTagRequest body → call service.RenameTag → return 200 or error per contracts/tag-api.md §3.3

### Frontend

- [ ] T027 [P] [US3] Implement TagRenameInline in `frontend/components/tag-management/tag-rename-inline.tsx` — inline text input replacing tag name display when editing, pre-fill current name, Enter to save / Esc to cancel. Use DESIGN.md tokens (input border: color-outline-variant, focus: color-primary)
- [ ] T028 [US3] Implement TagOperationsMenu in `frontend/components/tag-management/tag-operations-menu.tsx` — dropdown menu (⋮ button → "✏️ 重命名" | "🔗 合并到…" | "🗑 删除"). Wire "重命名" → TagRenameInline. Add rename action to tag tree ⋯ buttons

**Checkpoint**: 重命名标签 → 标签名更新，刷新后关联痛点 tags 字段一致。

---

## Phase 7: User Story 4 — 合并标签 (Priority: P2)

**Goal**: 拖拽标签 A 到标签 B → 确认 → A 下的痛点归入 B，A 被删除

**Independent Test**: 拖拽合并 → 确认 → 源标签消失 + 目标标签计数增加（AC-F8-09）

### Backend

- [ ] T029 [US4] Implement MergeTag in `backend/internal/tag/service.go` — validate source and target exist → check target is not a child of source (cycle detection: target name is NOT prefix of source name) → transaction: update pain_points tags JSON (replace source name with target), cascade child tags (rename source prefix to target prefix in child tag names + update tags table), delete source tag. Return source, target, affectedPains per contracts/tag-api.md §3.4
- [ ] T030 [US4] Add PUT /api/tags/:name/merge handler in `backend/internal/tag/handler.go` — parse MergeTagRequest, call service.MergeTag, return 200 or error per contracts/tag-api.md §3.4

### Frontend

- [ ] T031 [P] [US4] Implement TagMergeConfirmDialog in `frontend/components/tag-management/tag-merge-confirm-dialog.tsx` — confirmation dialog showing "将 #A 合并到 #B？" + affected pain count + warning text per design doc §4.3. Confirm/Cancel buttons. Use shadcn/ui Dialog
- [ ] T032 [US4] Add drag-and-drop merge to TagTree in `frontend/components/tag-management/tag-tree.tsx` — use @dnd-kit/core useDraggable + useDroppable. Drag source tag → target tag highlights (color-brand-peach border) → on drop: open TagMergeConfirmDialog → on confirm: call merge API + refetch tree
- [ ] T033 [US4] Add "合并到…" entry in TagOperationsMenu — as alternative to drag, opens a tag selector to pick merge target, then TagMergeConfirmDialog. Use shadcn/ui Command (command palette style) for target selection

**Checkpoint**: 拖拽标签 A 到 B → 确认 → A 消失，B 计数 = A+B，关联痛点标签更新。

---

## Phase 8: User Story 5 — 删除标签 (Priority: P3)

**Goal**: 删除标签 → 从关联痛点移除引用，不删除痛点；有子标签时阻止删除

**Independent Test**: 删除标签 → 标签消失 + 痛点保留（AC-F8-10, AC-F8-11）

### Backend

- [ ] T034 [US5] Implement DeleteTag in `backend/internal/tag/service.go` — check tag exists → check no child tags (SELECT FROM tags WHERE name LIKE parentName||'/%') → if has children, return 400 error "该标签下有子标签..." per contracts/tag-api.md §3.5 → transaction: delete from tags table, remove tag name from all associated pain_points.tags JSON arrays. Return name, deleted=true, affectedPains count
- [ ] T035 [US5] Add DELETE /api/tags/:name handler in `backend/internal/tag/handler.go` — parse :name, call service.DeleteTag, return 200 or error per contracts/tag-api.md §3.5

### Frontend

- [ ] T036 [P] [US5] Implement TagDeleteConfirmDialog in `frontend/components/tag-management/tag-delete-confirm-dialog.tsx` — confirmation dialog with ⚠️ warning icon, "标签 #X 将被永久删除" + "N 条关联痛点不会被删除，仅移除该标签" text per design doc §4.4. Confirm/Cancel buttons. Use shadcn/ui Dialog
- [ ] T037 [US5] Wire "删除" in TagOperationsMenu → open TagDeleteConfirmDialog → on confirm: call delete API + refetch tree. Handle has-children error → toast error message

**Checkpoint**: 删除无子标签的标签 → 标签消失。删除有子标签的标签 → 被阻止 + 错误提示。

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Integration testing, sidebar integration, and edge case hardening

- [ ] T038 [P] Create backend integration test script `backend/tests/integration_008_tags.sh` — 33 curl assertions covering all 6 endpoints: contract fidelity (GET shape, POST validation errors, PUT rename cascade, PUT merge cycle rejection, DELETE child block) + seam gluing (auth lock check, error response format). Follow pattern from `backend/tests/integration_007_daily_notes.sh`
- [ ] T039 [P] Create frontend component tests `frontend/tests/008-tag-management.test.tsx` — L1 rendering tests: TagTree (empty state, tree with data, click handler), TagCreateDialog (validation errors, success submit), TagFilteredPainList (empty result, pain list), TagDeleteConfirmDialog (confirm/cancel). Mock API calls. Follow pattern from `frontend/tests/007-daily-notes.test.tsx`
- [ ] T040 [P] Handle edge cases across all components — loading state (TagTree skeleton while fetching), error toast on API failures (sonner toast per Constitution §II 中文), empty state refinements (no tags, no search results), accessible labels on ⋯ buttons and drag handles (aria-labels in Chinese)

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

| Phase | Parallel Group | Tasks |
|-------|---------------|-------|
| Phase 1 | Backend ∥ Frontend | T001, T002 ∥ T003 |
| Phase 2 | Backend ∥ Frontend | T004-T005-T006-T007 ∥ T008-T009 |
| Phase 3 | Frontend components | T012 ∥ T013 (different files) |
| Phase 4 | Backend ∥ Frontend | T016-T017 ∥ T018-T019 |
| Phase 5 | Backend ∥ Frontend | T020-T021 ∥ T022-T023-T024 |
| Phase 6 | Backend ∥ Frontend | T025-T026 ∥ T027-T028 |
| Phase 7 | Backend ∥ Frontend | T029-T030 ∥ T031-T032-T033 |
| Phase 8 | Backend ∥ Frontend | T034-T035 ∥ T036-T037 |
| Phase 9 | All independent | T038 ∥ T039 ∥ T040 |

### Critical Path (Minimum to MVP)

```
T001 → T004 → T005 → T006 → T007 → T010 → T011 → T012 → T013 → T014 → T015
                                                                          │
                                                    (US1 Complete = MVP Core)
```

US2 and US6 can be implemented in parallel after US1 is complete.

---

## Implementation Strategy

### MVP First (Phase 1–3: US1 only)

Deliverable: 标签管理抽屉可打开，显示标签树（含空状态），但还不能创建/筛选。
- Value: 建立标签管理入口，验证抽屉交互和树形渲染
- Tasks: T001–T015 (15 tasks)
- Estimated: 3-4 hours

### Incremental Delivery

1. **MVP + Create** (Phase 1–4): 能看标签树 + 能创建标签 → 标签体系可启动
2. **MVP + Create + Filter** (Phase 1–5): + 按标签筛选痛点 → 标签开始产生检索价值
3. **Full CRUD** (Phase 1–8): + 重命名/合并/删除 → 完整标签生命周期管理
4. **Production Ready** (Phase 1–9): + 测试 + edge case 加固

### Suggested MVP Scope

Phase 1–3 (US1: 浏览标签树) = 标签管理的**最小可验证单元**。单这个就能打开抽屉看到标签树，虽然还不能创建标签，但验证了整个前后端链路。
