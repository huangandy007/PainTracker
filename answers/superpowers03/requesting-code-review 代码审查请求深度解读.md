# requesting-code-review · 代码审查请求深度解读

> **源文件**：`superpowers-main/skills/requesting-code-review/SKILL.md`（103 行） + `code-reviewer.md`（169 行）  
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

`requesting-code-review` 是**审查循环的"产出端"**——它定义何时、如何分派一个独立的 code reviewer subagent 去审查已完成的代码变更，产出一份结构化的审查报告（Strengths / Critical / Important / Minor / Assessment）。它与 `receiving-code-review`（审查循环的"消费端"）配对，构成完整的"审查→消化→修复"闭环。

### 1.2 在 superpowers 体系中的位置

```
                     审查循环
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
   完成一个 task     完成一个 feature    合并到 main 之前
        │                │                │
        └────────────────┼────────────────┘
                         │
                   本 skill 在此介入
                   （分派 reviewer subagent）
                         │
                    审查报告
                    (Strengths / Issues / Assessment)
                         │
                         ▼
              receiving-code-review
              （消化、验证、实施）
```

### 1.3 核心原则

> **Review early, review often.**

不是"开发完了再审"，而是"每个 task 完成后就审"。这背后的逻辑是：**缺陷在产生的下一刻被抓住最便宜；等到 feature 全部完成再审，缺陷已经层层叠加，修复成本指数级上升。**

### 1.4 触发条件

#### 强制性触发（Mandatory）

| 时机 | 理由 |
|------|------|
| Subagent-driven development 中每个 task 完成后 | 在缺陷叠加之前抓住 |
| 完成一个 major feature 后 | 合并前的系统级审查 |
| 合并到 main 之前 | 最后防线 |

#### 可选触发（Optional but valuable）

| 时机 | 理由 |
|------|------|
| 卡住时 | 新鲜视角可能发现盲点 |
| 重构之前 | 基线检查——先知道当前有什么问题 |
| 修复复杂 bug 之后 | 确认修复没有引入新问题 |

### 1.5 不触发的场景

| 场景 | 理由 |
|------|------|
| 还没完成任何可审查的工作 | 没有 diff 可审 |
| 刚收到审查反馈还没消化 | 先消化——那是 `receiving-code-review` 的范畴 |
| 纯探索/实验性代码 | 不在"要合并"的路径上 |

---

## 2. 输入与输出

### 2.1 输入

| 输入 | 来源 | 必要性 | 用途 |
|------|------|:--:|------|
| **BASE_SHA** | `git rev-parse HEAD~1` 或 `origin/main` | 必须 | 审查范围的起点——"跟什么比" |
| **HEAD_SHA** | `git rev-parse HEAD` | 必须 | 审查范围的终点——"审到哪" |
| **DESCRIPTION** | 人工编写 | 必须 | 简要说明"做了什么"——注入审查上下文 |
| **PLAN_OR_REQUIREMENTS** | plan.md / tasks.md / spec.md | 必须 | "它应该做什么"——对照标准 |

### 2.2 输出——审查报告（固定格式）

```
审查报告
│
├─ Strengths                 做对了什么（具体，不是"looks good"）
│
├─ Issues
│   ├─ Critical (Must Fix)    bug / 安全 / 数据丢失 / 功能损坏
│   ├─ Important (Should Fix) 架构问题 / 缺失功能 / 错误处理差 / 测试缺口
│   └─ Minor (Nice to Have)  代码风格 / 优化机会 / 文档润色
│       │
│       每条带: File:line / What's wrong / Why it matters / How to fix
│
├─ Recommendations            代码质量/架构/流程的改进建议
│
└─ Assessment
    ├─ Ready to merge? [Yes | No | With fixes]
    └─ Reasoning: 1-2 句技术评估
```

### 2.3 审查报告的五维检查范围（来自 code-reviewer.md 模板）

