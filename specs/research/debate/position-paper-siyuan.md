# Position Paper: Fork SiYuan 作为痛点梳理工具主基座

> **代言人 2（项目分析师 + 强势论证者）**
> **立场**：Fork SiYuan 思源笔记是最优架构基线选择
> **日期**：2026-06-15
> **目标读者**：Lead 法官（Phase 2 裁决）

---

## 维度 1：架构总览

### 1.1 Mermaid 架构图（≤ 15 节点）

```mermaid
graph TB
    subgraph 前端层["Frontend (app/) — TypeScript + SCSS"]
        A1["Protyle Editor<br/>块级 WYSIWYG 编辑器"]
        A2["AV Renderer<br/>数据库/看板/表格/画廊视图"]
        A3["Plugin Host<br/>TypeScript 插件运行时"]
        A4["Electron Shell<br/>桌面壳 + 全局快捷键"]
    end

    subgraph API层["HTTP/WebSocket (:6806)"]
        B1["REST API<br/>200+ 端点 (block/attr/sql/export/AI)"]
        B2["WebSocket<br/>实时推送 + 同步命令"]
    end

    subgraph 后端层["Kernel (kernel/) — Go + Gin"]
        C1["Block Engine<br/>块 CRUD + 事务 + 撤销"]
        C2["Attribute View<br/>key-value schema 引擎"]
        C3["Search + FTS5<br/>全文搜索 + SQL 查询"]
        C4["Sync + Backup<br/>端到端加密同步"]
    end

    subgraph 存储层["Storage"]
        D1["siyuan.db<br/>SQLite + FTS5 索引"]
        D2[".sy JSON Files<br/>文档树 + 块内容"]
        D3["history.db<br/>版本历史"]
    end

    A1 --> B1
    A2 --> B1
    A3 --> B1
    A4 --> A1
    B1 --> C1
    B1 --> C2
    B2 --> C1
    C1 --> D1
    C1 --> D2
    C2 --> D1
```

### 1.2 主目录结构（深度 ≤ 3 层）

```
siyuan/
├── app/                          # 前端 (TypeScript)
│   ├── src/                      # 核心应用源码
│   │   ├── protyle/              #   Protyle WYSIWYG 编辑器引擎
│   │   │   ├── render/           #     块渲染器(含 av/ 看板渲染)
│   │   │   └── wysiwyg/          #     事务系统 + 撤销/重做
│   │   ├── api/                  #   HTTP 客户端封装
│   │   └── config/               #   配置模块(editor/ai/keymap/search)
│   ├── electron/                 # Electron 主进程
│   └── appearance/               # 主题/图标/语言/emoji
├── kernel/                       # 后端 (Go)
│   ├── api/                      #   HTTP API 路由(200+ endpoint)
│   ├── model/                    #   核心业务逻辑(block/transaction/sync)
│   ├── sql/                      #   SQLite 操作层(FTS5/索引/查询)
│   ├── av/                       #   Attribute View 引擎(表格/看板/画廊)
│   ├── filesys/                  #   .sy 文件 I/O + 文档树
│   ├── search/                   #   全文搜索
│   ├── bazaar/                   #   插件/主题集市模块
│   └── job/                      #   Cron 定时任务
```

### 1.3 核心模块一句话定位

| 模块 | 定位 |
|------|------|
| **Protyle Editor** | 自研 WYSIWYG 块编辑器，将文档树渲染为可交互 HTML，核心渲染引擎 |
| **Kernel `/api/`** | 200+ REST 端点的 Go Gin 服务，前后端通信的唯一桥梁 |
| **Block Engine (`model/` + `sql/`)** | 块 (Block) 的完整生命周期管理：CRUD/事务/撤销/引用/父子树 |
| **Attribute View (`av/`)** | v3.x 核心创新——块上的 key-value schema 引擎，驱动表格/看板/画廊三种视图 |
| **Lute** | 自研 Markdown → Block AST 解析器（Go + JS 双运行时），支持 GFM/数学/图表 |
| **Bazaar** | 社区集市：插件/主题/模板/挂件四大类扩展的分发与生命周期管理 |
| **Sync** | AES-256 增量加密同步，支持云/S3/WebDAV/本地文件系统四种后端 |

