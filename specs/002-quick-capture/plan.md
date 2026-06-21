# F2 快速捕获 · 实现计划

> **基于**：specs/002-quick-capture/spec.md v1.1-clarified
> **架构基线**：全自建 + Memos API 参考（Go 后端 + Next.js 15 + React 19 + shadcn/ui + SQLite）
> **版本**：v1.1-design-injected
> **状态**：待 tasks（已注入 DESIGN.md 前端章节）
> **作者**：huangandy
> **创建日期**：2026-06-16

---

## 1. 项目文件结构

F2 在 F1 建立的骨架基础上新增/修改以下文件。标记 `[复用]` 的是 F1 已建立、F2 直接使用的模块。

```
project-root/
├── backend/
│   ├── cmd/server/
│   │   └── main.go                   # [修改] 新增 /api/pains 路由组
│   ├── internal/
│   │   ├── auth/                     # [复用] F1 认证模块（不变）
│   │   ├── middleware/
│   │   │   └── auth.go               # [复用] F1 认证中间件
│   │   ├── db/
│   │   │   └── sqlite.go             # [修改] 新增 pain_points 建表迁移
│   │   └── pain/                     # ★ F2 新建：痛点 CRUD 模块
│   │       ├── handler.go            #   HTTP handler：POST /api/pains, GET /api/pains/today-count
│   │       ├── service.go            #   业务逻辑：数据校验、ID 去重确认、默认值合并
│   │       ├── store.go              #   持久化：INSERT pain_points, INSERT pain_points_fts,
│   │       │                         #          写入 Markdown 文件, 查询当日最大序号
│   │       └── model.go              #   数据类型：PainPoint（全 10 字段）, CreatePainRequest, CreatePainResponse
│   └── go.mod
│
├── frontend/
│   ├── app/
│   │   └── page.tsx                  # [修改] 解锁后渲染 QuickCapture + 看板占位
│   ├── components/
│   │   ├── auth/                     # [复用] F1 全部认证组件
│   │   └── quick-capture/            # ★ F2 新建：快速捕获组件
│   │       ├── quick-capture-trigger.tsx  # 入口按钮（接受 F3 侧边栏调用或独立渲染）
│   │       ├── quick-capture-modal.tsx    # 迷你编辑器浮层（标题 + 描述 + 保存/取消）
│   │       ├── draft-recovery-dialog.tsx  # 草稿恢复模态对话框（阻断式）
│   │       └── quick-capture-provider.tsx # Context：编辑器开关状态、草稿生命周期、F1 锁定监听
│   ├── lib/
│   │   ├── auth/
│   │   │   ├── api.ts               # [复用] F1 API 客户端
│   │   │   ├── types.ts             # [复用] F1 类型
│   │   │   └── draft-store.ts       # [复用] F1 草稿存储
│   │   └── pain/
│   │       ├── api.ts               # ★ 新建：createPain(), getTodayPainCount()
│   │       ├── types.ts             # ★ 新建：PainPoint, CreatePainRequest 前端类型
│   │       └── id-generator.ts      # ★ 新建：当日序号生成器（内存计数器 + 后端回退）
│   └── package.json
│
└── data/
    └── pains/                        # ★ 新建：Markdown 痛点文件目录
        └── pt-2026-MMDD-NNN.md      # 由后端创建
```

### 文件职责明细

| 文件 | 单一职责 | 新建/复用 |
|------|---------|:--:|
| `backend/internal/pain/model.go` | 定义 PainPoint 结构体（全 10 字段）+ API 请求/响应类型 | 新建 |
| `backend/internal/pain/store.go` | SQLite INSERT + Markdown 文件写入 + 当日最大序号查询 | 新建 |
| `backend/internal/pain/service.go` | 校验标题非空/长度，合并默认值，调用 store 持久化 | 新建 |
| `backend/internal/pain/handler.go` | `POST /api/pains` 和 `GET /api/pains/today-count` 端点 | 新建 |
| `backend/internal/db/sqlite.go` | [修改] 新增 pain_points 和 pain_points_fts 建表 DDL | 修改 |
| `backend/cmd/server/main.go` | [修改] 注册 `/api/pains` 路由组 + auth 中间件 | 修改 |
| `frontend/lib/pain/types.ts` | CreatePainRequest, PainPoint 前端类型（与后端对齐） | 新建 |
| `frontend/lib/pain/api.ts` | `createPain(req)` / `getTodayPainCount()` fetch 封装 | 新建 |
| `frontend/lib/pain/id-generator.ts` | 内存计数器 + `getTodayPainCount()` 初始化 | 新建 |
| `frontend/components/quick-capture/quick-capture-provider.tsx` | 编辑器开/关状态、监听 F1 lock-imminent、草稿生命周期 | 新建 |
| `frontend/components/quick-capture/quick-capture-modal.tsx` | 迷你编辑器 UI：标题输入框 + 描述 textarea + 保存/取消按钮 | 新建 |
| `frontend/components/quick-capture/draft-recovery-dialog.tsx` | 阻断式模态对话框："恢复" / "丢弃" | 新建 |
| `frontend/components/quick-capture/quick-capture-trigger.tsx` | 侧边栏"📥 快速捕获"按钮（由 F3 侧边栏渲染，或 F2 独立提供） | 新建 |

---

## 2. 数据流向

### 2.1 快速捕获完整链路

```mermaid
sequenceDiagram
    participant U as 用户
    participant Trigger as Trigger 按钮
    participant Dialog as DraftRecoveryDialog
    participant Modal as QuickCaptureModal
    participant Provider as QuickCaptureProvider
    participant Gen as id-generator.ts
    participant API as pain/api.ts
    participant BE as Go /api/pains
    participant Store as pain/store.go
    participant FS as Markdown 文件
    participant DB as SQLite

    U->>Trigger: 点击"📥 快速捕获"
    Trigger->>Provider: openEditor()
    Provider->>Provider: loadDraft("quick-capture")

    alt 草稿存在
        Provider->>Dialog: 渲染草稿恢复对话框
        U->>Dialog: 选择"恢复"或"丢弃"
        Dialog->>Provider: resolve(choice)
    end

    Provider->>Modal: 打开编辑器（可选填入草稿内容）
    Modal->>U: 标题输入框自动聚焦
    U->>Modal: 输入标题 + 描述
    U->>Modal: 回车 或 点击"保存"

    Modal->>Modal: 校验标题非空 + trim
    alt 标题为空
        Modal->>U: 红色提示"标题不能为空"
    else 标题有效
        Modal->>Gen: generateId()
        Gen->>API: getTodayPainCount()
        API->>BE: GET /api/pains/today-count
        BE->>Store: 查询当日最大序号
        Store->>DB: SELECT MAX(id) WHERE id LIKE 'pt-YYYY-MMDD-%'
        DB-->>Store: 002
        Store-->>BE: { count: 2 }
        BE-->>API: { count: 2 }
        Gen-->>Modal: "pt-2026-0616-003"

        Modal->>Provider: createPain({ id, title, description, ...defaults })
        Provider->>API: POST /api/pains { body }
        API->>BE: HTTP POST
        BE->>Store: CreatePain(pain)
        Store->>FS: 写入 pains/pt-2026-0616-003.md
        Store->>DB: INSERT INTO pain_points (...)
        Store->>DB: INSERT INTO pain_points_fts (...)
        Store-->>BE: ok
        BE-->>API: 200 { id: "pt-2026-0616-003" }
        API->>Provider: 成功
        Provider->>Provider: clearDraft("quick-capture")
        Provider->>Modal: 关闭编辑器
        Modal->>U: Toast "已记录"
        Provider-->>U: 通知 F3 看板刷新（机制见 OQ-F2-P1）
    end
```

### 2.2 草稿自动保存（F1 锁定触发）

