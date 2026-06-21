# F4 全文搜索 · 任务拆分

> **基于**：specs/004-fulltext-search/spec.md v1.1 + plan.md v1.0
> **版本**：v1.1-design-injected
> **状态**：待实现（DESIGN.md 已注入）
> **总任务数**：13
> **标签**：[FE]=8, [BE]=4, [INT]=1

---

## 任务总览

```
A组（后端 Go）                      B组（前端 Next.js）
─────────────────                   ─────────────────────
T01 pain Store + FTS 触发器          T05 pain API + types 扩展
  └─ T02 Service 层                   T06 SearchProvider
       └─ T03 Handler 层                   ├─ T07 SearchResultItem
            └─ T04 后端自测                 ├─ T08 SearchResultsPanel
                                            └─ T09 SearchBox 集成
                                                 └─ T10 键盘导航
                                                      └─ T11 F3+F5 导航集成
                                                           └─ T12 快捷键 Ctrl+K
                                                                └─ T13 端到端验证
```

---

## A组：后端（Go）

### [BE] T01 · pain Store FTS5 搜索 + 触发器确认

| 项 | 内容 |
|---|------|
| **输入** | F2 `pain/store.go` + F2 `db/sqlite.go` |
| **职责** | 新增 `Search(query)` 方法（FTS5 MATCH + snippet）；确认 FTS 触发器在 Migrate() 中存在 |
| **产出** | 更新 `backend/internal/pain/store.go`，更新 `backend/internal/db/sqlite.go` |
| **验证** | 插入测试数据 → `Search("数据口径")` 返回匹配结果含 snippet；`Search("xyzabc")` 返回空数组 |
| **来源** | [FR-F4 §5.2, §5.3, plan §4.3] |
| **依赖** | F2 T01（pain_points 表已存在） |
| **并行** | 可与 T05 同时执行 |

**SQL**：
```sql
SELECT p.*, snippet(pain_points_fts, 4, '»', '«', '...', 40) AS snippet
FROM pain_points_fts
JOIN pain_points p ON p.rowid = pain_points_fts.rowid
WHERE pain_points_fts MATCH ?
ORDER BY rank
LIMIT 10
```

> 注：snippet 分隔符用 `»` `«`（非 HTML 标签），前端 split 后 `<mark>` 包裹，避免 XSS。

---

### [BE] T02 · pain Service 搜索逻辑

| 项 | 内容 |
|---|------|
| **输入** | T01 Store |
| **职责** | 搜索参数校验：关键词非空、trim、长度 ≤ 200；调用 Store.Search() |
| **产出** | 更新 `backend/internal/pain/service.go` |
| **验证** | 空字符串 → error；有效关键词 → 调用 Store 并返回结果 |
| **来源** | [FR-F4 §5.1-5.2, AC-F4-03] |
| **依赖** | T01 |
| **并行** | — |

---

### [BE] T03 · pain Handler 搜索端点

| 项 | 内容 |
|---|------|
| **输入** | T02 Service |
| **职责** | `GET /api/pains/search?q=关键词` → 调用 Service → 返回 JSON |
| **产出** | 更新 `backend/internal/pain/handler.go` |
| **验证** | `curl "localhost:57080/api/pains/search?q=数据口径"` → 200 + JSON 数组含 snippet |
| **来源** | [FR-F4 §5, AC-F4-01,02] |
| **依赖** | T02 |
| **并行** | — |

---

### [BE] T04 · 后端自测 + FTS 索引一致性检查

| 项 | 内容 |
|---|------|
| **输入** | T03 + T01 FTS 触发器 |
| **职责** | curl 覆盖搜索/空搜索/特殊字符/无结果；验证 FTS 索引与 pain_points 表行数一致 |
| **产出** | 测试通过清单 |
| **验证** | 全部 4 个场景通过；新增卡片后 FTS 自动索引 |
| **来源** | [FR-F4 AC-F4-01,02,03, §7] |
| **依赖** | T03 |
| **并行** | 可与 B 组全部任务并行 |

---

## B组：前端（Next.js 15）

### [FE] T05 · pain API + types 搜索扩展

| 项 | 内容 |
|---|------|
| **输入** | F2 `lib/pain/api.ts`, `lib/pain/types.ts` |
| **职责** | 新增 `searchPains(q)` 函数 + `SearchResult` 类型 |
| **产出** | 更新 `frontend/lib/pain/api.ts`, `frontend/lib/pain/types.ts` |
| **验证** | TypeScript 编译通过；`SearchResult` 含 id, title, department, status, severity, snippet 字段 |
| **来源** | [FR-F4 §5.3] |
| **依赖** | F2 T07 |
| **并行** | 可与 T01 同时执行 |

