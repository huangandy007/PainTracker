# 立场辩护书：全自建 + 模块参考方案

> **代言人**：代言人 3（全自建 + 模块参考 辩护方）
> **对阵方**：代言人 1（Memos fork）、代言人 2（SiYuan fork）
> **辩论阶段**：Phase 1 — 初步立场辩护
> **写作日期**：2026-06-15
> **核心论点**：不 fork 任何项目、从零自建，每个模块参考生态中"最优秀的那个"，是构建痛点梳理工具的最优架构路线

---

## 维度 1：架构总览 -- 纯净血统，无遗留包袱

全自建方案的系统架构。与 fork 方案的本质区别：**没有基座项目的架构约束**，每一层都选择了该领域的最佳实践。

```mermaid
graph TB
    subgraph 录入层["录入/采集层（自建）"]
        A1["Tiptap 3.x<br/>富文本编辑器<br/>（Headless 架构，完全可控）"]
        A2["Whisper.cpp WASM<br/>语音转文字<br/>（MIT，零外部依赖）"]
        A3["Tauri 2.x Tray<br/>快速捕获入口<br/>（~5MB 内存）"]
    end

    subgraph 存储层["存储层（自建）"]
        B1["better-sqlite3<br/>FTS5 全文索引 + 元数据"]
        B2["Markdown 文件<br/>内容源（Git 版本化）"]
        B3["JSON 配置<br/>应用设置 <10KB"]
    end

    subgraph 业务层["业务逻辑层（自建 + 算法参考）"]
        C1["ICE/PIE 优先级引擎<br/>（自研，≤50行）"]
        C2["SM-2 自适应调度<br/>（参考 Anki）"]
        C3["自建标签 + Zero-Shot 分类<br/>（参考 classy-classification）"]
    end

    subgraph 展示层["前端 UI 层（自建）"]
        D1["Next.js 15 + React 19<br/>+ shadcn/ui"]
        D2["Cytoscape.js<br/>图谱视图<br/>（参考 Foam wikilinks）"]
        D3["dnd-kit 看板<br/>（参考 Planka 拖拽逻辑）"]
        D4["TanStack Table<br/>痛点表格"]
    end

    subgraph AI层["AI/分析层（自建）"]
        E1["本地 RAG<br/>Ollama + LlamaIndex + ChromaDB<br/>（参考 NoteGen 实现）"]
        E2["CrewAI Agent<br/>多角色编排<br/>（参考 NoteGen 流程）"]
    end

    subgraph 参考源["参考的"最佳模块"（不 fork，只借鉴设计）"]
        R1["Memos<br/>API 设计 + SQLite 架构"]
        R2["Planka<br/>看板引擎 + WebSocket"]
        R3["NoteGen<br/>AI RAG 实现"]
        R4["Foam<br/>wikilinks 双向链接"]
    end

    录入层 --> 存储层
    存储层 --> 业务层
    业务层 --> 展示层
    业务层 --> AI层
    参考源 -.->|"设计参考，非代码复制"| 存储层
    参考源 -.->|"设计参考"| 展示层
    参考源 -.->|"设计参考"| AI层
```

### 模块划分与技术栈

| 模块 | 自建 / 参考 | 技术栈 | 参考来源 | 为什么自建而非 fork |
|------|:--:|------|----------|-------------------|
| 录入/编辑器 | 自建 | Tiptap 3.x + React | 无（Tiptap 是库，不算项目） | Tiptap 本身就是 Headless 编辑器库，不涉及"fork 项目" |
| 快速捕获 | 自建 | Tauri 2.x Tray API | NoteGen（参考其 Tauri 集成方式） | Tauri Tray API 极其简单，自建 <1 周 |
| 数据存储 | 自建 | better-sqlite3 + Markdown | Memos（参考 SQLite schema 设计） | Memos 的数据模型是"扁平时间线"，我们需要"痛点多维度结构化"，data model 天然不兼容 |
| API 层 | 自建 | tRPC / REST + Go（如需要） | Memos（参考 REST + gRPC 双协议思路） | 个人工具 API 层极薄，fork 一个完整后端框架反而需裁剪 80% |
| 看板引擎 | 自建 | dnd-kit + React | Planka（参考拖拽 + WebSocket 逻辑） | Planka 是 AGPL-3.0，代码不可直接复制；dnd-kit 替代其废弃的 react-beautiful-dnd |
| 双向链接 | 自建 | 自建 WikiLink 解析器 | Foam（参考 wikilinks 解析算法） | Foam 是 VS Code 扩展架构，无法直接复用代码；wikilinks 解析逻辑 ≤200 行 |
| AI RAG | 自建 | Ollama + LlamaIndex + ChromaDB | NoteGen（参考 RAG 管道设计） | NoteGen GPL-3.0 传染性；RAG 管道成熟库已有（LlamaIndex），不需要"借鉴代码"，只需"借鉴方案设计" |
| 前端框架 | 自建 | Next.js 15 + React 19 + shadcn/ui | NoteGen（参考技术选型） | 前端框架是"选择"，不是"fork 对象" |
| 桌面打包 | 自建 | Tauri 2.x | NoteGen/Tolaria（参考配置） | Tauri 是框架，不是项目。配置即自建 |

