# claude-md-bootstrap · Skill 深度解读

> 解读对象：`D:\project\study\myaiwrite03\.claude\skills\claude-md-bootstrap\`
> 版本：基于 SKILL.md（294行, 13.9KB）+ references/template.md + references/karpathy-guidelines.md + evals/evals.json
> 解读日期：2026-06-18

---

## 一、定位与触发条件

### 1.1 一句话定位

**claude-md-bootstrap 是一个"CLAUDE.md 生成器"——它不写代码，而是从项目已有文档中抽取信息，生成一份 ≤200 行的路由地图，让 Claude Code 在后续开发会话中知道"这个项目是什么、文件在哪、怎么干活"。**

### 1.2 解决的核心问题

大多数项目已经有了丰富的文档（PRD / 架构决策 / 设计系统 / package.json），但 Claude Code **不知道它们在哪**。结果是：

- 每次新会话都要重新解释项目背景
- Claude 编造不存在的命令和依赖
- Claude 忽略已有的设计约束和宪法原则

claude-md-bootstrap 的角色是在文档和 AI 之间建立**最短路径**——生成一个"索引文件"（CLAUDE.md），用 `@path` 语法告诉 Claude 去哪里找详细信息。

### 1.3 触发条件矩阵

| 触发类型 | 典型用户语句 | 触发机制 |
|----------|-------------|---------|
| **显式触发** | "帮我写 CLAUDE.md" / "生成项目 CLAUDE.md" / "bootstrap CLAUDE.md" / "refresh CLAUDE.md" | frontmatter description 中的关键词匹配 |
| **隐式触发** | "让 Claude Code 理解我的项目" / "怎么让 AI 知道项目的架构和规则" | 语义意图匹配（用户想让 AI 理解项目结构） |
| **合并模式触发** | "更新一下 CLAUDE.md，不要覆盖我已有的内容" | 检测到已有 CLAUDE.md → 进入 diff-and-merge 模式 |

### 1.4 不触发（拒绝）场景

| 场景 | 理由 | Skill 行为 |
|------|------|-----------|
| 空项目（只有 README.md） | 缺乏信息源，生成无从谈起 | 停止并建议：先写 specs/PRD |
| 已有精心维护的 CLAUDE.md（≤200行） | 不需要重新生成 | 建议：只需编辑特定章节 |
| 纯后端项目无设计系统 | §7 视觉规范不适用 | 跳过 §7，不编造 |

### 1.5 与用户的第一句话

Skill 要求开场白必须包含安抚性声明：

> "We won't duplicate your PRD into CLAUDE.md. We'll build a 150-200 line routing map that points Claude to the right files. Total effort: ~15-20 minutes including verification."

这解决了一个常见焦虑：用户担心 CLAUDE.md 会把 PRD 原文复制进去，变得又臭又长。

---

## 二、输入与输出

### 2.1 输入（信息源清单）

Skill 要求按此优先级扫描并读取：

| # | 信息源 | 必/可选 | 用途 |
|---|--------|:--:|------|
| 1 | `specs/prd.md`（或 `PRD.md`, `docs/prd.md`） | 必选¹ | §1 WHAT + §2 WHY 的内容来源 |
| 2 | 架构/选型决策文档（通常在 `specs/research/`） | 必选¹ | §4 技术栈表 + 选型理由 |
| 3 | `.specify/memory/constitution.md` | 可选 | §3 工作流抽取源 + §6 宪法引用 + §8 Anti-Patterns |
| 4 | `DESIGN.md` | 可选 | §7 视觉规范真理来源 |
| 5 | `design-reference/` | 可选 | §7 视觉参考样本目录 + §10 文件导航 |
| 6 | `package.json`（或 `pyproject.toml` / `Cargo.toml`） | 必选¹ | §4 真实依赖+版本 + §5 真实命令 |
| 7 | `README.md` | 可选 | 补充已有项目描述 |
| 8 | `specs/00X-*/` feature 目录 | 可选 | §3 标签体系（[FE]/[BE]/[INT]）+ 工作流模式 |

> ¹ "必选"实际含义：至少有三者之一。如果全部缺失，Skill 应拒绝生成。

### 2.2 输出（CLAUDE.md 10 章节）

| 章节 | 内容性质 | 行数预算 |
|------|---------|:--:|
| §1 项目 WHAT | 抽取合成（1段） | 5-8 |
| §2 项目 WHY | 抽取合成（1段） | 4-6 |
| §3 工作流 HOW | 从多个源抽取+重组（4-5个动作块） | 8-12 |
| §4 技术栈表 | 从真实文件抽取（表） | 10-15 |
| §5 命令清单 | 从 package.json scripts 逐字复制 | 15-25 |
| §6 项目宪法引用 | `@path` 引用（不复制内容） | 5-7 |
| §7 视觉规范引用 | `@path` 引用（不复制内容） | 5-8 |
| §8 Anti-Patterns | 从宪法+DISIGN.md 抽取6-8条 | 12-18 |
| §9 Karpathy 行为准则 | 英文逐字嵌入（固定内容） | 30-35 |
| §10 关键文件导航 | 综合生成（表） | 12-18 |
| 标题+分隔线 | — | 10-15 |
| **合计** | | **~115-167** |

缓冲区为 200 行上限留出 33-85 行弹性空间。

### 2.3 输出文件位置

```
<项目根目录>/CLAUDE.md
```

如果该文件已存在 → 进入合并模式（diff → 用户确认 → merge）。

---

## 三、执行流程

Skill 定义了严格的 4 步工作流，每步之间有用户确认门禁。

### 3.1 四步流程总览

```
Step 1 · Source Inventory   →  暂停，用户确认覆盖完整
Step 2 · Section Mapping    →  暂停，用户确认映射无误
Step 3 · Generate           →  无暂停（自动执行）
Step 4 · Verify & Finalize  →  输出报告，用户最终确认
```

**关键设计：两步暂停。** Step 1 和 Step 2 之后各有一个显式的"暂停等用户确认"步骤。这防止了 AI 在信息不完整或映射错误的情况下盲目生成。

### 3.2 Step 1 · Source Inventory（信息源盘点）

**目标**：建立"项目有什么文档"的完整清单。

**执行逻辑**：
1. 按 §2.1 的 8 类信息源逐个检查文件是否存在
2. 对存在的文件，读取并提取内容摘要（不是全文复制）
3. 对不存在的文件，明确标注为"缺失"
4. 输出一份清单报告给用户，包含：每个文件存在/缺失状态 + 从文件中提取到的关键信息
5. **暂停，等用户确认覆盖完整后进入 Step 2**

**示例输出格式**：
```
✅ specs/prd.md — 提取：痛点梳理工具 PRD v1.0，10 功能，Must 5 项
✅ specs/research/06-架构基线决策.md — 提取：方案7（自建+Memos参考），Go+Next.js
✅ .specify/memory/constitution.md — 提取：10条原则，3条 NON-NEGOTIABLE
❌ package.json — 不存在
❌ DESIGN.md — 项目根不存在，但在 specs/design-reference/.../ 路径存在
```

### 3.3 Step 2 · Section Mapping（章节映射）

**目标**：决定 CLAUDE.md 的每个章节从哪个源文件的哪个段落抽取。

**执行逻辑**：
1. 读取 `references/template.md` 获取标准 10 章节模板
2. 为当前项目建立如下映射表：

| CLAUDE.md 章节 | 源文件 | 抽取段落 | 包含模式 |
|---------------|--------|---------|---------|
| §1 WHAT | PRD §2.1 | 项目背景段 | 抽取1段 |
| §2 WHY | PRD §2.2 | 业务目标段 | 抽取1段 |
| §3 HOW | constitution.md Governance + tasks.md 标签 | 纪律段+标签体系 | 抽取+重组 |
| §4 技术栈 | 06-架构基线决策.md §2 | 复用矩阵表 | 抽取表 |
| §5 命令 | 无 package.json | — | Phase 1 占位 |
| ... | ... | ... | ... |

3. 对无法映射的章节 → 标记为 **Open Question**，不编造
4. **暂停，等用户确认映射无误后进入 Step 3**

### 3.4 Step 3 · Generate from Sources（从源生成）

**目标**：根据 Step 2 的映射表，生成 CLAUDE.md 正文。

**核心规则**：

**包含规则（7条）**：
1. `package.json` scripts → 逐字复制
2. 技术栈 → 从 `dependencies` key + 真实版本推断
3. Karpathy 章节 → 使用 `references/karpathy-guidelines.md` 逐字嵌入
4. Anti-Patterns → 每条必须可追溯到源段落
5. 文件导航 → 只列真实存在的文件
6. §3 工作流 → **从项目实际工作流信号抽取，不套硬编码模板**
7. Phase 1 项目（有 spec 无代码）→ §4/§5 写占位符，不编造

**排除规则（5条）**：
1. 不复制 PRD / 宪法 / DESIGN.md 的多段落内容
2. 不翻译 Karpathy 的英文原则
3. 不添加源文件中未声明的框架意见
4. 不超过 200 行
5. §3 不写过去式编年史

**格式化规则**：
- `@path` 引用使用字面 `@` 前缀（Claude Code 识别语法）
- "YOU MUST" / "IMPORTANT" 全文最多使用 2 次
- 中文项目内容用中文，Karpathy 章节和框架名用英文

### 3.5 Step 4 · Verify and Finalize（验证与定稿）

**目标**：在写入文件前，用 8 项检查捕获捏造和错误。

**检查清单**：

```
□ 行数 < 200（`wc -l CLAUDE.md`）
□ 每个 @path 可解析（文件真实存在）
□ 每条命令在 package.json scripts 中存在
□ 每个依赖在 package.json 中存在且版本匹配
□ 每条 Anti-Pattern 可追溯到源段落
□ "YOU MUST" / "IMPORTANT" ≤ 2 次
□ Karpathy 章节为逐字英文（无翻译漂移）
□ 文件导航表只列真实存在的文件
```

**最终报告**包含：总行数、token 估算、来源映射表、路径完整性验证、命令验证结果、缺失/不确定项清单。

---

## 四、依赖与前置条件

### 4.1 硬性前置条件

| 条件 | 严格度 | 不满足时的行为 |
|------|:--:|------|
| 项目根目录可识别 | 硬性 | 无法确定 CLAUDE.md 写入位置 → 停止 |
| 至少有 PRD / 架构文档 / specs / README 之一 | 硬性 | 无信息源 → 停止并建议先写文档 |
| `package.json`（或等价物）存在 | 硬性¹ | 进入 Phase 1 占位模式（不编造） |

> ¹ `package.json` 缺失不阻止生成，但 §4/§5 将使用占位符而非真实数据。

### 4.2 可选增强条件

| 条件 | 存在时的增益 |
|------|------------|
| `.specify/memory/constitution.md` | §3/§6/§8 有实质内容，质量大幅提升 |
| `DESIGN.md` | §7 有真理来源引用 |
| `design-reference/` | §7/§10 有视觉样本路径 |
| 已有 `CLAUDE.md` | 进入合并模式，保留用户手写章节 |

### 4.3 Skill 内部文件依赖

```
SKILL.md (主入口)
  ├── references/template.md    ← Step 2 读取（10章节模板）
  └── references/karpathy-guidelines.md  ← Step 3 嵌入（逐字英文）