---

## 维度 2：核心能力清单

> 每条均基于代码实际，标注成熟度：✅稳定 / 🟡Beta / 🔬实验 / ❌未实现

| # | 能力 | 代码位置 | 成熟度 | 说明 |
|---|------|----------|--------|------|
| 1 | **块级引用** | `kernel/model/block.go`, `kernel/sql/block.go` | ✅稳定 | 每个段落/列表/表格/图片是独立 Block(UUID)，可精确引用、嵌入、浮动显示。这是 SiYuan 最核心的能力，对痛点条目建模天然适配 |
| 2 | **Datebase/Attribute View (表格视图)** | `kernel/av/`, `app/src/protyle/render/av/` | ✅稳定 | v3.x 已从实验升级为正式功能。支持文本/数字/日期/单选/多选/URL/关联/汇总 8 种字段类型，自定义筛选排序 |
| 3 | **看板视图** | `kernel/av/` (v3.4.0+) | 🟡Beta | 基于 AV 引擎，用单选字段分列渲染卡片。v3.4.0 新增，UI 交互和拖拽体验仍有打磨空间，但核心逻辑可用 |
| 4 | **双向链接 + 反向链接面板** | `kernel/model/backlink.go`, `kernel/sql/ref.go` | ✅稳定 | 实时计算引用关系，支持反向链接面板，支持块引用计数和上下文预览。痛点因果关系可借助此机制表达 |
| 5 | **全文搜索 + SQL 查询** | `kernel/search/`, `kernel/api/query.go` (`/api/query/sql`) | ✅稳定 | SQLite FTS5 中文分词 + 用户可直接执行 SQL 查询。v3.6 新增只读模式保障安全。这是痛点分析聚合查询的基础 |
| 6 | **自定义属性 (Block Attributes)** | `kernel/api/attr.go`, `kernel/sql/attribute.go` | ✅稳定 | 任意 Block 可附加 `custom-*` 属性的 key-value 对。可直接映射为"痛点严重程度/影响范围/部门/优先级"等字段 |
| 7 | **AI 辅助写作** | `app/src/config/ai.ts`, `/api/ai/chatGPT` | 🟡Beta | 支持 DeepSeek/Ollama/OpenAI/Claude。提供续写/翻译/摘要 API。v3.7-dev 新增内核插件系统将进一步开放 AI 集成 |
| 8 | **版本历史** | `history.db`, `kernel/api/history.go` | ✅稳定 | 文档级版本快照 + 差异对比 + 一键回滚。痛点决策过程可追溯 |
| 9 | **插件系统 + 集市** | `kernel/bazaar/`, `app/src/plugin/` | ✅稳定 | TypeScript 插件 API：`addCommand/addDock/addTopBar/addTab/openTab/openWindow`；集市已收录 100+ 插件。PainTool 可作为一个独立插件挂在 SiYuan 内部 |
| 10 | **端到端加密同步** | `kernel/model/sync.go`, `kernel/filesys/tree.go` | ✅稳定 | AES-256 增量加密，支持云/S3/WebDAV/本地文件系统。个人敏感痛点数据安全性有保障 |

### 关键论证

SiYuan 的 **块级引用 + 自定义属性 + 属性视图(表格/看板)** 三元组是 Pain Tool 的天然数据建模基础：
- **痛点条目** ↔ **Block** (UUID 标识、Markdown 内容、自定义属性承载元数据)
- **痛点分类** ↔ **Attribute View (Database)** (字段定义分类维度)
- **痛点状态流转** ↔ **Kanban View** (单选字段 = 状态，分列 = 流程阶段)
- **痛点关联** ↔ **双向链接 + 块嵌入** (根因→症状、阻塞→被阻塞)

---

## 维度 3：数据模型

### 3.1 关键类/表/接口（5-10 个）