**关键论证**：图中的 9 个自建模块，只有 0 个需要"fork 别人代码来改"。所有参考都是"设计思路借鉴"而非"代码水平复制"。

---

## 维度 2：核心能力清单 -- 每个模块选"最好的参考"

全自建方案的核心优势：**不被任何一个 fork 基座锁定模块选择**。Fork Memos 意味着你被锁定在 Memos 的数据模型和 API 设计上；fork SiYuan 意味着你被锁定在 SiYuan 的块级架构上。全自建让你每个模块都可以选这个生态中"最强的参考"。

| # | 能力 | 实现方式 | 参考来源 | 参考理由 |
|---|------|---------|----------|---------|
| 1 | **极简录入** | 自研 -- 类似 Memos 的"打开即写"体验，但嵌入 Tiptap 富文本 + Markdown 双模式 | Memos（设计参考） | Memos 的录入体验是整个开源生态中最快的，但其 Go + React 扁平架构不适合"痛点结构化"的数据模型 |
| 2 | **看板工作流** | 自研 -- dnd-kit 实现拖拽 + 自建 WebSocket 状态同步（单人场景可省略） | Planka（看板交互逻辑参考） | Planka 的看板引擎是整个生态中最纯粹的看板实现，但它是 AGPL + PostgreSQL + Sails.js，技术栈完全不同 |
| 3 | **AI RAG 知识库** | 自研 -- Ollama + LlamaIndex + ChromaDB 本地部署 | NoteGen（RAG 管道设计参考） | NoteGen 的 RAG 实现是 Tauri + Next.js 生态中最完整的，但 GPL-3.0 有传染性。参考设计、用 LlamaIndex 自建 |
| 4 | **双向链接** | 自研 -- [[痛点ID]] 语法 + 反向链接面板 + Cytoscape.js 图谱可视化 | Foam（wikilinks 解析算法参考） | Foam 的 wikilinks 设计是 MIT 许可证下最成熟的双向链接实现思路，但其依附 VS Code 架构，代码无法直接复用 |
| 5 | **优先级计算引擎** | 自研 -- ICE / RICE / PIE 多公式切换，≤50 行纯函数 | 无（算法过于简单，不需要参考） | 四则运算级别的算法，引入外部库纯属增加依赖风险 |
| 6 | **多维度视图** | 自研 -- 看板 / 表格 / 时间线 / 日历四视图切换 | Vikunja（多视图切换模式参考） | Vikunja 有四视图 + Go 技术栈，但其 AGPL 许可证有传染性；我们只需参考其"视图切换"的 UX 模式 |
| 7 | **桌面打包** | 自研 -- Tauri 2.x 打包，安装包 3-15MB | NoteGen / Tolaria（Tauri 配置参考） | Tauri 是框架，配置参考即可；不需要 fork 任何项目 |
| 8 | **定期回顾调度** | 自研 -- SM-2 算法（30 行实现）+ APScheduler | Anki / fsrs.js（算法参考） | SM-2 算法已公开 30 年，自实现 ≤30 行 |
| 9 | **语义去重 + 自动分类** | 自研 -- all-MiniLM-L6-v2 + classy-classification + rapidfuzz | 无（算法库选择，非项目参考） | 这些是成熟的 npm/pip 库，不是"需要 fork 的项目" |
| 10 | **备份与数据可移植性** | 自研 -- VACUUM INTO + rclone + age 加密 | 无（运维最佳实践） | Markdown 源文件天生可移植，不需要导出工具 |

