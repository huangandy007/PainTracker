# 会话交接 · F8 标签管理

## 上次做到哪

**全部 40 任务已完成** ✅ (2026-06-22 08:55)
- 18 BE + 20 FE + 2 INT tasks across 9 phases
- Backend: tag package (model/store/service/handler), 6 API endpoints, ListByTags filter
- Frontend: 8 components (drawer/tree/dialogs/menu/list), sidebar activation, page integration
- Tests: 33 integration assertions + 11 frontend tests all pass

## 下次会话要做的事

1. **先读宪法**：`.specify/memory/constitution.md`（10 条原则，尤其是 §I 本地优先、§II 中文优先、§IV 视觉规范）
2. **读 state.md** → 当前任务从 T001 开始
3. **从 T001 继续**，按 tasks.md 依赖图逐 phase 推进
4. **每个 task 完成后**：
   - 后端：`go test ./...` 验证
   - 前端：Vitest 验证
   - 更新 state.md checkbox → commit
5. **Phase 3 (US1) 完成** = MVP 里程碑，可停下来让用户验证

## 禁止重新规划

plan.md 已经定稿，tasks.md 已经锁定（40 tasks / 9 phases / 6 user stories）。
直接执行，不要再 re-plan。

## 关键文件索引

| 文件 | 用途 |
|------|------|
| `specs/008-tag-management/spec.md` | 功能 WHAT — 6 user stories + 20 FR + 6 SC |
| `specs/008-tag-management/prd.md` | 产品 WHAT/WHY — 9 章 PRD |
| `specs/008-tag-management/plan.md` | 技术 HOW — Technical Context + Frontend Design Alignment |
| `specs/008-tag-management/tasks.md` | 执行清单 — 40 tasks × scope × 依赖图 |
| `specs/008-tag-management/research.md` | 7 项技术决策 |
| `specs/008-tag-management/data-model.md` | tags 表 + pain_points 扩展 |
| `specs/008-tag-management/contracts/tag-api.md` | 6 个 API 端点完整契约 |
| `specs/008-tag-management/quickstart.md` | 8 个手动验证场景 S1-S8 |

## 设计参考（每个 [FE] task 前必读）

| 页面 | 路径 |
|------|------|
| 抽屉布局 | `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/card_details_painmanager/code.html` |
| 列表/筛选 | `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/search_results_painmanager/code.html` |
| 侧边导航 | `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/kanban_board_painmanager/code.html` |
| 中文 UI | `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/painmanager_cn_5/code.html` |
| DESIGN.md | `specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/clay_inspired_pain_management/DESIGN.md` |

## 已知待改进项（from speckit-analyze）

| ID | 说明 | 处理 |
|----|------|:--:|
| M1 | 性能 SC 无显式基准任务 | 手动验证即可（单用户本地应用） |
| M2 | SC-005"首次≤30s"为 UX 目标 | 手动验证 |