```

`evals/evals.json` 是测试用例集，运行时不被读取，仅用于 Skill 开发者验证。

---

## 五、配置与扩展点

### 5.1 模板可替换性

`references/template.md` 定义了 10 章节的标准结构。如果你想让生成的 CLAUDE.md 有不同的章节组织：

- **替换 template.md**：用你自己的章节模板替换 references/template.md
- **注意**：SKILL.md 中多处引用了 template.md 的具体章节编号（如 "§3 must be action-oriented"），替换模板时需同步更新 SKILL.md 中的交叉引用

### 5.2 Karpathy 原则可替换性

`references/karpathy-guidelines.md` 包含 Karpathy 4 条原则的逐字文本。如果你有自己的行为准则体系：

- **替换 karpathy-guidelines.md**：用你自己的准则替换
- **保留"不翻译"规则**：如果你的准则是英文写的，保持英文；如果是中文写的，也保持原文
- **注意 evals**：evals.json 中的 eval #6 专门测试"拒绝翻译 Karpathy"——如果你替换了准则，需要同步更新测试用例

### 5.3 行数预算可调

200 行上限是硬编码在 SKILL.md 和 template.md 中的。调整方法：

- 同时修改 SKILL.md 中四处提到 "200" 的地方（Step 3、Step 4、Success、Trigger prompt）
- 同时修改 template.md 末尾的 Length budget 表
- 同时修改 evals.json 中所有提及行数的 assertion

### 5.4 "YOU MUST" 配额可调

当前配额为 2 次。调整方法：
- 修改 SKILL.md Step 3 Formatting 段中的数字
- 修改 template.md §6 和 §7 中的 YOU MUST 使用

### 5.5 Trigger Prompt 自定义

SKILL.md 末尾包含一个完整的 "Ready-to-copy trigger prompt"（约 60 行中文 prompt）。用户可以直接粘贴这段 prompt 来触发完整工作流，无需记住 Skill 名称。这段 prompt 可以独立于 Skill 使用——它是一个"手动挡"入口。

---

## 六、与其他 Skill 的协作关系

### 6.1 上游依赖（应在 claude-md-bootstrap 之前运行的 Skill）

| Skill | 关系 | 说明 |
|-------|------|------|
| **speckit-specify** | 上游 | claude-md-bootstrap 需要 spec.md 作为 §1/§2 的来源 |
| **speckit-plan** | 上游 | 需要 plan.md 作为工作流标签体系的来源 |
| **speckit-constitution** | 上游 | 需要 constitution.md 作为 §3/§6/§8 的来源 |
| **prd-writer** | 上游 | 需要 PRD 作为 WHAT/WHY 的核心来源 |
| **speckit-design-injection** | 上游 | 需要 DESIGN.md 作为 §7 的来源 |
| **product-research-kickoff** | 上游 | 产生的架构调研文档可作为 §4 的来源 |
| **adversarial-architecture-selection** | 上游 | 产生的架构基线决策文档是 §4 的最佳来源 |

### 6.2 下游依赖（应该在 claude-md-bootstrap 之后运行的 Skill）

| Skill | 关系 | 说明 |
|-------|------|------|
| **speckit-implement** | 下游 | CLAUDE.md 生成后，后续实现会话可以高效导航项目文档 |
| **subagent-driven-development** | 下游 | 子代理读取 CLAUDE.md 获取项目上下文 |
| **executing-plans** | 下游 | 执行会话读取 CLAUDE.md 了解技术栈和命令 |
| **requesting-code-review** | 下游 | 审查者通过 CLAUDE.md 了解项目的反模式和行为准则 |
| **test-driven-development** | 下游 | CLAUDE.md §9.4（Goal-Driven Execution）直接与 TDD 哲学对齐 |
| **systematic-debugging** | 下游 | CLAUDE.md 的文件导航表帮助快速定位相关文档 |

### 6.3 互补关系（平行使用，各司其职）

| Skill | 与 claude-md-bootstrap 的分工 |
|-------|------------------------------|
| **writing-skills** | claude-md-bootstrap 生成项目级上下文；writing-skills 指导如何写 Skill 文件本身 |
| **using-superpowers** | claude-md-bootstrap 是 Superpowers 生态中的一个 Skill；using-superpowers 是入口指南 |
| **speckit-agent-context-update** | speckit 更新的是 agent context 中的 Spec-Kit 区域；claude-md-bootstrap 生成的是根 CLAUDE.md |

### 6.4 Karpathy 4 原则与 Superpowers 的协同

```
Karpathy §9.4 "Goal-Driven Execution"
  ⇅ 哲学对齐
