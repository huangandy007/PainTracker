# dispatching-parallel-agents · 并行代理调度深度解读

> **源文件**：`superpowers-main/skills/dispatching-parallel-agents/SKILL.md`（183 行）  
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

`dispatching-parallel-agents` 是一个**协调模式 skill**——它不解决任何具体的技术问题（不调试、不测试、不实现），而是定义一套"何时以及如何将多个独立问题分派给多个 agent 并行处理"的决策框架与调度纪律。它是"管理 agent 的 skill"，而非"让 agent 做某事的 skill"。

### 1.2 在 superpowers 体系中的位置

```
                        superpowers 体系
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
   执行类 skill           调试类 skill          协调类 skill
   (TDD/implement)      (systematic-debugging)  (dispatching-parallel-agents)
        │                     │                     │
   让 agent 写代码       让 agent 修 bug       ← 本 skill
                                             让多个 agent 并行工作
```

它与 `subagent-driven-development` 的区别：后者是按 tasks.md 的依赖图驱动多个 agent 串行/并行执行实现任务；本 skill 是更底层的通用模式——只要满足"2+ 独立任务、无共享状态、无顺序依赖"，任何场景都可以用它调度并行 agent。

### 1.3 核心原则

> **One agent per independent problem domain. Let them work concurrently.**

不是"把所有问题丢给一个 agent 串行解决"，也不是"无脑对所有失败各开一个 agent"。而是先判断独立性，再决定分派策略。

### 1.4 触发条件

| 触发方式 | 示例 |
|---------|------|
| 场景触发 | 3+ 测试文件因不同根因而失败；多个子系统独立损坏；每个问题可以不依赖其他问题的上下文独立理解 |
| 自然语言 | 「并行调查这几个失败」「把这些独立问题分派给 agent」「dispatch parallel agents」 |
| 流程触发 | 在 `run-feature` 或 `subagent-driven-development` 中遇多独立 task 时 |

### 1.5 不触发的场景（skill 明确否定）

| 不触发场景 | 理由 |
|-----------|------|
| 失败相关（修一个可能修全部） | 串行调查更高效——先修根因 |
| 需要理解完整系统状态 | 拆分后每个 agent 缺乏全局视野 |
| 探索性调试（还不知道坏在哪） | 先搞清楚问题域再分派 |
| 共享状态（agent 会互相干扰——编辑同一文件、使用同一资源） | 会产生冲突和竞态 |

---

## 2. 输入与输出

### 2.1 输入

| 输入 | 来源 | 必要性 | 用途 |
|------|------|:--:|------|
| **失败/任务列表** | 测试运行结果、bug 报告、task 清单 | 必须 | 识别独立问题域 |
| **每个失败的错误信息/堆栈** | 测试输出、日志 | 必须 | 构造 agent 的上下文——判断独立性、提供精确定位 |
| **文件边界信息** | 项目结构 | 必须 | 判断是否存在共享状态（编辑同一文件） |
| **根因初步判断** | 人工或主 agent 的初步分析 | 建议 | 确认独立性和分派策略 |

### 2.2 输出

| 输出 | 形式 | 说明 |
|------|------|------|
| **分组结果** | 按问题域分组的失败列表 | "File A → 3 failures（timing）、File B → 2 failures（event structure）" |
| **Agent 任务定义** | 每个 agent 的结构化 prompt | Focused scope + clear goal + constraints + expected output |
| **各 agent 的产出** | 每个 agent 返回的 summary | root cause + what was fixed |
| **集成验证结果** | 全量测试套件运行结果 | 确认所有修复无冲突、全部绿 |

---

## 3. 执行流程

本 skill 的核心是一个 **4 步模式**，每步有明确的决策逻辑。

### 全流程概览

```
Step 1: 识别独立域            Step 2: 创建聚焦任务          Step 3: 并行分派            Step 4: 审查集成
───────────────────      ─────────────────────      ───────────────────      ──────────────────
按"什么坏了"分组           每个 agent 获得:             同时启动所有 agent           读每个 summary
                           │                                              │
┌──────────────────┐      ├─ 明确范围（一个文件）        Agent1 → File A       ├─ 验证修复不冲突
│ File A: 3 failures│      ├─ 明确目标（让这些测试过）     Agent2 → File B       ├─ 跑全量 suite
│ File B: 2 failures│      ├─ 约束（不改其他代码）        Agent3 → File C       ├─ 集成所有变更
│ File C: 1 failure │      └─ 期望产出（总结发现和修复）   全部并发运行          └─ 确认全绿
└──────────────────┘
```

