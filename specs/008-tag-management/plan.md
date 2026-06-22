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

## Complexity Tracking

> 无 Constitution 违反项，无需填写。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |
