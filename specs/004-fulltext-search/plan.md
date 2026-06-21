# F4 全文搜索 · 实现计划

> **基于**：specs/004-fulltext-search/spec.md v1.1-clarified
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
│   ├── cmd/server/
│   │   └── main.go                      # [修改] 注册 GET /api/pains/search
│   ├── internal/
│   │   ├── pain/
│   │   │   ├── handler.go               # [修改] 新增 SearchPains handler
│   │   │   ├── service.go               # [修改] 新增 Search 逻辑 + 高亮片段生成
│   │   │   ├── store.go                 # [修改] 新增 Search(query) FTS5 查询方法
│   │   │   └── model.go                 # [修改] 新增 SearchResult 类型（含 snippet）
│   │   └── db/
│   │       └── sqlite.go                # [修改] 确认 pain_points_fts 表及触发器存在
│   └── go.mod
│
├── frontend/
│   ├── components/
│   │   ├── sidebar/
│   │   │   └── sidebar-search-box.tsx    # [修改] F4 搜索逻辑：debounce + API调用 + 下拉面板
│   │   └── search/                      # ★ F4 新建：搜索功能模块
│   │       ├── search-results-panel.tsx  #   搜索结果下拉面板（~480px 浮层）
│   │       ├── search-result-item.tsx    #   单条搜索结果行（标题 + 片段高亮 + 列图标 + 部门标签）
│   │       └── search-provider.tsx       #   Context：关键词状态、debounce、结果列表、键盘导航
│   ├── lib/
│   │   └── pain/
│   │       ├── api.ts                   # [修改] 新增 searchPains(query)
│   │       └── types.ts                 # [修改] 新增 SearchResult 类型
│   └── package.json
```

### 文件职责明细

| 文件 | 单一职责 | 新建/修改 |
|------|---------|:--:|
| `backend/internal/pain/store.go` | 新增 `Search(query)` — FTS5 MATCH 查询 + snippet() 提取 | 修改 |
| `backend/internal/pain/service.go` | 新增 `Search(query)` — 参数校验（非空、长度限制） | 修改 |
| `backend/internal/pain/handler.go` | 新增 `GET /api/pains/search?q=` handler | 修改 |
| `backend/internal/pain/model.go` | 新增 `SearchResult` struct（含 snippet, rank） | 修改 |
| `frontend/lib/pain/api.ts` | 新增 `searchPains(q: string): Promise<SearchResult[]>` | 修改 |
| `frontend/lib/pain/types.ts` | 新增 `SearchResult` 类型 | 修改 |
| `frontend/components/search/search-provider.tsx` | 搜索状态管理：query, results, isOpen, debounce 300ms, 键盘导航 | 新建 |
| `frontend/components/search/search-results-panel.tsx` | 下拉面板容器（~480px），空结果/加载中/结果列表三态 | 新建 |
| `frontend/components/search/search-result-item.tsx` | 单条结果行：标题高亮 + 片段高亮 + 列图标 + 部门标签 | 新建 |
| `frontend/components/sidebar/sidebar-search-box.tsx` | [修改] 接入 SearchProvider，输入事件 → setQuery，Ctrl+K 监听 | 修改 |

---

## 2. 数据流向

```mermaid
sequenceDiagram
    participant U as 用户
    participant Box as SearchBox (F3 Sidebar)
    participant SP as SearchProvider
    participant Panel as SearchResultsPanel
    participant API as pain/api.ts
    participant BE as Go /api/pains/search
    participant FTS as SQLite FTS5
    participant F3 as KanbanProvider
    participant F5 as F5 详情面板

    U->>Box: 输入"数据口径" / Ctrl+K
    Box->>SP: setQuery("数据口径")
    SP->>SP: 重置 300ms debounce timer

    Note over SP: 300ms 无新输入

    SP->>API: searchPains("数据口径")
    API->>BE: GET /api/pains/search?q=数据口径
    BE->>FTS: SELECT *, snippet(pain_points_fts, '<mark>', '</mark>', '...', -1, 40) FROM pain_points_fts WHERE pain_points_fts MATCH '数据口径' ORDER BY rank LIMIT 10
    FTS-->>BE: [{ id, title, description, ..., snippet: "...<mark>数据口径</mark>..." }]
    BE-->>API: SearchResult[]
    API-->>SP: results

    SP->>Panel: 渲染下拉面板（若 results > 0）
    Panel->>U: 显示 ≤10 条结果

    U->>Panel: 点击某条结果
    Panel->>SP: selectResult(painId)
    SP->>SP: setQuery("") + closePanel()
    SP->>F3: setSelectedPainId(painId)
    F3->>F3: scrollToCard(painId) + 高亮闪烁
    F3->>F5: 打开详情面板
