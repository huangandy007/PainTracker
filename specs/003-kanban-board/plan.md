# F3 六列看板 + 拖拽 · 实现计划

> **基于**：specs/003-kanban-board/spec.md v1.1-clarified
> **架构基线**：全自建 + Memos API 参考（Go 后端 + Next.js 15 + React 19 + shadcn/ui + SQLite）
> **版本**：v1.1-design-injected
> **状态**：待 tasks（已注入 DESIGN.md 前端章节）
> **作者**：huangandy
> **创建日期**：2026-06-16

---

## 1. 项目文件结构

```
project-root/
├── backend/                             # Go 后端
│   ├── cmd/server/
│   │   └── main.go                      # [修改] 新增 GET /api/pains, PATCH /api/pains/:id 路由
│   ├── internal/
│   │   ├── auth/                        # [复用] F1
│   │   ├── middleware/
│   │   │   └── auth.go                  # [复用] F1
│   │   ├── db/
│   │   │   └── sqlite.go                # [复用] F2 已建表
│   │   └── pain/                        # [扩展] F2 已有，F3 新增端点
│   │       ├── handler.go               #   [修改] 新增 ListPains, UpdatePainStatus, GetPain
│   │       ├── service.go               #   [修改] 新增查询列表、更新 status 逻辑
│   │       ├── store.go                 #   [修改] 新增 SELECT 全部、SELECT BY id、UPDATE status
│   │       └── model.go                 #   [复用] F2 已定义，无新增类型
│   └── go.mod
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx                   # [修改] 包裹 KanbanProvider
│   │   └── page.tsx                     # [修改] 渲染 KanbanBoard + Sidebar（替代 F2 的临时布局）
│   ├── components/
│   │   ├── auth/                        # [复用] F1
│   │   ├── quick-capture/               # [复用] F2
│   │   ├── sidebar/                     # ★ F3 新建：侧边栏模块
│   │   │   ├── sidebar.tsx              #   侧边栏容器：展开/折叠切换 + 导航项列表
│   │   │   ├── sidebar-nav-item.tsx     #   单个导航项（图标 + 文字 + 激活态 + tooltip）
│   │   │   └── sidebar-search-box.tsx   #   F4 搜索框占位（输入框 + 放大镜图标）
│   │   └── kanban/                      # ★ F3 新建：看板模块
│   │       ├── kanban-board.tsx          #   看板容器：六列水平布局 + 水平滚动
│   │       ├── kanban-column.tsx         #   单列：列头（名称+角标）+ 卡片列表 + 空占位 + dnd-kit Droppable
│   │       ├── kanban-card.tsx           #   单张卡片渲染 + dnd-kit Draggable
│   │       ├── kanban-provider.tsx       #   Context：painPoints 状态管理、乐观更新、
│   │       │                             #   30 秒一致性校验、selectedPainId、dnd-kit DndContext
│   │       ├── kanban-empty-state.tsx    #   首次使用引导（全部六列为空时）
│   │       └── kanban-column-header.tsx  #   列头组件（图标 + 名称 + 角标数字）
│   ├── lib/
│   │   ├── auth/                        # [复用] F1
│   │   ├── pain/
│   │   │   ├── api.ts                   #   [修改] 新增 fetchPains(), updatePainStatus(), getPain()
│   │   │   ├── types.ts                 #   [复用] F2
│   │   │   └── id-generator.ts          #   [复用] F2
│   │   └── kanban/
│   │       └── constants.ts             #   ★ 新建：六列定义（id, status, label, icon）
│   └── package.json                     # [修改] 新增 dnd-kit 依赖
```

### 文件职责明细

