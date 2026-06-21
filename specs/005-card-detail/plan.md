# F5 卡片详情面板 · 实现计划

> **基于**：specs/005-card-detail/spec.md v1.1-clarified
> **架构基线**：全自建 + Memos API 参考（Go 后端 + Next.js 15 + React 19 + shadcn/ui + SQLite）
> **版本**：v1.1-design-injected
> **状态**：待 tasks（已注入 DESIGN.md 前端章节）
> **作者**：huangandy
> **创建日期**：2026-06-16

---

## 1. 项目文件结构

```
project-root/
├── backend/
│   ├── internal/
│   │   └── pain/
│   │       ├── handler.go               # [修改] GetPain (GET /:id) 已有，PatchPain 扩展多字段
│   │       ├── service.go               # [修改] UpdatePain 支持部分更新（map of field→value）
│   │       ├── store.go                 # [修改] UpdatePain + 过滤 status=deleted 的查询
│   │       └── model.go                 # [修改] PatchPainRequest（所有可编辑字段 optional）
│   └── ...
│
├── frontend/
│   ├── app/
│   │   └── page.tsx                     # [修改] 右侧渲染 PainDetailPanel（与 Sidebar+Board 同级）
│   ├── components/
│   │   └── pain-detail/                 # ★ F5 新建：详情面板模块
│   │       ├── pain-detail-panel.tsx     #   面板容器：滑入动画 + 保存状态指示 + 关闭按钮
│   │       ├── pain-detail-provider.tsx  #   Context：加载/编辑/保存状态机 + 1s debounce
│   │       ├── pain-field-editors.tsx    #   各字段编辑器组件集合
│   │       ├── pain-tag-input.tsx        #   Tag chip 组件（Badge + Input + Enter/Backspace）
│   │       ├── pain-ice-factors.tsx      #   ICE 三因子数字输入 + ice_score 实时计算
│   │       ├── pain-delete-dialog.tsx    #   删除确认模态对话框
│   │       └── pain-save-indicator.tsx   #   保存状态指示器（已保存/保存中/失败+重试）
│   ├── lib/
│   │   └── pain/
│   │       ├── api.ts                   # [修改] 新增 getPain(id), patchPain(id, fields)
│   │       └── types.ts                 # [修改] PatchPainRequest 类型
│   └── package.json
```

### 文件职责明细

| 文件 | 单一职责 | 新建/修改 |
|------|---------|:--:|
| `backend/internal/pain/model.go` | PatchPainRequest struct（全部可编辑字段为 `*string` / `*int` / `*[]string` 指针以区分"未传" vs "有意清空"） | 修改 |
| `backend/internal/pain/store.go` | UpdatePain 支持多字段 + ListAll/Search 加 WHERE status != 'deleted' | 修改 |
| `backend/internal/pain/service.go` | 校验 + 部分更新合并逻辑 | 修改 |
| `backend/internal/pain/handler.go` | 扩展 PATCH handler 支持全字段 | 修改 |
| `frontend/components/pain-detail/pain-detail-provider.tsx` | 状态机：加载→编辑→debounce→保存→结果 | 新建 |
| `frontend/components/pain-detail/pain-detail-panel.tsx` | 面板 UI 壳：slide-in 动画 + 字段编辑器布局 + 关闭/删除按钮 | 新建 |
| `frontend/components/pain-detail/pain-field-editors.tsx` | 标题/描述/部门/严重度/紧迫度/影响范围的编辑器组件 | 新建 |
| `frontend/components/pain-detail/pain-tag-input.tsx` | Tag chip：Badge 列表 + 输入框 + Enter 添加 + × 删除 | 新建 |
| `frontend/components/pain-detail/pain-ice-factors.tsx` | I/C/E 数字输入(1-10) + ice_score 实时计算显示 | 新建 |
| `frontend/components/pain-detail/pain-delete-dialog.tsx` | 删除确认模态框 | 新建 |
| `frontend/components/pain-detail/pain-save-indicator.tsx` | 三态指示器（已保存/保存中/失败） | 新建 |

---

## 2. 数据流向