---

### [FE] T06 · SearchProvider

| 项 | 内容 |
|---|------|
| **输入** | T05 API + types |
| **职责** | 搜索状态 Context：query, results, isOpen, isSearching, debounce 300ms, selectResult() |
| **产出** | `frontend/components/search/search-provider.tsx` |
| **验证** | 1) setQuery → 300ms 后调用 API 2) 快速连续输入 → 只最后一次触发 API 3) results 更新后 isSearching=false |
| **来源** | [FR-F4 §5.2, §7 debounce] |
| **依赖** | T05 |
| **并行** | — |

**核心逻辑**：
```typescript
useEffect(() => {
  if (!query.trim()) { setResults([]); setIsOpen(false); return; }
  const timer = setTimeout(async () => {
    setIsSearching(true);
    const r = await searchPains(query);
    setResults(r);
    setIsOpen(true);
    setIsSearching(false);
  }, 300);
  return () => clearTimeout(timer);
}, [query]);
```

---

### [FE] T07 · SearchResultItem 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T05 SearchResult 类型 + lucide-react 列图标 |
| **职责** | 单条结果行：标题（`»关键词«` → `<mark>` 高亮）、片段（1 行截断 + `<mark>` 高亮）、列图标（对应六列 brand 色圆点）、部门 Badge |
| **产出** | `frontend/components/search/search-result-item.tsx` |
| **验证** | 传入 SearchResult → 渲染标题+片段+列图标+部门标签；`»关键词«` 分隔符正确渲染为黄色 `<mark>` 高亮 |
| **DESIGN.md** | §Typography → `title-lg`(标题 18px/600)、`body-md`(片段 14px/400)、`caption`(元信息 12px)；§Colors → 六列 brand 色（列图标圆点）+ `muted`（片段文字） |
| **参考 HTML** | `search_results_painmanager/code.html`：结果行结构 = 标题 + 匹配片段 + 列图标 + 部门 Badge |
| **shadcn/ui** | `Badge`（部门标签） |
| **来源** | [FR-F4 §5.3, §5.5] |
| **依赖** | [FE] T05 |
| **并行** | 可与 [FE] T08 同时执行 |

---

### [FE] T08 · SearchResultsPanel 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T06 Provider + [FE] T07 Item + @radix-ui/react-popover |
| **职责** | 下拉浮层（~480px，Popover 定位在搜索框下方）：三态——加载骨架屏 / 结果列表（≤10 条可滚动）/ 空结果提示 |
| **产出** | `frontend/components/search/search-results-panel.tsx` |
| **验证** | 1) results=[] → "没有找到相关痛点"（`colors.muted`）2) isSearching → 骨架屏 3) results>0 → 渲染 SearchResultItem 4) 点击面板外 → 关闭 |
| **DESIGN.md** | §Cards → `surface-card`（浮层背景 `colors.surface`）、§Elevation → Level 2 Overlays（`shadow-2xl`）、§Typography → `body-md`（空结果文字 `colors.muted`）、§Spacing → `md`（内边距）、§Shapes → `rounded.lg`（面板圆角） |
| **参考 HTML** | `search_results_painmanager/code.html`（全文）：搜索页整体布局。面板样式参考 `kanban_board_painmanager/code.html` 中浮层卡片（`clay-card` + `shadow-2xl` + `rounded-2xl`） |
| **shadcn/ui** | `ScrollArea`（结果列表滚动）、`Popover`（@radix-ui 浮层定位） |
| **来源** | [FR-F4 §5.3, AC-F4-02] |
| **依赖** | [FE] T06, [FE] T07 |
| **并行** | — |

---

### [FE] T09 · SearchBox 集成到 F3 侧边栏

| 项 | 内容 |
|---|------|
| **输入** | T06 Provider + F3 `sidebar-search-box.tsx` |
| **职责** | 在 F3 的搜索框组件中包裹 SearchProvider，输入事件 → setQuery，显示清除按钮 + 加载指示器 |
| **产出** | 更新 `frontend/components/sidebar/sidebar-search-box.tsx` |
| **验证** | 输入关键词 → 面板出现；清除按钮 → 清空+关闭面板；加载中 → 旋转图标 |
| **来源** | [FR-F4 §5.1, AC-F4-03,06] |
| **依赖** | T06, F3 T07（Sidebar 组件已存在） |
| **并行** | — |

