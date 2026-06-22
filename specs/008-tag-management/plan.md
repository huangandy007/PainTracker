# Implementation Plan: F8 标签管理

**Branch**: `008-tag-management` | **Date**: 2026-06-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/008-tag-management/spec.md`

## Summary

为痛点梳理工具增加用户自定义的层级标签体系。标签以侧边抽屉形式展示，支持创建/重命名/合并/删除，
以及按标签 AND 组合筛选痛点。技术方案：后端新增 `tag` 包（独立于 `pain`），SQLite 新建 `tags` 表
+ `pain_points.tags` JSON 数组字段；前端新增 `tag-management/` 组件目录，复用 shadcn/ui 抽屉
和 dnd-kit 拖拽基础设施。

## Technical Context

**Language/Version**: Go 1.21+ (backend) + TypeScript 5.x (frontend)

**Primary Dependencies**: Echo v4 (HTTP), modernc.org/sqlite (纯 Go SQLite), Next.js 15 App Router,
React 19, Tailwind CSS, shadcn/ui (base-ui), dnd-kit (拖拽)

**Storage**: SQLite — 新建 `tags` 表，扩展 `pain_points` 表新增 `tags` JSON 列（已有字段，需补 migration 确认）

**Testing**: `go test ./...` (backend), Vitest + Testing Library (frontend), Playwright + axe-core (a11y)

**Target Platform**: 浏览器 (Windows 10+ Chrome/Edge), 纯本地 localhost:3000 + :57080

**Project Type**: Web application — Go API server + Next.js SPA 前端

**Performance Goals**: 标签树首屏 ≤1s, CRUD 操作 UI 反馈 ≤200ms, 标签筛选 ≤500ms (1000条痛点)

**Constraints**: 纯本地无网络依赖, 中文 UI, 单用户无鉴权隔离, 标签名 `#` 开头 + `/` 层级分隔

**Scale/Scope**: ≤200 标签, ≤10,000 痛点, 单用户

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | 原则 | 状态 | 说明 |
|---|------|:--:|------|
| I | 本地优先、隐私零泄露 | ✅ | 标签数据纯本地 SQLite 存储，无任何外部网络调用 |
| II | 中文优先 | ✅ | 全部 UI 文案中文（标签名支持中文）；API 路径使用英文 |
| III | 无协作/云端/社交 | ✅ | 纯本地单用户，无分享/协作/同步能力 |
| IV | 视觉规范真理来源 | ✅ | 标签抽屉复用 DESIGN.md token + shadcn/ui 组件；无内联 hex |
| V | 视觉参考样本引用 | ✅ | 无专属参考页面；复用卡片详情面板 F5 的抽屉模式 |
| VI | 目标用户视觉约束 | ✅ | 标签树信息密度适中，无动画过场，仅微交互 |
| VII | 组件库基底与样式策略 | ✅ | Tailwind + DESIGN.md token + shadcn/ui 抽屉组件 |
| VIII | 设计哲学 | ✅ | 暖色基底、克制阴影、圆角语言统一 |
| IX | 暗色/亮色双模式 | ✅ | 继承全局暗色模式切换，token 自动适配 |
| X | 密码安全底线 | ✅ | 标签管理受密码页保护，非解锁态不可见 |

**Gate Result**: ALL PASS — 无违反项，可进入 Phase 0。

## Project Structure

### Documentation (this feature)

```text
specs/008-tag-management/
├── plan.md              # This file
├── prd.md               # PRD (prd-writer 产出)
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API contracts)
│   └── tag-api.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── internal/
│   ├── tag/                    # NEW: 标签管理包
│   │   ├── model.go            # Tag domain model + request/response types
│   │   ├── store.go            # SQLite CRUD + count + rename/merge/delete
│   │   ├── service.go          # Business logic (validation, cascade updates)
│   │   ├── handler.go          # Echo HTTP handlers (6 endpoints)
│   │   └── service_test.go     # Unit tests
│   ├── pain/                   # EXISTING: 扩展
│   │   ├── store.go            # Add: ListByTags(tags []string) for multi-tag AND filter
│   │   └── handler.go          # Add: ?tags= query param support
│   └── db/
│       └── sqlite.go           # Add: tags table migration
└── tests/
    └── integration_008_tags.sh # Integration tests

frontend/
├── components/
│   └── tag-management/         # NEW: 标签管理组件
│       ├── tag-management-drawer.tsx     # 抽屉容器
│       ├── tag-tree.tsx                  # 层级标签树
│       ├── tag-create-dialog.tsx         # 新建标签输入框
│       ├── tag-rename-inline.tsx         # 内联重命名编辑
│       ├── tag-merge-confirm-dialog.tsx  # 合并确认对话框
│       ├── tag-delete-confirm-dialog.tsx # 删除确认对话框
│       ├── tag-filtered-pain-list.tsx    # 筛选结果列表
│       └── tag-operations-menu.tsx       # ⋯ 下拉菜单
├── components/sidebar/
│   └── sidebar.tsx             # MODIFY: 激活标签管理入口（移除 disabled）
├── app/
│   └── page.tsx                # MODIFY: 集成 TagManagementDrawer
├── lib/
│   └── tag/                    # NEW: 标签 API 客户端
│       ├── types.ts            # Tag 类型定义
│       └── api.ts              # fetchTags, createTag, renameTag, mergeTag, deleteTag
└── tests/
    └── 008-tag-management.test.tsx  # 组件测试
```