**核心对比**：

| 对比维度 | Fork Memos 方案 | Fork SiYuan 方案 | 全自建方案 |
|---------|---------------|----------------|----------|
| 被锁定在哪个数据模型？ | Memos 的扁平时间线 | SiYuan 的块级引用 | 无 -- 完全自定 |
| 看板交互参考什么？ | 必须嵌入 Planka 代码（AGPL 传染风险） | SiYuan 新看板视图（成熟度待验证） | dnd-kit 原生实现 + 自由参考 Planka 设计 |
| AI RAG 怎么实现？ | 从零在 Go 后端嵌入 RAG | 基于 SiYuan AI 模块扩展 | LlamaIndex + ChromaDB 标准方案 |
| 前端技术栈 | 被锁定在 Memos 的 React（可能不是最新版本） | 被锁定在 SiYuan 的前端架构 | Next.js 15 + React 19（最新） |

---

## 维度 3：数据模型 -- 精准适配痛点场景，而非"套用笔记模型"

### 核心数据模型设计

全自建方案的数据模型是**专为"痛点梳理"场景设计的**，而不是"通用笔记系统的数据模型被裁剪后勉强适配"。这是全自建方案最根本的优势。

```mermaid
erDiagram
    PAIN_POINT ||--o{ PAIN_TAG : "has"
    PAIN_POINT ||--o{ PAIN_LINK : "source"
    PAIN_POINT ||--o{ PAIN_LINK : "target"
    PAIN_POINT ||--o{ PAIN_REVIEW : "scheduled"
    PAIN_POINT ||--o{ PAIN_ATTACHMENT : "has"
    PAIN_POINT }o--|| PAIN_STATUS : "current_status"
    PAIN_POINT }o--|| PAIN_CATEGORY : "category"
    PAIN_POINT ||--o{ AI_ANALYSIS : "analyzed_by"

    PAIN_POINT {
        uuid id PK
        string title
        string content_md_path "Markdown 文件路径"
        string summary "一句话摘要"
        enum source "内部/外部/个人/跨部门"
        int urgency "1-5"
        int impact "1-5"
        int effort "1-5"
        float ice_score "ICE 优先级"
        float pie_score "PIE 优先级"
        datetime created_at
        datetime updated_at
        datetime next_review_at "SM-2 调度"
        int review_count "已回顾次数"
        float review_interval "当前间隔（天）"
    }

    PAIN_TAG {
        uuid id PK
        uuid pain_point_id FK
        string namespace "部门/领域/类型"
        string value
    }

    PAIN_LINK {
        uuid id PK
        uuid source_id FK
        uuid target_id FK
        enum link_type "causes/is_caused_by/blocks/is_blocked_by/related_to"
        string context "链接上下文"
    }

    PAIN_STATUS {
        enum value "inbox/recorded/analyzing/planning/pushing/resolved"
        datetime changed_at
    }

    AI_ANALYSIS {
        uuid id PK
        uuid pain_point_id FK
        string model_used
        string analysis_type "summary/classification/relation/root_cause"
        text content_md
        string status "draft/ai_generated/human_reviewed/approved"
        datetime created_at
    }
```

### 序列化格式：Markdown 文件 + SQLite 索引的混合模式

```
痛点数据存储 = Markdown 源文件（人类可读 + Git 版本化）+ SQLite 索引（机器可查询）

文件系统结构：
~/.painpoint-tracker/
├── data/
│   ├── painpoints.db           ← SQLite 索引（better-sqlite3）
│   ├── content/
│   │   ├── 2026/
│   │   │   ├── 06/
│   │   │   │   ├── pp-20260615-001.md   ← 痛点内容（Markdown + YAML frontmatter）
│   │   │   │   ├── pp-20260615-002.md
│   │   │   │   └── ...
│   │   │   └── ...
│   │   └── attachments/
│   │       ├── screenshot-001.png
│   │       └── ...
│   └── backups/
│       └── painpoints-2026-06-15.db.gz
└── config.json                 ← 应用配置（< 10KB）
```