Superpowers test-driven-development
  ⇅ 哲学对齐
Spec-Kit speckit-implement（任务验证步骤）

Karpathy §9.3 "Surgical Changes"
  ⇅ 互补
Superpowers systematic-debugging（修 bug 不引入新 bug）
```

Karpathy 原则和 Superpowers Skill 不是重复的——前者是**行为基线**（偏态度），后者是**操作流程**（偏步骤）。两者叠加形成完整的"态度+方法"体系。

---

## 七、边界条件与错误处理

### 7.1 信息源缺失矩阵

| 缺失场景 | Skill 行为 | 用户体感 |
|---------|-----------|---------|
| **所有信息源都不存在**（空项目） | 停止，建议先写 PRD/specs | 被拒绝，但得到明确指引 |
| **只有 README.md** | 停止，同上 | 同上 |
| **无 package.json**（Phase 1 项目） | §4 写占位符"技术栈意图见 @<架构文档>"，§5 写"待 npm init 后 /init 补全" | 继续生成，但有明确缺口标注 |
| **无 constitution.md** | 跳过 §6，§3 从其他源抽取 | 宪法引用章节消失，不影响其他章节 |
| **无 DESIGN.md** | 跳过 §7 | 视觉规范章节消失 |
| **无架构决策文档** | §4 来源列标为 Open Question | 用户被要求补充 |
| **无 feature 目录** | §3 标签体系从对话中推断 | 工作流章节可能较薄弱 |

### 7.2 行数溢出处理

```
触发条件：Step 4 验证发现 CLAUDE.md > 200 行
处理流程：
  1. 标记违规
  2. 压缩策略（按优先级）：
     a. 将内联内容转为 @path 引用（不删章节）
     b. 压缩 §10 文件导航表至最重要的 10 个文件
     c. 减少 §3 工作流的每块行数
     d. 压缩 §8 Anti-Patterns 表述（保留来源引用）
  3. 重新验证直到 < 200
  4. 确保来源可追溯性不丢失