### Step 1 · 识别独立问题域（决策树）

这是最关键的一步——判断是否可以并行分派。skill 提供了一个决策树：

```
多个失败？
  ├─ 否 → 单一 agent 调查
  └─ 是 → 它们独立吗？
            ├─ 否（相关——修一个可能修全部）→ 单一 agent 调查全部
            └─ 是 → 能并行工作吗？
                      ├─ 否（共享状态）→ 串行 agent
                      └─ 是 → ★ 并行分派
```

**独立性判断标准**：

| 维度 | 独立的标志 | 不独立的标志 |
|------|----------|------------|
| 代码位置 | 不同文件、不同子系统 | 同一文件、同一模块 |
| 根因 | 不同的 root cause | 可能是同一个 bug 的不同表现 |
| 修复影响 | 修 A 不影响 B 的测试 | 修 A 可能导致 B 的测试行为变化 |
| 理解所需上下文 | 各自需要不同的上下文 | 需要理解整体系统状态 |

### Step 2 · 创建聚焦的 Agent 任务

这是决定 agent 能否成功的关键。skill 给出了 agent prompt 的四要素结构和好/坏对比：

**好 prompt 的四要素**：
1. **Focused**（聚焦）——一个明确的问题域
2. **Self-contained**（自包含）——理解问题所需的所有上下文
3. **Specific about output**（产出明确）——agent 应该返回什么

**具体示例**（skill 原文）：

```markdown
Fix the 3 failing tests in src/agents/agent-tool-abort.test.ts:

1. "should abort tool with partial output capture" - expects 'interrupted at' in message
2. "should handle mixed completed and aborted tools" - fast tool aborted instead of completed
3. "should properly track pendingToolCount" - expects 3 results but gets 0

These are timing/race condition issues. Your task:

1. Read the test file and understand what each test verifies
2. Identify root cause - timing issues or actual bugs?
3. Fix by:
   - Replacing arbitrary timeouts with event-based waiting
   - Fixing bugs in abort implementation if found
   - Adjusting test expectations if testing changed behavior

Do NOT just increase timeouts - find the real issue.

Return: Summary of what you found and what you fixed.
```

### Step 3 · 并行分派

同时启动所有 agent，每个携带 Step 2 构造的独立 prompt。Agent 之间**不共享上下文、不互相通信**——每个 agent 只知道自己被分配的那个问题域。这保证了：
- 每个 agent 的上下文窗口不被无关信息污染
- 并行执行不受其他 agent 进度影响
- 主 session 的上下文保留给协调工作

### Step 4 · 审查与集成

所有 agent 返回后，按顺序执行：

1. **读每个 summary**——理解每个 agent 做了什么
2. **检查冲突**——agent 有没有编辑同一段代码？
3. **跑全量测试套件**——验证所有修复一起工作
4. **抽查**——agent 可能犯系统性错误（如都用了同一种不当的修复模式）

---

## 4. 依赖与前置条件

### 4.1 硬性前置条件

| 条件 | 检查方式 | 失败处理 |
|------|---------|---------|
| **存在 2+ 独立问题域** | Step 1 决策树判断 | 不满足 → 不用本 skill，单一 agent 串行 |
| **问题域边界清晰**（不同文件/子系统） | 分析测试输出和代码结构 | 边界模糊 → 先手动调查搞清楚再分派 |
| **无共享状态**（agent 不会编辑同一文件） | 检查文件分布 | 有共享状态 → 串行 agent |

### 4.2 软性前置条件

| 条件 | 缺失时 |
|------|--------|
| 每个失败的精确错误信息 | 先跑测试获取，不瞎猜 |
| 对根因有初步假设 | 可以先做一轮探索性调试 |

### 4.3 对 agent 平台的能力依赖

本 skill 依赖 agent 平台支持：
- 并发启动多个 agent
- 每个 agent 独立上下文
- agent 返回结构化产出（summary）

---

## 5. 配置与扩展点

### 5.1 Agent Prompt 模板——核心扩展点

skill 给出的 prompt 结构是模板化的，可以适配任何问题域：

