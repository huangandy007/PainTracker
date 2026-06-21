# writing-plans · 撰写实现计划深度解读

> **源文件**：`superpowers-main/skills/writing-plans/SKILL.md`（153 行） + `plan-document-reviewer-prompt.md`（50 行）  
> **解读日期**：2026-06-20  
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

`writing-plans` 是**从 spec/需求到可执行实现计划的"翻译层"**——它不执行任何代码，而是把一份 spec 或需求文档转化为一份**零上下文工程师可以直接照着做的**、粒度精确到 2-5 分钟一步的实现计划（plan.md）。它与 `run-feature`/`subagent-driven-development`/`executing-plans` 的关系是：**它产出计划，后三者消费计划。**

### 1.2 在 superpowers/spec-kit 流程中的位置

```
spec / 需求文档
      │
      ▼
writing-plans ← 本 skill（撰写实现计划）
      │
      │ 产出: docs/superpowers/plans/<plan>.md
      │ 包含: 文件结构 + 逐 task 逐 step + 精确代码 + 精确命令
      │
      ▼
执行层（消费者）
  ├── subagent-driven-development（推荐）
  └── executing-plans（内联执行）
```

### 1.3 与 spec-kit 的 plan.md 的关系

| 维度 | spec-kit 的 plan.md | writing-plans 的 plan |
|------|-------------------|---------------------|
| 粒度 | 技术方案 + 文件结构 + 数据流向 | **逐 task 逐 step**（每个 step 2-5 分钟） |
| 代码 | 架构描述、接口签名 | **每个 step 含完整代码** |
| 命令 | 不包含 | **每个 step 含精确命令 + 期望输出** |
| 受众 | 需要理解 WHY 的开发者 | **零上下文的工程师**——不知道好的测试设计、不知道工具链 |
| 可执行性 | 需要翻译成 tasks.md 再执行 | **可直接逐 step 执行** |

### 1.4 触发条件

| 触发方式 | 示例 |
|---------|------|
| 有 spec/需求文档，准备实现 | 「写实现计划」「把 spec 翻译成 plan」「create implementation plan」 |
| 多步骤任务需要拆分 | 「这个功能太大了，帮我写个 plan 拆一下」 |
| 在 brainstorming 之后、编码之前 | 在 spec-kit 流程中 `plan` 与 `tasks` 之间 |

### 1.5 不触发的场景

| 场景 | 理由 |
|------|------|
| 没有 spec/需求文档 | 先写 spec——没有 requirements 无法做 plan |
| 单步骤的简单任务 | 不需要 plan——直接实现 |
| 已经有一个可执行的 plan 了 | 不需要重写 |
| 纯探索性实验 | 没有明确的 spec |
| 执行 plan（而不是撰写 plan） | 那是 `subagent-driven-development` 或 `executing-plans` |

---

## 2. 输入与输出

### 2.1 输入

| 输入 | 来源 | 必要性 | 用途 |
|------|------|:--:|------|
| **Spec / 需求文档** | spec.md / PRD / 用户需求 | 必须 | Plan 的对照标准——"应该实现什么" |
| **项目技术栈信息** | `go.mod` / `package.json` / CLAUDE.md | 必须 | 确定代码用什么语言写、测试框架用什么 |
| **项目文件结构约定** | 现有代码目录结构 | 必须 | 确定文件路径——plan 要求精确路径 |
| **用户偏好（计划存放路径）** | 用户显式指定 | 可选 | 覆盖默认的 `docs/superpowers/plans/` |

### 2.2 输出——实现计划文档

一份自包含的 `.md` 文件，保存到 `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`：

```
实现计划文档
│
├─ Header
│   ├─ Goal: 一句话目标
│   ├─ Architecture: 2-3 句架构
│   ├─ Tech Stack: 关键技术和库
│   └─ 执行指令: 指向 subagent-driven-development 或 executing-plans
│
├─ File Structure 映射
│   └─ 每个文件: 创建/修改 + 单一职责
│
├─ Task N (逐个)
│   ├─ Files: 精确路径（Create/Modify/Test）
│   └─ Steps (逐个, 用 - [ ] checkbox)
│       ├─ Step 1: 写失败测试（含完整测试代码）
│       ├─ Step 2: 跑测试确认失败（精确命令 + 期望输出）
│       ├─ Step 3: 写最小实现（含完整实现代码）
│       ├─ Step 4: 跑测试确认通过（精确命令 + 期望输出）
│       └─ Step 5: Commit（精确 git 命令）
│
├─ Self-Review（作者自查）
│   ├─ Spec coverage: 每条需求有对应的 task 吗？
│   ├─ Placeholder scan: 有 TBD/TODO/"add error handling" 吗？
│   └─ Type consistency: Task 3 定义的签名和 Task 7 调用的匹配吗？
│
└─ Execution Handoff
    └─ 两个执行选项: Subagent-Driven (推荐) | Inline Execution
```

