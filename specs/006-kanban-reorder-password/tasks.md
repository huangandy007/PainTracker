# Tasks: 看板列内拖拽排序 + 修改密码

**Input**: Design documents from `/specs/006-kanban-reorder-password/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Design System**: [DESIGN.md](../../specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/DESIGN.md) — all visual values must reference tokens via `var(--color-*)`, `var(--design-font-*)`, `var(--design-spacing-*)`, `var(--design-rounded-*)`. **No inline hex, font sizes, or spacing.**

**Reference Samples**:
- US1 看板: `specs/design-reference/stitch-export/kanban_board_painmanager/code.html`
- US2 密码: `specs/design-reference/stitch-export/login_painmanager/code.html`

**Tests**: Not explicitly requested in feature spec. Test tasks omitted. Validation via quickstart.md scenarios.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [Layer] [P?] [Story] Description`

- **[Layer]**: `[FE]` Frontend | `[BE]` Backend | `[INT]` Integration
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: Verify existing infrastructure and install any new dependencies needed

- [ ] T001 [FE] Verify dnd-kit sortable package is available in `frontend/node_modules/@dnd-kit/sortable`
- [ ] T002 [P] [FE] Verify existing kanban components render correctly before modification (smoke test)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared infrastructure that both user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### US2 Backend Foundation

- [ ] T003 [BE] Add `ChangePassword` method to `backend/internal/auth/service.go` — validates currentPassword via bcrypt, validates newPassword length ≥4, calls store to update hash, resets lock_attempts. Reference: contracts/change-password-api.md
- [ ] T004 [BE] Add `POST /api/auth/change-password` endpoint in `backend/internal/auth/handler.go` — parses ChangePasswordRequest, calls service, returns JSON response per contracts/change-password-api.md. Placed on protected group (RequireUnlock middleware)
- [ ] T005 [BE] Add `/api/auth/change-password` route registration in `backend/internal/auth/handler.go` RegisterRoutes on the protected group (completes T003+T004 wiring)

### US1 Frontend Foundation

- [ ] T006 [P] [FE] Create `frontend/lib/kanban/sort-store.ts` — localStorage read/write/clear helpers for manual sort order (key: `kanban_manual_sort`), with `getSortOrder(columnId)`, `setSortOrder(columnId, cardIds[])`, `clearSortOrder(columnId)`, `getAllSortOrders()` functions
- [ ] T007 [P] [FE] Create `frontend/hooks/use-manual-sort.ts` — React hook managing per-column sort mode (auto/manual), exposes `sortMode`, `sortedCards`, `moveCard(columnId, cardId, newIndex)`, `resetToAuto(columnId)`, wraps sort-store.ts

**Checkpoint**: Foundation ready — user stories can now begin

---

## Phase 3: User Story 1 - 列内拖拽排序 (Priority: P1) 🎯 MVP

**Goal**: 用户能在同一泳道内上下拖拽卡片自由排序，手动模式持久化，可恢复自动排序

**Independent Test**: 在"已记录"列拖拽第 3 张卡片到第 1、2 张之间，卡片停留新位置，列头显示手动标记，刷新后排序保持

**Reference**: `specs/design-reference/stitch-export/kanban_board_painmanager/code.html` — 看板视觉参考

### Implementation for User Story 1

- [ ] T008 [P] [FE] [US1] Add `manualSortOrder` field to `KanbanContextValue` and implement `updateManualOrder` callback in `frontend/components/kanban/kanban-provider.tsx` — integrates use-manual-sort hook, applies manual order to groupedPains when sort mode is manual. **Design**: Column bg `var(--color-surface-container-low)` (§Colors → surface-soft)
- [ ] T009 [P] [FE] [US1] Create `frontend/components/kanban/sortable-kanban-card.tsx` — wraps KanbanCard with `useSortable` from @dnd-kit/sortable, handles drag handle via existing card listeners, adds sort transform animation. **Design**: Drag overlay scale(1.02) + opacity 0.5 (§VIII 设计哲学 → 微交互); card rounded `var(--design-rounded-xl)` (=24px); card left border 4px solid per-column brand token (§Spacing/Rounded)
- [ ] T010 [FE] [US1] Update `frontend/components/kanban/kanban-column.tsx` — wrap card list in `SortableContext` with `verticalListSortingStrategy`, render SortableKanbanCard instead of KanbanCard, pass columnId for sort context, add drop indicator line style when card hovers over column. **Design**: Drop indicator using `var(--color-brand-peach)` border-bottom (§Colors → brand-peach); column gap `var(--design-spacing-sm)` (=12px) (§Spacing)
- [ ] T011 [FE] [US1] Update `frontend/components/kanban/kanban-board.tsx` — modify `DndContext.onDragEnd` to detect column-internal moves (over is a card id vs column id), call `updateManualOrder` for manual sort, keep existing cross-column logic, add `closestCenter` collision detection for sortable items. **Reference**: kanban_board_painmanager/code.html for card layout structure
- [ ] T012 [FE] [US1] Add manual mode indicator to `frontend/components/kanban/kanban-column-header.tsx` — show `GripVertical` icon (lucide-react) or "手动" text when column is in manual mode, add "恢复自动排序" button (calls `resetToAuto`). **Design**: Badge color `var(--color-primary)` (§Colors → primary); label `{typography.caption}` 13px/500 (§Typography); button `{component.button-primary}` h:44px, rounded `var(--design-rounded-md)` (=12px); icon `h-4 w-4` (§VII 组件策略)
- [ ] T013 [FE] [US1] Handle edge cases in `frontend/components/kanban/kanban-board.tsx` — drag to empty space → bounce back (FR-008); single card column → no sortable; cross-column drag into manually-sorted column → insert at specified position (FR-005); cross-column drag into auto-sorted column → re-sort by ICE descending (FR-006); card dragged away from manual column → keep manual mode with remaining order (FR-009); last card removed from manual column → reset to auto

