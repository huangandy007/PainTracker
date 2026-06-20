# 项目教训沉淀

每个 feature 收尾时人工追加 1-5 条，新的加在最顶部。不值得记的不记，宁可空一个 feature 也别凑数。

条目模板：

    ## <日期> · <type> · <feature 编号-名>
    **现象 / 决策**: 一句话讲清问题。
    **应对**: 下次怎么做。
    **应用范围**: 哪类 feature 该回看这条（可选）。

type 取值：pitfall（踩坑） / decision-rethink（决策反思） / pattern（可复用套路） /
  tool-quirk（工具怪癖） / ai-stuck（AI 卡点） / arch（架构教训）。

---

## 2026-06-20 · pitfall · 006-kanban-reorder-password

**现象 / 决策**: EnterWorktree 从 master HEAD 创建分支后，工作树的文件是旧版本。之前会话中手动修复的代码（pain-detail 手动保存、quick-capture handlePainCreated、sidebar 密码入口）在主 repo 已生效但在工作树中完全缺失，导致反复调试已修复的 bug。

**应对**: 创建 worktree 后第一步：`git diff master --stat` 确认工作树包含所有预期变更。对于跨会话的累积修复，优先 commit 到 master 再开 worktree，而不是在工作树中重做。

**应用范围**: 所有跨多轮对话的 feature，或依赖已有修复的新 feature。

## 2026-06-20 · tool-quirk · 006-kanban-reorder-password

**现象 / 决策**: `modernc.org/sqlite` 纯 Go 驱动对 FTS5 支持严重不完整——`LIKE` 中文不匹配、`INSTR` 完全无效、`content=` 外部内容表 + UPDATE 触发器直接损坏数据库（SQLITE_CORRUPT 267）。最终只能用 Go 侧 `strings.Contains` 做全文搜索。

**应对**: MVP 阶段避免使用 FTS5，用 `strings.Contains` + 全量加载过滤。数据量 ≤10k 时性能足够。如需真正的全文搜索，评估 CGO 版 `mattn/go-sqlite3` 或换用外部搜索引擎（Bleve/Meilisearch）。

**应用范围**: 任何涉及 SQLite 全文搜索或 FTS5 的 feature。

## 2026-06-20 · pitfall · 006-kanban-reorder-password

**现象 / 决策**: SQLite FTS5 表同时被触发器（`pain_points_ai`）和 Go 代码显式 INSERT 双重写入，导致同一 rowid 有两条 FTS 条目。后续 UPDATE 时索引损坏，数据库文件不可恢复。

**应对**: 使用 SQL 触发器管理索引时，绝对不要在应用代码中再次显式操作同一张 FTS 表。二选一：要么全靠触发器，要么全靠应用代码。

**应用范围**: 任何使用 SQLite 触发器 + FTS 的 feature。

## 2026-06-20 · pattern · 006-kanban-reorder-password

**现象 / 决策**: dnd-kit 列内排序 + 跨列拖拽共存在同一个 `DndContext` 下——列内卡片使用 `useSortable`（`SortableContext` + `verticalListSortingStrategy`），列容器使用 `useDroppable`。`onDragEnd` 通过 `over.id` 区分目标是列 ID（跨列移动）还是卡片 ID（列内重排/跨列插入）。

**应对**: 单 `DndContext` 混合 `useSortable` + `useDroppable` 是可行模式，不需要两个独立 Context。关键在 `onDragEnd` 中正确判断 `over.id` 类型。

**应用范围**: 任何需要同时支持列内排序和跨列拖拽的看板 feature。

## 2026-06-20 · ai-stuck · 006-kanban-reorder-password

**现象 / 决策**: Edit 工具在处理使用 Tab 缩进的 Go/TSX 文件时频繁失败（"String to replace not found"），即使从文件中精确复制了原文。原因：工具对 tab/space 的不可见差异高度敏感。

**应对**: 当 Edit 连续失败 2 次以上时，改用 `Read` + `Write` 重写整个文件。虽然步骤多但一次成功，总时间比反复调试 Edit 短。优先保留文件完整性，不做局部修改的执念。

**应用范围**: 所有 Go 文件（Tab 缩进）和大段替换的 TSX 文件。