---

## 3. 执行流程

本 skill 的核心是一个 **5 步写作流程**——每一步有明确的产出和检查点。

### 全流程概览

```
Step 1: Scope Check              Step 2: File Structure          Step 3: Task Decomposition
（范围检查）                      （文件结构）                     （任务拆分）
──────────────                ──────────────────            ─────────────────────
多子系统 → 拆成多个 plan        每文件: 单一职责 + 精确路径     每个 task: 一个组件
单系统 → 继续                                              每个 step: 2-5 分钟
                                                              一个动作 = 一步
                                                                      │
       ┌──────────────────────────────────────────────────────────────┘
       ▼
Step 4: Fill Content                Step 5: Self-Review + Handoff
（填入完整内容）                      （自查 + 执行交接）
──────────────────                ──────────────────────────
每个 step:                           对照 spec 查覆盖
  - 代码步骤 → 完整代码块            扫描 TBD/TODO/"add error handling"
  - 命令步骤 → 精确命令 + 期望输出    检查类型一致性
  - Commit 步骤 → 精确 git 命令      修复发现的问题
  禁止: TBD/TODO/占位符              → 交接: "两个执行选项"
```

### Step 1 · Scope Check（范围检查）

```
Spec 覆盖了多个独立子系统吗？
  ├─ 是 → 建议拆成多个 plan（一个子系统一个）
  │       每个 plan 应产出独立可工作的、可测试的软件
  └─ 否 → 继续
```

如果 brainstorming 阶段应该拆分但没有拆分，这里建议拆分——不要写一个巨型 plan。

### Step 2 · File Structure（文件结构映射）

在定义 task 之前，先画出**要创建或修改哪些文件**以及**每个文件的单一职责**：

- 设计有清晰边界和定义良好的接口的单元。每个文件一个明确的职责。
- **"你能在上下文中 hold 住的代码，你才能可靠地编辑它"**——偏好小文件而非大文件。
- 一起变更的文件应该放在一起。按职责拆分，而不是按技术层。
- 在已有代码库中遵循已有模式。但如果一个文件已经膨胀到不可控，在 plan 中包含拆分是合理的。

文件结构映射锁定了**分解决策**——它决定了 task 的粒度。

### Step 3 · Task Decomposition（任务拆分——bite-sized granularity）

这是本 skill 最核心的粒度规则：

> **每个 step 是一个动作（2-5 分钟）**

```
Task N: [Component Name]

Files:
  - Create: exact/path/to/file.py
  - Modify: exact/path/to/existing.py:123-145
  - Test: tests/exact/path/to/test.py

- [ ] Step 1: Write the failing test    (一个动作)
- [ ] Step 2: Run test to verify it fails (一个动作)
- [ ] Step 3: Write minimal implementation (一个动作)
- [ ] Step 4: Run test to verify it passes (一个动作)
- [ ] Step 5: Commit                    (一个动作)
```

**每个 step 包含的完整内容**：
- 代码步骤 → **完整代码块**（不是"写一个函数"——是展示函数代码）
- 命令步骤 → **精确命令 + 期望输出**
- Commit 步骤 → **精确的 git 命令**

### Step 4 · Fill Content（填入完整内容——No Placeholders）

这是本 skill 最严格的纪律——**Plan 里不能有任何占位符**：

| ❌ Plan 失败（禁止） | ✅ 正确做法 |
|-------------------|------------|
| "TBD", "TODO", "implement later", "fill in details" | 写出实际内容 |
| "Add appropriate error handling" / "add validation" / "handle edge cases" | 写出具体的 error handling 代码 |
| "Write tests for the above"（没有实际测试代码） | 写出完整测试代码 |
| "Similar to Task N"（重复——工程师可能乱序读 task） | 重复代码——每个 task 自包含 |
| 描述做什么但不展示怎么做（代码步骤必须有代码块） | 代码步骤 = 代码块 |
| 引用未在任何 task 中定义的类型/函数/方法 | 先定义再引用 |

