<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
@specs/008-tag-management/plan.md
<!-- SPECKIT END -->

## 1. 项目 WHAT

痛点梳理工具——**纯本地、单用户**跨部门痛点管理系统。六列看板
（待收集→已记录→分析中→方案中→推动中→已解决）为核心交互，提供秒级快速捕获、
中文全文搜索、ICE 优先级排序、SM-2 回顾提醒。填补"问题追踪的结构化"与
"知识思考的非结构化"之间的工具空白。
> @specs/prd.md §2.1, §5.1

## 2. 项目 WHY

3 个月积累 ≥50 条结构化痛点（≥3 个部门），推动解决 ≥5 个高优先级跨部门痛点。
从想法到开始录入 ≤2 秒，每周 ≥3 天活跃。验证"看板 + Daily Notes 融合"
个人痛点管理方法论的有效性。
> @specs/prd.md §2.2, §10.1

## 3. 工作流 HOW

### 3.1 启动 feature
`/speckit.specify → /speckit.plan → /speckit.tasks → /speckit.implement`
每个 plan.md 必须含 "Constitution Compliance" 自查段。
> @.specify/memory/constitution.md Governance

### 3.2 Task 启动前必读

| 文件 | 场景 |
|------|------|
| @.specify/memory/constitution.md | 每个 task——检查原则冲突 |
| @specs/design-reference/.../DESIGN.md | [FE] task——取 token，禁 inline hex |
| 对应 feature 的 spec.md + plan.md | 每个 task——理解 WHAT + HOW |
| `specs/design-reference/stitch-export/<page>/code.html` | [FE] + UI——参考布局 |

### 3.3 测试纪律
- 后端：`go test ./...`（每个 [BE] task 验证步骤必须包含）
- 前端：先写重现问题的测试再修代码；@superpowers:test-driven-development
- [INT]：按 AC 逐条手动验证

### 3.4 Feature 完成动作
1. [INT] 联调通过（按 AC） 2. `go test ./...` 全绿 3. Constitution Compliance 自查
4. @superpowers:finishing-a-development-branch

### 3.5 节奏铁律
- 每 task 一个验证点，不等整条 feature 完成再验证
- A([BE]) ∥ B([FE])：无依赖并行
- [FE] 产出必须引用 DESIGN.md token（§Colors / §Typography / §Spacing）

## 4. 技术栈

⚠️ 项目尚无代码（`package.json` / `go.mod` 不存在）。以下来自架构基线决策文档：

| 层 | 选型 | 备注 |
|----|------|------|
| 后端语言 | Go | module: `paintracker` |
| HTTP | Echo v4 | `github.com/labstack/echo/v4` |
| 数据库 | SQLite | `modernc.org/sqlite`（纯 Go 无 CGO） |
| 全文搜索 | FTS5 | SQLite 内置 |
| 加密 | bcrypt cost≥10 + SQLCipher AES-256 | MVP 先用明文 SQLite，加密 Phase 1 末尾 |
| Markdown | goldmark | Go 侧解析 + `.md` 文件双写 |
| 前端框架 | Next.js 15 + React 19 | App Router |
| 样式 | Tailwind CSS | token 扩展自 DESIGN.md |
| 组件库 | shadcn/ui | copy-paste 模式，源码在项目内 |
| 拖拽 | dnd-kit (MIT) | 非 react-beautiful-dnd（已废弃） |
| 图标 | lucide-react | 替代 Material Symbols |
| Toast | sonner | |
| Phase 2-4 | Tauri 2.x / Ollama / ChromaDB | 桌面打包 + 本地 AI RAG |
> @specs/research/06-架构基线决策.md §2 复用矩阵

技术选型理由见 @specs/research/06-架构基线决策.md。M1 启动 `go mod init` / `npm init` 后，
运行 `/init` 自动从 lock 文件同步真实依赖版本到此表。

## 5. 命令清单

⚠️ 从 tasks.md 提取（项目尚无 package.json）。M1 代码初始化后生效：