**Checkpoint**: User Story 1 fully functional — cards can be reordered within columns, order persists on refresh

---

## Phase 4: User Story 2 - 修改登录密码 (Priority: P2)

**Goal**: 用户在侧边栏底部点击"修改密码"入口，通过对话框验证当前密码并设置新密码

**Independent Test**: 点击侧边栏"🔒 修改密码"→ 输入正确当前密码 + 新密码 → 保存 → "密码已更新" → 旧密码失效

**Reference**: `specs/design-reference/stitch-export/login_painmanager/code.html` — 登录页表单样式参考

### Implementation for User Story 2

- [ ] T014 [P] [FE] [US2] Create `frontend/components/password-change/password-change-dialog.tsx` — shadcn/ui Dialog (from `frontend/components/ui/dialog.tsx`) with three password fields (当前密码, 新密码, 确认新密码), "取消""保存"按钮, X close button, client-side validation (length ≥4, passwords match), calls `POST /api/auth/change-password`, handles errors (wrong password, locked). **Design**: Dialog bg `var(--color-surface)` (§Colors → canvas); rounded `var(--design-rounded-xl)` (=24px); input `{component.text-input}` h:44px (§Components); field labels `{typography.caption-uppercase}` 12px/600/1.5px tracking-widest; save button `{component.button-primary}` bg `var(--color-primary)` text `var(--color-on-primary)`; cancel button outline variant `{component.button-secondary}`; gap between buttons `var(--design-spacing-sm)` (=12px); error text `var(--color-error)` (§Colors → error). **Reference**: login_painmanager/code.html form styling
- [ ] T015 [P] [FE] [US2] Create password change API client in `frontend/lib/auth/api.ts` — `changePassword(currentPassword, newPassword)` function calling `POST /api/auth/change-password` with JSON body, returns success/error per contracts/change-password-api.md
- [ ] T016 [FE] [US2] Add "🔒 修改密码" entry button at bottom of `frontend/components/sidebar/sidebar.tsx` — uses `Key` icon from lucide-react, opens PasswordChangeDialog on click. **Design**: Button bg `var(--color-surface-container-low)` (§Colors → surface-soft); separated from sidebar items by divider using `var(--color-outline-variant)`; text `{typography.caption}` 13px/500 `var(--color-on-surface-variant)`; icon `h-4 w-4` (§VII 组件策略 → lucide-react)
- [ ] T017 [FE] [US2] Wire password change dialog states — success: toast.success("密码已更新") + close dialog; wrong password: inline error `var(--color-error)` below current-password field; locked: show countdown timer in dialog; validation error: inline message below offending field. **Design**: Toast via sonner; error text `{typography.caption}` at `var(--color-error)`

**Checkpoint**: User Story 2 fully functional — password can be changed and old password invalidated

---

## Phase 5: Polish & Integration

**Purpose**: Cross-cutting improvements and final validation

- [ ] T018 [INT] Run quickstart.md validation scenarios VS-1 through VS-7, and verify performance: drag frame rate smooth (≥30fps per SC-001), drop indicator appears promptly (SC-002), single reorder completes within 5s (SC-003), password change within 30s (SC-005)
- [ ] T019 [P] [FE] Verify dark mode support — manual mode indicator and password change dialog render correctly with `.dark` class using §IX dark surface tokens (`var(--color-surface-dark)`, etc.)
- [ ] T020 [P] [FE] Verify all Chinese UI text consistency — no English text in user-facing elements per Constitution §II
- [ ] T021 [FE] Code cleanup — remove unused `useDraggable` imports superseded by `useSortable`, remove any debug logs
- [ ] T022 [BE] Run full backend test suite: `cd backend && go test ./...`
- [ ] T023 [FE] Run full frontend test suite: `cd frontend && npm test`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — verify immediately
- **Foundational (Phase 2)**: Depends on Phase 1 verification — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2 (T006, T007) — no dependency on US2
- **US2 (Phase 4)**: Depends on Phase 2 (T003, T004, T005) — no dependency on US1
- **Polish (Phase 5)**: Depends on US1 + US2 complete

### Layer Summary

| Layer | Tasks | Phase |
|-------|-------|-------|
| **[BE]** Backend | T003, T004, T005, T022 | Phase 2, 5 |
| **[FE]** Frontend | T001, T002, T006, T007, T008–T017, T019, T020, T021, T023 | Phase 1–5 |
| **[INT]** Integration | T018 | Phase 5 |

### A ([BE]) ∥ B ([FE]) Parallelism

- Phase 2: T003→T004→T005 ([BE]) ∥ T006 ∥ T007 ([FE]) — backend and frontend foundation in parallel
- Phase 3 (US1): Pure [FE] — no backend dependency
- Phase 4 (US2): T003–T005 ([BE]) must complete first; then T014 ∥ T015 ([FE]) → T016, T017 ([FE])

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: T001 [FE], T002 [FE]
2. Phase 2: T006 ∥ T007 [FE] (US2 backend optional for MVP)
3. Phase 3: T008–T013 [FE] [US1]
4. **STOP**: Validate per quickstart.md VS-1 through VS-4

### Incremental Delivery

1. Setup + Foundation → Ready
2. Add US1 → 列内拖拽排序 → **MVP!** (pure FE, no backend changes)
3. Add US2 → T003–T005 [BE] + T014–T017 [FE] → 修改密码
4. Polish → T018–T023 [INT]/[FE]/[BE]
