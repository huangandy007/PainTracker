# Data Model: 看板列内拖拽排序 + 修改密码

**Feature**: 006-kanban-reorder-password
**Date**: 2026-06-20

## Entities

### ManualSortOrder (localStorage)

每列的手动排序状态，以 JSON 格式存储在 `localStorage` key `kanban_manual_sort` 中。

```
// Schema
{
  "<columnId>": ["<cardId>", "<cardId>", ...],
  ...
}

// Example
{
  "col-recorded": ["pt-2026-0620-003", "pt-2026-0620-001", "pt-2026-0620-002"],
  "col-analyzing": ["pt-2026-0620-005", "pt-2026-0620-004"]
}
```

**Rules**:
- 仅包含处于"手动模式"的列
- 每个列 ID 对应一个有序的卡片 ID 数组
- 卡片 ID 不在数组中的卡片追加到末尾
- 删除 `localStorage` 中某列 → 该列恢复自动排序（ICE 降序）
- 存储大小估算: 6 列 × 100 卡片 × 20 字节/ID ≈ 12KB，远低于 localStorage 5MB 限制

### ColumnSortMode (in-memory state + localStorage)

每列的排序模式标记。

| Field | Type | Description |
|-------|------|-------------|
| `columnId` | string | 列 ID（如 `col-recorded`） |
| `mode` | `"auto"` \| `"manual"` | 自动 ICE 排序 / 手动拖拽排序 |
| `order` | string[] | 卡片 ID 有序列表（仅 manual 模式有效） |

**State transitions**:
```
auto ──(用户完成一次列内拖拽)──→ manual
manual ──(用户点击"恢复自动排序")──→ auto
manual ──(卡片拖走，剩余 >0 张)──→ manual (保持)    ← 2026-06-20 clarification
manual ──(最后一张卡片拖走)──→ auto (列空，清空排序)
```

### PasswordChangeRequest (API request)

| Field | Type | Validation |
|-------|------|------------|
| `currentPassword` | string | required, non-empty |
| `newPassword` | string | required, ≥4 characters |

### PasswordChangeResponse (API response)

| Field | Type |
|-------|------|
| `success` | boolean |
| `error` | string (only on failure) |

## Existing Entities (no schema changes)

- **auth** (SQLite): `key`/`value` 表存储 `password_hash` 和 `lock_attempts`。ChangePassword 更新 `password_hash` 的 value 并重置 `lock_attempts`。
- **pain_points** (SQLite): 无变更。排序信息不存入 SQLite。