| 文件 | 单一职责 | 新建/复用/修改 |
|------|---------|:--:|
| `backend/internal/pain/handler.go` | 新增 ListPains (GET), GetPain (GET /:id), UpdatePainStatus (PATCH /:id) | 修改 |
| `backend/internal/pain/service.go` | 查询全部痛点、按 id 查询、更新 status | 修改 |
| `backend/internal/pain/store.go` | `SELECT * FROM pain_points ORDER BY created_at DESC`、`UPDATE pain_points SET status=? WHERE id=?` | 修改 |
| `frontend/lib/kanban/constants.ts` | 六列元数据：`COLUMNS = [{id,status,label,icon}, ...]` | 新建 |
| `frontend/components/sidebar/sidebar.tsx` | 侧边栏容器：展开/折叠态切换、导航项渲染、折叠偏好 localStorage | 新建 |
| `frontend/components/sidebar/sidebar-nav-item.tsx` | 通用导航项组件（props: icon, label, active, disabled, onClick） | 新建 |
| `frontend/components/sidebar/sidebar-search-box.tsx` | F4 搜索框 UI 占位（输入事件传给 F4，F4 未就绪时仅渲染不处理逻辑） | 新建 |
| `frontend/components/kanban/kanban-provider.tsx` | 核心状态管理：painPoints[]、按 status 分组、乐观更新、30s 校验、selectedPainId | 新建 |
| `frontend/components/kanban/kanban-board.tsx` | 六列 CSS Grid/Flex 布局 + 水平滚动容器 + DndContext 包裹 | 新建 |
| `frontend/components/kanban/kanban-column.tsx` | 单列：useDroppable + 卡片 map + 空占位 + 虚拟滚动（> 50 张时） | 新建 |
| `frontend/components/kanban/kanban-card.tsx` | 单卡：useDraggable + 标题/部门/严重度色条/ICE/标签渲染 | 新建 |
| `frontend/components/kanban/kanban-column-header.tsx` | 列头：图标 + 名称 + 角标数字 | 新建 |
| `frontend/components/kanban/kanban-empty-state.tsx` | 首次使用引导文案（全空时在第一列显示） | 新建 |

---

## 2. 数据流向

### 2.1 看板加载 + 拖拽流转

```mermaid
sequenceDiagram
    participant Page as page.tsx
    participant KP as KanbanProvider
    participant Board as KanbanBoard
    participant Col as KanbanColumn
    participant API as pain/api.ts
    participant BE as Go /api/pains
    participant DB as SQLite

    Note over Page: F1 解锁后渲染

    Page->>KP: 初始化
    KP->>API: fetchPains()
    API->>BE: GET /api/pains
    BE->>DB: SELECT * FROM pain_points
    DB-->>BE: 全部痛点 rows
    BE-->>API: PainPoint[]
    API-->>KP: PainPoint[]
    KP->>KP: 按 status 分组为 6 个 Map
    KP->>Board: 传递 groupedPains
    Board->>Col: 渲染六列（每列对应一组卡片）

    Note over Board,Col: --- 用户拖拽卡片 ---

    Col->>Board: onDragEnd({ cardId, fromCol, toCol })
    Board->>KP: movePain(cardId, newStatus)
    KP->>KP: 乐观更新：从旧列移除，插入新列（按 ICE 排序）
    KP->>Board: 触发重渲染（即时）
    KP->>API: updatePainStatus(cardId, newStatus)
    API->>BE: PATCH /api/pains/:id { status: newStatus }
    BE->>DB: UPDATE pain_points SET status=?
    alt 更新成功
        BE-->>API: 200
    else 更新失败
        BE-->>API: 500
        API->>KP: 失败回调
        KP->>KP: 回滚乐观更新（移回原列）
        KP->>Board: Toast "状态更新失败，请重试"
    end

    Note over KP: --- 每 30 秒后台校验 ---

    loop 每 30 秒
        KP->>API: fetchPains() (静默)
        API-->>KP: PainPoint[]
        KP->>KP: 逐条对比：本地 vs 服务端
        alt 有差异
            KP->>KP: 以服务端为准覆盖本地
            KP->>Board: 静默重渲染
        end
    end
```