```markdown
Fix the [N] failing tests in [FILE_PATH]:

1. "[TEST_NAME]" - [FAILURE_DESCRIPTION]
2. ...

These are [ROOT_CAUSE_CATEGORY] issues. Your task:

1. Read the test file and understand what each test verifies
2. Identify root cause - [HYPOTHESIS]
3. Fix by [CONSTRAINTS AND STRATEGY]

Do NOT [ANTI_PATTERN].

Return: Summary of what you found and what you fixed.
```

### 5.2 决策树的扩展

Step 1 的决策树可以扩展判断维度：

| 扩展维度 | 示例 |
|---------|------|
| 按技术栈 | 前端问题 vs 后端问题 → 天然独立 |
| 按 feature | F3 问题 vs F4 问题 → 如果无交叉依赖则可并行 |
| 按严重度 | P0 问题优先串行（需要更高把握），P2 问题可并行 |

### 5.3 不可配置的核心约束

| # | 约束 | 理由 |
|---|------|------|
| 1 | agent 之间不共享上下文 | 保持聚焦，防止上下文污染 |
| 2 | 每个 agent 只编辑自己问题域的文件 | 防止冲突 |
| 3 | 全部 agent 返回后才集成 | 防止部分修复破坏其他修复 |
| 4 | 集成后必须跑全量 suite | 防止 agent 的修复互相冲突 |

---

## 6. 与其他 skill 的协作关系

### 6.1 与调试类 skill 的关系

| skill | 关系 | 说明 |
|-------|------|------|
| `systematic-debugging` | **上层调度** | 本 skill 决定"如何组织多个调试任务"；systematic-debugging 是单个 agent 调查一个问题时的方法 |
| `test-driven-development` | **上层调度** | 本 skill 决定"多个独立 task 是否并行"；TDD 是单个 agent 完成任务的方法 |

### 6.2 与执行类 skill 的关系

| skill | 关系 | 说明 |
|-------|------|------|
| `subagent-driven-development` | **互补** | SDD 按 tasks.md 依赖图编排多 agent——可借用本 skill 的独立域判断来决定哪些 task 可以并行 |
| `run-feature` | **互补** | run-feature 串行跑 feature 内 task；本 skill 可为其中无依赖的 task 提供并行策略 |
| `executing-plans` | **互补** | 多个独立 plan 可以用本 skill 并行推进 |

### 6.3 与本项目测试体系 6 skill 的协作

| 场景 | 本 skill 的作用 |
|------|---------------|
| test-routing-advisor 路由后发现多个独立类别的缺口 | 后端缺口和前端缺口可并行分派给 backend-testing 和 frontend-testing |
| 同一类别多个独立文件需要补测 | 每个文件一个 agent，并行补 |

---

## 7. 边界条件与错误处理

### 7.1 独立性误判——本 skill 最高发故障点

| 误判类型 | 后果 | 预防 |
|---------|------|------|
| **假独立**（以为是独立问题，实际同一根因） | 多个 agent 各自"修复"，产生冲突或掩盖真实 bug | Step 1 决策树——检查"修一个是否可能修全部" |
| **假不独立**（以为是同一根因，实际独立） | 串行调查浪费时间 | 当根因不明确时，可以先做一个 agent 试探，若修复后其他问题仍存在则说明独立 |
| **隐藏共享状态**（不同文件但共享全局状态/DB） | agent 互相干扰 | Step 1 检查——不仅是文件层面，还有资源层面 |

### 7.2 Agent 冲突

| 场景 | 处理 |
|------|------|
| 两个 agent 编辑了同一文件的不同区域 | Step 4 检查 diff——git merge 可能自动解决，也可能冲突需手动 |
| 两个 agent 的修复逻辑矛盾（A 假设 X 成立，B 改了 X） | Step 4 跑全量 suite——必然有测试失败，暴露矛盾 |
| 两个 agent 都修复了同一个 bug（重复修复） | 无害但冗余——合并时只保留一个 |

### 7.3 Agent 失败的边界

| 场景 | 处理 |
|------|------|
| 某个 agent 找不到根因 | 该 agent 应返回"未定位"而非瞎猜。主 agent 再单独调查该问题 |
| 某个 agent 超时/崩溃 | 其他 agent 结果仍有效——重新分派该问题，或主 agent 接手 |
| 某个 agent 的修复引入了新 bug | Step 4 全量 suite 会暴露——回退该 agent 的修复，重新调查 |

### 7.4 明确不使用的边界