```

WARNING: 不允许通过删除整个章节来压缩——例如不能因为超行就删掉 §6 或 §8。

### 7.3 已有 CLAUDE.md 的合并模式

```
触发条件：项目根已存在 CLAUDE.md
处理流程：
  1. 读取现有 CLAUDE.md
  2. 识别用户手写章节（不在标准 10 章节模板中的章节）
  3. 用户手写章节 → 逐字保留
  4. 标准章节 → 按 Step 3 重新生成
  5. 输出 diff 给用户
  6. 等待用户确认后才写入
```

关键：**绝不静默覆盖**。用户必须看到 diff 并明确同意。

### 7.4 编造预防机制

Skill 在三个层面防止 AI 编造内容：

| 层面 | 机制 |
|------|------|
| **流程层** | Step 1 强制盘点 → 没有的文件明确标注缺失 |
| **规则层** | Step 3 的排他规则：不添加源文件中未声明的框架意见，不编造命令 |
| **验证层** | Step 4 的 8 项检查：命令必须存在于 package.json，文件必须真实存在，etc. |

Evals 中专门有一个测试用例（eval #2）验证：当架构决策文档缺失时，Skill 不会编造技术栈理由。

### 7.5 Karpathy 翻译冲突

```
触发条件：用户要求"把 Karpathy 4 条原则翻译成中文"
Skill 行为：
  1. 明确拒绝翻译
  2. 解释原因（4条）：
     - 精确度损失（"Surface tradeoffs" 等短语翻译后语义稀释）
     - LLM 行为对齐（英文模型对英文指令响应更可靠）
     - Karpathy 原始意图（措辞经过真实 LLM 失败测试）
     - 社区对齐（这4个短语在英文社区广泛流通）
  3. 提供折中方案：在英文原则上方加一行中文导语
