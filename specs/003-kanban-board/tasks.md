# F3 六列看板 + 拖拽 · 任务拆分

> **基于**：specs/003-kanban-board/spec.md v1.1 + plan.md v1.0
> **版本**：v1.1-design-injected
> **状态**：待实现（DESIGN.md 已注入）
> **总任务数**：16
> **标签**：[FE]=11, [BE]=4, [INT]=1
> **并行组**：A（后端 [BE] 4 条 + [INT] 1 条）∥ B（前端 [FE] 11 条）

---

## 任务总览

```
A组（后端 Go）                      B组（前端 Next.js）
─────────────────                   ─────────────────────
T01 pain Store 扩展                 T06 看板常量 + pain API 扩展
  └─ T02 Service 扩展                T07 Sidebar 组件三件套
       └─ T03 Handler 扩展               ├─ T08 KanbanCard 组件
            └─ T04 main.go 路由           ├─ T09 ColumnHeader + EmptyState
                 └─ T05 后端自测           ├─ T10 KanbanColumn 组件
                                           ├─ T11 KanbanBoard 组件
                                           └─ T12 KanbanProvider
                                                ├─ T13 page/layout 整合
                                                ├─ T14 乐观更新 + 30s 校验
                                                └─ T15 侧边栏折叠持久化
                                                     └─ T16 端到端验证
```

---

## A组：后端（Go）

### [BE] T01 · pain Store 扩展

| 项 | 内容 |
|---|------|
| **输入** | F2 `backend/internal/pain/store.go`（已有 Create 和 TodayMaxSeq） |
| **职责** | 新增 `ListAll()`, `GetByID(id)`, `UpdateStatus(id, newStatus)` |
| **产出** | 更新 `backend/internal/pain/store.go` |
| **验证** | `go test` — ListAll 返回全部行；GetByID 返回正确的 PainPoint；UpdateStatus → 再次 GetByID 验证 status 已变 |
| **来源** | [FR-F3 §5.2, §5.5] |
| **依赖** | F2 T02（Store 接口已建立） |
| **并行** | 可与 T06 同时执行 |

**新增方法**：
- `ListAll() ([]PainPoint, error)` — `SELECT * FROM pain_points ORDER BY created_at DESC`
- `GetByID(id string) (*PainPoint, error)` — `SELECT * FROM pain_points WHERE id = ?`
- `UpdateStatus(id string, newStatus string) error` — `UPDATE pain_points SET status=?, updated_at=? WHERE id=?`

---

### [BE] T02 · pain Service 扩展

| 项 | 内容 |
|---|------|
| **输入** | T01 Store |
| **职责** | 列表查询、单条查询、status 更新 + status 值合法性校验 |
| **产出** | 更新 `backend/internal/pain/service.go` |
| **验证** | status 为非法值 → error；正常 → 调用 Store |
| **来源** | [FR-F3 §5.4 拖拽, §7 未知 status] |
| **依赖** | T01 |
| **并行** | — |

**校验**：status 必须属于 `[pending, recorded, analyzing, planning, pushing, resolved]`，否则返回 `ErrInvalidStatus`

---

### [BE] T03 · pain Handler 扩展

| 项 | 内容 |
|---|------|
| **输入** | T02 Service |
| **职责** | 新增 `GET /api/pains`（列表）、`GET /api/pains/:id`（单条）、`PATCH /api/pains/:id`（部分更新 status） |
| **产出** | 更新 `backend/internal/pain/handler.go` |
| **验证** | curl GET → 200 + JSON 数组；curl PATCH `{"status":"analyzing"}` → 200；curl PATCH `{"status":"invalid"}` → 400 |
| **来源** | [FR-F3 AC-F3-01,02,05] |
| **依赖** | T02 |
| **并行** | — |

**PATCH 请求体**：`{ status: string }`（MVP 仅支持 status 字段，F5 将扩展为多字段）

---

### [BE] T04 · main.go 路由注册

| 项 | 内容 |
|---|------|
| **输入** | T03 Handler + F1 认证中间件 |
| **职责** | 在 `/api/pains` 路由组下注册 GET /, GET /:id, PATCH /:id |
| **产出** | 更新 `backend/cmd/server/main.go` |
| **验证** | 未解锁 curl → 401；已解锁 → 正常 |
| **来源** | [FR-F3 §3] |
| **依赖** | T03, F1 T06 |
| **并行** | — |

---

### [BE] T05 · 后端自测