```mermaid
sequenceDiagram
    participant F3 as KanbanProvider
    participant PP as PainDetailProvider
    participant Panel as PainDetailPanel
    participant API as pain/api.ts
    participant BE as Go /api/pains/:id
    participant DB as SQLite
    participant F1 as F1 AuthProvider

    F3->>PP: selectedPainId 变化 (card click / search result click)
    PP->>API: getPain(painId)
    API->>BE: GET /api/pains/:id
    BE->>DB: SELECT * WHERE id=?
    DB-->>BE: PainPoint
    BE-->>PP: full record
    PP->>Panel: 渲染全部字段

    Note over Panel: --- 用户编辑字段 ---

    Panel->>PP: fieldChanged(fieldName, newValue)
    PP->>PP: 更新本地 draft + 重置 1s debounce

    Note over PP: 1s 无新修改

    PP->>API: patchPain(painId, changedFields)
    API->>BE: PATCH /api/pains/:id { title, description, ... }
    BE->>DB: UPDATE pain_points SET ... WHERE id=?
    BE->>DB: UPDATE pain_points_fts SET ... (触发器)
    alt success
        BE-->>PP: 200
        PP->>PP: 保存成功 → draft 刷入正式数据
        PP->>F3: handlePainUpdated(pain)
    else error
        BE-->>PP: 500
        PP->>Panel: 显示 ❌ 保存失败 + 重试按钮
    end

    Note over Panel: --- F1 自动锁定 ---

    F1->>PP: lock-imminent 事件
    PP->>PP: 若有未保存 draft → 立即触发保存
    PP-->>F1: 保存完成（或超时 2s 放弃）

    Note over Panel: --- 删除 ---

    Panel->>PP: deletePain()
    PP->>Panel: 弹出 PainDeleteDialog
    Panel->>PP: 确认删除
    PP->>API: patchPain(painId, { status: "deleted" })
    BE->>DB: UPDATE status='deleted' WHERE id=?
    PP->>PP: 关闭面板
    PP->>F3: handlePainDeleted(painId)
```

---

## 3. 依赖清单

### 3.1 已复用

| 依赖 | 提供方 | 用途 |
|------|:--:|------|
| `KanbanProvider.selectedPainId` | F3 | 面板打开/切换触发 |
| `KanbanProvider.setSelectedPainId` | F3 | 关闭面板 |
| `KanbanProvider.handlePainUpdated` | F3 | 保存后乐观更新看板 |
| `useAuth().onLockImminent` | F1 | 锁定前保存 |
| shadcn/ui (Sheet, Input, Select, Textarea, Badge, Button) | F1 | 面板 + 字段编辑器 + Tag chip |
| lucide-react (X, Save, Trash2, AlertTriangle) | F1 | 图标 |
| sonner (Toast) | F1 | 错误通知 |
| `lib/pain/types.ts` (PainPoint) | F2 | 卡片数据类型 |

### 3.2 F5 新增

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| `@radix-ui/react-select` | 最新 | department/severity/urgency 下拉选择 | MIT |
| (后端无新增) | — | — | — |

---

## 4. 与现有系统的集成点

### 4.1 F5 与其他 Feature 的接口

```typescript
// PainDetailProvider Context
interface PainDetailContextValue {
  painId: string | null;
  pain: PainPoint | null;
  draft: Partial<PatchPainRequest>;    // 未保存的修改
  isDirty: boolean;                    // 是否有未保存修改
  saveState: 'saved' | 'saving' | 'error';
  updateField: (field: string, value: any) => void;
  deletePain: () => void;
  closePanel: () => void;
}
```

### 4.2 PATCH /api/pains/:id 请求体设计

```go
type PatchPainRequest struct {
    Title       *string   `json:"title,omitempty"`
    Description *string   `json:"description,omitempty"`
    Department  *string   `json:"department,omitempty"`
    Severity    *string   `json:"severity,omitempty"`
    Urgency     *string   `json:"urgency,omitempty"`
    ImpactScope *int      `json:"impact_scope,omitempty"`
    Impact      *int      `json:"impact,omitempty"`       // ICE - I
    Confidence  *int      `json:"confidence,omitempty"`    // ICE - C
    Ease        *int      `json:"ease,omitempty"`          // ICE - E
    Tags        *[]string `json:"tags,omitempty"`
    Status      *string   `json:"status,omitempty"`        // F3 拖拽使用
}
```

> 用指针类型区分"字段未传"(`nil`) vs "字段有意设置为零值"(`&0`)。`ice_score` 不接受外部输入，后端根据 I×C×E÷10 自动计算。

### 4.3 status=deleted 过滤