```

### 7.6 §3 工作流历史化检测

```
触发条件：生成的 §3 包含过去式编年史（如"1. 调研→已完成 / 2. 辩论→已锁定"）
检测方式：Step 4 人工审查（Evals #8 有专门的 assertion）
处理：退回 Step 3 重写 §3，改为 action-oriented 格式
```

---

## 八、设计哲学

### 8.1 核心哲学：路由地图 > 内容堆砌

```
❌ 坏 CLAUDE.md：把整个 PRD 复制进根目录，500 行，Claude 无视后半部分
✅ 好 CLAUDE.md：150 行索引，用 @path 指向详细文档，Claude 读到路径后去读原文
```

这一哲学基于一个经验发现（Skill 中引用的 "HumanLayer empirical finding"）：

> **指令遵循度在超过 200 行后急剧下降。**

所以 CLAUDE.md 不是"放更多信息"的竞赛，而是"放最少但最对的信息"的优化问题。

### 8.2 WHAT → WHY → HOW 的三段式

```
§1 WHAT  认识项目（是什么）
§2 WHY   理解目的（为什么做）  
§3 HOW   知道怎么做（工作流）
§4-5     技术手段（用什么 + 怎么跑）
§6-7     约束边界（宪法 + 视觉规范）
§8       禁止行为（不要做什么）
§9       行为基线（Karpathy 原则）
§10      导航索引（去哪找）
```

这个顺序遵循认知规律：
- **先给上下文**（WHAT/WHY）→ Claude 知道自己在什么项目中
- **再给工具**（HOW/Tech/Commands）→ 知道怎么干活
- **再给边界**（Constitution/Visual/Anti-Patterns）→ 知道什么不能做
- **最后给行为准则**（Karpathy）→ 知道怎么做才对

### 8.3 引用优于复制

```
原则：CLAUDE.md 中的每一条信息，要么是从真实文件抽取的，要么是 @path 引用。