| 维度 | 检查问题 |
|------|---------|
| **Plan alignment** | 实现是否匹配计划？偏离是合理改进还是问题性偏离？所有计划功能都到位了吗？ |
| **Code quality** | 关注点分离清晰？错误处理恰当？类型安全？DRY 但不过早抽象？边界条件处理了？ |
| **Architecture** | 设计决策合理？可扩展性和性能合理？安全问题？与周围代码的集成干净？ |
| **Testing** | 测试验证真实行为（不是 mock 的替身）？边界条件覆盖？关键集成点有集成测试？全部通过？ |
| **Production readiness** | schema 变更的迁移策略？向后兼容性考虑？文档完整？没有明显的 bug？ |

---

## 3. 执行流程

本 skill 的核心是一个 **3 步操作模式**——每一步有精确的命令或模板。

### 全流程概览

```
Step 1: 获取 Git SHA          Step 2: 分派 Reviewer Subagent    Step 3: 按反馈行动
───────────────────       ─────────────────────────────    ──────────────────
BASE_SHA=$(git rev-parse   用 Task 工具分派                    Critical → 立即修复
  HEAD~1)                  general-purpose agent             Important → 修复后再继续
HEAD_SHA=$(git rev-parse   填入 code-reviewer.md 模板         Minor → 记录，稍后处理
  HEAD)                    占位符:                            Reviewer 错了 → 推回
                           {DESCRIPTION}                    （带技术推理）
                           {PLAN_OR_REQUIREMENTS}
                           {BASE_SHA}                       ★ 接收反馈后使用
                           {HEAD_SHA}                         receiving-code-review
                                                              skill 消化
```

### Step 1 · 获取 Git SHA

```bash
BASE_SHA=$(git rev-parse HEAD~1)  # 或 origin/main——"跟什么比"
HEAD_SHA=$(git rev-parse HEAD)    # "审到哪"
```

两个 SHA 界定了一个精确的 diff 范围，reviewer subagent 只会看到这个范围内的变更，不被无关代码分散注意力。

### Step 2 · 分派 Reviewer Subagent（核心动作）

使用 `Task` 工具分派一个 `general-purpose` 类型的 subagent，填入 `code-reviewer.md` 模板。**关键设计决策**：reviewer 不继承你的 session 上下文——它只得到你精心构造的那份 prompt。

模板的核心结构（`code-reviewer.md`，122 行）：

```
你是 Senior Code Reviewer，审查已完成的代码变更。

输入:
  DESCRIPTION: "[做了什么]"
  PLAN_OR_REQUIREMENTS: "[它应该做什么]"
  BASE_SHA..HEAD_SHA: [git diff 范围]

五维检查: Plan alignment / Code quality / Architecture / Testing / Production readiness

输出格式:
  Strengths → Issues(Critical/Important/Minor) → Recommendations → Assessment

规则:
  ✅ 按实际严重度分类 / 具体(文件:行号) / 解释为什么重要 / 承认做得好的 / 给出明确裁决
  ❌ 不检查就说"looks good" / 把 nitpick 标成 Critical / 对没读的代码给反馈 / 模糊("improve error handling") / 避免给出明确裁决
```

### Step 3 · 按反馈行动

收到审查报告后的优先级：

```
Critical (Must Fix)    → 立即修复——不修不能继续
Important (Should Fix) → 修复后再继续下一步
Minor (Nice to Have)   → 记录，稍后处理
Reviewer 错了          → 推回（带技术推理）
```

收到反馈后的消化过程应使用 `receiving-code-review` skill（见 §6 协作关系）。

---

## 4. 依赖与前置条件

### 4.1 硬性前置条件

| 条件 | 检查方式 | 失败处理 |
|------|---------|---------|
| **有可审查的代码变更** | `git diff {BASE}..{HEAD}` 非空 | 没有 diff → 没什么可审 |
| **能确定 BASE_SHA 和 HEAD_SHA** | `git rev-parse` | 没有 git → 无法做 diff-based review |
| **有计划/需求文档可对照** | plan.md / tasks.md / spec.md 存在 | 无法做 plan alignment 检查——reviewer 只能做代码质量审查 |