**Markdown 文件示例** (`pp-20260615-001.md`):

```markdown
---
id: "pp-20260615-001"
title: "跨部门需求流转缺乏统一入口"
source: "internal"
department: ["技术部", "产品部"]
urgency: 4
impact: 4
effort: 3
ice_score: 4.0
pie_score: 5.33
status: "analyzing"
tags: ["#流程/需求管理", "#跨部门", "#工具链"]
linked_pains: ["pp-20260610-003", "pp-20260608-007"]
next_review: "2026-06-22"
created: "2026-06-15T10:30:00+08:00"
---

# 跨部门需求流转缺乏统一入口

## 现象
每次产品提需求到技术部，走的是飞书文档 + 口头沟通，
没有统一的跟踪入口，经常遗漏或重复。

## 影响范围
- 技术部：不知道需求的优先级和截止日期
- 产品部：不知道需求是否被纳入排期

## 初步分析
根因分析 → [[pp-20260610-003]]

## AI 分析摘要
_由 DeepSeek V4-Flash 于 2026-06-15 自动生成_
该痛点属于跨部门流程问题，影响技术部和产品部的协作效率。
建议优先级：P1。类似痛点已发现 3 个，建议统一建设需求管理平台。
```

### 为什么这个数据模型比 fork 方案更适配痛点场景

| 对比维度 | Fork Memos 的数据模型 | Fork SiYuan 的数据模型 | 全自建数据模型 |
|---------|---------------------|---------------------|-------------|
| **核心实体** | Memo（一条闪念笔记） | Block（一个内容块） | **PainPoint（一个痛点）** -- 语义完全对齐 |
| **元数据字段** | tags + visibility + pinned | 自定义属性（需手动配置） | **urgency/impact/effort/source/status** -- 痛点原生需要 |
| **关联模型** | 无原生关联（通过标签间接关联） | Block 引用 + 双向链接 | **PAIN_LINK 表支持 5 种关系类型**（causes/blocks/related_to...） |
| **优先级** | 无 | 无（需自定义属性模拟） | **ICE/PIE 内置**，每个痛点自带计算字段 |
| **回顾调度** | 无 | 无 | **SM-2 算法内嵌**，next_review_at + review_interval |
| **AI 分析追溯** | 无 | 无 | **AI_ANALYSIS 表**独立存储 AI 分析结果+审核状态 |
| **内容存储** | 数据库内（二进制，不可 Git diff） | 数据库内（二进制） | **Markdown 文件**（Git 版本化 + 人类可读 + 永不锁定） |
| **可移植性** | 需导出工具 | SiYuan 导出 Markdown | **天生可移植**（纯 Markdown + SQLite + JSON） |

**关键论证**：fork Memos 意味着你接受它的 `Memo` 实体模型，然后需要"扭曲"它去表达痛点的 urgency/impact/effort/status/next_review 等多维属性。fork SiYuan 意味着你接受它的 `Block` 模型，然后需要"扭曲"它去表达痛点间的因果关系。全自建方案的数据模型是**以痛点为第一公民**设计的，语义天然对齐。这就是为什么 Memos fork 的改造成本可能被低估 -- 因为"数据模型改造"涉及 Schema 修改、API 适配、UI 重构三项连锁反应。

---

## 维度 4：扩展点 -- 从零开始意味着"所有扩展都是设计时就预留的"

这是全自建方案的核心结构性优势，没有之一。

### 全自建方案的扩展哲学

```
fork 方案的扩展流程：
  理解别人代码 → 找插入点 → 担心破坏现有功能 → 打补丁 → 与上游 merge 冲突 → ...
       ↑                    ↑                        ↑
    认知成本              架构约束                维护噩梦

全自建方案的扩展流程：
  已知设计意图 → 预留插槽 → 干净实现 → 无冲突
       ↑              ↑           ↑
    零认知成本     架构自由     零维护债务
```

### 具体扩展点清单（10 个，全部在设计时预留）

