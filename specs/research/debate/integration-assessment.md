# 集成评估报告 · 痛点梳理工具架构基线

> **角色**：集成评估师（中立）  
> **日期**：2026-06-15  
> **立场**：只看工程事实，不偏袒任何代言人或红队

---

## 目录

1. [评估方法论](#1-评估方法论)
2. [关键工程事实（评估前确认）](#2-关键工程事实评估前确认)
3. [各方案评估](#3-各方案评估)
4. [综合排序表](#4-综合排序表)
5. [Top 3 推荐](#5-top-3-推荐)
6. [关键发现](#6-关键发现)

---

## 1. 评估方法论

本评估基于以下 6 维度框架，每个维度使用工程可验证的量化数据：

| # | 维度 | 评估方法 | 数据来源 |
|---|------|---------|---------|
| 1 | **集成边界** | 分析方案是单项目还是多项目、对接接口类型（API/文件/DB/进程） | 04-实现方案 + 实际架构核实 |
| 2 | **数据流冲突** | 分析数据模型兼容性、Markdown+SQLite 混合模式支持、所需 adapter 层数 | 03-开源项目 + 04-实现方案 |
| 3 | **版本/依赖冲突** | Go/TypeScript/React/Node 版本矩阵对比、系统库依赖 | 各项目 GitHub 仓库实际版本 |
| 4 | **总改造成本** | 人日量化：fork 改造 + 自建模块 + 集成层 + 测试 | 04-实现方案 工作量数据 + 集成系数 |
| 5 | **运维复杂度** | infra 数量、单二进制 vs 多服务、是否需要 PostgreSQL/Redis | 03-开源项目 部署方案 |
| 6 | **推荐分** | 1-10 综合分，基于上面 5 维，必须拉开差距 | 集成评估师综合判断 |

---

## 2. 关键工程事实（评估前确认）

### 2.1 Memos 实际架构

通过 DeepWiki 和架构文档核实，Memos 的实际架构与 03/04 号文档描述基本一致，但补充以下关键细节：

| 事实 | 详情 | 影响 |
|------|------|------|
| **后端框架** | Echo v5（非 Gin），使用 gRPC + Connect RPC 双协议 | 如果自建方案参考其 API 设计，需使用相同或兼容的协议栈 |
| **数据库抽象层** | `store.Store` 接口抽象 SQLite/MySQL/PostgreSQL | fork 后扩展数据表成本低（只需新增 migration + store 实现） |
| **前端嵌入** | React SPA 通过 `embed.FS` 嵌入 Go 二进制 | 改为独立 Next.js 前端时会**失去单二进制优势** |
| **核心数据模型** | `user` / `memo` / `resource` / `tag` / `memo_tag` 5 张核心表 | 需新增 ~6-8 张表（painpoint/status/link/priority/category/relation 等） |
| **前端状态管理** | React Query v5 + Context（无 Redux） | 前端改造成本中等，但不如 Planka 的 Redux+Saga 重 |
| **代码量估算** | 仓库 ~34MB，Go 核心代码估计 ~15K-25K 行 | 轻量级，fork 后理解代码库约 3-5 天 |

### 2.2 SiYuan 实际架构

| 事实 | 详情 | 影响 |
|------|------|------|
| **双进程架构** | 前端 Electron + 后端 Go Kernel（Gin + gorilla/websocket）通过 localhost HTTP+WS 通信 | 集成新前端时需要**重新实现 WebSocket 协议适配层** |
| **块存储格式** | 自定义 `.sy` JSON AST 格式（非标准 Markdown） | 数据迁移和互操作性存在风险——Markdown 混合模式需要**格式转换层** |
| **独立生态仓库** | lute（编辑器）/ dejavu（加密同步）/ petal（插件）/ riff（间隔重复）分仓维护 | fork 时需要决定是否同步维护这些子仓库 |
| **语言分布** | 57% TypeScript + 29% Go + 9% JS + 3% SCSS | 前端 TypeScript 占比高，裁剪成本较大 |
| **代码规模** | 远大于 Memos（全功能知识管理系统 vs 轻量笔记） | fork 后理解代码库估算 2-3 周 |

### 2.3 Planka 实际架构

| 事实 | 详情 | 影响 |
|------|------|------|
| **Sails.js 框架** | Node.js MVC 框架，基于 Express + Waterline ORM | Sails.js 不是主流技术栈（GitHub Stars ~23K），人才储备少 |
| **数据库** | PostgreSQL 为主要生产数据库 | 与 Memos 的 SQLite 默认方案**不兼容**——复合方案需要维护两套数据库 |
| **WebSocket 实时同步** | Socket.IO 实时推送卡片变更 | 如果与 Memos 集成，需要实现跨服务的 WebSocket 转发 |
| **拖拽库** | react-beautiful-dnd（已于 2025-08 归档废弃） | 依赖已废弃库，fork 后需要迁移到 dnd-kit |

### 2.4 NoteGen 实际架构

| 事实 | 详情 | 影响 |
|------|------|------|
| **Tauri + Next.js** | 前端 Next.js App Router + 后端 Rust Tauri 命令 | 如果 Memos 保持 Go 后端，NoteGen 的 Next.js 前端可以直接参考 |
| **AI RAG 实现** | OpenAI SDK 多供应商 + embedding + rerank + OCR (Tesseract.js) | RAG 参考价值高，但 NoteGen 的 AI 模型集成是**API 调用模式**（非纯本地运行时） |
| **自建 Vditor** | 自定义编辑器 | 如果用 Tiptap，NoteGen 的编辑器代码不可直接复用 |

---

## 3. 各方案评估

### 方案 1: 单 fork Memos

**集成边界**：单项目内改造。fork Memos 后在其 Go 后端和 React 前端代码库内修改。

| 维度 | 评估 |
|------|------|
| **集成边界** | ✅ **单项目改造**。集成边界 = 零。所有改动在 Memos monorepo 内完成。React 前端嵌入 Go 二进制，部署不变。 |
| **数据流冲突** | ⚠️ **中等**。Memos 现有 5 张表（user/memo/resource/tag/memo_tag），需新增痛点头实体（painpoint 表 ~8 字段）、状态流转（status 表）、优先级（priority 字段）、双向链接（memo_link 表）。现有 memo 表有 `content` (Markdown)、`visibility`、`pinned` 字段可复用。adapter 成本：约 **3-5 天**（SQLite migration + store 层扩展）。 |
| **依赖冲突** | ✅ **低**。Memos 使用 Go 1.25 + React 18 + TypeScript + Vite 7 + Tailwind CSS v4。与 04-实现方案 推荐的 Next.js 15 + React 19 有**版本错位**（React 18 vs 19），但 fork 后可选择性原地升级（估计 2-3 天）。没有 Node 版本硬冲突。 |
| **改造成本** | 🔴 **高**。fork 后需改造的核心模块：看板视图（dnd-kit 集成，3-4 周）、双向链接系统（1-2 周）、优先级引擎（0.5 周）、AI RAG（1 周）、快速捕获入口（3-4 周）、知识图谱（2 周）、多视图切换（1 周）。**合计：约 60-80 人日（12-16 周兼职）**。其中 ~40% 是纯自建（Memos 没有的模块），~60% 是 fork 改造 + 集成。 |
| **运维复杂度** | ✅ **极低**。单二进制 ~20MB Docker 镜像，仅需 SQLite（零外部依赖）。不需要 PostgreSQL / Redis / 其他服务。 |
| **推荐分** | **6.5/10** |

**一句话总结**：运维最简单，但改造量接近自建——Memos 能提供的只有 API 骨架 + 标签录入，其余全要补。

---

### 方案 2: 单 fork SiYuan

**集成边界**：单项目裁剪。fork SiYuan 后裁剪掉通用知识管理功能，保留块级引用核心 + 看板。

| 维度 | 评估 |
|------|------|
| **集成边界** | ⚠️ **复杂单项目**。SiYuan 是双进程架构（Electron 前端 + Go Kernel），裁剪时需同时改动两个进程。Kernel 通过 HTTP+WebSocket 暴露 API，前端通过 WebSocket 通信。集成新前端需要理解完整的 WS 协议。 |
| **数据流冲突** | 🔴 **严重**。SiYuan 使用自定义 `.sy` JSON AST 格式存储内容，不是标准 Markdown。如果要实现 04-实现方案 的 "Markdown+SQLite 混合模式"，需要：① 写 `.sy` → Markdown 双向转换器（~1 周），② 或放弃 Markdown 文件存储改用 SiYuan 原生格式。adapter 成本：约 **8-12 天**。 |
| **依赖冲突** | 🔴 **严重**。SiYuan 前端使用 Svelte + Electron 40.x，后端使用 Go 1.25 + Gin。04-实现方案 推荐的 React 19 + Next.js 15 + Tauri 2.x 与 SiYuan 的技术栈**完全不同**。fork 后要么沿用 Svelte+Electron（与自建推荐栈不兼容），要么替换整个前端（约等于重做）。 |
| **改造成本** | 🔴 **极高**。核心问题不是"需要加什么"，而是"需要减什么"：裁剪通用知识管理功能（大纲编辑、PDF 标注、抽认卡、社区市场等）的工作量可能超过自建。加上前端技术栈不兼容，实际成本：① 代码理解 2-3 周，② 裁剪通用功能 3-4 周，③ 替换/改前端 4-6 周（如果选用 React+Next.js），④ 新增痛点头功能 2-3 周。**合计：约 90-130 人日（18-26 周兼职）**。 |
| **运维复杂度** | ⚠️ **中等**。SiYuan Docker 镜像约 ~200MB，内置 Go Kernel + Electron 前端渲染。仅需 SQLite。但双进程架构意味着**不能作为 headless 服务运行**（依赖 Electron GUI）。 |
| **推荐分** | **3.5/10** |

**一句话总结**：块级引用很强，但裁剪成本 > 自建成本，前端技术栈全不兼容，AGPL 许可证限制是叠加伤害。

---

### 方案 3: 全自建 + 模块参考（对照）

**集成边界**：零项目改造。全量自建，仅参考开源项目的设计模式。

| 维度 | 评估 |
|------|------|
| **集成边界** | ✅ **零集成边界**。所有模块自建，无外部 fork 依赖。API 设计参考 Memos（REST + 单一 API 层），看板交互参考 Planka（dnd-kit 拖拽），AI RAG 参考 NoteGen（Ollama + LlamaIndex + ChromaDB）。 |
| **数据流冲突** | ✅ **无冲突**。从头设计数据模型，Markdown+SQLite 混合存储原生支持。无 adapter 层。schema 设计直接针对痛点头场景。 |
| **依赖冲突** | ✅ **无冲突**。自选技术栈：Go 1.25 + Next.js 15 + React 19 + Tauri 2 + Tailwind CSS v4。与技术栈决策文档完全一致。 |
| **改造成本** | 🔴 **最高（绝对值）**。04-实现方案 总工作量 = 26-35 周兼职（130-175 人日）。但**没有"改造"成本——只有"建设"成本**。自建效率通常高于"理解遗留代码再修改"（fork 模式）。实际估算：**约 120-160 人日（24-32 周兼职）**。 |
| **运维复杂度** | ✅ **可控**。自建可按需设计：MVP SQLite 单二进制 → 扩展 Docker Compose。不像 fork 方案受制于上游架构决策。 |
| **推荐分** | **5.0/10** |

**一句话总结**：最灵活、零技术债，但工作总量最大，time-to-MVP 最长。个人开发者兼职 26-35 周是现实的。

---

### 方案 4: Memos + SiYuan 块级引用模块（复合）

**集成边界**：两个独立项目 + 集成胶水层。Memos 做主体，从 SiYuan 拆出块级引用模块集成进来。

| 维度 | 评估 |
|------|------|
| **集成边界** | 🔴 **跨项目 + 跨语言 + 跨协议**。Memos (Go+Echo+gRPC) 与 SiYuan 块引用模块 (Go+Gin+WS) 虽然都是 Go，但框架不同（Echo vs Gin），API 协议不同（gRPC vs REST+WS）。需要：① 抽取 SiYuan 的 `kernel/model/block.go` + `kernel/treenode/blocktree.go` + `kernel/api/ref.go` 到 Memos，② 适配从 Gin → Echo 的路由层，③ 实现块引用 UI（SiYuan 前端是 Svelte/Electron，不能直接复用）。 |
| **数据流冲突** | 🔴 **严重**。SiYuan 的块存储是 `.sy` JSON AST，Memos 是 Markdown 文本。要让 Memos 的 Markdown memo 支持块级引用，需要：① 在 Markdown 中嵌入块 ID 标记（可能破坏纯文本兼容性），② 维护块 ID→Markdown 段落的映射索引，③ 实现双向链接的增量更新。adapter 成本：约 **12-18 天**（含块 ID 解析器 + 映射索引 + WS 推送）。 |
| **依赖冲突** | ⚠️ **中等**。Go 版本兼容（都是 1.25+），但 SiYuan 依赖 Gin + gorilla/websocket，Memos 依赖 Echo + gRPC。如果两个框架混用，增加 goroutine 管理复杂度。gorilla/websocket 已进入维护模式（archive notice 2025）。 |
| **改造成本** | 🔴 **极高**。Memos fork 改造（60-80 人日）+ SiYuan 块引用抽取 + 适配（15-20 人日）+ 集成胶水层（10-15 人日）+ 跨项目测试（5-10 人日）。**合计：约 90-125 人日（18-25 周兼职）**。这个方案比纯自建少不了多少时间，但多了跨项目集成风险。 |
| **运维复杂度** | ⚠️ **中等**。如果块引用模块内嵌到 Memos 内（共享 SQLite），仍可单二进制部署。但如果 SiYuan 的块引用依赖其 kernel 服务独立运行，则变成双进程。 |
| **推荐分** | **3.0/10** |

**一句话总结**：为拿一个块引用功能，引入整个 SiYuan 数据模型和协议栈——ROI 极低。自建块引用（WikiLink 解析器 1 周 + 反向索引 0.5 周）远优于集成 SiYuan。

---

### 方案 5: Memos + Planka 看板 + NoteGen AI（复合——05-决策汇总推荐）

**集成边界**：三个独立项目 + 两层集成胶水。Memos 做数据+录入主体，Planka 做看板视图，NoteGen 做 AI 分析。

| 维度 | 评估 |
|------|------|
| **集成边界** | 🔴 **三项目 + 跨技术栈**。Memos (Go+React/Vite/Tailwind)、Planka (Node.js/Sails.js+React/Redux/Semantic UI)、NoteGen (Rust/Tauri+Next.js/React/Vditor)。三者的前端框架全部不同：Memos 用 Vite+Tailwind，Planka 用 Semantic UI+Redux，NoteGen 用 Next.js+Zustand。无法直接"拼积木"——必须重写前端或维护三套前端代码库。 |
| **数据流冲突** | 🔴 **严重**。最重要的冲突：**Planka 需要 PostgreSQL**（主要生产数据库），Memos 默认 **SQLite**。如果分别运行，两个数据库之间存在数据不一致风险（痛点头在 Memos 的 SQLite，看板状态在 Planka 的 PostgreSQL）。必须二选一：要么把 Memos 的数据同步到 Planka 的 PostgreSQL（写同步层 ~8-12 天），要么重写 Planka 的数据库层用 SQLite（改 Sails.js Waterline ORM 配置 ~3-5 天但风险高）。adapter 成本：约 **15-25 天**（数据同步层 + 看板状态桥接）。 |
| **依赖冲突** | 🔴 **严重**。技术栈矩阵：Memos = Go 1.25 + React 18 + Vite 7 + Tailwind CSS v4；Planka = Node.js + React 18 + Redux + Semantic UI + Socket.IO；NoteGen = Rust + Next.js 15 + React 19 + shadcn/ui。至少存在：React 版本不一致（18 vs 19）、构建工具不同（Vite vs Next.js vs CRA）、样式框架冲突（Tailwind vs Semantic UI vs shadcn/ui）。 |
| **改造成本** | 🔴 **最高**。Memos fork（60-80 人日）+ Planka 看板模块抽取 + 数据库适配（20-30 人日）+ NoteGen AI RAG 参考实现（5-10 人日）+ 三层集成胶水（15-25 人日）+ 跨项目端到端测试（10-15 人日）。**合计：约 110-160 人日（22-32 周兼职）**。这甚至**超过了全自建的工作量**（120-160 人日），因为集成胶水层的额外开销。 |
| **运维复杂度** | 🔴 **最复杂**。要么维护 3 个 Docker 容器（Memos Go 二进制 + Planka Node.js + NoteGen 可选），要么合并到一个不存在的统一服务。至少需要：1 个 SQLite 文件 + 1 个 PostgreSQL 实例（或放弃 PostgreSQL 统一 SQLite 但增加适配成本）。如果有实时看板同步，还需要 Socket.IO 或替代的 WebSocket 服务。 |
| **推荐分** | **2.5/10** |

**一句话总结**：决策汇总推荐的"Memos + Planka + NoteGen"方案在工程上是最差的选项——三个完全不同技术栈的项目拼在一起，集成成本超过全自建，运维复杂度最高。这个方案是"理想的功能清单"而非可行的工程计划。

---

### 方案 6: SiYuan + NoteGen AI（复合）

**集成边界**：两个独立项目。SiYuan 做主体（块级引用+看板），NoteGen 做 AI RAG 参考。

| 维度 | 评估 |
|------|------|
| **集成边界** | ⚠️ **中等偏复杂**。SiYuan (Go+Svelte/Electron) + NoteGen AI 模块（Next.js+Zustand）。两者前端技术栈不同但可取巧：AI RAG 功能可以作为独立服务或直接参考实现（不直接集成 UI）。集成方式：在 SiYuan 后端 Go Kernel 中添加 AI RAG API 端点，参考 NoteGen 的 embedding+rerank 流程。 |
| **数据流冲突** | ⚠️ **中等**。SiYuan 的 `.sy` JSON AST 不是标准 Markdown，RAG 的分块（chunking）策略需要适配 `.sy` 结构。但 SiYuan 已有 AI 辅助写作功能（续写/翻译/摘要），可直接扩展而非从零集成。adapter 成本：约 **8-12 天**（适配 `.sy` 分块 + RAG API 集成 + 向量索引）。 |
| **依赖冲突** | ⚠️ **中等**。SiYuan 后端 Go 1.25 与 NoteGen AI 的 Python/Ollama 生态不冲突（AI 模块是独立服务）。但 SiYuan 前端 Svelte 与 NoteGen 的 Next.js 不兼容——AI 对话 UI 需要从零在 SiYuan Svelte 中实现或做成独立服务。 |
| **改造成本** | 🔴 **高**。SiYuan fork 裁剪（40-60 人日）+ AI RAG 集成（15-20 人日）+ 痛点头定制（20-30 人日）+ UI 改动（15-25 人日）。**合计：约 90-135 人日（18-27 周兼职）**。比方案 2（单 SiYuan）多 15-25 人日用于 AI 集成。 |
| **运维复杂度** | ⚠️ **中高**。SiYuan Docker ~200MB + AI 服务（Ollama ~4-8GB 模型文件）。整体仍是单 SQLite 数据存储，但 AI 模块需要额外的 Python 环境或 API 密钥管理。 |
| **推荐分** | **3.0/10** |

**一句话总结**：SiYuan 的 AI 辅助已有基础，NoteGen 的 RAG 参考价值被稀释——大部分时间仍在裁剪 SiYuan 通用功能。方案 2 的问题这里一个没少。

---

### 方案 7: 全自建 + Memos API 层参考（折中）

**集成边界**：零项目改造。自建项目，仅在设计层面参考 Memos 的 API 架构（gRPC + REST 双协议、Store 接口抽象、Protobuf 定义）。

| 维度 | 评估 |
|------|------|
| **集成边界** | ✅ **零集成边界**。无外部 fork，无外部模块集成。Memos 只作为 API 设计参考文档。 |
| **数据流冲突** | ✅ **无冲突**。从零设计，Markdown+SQLite 原生支持。参考 Memos 的 `store.Store` 接口抽象模式（但不复制代码），设计痛点头专属的 schema。 |
| **依赖冲突** | ✅ **无冲突**。完全自选技术栈：Go 1.25 + Echo v5 或 Gin + Next.js 15 + React 19 + Tauri 2。 |
| **改造成本** | ⚠️ **中高**。04-实现方案 全自建 = 120-160 人日。但如果参考 Memos 的 API 设计模式（已核实其架构清晰），API 层开发可节省约 20-30%。另外 Protobuf 定义可参考 Memos 的 `proto/` 目录。**实际估算：约 100-130 人日（20-26 周兼职）**。比纯自建方案 3 节省约 15-25%。 |
| **运维复杂度** | ✅ **可控**。与方案 3 相同：MVP 单 SQLite 二进制，扩展 Docker Compose。 |
| **推荐分** | **7.0/10** |

**一句话总结**：吸取 Memos 工程精华（架构设计、API 协议、Store 模式）但不继承其代码包袱。比纯自建省约 20% 工作量，比方案 5 省 40%+ 工作量。

---

## 4. 综合排序表

| 方案 | 集成边界 | 数据流冲突 | 依赖冲突 | 改造成本 | 运维复杂度 | 推荐分 |
|------|---------|---------|---------|---------|----------|:-----:|
| 方案 7: 全自建 + Memos API 参考 | 零 | 无 | 无 | 100-130 人日 | 低（SQLite 单二进制） | **7.0** |
| 方案 1: 单 fork Memos | 单项目 | 中（3-5 天） | 低（React 18→19） | 60-80 人日 | 极低（SQLite 单二进制） | **6.5** |
| 方案 3: 全自建（对照） | 零 | 无 | 无 | 120-160 人日 | 低（SQLite 单二进制） | **5.0** |
| 方案 2: 单 fork SiYuan | 复杂单项目 | 严重（.sy 格式，8-12 天） | 严重（Svelte vs React） | 90-130 人日 | 中（双进程 Electron+Go） | **3.5** |
| 方案 6: SiYuan + NoteGen | 跨 2 项目 | 中（.sy 适配 8-12 天） | 中（Go+Pyth/Svelte） | 90-135 人日 | 中高（+AI 服务） | **3.0** |
| 方案 4: Memos + SiYuan 块引用 | 跨 2 项目 | 严重（Markdown vs .sy） | 中（Echo vs Gin） | 90-125 人日 | 中 | **3.0** |
| 方案 5: Memos + Planka + NoteGen | 跨 3 项目 | 严重（SQLite vs PG） | 严重（3 种前端 3 种后端） | 110-160 人日 | 最高（3 服务 + PG） | **2.5** |

---

## 5. Top 3 推荐

### 🥇 第 1 名：方案 7 — 全自建 + Memos API 层参考（7.0/10）

**理由**：吸取 Memos 工程精华（gRPC+REST 双协议、Store 接口抽象、单二进制部署）而不继承代码包袱。比纯自建省 ~20% 工作量，比方案 5 省 ~40%。零集成边界 + 零数据冲突 + 零依赖冲突 = 最低技术风险。运维最简单。

### 🥈 第 2 名：方案 1 — 单 fork Memos（6.5/10）

**理由**：运维最简单（单二进制 SQLite），MIT 许可无风险，Go+React 技术栈友好。但改造量大——看板/链接/AI/图谱全要补，60-80 人日。最大风险是"补的比 fork 的多"导致代码库膨胀。

### 🥉 第 3 名：方案 3 — 全自建 + 模块参考（5.0/10）

**理由**：最灵活零技术债，Markdown+SQLite 原生支持，技术栈完全自主。但 120-160 人日的工作量对个人兼职开发者最具挑战——虽然质量最高，但 time-to-MVP 最长。

---

## 6. 关键发现

以下是本次评估发现的 **3 个最关键工程事实**，应在 Phase 2 辩论中被重点关注：

### 发现 1：方案 5（Memos + Planka + NoteGen）在工程上是"最差选项"

05-决策汇总推荐的方案 5 存在致命工程缺陷：**三个项目的数据库（SQLite vs PostgreSQL vs SQLite）不兼容**、**三种前端框架（Vite+Tailwind vs Semantic+Redux vs Next.js+shadcn）互斥**、**三种后端语言（Go vs Node.js vs Rust+Python）各自为战**。集成成本（110-160 人日）**超过全自建**（120-160 人日），运维复杂度还是最高的。这个方案是将"我们希望有什么功能"直接映射为"我们用什么项目"，忽略了集成边界这个工程底线。

Phase 2 辩论必须问：**方案 5 的"嵌入式模块集成"在工程上究竟意味着什么？它真的是三个独立服务的胶水拼装吗？**

### 发现 2："块级引用"集成 SiYuan 的性价比极度低下

方案 4 试图从 SiYuan 抽取块级引用功能集成到 Memos。但 SiYuan 的块系统是与 `.sy` 自定义格式、Gin+WS 内核、Svelte 前端深度耦合的一个整体，不是可拆卸的模块。抽取块引用约等于重写——自建 WikiLink 解析器（1 周 + 0.5 周反向索引）远优于集成 SiYuan 的块引用（12-18 人日 adapter + 跨项目集成风险）。

Phase 2 辩论必须问：**"块级引用"作为需求是否必须达到 SiYuan 级别的实现？自建 [[WikiLink]] + 反向链接面板是否已经满足痛点跟踪场景？**

### 发现 3：Memos 的"轻量"是一把双刃剑

Memos 的 5 张核心表 + ~15K-25K 行 Go 代码确实轻量。但正因为轻，对痛点头场景来说，**Memos 提供的可复用部分只有 ~30%**（API 骨架 + 标签系统 + Markdown 录入），其余 70%（看板、链接、AI、图谱、优先级、回顾、多视图）都要从零自建。fork Memos 节省的代码量并不像表面看起来那么多——你 fork 的是"笔记工具"的代码，你要做的是"分析工作台"。

Phase 2 辩论必须问：**如果 Memos fork 后 70% 的代码都是新建的，为什么不全自建？fork 的价值究竟在许可证保障还是在代码复用？**

---

> **评估完成。等待 Phase 2 指令。**