```mermaid
sequenceDiagram
    participant F1 as F1 AuthProvider
    participant F2 as QuickCaptureProvider
    participant DS as draft-store.ts
    participant Modal as QuickCaptureModal

    Note over F1: 自动锁定计时器触发

    F1->>F2: lock-imminent 事件广播
    F2->>Modal: 读取当前 title + description
    Modal-->>F2: { title: "未完成痛点", description: "描述..." }
    F2->>DS: saveDraft("quick-capture", { title, description, savedAt })
    DS->>DS: localStorage.setItem(...)
    F2-->>F1: 草稿已保存（≤ 500ms）
    F1->>Modal: 显示锁定覆盖层

    Note over F1,Modal: --- 用户解锁后 ---

    F1->>F2: unlocked 事件广播
    F2->>DS: loadDraft("quick-capture")
    DS-->>F2: { title: "未完成痛点", ... }
    Note over F2: 草稿存在但不自动打开编辑器——等待用户主动点击入口
```

---

## 3. 依赖清单

### 3.1 已复用（F1 提供）

| 依赖 | 提供方 | 用途 |
|------|:--:|------|
| `useAuth().isUnlocked` | F1 | 控制编辑器入口可用性 |
| `useAuth().onLockImminent(cb)` | F1 | 注册草稿保存回调 |
| `useAuth().onUnlocked(cb)` | F1 | 解锁事件监听 |
| `draft-store.ts` (saveDraft/loadDraft/clearDraft) | F1 | 草稿持久化 |
| Go Echo 框架 + 路由 | F1 | 后端 HTTP 基础设施 |
| Auth 中间件 | F1 | `/api/pains` 路由保护 |
| SQLite 连接 | F1 | 数据库访问 |
| shadcn/ui (Button, Input, Card) | F1 | UI 组件库 |
| sonner (Toast) | F1 | 通知提示 |

### 3.2 F2 新增

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| `@radix-ui/react-dialog` | 最新 | 模态对话框（DraftRecoveryDialog） | MIT |
| `lucide-react` | (已安装) | Save, X, AlertTriangle 图标 | ISC |

### 3.3 后端无新增依赖

F2 使用的 Go 包在 F1 中已全部安装：`echo`, `sqlite`, `bcrypt`。Markdown 文件写入使用 Go 标准库 `os.WriteFile`。

---

## 4. 与现有系统的集成点

### 4.1 F2 建立并供 F3/F5 复用的接口

```typescript
// ── 前端：QuickCaptureProvider 导出 ──

interface QuickCaptureContext {
  openEditor: () => void;          // F3 侧边栏按钮调用
  isOpen: boolean;                 // F3 判断编辑器是否打开（避免重复渲染触发按钮？）
  lastCreatedPainId: string | null; // F3 监听此值变化 → 刷新看板对应列
}
```

```go
// ── 后端：F2 定义的 API 端点（F3/F4/F5 全部复用）──

// POST /api/pains          — 创建痛点（F2 定义，F9 完整录入也用它）
// GET  /api/pains/today-count — 当日已创建痛点数（F2 用，后续可能 F6 每日记录用）
// GET  /api/pains          — 列表查询（F3 将扩展此端点）
// GET  /api/pains/:id      — 单条查询（F5 将扩展此端点）
```

### 4.2 F2 依赖 F3 提供的能力

| 能力 | 说明 | F2 如何兼容 F3 未就绪 |
|------|------|---------------------|
| 侧边栏"📥 快速捕获"按钮 | 按钮放在 F3 侧边栏中 | F2 的 Trigger 组件可独立渲染，不依赖 F3 侧边栏 |
| 看板"📝 已记录"列 | 新卡片需显示在此列 | F2 独立验证时通过看 API 响应 + 检查文件确认创建成功 |

### 4.3 pain_points 表结构（F2 定义，后续 feature 扩展）

```sql
CREATE TABLE IF NOT EXISTS pain_points (
    id TEXT PRIMARY KEY,           -- pt-YYYY-MMDD-NNN
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'recorded',
    severity TEXT NOT NULL DEFAULT 'medium',
    urgency TEXT NOT NULL DEFAULT 'this_month',
    department TEXT NOT NULL DEFAULT '跨部门',
    impact_scope INTEGER NOT NULL DEFAULT 1,
    ice_score INTEGER NOT NULL DEFAULT 0,
    tags TEXT DEFAULT '[]',        -- JSON 数组
    linked_pains TEXT DEFAULT '[]',-- JSON 数组
    created_at TEXT NOT NULL,      -- ISO 8601
    updated_at TEXT NOT NULL       -- ISO 8601
);

CREATE VIRTUAL TABLE IF NOT EXISTS pain_points_fts USING fts5(
    title, description, tags,
    content='pain_points',
    content_rowid='rowid'
);
```