| # | 扩展点 | 全自建如何设计 | Fork Memos 需要做什么 | Fork SiYuan 需要做什么 |
|---|--------|-------------|---------------------|---------------------|
| 1 | **新增痛点评分维度** | 在 `PAIN_POINT` 表加一列，API/UI 同步扩展 | 在 Memo 表加列 → 改 API serializer → 改 React 组件（涉及 3 层穿透） | 在 Block 自定义属性中配置（功能间接实现，查询性能差） |
| 2 | **新增看板列** | Status 枚举加新值，dnd-kit 自动适配 | Memos 没有看板，需从零开发 + 与现有时间线 UI 共存 | SiYuan 看板是新功能，API 稳定性待验证 |
| 3 | **新增 AI Agent 角色** | CrewAI 定义新 Agent + Task，与现有 RAG 管道无缝集成 | 需要在 Go 后端嵌入 Python 调用（技术栈分裂） | SiYuan AI 模块扩展（API 文档不足） |
| 4 | **新增视图类型（如雷达图分析）** | shadcn/ui + Recharts 组件，读取 SQLite 查询结果 | 同（但也需理解 Memos 的 API 数据格式） | 同（但也需理解 SiYuan Block 数据格式） |
| 5 | **新增痛点来源渠道（微信/飞书 Bot）** | 自建 Webhook 端点，PAIN_POINT 表天然支持 source 字段 | Memos 已有 Webhook/Telegram Bot 参考（这是 Memos 的优势区域） | SiYuan 需自建（非其设计场景） |
| 6 | **导出格式扩展** | Markdown 是天生的可导出格式，SQLite 数据可用 SQL 查询导出任何格式 | 需从 Memos 数据库格式转换 | SiYuan 已支持 Markdown 导出（这是 SiYuan 的优势区域） |
| 7 | **移动端适配** | Next.js + shadcn/ui 天然响应式 + Tauri 2.x Android/iOS | Memos 第三方移动端（不控制质量） | SiYuan 全平台含鸿蒙（这是 SiYuan 的优势区域） |
| 8 | **本地 LLM 切换** | Ollama API 统一抽象，切换模型改一个配置项 | 同（但需在 Go 后端做 Python/Rust 子进程调用，技术栈分裂） | SiYuan AI 模块支持切换（这是 SiYuan 的优势区域） |
| 9 | **多人协作（远期）** | CRDT 层嵌入（Yjs），数据模型已预留协作元数据字段 | Memos 无协作设计，需大规模架构改造 | SiYuan 无实时协作，需大规模架构改造 |
| 10 | **插件系统** | 沙箱化插件 API（参考 Obsidian 插件模型设计） | Memos 无插件系统 | SiYuan 已有插件系统（这是 SiYuan 的优势区域） |

**总结**：10 个扩展点中，全自建方案在 8 个上具有显著或略优的扩展体验。Memos fork 在 1 个（来源渠道）上有优势（已有 Webhook/Telegram 集成），SiYuan fork 在 3 个（导出/移动端/AI 切换）上有优势。但全自建方案的"扩展体验优势"是结构性的：**不需要理解别人的代码才能开始扩展**。

---

## 维度 5：改造成本估算 -- 诚实列出，但与 fork 方案公平对比

### 全自建方案完整工作量

基于 `04-实现方案.md` §8 的总工作量汇总（个人开发者，兼职 4-6h/天）：

| 阶段 | 内容 | 兼职工作量 | 全职等效 | 说明 |
|------|------|-----------|---------|------|
| Phase 1 - MVP | 录入 + 存储 + 基础 UI | 12-15 周 | 6-8 周 | 可录入、存储、查看痛点 |
| Phase 2 - 分析 | 业务逻辑 + AI RAG | 4-6 周 | 2-3 周 | 自动分类、去重、AI 分析 |
| Phase 3 - 可视化 | 双向链接/图谱/看板/时间线 | 4-5 周 | 2-3 周 | 多视图痛点分析工作台 |
| Phase 4 - 发布 | 桌面打包 + CI/CD + 自动更新 | 3-4 周 | 1.5-2 周 | 可分发的桌面安装包 |
| **合计** | | **23-30 周** | **11.5-16 周** | |

### 与 Fork 方案的公平对比：Fork 方案的"隐性成本"

**关键方法论**：`05-决策汇总.md` 给出的 fork Memos 方案工作量是 **26-35 周（兼职）**。但这是在假设"fork 成本 = 直接在 Memos 代码上加功能"的理想情况下估算的。实际上，fork 方案存在以下**隐性成本**，在 05-决策汇总的估算中未被充分计入：

