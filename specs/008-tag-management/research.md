# F8 标签管理 · 研究决策

> **来源**: plan.md Technical Context + PRD OQ-1 + 设计文档
> **日期**: 2026-06-22

---

## Decision 1: 后端包结构 —— 独立 `tag` 包 vs 扩展 `pain` 包

**Decision**: 独立 `backend/internal/tag/` 包

**Rationale**:
- 标签和痛点是两个不同的聚合根：Tag 是命名空间实体，PainPoint 是业务实体
- 独立包有清晰的 API 边界（/api/tags vs /api/pains）
- 现有 `pain` 包已有 ~500 行，标签逻辑再加 ~300 行会让单包过大
- 标签的 store/service/handler 自成体系，不依赖 pain 包的复杂逻辑
- 唯一的交叉点是标签筛选（GET /api/pains?tags=...），这只需在 pain/store 加一个查询方法

**Alternatives considered**:
- 扩展 pain 包 — 拒绝，职责混杂，pain 包会变得臃肿
- 放在 db 包 — 拒绝，db 包应只管连接/迁移，不管业务逻辑

---

## Decision 2: 标签名允许 `.`（点号）

**Decision**: 允许 `.` 字符

**Rationale**:
- PRD OQ-1 提出 `.` 的使用场景（如 `#v1.0`、`#v2.1` 版本号式标签）
- `.` 在标签命名中是常见惯例（semver、类别编号）
- 不影响层级解析（层级仅由 `/` 分隔）
- 安全：SQLite 字段存储为纯文本，`.` 无注入风险

**Implementation**:
- FR-006 合法字符集更新为：中文、字母、数字、`/`、`_`、`-`、`.`
- 校验正则：`^#[a-zA-Z0-9一-鿿/_.\-]+$`

**Alternatives considered**:
- 禁止 `.` — 拒绝，限制了合理的命名需求
- 仅允许 `#` + 字母数字 — 拒绝，过于严格

---

## Decision 3: 标签计数策略 —— 实时 COUNT vs 缓存

**Decision**: 实时 COUNT 查询（无缓存）

**Rationale**:
- 标签总量 ≤ 200，痛点总量 ≤ 10,000
- SQLite COUNT with LIKE/JSON 查询在此量级 ≤ 10ms
- 避免缓存失效的复杂性（每次 CRUD 操作后需刷新缓存）
- 标签抽屉打开时一次性加载全部标签和计数，非高频操作

**Implementation**:
```sql
SELECT t.name, COUNT(p.id) as pain_count
FROM tags t
LEFT JOIN pain_points p ON p.tags LIKE '%"' || t.name || '"%'
GROUP BY t.name
ORDER BY pain_count DESC;
```

**Alternatives considered**:
- 内存缓存 + 事件驱动刷新 — 拒绝，过度工程化
- 在 tags 表冗余 pain_count 列 + 触发器维护 — 拒绝，SQLite 触发器增加复杂度

---

## Decision 4: 拖拽合并实现 —— dnd-kit 复用 vs 自定义

**Decision**: 复用看板已有的 dnd-kit 基础设施

**Rationale**:
- 看板已安装 `@dnd-kit/core` + `@dnd-kit/sortable`
- 标签树的拖拽合并（TreeView drag）与看板的列拖拽（Kanban drag）共享同一底层
- 标签拖拽更简单：只需 DragOverlay + 单个 DropTarget

**Implementation**:
- 使用 `useDraggable` + `useDroppable`（非 sortable，标签不支持排序）
- 标签行上包装 `DraggableTagItem`，目标标签上注册 `DroppableTagTarget`
- 拖拽过程显示 DragOverlay（半透明标签名）

**Alternatives considered**:
- 自定义 HTML5 drag API — 拒绝，增加维护负担且与 dnd-kit 不一致
- 纯按钮合并（不下拖拽）— 作为后备方案，`⋯` 菜单提供"合并到…"选项

---

## Decision 5: 标签筛选的 AND 逻辑实现

**Decision**: 后端 SQL 动态拼接（非前端过滤）

**Rationale**:
- 前端全量加载 + 本地过滤在 10,000 条痛点时内存浪费
- 后端 SQL 直接利用 SQLite JSON 函数过滤，效率更高
- 与现有 F4 全文搜索模式一致（搜索也在后端执行）

**Implementation**:
```sql
SELECT * FROM pain_points
WHERE tags LIKE '%"#数据"%"' AND tags LIKE '%"#流程"%"';
```

**Alternatives considered**:
- 前端全量加载 + filter — 拒绝，1000+ 痛点时前端内存压力大
- SQLite JSON_EACH 展开 — 可考虑但 LIKE 在此量级更简单

---

## Decision 6: 标签重命名/合并的事务性

**Decision**: 全部更新操作包裹在单个 SQLite 事务中

**Rationale**:
- 重命名/合并涉及多表多行更新（tags 表 + pain_points 表）
- 若中途失败（如磁盘满），必须全部回滚
- 单用户本地应用，无需分布式事务

**Implementation**:
```go
tx, _ := db.Begin()
// 1. UPDATE/DELETE tags
// 2. UPDATE pain_points SET tags = ...
tx.Commit()
```

---

## Decision 7: Pain 详情面板中的标签编辑

**Decision**: F8 不负责 Pain 上的标签打标/去标 UI，由 F5 卡片详情面板处理

**Rationale**:
- F8 职责是标签命名空间管理（CRUD 标签本身）
- 痛点卡片上的标签编辑属于 F5 的范围（编辑痛点全部字段）
- F8 暴露标签列表 API 供 F5 调用即可

**Implication**: F5 详情面板在实现标签字段编辑时，调用 F8 的 `GET /api/tags` 获取可选标签列表

---

## Summary: No NEEDS CLARIFICATION Remains

全部技术决策已明确，可直接进入 Phase 1 数据模型和接口契约设计。