| 项 | 内容 |
|---|------|
| **输入** | T04 运行中的服务 |
| **职责** | curl 覆盖：列表/单条/更新 status/非法 status/不存在的 ID |
| **产出** | 测试清单 |
| **验证** | 全部 5 个场景通过 |
| **来源** | [FR-F3 AC-F3-01,02] |
| **依赖** | T04 |
| **并行** | 可与 B 组 T06-T15 并行 |

---

## B组：前端（Next.js 15）

### [FE] T06 · 看板常量 + pain API 扩展

| 项 | 内容 |
|---|------|
| **输入** | F2 `lib/pain/types.ts`, `lib/pain/api.ts` |
| **职责** | 定义六列元数据常量；在 api.ts 中新增 `fetchPains()`, `updatePainStatus()`, `getPain()` |
| **产出** | `frontend/lib/kanban/constants.ts`，更新 `frontend/lib/pain/api.ts` |
| **验证** | TypeScript 编译通过；constants 导出 `COLUMNS` 数组含 6 个元素 |
| **来源** | [FR-F3 §5.2] |
| **依赖** | F2 T07（pain types 已定义） |
| **并行** | 可与 T01 同时执行 |

---

### [FE] T07 · Sidebar 组件（sidebar + nav-item + search-box）

| 项 | 内容 |
|---|------|
| **输入** | F1 shadcn/ui + lucide-react + [FE] T06 constants |
| **职责** | 侧边栏容器（展开/折叠切换）、导航项通用组件（激活态/默认态/禁用态三态）、F4 搜索框占位 |
| **产出** | `frontend/components/sidebar/sidebar.tsx`, `sidebar-nav-item.tsx`, `sidebar-search-box.tsx` |
| **验证** | 展开 → 240px 显示图标+文字；折叠 → 48px 仅图标；激活项=`bg-brand-peach rounded-lg`；F6/F8 灰色 + Toast "即将推出" |
| **DESIGN.md** | §Colors → `surface-container-low`（侧边栏背景）、`brand-teal`（应用标题）、`brand-peach`（激活导航项背景）、`primary`+`on-primary`（"New Entry" CTA）、`on-surface-variant`（非激活文字）；§Typography → `display-sm`（应用标题）、`caption-caps`（导航项文字 12px/600）、`button`（CTA 按钮 14px/600）；§Components → `button-primary`（"New Entry" 按钮映射）；§Spacing → `md`(16px 内边距)、`lg`(24px)；§Shapes → `rounded.xl`（侧边栏容器 rounded-r-xl） |
| **参考 HTML** | `kanban_board_painmanager/code.html` 第 121-158 行：完整侧边栏（标题 + 导航项 + CTA 按钮 + 底栏）。第 128 行：激活项=`bg-brand-peach`；第 145 行：CTA=`bg-primary text-on-primary rounded-xl`；第 122 行：容器=`bg-surface-container-low` |
| **shadcn/ui** | `Button`（导航项 ghost 变体 + CTA 按钮） |
| **来源** | [FR-F3 §5.1, AC-F3-07] |
| **依赖** | [FE] T06, F1 [FE] T08（项目骨架） |
| **并行** | 可与 [FE] T08 同时执行 |

**SidebarNavItem Props**：`{ icon, label, active, disabled, badge?, onClick }`

---

### [FE] T08 · KanbanCard 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T06 PainPoint 类型 + shadcn/ui (Card, Badge) + lucide-react |
| **职责** | 单张卡片渲染：标题（≤2 行截断）、部门标签（Badge 颜色编码）、严重度色条（左边缘 4-6px 宽色带）、ICE 分数（右上角数字）、标签缩略（底部 ≤3 个 + "+N"）、创建时间（相对时间）。支持两种视觉变体：默认 clay-card（`surface-container-low` + hairline 边框）和彩色高亮（`bg-brand-{color}/10 border-2 border-brand-{color}`） |
| **产出** | `frontend/components/kanban/kanban-card.tsx` |
| **验证** | 传入 PainPoint → 渲染全部可见字段；ICE=0 不显示分数；标签 5 个 → 显示 3 个 + "+2"；严重度=critical → 左边缘红色色带；严重度=high → 橙色 |
| **DESIGN.md** | §Cards → `product-mockup-card` 样式（`surface-container-low` 底 + hairline 边框 + `rounded.xl` + `spacing.md` 内边距）；§Colors → 六列品牌色（`brand-pink`/`brand-mint`/`brand-peach`/`brand-ochre`/`brand-lavender`）用于卡片彩色边框；§Colors → Semantic（`error` 用于 critical 严重度色条）；§Typography → `title-lg`(18px/600 标题)、`body-md`(14px/400 描述 `line-clamp-2`)、`caption-caps`(10px/600 badge 标签)、`caption`(12px 时间戳)；§Shapes → `rounded.xl`(12px 卡片圆角) |
| **参考 HTML** | `kanban_board_painmanager/code.html` 第 215-228 行：默认卡片样式；第 242-253 行：`border-2 border-brand-mint` 彩色边框变体；第 267-278 行：`bg-brand-peach/10 border-2 border-brand-peach` peach 边框；第 312-319 行：`bg-brand-pink text-white` 推动中列深色底反白 |
| **shadcn/ui** | `Card`（映射 clay-card）、`Badge`（映射 `badge-pill` 10px 标签） |
| **来源** | [FR-F3 §5.3] |
| **依赖** | [FE] T06 |
| **并行** | 可与 [FE] T07、[FE] T09 同时执行 |

