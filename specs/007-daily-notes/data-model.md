# Data Model: 每日记录 (007-daily-notes)

> **Phase**: 1 · Design & Contracts | **Date**: 2026-06-21

## Entity: PainPoint (扩展)

在现有 `pain_points` 表上新增 5 个 SM-2 回顾字段。

### New Fields

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `review_interval` | INTEGER | 1 | 当前 SM-2 间隔天数 (1/3/7/14/30) |
| `review_count` | INTEGER | 0 | 已成功完成回顾次数 (max 5 = 已内化) |
| `next_review_date` | TEXT | `created_at + 1 day` | 下次回顾日期 (ISO 8601)，NULL = 未激活 |
| `last_review_date` | TEXT | NULL | 上次回顾日期 (ISO 8601) |
| `last_review_score` | INTEGER | -1 | 上次回顾评分 (0/1/2, -1 = 未评分) |

### Migration SQL

```sql
ALTER TABLE pain_points ADD COLUMN review_interval INTEGER NOT NULL DEFAULT 1;
ALTER TABLE pain_points ADD COLUMN review_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE pain_points ADD COLUMN next_review_date TEXT; -- NULL = not yet activated
ALTER TABLE pain_points ADD COLUMN last_review_date TEXT;
ALTER TABLE pain_points ADD COLUMN last_review_score INTEGER NOT NULL DEFAULT -1;

-- Backfill existing rows: set next_review_date = created_at + 1 day
UPDATE pain_points
SET next_review_date = datetime(created_at, '+1 day')
WHERE next_review_date IS NULL;
```

### Go Model Changes

```go
// PainPoint struct — add these fields:
ReviewInterval  int    `json:"reviewInterval"`
ReviewCount     int    `json:"reviewCount"`
NextReviewDate  string `json:"nextReviewDate,omitempty"`
LastReviewDate  string `json:"lastReviewDate,omitempty"`
LastReviewScore int    `json:"lastReviewScore"`

// PatchPainRequest — add these optional pointers:
ReviewInterval  *int    `json:"reviewInterval,omitempty"`
ReviewCount     *int    `json:"reviewCount,omitempty"`
NextReviewDate  *string `json:"nextReviewDate,omitempty"`
LastReviewDate  *string `json:"lastReviewDate,omitempty"`
LastReviewScore *int    `json:"lastReviewScore,omitempty"`
```

### State Transitions

```
[痛点创建]
    │
    ▼ next_review_date = created_at + 1 day
[等待回顾] ─────────────────────────────────┐
    │                                       │
    │ 用户评分 0 (记得)                       │ 用户评分 1/2
    ▼ 间隔推进                              ▼ 回退/重置
[下一间隔到期]                          [重新等待]
    │
    │ ... 重复 5 轮 ...
    ▼
[已内化] ← 不再出现在回顾列表
    │
    │ 状态从"已解决"→ 其他
    ▼
[SM-2 重置] → next_review_date = today + 1 day, review_count = 0
```

### Validation Rules

- `review_interval`: 1/3/7/14/30 之一
- `review_count`: 0-5
- `last_review_score`: -1/0/1/2
- `next_review_date`: 有效 ISO 8601 日期或 NULL