```

---

## 3. 依赖清单

### 3.1 已复用

| 依赖 | 提供方 | 用途 |
|------|:--:|------|
| `useAuth().isUnlocked` | F1 | 搜索框激活条件 |
| shadcn/ui (Input, ScrollArea) | F1 | 搜索框 + 面板滚动 |
| lucide-react (Search, X, Loader2) | F1 | 图标 |
| sonner (Toast) | F1 | 错误通知 |
| F3 Sidebar slot | F3 | 搜索框渲染位置 |
| `KanbanProvider.setSelectedPainId` | F3 | 结果点击 → 定位卡片 |
| `lib/pain/types.ts` | F2 | PainPoint 基础类型 |

### 3.2 F4 新增

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| `@radix-ui/react-popover` | 最新 | 下拉面板浮层定位 | MIT |
| (无后端新增依赖) | — | FTS5 是 SQLite 内置功能，Go 标准库 `database/sql` 已支持 | — |

### 3.3 中文分词方案对比

| 方案 | 召回率 | 复杂度 | 依赖 | MVP 选择 |
|------|:--:|:--:|------|:--:|
| A: `unicode61` tokenizer（FTS5 内置） | 低（逐字索引，搜"数据口径"可召回"大数据口径"但也可召回无关结果） | 零 | 无 | ✅ **选 A** |
| B: `gojieba` 分词 + 写入 content 列 | 中（jieba 分词后空格拼接写入 FTS5） | 中 | CGO jieba 库 | ❌ Phase 2 |
| C: `gojieba` 自定义 tokenizer | 高（FTS5 自定义分词器 + jieba） | 高 | CGO + FTS5 扩展 | ❌ 过度工程 |

> **决策**：MVP 用方案 A（unicode61）。1000 条痛点 × 平均 200 汉字 = 20 万字符，unicode61 逐字索引 + SQLite FTS5 + localhost 查询 < 50ms，性能满足 500ms 约束。召回率不足时（实际使用发现漏搜），Phase 2 升级到方案 B。

---

## 4. 与现有系统的集成点

### 4.1 F4 提供给其他 Feature 的接口

```typescript
// SearchProvider Context
interface SearchContextValue {
  query: string;
  setQuery: (q: string) => void;
  results: SearchResult[];
  isSearching: boolean;
  isOpen: boolean;
  selectedIndex: number;          // 键盘导航当前焦点
  selectResult: (painId: string) => void;
}
```

### 4.2 F4 与 F3 的耦合点

| 耦合 | 说明 | 解耦方式 |
|------|------|---------|
| 搜索框渲染在 F3 侧边栏 | `sidebar-search-box.tsx` 是 F3 的组件 | F4 的 SearchProvider 是独立的——F3 的组件消费 F4 的 Context |
| 结果点击 → F3 scrollToCard | `setSelectedPainId` 是 F3 的 API | F4 不直接调用 scroll——仅设置 selectedPainId，F3 内部的 useEffect 响应 |
| 结果点击 → F5 打开 | F5 监听 `selectedPainId` 变化 | F4 不直接调用 F5——遵循 F3→F5 的契约 |

### 4.3 pain_points_fts 触发器（确保 F2/F5 写入时 FTS 索引同步）

```sql
-- 创建时同步（F2 已建表，确认触发器存在）
CREATE TRIGGER IF NOT EXISTS pain_points_ai AFTER INSERT ON pain_points BEGIN
    INSERT INTO pain_points_fts(rowid, title, description, tags)
    VALUES (new.rowid, new.title, new.description, new.tags);
END;

-- 更新时同步
CREATE TRIGGER IF NOT EXISTS pain_points_au AFTER UPDATE ON pain_points BEGIN
    UPDATE pain_points_fts
    SET title = new.title, description = new.description, tags = new.tags
    WHERE rowid = old.rowid;