### Step 5 · Self-Review（作者自查——不是 subagent dispatch）

写完 plan 后，用 fresh eyes 对照 spec 自查。这是一个**自己跑的 checklist**，不是分派一个 subagent：

1. **Spec coverage**：浏览 spec 的每个 section/requirement。能指到一个实现了它的 task 吗？列出缺口。
2. **Placeholder scan**：搜索 TBD/TODO/"add error handling" 等——修掉。
3. **Type consistency**：Task 3 里的函数叫 `clearLayers()`，Task 7 里不能变成 `clearFullLayers()`——这是 bug。

**如果发现问题**：直接修复。不需要重审——修完就继续。

### Execution Handoff（执行交接）

Plan 写完后，给用户两个执行选项：

```
1. Subagent-Driven (推荐)
   - 每个 task 分派一个 fresh subagent
   - Task 间有审查
   - 快速迭代

2. Inline Execution
   - 在本 session 内执行 task
   - 用 executing-plans 批量执行 + 检查点
```

---

## 4. 依赖与前置条件

### 4.1 硬性前置条件

| 条件 | 检查方式 | 失败处理 |
|------|---------|---------|
| **Spec/需求文档存在** | 读取 spec.md / PRD | 没有 spec → **先写 spec**。不能在没有 requirements 的情况下写 plan |
| **知道项目技术栈** | 读 `go.mod` / `package.json` / CLAUDE.md | 无法确定用什么语言和测试框架写代码 |

### 4.2 软性前置条件

| 条件 | 缺失时 |
|------|--------|
| 现有代码库的文件结构约定 | Plan 里的文件路径可能与项目不一致——需要用户校正 |
| 用户对 plan 存放路径的偏好 | 用默认路径 `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md` |

### 4.3 对外部 skill 的依赖

| 依赖 | 用途 | 关系类型 |
|------|------|:--:|
| — | 本 skill 不调用其他 skill | 纯写作流程 |

---

## 5. 配置与扩展点

### 5.1 核心配置：Plan 的粒度

2-5 分钟/step 是默认粒度。可以按项目复杂度调整：

| 项目类型 | 建议粒度 |
|---------|:--:|
| 简单 CRUD | 2-3 分钟/step |
| 中等复杂度 | 5 分钟/step（默认） |
| 复杂算法/系统 | 5-10 分钟/step——但不要超过 10 分钟 |

### 5.2 Plan 存放路径

默认路径：`docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`

用户可以覆盖——skill 文本明确说："User preferences for plan location override this default."

### 5.3 Plan 文档头模板

Header 是固定格式的——但 `Goal`、`Architecture`、`Tech Stack` 的内容随项目变化。

### 5.4 不可配置的核心约束

| # | 约束 | 理由 |
|---|------|------|
| 1 | **No Placeholders**——绝不写 TBD/TODO/"add error handling" | Plan 是为零上下文工程师写的——占位符=阻塞 |
| 2 | **代码步骤必须有完整代码块** | "写一个函数"不是 step——展示函数代码才是 |
| 3 | **命令步骤必须有精确命令 + 期望输出** | 不能假设工程师知道怎么跑测试 |
| 4 | **每个 task 自包含——不写"类似 Task N"** | 工程师可能乱序读 task |
| 5 | **Self-Review 必须做** | 查 spec coverage / placeholder / type consistency |

---

## 6. 与其他 skill 的协作关系

### 6.1 在 spec-kit 流程中的位置

```
/speckit.specify  →  /speckit.plan  →  /speckit.tasks  →  run-feature / subagent-driven
                                                              ↑
                                                    writing-plans 可替代
                                                    spec-kit 的 plan+tasks
                                                    （产出更细粒度、更可执行的 plan）
```

### 6.2 与执行层 skill 的关系

| 执行层 skill | 关系 | 说明 |
|------------|------|------|
| `subagent-driven-development` | **下游——推荐的执行者** | 每个 task 分派一个 fresh subagent |
| `executing-plans` | **下游——备选的执行者** | 本 session 内批量执行 + 检查点 |
| `run-feature` | **下游——本项目的执行者** | run-feature 的 tasks.md 粒度比 writing-plans 的粒度更粗（一个 task 可能 15-30 分钟），但同为"先计划、后执行" |

### 6.3 与 other skill 的关系