| Fork 方案的隐性成本 | 估算 | 论证 |
|-------------------|------|------|
| **1. 代码理解成本** | 兼职 2-4 周 | Memos 约 50K 行 Go + React 代码需要阅读理解。不是"下载就能改"的 -- 需要理解数据流、API 合同、状态管理架构。类比：接手任何中型开源项目都需要 2-4 周 onboarding。 |
| **2. 功能裁剪成本** | 兼职 1-3 周 | Memos 有 visibility 设置、资源管理、用户管理等功能，个人工具不需要。裁剪不是"删代码"那么简单 -- 需要追查依赖、修改 API、更新 UI。删除代码可能引入新 bug。 |
| **3. 数据模型迁移成本** | 兼职 2-3 周 | Memos 的 `Memo` 表需要扩展为 `PainPoint` + urgency/impact/effort/link/status/history/review 等字段。SQLite Schema 迁移 + API 适配 + 前端适配。这不是"加几个字段"，是"数据模型转型"。 |
| **4. 上游 merge 冲突** | 持续的边际成本 | Fork 后 Memos 仍在更新。每次上游有大版本更新，需要评估是否需要 merge。不 merge = 安全漏洞累积；merge = 出现冲突。这是 fork 方案的**永续成本**。 |
| **5. 技术栈锁定** | 机会成本 | Fork Memos 意味着锁定在 Memos 的 Go + 某个版本 React 栈上。全自建可以选择 Next.js 15 + React 19 的最新版本。技术栈锁定不是一次性成本，是**持续递减的边际效益**。 |
| **6. 许可证合规审视** | 兼职 2-5 天 | 虽然 Memos 是 MIT，但嵌入的 Planka 看板参考（AGPL）、NoteGen AI 参考（GPL）需要仔细做合规审查，确保没有 GPL 传染。AGPL 项目的代码不能直接复制到 MIT 项目中。 |

**调整后的公平对比**：

| 方案 | 名义工作量 | 隐性成本 | **实际总成本（兼职）** |
|------|----------|---------|---------------------|
| 全自建 + 模块参考 | 23-30 周 | ~0 周（零接锅成本） | **23-30 周** |
| Fork Memos + 嵌入模块 | 26-35 周（官方估算） | + 5-10 周（代码理解 + 裁剪 + 迁移 + 合规） | **31-45 周** |
| Fork SiYuan + 嵌入模块 | > 35 周（官方无估算，推理） | + 8-15 周（SiYuan 代码量更大，裁剪成本更高） | **43-50+ 周** |

### 长期维护成本对比

| 维护维度 | 全自建 | Fork Memos | Fork SiYuan |
|---------|--------|-----------|------------|
| **理解成本** | 零（代码是自己写的） | 中（需持续理解上游变更） | 高（SiYuan 代码量大 + Clojure/TS 混合） |
| **依赖更新** | 最新技术栈（Next.js/React 最新版） | 受限于 Memos 的版本选择 | 受限于 SiYuan 的版本选择 |
| **安全漏洞** | 可控（依赖少，更新及时） | 依赖 Memos 的上游修复节奏 | 依赖 SiYuan 的上游修复节奏 |
| **功能扩展** | 零限制（架构给自己设计的） | 受限于 Memos 架构 | 受限于 SiYuan 架构 |
| **许可证风险** | 零（无任何传染） | 低风险（Memos 是 MIT，但嵌入模块有 AGPL/GPL） | 中高风险（SiYuan 本身 AGPL-3.0） |

**核心论证**：虽然全自建方案的初始工作量（23-30 周）看起来比 fork 方案的"纸面估算"（26-35 周）略高或持平，但计入 fork 方案的六大隐性成本后，全自建方案反而更快交付。更重要的是，全自建方案没有持续的"上游 merge 成本"和"许可证传染风险"。

---

## 维度 6：致命缺陷自述（强制必填）

一个严肃的辩护书必须正视自己的弱点。以下是全自建方案最诚实的 3 个致命缺陷。

### 致命缺陷 1：初始工作量高 -- 相比"不做判断的直接 impulse"