### 4.2 软性前置条件

| 条件 | 缺失时 |
|------|--------|
| 测试套件 | reviewer 无法验证"全部测试通过"——标注 |
| 架构决策文档 | reviewer 无法判断设计是否合理——只能做通用评估 |

### 4.3 对外部 skill 的依赖

| 依赖 | 用途 | 关系类型 |
|------|------|:--:|
| `receiving-code-review` | 收到审查报告后消化、验证、实施 | **下游配对**——审查循环的另一端 |

---

## 5. 配置与扩展点

### 5.1 核心配置：code-reviewer.md 模板

模板是本 skill 的心脏——它定义了 reviewer 的行为、检查维度、输出格式和 DO/DON'T 规则。模板中的所有占位符（`{DESCRIPTION}`、`{PLAN_OR_REQUIREMENTS}`、`{BASE_SHA}`、`{HEAD_SHA}`）都是可替换的输入。

### 5.2 审查触发时机的扩展

| 扩展点 | 示例 |
|--------|------|
| 新增强制性触发点 | "在修改共享 schema 后必须审查" |
| 新增可选触发点 | "在引入新依赖后审查" |
| 调整触发频率 | 简单 task 可以合并审查（每 2-3 个 task 审一次） |

### 5.3 审查维度的扩展

模板中的"What to Check"五维可以扩展：

| 扩展维度 | 检查问题 |
|---------|---------|
| 设计系统合规（前端项目） | 是否内联了 hex 值？是否走了 token？ |
| 宪法合规（有 constitution 的项目） | 是否违反项目宪法的任意条款？ |
| 国际化/i18n | 是否有硬编码字符串？ |
| 性能 | 是否有 N+1 查询？不必要的重渲染？ |

### 5.4 Issue 严重度的校准

模板给出了明确的严重度定义，防止 reviewer 把 nitpick 标成 Critical：

| 级别 | 定义 | 示例 |
|------|------|------|
| **Critical** | bug / 安全问题 / 数据丢失风险 / 功能损坏 | SQL 注入、越权、数据静默丢失 |
| **Important** | 架构问题 / 缺失功能 / 错误处理差 / 测试缺口 | 缺少输入校验、无错误态处理 |
| **Minor** | 代码风格 / 优化机会 / 文档润色 | 魔法数字、缺少注释 |

### 5.5 不可配置的核心约束

| # | 约束 | 理由 |
|---|------|------|
| 1 | **绝不跳过审查因为"很简单"** | "简单的改动"是 bug 的高发区——人脑对"简单"的判断不可靠 |
| 2 | **绝不忽略 Critical issue** | 不修就不能继续 |
| 3 | **绝不带着未修复的 Important issue 继续** | 缺陷叠加——后续代码建立在已知问题之上 |
| 4 | **不做表演性认同** | 如果 reviewer 错了，推回（技术推理） |
| 5 | **Reviewer 不继承 session 上下文** | 保持审查者聚焦于工作产物，不被思考过程干扰 |

---

## 6. 与其他 skill 的协作关系

### 6.1 审查循环——与 receiving-code-review 的配对

这是本 skill 最核心的协作关系：

```
         requesting-code-review           receiving-code-review
         (本 skill)                       (配对 skill)
         ─────────────────────           ─────────────────────
         "我完成了，该审了"               "收到反馈，我来消化"
              │                                    │
              │ 产出审查报告                        │ 读取审查报告
              │ (Strengths / Issues /              │ 验证每条反馈
              │  Assessment)                       │ 评估技术正确性
              │                                    │ 逐条实施修复
              └───────────┬────────────────────────┘
                          │
                    审查报告是两端的接口契约
```

### 6.2 与工作流 skill 的集成

| 工作流 skill | 本 skill 的集成方式 |
|-------------|------------------|
| **subagent-driven-development** | 每个 task 之后强制审查——在 bug 叠加之前抓住 |
| **executing-plans** | 每个 task 之后或自然检查点审查——拿到反馈→应用→继续 |
| **run-feature** | Step 4 用本 skill 做 5 维扫描——全部 task 绿后的系统性审查 |
| **finishing-a-development-branch** | 合并前的最后审查 |