| skill | 关系 |
|-------|------|
| `using-git-worktrees` | 如果在隔离 worktree 中工作，应已通过此 skill 创建 |
| `brainstorming` | 上游——brainstorming 产出 spec/需求，writing-plans 消费它们 |

---

## 7. 边界条件与错误处理

### 7.1 多子系统 Spec——不写巨型 Plan

| 场景 | 处理 |
|------|------|
| Spec 覆盖多个独立子系统 | **建议拆成多个 plan**——每个 plan 产出独立可工作的软件 |
| 用户坚持一个巨型 plan | 警告——但按用户要求来 |

### 7.2 占位符——Plan 失败的标准

skill 给出了精确的"Plan 失败"清单：

| Plan 失败 | 为什么是失败 |
|-----------|------------|
| "TBD" / "TODO" / "implement later" / "fill in details" | 工程师到这里会卡住——不知道填什么 |
| "Add appropriate error handling" | 什么样的 error handling？什么场景？什么代码？ |
| "Write tests for the above"（无测试代码） | 什么样的测试？断言什么？ |
| "Similar to Task N" | 工程师可能乱序读——Task N 还没读但读到了引用它的 Task M |
| 描述做什么但不展示怎么做 | 代码步骤必须有代码块 |
| 引用未定义的函数/类型/方法 | "这个函数在哪定义的？"——工程师困惑 |

### 7.3 类型一致性的边界（跨 task 签名的漂移）

```
Task 3: function clearLayers() { ... }
...
Task 7: await clearFullLayers()   ← 这是 bug！签名不一致

自查时发现 → 修正为一致
```

### 7.4 文件路径的边界

| 场景 | 处理 |
|------|------|
| 新项目——文件路径是 plan 作者决定的 | 遵循 Skill 的 File Structure 章节指南 |
| 已有项目——必须匹配已有结构 | "follow established patterns"——不单方面重构 |
| 文件已膨胀但大重构超出 plan 范围 | 可以在 plan 中拆分该文件——但仅限于该文件 |

### 7.5 Plan 文档审查的边界

`plan-document-reviewer-prompt.md` 提供了一个审查者模板，但它的校准是**只标记会导致实施问题的严重缺口**：

> Only flag issues that would cause real problems during implementation. Minor wording, stylistic preferences, and "nice to have" suggestions are not.

---

## 8. 设计哲学

### 8.1 核心哲学：Plan 是为"零上下文工程师"写的

这是本 skill 最根本的假设——不是为自己写，不是为熟悉项目的人写，而是为一个**技术能力强、但对这个工具链和问题领域几乎一无所知的人**写：

> Assume the engineer has zero context for our codebase and questionable taste. Assume they don't know good test design very well.

这个假设辐射到 plan 的每一个细节：
- 每个 step 含完整代码——因为工程师不知道项目里已有的函数签名
- 每个 step 含精确命令 + 期望输出——因为工程师不知道用什么测试框架
- 不能写"类似 Task N"——因为工程师可能乱序读 task
- 不能写"add error handling"——因为工程师不知道什么场景、什么代码

### 8.2 Bite-Sized Granularity——"一个动作 = 一步"

每个 step 是**一个**动作，需要 2-5 分钟：

```
不是                       而是
─────────────────────      ─────────────────────
"实现用户登录功能"           Step 1: 写失败测试（含代码）
                           Step 2: 跑测试确认红（含命令）
                           Step 3: 写最小实现（含代码）
                           Step 4: 跑测试确认绿（含命令）
                           Step 5: Commit（含命令）
```

这是 TDD 的 RED→GREEN→REFACTOR 被完整地编码进了 plan 的粒度中——不是"你应该用 TDD"，而是**每个 step 本身就是 TDD 的一个 step**。

### 8.3 No Placeholders——"TBD 不是 unfinished work 的标记，是 plan 的失败"

大多数计划文档允许（甚至鼓励）在细节未确定时写 "TBD" 或 "implement later"。本 skill 的立场是完全相反：

> These are **plan failures** — never write them.

理由回到核心假设：**零上下文的工程师**看到 "add error handling" 不知道要加什么。占位符不是"未完成"，而是**阻塞**——它让执行者停下来猜。

### 8.4 Self-Review——不是 subagent dispatch，是自己做的 checklist

大多数 skill 在产出后分派一个 reviewer subagent。本 skill 的 Self-Review 是**自己做**的：

> This is a checklist you run yourself — not a subagent dispatch.