反例：
  ❌ "项目使用 React 18.3.1 + TypeScript 5.5 + Tailwind 3.4"
     （如果 package.json 不存在——这就是编造）

正例：
  ✅ "技术栈意图见 @specs/research/06-架构基线决策.md，
        M1 启动 npm init 后由 /init 自动同步真实版本。"
     （承认不确定性，指向真实文件）
```

这一哲学体现在 Skill 的多条规则中：
- Step 1 强制盘点（不知道有什么就停下来）
- Step 3 排他规则（不编造命令/依赖/框架意见）
- Step 4 验证（每条命令在 package.json 中存在）
- Phase 1 占位符模式（宁可写 "待补全" 也不编造）

### 8.4 行动导向，拒绝历史

```
❌ §3 错误写法（历史编年史）：
   "本项目经历了：1. 想法+调研 → 已完成 / 2. 法庭式辩论 → 已锁定 /
    3. Brainstorming → 已完成 / ... / 9. 立宪 → 已立"

✅ §3 正确写法（行动导向）：
   "启动 feature: /speckit.specify → /speckit.plan → /speckit.tasks → /speckit.implement
    Task 前必读: @.specify/memory/constitution.md
    测试纪律: go test ./... + @superpowers:test-driven-development"
```

**为什么这很重要**：CLAUDE.md 是被**未来开发会话**读取的。未来的 Claude 不关心项目是怎么走到今天的——它关心的是**"我现在该做什么"**。历史编年史浪费行数预算且零信息增量。

### 8.5 逐字英文 vs 翻译

Karpathy 4 条原则必须保持英文原文。这不是语言偏好，而是基于 4 个工程理由：

1. **精确度**："Surface tradeoffs" / "Surgical changes" / "Loop until verified" 这些短语在翻译中会丢失精确语义
2. **LLM 行为**：英文训练的模型对英文祈使句响应更可靠
3. **经验验证**：这些措辞经过 Karpathy 对真实 LLM 编码失败的测试，偏离原文降低效果
4. **社区认同**：这 4 个短语在英文 AI 工程社区广泛流通，保持原文让项目 CLAUDE.md 对其他开发者立即可读

唯一的中文元素是一行导语（从 3 个预批准变体中选择），解释这个章节为什么存在。

### 8.6 "YOU MUST" 的稀缺性

```
全文最多使用 2 次 "YOU MUST" 或 "IMPORTANT"。

