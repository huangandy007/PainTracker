# F2 快速捕获 · 任务拆分

> **基于**：specs/002-quick-capture/spec.md v1.1 + plan.md v1.0
> **版本**：v1.1-design-injected
> **状态**：待实现（DESIGN.md 已注入）
> **总任务数**：14
> **标签**：[FE]=7, [BE]=6, [INT]=1
> **并行组**：A（后端 [BE] 6 条）∥ B（前端 [FE] 7 条）+ [INT] 1 条

---

## 任务总览

```
A组（后端 Go）                    B组（前端 Next.js）
─────────────────                 ─────────────────────
T01 pain 模型+表迁移              T07 前端类型+API+ID生成器
  ├─ T02 Store 层                 T08 DraftRecoveryDialog
  ├─ T03 Service 层                 ├─ T09 QuickCaptureModal
  └─ T04 Handler 层                  ├─ T10 QuickCaptureProvider
       └─ T05 main.go 路由           │    └─ T11 F1 锁定集成
                                     └─ T12 QuickCaptureTrigger
                                          └─ T13 page.tsx 整合
                                               └─ T14 端到端验证
```

---

## A组：后端（Go）

### [BE] T01 · pain 数据模型 + pain_points 表迁移

| 项 | 内容 |
|---|------|
| **输入** | F1 已有的 `db/sqlite.go` SQLite 连接 |
| **职责** | 定义 PainPoint 结构体 + API 类型；在 `db/sqlite.go` 中新增建表 DDL |
| **产出** | `backend/internal/pain/model.go`，更新 `backend/internal/db/sqlite.go` |
| **验证** | 重启后端 → `paintracker.db` 中 pain_points 和 pain_points_fts 表存在 |
| **来源** | [FR-F2 §5.4, plan §4.3] |
| **依赖** | F1 T01（SQLite 连接已建立） |
| **并行** | 可与 T07 同时执行 |

**具体步骤**：
1. `model.go`：定义 `PainPoint` struct（10 字段 + updated_at）；`CreatePainRequest`（含 id）；`CreatePainResponse`（id）；`TodayCountResponse`（count）
2. `db/sqlite.go` `Migrate()` 函数追加建表 SQL（`CREATE TABLE IF NOT EXISTS pain_points ...` + `CREATE VIRTUAL TABLE IF NOT EXISTS pain_points_fts ...`）
3. 验证：`go run ./cmd/server/` → 检查 SQLite 表

---

### [BE] T02 · pain Store 层

| 项 | 内容 |
|---|------|
| **输入** | T01 模型 + 表结构 |
| **职责** | INSERT 痛点 + 写入 Markdown 文件 + 查询当日最大序号 |
| **产出** | `backend/internal/pain/store.go` |
| **验证** | 调用 Store.Create() → SQLite 中有行 + `data/pains/` 下有 `.md` 文件；调用 TodayMaxSeq() → 返回正确序号 |
| **来源** | [FR-F2 §5.4 卡片创建, §7 ID 冲突处理] |
| **依赖** | T01 |
| **并行** | — |

**要点**：
1. `Create(pain)`: 先写 `data/pains/{id}.md` → 成功后再 `INSERT INTO pain_points` + `INSERT INTO pain_points_fts`，任一步失败返回 error
2. `TodayMaxSeq(date string)`: `SELECT MAX(CAST(SUBSTR(id, -3) AS INTEGER)) FROM pain_points WHERE id LIKE 'pt-YYYYMMDD-%'`
3. `.md` 文件格式：YAML frontmatter（全 10 字段）+ `---` + description

---

### [BE] T03 · pain Service 层

| 项 | 内容 |
|---|------|
| **输入** | T02 Store |
| **职责** | 标题校验（非空 + ≤ 200 + trim）、默认值合并、调用 Store 创建 |
| **产出** | `backend/internal/pain/service.go` |
| **验证** | 标题为空 → error；标题有效 → 调用 Store.Create（可 mock Store 做单元测试） |
| **来源** | [FR-F2 §5.1 校验, §5.2 默认值, AC-F2-02,08] |
| **依赖** | T02 |
| **并行** | — |

**校验规则**：
- title trim 后为空 → `ErrTitleRequired`
- title > 200 字符 → `ErrTitleTooLong`
- description > 10000 字符 → `ErrDescriptionTooLong`
- 默认值合并逻辑见 spec §5.2

---

### [BE] T04 · pain Handler 层

