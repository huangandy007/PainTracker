# 痛点梳理工具 · Constitution

**Version**: 1.0.0 | **Ratified**: 2026-06-17 | **Last Amended**: 2026-06-17

---

## Core Principles

### I. 本地优先、隐私零泄露（NON-NEGOTIABLE）

本工具是个人单用户本地应用。所有数据必须存储在用户设备上，绝不上传任何远程
服务器。不预留任何协作/同步/SSO 扩展点——这些是"永远不做"的功能，不是"Phase N 再做"。

**为什么不可违反**：痛点数据涉及跨部门利益冲突，一旦泄露会引发组织摩擦。
PRD §2.3 和 §3.2 明确锁定了"纯本地"定位，任何偏离都会破坏用户对工具的信任。

**执行依据**：specs/prd.md §2.3（非目标）、§3.2（反画像）、§7（数据安全 NFR）

---

### II. 中文优先

目标用户是中文母语的跨部门管理者。全部用户可见文案（按钮、标签、提示、
错误信息、占位文字）必须使用中文。英文仅允许出现在开发者工具（代码注释、
变量名、API 路径）中。

**为什么不可违反**：PRD §3.1 主画像明确为中文使用者。中英混杂 UI 会降低
录入速度，与"从想法到开始录入 ≤ 2 秒"的产品目标（PRD §2.2）冲突。

**执行依据**：specs/prd.md §3.1（主画像）、specs/design-reference 中中文页面
（kanban_board_painmanager、painmanager_cn_1~4）为中英双语参考

---

### III. 无协作、无云端、无社交（NON-NEGOTIABLE）

本工具永远不引入以下能力：多人编辑、@提及、权限系统、审批流、云端同步、
OAuth/SSO、分享链接。这些不是"Phase N 再做"，而是定位边界本身。

**为什么不可违反**：PRD §2.3 非目标表格中列为"永远不做"。个人工具引入
协作能力会从根本上改变架构假设（本地→服务端），导致安全模型、数据模型、
API 设计全部需要推翻重来。

**执行依据**：specs/prd.md §2.3（非目标）、§5.2 Out-of-Scope

---

## 前端设计系统

### IV. 视觉规范的真理来源

`specs/design-reference/stitch-export/stitch_colorful_design_system_web_gui/design.md`
（以下简称 DESIGN.md）是全部视觉 token 的**唯一权威定义文件**。颜色、字体层级、
间距阶梯、圆角尺度、组件变体——任何视觉决策必须以该文件中定义的 token 为起点。
禁止在代码中内联 hex 值、字号或间距数字；必须引用 token。

**为什么不可违反**：没有单一真理来源的设计系统会在 3 个 feature 后出现
"同一个蓝色有 4 种 hex"的熵增。DESIGN.md 已定义了完整的 token 图谱（颜色 30+、
字体层级 12 级、间距 8 级、圆角 6 级、组件 23 个），覆盖了 MVP 需要的全部
视觉词汇。

**执行依据**：DESIGN.md（全文，尤其是 YAML frontmatter 中的 colors/typography/
spacing/rounded/components 定义块 + "Iteration Guide" 第 4 条）
> "Use `{token.refs}` everywhere — never inline hex."

---

### V. 视觉参考样本的引用方式

`specs/design-reference/stitch-export/` 下的每个子目录包含一个页面的
`code.html`（Tailwind 原型）和 `screen.png`（渲染截图）。在实现任何 UI 之前，
必须先阅读对应参考页面的 HTML，理解其布局结构、颜色使用和交互模式。

参考页面与 feature 的对应关系：
- `login_painmanager/` → F1 密码登录
- `kanban_board_painmanager/` → F3 六列看板
- `card_details_painmanager/` → F5 卡片详情面板
- `search_results_painmanager/` → F4 全文搜索
- `painmanager_cn_1~4/` → 中文版页面（补充参考）

