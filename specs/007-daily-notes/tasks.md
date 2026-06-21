# Tasks: 每日记录

**Input**: Design documents from `/specs/007-daily-notes/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), data-model.md, contracts/daily-notes-api.md

**Tests**: 本 feature 包含测试任务——项目 CLAUDE.md §3.3 要求后端 `go test ./...` 和前端 Vitest 覆盖。

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Scope] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Scope]**: `[FE]` frontend / `[BE]` backend / `[INT]` integration
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

**[FE] tasks MUST cite** (per Constitution §IV, §VII):
- ✅ DESIGN.md section being implemented (e.g., `§colors`, `§typography`)
- ✅ Reference HTML/sample path (e.g., `ref: kanban_board_painmanager/code.html`)
- ✅ shadcn/ui component used (e.g., `shadcn: Dialog, Button`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 确保依赖就绪，创建组件目录

- [x] T001 [INT] Verify `@dnd-kit/sortable` installed in `frontend/package.json` — run `npm install` if missing
- [x] T002 [INT] Create directory structure: `frontend/app/daily-notes/` and `frontend/components/daily-notes/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: DB migration + 侧边栏路由 + 页面骨架 — 所有 User Story 的前置依赖

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [BE] Add SM-2 columns migration to `backend/internal/db/sqlite.go` — 5 new columns: review_interval, review_count, next_review_date, last_review_date, last_review_score per data-model.md
- [x] T004 [P] [BE] Add SM-2 fields to `PainPoint` struct + `PatchPainRequest` in `backend/internal/pain/model.go` per `specs/007-daily-notes/data-model.md`
- [x] T005 [P] [FE] Enable "📅 每日记录" button in `frontend/components/sidebar/sidebar.tsx` — change `disabled` to link to `/daily-notes` route
  - **DESIGN.md**: `§colors` (on-surface-variant), `§typography` (nav-link)
- [x] T006 [FE] Create page skeleton `frontend/app/daily-notes/page.tsx` with `DailyNotesProvider` wrapper, verify route accessible at `/daily-notes`
  - **DESIGN.md**: `§colors` (canvas 底色), `§typography` (title-lg 页面标题), `§spacing` (xl section 间距)
  - **ref**: `kanban_board_painmanager/code.html` (整体页面布局节奏)

**Checkpoint**: DB migrated, sidebar navigates to blank daily-notes page — user story implementation can begin

---

## Phase 3: User Story 1 - 按日期浏览痛点时间线 (Priority: P1) 🎯 MVP

**Goal**: 用户打开每日记录页面，看到月度热力图 + 按日期分组的时间线 + 看板卡片列表

**Independent Test**: 创建 3 条不同日期的痛点 → 打开 `/daily-notes` → 月历显示色块 → 日期分组展开显示卡片 → 点击卡片打开详情面板

### Implementation for User Story 1

- [x] T007 [BE] [US1] Add `GET /api/pains/dates` handler in `backend/internal/pain/handler.go` — query distinct creation dates with counts per `contracts/daily-notes-api.md` §1
- [x] T008 [BE] [US1] Add `ListByDateRange` method in `backend/internal/pain/store.go` — filter by `before`/`after` query params
- [x] T009 [BE] [US1] Add `before`/`after` query params support to existing `GET /api/pains` handler in `backend/internal/pain/handler.go`
- [x] T010 [P] [FE] [US1] Build `MonthHeatmap` component in `frontend/components/daily-notes/month-heatmap.tsx`
  - CSS Grid 7-column layout, teal color blocks per `research.md` R2, fetch `GET /api/pains/dates`
  - **DESIGN.md**: `§colors` (brand-teal 色块渐变, primary 今天边框, surface-soft 空白格), `§rounded` (xl 容器, sm 单元格), `§spacing` (xs 内 padding)
  - **ref**: GitHub 贡献热力图模式 + `kanban_board_painmanager/code.html` (颜色饱和度对比)
  - **shadcn**: 无（纯 CSS Grid + Tailwind）