| 项 | 内容 |
|---|------|
| **输入** | T03 Service |
| **职责** | 2 个 HTTP 端点：`POST /api/pains`（创建）+ `GET /api/pains/today-count`（当日序号） |
| **产出** | `backend/internal/pain/handler.go` |
| **验证** | curl POST 创建 → 200 + id；curl GET today-count → `{ count: N }` |
| **来源** | [FR-F2 §5.1, §5.4, AC-F2-01,03] |
| **依赖** | T03 |
| **并行** | — |

**端点**：
| 方法 | 路径 | 请求体 | 响应 |
|------|------|--------|------|
| POST | `/api/pains` | `CreatePainRequest`（含 id + 全部字段） | `200 { id }` 或 `400 { error }` |
| GET | `/api/pains/today-count` | — | `200 { count: N }` |

---

### [BE] T05 · main.go 路由注册

| 项 | 内容 |
|---|------|
| **输入** | T04 Handler + F1 认证中间件 |
| **职责** | 在 main.go 中注册 `/api/pains` 路由组，挂在 auth 中间件下 |
| **产出** | 更新 `backend/cmd/server/main.go` |
| **验证** | 未解锁时 curl → 401；已解锁时 curl → 200 |
| **来源** | [FR-F2 §3 前置条件] |
| **依赖** | T04, F1 T06（main.go 已有路由注册模式） |
| **并行** | — |

---

### [BE] T06 · 后端自测

| 项 | 内容 |
|---|------|
| **输入** | T05 运行中的服务 |
| **职责** | curl 覆盖创建/序号查询/异常场景 |
| **产出** | 测试通过清单 |
| **验证** | 标题为空 → 400；正常创建 → 200 + `.md` 文件存在 + SQLite 有行；today-count 正确 |
| **来源** | [FR-F2 AC-F2-01,02,03,08] |
| **依赖** | T05 |
| **并行** | 可与 B 组 T07-T13 并行 |

---

## B组：前端（Next.js 15）

### [FE] T07 · pain 类型 + API 客户端 + ID 生成器

| 项 | 内容 |
|---|------|
| **输入** | F1 项目骨架 |
| **职责** | 前端类型定义 + `createPain()` / `getTodayPainCount()` API 封装 + ID 生成逻辑 |
| **产出** | `frontend/lib/pain/types.ts`, `frontend/lib/pain/api.ts`, `frontend/lib/pain/id-generator.ts` |
| **验证** | TypeScript 编译无报错；ID 生成器输出格式 `pt-YYYY-MMDD-NNN` |
| **来源** | [FR-F2 §5.4, §7 ID 生成] |
| **依赖** | F1 T08（前端项目已初始化） |
| **并行** | 可与 T01 同时执行 |

**ID 生成器核心逻辑**：
1. 内存变量 `todayCounter`（当日已用最大序号）
2. 初始化时调用 `getTodayPainCount()` → 设置 `todayCounter = count`
3. `generateId()` → `todayCounter++` → 返回 `pt-YYYY-MMDD-{counter 补零 3 位}`
4. 跨日自动重置（`new Date().toISOString().slice(0,10)` 变化时）

---

### [FE] T08 · DraftRecoveryDialog 组件

| 项 | 内容 |
|---|------|
| **输入** | F1 shadcn/ui Dialog 组件 + F1 DESIGN.md Tailwind 配置 |
| **职责** | 阻断式模态对话框：显示草稿摘要 + "恢复"（主按钮）/ "丢弃"（次按钮）两个按钮 |
| **产出** | `frontend/components/quick-capture/draft-recovery-dialog.tsx` |
| **验证** | 渲染时 Dialog 打开 → 点击"恢复" → onResolve('restore') → 对话框关闭；点击"丢弃" → onResolve('discard') |
| **DESIGN.md** | §Components → `button-primary`（"恢复"按钮）、§Components → `button-secondary`（"丢弃"按钮）、§Elevation → Level 2 Overlays（Dialog 遮罩）、§Typography → `body-md`（草稿摘要文字）、§Spacing → `lg`（内容间距）、§Shapes → `rounded.lg`（Dialog 容器） |
| **参考 HTML** | —（无直接参考页面，遵循 DESIGN.md Dialog 规范 + shadcn/ui Dialog 默认样式） |
| **shadcn/ui** | `Dialog`, `DialogTitle`, `DialogDescription`, `Button` |
| **来源** | [FR-F2 §5.3, AC-F2-06] |
| **依赖** | [FE] T07（类型） |
| **并行** | 可与 [FE] T09 同时执行 |