### 2.2 侧边栏折叠 + F5 面板空间

```mermaid
sequenceDiagram
    participant U as 用户
    participant Sidebar as Sidebar
    participant Board as KanbanBoard
    participant F5 as F5 详情面板

    U->>Sidebar: 点击折叠按钮
    Sidebar->>Sidebar: 展开(240px) → 折叠(48px)
    Sidebar->>Board: 看板区域自动扩展（CSS flex-grow）
    Sidebar->>Sidebar: localStorage.set("sidebarCollapsed", true)

    Note over Board: --- 用户点击卡片 ---

    U->>Board: 点击卡片
    Board->>Board: setSelectedPainId(cardId)
    Board->>F5: 传递 selectedPainId
    F5->>F5: 从右侧滑出（宽度 ~400px）
    Note over Board,F5: 侧边栏折叠 + F5 面板 = 看板有更多空间

    U->>Sidebar: 再次点击折叠按钮
    Sidebar->>Sidebar: 折叠 → 展开
    Note over Board,F5: 看板被压缩，但 F5 面板仍在
```

---

## 3. 依赖清单

### 3.1 已复用（F1, F2 提供）

| 依赖 | 提供方 | 用途 |
|------|:--:|------|
| `useAuth().isUnlocked` | F1 | 看板数据仅在解锁后加载 |
| `useAuth().onLockImminent` | F1 | 锁定前不做特殊处理（看板无草稿） |
| `draft-store.ts` | F1 | 不直接使用（F2/F5 用） |
| Go Echo + 路由 + Auth 中间件 | F1 | 后端基础设施 |
| `lib/pain/types.ts` (PainPoint) | F2 | 卡片数据类型 |
| `lib/pain/api.ts` (createPain) | F2 | 预留，F2 创建后触发乐观更新 |
| shadcn/ui (Button, Input, Card, Badge) | F1/F2 | UI 组件 |
| sonner (Toast) | F1 | 错误/成功通知 |
| lucide-react | F1 | 图标（六列各一个图标 + 侧边栏图标） |

### 3.2 F3 新增依赖

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| `@dnd-kit/core` | ^6.1 | 拖拽核心：DndContext, useDraggable, useDroppable, pointerSensor | MIT |
| `@dnd-kit/utilities` | ^3.2 | CSS Transform 计算 | MIT |
| `@tanstack/react-virtual` | ^3.5 | 虚拟滚动（单列 > 50 张卡片时） | MIT |

### 3.3 后端无新增依赖

F3 使用的 Go 包来自 F1 和 F2：`echo`, `sqlite`。仅新增 2 个查询和 1 个更新语句。

---

## 4. 与现有系统的集成点

### 4.1 F3 提供给其他 Feature 的接口契约

```typescript
// ── KanbanProvider Context 导出 ──

interface KanbanContextValue {
  // F4/F5/F6/F8 消费
  painPoints: PainPoint[];              // 全部痛点数据（F4 搜索，F7 排序）
  selectedPainId: string | null;        // 当前选中卡片（F5 监听）
  setSelectedPainId: (id: string | null) => void;  // 看板/搜索点击 → 选中

  // F2 消费
  handlePainCreated: (pain: PainPoint) => void;    // F2 保存后乐观插入
  handlePainUpdated: (pain: PainPoint) => void;    // F5 编辑后乐观更新

  // F3 内部
  groupedPains: Record<Status, PainPoint[]>;  // 按 status 分组
  movePain: (id: string, newStatus: Status) => void;  // 拖拽处理
}
```

```go
// ── 后端 API 端点（F3 扩展 F2 的 /api/pains 路由组）──

// GET  /api/pains          — 返回全部痛点（无分页，MVP < 500 条）
// GET  /api/pains/:id      — 返回单条痛点（F5 面板用）
// PATCH /api/pains/:id     — 部分更新痛点字段（F3 改 status，F5 改多字段）
// POST /api/pains          — 创建痛点（F2 已定义，不变）
// GET  /api/pains/today-count — 当日计数（F2 已定义，不变）
```