- [x] T011 [P] [FE] [US1] Build `DailyDateGroup` component in `frontend/components/daily-notes/daily-date-group.tsx`
  - Collapsible date group header ("今天"/"昨天"/"上周"/"更早") with expand/collapse toggle
  - **DESIGN.md**: `§colors` (surface-soft 分组背景, on-surface-variant 标题色), `§typography` (title-md 日期标题), `§spacing` (lg 内 padding), `§rounded` (lg 卡片圆角)
  - **ref**: `kanban_board_painmanager/code.html` (列头分组样式参考)
  - **shadcn**: 无（Collapsible 用 Tailwind `hidden`/`block` 切换）
- [x] T012 [FE] [US1] Build `DailyPainCardList` component in `frontend/components/daily-notes/daily-pain-card-list.tsx`
  - Fetches pains by date, renders via KanbanCard (reuse existing), handles empty date ("这天没有记录")
  - **DESIGN.md**: 复用 KanbanCard 现有 token（不额外定义）
  - **ref**: `kanban_board_painmanager/code.html` (卡片间距与列布局)
  - **shadcn**: KanbanCard（项目已有组件，复用不改样式）
- [x] T013 [FE] [US1] Implement `DailyNotesProvider` in `frontend/components/daily-notes/daily-notes-provider.tsx` — state for selected month, expanded groups, selected date, fetches dates + pains
  - **DESIGN.md**: 不直接引用 token（纯逻辑层），通过子组件间接消费 token
- [x] T014 [FE] [US1] Wire up `DailyNotesProvider` + `MonthHeatmap` + `DailyDateGroup` + `DailyPainCardList` in `frontend/app/daily-notes/page.tsx` — full page layout per design doc §2
  - **DESIGN.md**: `§spacing` (section: 96px 大区之间, xl: 32px 组件之间), `§colors` (canvas 底色)
  - **ref**: `painmanager_cn_1/code.html` (中文页面排版节奏)
- [x] T015 [FE] [US1] Add empty-state guidance in `frontend/components/daily-notes/daily-notes-provider.tsx` — "还没有记录的痛点，去快速捕获一条吧" with click-to-capture link (SC-006)
  - **DESIGN.md**: `§colors` (muted 引导文字), `§typography` (body-md 正文)
  - **shadcn**: Button (text-link 样式，触发快速捕获)
- [x] T016 [FE] [US1] Add API function `fetchDates()` + `fetchPainsByDateRange()` in `frontend/lib/pain/api.ts`

**Checkpoint**: US1 fully functional — heatmap renders, date groups expand/collapse, cards display, click opens detail panel

---

## Phase 4: User Story 2 - SM-2 间隔回顾 (Priority: P2)

**Goal**: 打开每日记录时自动标记 SM-2 到期卡片（橙色高亮），点击弹出评分对话框，评分后更新间隔

**Independent Test**: 设置某痛点 next_review_date=今天 → 打开页面 → 橙色高亮 + 角标 → 点击评分 → 间隔更新

### Implementation for User Story 2

- [x] T017 [BE] [US2] Add SM-2 scoring logic in `backend/internal/pain/service.go` — function `CalculateNextReview(currentInterval int, currentCount int, score int) (nextInterval int, nextCount int)` per spec FR-008/FR-009/FR-010
- [x] T018 [BE] [US2] Add `POST /api/pains/:id/review` handler in `backend/internal/pain/handler.go` — parse score 0/1/2, call SM-2 service, update DB per `contracts/daily-notes-api.md` §4
- [x] T019 [BE] [US2] Add `GET /api/pains/review-due` handler in `backend/internal/pain/handler.go` — query `WHERE next_review_date <= date('now') AND review_count < 5` per `contracts/daily-notes-api.md` §3
- [x] T020 [BE] [US2] Auto-initialize SM-2 fields on pain create in `backend/internal/pain/service.go` — set next_review_date = created_at + 1 day, reviewInterval = 1 per spec FR-009
- [x] T021 [P] [BE] [US2] Write unit tests for SM-2 scoring in `backend/internal/pain/sm2_service_test.go` — cover: score 0 advance, score 1 regress, score 2 reset, interval boundaries, 5-completion done
- [x] T022 [P] [FE] [US2] Build `ReviewRatingDialog` component in `frontend/components/daily-notes/review-rating-dialog.tsx`
  - Three-option dialog (完全记得/有些模糊/完全忘了), single-select + confirm button per spec FR-007
  - **DESIGN.md**: `§colors` (primary 确认按钮, on-primary 按钮文字, error 删除强调, surface 对话框背景, brand-ochre 回顾主题色), `§typography` (body-md 选项文字, button 按钮), `§rounded` (xl 对话框, md 按钮), `§spacing` (md 选项间 gap, lg 对话框内 padding)
  - **ref**: `card_details_painmanager/code.html` (对话框/面板模式)
  - **shadcn**: `Dialog`（对话框容器）, `Button`（确认/取消）
- [ ] T023 [FE] [US2] Wire review-due query into `DailyNotesProvider` — fetch `GET /api/pains/review-due` on page load, mark overdue cards
- [ ] T024 [FE] [US2] Apply orange highlight to due cards in `DailyPainCardList`
  - Left border `var(--color-brand-ochre)`, orange "回顾" badge per spec FR-005
  - **DESIGN.md**: `§colors` (brand-ochre 左边框 + 角标底色, on-dark 角标文字), `§rounded` (pill 角标), `§typography` (caption-uppercase 角标文字)
- [ ] T025 [FE] [US2] Add "待回顾 N" badge to date group header in `DailyDateGroup`
  - **DESIGN.md**: `§colors` (brand-ochre 底色, on-dark 文字), `§rounded` (pill), `§typography` (caption-uppercase), `§spacing` (xxs 内 padding)
- [ ] T026 [FE] [US2] Wire review flow: click due card → `ReviewRatingDialog` → submit score → POST review → close dialog → open `PainDetailPanel` per spec FR-007
  - **ref**: `card_details_painmanager/code.html` (详情面板滑入)
- [ ] T027 [FE] [US2] Add API function `fetchReviewDue()` + `submitReview()` in `frontend/lib/pain/api.ts`

**Checkpoint**: US2 fully functional — SM-2 cards auto-highlight, rating dialog works, intervals advance/regress/reset correctly

---

## Phase 5: User Story 3 - 从每日记录切换痛点状态 (Priority: P3)

**Goal**: 卡片上有状态下拉按钮，可直接修改状态；从"已解决"改为其他状态时自动重置 SM-2

**Independent Test**: 在每日记录中切换卡片状态 → 状态更新 → 看板同步 → SM-2 重置规则生效

### Implementation for User Story 3

- [x] T028 [BE] [US3] Add SM-2 reset on status change in `backend/internal/pain/service.go` — when status changes from "resolved" to any other, reset reviewInterval=1, reviewCount=0, nextReviewDate=today+1 per spec FR-011
- [ ] T029 [FE] [US3] Add status dropdown to daily-note cards in `frontend/components/daily-notes/daily-pain-card-list.tsx`
  - Reuse existing `Select` component for status options per spec FR-012
  - **DESIGN.md**: `§colors` (surface-container-low 下拉底色, outline-variant 边框), `§rounded` (md 下拉框)
  - **ref**: `card_details_painmanager/code.html` (表单下拉样式)
  - **shadcn**: `Select`（项目已有组件，复用不改样式）
- [ ] T030 [FE] [US3] Wire status change handler in `DailyNotesProvider` — call existing `PATCH /api/pains/:id` with new status, update local state immediately per US3 Acceptance Scenarios

**Checkpoint**: US3 fully functional — status switching works, SM-2 resets on "已解决→其他"

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Tests, validation, final quality