**Structure Decision**: 采用 Web application 双端结构。后端新增独立 `tag` 包（清晰的职责边界——
标签命名空间管理与痛点 CRUD 是不同的领域）。前端新增 `tag-management/` 组件目录，
lib 层新增 `lib/tag/` API 客户端。侧边栏和主页面各一处修改。

## Frontend Design Alignment

> 每个 [FE] task 必须引用 DESIGN.md token 和参考页面。禁止内联 hex/字号/间距（Constitution §IV）。

### 设计参考页面

| Feature 界面 | 最佳匹配参考 | 复用模式 |
|-------------|------------|---------|
| 标签管理抽屉 | `card_details_painmanager/code.html` | Sheet 侧边滑出、header 布局、关闭交互（× / Esc / 外侧点击） |
| 标签树列表 | `search_results_painmanager/code.html` | 列表项展示、搜索结果卡片、空状态 |
| 筛选结果视图 | `search_results_painmanager/code.html` | 痛点卡片列表、高亮/选中态 |
| 新建/确认对话框 | shadcn/ui Dialog 默认样式 | 居中弹出、标题+内容+确认/取消双按钮 |
| 侧边栏导航 | `kanban_board_painmanager/code.html` | 导航项激活态、图标+文字布局 |
| 中文 UI 补充 | `painmanager_cn_5/code.html` `painmanager_cn_6/code.html` | 中文文案密度、表单布局 |

### 组件 → DESIGN.md 映射

| 前端组件 | 使用的 shadcn/ui | DESIGN.md § 引用 | 关键 Token |
|---------|-----------------|-----------------|-----------|
| `tag-management-drawer.tsx` | `Sheet`, `SheetContent`, `SheetHeader` | §Components: Cards (16-24px radius), §Elevation: Hairline Borders | `--color-surface-container-low` (背景), `--color-outline-variant` (左边框) |
| `tag-tree.tsx` | 纯 div 递归渲染 | §Colors: Saturated Palette, §Typography: Body & UI Logic (600 weight for labels) | `--color-brand-teal` (计数), `--color-ink` (标签名), `--color-brand-ochre` (选中边框) |
| `tag-create-dialog.tsx` | `Dialog`, `Input` | §Components: Input Fields (canvas bg, hairline border), §Shapes: 12px radius buttons | `--color-surface-container-low` (input bg), `--color-primary` (focus ring) |
| `tag-rename-inline.tsx` | `Input` (内联样式) | §Components: Input Fields | `--color-outline-variant` (border), `--color-primary` (focus) |
| `tag-merge-confirm-dialog.tsx` | `Dialog`, `Button` | §Components: Buttons (Primary: dark bg + white text), §Shapes | `--color-primary` (确认按钮), `--color-error` (警告图标) |
| `tag-delete-confirm-dialog.tsx` | `Dialog`, `Button` | §Components: Buttons, §Colors: error | `--color-error` (警告图标+删除按钮) |
| `tag-filtered-pain-list.tsx` | 复用 `KanbanCard` | §Components: Cards (full-bleed saturated bg), §Typography: Body & UI | 继承 KanbanCard 现有 token |
| `tag-operations-menu.tsx` | `DropdownMenu` | §Colors: surface-container-high (hover), §Typography: Body | `--color-on-surface-variant` (文字) |

### 标签色块（PainTagInput 已有，无需修改）

已实现：5 色循环 (`brand-lavender`, `brand-mint`, `brand-peach`, `brand-ochre`, `brand-pink`)，
20% 透明度背景 + 1px 同色半透明边框。遵循 DESIGN.md §Colors: Saturated Palette——
"Used exclusively for feature cards, illustrations, and status indicators."

### 间距与圆角（全局遵循 DESIGN.md）

- **抽屉宽度**: 320px（与 F5 一致）
- **标签树缩进**: 每级 16px（4× 基础单位）
- **标签行 padding**: 8px 12px（2× / 3× 基础单位）
- **计数徽章**: `rounded-full`（9999px） — §Shapes: Badges & Pills
- **对话框**: `rounded-xl`（24px） — §Shapes: Cards
- **按钮**: `rounded-xl`（12px） — §Shapes: Standard Buttons

## Complexity Tracking

> 无 Constitution 违反项，无需填写。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |
