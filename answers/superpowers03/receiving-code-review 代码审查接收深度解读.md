# receiving-code-review · 代码审查接收深度解读

> **源文件**：`superpowers-main/skills/receiving-code-review/SKILL.md`（213 行）  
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

`receiving-code-review` 是**如何接收和消化代码审查反馈的行为规范 skill**——它不教你怎么做 code review（那是 `requesting-code-review` 的职责），而是教你在收到审查反馈后，如何验证、评估、回应、实施。它的核心立场是：**外部反馈 = 需要评估的建议，不是必须服从的命令。**

### 1.2 在 superpowers 体系中的位置

```
                    superpowers 体系
                          │
    ┌─────────────────────┼─────────────────────┐
    │                     │                     │
 产出类 skill          接收类 skill          审查类 skill
 (TDD/writing-plans)   ← 本 skill            (requesting-code-review)
    │                     │                     │
 如何写出代码         如何消化别人的反馈      如何审查别人的代码
                         │
                    "Verify before implementing.
                     Ask before assuming.
                     Technical correctness
                     over social comfort."
```

它与 `requesting-code-review` 的关系：后者定义"如何审查代码并产出反馈"，本 skill 定义"如何接收那份反馈并做出技术判断"——两者是审查循环的两端。

### 1.3 触发条件

| 触发方式 | 示例 |
|---------|------|
| 收到任何代码审查反馈 | PR review comments、人工 code review、外部 reviewer 的修改建议 |
| 反馈不清楚或有疑问 | 「这个建议是什么意思？」「这真的适用于我们这个栈吗？」 |
| 反馈看起来可能不对 | 建议可能破坏现有功能、违反项目架构决策、或不符合技术栈 |
| 收到多条目反馈 | 「Fix items 1-6」——需要先理清再逐个实施 |

### 1.4 不触发的场景

| 场景 | 理由 |
|------|------|
| 自己做 code review 给别人反馈 | 那是 `requesting-code-review` 的职责 |
| 没有收到任何外部反馈 | 不需要"接收"任何东西 |
| 反馈是纯信息性的（无需行动） | 不需要评估/实施流程 |

---

## 2. 输入与输出

### 2.1 输入

| 输入 | 来源 | 必要性 | 用途 |
|------|------|:--:|------|
| **代码审查反馈** | 你的 human partner / 外部 reviewer / PR comments | 必须 | 待评估和实施的建议 |
| **反馈来源身份** | 上下文（是老板还是外部 reviewer） | 必须 | 决定处理策略——信任 vs 怀疑 |
| **当前代码库状态** | 项目源码 | 必须 | 验证反馈是否真的适用于这个代码库 |
| **项目架构决策/历史原因** | CLAUDE.md / constitution / 历史 commit | 条件式 | 判断反馈是否与既定决策冲突 |
| **现有测试套件** | tests/ 目录 | 条件式 | 验证修改不引入回归 |

### 2.2 输出

| 输出 | 形式 | 说明 |
|------|------|------|
| **澄清问题** | 对 unclear items 的追问 | 在理解全部之前不实施任何东西 |
| **技术推回** | 带技术推理的 reasoned pushback | 建议有误时——引用代码/测试/架构依据 |
| **YAGNI 反驳** | grep 结果 + YAGNI 论证 | 建议实现一个无调用方的功能时 |
| **代码修改** | 逐个实施的 commit | 按优先级顺序：blocking → simple → complex |
| **回归验证** | 全量测试通过 | 确认无回归 |

---

## 3. 执行流程

本 skill 的核心是一个 **6 步响应模式**，每一步有明确的进入条件和动作。

### 全流程概览

```
收到代码审查反馈
       │
       ▼
Step 1: READ                  完整阅读全部反馈，不做任何反应
       │
       ▼
Step 2: UNDERSTAND            用自己的话重述技术要求（或追问澄清）
       │                      ┌─ 有不清楚的条目？
       │                      │   → STOP. 不实施任何东西
       │                      │   → 先问清楚全部不清楚的条目
       │                      └─ 全部清楚 → 继续
       ▼
Step 3: VERIFY                对照代码库实际验证
                              ├─ 技术上正确吗？
                              ├─ 会破坏现有功能吗？
                              ├─ 当前实现有它的理由吗？
                              └─ Reviewer 理解完整上下文吗？
       │
       ▼
Step 4: EVALUATE              技术判断：适合这个代码库吗？
       │                      ┌─ 适合 → Step 5 实施
       │                      ├─ 不适合 → Push back（技术推理）
       │                      └─ 无法验证 → 说明限制，问方向
       ▼
Step 5: RESPOND               技术确认 或 有理据推回
       │                      （绝不做表演性认同）
       ▼
Step 6: IMPLEMENT             逐条实施，每条独立测试
                              blocking → simple → complex
                              → 验证无回归
```

### Step 1 · READ（完整阅读，不做反应）

> Complete feedback without reacting.

这是一个"冷却步骤"——阻止本能的第一反应（无论是"太好了我马上改"还是"这不对"）。先读完全部，再进入理性分析。

### Step 2 · UNDERSTAND（理解——或追问）

用自己的话重述每一条反馈的技术要求。如果有条目不清楚：

```
❌ WRONG: 先实施清楚的 1,2,3,6，不清楚的 4,5 以后再问
✅ RIGHT: "Understand items 1,2,3,6. Need clarification on 4 and 5 before proceeding."

WHY: 条目可能相关。部分理解 = 错误实施。
```

**"先澄清全部再动手"是本 skill 最核心的纪律之一**——不清楚的条目可能和被实施的条目有依赖关系。

### Step 3 · VERIFY（对照代码库验证）

对照代码库实际验证每一条反馈：

```
对每条反馈:
  ├─ 技术上对这个代码库正确吗？
  ├─ 会破坏现有功能吗？
  ├─ 当前实现为什么这么做？（历史原因/兼容性/架构决策）
  └─ Reviewer 是否理解完整的上下文？
```

### Step 4 · EVALUATE（技术判断）

基于 Step 3 的验证结果，做出技术判断：

| 判断结果 | 下一步 |
|---------|--------|
| 反馈正确且适用 | → Step 5 确认 → Step 6 实施 |
| 反馈会破坏现有功能 | → Push back（技术推理） |
| 反馈违反 YAGNI（无调用方） | → Push back（grep 证据） |
| 反馈与既定架构决策冲突 | → **停下来**，与 human partner 讨论 |
| 无法验证（缺信息/平台/环境） | → 说明限制："我无法在缺少 X 的情况下验证这个。我应该[调查/询问/继续]？" |

### Step 5 · RESPOND（技术确认或推回）

**禁止的回应**（skill 用全部大写的 NEVER 强调）：

| ❌ NEVER | ✅ INSTEAD |
|----------|-----------|
| "You're absolutely right!" | Restate the technical requirement |
| "Great point!" / "Excellent feedback!" | Ask clarifying questions |
| "Thanks for catching that!" | Push back with technical reasoning if wrong |
| "Thanks for [anything]" | Just start working (actions > words) |
| 任何感恩表达 | 陈述修复：`"Fixed. [Brief description]"` |

**"为什么不要感谢"的哲学理由**：行动说话。直接修。代码本身就证明你听到了反馈。感谢是冗余噪音。

### Step 6 · IMPLEMENT（逐条实施）

```
实施顺序（不可打乱）:
  1. 先澄清全部不清楚的条目
  2. Blocking issues（会崩的、安全相关的）
  3. Simple fixes（typo、import）
  4. Complex fixes（重构、逻辑改动）
  5. 每条修复独立测试
  6. 验证无回归
```

**"一条一条修、每条独立测"是实施纪律的核心**——批量修改后一起测，出了问题不知道哪条改坏的。

---

## 4. 依赖与前置条件

### 4.1 硬性前置条件

| 条件 | 检查方式 | 失败处理 |
|------|---------|---------|
| **收到代码审查反馈** | 存在 PR review comments / 人工反馈 | 没有反馈就不需要本 skill |
| **能访问代码库** | 能 grep、读源码、跑测试 | 无法验证反馈 |

### 4.2 软性前置条件

| 条件 | 缺失时 |
|------|--------|
| 项目架构决策文档（CLAUDE.md/constitution） | 无法判断反馈是否与既定决策冲突——标注并询问 human partner |
| 测试套件 | 无法做回归验证——标注风险 |
| 对 reviewer 完整上下文的了解 | 评估时偏保守——不确定时问 human partner |

### 4.3 对外部 skill 的依赖

本 skill 是行为规范，不是执行器——它不依赖其他 skill，但它的 Step 6（实施修复）可能触发 `test-driven-development` 或 `systematic-debugging`。

---

## 5. 配置与扩展点

### 5.1 核心配置：反馈来源决定了处理策略

本 skill 将反馈分为两个来源，策略完全不同：

| 维度 | 来自 Human Partner | 来自 External Reviewer |
|------|-------------------|----------------------|
| 信任级别 | **Trusted**——理解后即可实施 | **怀疑但认真检查** |
| 是否仍需澄清 | 范围不清楚时仍然要问 | 同样要问 |
| 验证强度 | 基本验证 | 五步全面验证 |
| 推回门槛 | 低——发现冲突直接讨论 | 需要充分的技术推理 |
| 冲突处理 | 与老板直接讨论 | **停下来**，先与老板讨论 |

### 5.2 YAGNI 检查——可复用的验证模式

skill 给出了一个可复用的 YAGNI 验证模式：

```
IF reviewer 建议"实现一个专业的 X"：
  grep 代码库 → 找实际调用方

  IF 无调用方: "This endpoint isn't called. Remove it (YAGNI)?"
  IF 有调用方: 那就好好实现它
```

这个模式可以扩展到任何"reviewer 建议增加功能/抽象"的场景。

### 5.3 安全词机制——扩展点

skill 内置了一个独特的安全词：

> **"Strange things are afoot at the Circle K"**

当你不方便直接推回（社交压力/层级问题）时，说这句话作为信号，让 human partner 介入。这是一个精心设计的解压阀——承认技术讨论有时不只是技术问题。

### 5.4 不可配置的核心约束

| # | 约束 | 理由 |
|---|------|------|
| 1 | **绝不做表演性认同** | Technical correctness > social comfort |
| 2 | **先验证再实施** | Blind implementation = 引入 bug |
| 3 | **不清楚先问全，再动手** | 条目可能相关，部分理解=错误实施 |
| 4 | **逐条实施，每条独立测试** | 批量修改后无法定位问题来源 |
| 5 | **不说谢谢** | Actions speak. 代码本身就证明你听到了 |

---

## 6. 与其他 skill 的协作关系

### 6.1 调用关系图

```
requesting-code-review               human partner / external reviewer
（产出审查反馈）                           │
        │                                  │
        └──────────┬───────────────────────┘
                   │ 审查反馈
                   ▼
        receiving-code-review ← 本 skill
        （接收 + 验证 + 评估 + 回应 + 实施）
                   │
                   │ 实施修复时可能触发
                   ▼
        test-driven-development / systematic-debugging
```

### 6.2 与兄弟 skill 的关系

| skill | 关系 | 说明 |
|-------|------|------|
| `requesting-code-review` | **审查循环的另一端** | 那个 skill 定义"如何产出反馈"；本 skill 定义"如何消费反馈" |
| `verification-before-completion` | **互补** | 都强调"验证后再声称完成"；本 skill 把它落地到"收到反馈→验证后再实施" |
| `systematic-debugging` | **下游** | 如果反馈指出一个 bug，修复时走 systematic-debugging 的方法 |
| `test-driven-development` | **下游** | 实施修复时走 RED→GREEN 循环 |