END;
```

---

## 5. 风险点清单

| # | 风险 | 严重度 | 缓解方案 |
|---|------|:--:|------|
| R1 | **unicode61 中文召回率低**："数据口径"逐字匹配 → 可能返回大量噪音（标题含"数""据""口""径"任意字的都召回），用户看到不相关结果 | 🟡 | FTS5 MATCH 语法默认 AND 逻辑（所有字符都要出现），噪音可控。若实际体验差 → Phase 2 引入 jieba 分词 |
| R2 | **FTS5 表与 pain_points 表不同步**：F2 创建卡片时 INSERT pain_points → 触发器 INSERT pain_points_fts。若触发器未创建/被删除，搜索返回零结果 | 🟡 | F4 的 plan 中在 `db/sqlite.go` Migrate() 里用 `CREATE TRIGGER IF NOT EXISTS` 确保触发器存在。搜索 API 返回前检查 `(SELECT COUNT(*) FROM pain_points_fts) >= (SELECT COUNT(*) FROM pain_points)`，不一致时自动重建 FTS 索引 |
| R3 | **搜索结果高亮破坏 HTML 安全**：`snippet()` 返回的 `<mark>` 标签在 React 中需要 `dangerouslySetInnerHTML` | 🟡 | 后端返回 snippet 时不使用 HTML 标签，改用特殊分隔符 `\x00...\x00`。前端 split + React 组件渲染 `<mark>`，避免 XSS |
| R4 | **搜索 API 无认证风险**：`GET /api/pains/search` 未挂 auth 中间件 → 任何人可搜 | 🟢 | 挂 F1 的 `auth.RequireUnlock` 中间件，与其他 `/api/pains` 路由一致 |

---

## 6. 前端设计实现（DESIGN.md 注入）

> **视觉真理来源**：`DESIGN.md`（项目根目录）
> **视觉参考样本**：`design-reference/stitch-export/stitch_colorful_design_system_web_gui/search_results_painmanager/code.html`

### 6.1 组件-设计系统映射

| # | 前端组件 | DESIGN.md 章节 | 使用的 token | shadcn/ui 基底 | 参考样本 |
|---|---------|---------------|-------------|---------------|---------|
| 1 | **SearchBox**（搜索框） | §Components → `text-input` 变体（`rounded-full` pill 形状）、§Components → `text-input-focused`（聚焦 ring） | `colors.surface-container-low`, `colors.outline-variant`, `colors.brand-peach`（focus ring）, `typography.body-md`, `rounded.pill` | `Input` | `kanban_board_painmanager/code.html` 第 170 行（TopAppBar 中的搜索框） |
| 2 | **SearchResultsPanel**（下拉面板） | §Cards → `surface-card`（浮层背景）、§Elevation → Level 2 Overlays（`shadow-2xl`）、§Layout（~480px 宽） | `colors.surface`, `colors.outline-variant`, `colors.primary`, `colors.muted`, `typography.body-md`, `spacing.md`, `rounded.lg` | `Popover`（@radix-ui） | `search_results_painmanager/code.html` 全文（搜索页布局） |
| 3 | **SearchResultItem**（单条结果行） | §Typography → `title-lg`(18px 标题)、`body-md`(14px 片段)、`caption`(12px 元信息)；§Colors → 六列品牌色（列图标 + 部门标签） | `typography.title-lg`, `typography.body-md`, `typography.caption`, `colors.brand-pink/mint/peach/ochre/lavender/primary`（列图标色）, `colors.muted`（片段文字） | —（自定义行组件） | `search_results_painmanager/code.html`：结果行 = 标题 + 高亮片段 + 列图标 + 部门 Badge |
| 4 | **匹配高亮**（`<mark>` 标签） | §Colors → `brand-peach`（高亮背景色，非 token 决策，使用 DESIGN.md 暖色系） | 黄色/暖色背景 + 加粗 | —（CSS `mark` 元素样式） | — |

### 6.2 搜索框样式（嵌入 F3 侧边栏）

搜索框位于 F3 侧边栏，两种视觉状态：

| 状态 | 样式 | DESIGN.md 依据 |
|------|------|---------------|
| 默认态 | `bg-surface-container-low border border-outline-variant rounded-full`（pill 形状） | §Components → `text-input`（底色 + 边框），但使用 `rounded.pill` 替代 `rounded.md` |
| 聚焦态 | `ring-2 ring-brand-peach/50` 暖色聚焦环 | §Colors → `brand-peach`（与系统其他聚焦态一致） |
| 加载中 | 搜索框右侧旋转 Loader2 图标 | — |

### 6.3 搜索结果面板

下拉浮层（~480px 宽），使用 `@radix-ui/react-popover` 定位在搜索框正下方：

| 状态 | 展示 | DESIGN.md 依据 |
|------|------|---------------|
| 加载中 | 骨架屏（skeleton lines） | §Typography → `body-md` 高度模拟 |
| 有结果 | ≤10 条 SearchResultItem | §Cards → `surface-card` 浮层 + §Elevation → Level 2 |
| 无结果 | "没有找到相关痛点" + 建议换词 | §Typography → `body-md` + `colors.muted` |
| 点击面板外 | 面板关闭 | — |

### 6.4 未改动内容

本 plan 的以下章节完全保留：§1-§5（文件结构、数据流、依赖清单、集成点、风险清单）。

---

## 7. 未决事项

| # | 事项 | 解决阶段 |
|---|------|:--:|
| OQ-F4-P1 | 中文分词方案——已决策 MVP 用 unicode61（本节 §3.3） | 已关闭 |