### 4.2 F3 消费的接口

| 接口 | 提供方 | 消费方式 |
|------|:--:|------|
| `F2.QuickCaptureProvider.openEditor()` | F2 | 侧边栏"📥 快速捕获"按钮 onClick |
| `F2.QuickCaptureProvider.lastCreatedPainId` | F2 | 监听变化 → 乐观插入看板 |
| `F1.useAuth().isUnlocked` | F1 | 解锁后才加载看板数据 |
| `lib/pain/types.ts` | F2 | Card 渲染使用 PainPoint 类型 |

### 4.3 侧边栏功能入口状态管理

```typescript
// lib/kanban/constants.ts
interface SidebarNavItem {
  id: string;
  icon: LucideIcon;
  label: string;
  featureId: 'F2' | 'F3' | 'F4' | 'F6' | 'F8';
  enabled: boolean;   // F1/F2/F3=true, F4=true(搜索框), F6/F8=false(灰色)
  onClick: () => void;
}
```

---

## 5. 风险点清单

| # | 风险 | 严重度 | 缓解方案 |
|---|------|:--:|------|
| R1 | **dnd-kit 拖拽与虚拟滚动冲突**：`@tanstack/react-virtual` 虚拟化 DOM 后，`useDraggable` 的 DOM 节点可能不在 DOM 树中（被虚拟化移除），导致拖拽句柄失效 | 🟡 | 两个缓解路径：① 先不加虚拟滚动，MVP 500 张卡片实测性能——SQLite 本地查询 + React 渲染很可能无需虚拟化 ② 若确实需要 → 用 `react-window` + `dnd-kit` 的 `sortableKeyboardCoordinates` 绕过。tasks 阶段先不加虚拟滚动，T14 验证阶段压测 |
| R2 | **乐观更新 + 30 秒校验不一致**：用户在 30 秒窗口内拖拽同一张卡片两次（两个 Tab 或状态竞争）→ 校验覆盖可能丢失一次更新 | 🟢 | 单用户单 Tab，实际不会发生。校验时用 `updated_at` 字段比对：若服务端 `updated_at` > 本地，以服务端为准。拖拽不产生并发冲突 |
| R3 | **六列宽度在 1280px 下内容截断**：列最小 220px × 6 = 1320px > 1280px → 必然出现水平滚动。不是风险，是设计决策 | 🟢 | 可折叠侧边栏释放 192px（240→48），总可用宽度 = 1280-48 = 1232px，六列均分 ~205px/列，接近 220px 最小值。实际使用中用户会折叠侧边栏 |
| R4 | **卡片重渲染性能**：拖拽过程中频繁 setState → 整个看板重渲染 → 帧率 < 30fps | 🟡 | `React.memo` 包裹 KanbanCard；拖拽状态只更新被拖拽卡片 + 源/目标列；`useMemo` 分组计算。dnd-kit 的 `over` 状态用 ref 避免重渲染 |
| R5 | **侧边栏折叠偏好丢失**：localStorage 被清除 → 下次打开默认展开（可接受，非数据丢失） | 🟢 | 折叠偏好丢失仅影响用户体验，不影响数据 |
| R6 | **GET /api/pains 全量加载 500 条 + FTS5 查询**：JSON 序列化 500 条 PainPoint 约 150KB，本地 localhost 传输 < 50ms | 🟢 | 无风险。本地 JSON 序列化 + HTTP 回环极快。若 > 1000 条才需考虑分页 |

---

## 6. 前端设计实现（DESIGN.md 注入）

> **视觉真理来源**：`DESIGN.md`（项目根目录）
> **视觉参考样本**：`design-reference/stitch-export/stitch_colorful_design_system_web_gui/kanban_board_painmanager/code.html`（全文 404 行）

### 6.1 页面布局结构