---

### [FE] T10 · 键盘导航（↑↓ Enter）

| 项 | 内容 |
|---|------|
| **输入** | T06 Provider + T08 Panel |
| **职责** | 搜索结果中 ↑↓ 移动焦点、Enter 选中、Esc 关闭 |
| **产出** | 更新 `search-provider.tsx`（selectedIndex 状态 + onKeyDown handler） |
| **验证** | ↓ → 焦点下移；↑ → 焦点上移；超出范围 → 循环/停止；Enter → 调用 selectResult |
| **来源** | [FR-F4 §5.4] |
| **依赖** | T06, T08 |
| **并行** | 可与 T11 同时执行 |

---

### [FE] T11 · 搜索结果 → F3 定位 + F5 打开

| 项 | 内容 |
|---|------|
| **输入** | T06 Provider + F3 `KanbanProvider.setSelectedPainId` + F5 占位 |
| **职责** | selectResult() → ① 设置 F3 selectedPainId → F3 scrollToCard + 高亮 ② F5 打开详情面板 |
| **产出** | 更新 `search-provider.tsx`（selectResult 实现） |
| **验证** | 点击搜索结果 → 看板滚动到对应卡片 + 卡片闪烁高亮；F5 未实现时 → Toast "详情面板即将推出" |
| **来源** | [FR-F4 §5.4, AC-F4-04] |
| **依赖** | T06, F3 T12（KanbanProvider 已就绪） |
| **并行** | 可与 T10 同时执行 |

---

### [FE] T12 · 快捷键 Ctrl+K

| 项 | 内容 |
|---|------|
| **输入** | T09 SearchBox |
| **职责** | 全局监听 Ctrl+K → 聚焦搜索框 |
| **产出** | 更新 `sidebar-search-box.tsx`（useEffect + keydown listener） |
| **验证** | 看板区域按 Ctrl+K → 搜索框获焦；搜索框已聚焦时 Ctrl+K → 不重复触发 |
| **来源** | [FR-F4 §5.1, AC-F4-05] |
| **依赖** | T09 |
| **并行** | — |

---

### [INT] T13 · 端到端验证

| 项 | 内容 |
|---|------|
| **输入** | T12 完整前端 + T04 后端 |
| **职责** | 按 AC 逐条手动测试 + 性能检测 |
| **产出** | 测试通过/失败清单 + 搜索延迟数据 |
| **验证** | 全部 6 条 AC 通过（AC-F4-01~06）；100 条数据搜索 ≤ 500ms |
| **来源** | [FR-F4 §6 全部 AC, §8 NFR] |
| **依赖** | T04, T12 |
| **并行** | — |

---

## 并行执行计划

```
第一波（[BE] ∥ [FE] 并行）
  [BE] T01 ∥ [FE] T05           ← Store FTS5（后端）∥ API+types（前端）

第二波（[BE] 串行，[FE] 分支并行）
  [BE] T02 → T03 → T04          ← 后端 Service→Handler→自测
  [FE] T06 → {[FE] T07 ∥ [FE] T08}  ← Provider → Item ∥ Panel

第三波（[FE] 集成）
  [FE] T09                      ← SearchBox 集成
  [FE] T10 ∥ [FE] T11          ← 键盘导航 ∥ F3/F5 导航

第四波（收尾）
  [FE] T12 → [INT] T13          ← 快捷键 → 端到端验证
```

---

## 任务-验收矩阵

| 任务 | 标签 | 覆盖的 AC |
|------|:--:|----------|
| T01+T02+T03 | [BE] | AC-F4-01,02,03（搜索/无结果/空搜索） |
| T04 | [BE] | AC-F4-01,02,03（后端独立验证） |
| T05 | [FE] | 基础设施 |
| T06 | [FE] | AC-F4-01,02,03（debounce + 状态管理） |
| T07 | [FE] | AC-F4-01（结果行渲染 + 高亮，DESIGN.md §Typography + §Colors） |
| T08 | [FE] | AC-F4-01,02（面板浮层，DESIGN.md §Cards + §Elevation） |
| T09 | [FE] | AC-F4-03,06（搜索框 pill 样式 + Esc，DESIGN.md §text-input） |
| T10+T11 | [FE] | AC-F4-04（键盘导航 + 结果点击 → F3 定位 + F5 打开） |
| T12 | [FE] | AC-F4-05（Ctrl+K） |
| T13 | [INT] | 全部 6 条 AC（端到端 + 性能） |
