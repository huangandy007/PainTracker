# F8 标签管理 · API 契约

> **Base URL**: `http://localhost:57080/api`
> **日期**: 2026-06-22

---

## 1. 通用约定

- 所有请求/响应 body 为 `application/json`
- 时间格式：ISO 8601 (`2026-06-22T14:30:00+08:00`)
- 错误响应格式：`{"error": "<中文错误消息>"}`
- 所有端点受密码保护（auth middleware）
- 标签名在 URL 路径中使用 `encodeURIComponent` 编码（`#` → `%23`，`/` → `%2F`）

---

## 2. 端点清单

| # | 方法 | 路径 | 说明 |
|---|------|------|------|
| 1 | GET | `/tags` | 获取全部标签（含层级 + 痛点计数） |
| 2 | POST | `/tags` | 创建新标签 |
| 3 | PUT | `/tags/:name/rename` | 重命名标签 |
| 4 | PUT | `/tags/:name/merge` | 合并标签 |
| 5 | DELETE | `/tags/:name` | 删除标签 |
| 6 | GET | `/pains?tags=t1,t2` | 按标签筛选痛点（AND） |

---

## 3. 端点详细契约

### 3.1 GET /tags — 获取标签列表

**Request**:
```
GET /api/tags
```

**Response** `200 OK`:
```json
{
  "tags": [
    {
      "name": "#数据",
      "painCount": 8,
      "children": [
        {
          "name": "#数据/口径",
          "painCount": 3,
          "children": []
        }
      ]
    },
    {
      "name": "#流程",
      "painCount": 5,
      "children": []
    },
    {
      "name": "#技术",
      "painCount": 12,
      "children": []
    }
  ]
}
```

**规则**:
- 顶层标签按 `painCount` 降序排列
- 子标签在父标签下同样按 `painCount` 降序
- 无关联痛点的标签仍返回（`painCount: 0`）
- 无标签时返回 `{"tags": []}`

**性能**: ≤ 50ms（≤200 标签 + ≤10000 痛点）

---

### 3.2 POST /tags — 创建标签

**Request**:
```json
{
  "name": "#数据/口径"
}
```

**Response** `201 Created`:
```json
{
  "name": "#数据/口径",
  "createdAt": "2026-06-22T10:30:00+08:00"
}
```

**错误**:
| 状态码 | 条件 | 消息 |
|:--:|------|------|
| 400 | 不以 `#` 开头 | "标签必须以 # 开头" |
| 400 | 包含非法字符 | "标签名只能包含中文、字母、数字、/、_、-、." |
| 400 | 超过 100 字符 | "标签名不能超过 100 个字符" |
| 409 | 重复标签名 | "标签已存在" |

---

### 3.3 PUT /tags/:name/rename — 重命名标签

**Request**:
```json
{
  "newName": "#数据治理"
}
```

**Response** `200 OK`:
```json
{
  "oldName": "#数据",
  "newName": "#数据治理",
  "affectedPains": 8
}
```

**行为**:
- 更新 `tags` 表：name = newName, updated_at = now
- 遍历 `pain_points`：`tags` JSON 数组中 `"#数据"` → `"#数据治理"`
- 若有子标签（如 `#数据/口径`）：自动更新为 `#数据治理/口径`
- 若 `newName` 等于 `oldName` → 幂等，返回 `affectedPains: 0`

**错误**:
| 状态码 | 条件 | 消息 |
|:--:|------|------|
| 404 | 源标签不存在 | "标签不存在" |
| 409 | 目标标签名已存在 | "标签已存在" |

**性能**: ≤ 2 秒（≤ 500 条关联痛点 + 子标签更新）

---

### 3.4 PUT /tags/:name/merge — 合并标签

**Request**:
```json
{
  "target": "#流程"
}
```

**Response** `200 OK`:
```json
{
  "source": "#流程/审批",
  "target": "#流程",
  "affectedPains": 2,
  "sourceDeleted": true
}
```

**行为**:
- 源标签下所有痛点：tags 中 `"#流程/审批"` → `"#流程"`
- 删除源标签
- 若源有子标签：子标签父路径改为目标（`#流程/审批/子` → `#流程/子`）
- 若目标标签不存在 → 404（合并前必须确保目标存在）

**错误**:
| 状态码 | 条件 | 消息 |
|:--:|------|------|
| 404 | 源标签或目标标签不存在 | "标签不存在" |
| 400 | 目标是源的子标签（循环依赖） | "不能合并到自己的子标签" |

---

### 3.5 DELETE /tags/:name — 删除标签

**Request**:
```
DELETE /api/tags/%23%E6%95%B0%E6%8D%AE
```

**Response** `200 OK`:
```json
{
  "name": "#数据",
  "deleted": true,
  "affectedPains": 8
}
```

**行为**:
- 从所有关联痛点的 tags 数组中移除该标签名
- 删除 tags 表中的记录
- 痛点本身不被删除

**错误**:
| 状态码 | 条件 | 消息 |
|:--:|------|------|
| 404 | 标签不存在 | "标签不存在" |
| 400 | 标签有子标签 | "该标签下有子标签，请先删除或移走子标签" |

---

### 3.6 GET /pains?tags=... — 按标签筛选痛点

**Request**:
```
GET /api/pains?tags=%23%E6%95%B0%E6%8D%AE,%23%E6%B5%81%E7%A8%8B
```

**Response** `200 OK`:
```json
{
  "pains": [
    {
      "id": "pt-20260622-001",
      "title": "数据口径不一致",
      "status": "analyzing",
      "severity": "high",
      "department": "财务部",
      "createdAt": "2026-06-22T09:00:00+08:00",
      "tags": ["#数据", "#流程"]
    }
  ]
}
```

**规则**:
- 多标签用逗号分隔
- AND 逻辑：只返回同时拥有所有指定标签的痛点
- 无标签参数时 = 等同于现有 GET /api/pains（不分标签）
- 不存在的标签名不报错，返回空列表（无痛点同时拥有不存在的标签）

**性能**: ≤ 500ms（≤ 1000 条痛点总量 + ≤ 5 个筛选标签）

---

## 4. 类型定义（前后端共享）

### Go (backend)

```go
type Tag struct {
    Name      string `json:"name"`
    CreatedAt string `json:"createdAt"`
    UpdatedAt string `json:"updatedAt"`
}

type TagTreeNode struct {
    Name      string         `json:"name"`
    PainCount int            `json:"painCount"`
    Children  []*TagTreeNode `json:"children"`
}

type CreateTagRequest struct {
    Name string `json:"name"`
}

type RenameTagRequest struct {
    NewName string `json:"newName"`
}

type MergeTagRequest struct {
    Target string `json:"target"`
}
```

### TypeScript (frontend)

```typescript
interface TagTreeNode {
  name: string;
  painCount: number;
  children: TagTreeNode[];
}

interface CreateTagRequest {
  name: string;
}

interface RenameTagRequest {
  newName: string;
}

interface MergeTagRequest {
  target: string;
}
```
