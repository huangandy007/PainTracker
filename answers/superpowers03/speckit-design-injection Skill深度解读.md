# speckit-design-injection Skill 深度解读

> **解读对象**：`.claude/skills/speckit-design-injection/`（SKILL.md + 3 份 references）
> **解读日期**：2026-06-17
> **分析方法**：8 维度结构化分析

---

## 目录

1. [定位与触发条件](#1-定位与触发条件)
2. [输入与输出](#2-输入与输出)
3. [执行流程](#3-执行流程)
4. [依赖与前置条件](#4-依赖与前置条件)
5. [配置与扩展点](#5-配置与扩展点)
6. [与其他 Skill 的协作关系](#6-与其他-skill-的协作关系)
7. [边界条件与错误处理](#7-边界条件与错误处理)
8. [设计哲学](#8-设计哲学)

---

## 1. 定位与触发条件

### 1.1 Skill 定位

`speckit-design-injection` 解决的是一个**工作流时序倒置问题**。在理想化的 Spec-Kit
流程中，DESIGN.md 在项目第一天就存在，`/speckit.plan` 从一开始就能引用它。但现实中，
用户往往是**先跑完 spec-kit 的多轮 specify→clarify→plan→tasks，后来才拿到设计产出物**
（Stitch 下载 / Figma 导出 / Claude Design 输出 / 手写 DESIGN.md）。

这个 Skill 的定位是**桥接器**——把"迟到"的设计系统注入到"已完成"的 Spec-Kit 产物中，
不推翻已有的 spec/clarify 工作，只更新前端相关的 plan/tasks。

### 1.2 触发关键词

Skill 的 description frontmatter 内置了密集的中英文触发短语，覆盖 6 类用户表达：

| 用户表达模式 | 示例触发句 |
|-------------|-----------|
| "已完成 spec-kit + 刚拿到设计" | "我已经跑完 spec-kit 又拿到了设计" |
| "DESIGN.md 不知道放哪" | "DESIGN.md 怎么融入已有 spec" |
| "Stitch 产出接入" | "Stitch 设计接入 spec-kit" |
| "Figma 导出接入" | "Figma 设计融入已有的 spec/plan" |
| "Claude Design 对接" | "Claude Design 怎么用到我已有的项目里" |
| "不想重跑" | "不想推倒重跑 spec-kit 但要加入设计" |

触发判断的核心逻辑不是关键词匹配，而是**前提条件检测**：只要用户同时拥有
(a) 已有的 spec.md/plan.md/tasks.md 文件 和 (b) 一个独立的设计产出物，
即使不显式提 "Spec-Kit"，这个 Skill 也适用。

### 1.3 明确的"不该触发"场景

SKILL.md 用专门的 "When NOT to use" 章节给出了 4 个反触发条件：

| 场景 | 为什么不触发 |
|------|------------|
| 全新项目，未跑过 Spec-Kit | 直接从 Step 1 把 DESIGN.md 放根目录，用正常 Spec-Kit 流程即可 |
| 手里没有设计产出物 | 本 Skill 是注入器，不是设计器——没有素材就无法注入 |
| 纯后端项目（无 UI） | 没前端就没设计系统可注入 |
| 设计改动极小（1-2 个颜色微调） | 直接改 DESIGN.md 即可，不需要走完整的 4 步注入流程 |

这个"不该触发"清单体现了 Skill 作者的克制——不是所有涉及设计的事都需要这个
Skill，它只解决"大规模注入已有 spec-kit 产物"这个特定问题。

---

## 2. 输入与输出

### 2.1 输入清单

Skill 要求 4 项前置输入，在 Prerequisites 表格中显式列出：

| 输入 | 验证方式 | 缺失时的行为 |
|------|---------|------------|
| Spec-Kit 已初始化 | `.specify/` 目录存在 | 停下来问用户 |
| ≥ 1 个 feature 有 plan + tasks | `specs/00X-*/plan.md` 和 `tasks.md` 存在 | 停下来问用户 |
| 设计产出物 | 以下任一：DESIGN.md / Stitch zip / Figma 导出 / Claude Design 输出 / HTML 原型 | 停下来问用户 |
| 项目根目录路径 | 用户能提供绝对路径 | 停下来问用户 |

Skill 的设计者明确写道："If anything is missing, ask the user to provide it
before continuing. Do not guess."——**绝不猜测**，缺什么就问什么。

此外，Step 2 还隐式要求了 3 份**运行时输入**（AI 需要主动读取的上下文文件）：
- DESIGN.md（设计系统全貌）
- specs/prd.md（业务背景和用户群信息）
- design-reference/ 下 2-3 个代表性页面（视觉风格参考）

### 2.2 输出产物

4 步各自有明确产出：

| Step | 产出物 | 性质 |
|------|--------|------|
| Step 1 | `DESIGN.md` 在根目录 + `design-reference/<source>-export/` 目录树 | 文件系统变更 |
| Step 2 | `.specify/memory/constitution.md` 新增 "Frontend Design System" 章节 | 治理文档变更 |
| Step 3 | 影响分析表（哪些 feature 涉及前端 UI，哪些不涉及） | 分析报告 |
| Step 4 | 更新后的 `plan.md`（新增前端章节）+ `tasks.md`（新增 [FE]/[BE]/[INT] 标签） | 计划文档变更 |

最关键的**非产出**：spec.md 和 clarify 后的 spec.md **永远不碰**。这是 Skill 的
核心承诺——"Business requirements don't change just because we added a design system."

### 2.3 成功标准

SKILL.md 末尾的 "What success looks like" 用 6 条可验证标准定义了完成态：

1. DESIGN.md 在项目根目录，被所有后续 Spec-Kit 运行引用
2. design-reference/ 有语义命名的页面
3. constitution.md 有抽象的前端设计系统原则（无 hex 值）
4. 涉及 UI 的 feature 的 plan.md 和 tasks.md 已更新
5. 纯后端 feature 未被触碰
6. `/speckit.implement` 能产出视觉匹配设计系统的代码

---

## 3. 执行流程

### 3.1 4 步流水线

Skill 的核心是一个线性 4 步流水线，每步有明确的 Gate：

```
Step 1 · 素材归位 ──→ Step 2 · 宪法注入 ──→ Step 3 · 影响识别 ──→ Step 4 · 选择性重跑
     │                     │                     │                     │
     └─ Gate: 文件到位     └─ Gate: 宪法更新     └─ Gate: 确认重跑清单  └─ Gate: 逐 feature 确认
```

### 3.2 Step 1：素材归位（Material Placement）

**目标**：把设计产出物放到 Spec-Kit 能可靠引用的标准位置。

**核心操作**：
- 复制 DESIGN.md 到项目根目录
- 创建 `design-reference/<source>-export/` 目录
- 将设计页面重命名为语义名（读 code.html 的 `<title>` 标签推断页面身份）
- 使用 `cp -r`（绝不 `mv`），保留原件作为备份

**关键设计决策——语义命名**：

SKILL.md 给出了明确的命名规则："rename to semantic names that match the feature
naming in specs/"。例如 Stitch 的 `_7` → `watchlist-zh`。这个规则不是装饰性的——
它让 Step 3 的"哪个页面对应哪个 feature"映射变为机械操作，消除了人工猜测。

**防覆盖检查**：在复制前检查 3 个冲突条件——DESIGN.md 已存在、design-reference/
已存在、prd.md 被重复包含。任何一个冲突都停下来问用户。

**适配器模式**：Step 1 的实际操作因设计来源而异。SKILL.md 将具体逻辑委托给了
`references/design-source-adapters.md`，后者为 4 种来源（Stitch / Figma /
Claude Design / 手写）定义了各自的映射规则。这种"主文件写骨架 + references
写适配器"的结构是 Skill 可扩展性的关键。

### 3.3 Step 2：宪法注入（Constitution Injection）

**目标**：把设计系统编码为**抽象、持久**的规则写入 constitution.md，让所有后续
`/speckit.plan` 和 `/speckit.tasks` 运行自动继承。

**核心约束——方向与值的分离**：

```
Constitution 写方向（抽象、持久、跨设计迭代不变）
DESIGN.md   写值（具体、可演化、随设计版本变化）
```

这是整个 Skill 最核心的设计原则。SKILL.md 用了对比示例：

```
✅ Constitution: "视觉规范的唯一来源是 DESIGN.md，颜色/字号/间距必须用其 token"
❌ Constitution: "主色是 #adc6ff" 或 "用 ashare-up token 表示涨"
```

为什么不抄值？因为如果 constitution 抄了 hex 值，当设计迭代时，constitution
就变成了过期快照而非长期契约。宪法应该活过 10 版 DESIGN.md 的更新。

**7 个必须覆盖的方向**：SKILL.md 在 Step 2 的 trigger prompt 模板中列出了
7 个必须从素材中抽取的原则方向，但不是让用户填——而是要求 AI 自己从
DESIGN.md / PRD / design-reference 中阅读和抽取。

**防 AI 漂移的硬约束**：Step 2 的 prompt 模板包含 3 条硬约束——
(a) 不抄 hex/token/组件/字体名 (b) 不确定的事列 Open Questions (c) 写完后
报告每条原则引用了素材的哪些段落。这些硬约束本质上是一个**AI 行为契约**，
防止 AI 把 DESIGN.md 的值 dump 进 constitution。

### 3.4 Step 3：影响识别（Impact Identification）

**目标**：扫描 specs/ 下所有 feature 目录，区分哪些涉及前端 UI（需要重跑），
哪些是纯后端（不需要动）。

**核心原则**：不盲目重跑所有 feature。重跑纯后端 feature 浪费时间且可能
回归已经完善的 plan。SKILL.md 明确写 "Re-running pure backend features
wastes time and risks regressing already-good plans."

**输出格式**：4 列表格——Feature 目录 / 是否含前端 / 是否需要重跑 / 对应
design-reference 哪个页面。

**Gap 检测**：如果某个涉及 UI 的 feature 在 design-reference/ 中找不到
对应页面，Skill 要求将这种情况标记为 gap——用户可能需要额外生成该页面，
或接受 AI 从零设计。

**用户 Gate**：输出表格后必须等用户确认才能进入 Step 4。Skill 写 "Do not
start re-running yet."

### 3.5 Step 4：选择性重跑（Selective Re-run）

**目标**：只对 UI-touching feature 重跑 `/speckit.plan` 和 `/speckit.tasks`。
跳过 `/specify` 和 `/clarify`——业务需求不变。

**plan.md 的更新方式**：
- 新增 "Frontend section"，列出 3 项：用哪些组件（DESIGN.md §Components 引用）、
  每个组件对应 DESIGN.md 的哪节、视觉参考样本路径
- **保留所有原有内容**：后端、数据流、集成、依赖、风险——一字不改

**tasks.md 的更新方式**：
- 每条任务加标签：`[FE]` / `[BE]` / `[INT]`
- `[FE]` 任务必须引用 3 项：DESIGN.md 章节、参考样本路径、使用的组件
- `[BE]` 任务保留原内容
- 重新评估并行组（[FE] 和 [BE] 通常可并行）

**逐个 feature 迭代**：SKILL.md 写 "one feature at a time. Re-running 5 features
in a single shot makes review impossible and bugs cascade."——一个一个来，跑完
一个停下来给用户确认，再跑下一个。

---

## 4. 依赖与前置条件

### 4.1 硬依赖（缺一不可）

| 依赖 | 类型 | 说明 |
|------|------|------|
| Spec-Kit 项目结构 | 文件系统 | `.specify/` 目录 + `specs/00X-*/` 目录结构 |
| 已完成的 feature 文档 | 文件系统 | ≥ 1 个 feature 有 `plan.md` + `tasks.md` |
| 设计产出物 | 文件系统 | DESIGN.md 或等效物 |
| `/speckit.constitution` Skill | Skill 系统 | Step 2 依赖此 Skill 执行宪法更新 |
| `/speckit.plan` Skill | Skill 系统 | Step 4 依赖此 Skill 重跑 plan |
| `/speckit.tasks` Skill | Skill 系统 | Step 4 依赖此 Skill 重跑 tasks |
| `cp -r` 命令 | Shell | Step 1 文件复制 |

### 4.2 软依赖（不同来源需要不同能力）

| 设计来源 | 额外依赖 |
|---------|---------|
| Stitch | 能读取 HTML `<title>` 标签推断页面身份 |
| Figma `.fig` 文件 | Figma 桌面端或 Figma MCP Server（打开 + Inspect 面板） |
| Figma MCP | Figma MCP Server 已配置在 `.mcp.json` 中 |
| Claude Design | MCP 连接（读取设计上下文） |
| 手写 DESIGN.md | 无额外依赖，但需要 AI 判断文档是否"够具体" |

### 4.3 无依赖的保障

Skill 不依赖任何外部网络服务、不依赖特定 IDE、不依赖特定操作系统。
所有操作（文件复制、文本读取、constitution 更新）都是本地文件系统操作。

---

## 5. 配置与扩展点

### 5.1 配置项

Skill 本身**没有用户可配置的参数**——所有行为由 SKILL.md 中的规则硬编码。
但有一些隐式的配置点：

| 配置点 | 位置 | 说明 |
|--------|------|------|
| constitution.md 路径 | Step 2 | 硬编码为 `.specify/memory/constitution.md` |
| design-reference 目录名 | Step 1 | 硬编码为 `design-reference/`，子目录为 `<source>-export/` |
| DESIGN.md 位置 | Step 1 | 硬编码为项目根目录 |
| 并行组策略 | Step 4 | "usually [FE] and [BE] can run in parallel"（可覆盖） |

### 5.2 扩展点

Skill 通过以下机制实现了良好的扩展性：

**1. 设计来源适配器（最核心的扩展点）**

`references/design-source-adapters.md` 为 4 种设计来源定义了各自的映射规则。
如果要支持新的设计来源（如 Penpot / Sketch / InVision），只需在这个文件中
新增一节。Step 1 的主流程不需要修改。

当前支持的来源：
- A. Google Stitch（最详细的适配器——因为 Stitch 产出结构最固定）
- B. Figma（覆盖 3 种导出方式：`.fig` 文件 / MCP / 手动导出）
- C. Claude Design（代码即参考，非生产代码）
- D. 手写 DESIGN.md（附带"何时拒绝"的判断标准）
- E. 混合来源（多种来源合并为一份 DESIGN.md）

**2. Prompt 模板国际化**

`references/prompts.md` 为全部 4 步提供了中英文双版本 prompt 模板。
用户可以选择用中文或英文触发每个步骤。

**3. Feature 类型判断标准**

Step 3 的"是否含前端 UI"判断标准目前是语义判断（"React/Vue 组件、页面、表单、
表格、图表"），未来可以扩展为更结构化的判断（如检查 plan.md 中是否有
"## Frontend" 章节，或检查 tasks.md 中是否有 JSX/TSX 文件路径）。

**4. Constitution 原则方向的增减**

Step 2 的 7 个原则方向不是封闭列表——不同项目可以加减。例如：
- 金融类项目可能需要"市场颜色惯例"原则
- 医疗类项目可能需要"无障碍合规"原则
- B2B 项目可能需要"企业品牌锁"原则

SKILL.md 写的是 "Required principle directions (extract specific content from
the materials above)"——"从素材中抽"，不是"从预定义列表中选"。

---

## 6. 与其他 Skill 的协作关系

### 6.1 协作拓扑

```
product-research-kickoff  →  adversarial-architecture-selection
         ↓                              ↓
      brainstorming  ───────────→  prd-writer
         ↓                              ↓
      speckit-specify  →  speckit-clarify  →  speckit-plan  →  speckit-tasks
                                                            ↑
                                              speckit-design-injection
                                              (注入设计，只重跑 plan+tasks)
```

### 6.2 与每个相关 Skill 的具体关系

**上游（被它消费的 Skill）**：

| Skill | 关系类型 | 具体交互 |
|-------|---------|---------|
| `speckit-specify` | 上游产物保护 | 绝对不碰 spec.md。Skill 核心承诺之一 |
| `speckit-clarify` | 上游产物保护 | 绝对不碰 clarify 后的 spec.md |
| `speckit-plan` | 上游产物（部分保留） | plan.md 中的后端/集成/数据流内容保留不动 |
| `speckit-tasks` | 上游产物（部分保留） | [BE] 任务保留原内容 |

**下游（消费它的 Skill）**：

| Skill | 关系类型 | 具体交互 |
|-------|---------|---------|
| `speckit-constitution` | 被调用 | Step 2 通过 `/speckit.constitution` 命令更新 constitution.md |
| `speckit-plan` | 被调用 | Step 4 通过 `/speckit.plan` 命令重跑 plan |
| `speckit-tasks` | 被调用 | Step 4 通过 `/speckit.tasks` 命令重跑 tasks |
| `speckit-implement` | 下游消费者 | Step 4 的产出物被 implement 阶段消费——tasks 中的 DESIGN.md 引用确保 AI 在写代码时能定位到正确的视觉标准 |

**平级（与它互不依赖但共享项目上下文的 Skill）**：

| Skill | 关系 |
|-------|------|
| `prd-writer` | 平级。PRD 写业务需求，Design Injection 管视觉标准。两者不互相调用，但共享 specs/prd.md |
| `brainstorming` | 平级。Brainstorming 产出 MVP 收敛结论，Design Injection 不改变这些结论 |

### 6.3 设计意图：为什么不是独立 Skill 而是桥接器

SKILL.md 开篇 "Why this skill exists" 揭示了关键洞察——Spec-Kit 的自然流程
假设"设计先行"，但现实是"工程先行 → 设计后到"。这个 Skill 存在的全部理由
就是**桥接这个时序差**。这解释了为什么它不是一个独立的"Design System Manager"，
而是一个"Spec-Kit 注入器"——它不创建设计系统，它把已有的设计系统接入已有的
Spec-Kit 产物。

---

## 7. 边界条件与错误处理

### 7.1 前置条件缺失

所有 4 个前置条件缺失时，Skill 要求停下来问用户，"Do not guess" 在
Prerequisites 部分出现了 2 次——这是 Skill 中最强的指令。

### 7.2 文件冲突

Step 1 定义了 3 个显式冲突检查：

| 冲突 | 处理 |
|------|------|
| `DESIGN.md` 已存在于根目录 | 停下来问用户是否覆盖 |
| `design-reference/` 已存在 | 停下来问用户是否合并 |
| 设计产出物中的 `prd.md` 与项目已有 `specs/prd.md` 内容不同 | 不复制，停下来标记差异 |

### 7.3 设计产出物质量不足

`design-source-adapters.md` 为手写 DESIGN.md 专门定义了"何时拒绝"的边界：

> "If the hand-written doc says things like 'use a modern, friendly aesthetic'
> without concrete values, the constitution principle 'Single source of truth
> for visual specs' becomes meaningless."

即：如果 DESIGN.md 只有散文式的描述（"现代、友好的美学"）而没有具体的颜色、
字体、间距 token，Skill 会建议用户先强化 DESIGN.md 再继续。这不是拒绝服务，
而是诚实告知——没有具体值的视觉真理来源等于没有真理来源。

### 7.4 Feature 与设计页面的 Gap

Step 3 要求如果某个涉及前端 UI 的 feature 在 design-reference/ 中没有对应
页面，标记为 gap。Skill 不假装能自动补全——gap 就是 gap，需要用户决策。

### 7.5 AI 行为漂移防护

Step 2 的 Constitution Injection 部分包含了针对 AI 行为的防御性设计：

| 防护 | 机制 |
|------|------|
| AI 把 token 值 dump 进 constitution | prompt 中的 "Common failure mode" 显式标注，并要求用户拒绝 |
| AI 替用户做决定 | 不确定的事放入 "Open Questions"，不自己补 |
| AI 跳过 Step 2 直接重跑 | SKILL.md Anti-patterns 表格中标记为错误模式 |
| AI 一口气重跑所有 feature | "Iteration pacing rule" 强制逐个 feature 迭代 |

### 7.6 部分失败恢复

Skill 的 4 步设计天然支持断点续跑——每一步都是独立的有明确产出的阶段。
如果 Step 3 被用户否决（某些 feature 不应重跑），可以调整表格后继续；
如果 Step 4 的某个 feature 重跑结果不满意，可以回滚该 feature 的 plan.md
和 tasks.md（git checkout），不影响其他 feature。

### 7.7 图例边界

SKILL.md 中的目标目录结构图使用了 `<page-1>/` 下有 `code.html (or .png, .jsx, etc.)`
的描述。这意味着 Skill 对文件格式不做硬限制——HTML、PNG、JSX 都是合法的
视觉参考样本格式。这为不同设计来源的导出格式差异留了余地。

---

## 8. 设计哲学

### 8.1 "保护已有投资"优先于"从头再来"

整个 Skill 最核心的价值主张是**最小化重做成本**。SKILL.md 开篇第一句
就给用户吃定心丸：

> "No, you don't need to redo your spec/clarify work. We only update the
> frontend-touching plan/tasks... Total effort: usually 30-60 minutes."

对比数据来自 examples.md：9 个 feature 的项目，全量重跑需要 6-8 小时，
用 Design Injection 只需要约 60 分钟——6-8x 效率提升。

### 8.2 "Constitution 写方向，DESIGN.md 写值"

这是 Skill 最核心的设计原则，体现在 Step 2 的全部内容中。为什么这样做？

- **跨设计迭代稳定**——constitution 的原则（"颜色来自 DESIGN.md token"）不随
  DESIGN.md 版本变化而变化
- **单一真理来源**——没有一个值同时出现在两个文件中，避免"以哪个为准"的歧义
- **AI 消费友好**——constitution 给 AI 方向感（"去哪找"），DESIGN.md 给 AI 具体值（"用什么"）

### 8.3 "绝不猜测"原则

Skill 中出现了 3 处 "Do not guess" 或 "Do not assume" 或 "Do not decide for me"：

- Prerequisites：缺前置条件 → "Ask the user. Do not guess."
- Step 2 硬约束：设计方向不明确 → "Do not make decisions for me"
- Step 2 原则抽取：从 prd.md 抽取用户群约定时 → "If prd.md doesn't say, leave an Open Question"

这是 Skill 作者对 AI Agent 行为的深刻理解——AI 在不确定时有强烈的"补全"倾向。
Skill 用显式的禁止指令来对抗这个倾向。

### 8.4 "选择性 > 全面性"

Skill 的核心洞察是：不是所有 feature 都受设计系统影响。纯后端 feature
（数据接入、存储层、消息推送通道）重跑 plan/tasks 不仅浪费时间，还可能
回归已有的优质计划。

Step 3 的存在就是为了做这个区分。这反映了 Skill 的工程实用主义——
不是"为了完整而完整"，而是"只做必要的改动"。

### 8.5 "语义命名 > 机器编号"

Step 1 要求将 Stitch 的 `_1`, `_2`, ..., `_N` 重命名为语义名（`home-zh`,
`watchlist-en` 等），这个要求看似繁琐，但用意深远：

- Step 3 的 page-to-feature 匹配从"需要人工判断"变为"机械操作"
- Step 4 的 "Best matching page" 列从"需要猜测"变为"一眼可见"
- 未来新成员加入项目时，目录名自解释

### 8.6 "引用 > 复制"

Skill 反复强调引用关系（constitution → DESIGN.md、tasks → design-reference/、
plan → DESIGN.md §Components），而不是将设计内容复制粘贴到各个文件中。

这符合软件工程中 "Single Source of Truth" 原则——当 DESIGN.md 中的 token 值
更新时（如品牌色从 pink 改为 coral），只需要改 DESIGN.md 一个文件，所有引用
它的 plan/tasks/constitution 自动获得新值。

### 8.7 "一次一个 feature"的节奏控制

Step 4 的 "Iteration pacing rule" 是 Skill 中唯一涉及人类认知约束的设计：

> "one feature at a time. Re-running 5 features in a single shot makes review
> impossible and bugs cascade."

这反映了 Skill 作者对**人与 AI 协作节奏**的理解——不是 AI 能跑多快就跑多快，
而是按人类能审查的速度来。这个约束保护了代码质量，也保护了用户的注意力。

### 8.8 Anti-patterns 即文档

SKILL.md 末尾的 Anti-patterns 表格不是装饰——它是 Skill 作者从实际使用中
观察到的 6 种常见错误模式及其纠正方案。每条 anti-pattern 都是"为什么错 →
正确做法"的微型教训。这种写法让 Skill 既是指令集，也是经验沉淀。

---

## 附录：Skill 文件结构

```
.claude/skills/speckit-design-injection/
├── SKILL.md                              # 主文件：4 步工作流 + 触发条件 + 反模式
└── references/
    ├── design-source-adapters.md         # 5 种设计来源的映射规则（Stitch/Figma/
    │                                     #   Claude Design/手写/混合）
    ├── prompts.md                        # 全部 4 步的中英文 prompt 模板
    └── examples.md                       # 完整案例：A 股盯盘助手（9 feature，
                                          #   5 个涉及 UI，60 分钟完成注入）
```

**文件统计**：

| 文件 | 行数（估算） | 职责 |
|------|:--:|------|
| SKILL.md | ~240 | 主流程 + 触发条件 + 反模式 + 成功标准 |
| design-source-adapters.md | ~180 | 5 种设计来源 → 标准项目结构的映射规则 |
| prompts.md | ~250 | 中英文 prompt 模板 × 4 步 |
| examples.md | ~270 | 一个完整的端到端案例 |
| **合计** | ~940 | — |

**设计特点**：
- 主文件轻量（~240 行），可在一屏内扫完流程骨架
- 具体细节委托给 references（适配器 / prompt 模板 / 案例）
- 这种"骨架 + 委托"结构是 Superpowers Skill 的标准模式