**Props**：`{ open: boolean, draftTitle: string, onResolve: (choice: 'restore' | 'discard') => void }`

---

### [FE] T09 · QuickCaptureModal 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T07 类型 + shadcn/ui (Input, Button, Textarea) + lucide-react (Bolt, X) |
| **职责** | 迷你编辑器浮层：深色头栏（bg-primary）+ body（标题 Input + 描述 Textarea）+ 底部（Cancel button-secondary + Record Pain button-primary[peach]）+ 标题校验反馈（colors.error） |
| **产出** | `frontend/components/quick-capture/quick-capture-modal.tsx` |
| **验证** | 1) 打开时标题框自动聚焦 2) 标题为空时保存→`colors.error` 红色提示 3) 输入标题回车→onSave 调用 4) Ctrl+Enter→onSave 5) Esc→onClose |
| **DESIGN.md** | §Components → `text-input`（标题 Input：44px 高、surface-container-low 底、rounded.md）+ 变体（描述 Textarea：多行、同色底）、§Components → `button-primary`（Record Pain：brand-peach 底、text-primary 字、rounded.md）、§Components → `button-secondary`（Cancel：hairline 边框、transparent 底）、§Colors → `primary`（头部背景）、`on-primary`（头部文字）、`surface`（卡片背景）、`surface-container-low`（输入框背景）、`brand-peach`（CTA 按钮）、`error`（校验失败）、§Typography → `title-lg`（头部标题）、`caption-caps`（字段标签）、`body-md`（输入文字）、§Spacing → `lg`（卡片内边距）、`md`（字段间距）、§Shapes → `rounded.xl`（卡片/浮层圆角 ~24px） |
| **参考 HTML** | `kanban_board_painmanager/code.html` 第 347-383 行：完整 Quick Capture 浮层（backdrop → card → header → form fields → buttons）。第 349 行：`bg-primary` 头栏；第 361 行：`bg-surface-container-low` 输入框；第 380 行：`bg-brand-peach` CTA 按钮 |
| **shadcn/ui** | `Input`（映射 `text-input`）、`Textarea`（映射 `text-input` 多行变体）、`Button`（映射 `button-primary`/`button-secondary` 变体） |
| **来源** | [FR-F2 §5.1, AC-F2-01,02,03,08] |
| **依赖** | [FE] T07 |
| **并行** | 可与 [FE] T08 同时执行 |

**Props**：`{ open: boolean, initialTitle?: string, initialDescription?: string, onSave: (title, description) => void, onClose: () => void }`

---

### [FE] T10 · QuickCaptureProvider

| 项 | 内容 |
|---|------|
| **输入** | T08 Dialog + T09 Modal + F1 draft-store + F1 useAuth |
| **职责** | 管理编辑器开/关状态、草稿生命周期（打开→检测→恢复/丢弃→保存→清除）、暴露 openEditor() 方法 |
| **产出** | `frontend/components/quick-capture/quick-capture-provider.tsx` |
| **验证** | 1) openEditor() → 草稿存在→先弹 Dialog → 恢复后打开 Modal 2) 无草稿→直接打开 Modal 3) 保存成功后→clearDraft + 关闭 Modal |
| **来源** | [FR-F2 §4.1-4.2, §5.3, AC-F2-04,06] |
| **依赖** | T08, T09, F1 T10（draft-store） |
| **并行** | — |

**导出 Context**：
```typescript
{ openEditor: () => void, isOpen: boolean, lastCreatedPainId: string | null }
```

---

### [FE] T11 · F1 锁定事件集成（草稿自动保存）

| 项 | 内容 |
|---|------|
| **输入** | T10 Provider + F1 `useAuth().onLockImminent` |
| **职责** | 在 QuickCaptureProvider 中注册 F1 锁定回调：lock-imminent → 保存当前编辑器内容到草稿 |
| **产出** | 更新 `quick-capture-provider.tsx`（useEffect 注册） |
| **验证** | 编辑器有内容 → 等待 5 分钟自动锁定 → 解锁后点击入口 → 弹出草稿恢复对话框，内容正确 |
| **来源** | [FR-F2 §5.3, AC-F2-05,07] |
| **依赖** | T10, F1 T11（AuthProvider 已实现 onLockImminent） |
| **并行** | — |

---

### [FE] T12 · QuickCaptureTrigger 按钮