### 6.3 与其他审查/调试 skill 的关系

| skill | 关系 |
|-------|------|
| `verification-before-completion` | 互补——都强调"验证后再声称完成"；本 skill 把验证外包给独立 reviewer |
| `systematic-debugging` | 下游——如果审查发现了需要调试的 bug |
| `test-driven-development` | 下游——如果审查发现了测试缺口 |

---

## 7. 边界条件与错误处理

### 7.1 Git SHA 相关的边界

| 场景 | 处理 |
|------|------|
| `HEAD~1` 不存在（第一次 commit） | 用 `origin/main` 或项目初始 commit 作为 BASE |
| 工作区有未提交的变更 | 先 commit，再审查——不审未提交的 diff |
| 大量 commit（数百个） | 考虑缩小范围——选上一个审查点之后的 SHA |

### 7.2 Reviewer Subagent 的边界

| 场景 | 处理 |
|------|------|
| Reviewer 返回空报告 | 检查 diff 是否非空、模板是否正确填入 |
| Reviewer 把所有问题都标成 Critical | 校准——提醒 reviewer "按实际严重度分类，不是所有都是 Critical" |
| Reviewer 说"looks good"但明显没有检查 | 模板的 DO/DON'T 规则已禁止——重新分派或人工抽查 |
| Reviewer 的反馈与 plan 冲突但 plan 可能过时 | 在 `receiving-code-review` 中做技术判断——反馈未必正确 |

### 7.3 审查频率的边界

| 场景 | 处理 |
|------|------|
| 一个 task 非常小（一行改动） | 模板说"不要跳过因为很简单"——仍然审。简单的改动是 bug 高发区 |
| 连续多个 task 密集完成 | 可以每 2-3 个 task 合并审查一次，但不跳过 |
| 审查本身比改动还耗时 | 这是正常的——审查的价值在于"没发现的问题"乘以"发现后的修复成本" |

### 7.4 Red Flags 的边界（skill 明确禁止）

| 禁止行为 | 理由 |
|---------|------|
| **跳过审查因为"很简单"** | 简单改动是 bug 高发区 |
| **忽略 Critical issues** | 不修就不能继续——构成阻塞 |
| **带着未修复的 Important issues 继续** | 后续代码会建立在已知问题之上 |
| **与有效的技术反馈争论** | 如果反馈是技术正确的，接受它——不要防御性争论 |

---

## 8. 设计哲学

### 8.1 核心哲学：Review early, review often

这是本 skill 最根本的原则。它把审查从"发布前的仪式"变成了"每个开发单元完成后的例行检查"。

```
传统模式                            本 skill 的模式
──────────                        ─────────────────
开发 → 开发 → 开发 → 审查         开发 → 审查 → 开发 → 审查
         ↑                              ↑       ↑
    缺陷层层叠加                   在最小单元抓住缺陷
    修复成本指数级                 修复成本最小
```

### 8.2 审查者独立性——不继承 session 上下文

这是与 `receiving-code-review` 共享的设计哲学，但作用于另一端：

> The reviewer gets precisely crafted context for evaluation — never your session's history. This keeps the reviewer focused on the work product, not your thought process.

审查者只看**产物**（代码 diff + 计划），不看**过程**（你是怎么想的、中间经历了什么）。这有两个好处：① 审查者不被你的思考过程干扰——如果代码本身不清楚，思考过程再清楚也没用；② 你的 session 上下文保留给继续的协调工作。

### 8.3 结构化输出——不是"looks good"，是可操作的问题清单

模板强制审查者产出结构化的、可操作的输出：

- **Strengths** 在前——不是礼貌，是帮实现者建立对反馈的信任（"审查者确实认真看了"）
- **Issues 三级分类**——不是所有问题同等重要。Critical 阻塞继续，Minor 可以稍后
- **每条带 file:line**——不是"改进错误处理"，是 `search.ts:25-27, Invalid dates silently return no results`
- **Assessment 给出明确裁决**——"Ready to merge: Yes/No/With fixes"——不是一个模糊的建议