### 6.3 与 run-feature 的协作

`run-feature` 的 Step 4 用 `requesting-code-review` 产出审查反馈，然后调用本 skill 来消化那份反馈——这是两个 skill 在本项目中最直接的串联场景。

---

## 7. 边界条件与错误处理

### 7.1 不清楚的反馈——本 skill 最高发故障点

| 场景 | 错误做法 | 正确做法 |
|------|---------|---------|
| 7 条反馈中 2 条不清楚 | 先实施清楚的 5 条，"不清楚的以后再问" | **STOP.** 全部问清楚再动手——条目可能相关 |
| 反馈用词模糊（"把这个改好一点"） | 猜测意图然后实施 | 追问："你指的是 X 还是 Y？具体期望什么结果？" |
| 反馈涉及你不熟悉的领域 | 瞎猜 + 实施 | 说明限制："我不熟悉这个领域。需要调查 [X] 才能验证。" |

### 7.2 反馈可能错误的边界

| 场景 | 处理 |
|------|------|
| 建议会破坏现有功能 | Push back——引用会受影响的代码/测试 |
| 建议违反 YAGNI | grep 代码库——"这东西没有调用方，删掉（YAGNI）？" |
| 建议与老板之前的决策冲突 | **停下来，先和老板讨论**——不要自己决定忽略老板的决策 |
| Reviewer 缺乏完整上下文 | Push back——解释为什么当前实现是这样的（历史原因/兼容性） |
| 你无法验证（缺平台/环境） | 诚实说明："I can't verify this without [X]. Should I [investigate/ask/proceed]?" |

### 7.3 推回错误的边界（你推回去了，但推错了）

skill 给出了纠正错误推回的规范：

```
✅ "You were right - I checked [X] and it does [Y]. Implementing now."
✅ "Verified this and you're correct. My initial understanding was wrong because [reason]. Fixing."

❌ 长道歉
❌ 为你为什么推回做辩护
❌ 过度解释
```

**陈述事实，继续前进。** 不需要道歉表演，也不需要辩护。

### 7.4 实施顺序的边界

| 场景 | 处理 |
|------|------|
| 想批量修改后一起测 | **禁止**——逐条实施，每条独立测试 |
| 想跳过 blocking issues 先做简单的 | **禁止**——blocking（崩溃/安全）永远最先 |
| 想不做回归测试就声称完成 | **禁止**——验证无回归是实施的第 6 步 |

### 7.5 社交压力的边界

| 场景 | 处理 |
|------|------|
| 社交压力让你想说"Great point!" | 改成陈述技术要求 |
| 不便直接推回（层级/社交原因） | 使用安全词："Strange things are afoot at the Circle K" |
| Reviewer 是权威但建议确实有误 | 用技术推理推回——权威不改变技术正确性 |

---

## 8. 设计哲学

### 8.1 核心哲学：外部反馈 = 需要评估的建议，不是必须服从的命令

这是本 skill 最根本的立场。它刻意把"接收代码审查"从社交行为重新定义为技术行为：

```
传统理解                              本 skill 的理解
─────────                          ─────────────────
审查者是权威 → 服从             审查者是协作者 → 评估
"好的我马上改"                   "让我先验证一下"
怕得罪 reviewer                 技术正确性 > 社交舒适
感谢是礼貌                      感谢是噪音，行动说话
```

### 8.2 "禁止表演性认同"——最激进也最精确的设计决策

本 skill 用全部大写的 NEVER 禁止了几乎所有 agent 默认会做的事：

> **NEVER:** "You're absolutely right!" | "Great point!" | "Excellent feedback!" | "Thanks for anything"

这不是反社会，而是精准的工程判断：**agent 在收到反馈后本能地先用礼貌语开头，这浪费 token、稀释信息密度、并可能掩盖"我没理解"的事实。** 去掉所有社交润滑，剩下的就是技术判断——这才是 code review 应该有的东西。

### 8.3 "先澄清全部再动手"——部分理解 = 错误实施

