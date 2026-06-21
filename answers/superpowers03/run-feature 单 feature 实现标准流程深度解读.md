# run-feature · 单 feature 实现标准流程——深度解读

> **源文件**：`.claude/skills/run-feature/SKILL.md`（78 行）  
> **解读日期**：2026-06-19  
> **解读维度**：定位与触发条件 / 输入与输出 / 执行流程 / 依赖与前置条件 / 配置与扩展点 / 与其他 skill 的协作关系 / 边界条件与错误处理 / 设计哲学

---

## 目录

1. [定位与触发条件](#1-定位与触发条件)
2. [输入与输出](#2-输入与输出)
3. [执行流程](#3-执行流程)
4. [依赖与前置条件](#4-依赖与前置条件)
5. [配置与扩展点](#5-配置与扩展点)
6. [与其他 skill 的协作关系](#6-与其他-skill-的协作关系)
7. [边界条件与错误处理](#7-边界条件与错误处理)
8. [设计哲学](#8-设计哲学)

---

## 1. 定位与触发条件

### 1.1 一句话定位

`run-feature` 是 **spec-kit 工作流中"编码实现阶段"的总调度器**——它不写任何 spec/plan/tasks，也不替代 TDD 或 code review，而是把从 "tasks.md 就绪" 到 "feature 合入主分支" 的全部执行步骤编排成一个 **不可跳过、不可打乱顺序、跑完停下等审** 的串行流水线。

### 1.2 在 spec-kit 全流程中的位置

```
/speckit.specify  →  /speckit.plan  →  /speckit.tasks  →  ★ run-feature ★  →  下一个 feature
                                                              ↑
                                                         本 skill 的职责边界
```

它只负责 **tasks.md 生成之后、feature 合入之前** 这一段的执行纪律。它不替代 spec-kit 的 `speckit-implement`——后者是泛用执行器，本 skill 在其基础上叠加了三层项目级约束：worktree 隔离、宪法合规审查、结构化缺陷扫描。

### 1.3 触发条件（自然语言 + 斜杠命令）

| 触发方式 | 示例 |
|---------|------|
| 指定 feature 编号 | 「实现 003」「跑 003-kanban-board」「开发 005」 |
| 泛指"下一个" | 「继续下一个 feature」「把下一个 feature 做了」 |
| 点名工具 | 「用 run-feature 把 F3 跑了」 |
| 斜杠命令 | `/run-feature 003-kanban-board` |
| 流程化表述 | 「按这个流程做 004」「按 tasks.md 实现」 |

**不触发的情况**（skill 明确写了"不要用于"）：

| 不触发场景 | 理由 |
|-----------|------|
| 项目脚手架初始化（如 `go mod init`、`npm init`） | 这是 M1/Phase 0/bootstap，不是 feature 实现 |
| 撰写 spec/plan/tasks | 那是 spec-kit 的工作，run-feature 的输入 |
| 跨多个 feature 并发 | 违反"一次一个"的铁律 |

### 1.4 与相似 skill 的区别

| 维度 | run-feature | speckit-implement | superpowers:executing-plans |
|------|------------|-------------------|---------------------------|
| worktree 隔离 | ✅ 强制（Step 1） | ❌ | ❌ |
| 读项目宪法 | ✅ 强制（Step 2 ①） | ❌ | ❌ |
| 任务标签分流 | ✅ [BE]/[FE]/[INT] 三分支 | 可能无 | ❌ |
| 缺陷审查清单 | ✅ 5 维扫描（Step 4） | ❌ | ❌ |
| 节奏控制 | ✅ 串行、停审 | 可能并发 | 多个 plan 并发 |
| 项目特定规则来源 | 运行时读取项目文件 | 可能内嵌 | 可能内嵌 |

**本质区别**：`run-feature` 是一套 **opinionated 流程骨架**，把所有项目特定的值（技术栈、宪法条款、设计系统、命名约定）都外部化到项目文件，运行时动态读取。而泛用执行器通常把这些规则内嵌在 skill 正文中。

---

## 2. 输入与输出

### 2.1 输入

| 输入 | 来源 | 必要性 | 说明 |
|------|------|:--:|------|
| **feature 标识** | 用户调用参数 | 必须 | 如 `001`、`003-kanban-board`，用于推导 `specs/<id>-<name>/` 路径 |
| **spec.md** | `specs/<id>-<name>/spec.md` | 必须 | 功能规约——理解 WHAT |
| **plan.md** | `specs/<id>-<name>/plan.md` | 必须 | 技术方案 + Constitution Compliance 自查段 |
| **tasks.md** | `specs/<id>-<name>/tasks.md` | 必须 | 任务拆分——核心执行清单 |
| **constitution.md** | `.specify/memory/constitution.md` | 若有 | 项目宪法——Step 2 ① 通读并遵守 |
| **DESIGN.md** | 项目根或约定路径 | 若有（[FE] 时） | 视觉 token 权威来源 |
| **design-reference HTML** | `specs/design-reference/stitch-export/<page>/code.html` | 若有（[FE] 时） | 参考布局 |
| **构建文件** | `go.mod` / `package.json` / `pyproject.toml` 等 | 必须 | Step 0 检查基础设施就绪 |
| **进度记录** | `state.md` / `session.md` 等 | 若有 | 上游 feature 依赖检查 + 完成时更新 |
| **.worktreeinclude** | 项目根 | 若有 | 声明要复制进 worktree 的本地凭据/环境文件 |

### 2.2 输出

| 输出 | 形式 | 时机 |
|------|------|------|
| **代码变更** | 各 task 的 git commit | 每个 task 完成后立即 commit |
| **tests.md 勾选** | tasks.md 中 `[x]` 标记 | 每个 task 完成后 |
| **进度更新** | `session.md` / `state.md` 标记完成 | Step 5 ④ |
| **缺陷审查表** | `| 编号 | 类别 | 文件:行 | 描述 | 优先级 |` | Step 4 审查后 |
| **最终 commit** | `Closes <id>-<feature>` 消息 | Step 5 ① |
| **git tag** | `v0.1.0-<feature>` 或按项目约定 | Step 5 ③ |
| **完结报告** | 「本 feature 共 N task / M 个 [FE] / K 个 [BE] / 审查发现 X 个缺陷已全部修复」 | Step 5 ⑥ |

---

## 3. 执行流程

整个 skill 是 6 步线性流水线，每一步有明确的进入条件和退出条件。执行顺序不可跳跃、不可并行。

### Step 0 · 前置自检（Gate）

```
┌─────────────────────────────────────────┐
│ Step 0: 前置自检                         │
│                                          │
│ ① 基础设施就绪？                          │
│    检查: go.mod / package.json 等存在     │
│    且测试框架能跑                          │
│    ├─ 是 → 继续                          │
│    └─ 否 → 停下来问用户，先做初始化       │
│                                          │
│ ② 上游依赖就绪？                          │
│    检查: 该 feature 依赖的其他 feature    │
│    是否已完成（读进度记录 + spec 依赖章）  │
│    ├─ 是 → 进入 Step 1                   │
│    └─ 否 → 停下来，告知用户缺什么         │
└─────────────────────────────────────────┘
```

**关键设计决策**：Step 0 使用项目自身的术语——"无论它叫 M1 / Phase 0 / bootstrap / setup"，skill 不预设初始化阶段的名称。这体现了"项目特定规则一律不写死"的设计哲学。

### Step 1 · Worktree 隔离

```
claude --worktree feat-<id>-<feature>
```

- 创建独立的 git worktree，分支名为 `feat-<id>-<feature>`
- 若项目有 `.worktreeinclude`，自动复制声明的文件（凭据/环境文件）
- 目的：feature 实现与主工作区物理隔离，不污染、不互相干扰

### Step 2 · 启动四件事（核心循环入口）

```
① 读宪法    → constitution.md（若有）→ 遵守全部原则
② 取 task   → tasks.md 中最小依赖且未完成的 task
③ 走 TDD    → superpowers:test-driven-development (RED→GREEN→REFACTOR)
④ 收尾循环  → 更新进度 → commit → 自动继续下一个 task
               ↓
            全部 task 绿 → STOP，等用户审
```

**循环机制**：Step 2 ③ 和 ④ 形成内循环——每完成一个 task 自动取下一个，无需用户逐个指派。全部 task 通过后 break 出循环。

### Step 3 · 按任务标签分流

```
tasks.md 中 task 的标签 ─┬─ [BE] ─→ 后端打法
                         ├─ [FE] ─→ 前端打法
                         └─ [INT] ─→ 集成打法（三分支）
```

#### [BE] 后端分支

```
1. 按 plan 的契约规范写测试 stub（API 契约 OpenAPI / JSON Schema）
2. 出参验证用 tasks.md 该 task 的「出参验证」列 + spec 的输入输出定义
```

#### [FE] 前端分支

```
1. 读 DESIGN.md + 设计参考样本目录
2. 读 plan 中的视觉对齐章节
3. 用项目指定的组件库实现（对照参考重建，不逐行照搬）
4. 完成前逐项过项目的前端规范 checklist
```

#### [INT] 集成分支（三分支，不是一刀切"最后跑"）

```
[INT] 子类型判断:
├─ 基础设施类 (config/migration/跨feature契约/文档)
│   → 按依赖图正常排序，通常最先跑
│
├─ E2E 类
│   → 所有 [FE]/[BE] 通过后，最后跑真实链路（不 mock）
│
└─ 跨 feature patch 类 (改其他 feature 的源码)
    → 改完必须重跑被改 feature 的现有测试，绿了才算过
```

**这个三分支设计是该 skill 在任务调度上最精细的部分**——它拒绝了一个常见的反模式："把所有集成测试放在最后"。基础设施类 [INT] 如果依赖图要求先跑就应该先跑；只有 E2E 类需要等待所有 [FE]/[BE] 完成。

### Step 4 · 代码审查（5 维扫描）

```
全绿 → 用 superpowers:requesting-code-review 扫描五维:

① 韧性        缺重试 / 超时 / 熔断
② 横切一致性   鉴权 / 限流 / 日志 是否覆盖所有接口
③ 防御性      未处理 null / 缺输入校验 / 缺幂等键
④ DB 迁移     回滚脚本 + 分批操作（如涉及）
⑤ 宪法/设计合规 硬编码应走 token 的视觉值？违反宪法铁律？
              引入了项目禁止的依赖？（仅 [FE] + 有设计系统时）

用 superpowers:receiving-code-review 消化 → 输出审查表

0 缺陷 → Step 5
有缺陷 → 回对应 task 走 TDD 修复 → 重走 review → 直到 0 缺陷
```

**审查表格式**：`| 编号 | 类别 | 文件:行 | 描述 | 优先级 |`

### Step 5 · 收尾（6 个动作）

```
1. 最终 commit          message 含 Closes <id>-<feature>
2. merge 回主分支
3. 打 tag              如 v0.1.0-<feature>（按项目约定）
4. 更新 session.md     标记完成
5. spec 目录永不删除    CI 种子 + 下一 feature 的上下文
6. 输出完结报告         本 feature 共 N task / M [FE] / K [BE] /
                       审查发现 X 个缺陷已全部修复
```

### 执行流程图（全貌）

```
Step 0 (Gate) → Step 1 (隔离) → Step 2 (循环: 取task→TDD→commit)
                                      ↓ 全部task绿
                                  Step 3 (按标签分流执行)
                                      ↓
                                  Step 4 (5维审查)
                                      ↓ 0缺陷
                                  Step 5 (收尾6动作)
                                      ↓
                                  STOP — 等用户审 — 下一 feature
```

---

## 4. 依赖与前置条件

### 4.1 硬性前置条件（不满足则 skill 拒绝执行）

| 条件 | 检查方式 | 失败处理 |
|------|---------|---------|
| 构建文件存在且测试框架可运行 | 检测 `go.mod` / `package.json` 等 | 停下来问用户 |
| 目标 feature 的 spec/plan/tasks 三文档齐全 | 读取 `specs/<id>-<name>/` | 停下来告知 |
| 上游依赖 feature 已完成 | 读进度记录 + spec 依赖章节 | 停下来告知缺什么 |

### 4.2 软性前置条件（有则使用，无则跳过）

| 条件 | 用途 | 缺失时行为 |
|------|------|-----------|
| constitution.md | Step 2 ① 读宪法 | 跳过 |
| DESIGN.md + design-reference | Step 3 [FE] 读设计系统 | 跳过（仅影响 [FE] 合规质量） |
| session.md / state.md | 进度记录更新 | 跳过更新 |
| .worktreeinclude | worktree 环境文件复制 | 跳过 |
| 前端规范 checklist | Step 3 [FE] 完成前自查 | 跳过 |
| API 契约规范 | Step 3 [BE] 测试 stub 编写 | 不涉及则忽略 |

### 4.3 与其他 feature 的依赖关系

依赖信息从两个来源获取：
1. **spec 的依赖章节**——feature 级别的依赖声明
2. **进度记录文件**（`state.md` / `session.md`）——已完成的 feature 列表

skill 自身不维护依赖图，而是消费项目已有的进度记录。

---

## 5. 配置与扩展点

### 5.1 设计核心：项目特定规则全部外部化

`run-feature` 最突出的设计特征是 **skill 正文不写死任何项目特定的值**。以下维度全部从项目文件动态读取：

| 配置维度 | 来源文件 | skill 中的处理 |
|---------|---------|---------------|
| 技术栈 | `go.mod` / `package.json` 等构建文件 | Step 0 自动检测 |
| 宪法原则（条款编号、内容） | `.specify/memory/constitution.md` | Step 2 ① 通读全文 |
| 设计系统 token | `DESIGN.md` | Step 3 [FE] 读取 |
| 设计参考样本 | `specs/design-reference/stitch-export/` | Step 3 [FE] 读取 |
| 任务标签体系 | tasks.md 中的标签 | Step 3 动态映射 |
| 初始化阶段命名 | 项目自身的命名 | Step 0 "无论叫 M1/Phase 0/bootstrap/setup" |
| Tag 命名约定 | 项目约定 | Step 5 ③ "按项目 tag 约定" |
| 进度记录文件 | `state.md` / `session.md` | Step 2 ④ + Step 5 ④ |
| 前端规范 checklist | 项目指定路径 | Step 3 [FE] 完成前自查 |
| 工作树环境文件 | `.worktreeinclude` | Step 1 自动复制 |

### 5.2 扩展点（隐式）

| 扩展点 | 方式 | 说明 |
|--------|------|------|
| 新增任务标签 | 在 tasks.md 中使用新标签 | skill 按"项目用别的标签体系就按其约定映射"自适应 |
| 新增审查维度 | 修改 Step 4 扫描列表 | 当前 5 维，可增可减 |
| 替换 TDD skill | Step 2 ③ 调用的 `superpowers:test-driven-development` 可替换 | 只要是 RED→GREEN→REFACTOR 模式 |
| 替换审查 skill | Step 4 调用的 `superpowers:requesting-code-review` 可替换 | 只要输出审查表 |

### 5.3 不可配置的硬约束（节奏铁律）

以下两条是 skill 的"宪法级规则"，不可通过项目文件覆盖：

1. **一次只跑一个 feature**——跑完停下等审，再下一个
2. **严禁多 agent 并发跑多个 feature**——feature 间常有依赖拓扑

---

## 6. 与其他 skill 的协作关系

### 6.1 调用关系图

```
run-feature
    │
    ├─ Step 1 ──→ 无外部 skill（原生 git worktree 命令）
    │
    ├─ Step 2 ③ ──→ superpowers:test-driven-development
    │                 职责：单个 task 的 RED→GREEN→REFACTOR 循环
    │                 关系：每次取一个 task 调用一次
    │
    ├─ Step 4 ──→ superpowers:requesting-code-review
    │             职责：对全部变更执行 5 维扫描，产出审查表
    │             关系：全部 task 绿后调用一次
    │
    └─ Step 4 ──→ superpowers:receiving-code-review
                  职责：消化审查结果，决定接受/修复/忽略
                  关系：收到审查表后调用，有缺陷则回 Step 2 重走 TDD
```

### 6.2 与 spec-kit 系列的关系

| spec-kit skill | 与本 skill 的关系 |
|---------------|------------------|
| `speckit-specify` | 上游——产出 spec.md（本 skill 的输入） |
| `speckit-plan` | 上游——产出 plan.md（本 skill 的输入） |
| `speckit-tasks` | 上游——产出 tasks.md（本 skill 的核心执行清单） |
| `speckit-implement` | 平行——泛用执行器，本 skill 是其增强版（叠加了 worktree + 宪法 + 审查） |
| `speckit-git-commit` | 可能替换——本 skill 自己有 commit 节奏 |
| `speckit-git-feature` | 可能替换——本 skill 用 worktree 分支隔离 |

### 6.3 与 superpowers 系列的关系

| superpowers skill | 关系 |
|------------------|------|
| `test-driven-development` | 被调用——每个 task 的 TDD 执行器 |
| `requesting-code-review` | 被调用——Step 4 审查发起 |
| `receiving-code-review` | 被调用——Step 4 审查消化 |
| `finishing-a-development-branch` | 互补——Step 5 收尾后可调用 |
| `executing-plans` | 替代——本 skill 是更强的执行器 |
| `using-git-worktrees` | 可能协作——Step 1 worktree 创建 |

### 6.4 与本项目测试体系 6 skill 的协作

本项目的 6 个测试 skill（`test-routing-advisor`、`testing-system-blueprint`、`backend-testing`、`frontend-testing`、`fullstack-slice-testing`、`full-chain-testing`）是在 `run-feature` 的 Step 4 之后、Step 5 之前的一个**可插入阶段**：

```
run-feature Step 4 审查 0 缺陷
    │
    ├─ [可选] test-routing-advisor 判类 + 标缺口
    │      └─ 路由到 4 个类别执行器补测
    │
    └─ run-feature Step 5 收尾
```

这些测试 skill 与 `run-feature` 的分工清晰：`run-feature` 管"开发期的功能实现 + 审查"，测试 6 skill 管"开发期 TDD 覆盖不到的结构性测试缺口"。

---

## 7. 边界条件与错误处理

### 7.1 前置条件失败的处理

| 场景 | 行为 | 提示 |
|------|------|------|
| 构建文件不存在 | **停下来问** | "项目尚未初始化，先完成 M1/Phase 0" |
| 目标 feature 无 tasks.md | **停下来** | 告知缺失文件 |
| 上游 feature 未完成 | **停下来** | 告知哪些 feature 缺失 |
| 目标 feature 的 spec 目录不存在 | **停下来** | 确认 feature ID 是否正确 |

### 7.2 执行中异常的处理

| 场景 | 行为 | 处理方式 |
|------|------|---------|
| 某 task TDD 失败（测试不通过） | 循环修复 | 在同一 task 内继续 RED→GREEN，不跳到下一 task |
| API 契约缺失（[BE]） | 跳过 | "不涉及可忽略" |
| DESIGN.md 缺失（[FE]） | 跳过 | 仅影响视觉合规质量，不阻塞执行 |
| 审查发现缺陷 | 回退修复 | 回到对应 task → TDD 修复 → 重新审查 → 循环至 0 缺陷 |
| worktree 创建失败 | **停下来** | 检查 git 状态、磁盘空间 |

### 7.3 收尾阶段异常

| 场景 | 行为 |
|------|------|
| merge 冲突 | 手动解决后继续 |
| tag 已存在 | 按项目 tag 约定处理（覆盖/跳过/改名） |
| session.md 不存在 | 跳过更新 |
| spec 目录被误删 | 不处理（skill 规定"spec 目录永不删除"，删除是用户行为） |

### 7.4 明确不处理的场景（Out of Scope）

| 场景 | 理由 |
|------|------|
| 项目初始化（M1/Phase 0） | "不要套本流程" |
| spec/plan/tasks 撰写 | 那是 spec-kit 的工作 |
| 多 feature 并发 | 铁律禁止 |
| 跨 feature 的集成测试 | 那是 `full-chain-testing` 的职责 |

---

## 8. 设计哲学

### 8.1 核心哲学：流程骨架，不写死任何项目特定值

这是该 skill 最根本的设计决策。对比两种 skill 设计范式：

| 范式 | 代表 | 问题 |
|------|------|------|
| **内嵌式**：「[BE] 任务用 `go test ./...`」「前端用 Next.js + shadcn/ui」 | 许多项目级 skill | 换一个技术栈就废了，无法跨项目复用 |
| **骨架式**：「读项目构建文件判栈→按判栈结果选工具」「读项目宪法→遵守全部原则」 | **run-feature** | 通用但需要项目文件提供"血肉" |

`run-feature` 选择了骨架式。它所有的具体动作——用什么测试框架、读取什么设计 token、遵守什么宪法原则——都通过**运行时读取项目文件**来决定。这使得同一份 skill 无需修改就可以在 Go + Next.js 项目、Python + Vue 项目、Rust + Svelte 项目中使用。

### 8.2 串行优于并发

```
一个 feature 跑完停下来等审，再下一个。
严禁多 agent 并发跑多个 feature。
```

这不是技术限制，而是**工程纪律**。理由直接写在 skill 里：feature 间常有依赖拓扑。即使没有显式依赖，串行执行也保证了：
- 每个 feature 的合入不会产生冲突
- 用户可以逐个审查质量
- 上下文不会在多 feature 间分散

### 8.3 TDD 不可跳过

Step 2 ③ 强制每个 task 都走 `RED → GREEN → REFACTOR`，这在 Karpathy 的 §9.4 "Goal-Driven Execution" 中也有呼应——"把 task 变成可验证的目标"。本 skill 与项目 CLAUDE.md 中的"测试纪律"（`§3.3`）完全一致。

### 8.4 审查不走过场，5 维结构扫描

很多 skill 的"审查"只是"看一眼代码有没有明显问题"。`run-feature` 的 Step 4 要求 5 个具体维度：
1. 韧性（重试/超时/熔断）
2. 横切一致性（鉴权/限流/日志）
3. 防御性（null/校验/幂等）
4. DB 迁移（回滚/分批）
5. 宪法/设计合规（仅 [FE] 有设计系统时）

而且定义了明确的循环退出条件：0 缺陷 → 下一步；有缺陷 → 回 task 修 → 重审 → 直到 0 缺陷。

### 8.5 spec 目录是资产，不是临时文件

Step 5 ⑤ 明确规定 **feature 的 spec 目录永不删除**，理由在 skill 中写明：
- CI 种子（自动化可以读取历史 spec）
- 下一 feature 的上下文（新 feature 的开发者可以理解之前的设计决策）

这与很多 CI/CD 流程中"feature 分支合并后删除"的做法相反，体现了"知识保留优于磁盘空间"的价值观。

### 8.6 用户审批是节奏的"节拍器"

流程有两处明确的"停下来等用户"：
- 每个 task 完成后 commit（Step 2 ④）
- 整个 feature 完成后 STOP（Step 5 之后）

这种节奏设计保证了：
- 用户始终知道当前进展
- 不会出现"AI 跑了一大堆代码，用户看不懂"的情况
- 质量门禁由人来判断，不是自动化的一刀切

### 8.7 与项目 CLAUDE.md 的哲学一致性

| CLAUDE.md 原则 | run-feature 中的体现 |
|---------------|---------------------|
| §3.1 启动 feature 流程 | 定位——spec-kit 工作流的编码实现阶段 |
| §3.3 测试纪律（前/后端测试） | Step 3 [BE]/[FE] 的 TDD 要求 |
| §3.4 Feature 完成动作 | Step 5 收尾 6 动作（对应完成动作 1/2/4） |
| §9.1 Think Before Coding | Step 0 前置自检——不满足就停 |
| §9.2 Simplicity First | [FE] 分支"对照参考重建，不逐行照搬" |
| §9.3 Surgical Changes | Step 3 [INT] 跨 feature patch 分支——"改完必须重跑被改 feature 测试" |
| §9.4 Goal-Driven Execution | 每个 task 走 TDD RED→GREEN 循环 |
| Anti-Pattern #7 | Step 2 ②——必须先读 tasks.md（理解 WHAT） |

---

## 附录 A：SKILL.md 结构速览

```
SKILL.md (78 行)
├── YAML frontmatter (3 行)
│   ├── name: run-feature
│   └── description: 400+ 字触发条件 + 流程概览 + 适用/不适用场景
│
├── Step 0 · 前置自检 (2 条)
├── Step 1 · Worktree 隔离 (1 条命令)
├── Step 2 · 启动四件事 (4 条)
├── Step 3 · 按任务标签执行 (3 分支: [FE]/[BE]/[INT])
├── Step 4 · 代码审查 (5 维扫描 + 消化输出)
├── Step 5 · 收尾 (6 个动作)
└── 节奏铁律 (2 条)
```

## 附录 B：在本项目中的实际使用示例

```
用户: "跑 003-kanban-board"

run-feature 执行:
├─ Step 0: 检查 go.mod ✅ / package.json ✅ / 上游 F1+F2 已完成 ✅
├─ Step 1: 创建 worktree feat-003-kanban-board
├─ Step 2:
│   ① 读 .specify/memory/constitution.md（10 条原则）
│   ② 取 tasks.md → 16 task，最小依赖 = T01 [BE] + T06 [FE]（可并行）
│   ③ T01 走 TDD（go test RED→GREEN）→ commit
│      T06 走 TDD（npm test RED→GREEN）→ commit
│      ...循环至 T16 全绿
├─ Step 3:
│   [BE] T01-T05: 按 API 契约写测试 → 出参验证
│   [FE] T06-T15: 读 DESIGN.md + kanban_board_painmanager/code.html
│                  → 用 shadcn/ui + Tailwind token 实现
│   [INT] T16: E2E 最后跑（不 mock）
├─ Step 4: 5 维审查
│   ⑤ 特别检查：有没有内联 hex 值？违反 10 条宪法中的哪条？
│   0 缺陷 ✅
├─ Step 5:
│   1. commit "Closes 003-kanban-board"
│   2. merge 到 master
│   3. tag v0.3.0-kanban
│   4. 更新 specs/003-kanban-board/session.md → done
│   6. 报告: 16 task / 11 [FE] / 4 [BE] / 1 [INT] / 0 缺陷
└─ STOP 等用户审
```

---

> **结论**：`run-feature` 是一个**通用骨架型流程编排 skill**，它把 spec-kit 工作流中"从 tasks.md 到合入主分支"的执行纪律固化为 6 步不可跳过流水线。它的最大设计智慧在于——**所有项目特定的"血肉"都从项目自身的文件读取，skill 自身只保留流程"骨架"**——这使得它既高度 opinionated（流程不可变），又高度 portable（跨技术栈、跨项目直接可用）。
