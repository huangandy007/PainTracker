# 实施进度 · F3 六列看板 + 拖拽

## 当前任务
全部 16 个 task 代码已完成，进入 T16 验证。

## 已完成
- [x] T01 · pain Store 扩展（ListAll/GetByID/UpdateStatus）
- [x] T02 · pain Service 扩展（status 校验 + 列表/单条/更新）
- [x] T03 · pain Handler 扩展（GET /:id / GET / PATCH /:id）
- [x] T04 · main.go 路由（无变更——RegisterRoutes 自动包含新端点）
- [x] T06 · 看板常量 COLUMNS + pain API 扩展（fetchPains/updatePainStatus）
- [x] T07 · Sidebar 三件套（sidebar/nav-item/search-box）
- [x] T08 · KanbanCard（useDraggable + 全部字段渲染 + 相对时间）
- [x] T09 · ColumnHeader + EmptyState
- [x] T10 · KanbanColumn（useDroppable + 蓝色高亮 + 卡片列表）
- [x] T11 · KanbanBoard（DndContext + DragOverlay + pointerSensor 5px 防误触）
- [x] T12 · KanbanProvider（分组/ICE排序/乐观更新+回滚/30s同步/F2/F5集成）
- [x] T13 · page.tsx 整合（Sidebar+Board+QuickCapture 完整布局）
- [x] T14 · 乐观更新 + 30s 校验（已集成在 T12）
- [x] T15 · 侧边栏折叠持久化（localStorage + 展开240px↔折叠48px）

## 已验证
- [x] go build ./... ✅
- [x] go test ./... ✅ 20/20 PASS（F1:12 + F2:5 + F3:3）
- [x] npm run build ✅
- [x] tsc --noEmit ✅

## 待验证
- [ ] T05 · 后端自测（curl）
- [ ] T16 · 端到端验证（浏览器 AC-F3-01~08 + 拖拽帧率）

## 最后更新
2026-06-19 — 代码完成，构建通过，待联调