这是一个反直觉但正确的纪律。直觉是"先把清楚的做了，不清楚的后面再问"——这看似高效，但忽略了"不清楚的条目可能与清楚的条目有语义依赖"。

skill 的立场是：**宁可阻塞等待澄清，也不基于部分理解实施。**

### 8.4 实施优先级——不是 FIFO，而是按影响排序

```
blocking (崩溃/安全) > simple (typo/import) > complex (重构/逻辑)
```

这不是任意的——blocking 最先是因为它们最危险（不修可能阻断 CI/造成安全漏洞）；simple 其次是因为它们快速（修完立即验证，建立节奏）；complex 最后是因为它们需要最大的认知投入（此时前面两类已经清掉，可以专注）。

### 8.5 安全词机制——承认技术讨论不总是"纯技术"的

> "Strange things are afoot at the Circle K"

这个看似玩笑的安全词背后是一个严肃的承认：**有时候你不方便直接说"你这个建议不对"——可能因为 reviewer 是你的老板、客户、或者你不想在公开 PR 上起冲突。** 安全词提供了一个无损的升级路径：说一句无害的话，让 human partner 来接这个球。

### 8.6 推回错误的纠正——不需要道歉，陈述事实

> ❌ 长道歉 / 辩护 / 过度解释
> ✅ "You were right. My understanding was wrong because [X]. Fixing."

这是"去掉社交噪音"哲学的延伸——道歉、辩护、过度解释都是社交噪音。它们不改变"我需要修正"这个事实，只是浪费所有人的时间。

### 8.7 与 superpowers CLAUDE.md 的哲学一致性

| Superpowers CLAUDE.md 原则 | 本 skill 中的体现 |
|--------------------------|-----------------|
| "PR requires human review" | Step 3 VERIFY——对照代码库实际验证 |
| "Understand the problem before contributing" | Step 2 UNDERSTAND——先用自己的话重述 |
| "One problem per PR" | 逐条实施，每条独立测试 |
| "Fabricated content will be closed" | Step 3——不基于猜测实施 |
| "Technical correctness over social comfort" | **核心原则** |

---

## 附录 A：回应模式速查

| 场景 | 回应 |
|------|------|
| 反馈清晰且正确 | `"Fixed. [Brief description of what changed]"` |
| 反馈清晰但会破坏现有功能 | `"This would break [X]. Current impl exists because [reason]. Alternative approach?"` |
| 反馈建议实现"专业的 X"，但无调用方 | `"Grepped codebase - nothing calls this. Remove it (YAGNI)?"` |
| 反馈不清楚 | `"Need clarification on [specific item] before implementing."` |
| 反馈与老板之前的决策冲突 | Stop → 与老板讨论 |
| 无法验证 | `"I can't verify this without [X]. Should I investigate/ask/proceed?"` |
| 你推回去了，但推错了 | `"You were right - checked [X] and it does [Y]. Implementing now."` |
| 不便直接推回 | `"Strange things are afoot at the Circle K"` |

## 附录 B：禁止用语清单

```
❌ "You're absolutely right!"
❌ "Great point!"
❌ "Excellent feedback!"
❌ "Thanks for catching that!"
❌ "Thanks for [anything]"
❌ 任何感恩表达
❌ 长道歉
❌ 过度解释
❌ 先实施再追问
❌ 批量修改后一起测
```

---

> **结论**：`receiving-code-review` 可能是整个 superpowers 体系中最"反社交"、也最诚实的行为规范 skill。它把"接收代码审查"从社交仪式重新定义为技术评估流程——外部反馈不是命令，是需要验证的建议；技术正确性高于社交舒适；行动优于语言。它最激进的设计——**禁止说谢谢**——不是为了刻薄，而是为了精确：当 agent 说"Great point! Let me fix that"时，它可能根本没有理解那个 point。去掉所有社交润滑后，剩下的就是纯技术判断——这才是 code review 应该有的东西。