参考样本的整体布局为三区：

```
┌─ Sidebar (w-64) ─┬─ Main Area (flex-grow) ──────────────────────┐
│ bg-surface-      │ TopAppBar (h-16): bg-background, border-b     │
│ container-low    │ ┌──────────────────────────────────────────┐  │
│                  │ │ [Title]       [Search...]  [🔒][⚙][👤]  │  │
│ [App Title]      │ └──────────────────────────────────────────┘  │
│                  │ ┌─ Board (overflow-x-auto, flex gap-md) ────┐ │
│ [📌 Kanban] ●    │ │ Col1    Col2    Col3    Col4    Col5  Col6│ │
│ [📅 Daily]       │ │ [hdr]   [hdr]   [hdr]   [hdr]   [hdr] [hdr]│
│ [⚡ QuickCap]    │ │ [card]  [card]  [card]                     │ │
│ [🔍 Search]      │ │ [card]          [card]                     │ │
│                  │ │ [card]                                     │ │
│ [New Entry Btn]  │ └──────────────────────────────────────────┘ │
│                  │                                               │
│ [⚙ Settings]     │                                               │
│ [❓ Help]        │                                               │
└──────────────────┴───────────────────────────────────────────────┘
```

### 6.2 组件-设计系统映射

| # | 前端组件 | DESIGN.md 章节 | 使用的 token | shadcn/ui 基底 | 参考样本行号 |
|---|---------|---------------|-------------|---------------|------------|
| 1 | **Sidebar**（侧边栏） | §Colors → `surface-container-low`、§Typography → `display-sm` / `caption-caps`、§Spacing | `colors.surface-container-low`, `colors.brand-teal`, `colors.primary`, `colors.on-primary`, `colors.brand-peach`, `typography.display-sm`, `typography.caption-caps`, `typography.button`, `rounded.xl`, `spacing.md`, `spacing.lg` | —（自定义布局） | 第 121-158 行 |
| 2 | **SidebarNavItem**（导航项） | §Components → `category-tab` / `category-tab-active`（pill tab 的语义对应） | `colors.brand-peach`（激活态背景）、`colors.primary`（激活态文字）、`colors.on-surface-variant`（非激活态文字）、`typography.caption-caps` | `Button`（ghost 变体） | 第 128-142 行 |
| 3 | **TopAppBar**（顶部栏） | §Components → `top-nav`（64px 高、canvas 底） | `colors.background`, `colors.outline-variant`, `typography.title-lg`, `typography.body-md` | —（自定义 header） | 第 163-183 行 |
| 4 | **KanbanCard**（卡片） | §Cards → `product-mockup-card`（卡片基底）+ §Colors → 六列各对应一个 brand 色 | `colors.surface-container-low`, `colors.outline-variant`, `colors.brand-pink`, `colors.brand-mint`, `colors.brand-peach`, `colors.brand-ochre`, `colors.brand-lavender`, `colors.primary`, `typography.title-lg`(18px), `typography.body-md`(14px), `typography.caption-caps`(10px badge), `rounded.xl`(12px), `spacing.md`(16px 内边距) | `Card`, `Badge` | 第 215-228 行 |
| 5 | **KanbanCard** 彩色边框变体 | §Colors → Brand & Accent（pink/teal/mint/peach/ochre/lavender） | `bg-brand-mint/10 border-2 border-brand-mint`（mint 列）、`bg-brand-peach/10 border-2 border-brand-peach`（peach 列）、`bg-brand-pink`（pink 列，白色文字） | —（Tailwind 颜色类） | 第 242-253 行 等 |
| 6 | **KanbanColumnHeader**（列头） | §Typography → `title-lg`(18px)、§Colors → 六列各一个 brand 色圆点 | `typography.title-lg`, `colors.brand-lavender`/`mint`/`peach`/`ochre`/`pink`/`primary` | —（自定义） | 第 207-210 行 |
| 7 | **KanbanColumn**（列容器） | §Layout → Flex 布局 + `min-w-[320px]` | `spacing.md`（列间距 gap-4） | —（自定义 flex 容器 + @dnd-kit Droppable） | 第 204-230 行 |
| 8 | **KanbanBoard**（看板容器） | §Layout → Grid & Container（水平滚动 + 六列 flex） | `spacing.lg`（容器 padding）、`spacing.md`（列间 gap） | —（自定义 + @dnd-kit DndContext） | 第 202-343 行 |
| 9 | **已解决列**（特殊渲染） | §Elevation → Flat（灰度 + 半透明表示已完成） | `opacity-60 grayscale`（CSS 滤镜，非 token） | — | 第 332-333 行 |
| 10 | **KanbanEmptyState**（空列占位） | §Typography → `body-md`（muted 文字） | `colors.muted`, `typography.body-md` | — | — |