在 F3 `ListAll` 和 F4 `Search` 的 SQL 中添加：
```sql
WHERE status != 'deleted'
```
F5 的 `GetPain` 不需要此过滤（需要能打开已删除卡片以便恢复，但 MVP 不提供恢复 UI）。

---

## 5. 风险点清单

| # | 风险 | 严重度 | 缓解方案 |
|---|------|:--:|------|
| R1 | **1s debounce 导致关闭面板时数据丢失**：用户在 debounce 窗口内关闭面板 → 未保存数据丢失 | 🟡 | 关闭面板时检测 `isDirty` → 立即触发保存 + `await` + 再关闭。若保存失败 → 面板不关闭，提示用户 |
| R2 | **PATCH 部分更新覆盖问题**：F3 拖拽（改 status）和 F5 编辑（改标题）同时发生 → 后者 PATCH 不传 status，status 保持 | 🟢 | 指针类型区分：F5 的 PATCH 不传 status 字段 → 后端不更新 status。单用户单 Tab，不存在并发冲突 |
| R3 | **ICE 计算精度**：I×C×E 最大 10×10×10=1000，÷10=100。使用整数除法 → 大部分 ICE 在 0-100 | 🟢 | 公式 `(I*C*E)/10`，结果取整。边界：I/C/E 不得为 0（若任一为 0 → ice_score=0） |
| R4 | **Tag chip 的 Backspace 误删**：用户在输入框中按 Backspace → 删除输入框最后一个字符 vs 删除最后一个标签的歧义 | 🟢 | 输入框为空时 Backspace → 删除最后一个标签（标准 tag input 交互）；输入框有内容时 → 正常删除字符 |
| R5 | **面板打开期间卡片被删除（虽然单用户不可能，但防御编码）** | 🟢 | `GET /api/pains/:id` 返回 404 → 面板显示"卡片不存在" → 自动关闭 + 通知看板刷新 |

---

## 6. 前端设计实现（DESIGN.md 注入）

> **视觉真理来源**：`DESIGN.md`（项目根目录）
> **视觉参考样本**：`design-reference/stitch-export/stitch_colorful_design_system_web_gui/card_details_painmanager/code.html`（520 行，完整的详情面板 + ICE 滑块 + Tag chip + 删除确认）

### 6.1 面板布局结构（参考 card_details_painmanager/code.html）

```
┌─ Sidebar ─┬─ Kanban Board (blurred/background) ─┬─ Detail SidePanel (~max-w-lg) ─┐
│           │                                      │  ┌─ Header ──────────────────┐ │
│           │                                      │  │ [✕] Entry #1024           │ │
│           │                                      │  │     ● All changes saved    │ │
│           │                                      │  │              [share][🗑]   │ │
│           │                                      │  ├───────────────────────────┤ │
│           │                                      │  │ ┌─ Core Info ────────────┐│ │
│           │                                      │  │ │ Title input            ││ │
│           │                                      │  │ │ Status select  Priority ││ │
│           │                                      │  │ └────────────────────────┘│ │
│           │                                      │  │ ┌─ Hierarchy Tags ───────┐│ │
│           │                                      │  │ │ [Tag×] [Tag×] [+Add]   ││ │
│           │                                      │  │ └────────────────────────┘│ │
│           │                                      │  │ ┌─ ICE Score Analysis ───┐│ │
│           │                                      │  │ │ Impact:  ████████░ 8   ││ │
│           │                                      │  │ │ Confidence: ██████░░░ 6 ││ │
│           │                                      │  │ │ Ease: ████░░░░░░ 4      ││ │
│           │                                      │  │ │ TOTAL: 24               ││ │
│           │                                      │  │ └────────────────────────┘│ │
│           │                                      │  │ ┌─ Description ──────────┐│ │
│           │                                      │  │ │ Textarea (min-h-120px)  ││ │
│           │                                      │  │ └────────────────────────┘│ │
│           │                                      │  ├───────────────────────────┤ │
│           │                                      │  │ [Finalize Entry]  [⋯]     │ │
│           │                                      │  └───────────────────────────┘ │
└───────────┴──────────────────────────────────────┴────────────────────────────────┘
```

### 6.2 组件-设计系统映射

