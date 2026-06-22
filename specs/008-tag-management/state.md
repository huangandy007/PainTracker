# 实施进度 · F8 标签管理

## 当前任务

[>] T004 · TagStore

## 已完成

- [x] T001 · 后端 tag 包骨架 (model.go)
- [x] T002 · 前端 lib/tag 骨架 (types.ts + api.ts)
- [x] T003 · tags 表 migration (sqlite.go)

## 阻塞项

无

## 最后更新

2026-06-22 08:50 · Phase 1 完成 → Phase 2 启动

---

## Task 进度明细

| Phase | Task | Scope | 状态 | 备注 |
|-------|------|:--:|:--:|------|
| **P1 Setup** | | | | |
| | T001 | BE | [x] | 后端 tag 包骨架 |
| | T002 | FE | [x] | 前端 lib/tag 骨架 |
| | T003 | BE | [x] | tags 表 migration |
| **P2 Foundational** | | | | |
| | T004 | BE | [>] | TagStore |
| | T005 | BE | [ ] | TagService |
| | T006 | BE | [ ] | TagHandler (GET/POST) |
| | T007 | BE | [ ] | 路由注册 |
| | T008 | FE | [ ] | fetchTags/createTag |
| | T009 | FE | [ ] | 组件空壳文件 |
| **P3 US1 浏览标签树 🎯 MVP** | | | | |
| | T010 | BE | [ ] | GetTagTree + pain counts |
| | T011 | BE | [ ] | GET /api/tags 返回树 |
| | T012 | FE | [ ] | TagTree 组件 |
| | T013 | FE | [ ] | TagManagementDrawer |
| | T014 | FE | [ ] | 集成到 page.tsx |
| | T015 | FE | [ ] | 激活侧边栏入口 |
| **P4 US2 创建标签 🎯 MVP** | | | | |
| | T016 | BE | [ ] | ValidateName |
| | T017 | BE | [ ] | POST /api/tags |
| | T018 | FE | [ ] | TagCreateDialog |
| | T019 | FE | [ ] | 接入抽屉 |
| **P5 US6 按标签筛选 🎯 MVP** | | | | |
| | T020 | BE | [ ] | ListByTags |
| | T021 | BE | [ ] | ?tags= query |
| | T022 | FE | [ ] | TagFilteredPainList |
| | T023 | FE | [ ] | 多标签选中态 |
| | T024 | FE | [ ] | 筛选→详情联动 |
| **P6 US3 重命名** | | | | |
| | T025 | BE | [ ] | RenameTag |
| | T026 | BE | [ ] | PUT /api/tags/:name/rename |
| | T027 | FE | [ ] | TagRenameInline |
| | T028 | FE | [ ] | TagOperationsMenu |
| **P7 US4 合并** | | | | |
| | T029 | BE | [ ] | MergeTag |
| | T030 | BE | [ ] | PUT /api/tags/:name/merge |
| | T031 | FE | [ ] | TagMergeConfirmDialog |
| | T032 | FE | [ ] | 拖拽合并 |
| | T033 | FE | [ ] | 菜单"合并到…" |
| **P8 US5 删除** | | | | |
| | T034 | BE | [ ] | DeleteTag |
| | T035 | BE | [ ] | DELETE /api/tags/:name |
| | T036 | FE | [ ] | TagDeleteConfirmDialog |
| | T037 | FE | [ ] | 菜单"删除" |
| **P9 Polish** | | | | |
| | T038 | INT | [ ] | 后端集成测试 |
| | T039 | FE | [ ] | 前端组件测试 |
| | T040 | INT | [ ] | Edge cases 加固 |

**图例**: [ ] 待开始 · [>] 进行中 · [x] 已完成