### 6.3 六列与 DESIGN.md 品牌色映射

参考样本为六列各分配了一个品牌色，这是 F3 最重要的视觉设计决策：

| 列序号 | status | DESIGN.md 品牌色 | 颜色 token | 列头圆点 | 卡片高亮边框 |
|:--:|------|:--:|------|------|------|
| 1 | 待收集 | Lavender | `colors.brand-lavender` | `bg-brand-lavender` | —（默认 clay-card 样式） |
| 2 | 已记录 | Mint | `colors.brand-mint` | `bg-brand-mint` | `bg-brand-mint/10 border-2 border-brand-mint` |
| 3 | 分析中 | Peach | `colors.brand-peach` | `bg-brand-peach` | `bg-brand-peach/10 border-2 border-brand-peach` |
| 4 | 方案中 | Ochre | `colors.brand-ochre` | `bg-brand-ochre` | —（默认 clay-card 样式） |
| 5 | 推动中 | Pink | `colors.brand-pink` | `bg-brand-pink` | `bg-brand-pink text-white`（深色底反白文字） |
| 6 | 已解决 | Primary | `colors.primary` | `bg-primary` | `opacity-60 grayscale`（灰度淡化） |

> **设计意图**（来自参考样本）：六列从左到右（待收集→已解决）递进，品牌色从柔和（lavender/mint）→ 温暖（peach/ochre）→ 强烈（pink）→ 沉稳（primary/灰度）。颜色饱和度随进度递增，传达"从模糊到确定"的心理暗示。

### 6.4 侧边栏导航项状态

| 状态 | 样式 | DESIGN.md 依据 |
|------|------|---------------|
| 激活态（Kanban） | `bg-brand-peach text-primary rounded-lg font-bold translate-x-1` | §Colors → `brand-peach` + §Typography → `caption-caps` bold |
| 默认态 | `text-on-surface-variant hover:bg-surface-container-highest rounded-lg` | §Colors → Surface 层级 |
| 禁用态（F6/F8 未实现） | 同默认态 + 点击 Toast "即将推出" | — |
| CTA 按钮（New Entry） | `bg-primary text-on-primary rounded-xl font-bold` | §Components → `button-primary` |

### 6.5 未改动内容

本 plan 的以下章节完全保留：§1-§5（文件结构、数据流、依赖清单、集成点、风险清单）。

---

## 7. 未决事项

| # | 事项 | 解决阶段 |
|---|------|:--:|
| OQ-F3-P1 | 前端状态管理方案（Context + useReducer vs 引入状态库） | tasks 阶段 |
| OQ-F3-P2 | dnd-kit 列间拖拽 vs 列内拖拽（F7 手动排序预留） | F7 plan 阶段 |
| OQ-F3-P3 | 虚拟滚动是否需要在 tasks 阶段实现（先压测再决定） | T14 验证后定 |
| OQ-F3-P4 | `PATCH /api/pains/:id` 请求体设计——部分更新还是全量覆盖？ | tasks 阶段定 |