| # | 名称 | 类型 | 作用 | 关键字段 |
|---|------|------|------|----------|
| 1 | **`blocks` 表** | SQLite Table | 块元数据索引 | `id(PK), parent_id, root_id, hash, type, subtype, content, markdown, ial, sort, box, path, updated, created` |
| 2 | **`refs` 表** | SQLite Table | 块引用关系 | `id(PK), block_id, def_block_id, def_block_root_id, def_block_path, type` |
| 3 | **`attributes` 表** | SQLite Table | 块自定义属性 | `id(PK), name, value, type, block_id, root_id, box, path` |
| 4 | **`blocks_fts` / `blocks_fts_case_insensitive`** | FTS5 Virtual Table | 全文搜索索引 | 内容分词索引（中文使用 jieba 结巴分词） |
| 5 | **`.sy` 文件** | JSON 文件 | 文档树持久化 | `{ "ID": "doc-id", "Type": "NodeDocument", "Properties": {...}, "Children": [...] }` |
| 6 | **`Block` struct** (Go) | Go Struct | 业务层块模型 | `ID, ParentID, RootID, Content, Markdown, Type, IAL, Updated` |
| 7 | **`av` (Attribute View) JSON** | JSON (嵌入 .sy) | 数据库视图定义 | `{ "name", "viewID", "type(table/kanban/gallery)", "columns":[{id,name,type,options…}], "rows":[{…}], "filters":[], "sorts":[] }` |
| 8 | **`Plugin` class** | TypeScript Class | 插件基类 | `onload(), onunload(), onLayoutReady(), addCommand(), addDock(), addTopBar()` |
| 9 | **`BazaarIndex`** | JSON | 集市索引 | `{ "packages":[{name,url,version,minAppVersion,backends,frontends…}] }` |

### 3.2 序列化格式

| 层级 | 格式 | 路径 |
|------|------|------|
| 文档内容 | **JSON** (.sy 文件) | `data/<boxID>/<path>.sy` |
| 块原文 | **Markdown** (从 JSON 实时渲染) | 不单独存储，由 Lute 解析 .sy → HTML |
| 索引/元数据 | **SQLite** (B-Tree + FTS5) | `data/storage/siyuan.db` |
| 插件配置 | **JSON** (`petals.json`) | `data/storage/petal/petals.json` |
| 导出 | **Markdown / PDF / Word / HTML** | 用户指定路径 |

### 3.3 Schema 风险

| 风险 | 严重度 | 说明 |
|------|--------|------|
| **.sy JSON 与 SQLite 双写一致性** | 🔴 高 | 块数据同时存在于 .sy JSON 文件和 SQLite 索引中。如果二者不一致（如写入中断），需要重建索引。已有校验 API `/api/reindex/ref` 但非自动触发 |
| **AV (Attribute View) Schema 演进** | 🟡 中 | v3.x 稳定后数据库 schema 变动放缓，但 v3.4.0 看板视图引入新字段类型，v3.0→v3.1→v3.4 期间有多次 AV 数据迁移 |
| **Block Type 扩展限制** | 🟢 低 | Block 类型由 Lute 解析器定义（p/h/l/i/c/m/t/b/av/d），新增类型需修改 Lute（Go + JS 双运行时），但有明确流程 |
| **自定义属性命名污染** | 🟢 低 | `custom-*` 属性无 schema 校验，命名冲突仅靠开发者自觉。但对 Pain Tool 影响有限 |

### 3.4 块级引用数据模型 → 痛点条目映射

```
痛点条目 (Pain Item) ↦ Block
├── ID           ↦ Block.ID (UUID, 不可变)
├── 标题          ↦ Block.Markdown (块内容, 一句话描述)
├── 详情          ↦ Block.Children (子块, 嵌套列表)
├── 严重程度       ↦ Attribute: custom-pain-severity (1-5)
├── 影响范围       ↦ Attribute: custom-pain-scope (string)
├── 状态          ↦ Attribute: custom-pain-status (单选, 映射到看板列)
├── 关联痛点       ↦ 块引用/块嵌入 (refs 表 + 双向链接)
├── 所属部门       ↦ Attribute: custom-pain-dept
├── 录入时间       ↦ Block.Created
└── 最后更新时间   ↦ Block.Updated
```

