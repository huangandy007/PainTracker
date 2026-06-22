# F8 标签管理 · 数据模型

> **来源**: spec.md §4 Key Entities + research.md + 设计文档 §6
> **日期**: 2026-06-22

---

## 1. 实体关系

```
┌──────────────┐       多对多        ┌──────────────────┐
│     Tag      │◄──────────────────►│    PainPoint      │
│              │                    │                   │
│ name (PK)    │                    │ tags (JSON ARRAY) │
│ created_at   │                    │ ... (10 fields)   │
│ updated_at   │                    └──────────────────┘
└──────────────┘
```

- Tag ↔ PainPoint 通过 `pain_points.tags` JSON 数组建立多对多关系
- 不使用关联表（简化查询，200 标签 × 10000 痛点场景下 JSON LIKE 查询足够）
- 标签重命名/合并/删除时，应用层遍历更新 `pain_points.tags`

---

## 2. Tag 实体

### 2.1 表结构

```sql
CREATE TABLE IF NOT EXISTS tags (
    name        TEXT NOT NULL PRIMARY KEY,   -- e.g. "#数据/口径"
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 2.2 字段说明

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `name` | TEXT | PK, NOT NULL | 标签全名，`#` 开头，`/` 分隔层级，最长 100 字符 |
| `created_at` | TEXT | NOT NULL, ISO 8601 | 创建时间 |
| `updated_at` | TEXT | NOT NULL, ISO 8601 | 最后更新时间（重命名时更新） |

### 2.3 命名规则（应用层校验）

- 正则：`^#[a-zA-Z0-9一-鿿/_.\-]{0,99}$`
- 必须以 `#` 开头
- 层级由 `/` 分隔（如 `#数据/口径`）
- 允许字符：中文、字母、数字、`/`、`_`、`-`、`.`
- 不允许：空格、特殊符号、空名
- 不存储结尾 `/`（`#数据/` → 拒绝，必须 `#数据/sub` 或 `#数据`）

### 2.4 层级关系（虚拟，无自引用 FK）

```
#数据          ← 一级标签
#数据/口径     ← 二级标签（父: #数据）
#数据/口径/财务 ← 三级标签（父: #数据/口径）
```

父标签通过前缀匹配推断：`#A/B` 的父标签 = `#A`（若存在）。

---

## 3. PainPoint 标签字段（扩展现有实体）

### 3.1 字段

```sql
-- pain_points 表已有 tags 列（JSON 数组文本）
-- 迁移时确认是否存在，若不存在则添加：
ALTER TABLE pain_points ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
```

### 3.2 存储格式

```json
["#数据/口径", "#流程"]
```

- JSON 字符串数组
- 空标签列表 = `[]`
- 保持插入顺序（非排序）

### 3.3 查询模式

```sql
-- 按标签筛选（AND 逻辑）
SELECT * FROM pain_points
WHERE tags LIKE '%"#数据"%' AND tags LIKE '%"#流程"%';

-- 标签关联计数
SELECT COUNT(*) FROM pain_points WHERE tags LIKE '%"#数据"%';

-- 多标签 OR 逻辑（暂不使用，留作扩展）
SELECT * FROM pain_points
WHERE tags LIKE '%"#数据"%' OR tags LIKE '%"#流程"%';
```

---

## 4. 状态转换（无）

Tag 实体无状态机——始终处于 "active" 状态。删除即为物理删除（非软删除）。

---

## 5. 迁移策略

### 5.1 新增迁移

```sql
-- Migration 004_tags.sql
CREATE TABLE IF NOT EXISTS tags (
    name        TEXT NOT NULL PRIMARY KEY,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 确保 pain_points 有 tags 列（idempotent）
-- 通过 Go 代码检测列是否存在，不存在则 ADD COLUMN
```

### 5.2 向后兼容

- 现有痛点 `tags` 默认为 `[]`（空数组）
- 标签功能上线前无任何标签数据，无需数据回填
- 若 pain_points 表尚无 tags 列：`ALTER TABLE ADD COLUMN` 后所有现有行自动填充 `'[]'`

### 5.3 回滚

```sql
DROP TABLE IF EXISTS tags;
-- pain_points.tags 列保留（不影响现有功能，仅多一个空 JSON 列）
```

---

## 6. 数据量估算

| 实体 | MVP 预期 | 上限 |
|------|:------:|:--:|
| Tag | 20-50 | 200 |
| PainPoint | 100-500 | 10,000 |
| 每 Pain 标签数 | 1-3 | 10 |
| tags 表大小 | < 10 KB | < 50 KB |
| pain_points.tags 总大小 | < 50 KB | < 500 KB |
