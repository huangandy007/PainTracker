# 项目教训沉淀

每个 feature 收尾时人工追加 1-5 条，新的加在最顶部。不值得记的不记，宁可空一个 feature 也别凑数。

条目模板：

## 2026-06-20 · decision-rethink · 006-kanban-reorder-password

**现象 / 决策**: MVP 阶段引入 FTS5 全文搜索是过早优化。`modernc.org/sqlite` 纯 Go 驱动对 FTS5 兼容性极差——`LIKE`/`INSTR` 对 Unicode 无效，`content=` 外部内容表 + UPDATE 触发器直接损坏数据库文件（SQLITE_CORRUPT 267）。最终回退到 Go 侧 `strings.Contains` 过滤，代码更简单且实际可用。

**应对**: 本地单用户 SQLite 项目在 ≤10k 数据量时，不要引入 FTS5。用 Go/Python/JS 侧内存过滤即可。真需要全文搜索时优先评估 CGO 版 `mattn/go-sqlite3` 而非纯 Go 版。

**应用范围**: 所有涉及搜索或 SQLite 高级特性的 feature。
**相关文件**: `backend/internal/db/sqlite.go`, `backend/internal/pain/store.go`

## 2026-06-20 · pitfall · 006-kanban-reorder-password

**现象 / 决策**: `EnterWorktree` 从 master HEAD 创建干净分支，但不携带之前会话中手动修改但已 commit 的文件。工作树中 `pain-detail-provider.tsx`、`quick-capture-provider.tsx`、`sidebar.tsx` 等均为旧版本，导致反复调试"已修复的 bug"——卡片详情无法输入、快速捕获不显示、修改密码入口缺失。从 git log 看两者指向同一 commit，但实际文件内容不同。

**应对**: 创建 worktree 后立即验证关键文件的预期内容：`grep -c "预期关键字" <文件>`。确认包含预期修改再开始工作。跨会话的累积修复优先 commit 到 master，再开 worktree。

**应用范围**: 工作树中开发的所有 feature。
**相关文件**: `frontend/components/pain-detail/pain-detail-provider.tsx`, `frontend/components/quick-capture/quick-capture-provider.tsx`, `frontend/components/sidebar/sidebar.tsx`

## 2026-06-20 · pattern · 006-kanban-reorder-password

**现象 / 决策**: fullstack-slice-testing 需要起真栈做接缝断言，但不需要重量级框架。用 bash 写了一份自包含集成测试脚本（`integration_test.sh`），验证契约真实性（JSON shape + HTTP status）和接缝粘合（error mapping + session 保持 + brute-force lock），无需额外依赖，一键可跑。配合 `set -euo pipefail` + `assert_contains` / `assert_not_contains` helper 即可覆盖局部前后端的 ②③ 缺口。

**应对**: 后续 fullstack-slice 补测时复用此模板：圈切片 → 起真栈 → curl 驱动 → bash 断言。复杂场景再引入 Playwright/gstack。

**应用范围**: 所有后端 REST + 前端 fetch 的 fullstack-slice 测试。
**相关文件**: `backend/tests/integration_test.sh`

## 2026-06-20 · ai-stuck · 006-kanban-reorder-password

**现象 / 决策**: 本 feature 开发中至少 15 次 Edit tool 失败（"String to replace not found"），全部发生在 Go（Tab 缩进）和大段 TSX 替换场景。每次失败后重试不同锚点字符串，平均消耗 2-5 分钟。根本原因是工具对 tab/space 不可见差异高度敏感，且文件在 Read→Edit 之间可能已被 linter 改写。

**应对**: Edit 连续失败 2 次 → 立即改用 Read + Write 全文件替换。多写 10 行代码比反复调试 Edit 快得多。Go 文件尤其优先用 Write。

**应用范围**: 所有需要修改的 Go 文件（Tab 缩进）和超过 5 行替换的 TSX 文件。

## 2026-06-20 · tool-quirk · 006-kanban-reorder-password

**现象 / 决策**: `git worktree remove` 在 Windows 上因文件锁（`Device or resource busy`）和残留工作树文件（`contains modified or untracked files`）反复失败。`--force` 也无效。此外，当 CWD 在 worktree 内部时，`git branch -d` 和 `git worktree remove` 均静默失败或报错。

**应对**: 删除 worktree 前先 `cd` 到主 repo 根目录。如果 `git worktree remove --force` 仍失败，手动 `rm -rf` 目录后 `git worktree prune`。Windows 上可能需要先 `taskkill` 占用 worktree 目录的进程。

**应用范围**: 工作树收尾流程。
**相关文件**: `.claude/worktrees/`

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