> **注意**：SQLite 表结构在此定义为 F2 存储层的输入。F3 plan 可能基于 F2 的 handler/store 扩展。如果 F3 需要修改表结构，在 F3 plan 中做增量迁移。

---

## 5. 风险点清单

| # | 风险 | 严重度 | 缓解方案 |
|---|------|:--:|------|
| R1 | **ID 序号冲突**：页面刷新后从后端查询当日最大序号，但查询和保存之间有竞态（极低概率，单用户单 Tab） | 🟢 | 后端 INSERT 时用 `INSERT OR IGNORE` + 检查 affected rows。若主键冲突 → 返回 409，前端自增计数器重试一次 |
| R2 | **Markdown 文件写入失败**：磁盘满 / 权限问题导致 `os.WriteFile` 出错，但 SQLite INSERT 已成功 → 数据不一致 | 🟡 | 先写 Markdown 文件 → 成功后再 INSERT SQLite。文件写入失败时中止整个请求，返回 507。保证"文件 + DB"要么都成功要么都失败 |
| R3 | **30 分钟草稿计时器不可靠**：浏览器 Tab 后台 `setTimeout` 节流 | 🟢 | 同 F1 的 R1——用时间戳差值检测。编辑器记录 `openedAt`，每次 focus 时检查 `now - openedAt > 30min` → 触发保存 |
| R4 | **pain_points 表结构被 F2 和 F3 都修改**：F2 定义了 CREATE TABLE，F3 做 ALTER TABLE 时可能冲突 | 🟡 | F2 用 `IF NOT EXISTS`，F3 用增量迁移（版本号 + ALTER）。plan 中约定：谁先碰到新字段需求谁加，但必须用增量 DDL |
| R5 | **默认 department="跨部门" 不准确**：用户可能大多数痛点属于特定部门，默认值反而增加修改成本 | 🟢 | MVP 接受此 trade-off——快速捕获定位是"尽可能少填"，默认值可事后改。若反馈强烈 → 改为"记住上次选择"（Should 阶段） |
| R6 | **F3 看板未就绪时 F2 无法端到端验证** | 🟢 | F2 独立验证：curl 调用 API + 检查 `pains/*.md` 文件 + `GET /api/pains` 确认数据存在 |

---

## 6. 前端设计实现（DESIGN.md 注入）

> **视觉真理来源**：`DESIGN.md`（项目根目录）
> **视觉参考样本**：`design-reference/stitch-export/stitch_colorful_design_system_web_gui/kanban_board_painmanager/code.html` 第 347-383 行（Quick Capture 浮层）

### 6.1 组件-设计系统映射

| # | 前端组件 | DESIGN.md 章节 | 使用的 token | shadcn/ui 基底 | 参考样本行号 |
|---|---------|---------------|-------------|---------------|------------|
| 1 | QuickCaptureModal（迷你编辑器浮层） | §Components → `text-input`（输入框）、§Components → `text-input` 变体（textarea）、§Components → `button-primary`（保存按钮）、§Components → `button-secondary`（取消按钮） | `colors.surface`, `colors.primary`, `colors.surface-container-low`, `colors.brand-peach`, `typography.title-lg`, `typography.caption-caps`, `typography.body-md`, `rounded.xl`, `spacing.lg` | `Input`, `Button`, `Textarea`, `Select` | 第 347-383 行：完整浮层 |
| 2 | 浮层头部（深色标题栏） | §Colors → `primary`（近黑色背景）、§Typography → `title-lg`（白色标题） | `colors.primary`, `colors.on-primary`, `typography.title-lg` | —（自定义 header bar） | 第 349-356 行：`bg-primary p-lg` 深色头栏 |
| 3 | DraftRecoveryDialog（草稿恢复对话框） | §Components → `button-primary`（"恢复"按钮）、§Components → `button-secondary`（"丢弃"按钮）、§Elevation → Level 2 Overlays | `colors.surface`, `colors.primary`, `typography.body-md`, `rounded.lg`, `spacing.md` | `Dialog`, `Button` | —（无直接参考，遵循 DESIGN.md Dialog 规范） |
| 4 | QuickCaptureTrigger（入口按钮） | §Components → `button-primary`（显著主色按钮） | `colors.primary`, `colors.on-primary`, `typography.button`, `rounded.md` | `Button` | `code.html` 第 145-148 行：`bg-primary text-on-primary rounded-xl` 按钮 |
| 5 | 表单字段标签 | §Typography → `caption-caps`（大写标签） | `typography.caption-caps`, `colors.on-surface-variant` | — | 第 360 行：`font-caption-caps text-caption-caps` |