```bash
# 后端
cd backend && go run ./cmd/server/       # 启动 API（:57080）
cd backend && go test ./...               # 全部测试
cd backend && go build ./...              # 编译检查

# 前端
cd frontend && npm run dev                # 开发服务器（:3000）
npx shadcn@latest add button input card   # 添加 shadcn/ui 组件
```
> tasks.md [BE] T01/T06 + [FE] T08

## 6. 项目宪法

@.specify/memory/constitution.md（v1.0.0, 10 条原则）

NON-NEGOTIABLE 三条：
- **I. 本地优先** — 数据不上传远程
- **III. 无协作/云端/社交** — 永远不做
- **X. 密码安全** — bcrypt + 暴力锁定 + 持久化

每个 plan.md 逐条自查 Compliance，违反原则须在 spec.md Open Questions 获批。

## 7. 视觉规范

真理来源：@specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/clay_inspired_pain_management/DESIGN.md
（token: 颜色30+/字体12级/间距8级/圆角6级/组件23个）。**YOU MUST** 引用 token，禁止内联 hex/字号/间距。

参考页面（`code.html` + `screen.png`）：login_painmanager(F1) / kanban_board_painmanager(F3)
/ card_details_painmanager(F5) / search_results_painmanager(F4) / painmanager_cn_1~4(中文补充)。
实现 UI 前先读对应 `code.html`。
> @.specify/memory/constitution.md §IV, §V

## 8. Anti-Patterns

| # | 禁止 | 理由 |
|----|------|------|
| 1 | 内联 hex/字号/间距 | 必须走 DESIGN.md token（Constitution §IV） |
| 2 | 协作/@提及/权限/审批流/云端同步 | 永远不做（Constitution §I/§III） |
| 3 | 为一次性代码建抽象层 | Karpathy §2 Simplicity First |
| 4 | 修 bug 时顺手改相邻代码/注释/格式 | Karpathy §3 Surgical Changes |
| 5 | heavy shadow/3D/动画过场 | DESIGN.md Do's and Don'ts |
| 6 | 中英混杂 UI | 全部用户可见文案必须中文（Constitution §II） |
| 7 | 不读 spec.md 直接写代码 | 先理解 WHAT/WHY 再动手 |

## 9. Behavioral Guidelines (Karpathy-Inspired)

以下 4 条原则适用于全项目所有 task 实现期，目的是减少 AI 编码的常见失误。
**Tradeoff:** bias toward caution over speed. For trivial tasks, use judgment.

### 9.1 Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 9.2 Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 9.3 Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.
- Every changed line should trace directly to the user's request.

### 9.4 Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
```
Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**Working if:** fewer unnecessary diffs, fewer rewrites from overcomplication, clarifying questions before mistakes.

## 10. 关键文件导航

| 文件 | 何时读 | 内容 |
|------|--------|------|
| `specs/prd.md` | 新 feature 前 | 业务 WHAT/WHY，10 功能定义 |
| `.specify/memory/constitution.md` | 每个 task 前 | 10 条宪法原则 |
| `specs/research/06-架构基线决策.md` | 选型争议时 | 辩论记录 + 复用矩阵 |
| `specs/design-reference/.../DESIGN.md` | [FE] task 前 | 全部视觉 token |
| `specs/design-reference/stitch-export/<page>/code.html` | [FE] + UI | Tailwind 参考原型 |
| `specs/<NNN>-<feature>/spec.md` | 该 feature task 前 | 功能规约 + AC |
| `specs/<NNN>-<feature>/plan.md` | 该 feature task 前 | 技术方案 + Compliance |
| `specs/<NNN>-<feature>/tasks.md` | 实现期 | 任务拆分 + 验收矩阵 |

## 11. LEARNINGS 自动加载

@LEARNINGS.md

每次会话开始，先吸收下方教训沉淀；实现新 feature 时若命中相关 type / 应用范围，主动避坑并明示"本次绕开 LEARNINGS 第 N 条"。
