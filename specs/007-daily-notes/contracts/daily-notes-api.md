# API Contracts: 每日记录

> **Feature**: 007-daily-notes | **Base**: `/api`

## 1. GET /api/pains/dates

返回有痛点创建的日期列表，用于渲染月度热力图。

**Query Parameters**: 无（返回全部有痛点的日期）

**Response** `200 OK`:
```json
{
  "dates": [
    {
      "date": "2026-06-21",
      "painCount": 2,
      "reviewDueCount": 1
    },
    {
      "date": "2026-06-20",
      "painCount": 1,
      "reviewDueCount": 0
    }
  ]
}
```

**Error Cases**: `500` if DB query fails.

---

## 2. GET /api/pains?before=&after=

按日期范围查询痛点列表。在现有 `GET /api/pains` 基础上新增 `before` 和 `after` query 参数。

**Query Parameters**:

| Param | Type | Example | Description |
|-------|------|---------|-------------|
| `before` | ISO 8601 date | `2026-06-22` | 创建日期早于此日期（不含） |
| `after` | ISO 8601 date | `2026-06-19` | 创建日期晚于此日期（含） |

**Response** `200 OK`: 标准 PainPoint JSON 数组（含 SM-2 字段）。

**Error Cases**: `400` if date format invalid, `500` if DB query fails.

---

## 3. GET /api/pains/review-due

返回今天到期的待回顾卡片列表。

**Query Parameters**: 无

**Response** `200 OK`:
```json
{
  "pains": [
    {
      "id": "pt-2026-0618-001",
      "title": "数据口径不一致",
      "status": "analyzing",
      "reviewInterval": 1,
      "reviewCount": 0,
      "nextReviewDate": "2026-06-21",
      "...": "all other PainPoint fields"
    }
  ]
}
```

**Logic**: `WHERE next_review_date <= date('now') AND review_count < 5 AND status != 'deleted'`

**Error Cases**: `500` if DB query fails.

---

## 4. POST /api/pains/:id/review

记录一次回顾评分，服务端计算下一回顾日期。

**Request Body**:
```json
{
  "score": 0
}
```

| Field | Type | Values | Description |
|-------|------|--------|-------------|
| `score` | int | 0/1/2 | 0=完全记得, 1=有些模糊, 2=完全忘了 |

**Response** `200 OK`:
```json
{
  "id": "pt-2026-0618-001",
  "reviewInterval": 3,
  "reviewCount": 1,
  "nextReviewDate": "2026-06-24",
  "lastReviewDate": "2026-06-21",
  "lastReviewScore": 0
}
```

**SM-2 Scoring Logic (server-side)**:
```
if score == 0:
    advance to next interval: 1→3→7→14→30→done
    review_count += 1
elif score == 1:
    regress one step (min 1 day)
    review_count unchanged
elif score == 2:
    reset to interval=1, review_count=0

next_review_date = today + interval days
```

**Error Cases**:
- `400` if score not 0/1/2
- `404` if pain ID not found
- `500` if DB update fails