- [ ] T031 [P] [FE] Write frontend component test for `ReviewRatingDialog` in `frontend/tests/007-daily-notes.test.tsx` — test: renders 3 options, submit triggers callback with correct score
- [ ] T032 [P] [FE] Write frontend component test for `MonthHeatmap` in `frontend/tests/007-daily-notes.test.tsx` — test: renders correct grid cells, highlights today
- [ ] T033 [BE] Run backend tests `cd backend && go test ./...` — all existing + new SM-2 tests must pass
- [ ] T034 [INT] Run frontend tests `cd frontend && npx vitest run` — all existing + new daily-notes tests must pass
- [ ] T035 [INT] Run quickstart.md validation scenarios — manual verification per `specs/007-daily-notes/quickstart.md` scenarios S1-S8

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion → **BLOCKS all user stories**
- **US1 (Phase 3)**: Depends on Foundational → can start immediately after
- **US2 (Phase 4)**: Depends on Foundational → can run IN PARALLEL with US1 (different files)
- **US3 (Phase 5)**: Depends on Foundational → can run IN PARALLEL with US1/US2
- **Polish (Phase 6)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: No dependencies on other stories — independently testable when Foundational done
- **US2 (P2)**: Depends on US1's `DailyPainCardList` rendering cards, but can be developed in parallel using mock data → recommended: start after US1's T012 complete
- **US3 (P3)**: Can start immediately after Foundational — status dropdown is standalone UI + existing PATCH API

### Within Each User Story

- Backend API endpoints before frontend integration (for US1/US2)
- Store methods before service methods
- Service methods before handlers
- Frontend components can start in parallel with backend if using mock data
- SM-2 scoring logic (T017) before review API (T018)

### Parallel Opportunities

```bash
# Phase 2 - Foundational (all [P]):
T003 [BE] ∥ T004 [BE] ∥ T005 [FE]
# BE + FE independent → full parallel

# Phase 3 - US1:
T007 [BE] → enables real data for T010 [FE]
T008 [BE] + T009 [BE] → enables real data for T012 [FE]
T010 [FE] ∥ T011 [FE] ∥ T016 [FE] (all different files)
# BE tasks (T007-T009) can run in parallel with FE tasks (T010-T016) if FE uses mock data initially

# Phase 4 - US2:
T017 [BE] → T021 [BE]
T022 [FE] ∥ T027 [FE] (different files)
# BE (T017-T021) ∥ FE (T022-T027) if FE uses mock data

# Phase 6 - Polish:
T031 [FE] ∥ T032 [FE] ∥ T033 [BE] ∥ T034 [INT] (all independent)
```

### Scope Summary

| Scope | Tasks | Count |
|-------|-------|-------|
| [BE] | T003, T004, T007-T009, T017-T021, T028, T033 | 13 |
| [FE] | T005, T006, T010-T016, T022-T027, T029-T032 | 18 |
| [INT] | T001, T002, T034, T035 | 4 |

**FE ∥ BE parallelism**: US1+US2 的后端 API 可与前端组件并行开发（前端先用 mock 数据），接口就绪后切换为真实调用。Phase 2 中 T003-T004 [BE] 和 T005 [FE] 完全独立，可同时开工。

---

## Implementation Strategy

### MVP First (US1 Only)

1. Phase 1: Setup (T001-T002) — 5 min
2. Phase 2: Foundational (T003-T006) — DB migration + sidebar + skeleton page
3. Phase 3: US1 (T007-T016) — heatmap + date groups + cards
4. **STOP and VALIDATE**: Open `/daily-notes`, verify heatmap renders, cards display
5. Demo ready: 痛点时间线浏览 ✅

### Incremental Delivery

1. Setup + Foundational → 基础就绪
2. US1 → 时间线浏览 ✅ (MVP!)
3. US2 → SM-2 回顾 ✅ (核心差异化价值)
4. US3 → 状态切换 ✅ (自包含性提升)
5. Polish → go test + vitest + quickstart 全绿

### Parallel Strategy

US2 和 US3 可以与 US1 并行开发（不同文件，无代码冲突）：
- US1 负责页面框架 + 热力图 + 卡片列表
- US2 负责 SM-2 后端逻辑 + 回顾对话框
- US3 负责状态下拉 + SM-2 重置

建议顺序：US1 先做完 T012 (DailyPainCardList) → US2 在前端集成时可直接使用渲染好的卡片。

---

## Notes

- [P] tasks = different files, no dependencies
- [Scope] label: [FE] / [BE] / [INT]
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **ALL [FE] tasks MUST reference DESIGN.md token, no inline hex/size/space**
- Visual reference pages: `design-reference/stitch-export/stitch_colorful_design_system_web_gui/kanban_board_painmanager/code.html` + `card_details_painmanager/code.html` + `painmanager_cn_1~4/`