**为什么不可违反**：这些参考页面是 DESIGN.md token 的**具体实例化**。
Token 定义告诉你"用什么颜色"，参考页面告诉你"这个颜色在真实 UI 中如何与
其他 token 组合"。两者互补，缺一则容易产生偏离设计意图的实现。

**执行依据**：specs/design-reference/stitch-export/ 目录结构

---

### VI. 目标用户群的视觉约束

目标用户是中文母语的**个人效率工具使用者**，不是企业 IT 管理员、不是设计师、
不是开发者。这对视觉设计有以下不可妥协的约束：

- **信息密度适中**：看板和表单不能过于稀疏（浪费屏幕空间），也不能过于密集
  （增加认知负担）。以参考页面 `kanban_board_painmanager` 的卡片密度为准。
- **无数据可视化炫技**：痛点跟踪是文字密集型应用，不使用 heavy charting、
  3D 效果、动画过场。动画仅用于微交互（按钮 hover、面板滑入、卡片回弹）。
- **隐私安全感**：UI 必须在视觉上传递"这里是安全的"。登录页不显示任何痛点
  预览或统计数字。锁定态有明显视觉信号（覆盖层而非简单跳转）。

**为什么不可违反**：PRD §3.1 主画像定义的用户是"需要跨部门协调的中层管理者"，
他们看重效率和隐私，不看重花哨。PRD §3.2 反画像排除了"企业级问题追踪用户"。

**执行依据**：specs/prd.md §3.1（主画像）、§3.2（反画像）、§7 NFR（性能要求）

---

### VII. 组件库基底与样式策略

全部 UI 组件基于 **Tailwind CSS** 构建，样式 token 来自 DESIGN.md 的
Tailwind 配置扩展。不使用 CSS-in-JS、CSS Modules 或 inline style。
组件结构遵循 shadcn/ui 的 copy-paste 模式（组件源码在项目内，不依赖
外部 npm 组件库的黑盒样式）。

图标系统使用统一的图标集。参考页面使用 Material Symbols，实现时可替换为
同等功能的图标库（如 lucide-react），但必须保持一致的视觉重量和尺寸。

**为什么不可违反**：Tailwind + token 引用的组合保证了"改一个 token 值 →
全局生效"。shadcn/ui 模式保证了组件可完全控制、可修改、不依赖外部版本。
这两者是 DESIGN.md 的 "Iteration Guide" 第 4 条的直接技术翻译。

**执行依据**：DESIGN.md（Tailwind 配置块 + Iteration Guide）、design-reference
中各 HTML 文件的 Tailwind 用法

---

### VIII. 设计哲学：暖色、饱和、克制阴影

本设计系统的视觉哲学与 Clay 系统一脉相承，核心原则：

- **暖色基底**：页面底色使用暖调（非冷灰色），在视觉上传递"可亲近的工具"
  而非"冷冰的企业软件"。
- **深度来自色彩饱和度对比，而非阴影**：不使用 heavy drop shadow 区分层级。
  层次通过色彩对比（饱和色卡片 vs 暖色画布）来实现。
- **禁用 hover 过载**：不在系统已有的 hover 状态之外追加额外的悬停效果。
  交互反馈保持克制——微小的 scale 变换 + 颜色过渡，不做弹跳、发光、脉冲。
- **圆角语言统一**：按钮和输入使用中等圆角，内容卡片使用较大圆角，
  品牌色功能卡片使用最大圆角。圆角半径的递进传达信息层级。
- **垂直节奏**：主要区域之间的间距遵循统一的 section 间距，不随意增减。

**为什么不可违反**：DESIGN.md 的 "Do's and Don'ts" 章节以否定句明确列出了
禁止行为（"Don't use cool grays"、"Don't bold display weight beyond 500"、
"Don't use heavy shadows"）。这些是设计系统的**契约**——遵守则视觉统一，
违反则碎片化。

**执行依据**：DESIGN.md "Do's and Don'ts"（全文，7 条 Do + 7 条 Don't）、
"Elevation & Depth"（5 级深度处理方式）、"Whitespace Philosophy"