理由：plan 作者有最完整的 spec 上下文。对照 spec 查覆盖、扫描占位符、检查类型一致性——这三个检查不需要第二个 agent，需要的是作者的诚实自检。

### 8.5 文件结构先行——"分解决策"在 Task 分解之前锁定

在定义 task 之前先画文件结构——这不只是"列文件清单"，而是**锁定分解决策**：

> This is where decomposition decisions get locked in.

文件结构决定了 task 的边界。如果跳过这一步直接写 task，task 的粒度会飘移——可能太粗（一个 task 覆盖太多文件）或太碎（一个文件的改动散在多个 task 中）。

### 8.6 "每次都重复代码"——对抗乱序阅读

> "Similar to Task N" (repeat the code — the engineer may be reading tasks out of order)

这个设计选择牺牲了简洁性（重复代码），换取了健壮性（每个 task 独立可理解）。它假设执行者不会按顺序读——可能从 Task 7 开始、跳过 Task 3——所以每个 task 必须是自包含的。

### 8.7 执行交接——Plan 作者不决定执行方式

Plan 写完后，作者不替用户选择执行方式——而是**给出两个选项并解释差异**：

```
1. Subagent-Driven → 每个 task 一个 fresh subagent + task 间审查
2. Inline Execution → 本 session 内批量执行 + 检查点
```

这种"决策下放"尊重了用户的偏好——有人喜欢 agent 驱动的快速迭代，有人喜欢自己盯着执行。

### 8.8 与 CLAUDE.md 的哲学一致性

| CLAUDE.md 原则 | 本 skill 中的体现 |
|---------------|-----------------|
| §9.1 Think Before Coding | Plan 在编码前写——先想清楚文件结构和 task 边界 |
| §9.2 Simplicity First | "Prefer smaller, focused files"、"DRY, YAGNI" |
| §9.3 Surgical Changes | 每个 task 明确的文件范围（Create/Modify/Test） |
| §9.4 Goal-Driven Execution | 每个 step 有明确的可验证目标（RED→GREEN） |
| §3.3 测试纪律 (TDD) | 每个 task 的 step 结构本身就是 TDD 的 RED→GREEN→Commit |

---

## 附录 A：Plan 文档结构速查

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development

**Goal:** 一句话

**Architecture:** 2-3 句

**Tech Stack:** 技术/库

---

### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Test: `tests/exact/path/to/test.py`

- [ ] **Step 1: Write the failing test**
  ```python
  def test_specific_behavior():
      result = function(input)
      assert result == expected
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `pytest tests/path/test.py::test_name -v`
  Expected: FAIL with "function not defined"

- [ ] **Step 3: Write minimal implementation**
  ```python
  def function(input):
      return expected
  ```

- [ ] **Step 4: Run test to verify it passes**
  Run: `pytest tests/path/test.py::test_name -v`
  Expected: PASS

- [ ] **Step 5: Commit**
  ```bash
  git add tests/path/test.py src/path/file.py
  git commit -m "feat: add specific feature"
  ```
```

## 附录 B：Plan 失败 vs 正确 对比

| ❌ Plan 失败 | ✅ 正确 |
|-------------|--------|
| "Step 3: Implement the login function" | 展示完整代码 |
| "Step 4: Add error handling" | 展示具体的 error handling 代码 |
| "Step 5: Write tests" | 展示完整测试代码 |
| "Similar to Task 2" | 重复代码——Task 自包含 |
| "Run: `npm test`" | "Run: `npm test -- --testPathPattern=login` → Expected: 1 failing" |
| 引用 `validateToken()` 但未在任何 task 定义 | 先在 earlier task 定义 `validateToken()` |

---

> **结论**：`writing-plans` 在整套 superpowers 体系中的角色是**"从 spec 到代码的翻译器"**——它把"要实现什么"变成"每一步做什么、代码怎么写、命令怎么跑"。它最精妙的设计在于**"零上下文工程师"的假设**——这个假设辐射到 plan 的每一个细节：完整代码块、精确命令+期望输出、重复代码不做"类似 Task N"的引用、禁止占位符。它把 TDD 的 RED→GREEN→Commit 循环完全编码进了 step 的粒度中——不是"建议用 TDD"，而是**每个 step 本身就是 TDD 的一个动作**。而它最严格的纪律——**"No Placeholders"**——"TBD"不是未完成工作的标记，是 plan 的失败——因为对于零上下文的执行者来说，占位符不是提示，是阻塞。