### 8.4 审查维度覆盖"代码质量"的五面

模板定义了五个正交的检查维度：

```
Plan alignment ─┬─ Code quality ─┬─ Architecture ─┬─ Testing ─┬─ Production readiness
"做对了吗"       "写得好吗"       "设计合理吗"      "测到位了吗"   "能上线吗"
```

这五个维度覆盖了从"是否符合需求"到"能安全上线"的完整链条。任何一个维度有缺口，都应该在对应的 Issue 级别中反映出来。

### 8.5 "不要跳过因为很简单"——对认知偏差的防御

> Never skip review because "it's simple"

这是对一种常见认知偏差的精确防御：**人脑对"简单"的判断不可靠。** 一行改动的 typo fix 可能引入语法错误；一个"简单"的配置变更可能破坏 CI。审查的成本（分派一个 subagent）远低于不审查带来的风险 × 发生概率。

### 8.6 模板化——让"请求审查"从主观判断变成可复现流程

本 skill 的价值很大程度在 `code-reviewer.md` 模板里。它做了三件事：

1. **标准化了审查者的角色**——你是 Senior Code Reviewer，不是"随便看看"
2. **标准化了审查的维度**——Plan alignment / Code quality / Architecture / Testing / Production readiness
3. **标准化了产出的格式**——Strengths → Issues(C/I/M) → Recommendations → Assessment

这使得每次审查的产出是可比较的、可跟踪的、可自动化消费的。

### 8.7 与 superpowers CLAUDE.md 的哲学一致性

| Superpowers CLAUDE.md 原则 | 本 skill 中的体现 |
|--------------------------|-----------------|
| "One problem per PR" | 每个 task 后审查——scope 小而精 |
| "Understand the problem before contributing" | 审查者必须读 plan/requirements 作为对照标准 |
| "PR requires human review" | Assessment 给出明确裁决，但最终由人决定 |
| "Fabricated content will be closed" | 模板禁"对没读的代码给反馈" |
| "Technical correctness over social comfort" | 如果 reviewer 错了，推回（技术推理） |

---

## 附录 A：审查报告格式速查

```
### Strengths
[做得好的——具体，不是"looks good"]

### Issues
#### Critical (Must Fix)
[bug/安全/数据丢失/功能损坏]
  - File:line
  - What's wrong
  - Why it matters
  - How to fix

#### Important (Should Fix)
[架构/缺失功能/错误处理/测试缺口]

#### Minor (Nice to Have)
[代码风格/优化/文档]

### Recommendations
[改进建议]

### Assessment
**Ready to merge?** [Yes | No | With fixes]
**Reasoning:** [1-2 句技术评估]
```

## 附录 B：与 receiving-code-review 的契约接口

```
requesting-code-review 产出              receiving-code-review 消费
──────────────────────────              ──────────────────────────
Strengths                         →    建立信任基线
Critical Issues (file:line)      →    立即修复（阻塞）
Important Issues (file:line)     →    修复后再继续
Minor Issues                     →    记录，稍后处理
Assessment ("Ready to merge?")   →    目标状态——修复后达到"Yes"
```

---

> **结论**：`requesting-code-review` 与 `receiving-code-review` 是审查循环的一体两面。如果说 `receiving-code-review` 定义了"如何消化反馈"（验证、评估、推回、实施），本 skill 定义的是"如何产生反馈"——何时审、审什么、怎么审、产出什么格式的报告。它最精妙的设计在于 **`code-reviewer.md` 模板**——这不是一个简单的"你去审一下"的指令，而是一份 122 行的审查者行为规范：定义了角色（Senior Code Reviewer）、检查维度（五个正交面）、输出格式（Strengths→Issues→Assessment）、以及明确的 DO/DON'T 规则（不检查就说"looks good"是禁止的）。这使得"请求审查"从主观判断变成了可复现的工程流程。