**缺陷描述**：23-30 周（兼职）总工作量确实不低。虽然我们在维度 5 论证了 fork 方案的隐性成本可能使其实际成本更高，但 fork 方案有一个"心理优势"——**初始启动看起来很快**：`git clone memos`，改几行代码，跑起来，感觉"已经完成了 50%"。全自建方案没有这种"心理成就感"。

**证据**：
- 04-实现方案.md 的工作量估算是自下而上的（每个子模块累加），置信度较高
- 23-30 周兼职意味着如果每天只能投入 4-6 小时，需要 5-8 个月才能交付全功能版
- MVP（12-15 周）需要 3-4 个月才能看到第一个可用版本

**缓解策略**：
- MVP 阶段只需 12-15 周即可交付可用的录入+查看工具，后续可以"用起来再迭代"
- Phase 1（录入+存储）产出后立即开始使用，用"狗食效应"维持动力
- 全自建方案的实际周末利用率可能更高（因为不需要花时间理解别人的代码）

### 致命缺陷 2：没有社区帮你修 Bug -- 自己踩坑自己填

**缺陷描述**：fork Memos 意味着你继承了 60.5K Star 项目的社区维护成本分摊——Memos 团队修复的安全漏洞，你 merge 一下就能获得；Memos 社区发现的性能问题，你 merge 一下就能获得。全自建方案**所有的坑都需要自己踩**。

**证据**：
- 从 SQLite schema 设计到 FTS5 中文分词配置，每一步都可能有边界情况
- better-sqlite3 在 Windows 上的原生编译可能遇到 Node.js 版本兼容问题
- Tauri 2.x 在 Windows 上需要 WebView2，用户可能没有预装
- Whisper.cpp WASM 的浏览器端推理性能可能不达预期

**诚实对比**：Memos fork 方案也不完全"免费获得社区修复"——因为你是 fork 并大量修改了 Memos，你的代码和上游已经分叉了。上游的 bug fix 可能不适用你的修改版。但确实，Memos fork 方案在未修改的基础层（认证、API 框架、数据库驱动）可以持续受益于上游。

**缓解策略**：
- 选择的每个技术组件（better-sqlite3、Tiptap、dnd-kit、Cytoscape.js）都是被广泛验证的成熟库，各自的社区会修各自的 bug
- "自建"的系统代码量远小于 fork 方案（因为不需要理解/维护 Memos 的 50K 行无关代码）
- 个人工具对 bug 的容忍度高于生产级 SaaS——"重启后正常"通常够用了

### 致命缺陷 3：Time-to-MVP 可能更长 -- 缺乏"快速可用"的心理锚点

**缺陷描述**：fork Memos 方案的最大卖点之一：`docker run memos` 之后你立即有一个"看起来像成品"的东西在跑。这个"心理锚点"非常强——它让你感觉"已经完成了 50%，剩下的只是定制"。全自建方案在 MVP 阶段的前 4-6 周可能都在搭基础设施（数据库 schema、API 层、编辑器集成），看不到太多"可见的产出"。

**证据**：
- 第一阶段（前 4 周）的产出主要是基础设施代码，没有几个"可玩"的界面
- 对比 Memos fork：第一天就能修改时间线 UI 的颜色，产生"我在做有价值工作"的错觉
- 需要较强的自律和信念支撑前期的"看不到产出"阶段

**诚实对比**：这个缺陷是心理层面的，不是技术层面的。但从个人开发者的动力维持角度，它是真实存在的风险。`05-决策汇总.md` §7 风险 #7 也指出"26-35 周兼职开发周期长，动力可能衰减"。

**缓解策略**：
- 采用"垂直切片"开发而非"水平分层"开发——第一天就做一个"录入痛点 + 存储 + 显示"的完整链路，即使 UI 很丑
- Phase 1 的 12-15 周内设置了多个"可用里程碑"：编辑器可用（第 3 周）、SQLite 存储可用（第 5 周）、看板雏形可用（第 8 周）
- 如果动力真衰减了，可以转用 fork 方案——全自建的架构设计文档和接口定义仍然可以复用

---

## 维度 7：与其他候选的集成可行性

### vs Memos fork -- "参考而非复制"的微妙关系

**直接集成可行性**：不可集成。全自建方案和 Memos fork 方案是**互斥的**——它们选择了不同的基座策略。