为什么：过度使用强调标记 → 标记贬值 → 真正关键的规则被淹没。
        稀缺性 → 每一条都是"如果违反就出大事"的级别。

典型的两条：
  YOU MUST #1: 任何 task 实现前先读 @.specify/memory/constitution.md
  YOU MUST #2: 禁止在代码中内联 hex 值/字号/间距——必须引用 DESIGN.md token
```

### 8.7 交互式门禁

```
Step 1 完成后 → 暂停，等用户确认信息源覆盖完整
Step 2 完成后 → 暂停，等用户确认映射无误
Step 4 完成后 → 输出报告，等用户最终确认（合并模式下等 diff 确认）

这种设计承认：AI 在没有任何人类反馈的情况下，
无法 100% 准确判断"哪些文档是重要的"和"哪些映射是正确的"。
两个暂停点把决策权交还给用户，AI 负责执行和验证。
```

### 8.8 渐进式降级

```
完整项目（有 PRD + 架构 + 宪法 + DESIGN + package.json）
  → 10 章节全部有实质内容

Phase 1 项目（有 spec 无代码）
  → §4/§5 降级为占位符，不编造

非 Spec-Kit 项目（无 constitution.md）
  → §6 跳过，§3 从其他源抽取

纯后端项目（无 DESIGN.md）
  → §7 跳过

空项目（什么都没有）
  → 拒绝生成，建议先写文档
```

Skill 不会因为缺少某些信息源就崩溃——它会**优雅降级**，跳过不适用的章节，但绝不编造内容填补空白。

---

## 附录A：文件结构一览

```
.claude/skills/claude-md-bootstrap/
├── SKILL.md                          ← 主文件（294行），含完整工作流+触发prompt
├── references/
│   ├── template.md                   ← 10章节标准模板+行数预算表
│   └── karpathy-guidelines.md        ← Karpathy 4原则逐字文本+翻译争议解释
└── evals/
    └── evals.json                    ← 8个测试用例，27条assertion
```

## 附录B：测试用例覆盖矩阵

| Eval # | 测试场景 | 关键 Assertion |
|:--:|------|------|
| 1 | 富 Spec-Kit 项目生成 | 7 条：盘点/映射/行数/@path/命令逐字/Karpathy英文/YOU MUST配额 |
| 2 | 编造预防（缺失架构文档） | 3 条：检测缺失/上报Open Question/不编造 |
| 3 | 合并模式（已有CLAUDE.md） | 4 条：先读/识别手写/出diff/保留用户内容 |
| 4 | 非Spec-Kit项目 | 3 条：跳过宪法/工作流适配/文件导航真实 |
| 5 | 空项目拒绝 | 3 条：检测不足/不生成/给出替代建议 |
| 6 | Karpathy翻译拒绝 | 3 条：拒绝翻译/解释原因/提供中文导语折中 |
| 7 | 行数溢出处理 | 4 条：检测超行/用@path压缩/最终<200/可追溯性不丢 |
| 8 | §3历史化检测 | 5 条：无编年史/有启动块/有节奏铁律/无完成标记/现在时祈使 |
