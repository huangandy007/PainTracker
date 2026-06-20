# Research: 看板列内拖拽排序 + 修改密码

**Feature**: 006-kanban-reorder-password
**Date**: 2026-06-20

## R1: dnd-kit 列内排序方案

**Decision**: 使用 `@dnd-kit/sortable` 的 `SortableContext` + `verticalListSortingStrategy` + `useSortable` hook

**Rationale**:
- dnd-kit 已在项目中安装（@dnd-kit/core ^6.3.1），无需新增依赖
- `@dnd-kit/sortable` 提供 `SortableContext` 包裹同列卡片，`verticalListSortingStrategy` 处理垂直方向排序，`useSortable` 替代 `useDraggable` 获得排序能力
- 跨列拖拽复用现有 `DndContext.onDragEnd` 逻辑——通过 `over.id` 判断目标列和排序位置

**Alternatives considered**:
- react-beautiful-dnd: 已废弃，MIT 许可可用但社区停止维护
- 自建拖拽排序: 工作量 15-20 人日，不符合"使用成熟工具"原则
- @hello-pangea/dnd: rbd 的 fork，但项目已有 dnd-kit，引入第二套拖拽库增加包体积

## R2: 手动排序状态存储

**Decision**: localStorage 存储 `{columnId: [cardId1, cardId2, ...]}` 格式的排序映射

**Rationale**:
- 纯本地应用，localStorage 是自然选择
- 格式简单：`kanban_manual_sort: {"col-pending":["id1","id2"],"col-recorded":["id3"]}`
- 后端无需参与排序存储（已有的 iceScore 排序在服务端用于初始加载）
- 监听 `storage` 事件可做跨标签页同步（可选，MVP 不做）

**Alternatives considered**:
- 后端存储: 增加 API 调用，拖拽反馈延迟增大，与"本地优先"原则相悖
- IndexedDB: 功能过剩，localStorage 对于 ≤6 列 × <100 卡片 ID 字符串完全够用

## R3: 同列排序 + 跨列拖拽的 DndContext 共存

**Decision**: 单一 `DndContext` 内同时处理列内排序和跨列移动

**Rationale**:
- dnd-kit 支持在同一个 `DndContext` 下混合使用 `useSortable`（列内）和 `useDroppable`（列容器）
- `onDragEnd` 中通过 `event.over.id` 区分目标：若 `over` 是列容器 ID → 跨列移动（追加）；若 `over` 是卡片 ID → 列内插入（insert before/after）
- `collisionDetection` 使用 `closestCenter` 覆盖列内卡片，`rectIntersection` 覆盖列容器

**Alternatives considered**:
- 两个独立的 DndContext（列间 + 列内）: 增加复杂度，拖拽过渡不连贯
- 仅 SortableContext（放弃跨列拖拽）: 违背核心功能需求

## R4: 修改密码后端 API

**Decision**: 新增 `POST /api/auth/change-password` 端点，置于 protected 路由组下

**Rationale**:
- 需要验证当前密码（防止未授权修改）→ bcrypt 比对
- 需要应用新密码 → bcrypt 哈希 + 存储
- 置于 protected 路由组（需要已解锁会话）→ 复用 `RequireUnlock` 中间件
- 不需要重新登录（`session_active` 标记不变）

**Request body**: `{"currentPassword": "...", "newPassword": "..."}`
**Response**: `{"success": true}` or error with message

**Alternatives considered**:
- 前端直接操作 localStorage 中密码哈希: 不可行——bcrypt 哈希存储在后端 SQLite
- 复用 `/api/auth/setup`: 语义不同（setup 用于首次设置，无旧密码验证）
- 通过 `/api/auth/unlock` 间接验证: 增加不必要的网络往返

## R5: 排序模式切换 UI

**Decision**: 列头增加"手动模式"角标 + "恢复自动排序"图标按钮

**Rationale**:
- 角标使用 lucide-react `GripVertical` 图标表示可拖拽排序状态
- 点击角标/按钮 → 清除该列的 localStorage 排序 → 恢复 ICE 降序
- 视觉 token: 角标颜色使用 `var(--color-on-surface-variant)`，hover 时高亮

**Alternatives considered**:
- 右键菜单触发恢复: 发现性差，用户可能不知道存在此功能
- 双击列头恢复: 可能误触发，与拖拽卡片操作冲突