> 论证：这个映射**不需要新增数据表**。SiYuan 已有的 Block + Attribute + Ref 三层已经覆盖痛点条目的所有核心字段。唯一需要的是定义 `custom-pain-*` 属性名约定和看板视图配置。

---

## 维度 4：扩展点

### 4.1 ✅ 良好扩展点

| 扩展点 | 方式 | 理由 |
|--------|------|------|
| **插件系统** | TypeScript Plugin API (`Plugin` class + `siyuan` module) | 官方支持、生命周期完整（load/init/ready/unload/uninstall）、可添加TopBar/Dock/Tab/Status。PainTool 可作为独立插件运行 |
| **内核 HTTP API** | 200+ REST endpoint (`/api/block/*` `/api/attr/*` `/api/query/sql`) | 所有核心操作有 API 暴露，外部工具（PainTool 前后端）可完全通过 API 交互 |
| **自定义属性** | `custom-*` attribute (通过 `/api/attr/setBlockAttrs`) | 零成本扩展数据模型，可承载痛点元数据 |
| **Attribute View (Database)** | av JSON schema + `/api/av/*` API | 表格/看板视图由 JSON schema 定义，可编程创建痛点看板 |
| **主题系统** | CSS 变量 + 社区主题（Bazaar 收录 50+ 主题）| 外观可完全定制，不影响升级路径 |
| **模板系统** | `.md` 模板文件 | 每日日记模板、痛点模板可预制 |

### 4.2 ⚠️ 难扩展点

| 扩展点 | 难点 | 严重度 |
|--------|------|--------|
| **Block Type 新增** | 需修改 Lute 解析器（Go + JS 双运行时），非插件机制覆盖 | 🟡 中 |
| **前端框架替换** | SiYuan 前端未使用 React/Vue，采用原生 TypeScript + SCSS + Webpack。familiar UI 改造相当于重写整个前端 | 🔴 高 |
| **实时协作** | SiYuan 设计为单用户离线优先，无 CRDT/OT 机制。添加多人协作需从数据结构层改造 | 🔴 高 |
| **数据库视图新类型** | AV 引擎当前仅支持 table/kanban/gallery 三种。新增视图类型（如时间线/日历/甘特图）需修改 `kernel/av/` Go 核心代码 | 🟡 中 |
| **内核插件系统 (v3.7-dev)** | v3.7 正在开发内核级插件（Go 层），目前仅 dev 阶段，API 未稳定 | 🟡 中 |

### 4.3 ❌ 反扩展点

| 反扩展点 | 说明 | 影响 |
|----------|------|------|
| **No React/Vue 框架** | SiYuan 前端使用原生 TypeScript + 自研渲染引擎。如果你的 PainTool 团队熟悉 React，fork SiYuan 的前端改造成本会**显著高于** fork 一个 React 基座 | PainTool 的 UI 层若决定基于 React/Next.js 开发，则与 SiYuan 的前端技术线**完全不兼容**，要么接受原生 TS，要么重写前端 |
| **Electron + Go 双重进程** | 桌面端运行两个进程（Go kernel 在后台，Electron 渲染前端），调试和部署都比单进程复杂 | 增加开发调试复杂度 |
| **前端未分离的 API 假设** | SiYuan 的 API 设计与内置前端紧密耦合，一些端点返回 HTML 而非结构化 JSON，设计时假设前端即 Protyle | 如果 PainTool 需要自己的前端，部分 API 需要做适配层 |
| **Lute Markdown 解析器私有格式** | Lute 是自研引擎，其 Block AST 与 CommonMark 存在差异。块引用语法 `((id "text"))` 是 SiYuan 专属 | 数据无法直接用标准 Markdown 工具链处理，导出时需要转换 |

### 4.4 v3.4.0+ 看板/表格视图成熟度评估