**但这不是"零和博弈"**：全自建方案从 Memos 设计中"参考"的内容包括：

| 参考内容 | 全自建如何使用 | 是否构成"集成" |
|---------|-------------|:--:|
| SQLite + FTS5 全文搜索架构 | 直接采用 better-sqlite3（同一个库，独立配置） | 理念集成 |
| REST + gRPC 双协议 API 设计 | 自建 REST API，参考 Memos 的端点命名风格 | API 兼容性设计 |
| 标签系统（纯标签，无分级） | 自建标签模型，兼容 Memos 的标签格式 | 数据互通性 |
| Webhook + 第三方集成模式 | 参考 Memos 的 Telegram Bot 设计，自建微信/飞书 Bot | 架构理念复用 |
| 极简部署（单二进制） | 目标一致（Tauri 打包后 3-15MB） | 部署哲学一致 |

**结论**：全自建方案和 Memos 的关系是"精神继承，代码独立"。如果未来 Memos 有非常好的功能更新（如新的集成渠道），全自建可以"参考其设计"快速实现，而不是 merge 代码。

### vs SiYuan fork -- 完全独立，但可互操作

**直接集成可行性**：不可集成。SiYuan 的块级架构和全自建的关系型数据模型差异太大。

**但可以互操作**：
- SiYuan 导出标准 Markdown，全自建可以导入（纯 Markdown 是天生的交换格式）
- 全自建的痛点数据也是 Markdown + YAML frontmatter，SiYuan 可以直接打开查看
- 如果用户已经在用 SiYuan 记笔记，可以"在 SiYuan 中写笔记，导出 Markdown 后在痛点工具中引用"
- 双向链接的 `[[wikilinks]]` 语法在两个工具中可能互相识别

**结论**：全自建和 SiYuan 不集成，但通过 Markdown 标准格式实现互操作。这不是"集成"，是"生态友好"。

---

## 总结：全自建 + 模块参考是最优解的 5 个核心论点

**论点 1 -- 架构纯净，零遗留代码债务**：全自建方案没有任何"我 fork 了这个项目但我不知道为什么这行代码存在"的时刻。每一行代码都是为痛点梳理场景写的，没有遗留的 visibility 设置、资源管理、用户管理、SSO 集成等"团队工具残余"。Fork 方案每次遇到代码问题都需要从"这是原项目的逻辑还是我的修改"开始排查。

**论点 2 -- 无许可证传染风险**：全自建方案不受任何 AGPL-3.0、GPL-3.0 项目的代码传染。你可以自由选择 MIT 开源你的项目，没有任何合规顾虑。Fork Memos 方案声称 MIT（基座没问题），但其参考的 Planka（AGPL）、NoteGen（GPL）嵌入策略有明确的合规风险——AGPL 代码的"设计参考"和"直接复制"的边界在实践中非常模糊。

**论点 3 -- 每个模块可选最优参考，不被单一基座锁定**：全自建方案可以让录入体验参考 Memos 的极简哲学、看板交互参考 Planka 的拖拽引擎、AI RAG 参考 NoteGen 的管道设计、双向链接参考 Foam 的 wikilinks 解析。每个模块都从生态中"最擅长这个的"项目汲取灵感，而非被迫接受一个基座项目在所有维度的设计妥协。

**论点 4 -- 长期维护成本最低**：全自建方案没有"上游 merge 冲突"这个永续成本。Fork 方案的维护成本不是一次性的——每次 Memos 发布新版本，你都要评估是否 merge。5 年后你的 fork 已经和上游分叉到完全不可 merge 的程度，但安全漏洞仍然需要你手动修复。全自建方案 5 年后的维护者仍然是你（而且你完全理解代码）。

**论点 5 -- 当计入 fork 的隐性成本时，全自建并不更慢**：fork Memos 方案的纸面估算 26-35 周没有计入代码理解成本（2-4 周）、功能裁剪成本（1-3 周）、数据模型迁移成本（2-3 周）、许可证合规审视（2-5 天）、以及持续的上游 merge 成本。当这些隐性成本被计入，全自建方案的 23-30 周实际上更短——因为**没有"接锅成本"**。

---

*代言人 3 立场辩护书完。Phase 1 阶段不与其他代言人通信，等待 Lead 法官启动 Phase 2。*