---

### IX. 暗色/亮色双模式

系统必须同时支持亮色模式和暗色模式。模式切换使用 CSS `class` 策略（在
`<html>` 元素上切换 `.dark` / `.light` 类），所有颜色 token 必须有对应的
暗色变体。用户模式偏好存储在本地持久化存储中，下次打开时恢复。

**为什么不可违反**：DESIGN.md 的颜色系统包含完整的暗色 surface token 集合。
三个参考 HTML 页面均实现了暗色模式切换（`darkMode: "class"` +
`localStorage` 持久化）。不实现暗色模式等于只用了设计系统的一半能力。

**执行依据**：DESIGN.md colors 章节中的 `surface-dark`、`dark-surface`、
`dark-navy` 等暗色 token；参考页面的 `#theme-toggle` 脚本

---

## 安全与加密

### X. 密码安全底线

密码使用单向哈希存储，不可明文、不可可逆加密。验证失败达到阈值后启用
时间锁定（防暴力破解）。锁定状态必须跨浏览器会话持久化。

**为什么不可违反**：PRD §7 NFR 明确要求 bcrypt + SQLCipher AES-256。
虽然痛点数据是个人使用，但密码是唯一的访问控制——被绕过等于数据裸奔。

**执行依据**：specs/prd.md §7（密码安全、暴力防护 NFR 数字）、
specs/001-password-auth/spec.md §7（边界条件）

---

## Open Questions

以下问题在 DESIGN.md / PRD / design-reference 中**没有明确答案**，
需要在后续阶段由项目负责人决策：

| # | 问题 | 为什么不确定 |
|---|------|------------|
| OQ-C-1 | 暗色模式在 MVP 中是 Must-have 还是 Should-have？DESIGN.md 和参考页面完整支持暗色模式，但 PRD §7 NFR 未将"暗色模式"列入数字指标 | PRD 无暗色模式需求，但参考素材已实现 |
| OQ-C-2 | 图标集选择：参考页面使用 Google Material Symbols（CDN 加载），实现时可替换为 lucide-react（已在 plan 中使用）还是必须保持一致？ | DESIGN.md 未规定图标集 |
| OQ-C-3 | 3D claymation 插图：参考页面的登录页有 3D 吉祥物插图（mountain mascot），DESIGN.md 明确说这些是"commissioned assets"。我们自己项目的登录页是否需要类似的品牌插图/吉祥物？还是纯文字 logo？ | 需要设计决策 |
| OQ-C-4 | 字体策略：DESIGN.md 的 display 字体 "Plain Black" 是 Clay 的授权字体。参考 HTML 已全部改用 Inter。我们的项目是否正式确认使用 Inter 作为唯一字体（display + body 都用 Inter，通过 weight 区分层级）？ | 需要明确决策以避免后期字体混乱 |

---

## Governance

本 Constitution 是项目级最高准则，优先级高于所有 Skill 指令和单 feature spec。
任何 feature 的 spec/plan/tasks 文档必须与本文件中的原则一致。

- **修订流程**：修改 Constitution 需要明确记录变更原因、影响范围、迁移方案
- **审查门禁**：每个 feature 的 plan.md 必须包含 "Constitution Compliance" 自查段，
  逐条确认与本文件的原则无冲突
- **复杂度豁免**：任何需要违反原则的设计决策，必须在对应 feature 的 spec.md
  Open Questions 中明确提出并获得批准

---

## Implementation Discipline (for Superpowers handoff)

- Before executing any tasks.md, ALWAYS read .specify/memory/constitution.md FIRST.
- Always follow TDD: Red (failing test) → Green (minimum code) → Refactor.
- Always update tasks.md checkbox after EACH task completes.
- After each task: commit, then STOP and wait for "next".
- All [FE] tasks: MUST read root DESIGN.md and the matched
  design-reference/stitch-export/<page>/ BEFORE writing any component code.