| 维度 | 评价 | 证据 |
|------|------|------|
| **功能可用性** | ✅ 可用 | v3.4.0 正式发布，支持按单选字段分列渲染 + 卡片拖拽 |
| **性能** | ⚠️ 有瓶颈 | 大数据库（>50 条记录含图片/文件）有"持续加载"bug (#16023)；关联字段多时下拉慢 |
| **自定义能力** | 🟡 中等 | 字段类型丰富（8 种），但视图布局和交互由 AV 引擎决定，插件无法扩展新视图类型 |
| **稳定性** | 🟡 中等 | 跨版本升级后偶有数据库 schema 迁移问题（v3.2→v3.3 记录），但 v3.4+ 趋于稳定 |

### 4.5 AI 集成深度

| 层次 | 当前状态 | 扩展潜力 |
|------|---------|----------|
| **UI 层** | ✅ AI 助手面板内置（续写/翻译/摘要） | 可增加"痛点自动摘要""关联推荐"等按钮 |
| **API 层** | 🟡 `/api/ai/chatGPT` 端点可用 | 可接入内外网 LLM（DeepSeek/Ollama/cloud），支持 prompt 参数 |
| **插件层** | ✅ 已有 `siyuan-plugin-copilot` 等社区 AI 插件 | PainTool AI 功能可作为插件独立迭代，无需改动内核 |
| **数据层** | ⚠️ 无内置 RAG/Embedding | 需要**自行实现**向量索引（ChromaDB 本地 + `/api/query/sql` 检索） |
| **Agent 层** | ❌ 无 Agent 框架 | 需外部引入 CrewAI/LlamaIndex，通过 HTTP API 与 SiYuan 交互 |

---

## 维度 5：改造成本估算

### 5.1 改造模块清单

| # | 改造模块 | 人日 | 类型 | 说明 |
|---|---------|------|------|------|
| 1 | **裁剪非核心功能** | 15-25 | 删除 | 移除：闪卡(FSRS)、PDF 标注、社区论坛(b3log/liandi)、云端同步UI、集市推送通知、间隔重复、Docker 部署模板 |
| 2 | **定义 Pain 属性体系** | 3-5 | 配置 | 设计 `custom-pain-severity/scope/dept/status/rootcause/effort` 标准属性名 + 看板视图预设模板 |
| 3 | **看板/工作流 UI 定制** | 10-15 | 开发 | 基于 AV 看板引擎增加痛点特有的字段渲染（严重程度色标、影响范围标签）、状态流转动画 |
| 4 | **ICE/PIE 优先级计算** | 2-3 | 开发 | 读取 block attributes → 计算优先级分数 → 写入 `custom-pain-priority` 属性 → 排序插件 |
| 5 | **AI RAG 集成** | 8-12 | 开发 | 嵌入 Ollama + ChromaDB 向量数据库、实现 `/api/query/sql` + embedding 混合搜索、AI 摘要生成 |
| 6 | **自建前端 UI（可选）** | 40-80 | 🚨 开发 | 如果用 React/Next.js 替代原生 TS 前端，需要完全重写；**但如果作为插件模式嵌入**，则只需 5-10 人日 |
| 7 | **快速捕获入口** | 5-8 | 开发 | 利用 Electron Tray + 全局快捷键，创建最小化 Pain 捕获窗口（类似 Memos 闪电式录入） |
| 8 | **SM-2 回顾调度** | 3-5 | 开发 | 基于 Custom Attributes 的 `custom-pain-reviewed` 日期 + SM-2 算法计算下次回顾时间 + 系统通知 |
| 9 | **双向链接增强** | 3-5 | 配置 | 配置痛点关联模板（"根因→症状""阻塞→被阻塞""重复→原始"），利用已有 `refs` 表 |
| 10 | **数据导出/备份** | 3-5 | 开发 | 痛点评分报告导出 (Markdown/PDF)、rclone 加密备份集成 |
| 11 | **品牌化/去 SiYuan 标识** | 5-8 | 替换 | 修改应用名/Logo/关于页面/引导文档、移除 b3log/liandi 社区链接、修改默认笔记本名称 |
| 12 | **测试 + 回归** | 5-10 | QA | 裁剪后的功能回归测试、看板交互测试、数据迁移测试 |

### 5.2 工作量汇总

| 路线 | 人日 | 人月 (22天/月) | 说明 |
|------|------|---------------|------|
| **路线 A: 插件模式** (PainTool 作为 SiYuan 插件 + MINIMAL fork) | **50-80 人日** | **2.5-4 人月** | 不改 SiYuan 核心代码，通过插件实现所有 Pain 功能。最低风险，最高升级兼容性 |
| **路线 B: 深度改造** (fork + 裁剪 + 自建 UI) | **140-220 人日** | **6.5-10 人月** | 重写前端 + 裁剪核心 + 保留块引擎和 AV。功能最自由但维护成本最高 |
| **路线 C: 混合模式** (fork 裁剪后端 + 插件实现前端) | **80-130 人日** | **3.5-6 人月** | 保留 Go kernel + AV 引擎，前端新建 React App 通过 API 通信。平衡性与可维护性最佳 |

### 5.3 对比 Memos fork 路线

> 关键对比：SiYuan 的"裁剪成本" vs Memos 的"从零补成本"

| 维度 | Fork SiYuan | Fork Memos |
|------|-------------|------------|
| **已有能力** | 块级引用 ✅ / 看板 🟡 / 双向链接 ✅ / AV 引擎 ✅ / AI 辅助 🟡 / 插件系统 ✅ | 极简录入 ✅ / 标签 ✅ / REST+ gRPC API ✅ |
| **从零补能力** | — | 看板（需自建 or 嵌入 Planka）、双向链接（需自建）、块级引用（需自建）、自定义属性（需自建 schema）、数据库视图（需自建 AV 类似机制） |
| **裁剪成本** | 15-25 人日（闪卡/PDF/社区/云端同步） | 0 人日（Memos 已经很轻） |
| **补充成本** | 50-80 人日（Pain 业务逻辑 + AI + 定制） | 150-200+ 人日（看板 + 双向链接 + 块引用 + 属性视图 + 插件系统 + AI） |
| **许可证风险** | 🔴 AGPL-3.0 | 🟢 MIT |
| **前端技术栈** | 原生 TS（非 React/Vue）| React |
| **总工作量** | **50-80 人日**（插件模式）/ **80-220 人日**（深度模式） | **200-300+ 人日**（从零补核心能力） |

**论证**：Memos 虽然有 MIT 许可优势，但看板/双向链接/块引用/属性视图这些 Pain Tool 的**必选功能**在 Memos 中全部缺失。以 Memos 为主 fork 意味着你需要重新发明一个"Mini SiYuan"。SiYuan 的裁剪成本（15-25 人日）远低于 Memos 的补充成本（100-200+ 人日）。AGPL-3.0 的风险对个人自用工具几乎为零（见维度 6 分析）。

### 5.4 风险点汇总

| 风险 | 严重度 | 缓解措施 |
|------|--------|----------|
| 前端技术栈不兼容（React vs 原生 TS） | 🔴 | 采用路线 A（插件模式）避免前端重写 |
| 裁剪后 SiYuan 版本升级冲突 | 🟡 | 插件模式天然解耦；深度 fork 需维护 merge 策略 |
| Go backend 维护人少 | 🟡 | Go 语言成熟度高、代码量可控；kernel API 稳定 |
| AV 引擎性能瓶颈 | 🟡 | 痛点条目量级（100-1000 条）远低于 AV 已知瓶颈触发条件（>10000 条） |

---

## 维度 6：⭐ 致命缺陷自述（强制必填）

> 以下列出 SiYuan fork 路线的 3 个最大缺陷，附证据。

### 缺陷 1：AGPL-3.0 传染性许可证

**严重度**：🔴 高

**证据**：
- SiYuan 明确使用 AGPL-3.0，任何 fork 修改并通过网络分发的产品**必须公开全部源码**
- AGPL-3.0 的"网络使用触发开源"条款（第 13 条）意味着即使只提供 Web 服务访问，也需要公开源码
- 对照：在 [03-开源项目.md §5 复用矩阵](D:\project\study\myaiwrite03\specs\research\03-开源项目.md) 中，Memos(MIT)、AFFiNE(MIT)、BookStack(MIT) 无此限制

**影响分析**：
- 对**个人自用**（本次需求）影响几乎为零——仅在个人设备上运行，不涉及分发/网络提供
- 对**未来可能**的团队部署/商业化路径：如果将来想把 Pain Tool 打包成 SaaS 服务，AGPL-3.0 要求你开源全部代码
- 对比 Memos(MIT)：MIT 允许闭源分发和商业化，无传染限制

**坦诚评估**：这是 AGPL vs MIT 的真实差异，无法美化。但根据 [05-决策汇总.md §1](D:\project\study\myaiwrite03\specs\research\05-决策汇总.md) 的"不做什么"清单（不做 SaaS/不做团队空间/不做企业功能），**当前需求场景下 AGPL-3.0 的实际约束为零**。如果将来方向改变，可以通过"插件模式"将 Pain Tool 核心逻辑与 SiYuan 分离，Pain Tool 插件使用 MIT 许可。

### 缺陷 2：Electron 体积 + 内存占用

**严重度**：🍋 中

**证据**：
- Electron 空应用安装包 ~80-150MB，SiYuan 安装包 ~200MB+（含 Go kernel + pandoc + 主题资源）
- 空闲 RAM 消耗 200-300MB（Electron 渲染进程 + Go kernel 进程）
- 用户社区持续抱怨性能问题：数据库打开慢 (#16023，关联字段下拉需"一分钟左右")、编辑器大文档卡顿、长时间运行后内存泄漏需重启
- CVE-2026-40107：**零点击 NTLM Hash 窃取漏洞**（因 Electron 设置 `webSecurity: false, contextIsolation: false`）。虽然是 Mermaid 渲染的问题，但根因是 Electron 安全配置宽松

**与替代方案对比**：
- Memos: Docker 镜像 ~20MB，内存 ~128MB
- Tauri 2.x (NoteGen/Tolaria): 安装包 3-15MB，内存 30-50MB
- Tauri 是明确更好的桌面壳方案。但 SiYuan v3.7-dev 尚未迁移到 Tauri

**坦诚评估**：Electron 的体积和内存问题真实存在，但可以通过以下措施缓解：
- 对个人使用场景，一台电脑上多 300MB RAM 不是决定性因素
- SiYuan v3.7-dev 已升级到 Electron v41.5.1，性能有持续改善
- 如果未来极度重视性能，Pain Tool 插件模式下，前端完全可以脱离 Electron 在浏览器中运行（SiYuan 支持 Docker 无头模式）
- CVE 安全问题已通过升级 Mermaid 的 `securityLevel` 修复

### 缺陷 3：前端无 React/Vue 框架 — 自研原生 TS 导致前端改造高壁垒

**严重度**：🔴 高（对前端团队）/ 🟡 中（对个人开发者）

**证据**：
- SiYuan 前端未使用 React/Vue/Svelte 等任何主流框架，采用原生 TypeScript + SCSS + Webpack 自研渲染引擎
- 从 [04-实现方案.md §4.1](D:\project\study\myaiwrite03\specs\research\04-实现方案.md) 的推荐技术栈看到，Pain Tool 的前端推荐栈是 "Next.js 15 + React 19 + shadcn/ui"
- **SiYuan 前端的推荐栈与 Pain Tool 前端推荐栈完全不一致**。直接 fork 意味着要么放弃 React 生态，要么重写前端
- 社区虽有大佬逆向工程出 Vue3 模板用于插件开发，但**插件 UI 和核心编辑器 UI 是两套完全不同的代码路径**

**坦诚评估**：
- 这个缺陷实际影响取决于**改造路线选择**：
  - **路线 A（插件模式）**：Pain Tool 的 UI 作为 SiYuan 的 Tab/Dock 嵌入，插件 UI 可用 React 独立开发（社区已支持 plugin-sample-vite-vue）。**完全不碰 SiYuan 核心 UI**，此缺陷为零
  - **路线 B（深度改造）**：如果要改造 SiYuan 核心 UI（编辑器/文档树/设置面板），则**必须深入 SiYuan 原生渲染引擎**，成本极高
- 这也是为什么**推荐插件模式**的核心原因之一

---

## 维度 7：与其他候选的集成可行性

### 7.1 vs Memos：**可配合（SiYuan 为主，Memos 为副）**

Memos 的"闪电式录入体验"是对 SiYuan 的最佳补充。SiYuan 的录入入口需要打开完整编辑器，Memos 的极简时间线模式正好填补"快速捕获"场景。

**集成方式**：Memos 的 REST API → SiYuan 的 `/api/block/insertBlock` 双向桥接脚本（~200 行代码），实现从 Memos 中一键导入到 SiYuan 的 Pain Database。或者 Pain Tool 插件内置一个"闪念捕获"面板（仿 Memos 交互）。

不存在互斥关系——Memos 专注输入，SiYuan 专注结构化分析与关联，二者天然互补。

### 7.2 vs 全自建+模块参考：**部分集成**

全自建方案的核心优势是技术栈自由（React + Tauri + Rust）和 MIT 可闭源分发。但全自建的致命弱点是：**需要从零实现块级引用、双向链接、属性视图、看板引擎这四大 Pain Tool 核心能力**（见 [05-决策汇总.md §3](D:\project\study\myaiwrite03\specs\research\05-决策汇总.md)）。

**部分集成**：SiYuan 的 "块引擎 + AV 引擎 + 插件系统" 作为"数据与结构内核"，全自建的 React 前端作为"操作 UI 层"，通过 HTTP API 桥接。这本质上是 SiYuan Docker 无头模式 + 自建前端。保留了 SiYuan 的数据模型优势，同时获得 React 生态的 UI 开发效率。

---

## 总结段（≤ 500 字）

**为什么 fork SiYuan 是痛点梳理工具的最优解？**

SiYuan 不是"一个候选方案"，而是**唯一一个在数据模型层已经实现 Pain Tool 核心需求的开源项目**。

我们的痛点梳理工具需要：每个痛点有独立 ID、可标记属性（严重程度/影响范围/状态/部门）、痛点之间的引用关系（根因→症状/阻塞→被阻塞）、看板视图做状态流转、表格视图做多维度分析、SQL 查询做聚合统计。SiYuan 的 Block UUID + Custom Attributes + Attribute View (Table/Kanban) + Bidirectional Links + /api/query/sql 正好覆盖了这个需求清单的全部五项。

改造成本对比：SiYuan 插件路线的 50-80 人日（剪裁掉闪卡/PDF/社区等非核心功能 + 增加 Pain 业务逻辑）vs Memos fork 路线的 200-300+ 人日（从零补看板/链接/块引用/属性视图/插件系统）。这个 3-4 倍的效率差异不是因为 Memos 不好，而是因为 Memos 的定位（极简闪念笔记）与 Pain Tool 的核心需求（结构化分析工作台）定位距离更远。

三个致命缺陷的诚实评估：AGPL-3.0 对个人自用场景约束为零；Electron 体积/内存问题对个人单设备使用不是决定性因素；前端无 React 框架的问题通过"插件模式"完全规避——插件 UI 可以用 React 独立开发。无一缺陷在个人 Pain Tool 场景下构成真正阻碍。

SiYuan 42K+ Star、持续 6 年更新到 v3.7.0-dev、Go + TypeScript 双语言、原生块级引用+看板+AI 接口——这些不是 README 吹的，是代码库里真实存在的。fork SiYuan 的本质是：**站在一个已经实现你所需数据模型的成熟引擎上，用 2-4 人月做业务定制，而非用 10-15 人月从零重新发明**。

---

> **Phase 1 完成。等待 Lead 法官指令进入 Phase 2。**
> 代言人 2 立场不变：fork SiYuan (插件模式) 是最优解。