| 项 | 内容 |
|---|------|
| **输入** | [FE] T10 Provider + F1 `useAuth().isUnlocked` |
| **职责** | 侧边栏"📥 快速捕获"按钮，点击触发 Provider.openEditor()。使用 DESIGN.md `button-primary` 样式（显著主色，全宽/半宽） |
| **产出** | `frontend/components/quick-capture/quick-capture-trigger.tsx` |
| **验证** | 已解锁→按钮可点击→点击后编辑器弹出；未解锁→按钮不可见/置灰 |
| **DESIGN.md** | §Components → `button-primary`（primary 底、on-primary 字、rounded.md、44px 高）、§Typography → `button`（14px/600） |
| **参考 HTML** | `kanban_board_painmanager/code.html` 第 145-148 行：`bg-primary text-on-primary rounded-xl font-bold` 侧边栏按钮 |
| **shadcn/ui** | `Button`（variant="default"，映射 `button-primary`） |
| **来源** | [FR-F2 §3 前置条件, §9 F3 接口依赖] |
| **依赖** | [FE] T10, F1 [FE] T11（useAuth） |
| **并行** | 可与 [FE] T13 同时执行 |

**设计说明**：Trigger 被设计为独立组件，F3 侧边栏可直接导入并渲染到侧边栏位置。在 F3 未就绪时，Trigger 可放在页面顶部临时位置。

---

### [FE] T13 · page.tsx 整合

| 项 | 内容 |
|---|------|
| **输入** | T10 Provider + T12 Trigger |
| **职责** | 在根页面中包裹 QuickCaptureProvider + 渲染 Trigger + 渲染主界面占位（F3 未就绪时显示"看板加载中"） |
| **产出** | 更新 `frontend/app/page.tsx` |
| **验证** | 解锁后 → 页面显示 Trigger 按钮 → 点击 → 编辑器弹出 → 保存 → 按钮仍然可见 |
| **来源** | [FR-F2 §3 运行环境] |
| **依赖** | T10, T12, F1 T15（page.tsx 已有 LockScreen 逻辑） |
| **并行** | — |

---

### [INT] T14 · 端到端验证

| 项 | 内容 |
|---|------|
| **输入** | T13 完整前端 + T06 后端 |
| **职责** | 按 AC 逐条手动测试全部 8 条验收标准 |
| **产出** | 测试通过/失败清单 |
| **验证** | 全部 8 条 AC 通过（AC-F2-01~08） |
| **来源** | [FR-F2 §6 全部 AC] |
| **依赖** | T06, T13 |
| **并行** | — |

---

## 并行执行计划

```
第一波（[BE] ∥ [FE] 并行）
  [BE] T01 ∥ [FE] T07           ← pain 模型（后端）∥ 类型+API+ID（前端）

第二波（[BE] 串行，[FE] 组件并行）
  [BE] T02 → T03 → T04 → T05    ← 后端 Store→Service→Handler→路由
  [FE] T08 ∥ [FE] T09          ← DraftRecoveryDialog ∥ QuickCaptureModal（视觉核心）

第三波（[BE] 收尾，[FE] 集成）
  [BE] T06                      ← 后端自测（可与 [FE] 组剩余并行）
  [FE] T10 → T11 → {[FE] T12 ∥ [FE] T13}  ← Provider→F1集成→Trigger/Page

第四波（联调）
  [INT] T14                     ← 端到端验证
```

---

## 任务-验收矩阵

| 任务 | 标签 | 覆盖的 AC |
|------|:--:|----------|
| T01+T02 | [BE] | 基础设施（pain_points 表 + Markdown 文件写入） |
| T03+T04 | [BE] | AC-F2-01,02,03,08（创建/标题校验/仅标题/超长） |
| T05 | [BE] | AC-F2-01~08（路由保护） |
| T06 | [BE] | AC-F2-01,02,03,08（后端独立验证） |
| T07 | [FE] | AC-F2-01（ID 生成） |
| T08 | [FE] | AC-F2-06（草稿恢复 Dialog，DESIGN.md §button-primary + §Elevation） |
| T09 | [FE] | AC-F2-01,02,03,04,08（编辑器浮层，DESIGN.md §text-input + §button-primary[peach]） |
| T10 | [FE] | AC-F2-01,02,03,04,06,08（编辑器状态机） |
| T11 | [FE] | AC-F2-05,07（自动锁定草稿保存） |
| T12 | [FE] | AC-F2-01（入口按钮，DESIGN.md §button-primary） |
| T13 | [FE] | AC-F2-01（页面整合） |
| T14 | [INT] | 全部 8 条 AC（端到端） |