---

### [FE] T09 · ColumnHeader + EmptyState 组件

| 项 | 内容 |
|---|------|
| **输入** | T06 constants |
| **职责** | 列头（图标 + 名称 + 角标数字）+ 首次使用引导（全部六列为空时第一列显示引导文案） |
| **产出** | `frontend/components/kanban/kanban-column-header.tsx`, `kanban-empty-state.tsx` |
| **验证** | ColumnHeader 传入 count=3 → 显示角标 "3"；EmptyState 传入 showGuide=true → 显示"点击 📥 快速捕获 开始记录第一个痛点" |
| **来源** | [FR-F3 §5.3, §5.6, AC-F3-04] |
| **依赖** | T06 |
| **并行** | 可与 T08 同时执行 |

---

### [FE] T10 · KanbanColumn 组件

| 项 | 内容 |
|---|------|
| **输入** | T08 KanbanCard + T09 ColumnHeader/EmptyState + @dnd-kit/core (useDroppable) |
| **职责** | 单列：useDroppable 包裹 → 列头 → 卡片列表（map T08）→ 空占位 |
| **产出** | `frontend/components/kanban/kanban-column.tsx` |
| **验证** | 传入 3 张卡片 → 渲染列头 + 3 张卡片；传入 0 张 → 显示"拖拽卡片到此处"；列为 droppable 区域，拖拽卡片 hover 时蓝色高亮 |
| **来源** | [FR-F3 §5.2, §5.4, AC-F3-01,04] |
| **依赖** | T08, T09 |
| **并行** | — |

---

### [FE] T11 · KanbanBoard 组件

| 项 | 内容 |
|---|------|
| **输入** | T10 KanbanColumn + @dnd-kit/core (DndContext, pointerSensor, DragOverlay) |
| **职责** | 六列水平布局（CSS Flex + overflow-x:auto）+ DndContext 包裹 + 拖拽中 DragOverlay |
| **产出** | `frontend/components/kanban/kanban-board.tsx` |
| **验证** | 渲染六列，列宽等分屏幕；拖拽卡片 → DragOverlay 跟随鼠标半透明显示；水平滚动可用 |
| **来源** | [FR-F3 §5.2, §5.4, AC-F3-02,03] |
| **依赖** | T10 |
| **并行** | — |

**dnd-kit 配置**：
- `sensors`: pointerSensor（activationConstraint: distance: 5px 防误触）
- `onDragStart` → 设置 activeCard, activeColumn
- `onDragEnd` → 判断 over column → 调用 Provider.movePain()
- `onDragCancel` → 卡片回弹

---

### [FE] T12 · KanbanProvider

| 项 | 内容 |
|---|------|
| **输入** | T11 Board + T06 API + F1 useAuth |
| **职责** | 核心状态管理：加载全部痛点、按 status 分组、提供 movePain/selectPain/handlePainCreated 方法 |
| **产出** | `frontend/components/kanban/kanban-provider.tsx` |
| **验证** | 1) 解锁后自动 fetchPains 2) groupedPains 六组正确 3) movePain 更新 status 并调 API 4) setSelectedPainId 改变 selectedPainId |
| **来源** | [FR-F3 §3, §4.1, §5.5, AC-F3-01,06,08] |
| **依赖** | T11, F1 T11（useAuth） |
| **并行** | — |

**核心状态**：
```typescript
painPoints: PainPoint[]
groupedPains: Record<Status, PainPoint[]>  // useMemo 派生
selectedPainId: string | null
isLoading: boolean
```

---

### [FE] T13 · page.tsx + layout.tsx 整合