| 场景 | 理由 |
|------|------|
| 只有一个失败 | 没必要并行 |
| 所有失败在同一文件 | 共享状态，agent 会冲突 |
| 还不知道问题是什么 | 先做探索性调试 |
| agent 平台不支持并行 | 只能用串行 agent |

---

## 8. 设计哲学

### 8.1 核心哲学：上下文隔离 = 聚焦 = 质量

本 skill 最根本的设计决策是 **agent 之间的上下文完全隔离**：

> You construct exactly what they need. They should never inherit your session's context or history.

这不是技术限制，而是刻意的设计选择。理由：
- agent 继承主 session 的全部上下文 → 被无关信息分散注意力 → 质量下降
- agent 上下文精简到只含"解决这个问题所需的信息"→ 聚焦 → 质量上升
- 主 session 保留给协调工作——不被子任务的细节淹没

### 8.2 独立性判断——决策树优于直觉

"看起来像可以并行"是直觉，不是工程判断。本 skill 用决策树把直觉替换为结构化判断：

> 多个失败？→ 独立？（修一个会修全部吗？）→ 能并行工作？（共享文件/资源吗？）

每一步都是二选一的机械判断，而不是"我觉得可以并行"。这防止了最常见的反模式——一股脑对所有失败开 agent，结果 agent 互相冲突。

### 8.3 Agent Prompt 的"好/坏"对比——教你怎么写，不是只告诉你"要写好"

skill 用明确的 ❌/✅ 对比来传达 prompt 质量标准：

| 维度 | ❌ 坏 | ✅ 好 |
|------|------|------|
| 范围 | "Fix all the tests" | "Fix agent-tool-abort.test.ts" |
| 上下文 | "Fix the race condition"（不告诉在哪） | 粘贴错误消息和测试名 |
| 约束 | 无约束 | "Do NOT change production code" |
| 产出 | "Fix it"（不知道改了什么） | "Return summary of root cause and changes" |

这种对比式教学比抽象描述有效得多——它给了 agent 构造 prompt 时的自检清单。

### 8.4 集成验证——并行不意味着信任

本 skill 的 Step 4 是最容易被跳过的步骤，但 skill 把它放在与"分派"同等重要的位置：

> After agents return: Review each summary → Check for conflicts → Run full suite → Spot check

"并行分派"提高速度，"集中集成验证"保证质量。两者缺一不可。没有 Step 4 的并行分派 = 快速制造混乱。

### 8.5 实证驱动——来自真实 session 的证据

skill 的 "Real Example from Session" 和 "Real-World Impact" 两节不是装饰——它们提供了**可复现的证据**：

- 场景：6 个测试失败，3 个文件
- 分派：3 agent 并行
- 结果：全部独立修复，零冲突，全绿
- 收益：3 个问题在并行时间内解决

这种"用自己的使用记录证明自己的价值"的做法，比任何理论论证都更有说服力。

### 8.6 与 CLAUDE.md（superpowers-main）的哲学一致性

本 skill 的设计与 superpowers-main 的贡献者指南高度一致：

| Superpowers CLAUDE.md 原则 | 本 skill 中的体现 |
|--------------------------|-----------------|
| "One problem per PR" | One agent per problem domain |
| "Bundled unrelated changes will be closed" | 每个 agent 只处理一个独立域 |
| "Understand the problem before contributing" | Step 1 先判断独立性再分派 |
| "PR requires human review" | Step 4 人工审查每个 agent 的 summary |

---

## 附录 A：决策树快速参考

```
                    你面对 2+ 个独立任务吗？
                              │
              ┌───────────────┼───────────────┐
              │               │               │
             否              是              不确定
              │               │               │
              ▼               ▼               ▼
         单一 agent      ┌──────────┐    先探索一个
         串行处理        │有共享状态?│    → 再判断
                         └────┬─────┘
                         ┌────┼────┐
                        是   否    不确定
                         │    │     │
                         ▼    ▼     ▼
                      串行  并行   检查文件
                      agent agent  分布再定
```

---

> **结论**：`dispatching-parallel-agents` 是整个 superpowers 体系中**最简单也最容易被滥用**的 skill。它只有 183 行，核心只是一个 4 步模式 + 一个决策树 + 一套 prompt 对比表。但它的价值不在复杂度，而在**防止并行被滥用**——通过独立域判断、决策树、集成验证三步，把"看起来可以并行"的直觉替换为可复现的工程判断。它的设计智慧可以浓缩为一句话：**并行是手段，不是目标；独立是前提，不是假设。**