| # | 前端组件 | DESIGN.md 章节 | 使用的 token | shadcn/ui 基底 | 参考样本行号 |
|---|---------|---------------|-------------|---------------|------------|
| 1 | **PainDetailPanel**（面板壳） | §Layout（~448px 宽）、§Elevation → Level 2（`shadow-2xl`）、§Colors → `surface`（面板背景） | `colors.surface`, `colors.outline-variant`（左边框）, `colors.primary`（header 文字）, `spacing.lg`（内边距） | `Sheet` | 第 258-429 行：完整侧面板 |
| 2 | **PainSaveIndicator**（保存状态） | §Colors → Semantic（`success` 绿 / `error` 红）、§Typography → `caption`（12px 状态文字） | `colors.success`, `colors.error`, `typography.caption` | —（自定义） | 第 269 行：`All changes saved` 指示器 |
| 3 | **PainFieldEditors**（字段编辑器集） | §Components → `text-input`（标题 Input + 描述 Textarea + 数字 Input）、§Components → `text-input-focused`（聚焦 ring）、§Typography → `title-lg`（标题 24px）、`body-md`（描述 16px）、`caption-caps`（字段标签 12px） | `colors.surface-container-low`（输入框底色）、`colors.outline-variant`（边框）、`colors.primary`（聚焦 ring）、`typography.title-lg`, `typography.body-md`, `typography.caption-caps`, `rounded.md`, `spacing.md` | `Input`, `Textarea`, `Select` | 第 286-313 行：标题 + Status/Priority Select；第 398-410 行：描述 Textarea + 数字输入 |
| 4 | **PainTagInput**（Tag chip） | §Components → `badge-pill`（标签 Badge：surface-card 底、caption 字、pill 圆角）+ §Colors → 各 brand 色（标签颜色编码） | `colors.brand-lavender`（淡紫标签）、`colors.brand-mint`（薄荷标签）、`typography.caption`（12px 标签文字）、`rounded.pill` | `Badge`, `Input` | 第 317-336 行：Hierarchy Tags 区（Badge ×2 + "+ Add tag" 虚线按钮） |
| 5 | **PainIceFactors**（ICE 滑块） | §Colors → `brand-pink`（Impact 图标）、`brand-ochre`（Confidence 图标）、`brand-mint`（Ease 图标）、§Typography → `display-sm`（ICE 总分数字 32px）、`caption-caps`（标签） | `colors.surface-container-low`（ICE 卡片背景）、`colors.brand-pink`, `colors.brand-ochre`, `colors.brand-mint`（三因子图标色）、`typography.display-sm`（总分大号数字）、`typography.caption-caps`（"TOTAL" 标签）、`rounded.xl`（ICE 卡片圆角 ~16px） | `Input`（type="range" slider） | 第 339-394 行：完整 ICE Score Analysis 区（3 个 range slider + 实时计算总分） |
| 6 | **PainDeleteDialog**（删除确认） | §Elevation → Level 2（`bg-primary/40 backdrop-blur-sm` 遮罩）、§Components → `button-primary`（"确认删除"用 `error` 色）、§Components → `button-secondary`（"取消"）、§Typography → `title-lg`（标题） | `colors.error`（删除按钮 + 警告图标底色）、`colors.surface`（Dialog 背景）、`colors.primary`（遮罩）、`rounded.xl`（Dialog 圆角 ~24px） | `Dialog`, `Button` | 第 431-449 行：删除确认模态框（警告图标 + 标题 + 描述 + 两个按钮） |
| 7 | **只读字段**（ID/status/created_at） | §Typography → `caption`（小字）、`body-sm`（灰色文字）、§Colors → `muted`（灰色） | `typography.caption`, `typography.body-sm`, `colors.muted` | — | — |

### 6.3 面板滑入动画

参考样本：`card_details_painmanager/code.html` 第 132-138 行

```css
.side-panel-enter { animation: slideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
```

使用 shadcn/ui `Sheet` 组件的默认 slide-in 动画（`sheetVariants`），不自定义 CSS。

### 6.4 未改动内容

本 plan 的以下章节完全保留：§1-§5（文件结构、数据流、依赖清单、集成点、风险清单）。

---

## 7. 未决事项

| # | 事项 | 解决阶段 |
|---|------|:--:|
| OQ-F5-P1 | PATCH 部分更新实现——后端用指针类型 + `UPDATE` 动态拼接 SET 子句 | tasks T01 |
| OQ-F5-P2 | Tag chip 组件——直接用 shadcn/ui Badge + Input，不引入第三方库 | 已决策 |