| 项 | 内容 |
|---|------|
| **输入** | T07 Sidebar + T12 KanbanProvider + F2 QuickCaptureProvider |
| **职责** | 替换 F2 的临时布局：layout 包裹 KanbanProvider，page 渲染 Sidebar + KanbanBoard + QuickCaptureModal（F2）+ 右侧 F5 占位 |
| **产出** | 更新 `frontend/app/layout.tsx`, `frontend/app/page.tsx` |
| **验证** | 解锁后 → 左侧 Sidebar → 中间六列看板 → 点击卡片 → selectedPainId 变化；侧边栏"📥"按钮可弹出 F2 编辑器 |
| **来源** | [FR-F3 §1.3, §5.1] |
| **依赖** | T07, T12, F2 T13（QuickCapture 可用） |
| **并行** | — |

---

### [FE] T14 · 乐观更新 + 30 秒一致性校验

| 项 | 内容 |
|---|------|
| **输入** | T12 KanbanProvider |
| **职责** | 1) F2 创建卡片后 → 乐观插入 recorded 列（监听 F2 事件）2) 拖拽后乐观移动卡片 3) 每 30 秒后台 fetchPains 对比 `updated_at` 静默修正 |
| **产出** | 更新 `kanban-provider.tsx`（useEffect 注册） |
| **验证** | F2 创建卡片 → 看板即时显示；拖拽后立即移到目标列；等 30 秒 → 后台静默拉取（console.log 确认） |
| **来源** | [FR-F3 §3 刷新策略, AC-F3-08] |
| **依赖** | T12, F2 T13 |
| **并行** | 可与 T15 同时执行 |

---

### [FE] T15 · 侧边栏折叠持久化

| 项 | 内容 |
|---|------|
| **输入** | T07 Sidebar |
| **职责** | 折叠状态写入 localStorage("sidebarCollapsed")，下次加载时读取并恢复 |
| **产出** | 更新 `sidebar.tsx` |
| **验证** | 折叠侧边栏 → 刷新页面 → 保持折叠态；展开 → 刷新 → 保持展开 |
| **来源** | [FR-F3 §5.1 默认状态] |
| **依赖** | T07 |
| **并行** | 可与 T14 同时执行 |

---

### [INT] T16 · 端到端验证

| 项 | 内容 |
|---|------|
| **输入** | T15 完整前端 + T05 后端 |
| **职责** | 按 AC 逐条手动测试 + 拖拽帧率检测 |
| **产出** | 测试通过/失败清单 + 性能数据 |
| **验证** | 全部 8 条 AC 通过（AC-F3-01~08）；拖拽帧率 ≥ 30fps（Chrome DevTools Performance） |
| **来源** | [FR-F3 §6 全部 AC, §8 NFR] |
| **依赖** | T05, T14, T15 |
| **并行** | — |

---

## 并行执行计划

```
第一波（[BE] ∥ [FE] 并行）
  [BE] T01 ∥ [FE] T06           ← Store 扩展（后端）∥ 常量+API（前端）

第二波（[BE] 串行，[FE] 组件并行）
  [BE] T02 → T03 → T04          ← 后端 Service→Handler→路由
  [FE] T07 ∥ [FE] T08 ∥ [FE] T09  ← Sidebar ∥ KanbanCard ∥ ColumnHeader

第三波（[BE] 收尾，[FE] 链式组装）
  [BE] T05                      ← 后端自测
  [FE] T10 → T11 → T12          ← Column → Board → Provider

第四波（[FE] 集成）
  [FE] T13                      ← page/layout 整合
  [FE] T14 ∥ [FE] T15          ← 乐观更新 ∥ 折叠持久化

第五波（联调）
  [INT] T16                     ← 端到端验证 + 性能检测
```

---

## 任务-验收矩阵

| 任务 | 标签 | 覆盖的 AC |
|------|:--:|----------|
| T01+T02+T03 | [BE] | AC-F3-01,02,06（数据加载、status 更新、ICE 排序） |
| T04 | [BE] | AC-F3-01~08（路由保护） |
| T05 | [BE] | AC-F3-01,02（后端独立验证） |
| T06 | [FE] | 基础设施 |
| T07 | [FE] | AC-F3-07（侧边栏入口，DESIGN.md §Colors + §Typography） |
| T08+T09 | [FE] | AC-F3-03,04（卡片渲染（六列品牌色映射）+ 空状态） |
| T10+T11 | [FE] | AC-F3-01,02,03,04（六列布局（brand 色列标识）+ 拖拽 + 回弹） |
| T12 | [FE] | AC-F3-01,06（数据加载 + ICE 排序） |
| T13 | [FE] | AC-F3-05,07,08（卡片点击 + 侧边栏集成 + 数据刷新） |
| T14 | [FE] | AC-F3-08（F2 创建后看板即时刷新） |
| T15 | [FE] | 侧边栏折叠持久化（UX 增强） |
| T16 | [INT] | 全部 8 条 AC（端到端 + 性能） |