### 6.2 设计系统覆盖详情

**浮层结构（参考 kanban_board_painmanager/code.html §Quick Capture Overlay）**：

```
┌──────────────────────────────────────┐
│  backdrop: bg-primary/20             │  ← 半透明深色遮罩（非 token，计算值）
│  ┌────────────────────────────────┐  │
│  │ header: bg-primary              │  │  ← DESIGN.md §Colors → primary
│  │ "⚡ Quick Capture"  (× close)   │  │  ← typography.title-lg, colors.on-primary
│  ├────────────────────────────────┤  │
│  │ label: "PAIN DESCRIPTION"       │  │  ← typography.caption-caps
│  │ [                    ] textarea │  │  ← text-input 变体：surface-container-low 底
│  │                                │  │
│  │ label: "IMPACT"  label: "CAT..."│  │
│  │ [  5  ▼]         [Tech Bug ▼]  │  │  ← text-input 变体
│  │                                │  │
│  │ [Cancel]    [Record Pain]      │  │  ← button-secondary ∥ button-primary(peach)
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

**颜色（DESIGN.md §Colors）**：

| 设计 token | 本 feature 用途 | 对应参考样本 |
|-----------|----------------|------------|
| `colors.surface`（暖调白底 `#fef9ef`） | 浮层卡片背景 | `code.html` 第 348 行：`bg-surface` |
| `colors.primary`（近黑色 `#0a0a0a`） | 浮层头部背景、主按钮 | 第 349 行：`bg-primary` |
| `colors.on-primary`（白色） | 头部标题、主按钮文字 | 第 352 行：`text-white` |
| `colors.surface-container-low`（浅暖色 `#f8f3e9`） | 输入框/textarea 背景 | 第 361 行：`bg-surface-container-low` |
| `colors.brand-peach`（暖桃色 `#ffb084`） | "Record Pain" CTA 按钮 | 第 380 行：`bg-brand-peach` |
| `colors.outline-variant`（边框 `#c4c7c7`） | 输入框 + 卡片边框 | 第 361 行：`border-outline-variant` |

**组件（DESIGN.md §Components）**：

| 设计组件 | 本 feature 对应 |
|---------|---------------|
| `text-input`（44px 高，canvas/surface-container-low 底，hairline 边框，rounded.md） | 标题输入框、数字输入框、下拉选择 |
| `text-input` 变体（textarea，多行） | 描述文本域（rows=4） |
| `button-primary`（primary 底，on-primary 字） | 浮层 header、"Record Pain" 按钮（使用 brand-peach 变体） |
| `button-secondary`（canvas 底，hairline 边框） | "Cancel" 取消按钮 |
| 浮层容器（自定义） | `bg-surface` + `border-outline-variant` + `rounded-2xl`（≈ `rounded.xl`） + `shadow-2xl` |

### 6.3 未改动内容

本 plan 的以下章节完全保留：§1-§5（文件结构、数据流、依赖清单、集成点、风险清单）。

---

## 7. 未决事项

| # | 事项 | 解决阶段 |
|---|------|:--:|
| OQ-F2-P1 | F2 → F3 卡片创建通知机制（事件总线 vs Context vs SWR） | F3 tasks 阶段 |
| OQ-F2-P2 | pain_points 表结构最终所有权——F2 定义初始表，F3 是否修改？ | F3 plan |
| OQ-F2-P3 | `GET /api/pains/today-count` 端点是否需要认证中间件？ | tasks（建议加，保持一致性） |
