# F1 密码登录 + 自动锁定 · 实现计划

> **基于**：specs/001-password-auth/spec.md v1.1-clarified
> **架构基线**：全自建 + Memos API 参考（Go 后端 + Next.js 15 + React 19 + shadcn/ui + SQLite）
> **版本**：v1.1-design-injected
> **状态**：待 tasks（已注入 DESIGN.md 前端章节）
> **作者**：huangandy
> **创建日期**：2026-06-16

---

## 1. 项目文件结构

```
project-root/
├── backend/                          # Go 后端（F1 创建骨架，后续 feature 扩展）
│   ├── cmd/
│   │   └── server/
│   │       └── main.go               # 入口：启动 Echo 服务，注册路由，初始化 SQLite
│   ├── internal/
│   │   ├── auth/                     # ★ F1 专属：认证模块
│   │   │   ├── handler.go            #   HTTP handler：POST /api/auth/setup, POST /api/auth/unlock,
│   │   │   │                        #                GET /api/auth/status, POST /api/auth/lock
│   │   │   ├── service.go           #   业务逻辑：bcrypt 哈希/比对，锁定状态机，错误计数
│   │   │   ├── store.go             #   持久化：密码哈希读写，锁定时间戳读写（SQLite）
│   │   │   └── model.go             #   数据类型：PasswordHash, LockState, SetupRequest, UnlockResponse
│   │   ├── middleware/
│   │   │   └── auth.go              #   ★ F1 产出：认证中间件（后续 F2-F5 路由复用）
│   │   └── db/
│   │       └── sqlite.go            #   SQLite 连接初始化（非加密，加密 Phase 1 末尾加）
│   └── go.mod                        # Go 模块定义
│
├── frontend/                         # Next.js 15 前端（F1 创建骨架）
│   ├── app/
│   │   ├── layout.tsx               #   根布局：加载 AuthProvider，检测锁定状态
│   │   ├── page.tsx                  #   入口页：未解锁 → LockScreen；已解锁 → 主界面
│   │   └── globals.css              #   Tailwind CSS v4 全局样式
│   ├── components/
│   │   └── auth/                     # ★ F1 专属：认证 UI 组件
│   │       ├── auth-provider.tsx     #   Context Provider：管理 unlock/lock 状态，
│   │       │                        #   自动锁定计时器，通知各模块保存草稿
│   │       ├── lock-screen.tsx      #   锁定覆盖层：密码输入 / 首次设置 / 暴力锁定倒计时
│   │       ├── password-setup.tsx   #   首次密码设置表单（密码 + 确认 + 锁定时间选择）
│   │       ├── password-unlock.tsx  #   密码输入表单（掩码 + 显示切换 + 错误提示）
│   │       └── brute-force-timer.tsx#   暴力锁定倒计时组件（MM:SS 显示）
│   ├── lib/
│   │   └── auth/
│   │       ├── api.ts               #   API 客户端：setupPassword(), unlock(), getStatus(), lock()
│   │       ├── types.ts             #   前端类型定义（与后端 model.go 对应）
│   │       └── draft-store.ts       #   ★ 供 F2/F5 复用：草稿存储接口
│   │                               #     saveDraft(moduleKey, data) / loadDraft(moduleKey)
│   └── package.json                 # Node 依赖
│
└── data/                             # 运行态数据目录（gitignore）
    ├── paintracker.db               # SQLite 数据库（auth 表 + 后续 pain_points 等）
    └── drafts/                       # 草稿文件目录（JSON，各模块独立文件）
```

### 文件职责明细

| 文件 | 单一职责 | F1 新建 / 后续复用 |
|------|---------|:--:|
| `backend/cmd/server/main.go` | 进程入口，路由注册，启动 HTTP 监听 | 新建，后续追加路由 |
| `backend/internal/auth/handler.go` | 4 个 Auth API 端点的请求解析和响应 | 新建 |
| `backend/internal/auth/service.go` | 密码哈希、锁定状态机、错误计数逻辑 | 新建 |
| `backend/internal/auth/store.go` | 密码哈希和锁定时间戳的 SQLite CRUD | 新建 |
| `backend/internal/auth/model.go` | Auth 相关的请求/响应结构体 | 新建 |
| `backend/internal/middleware/auth.go` | 验证解锁态的 HTTP 中间件 | 新建，F2-F5 全部路由复用 |
| `backend/internal/db/sqlite.go` | SQLite 连接 + 建表迁移 | 新建，后续追加表 |
| `frontend/components/auth/auth-provider.tsx` | 认证状态 + 自动锁定计时器 + 草稿信号 | 新建，F2-F5 全部复用 |
| `frontend/components/auth/lock-screen.tsx` | 锁定页状态机（设置/解锁/倒计时三态切换） | 新建 |
| `frontend/components/auth/password-setup.tsx` | 首次设置密码 UI | 新建 |
| `frontend/components/auth/password-unlock.tsx` | 密码输入 + 错误提示 UI | 新建 |
| `frontend/components/auth/brute-force-timer.tsx` | 暴力锁定倒计时显示 | 新建 |
| `frontend/lib/auth/api.ts` | 4 个 API 调用的 fetch 封装 | 新建 |
| `frontend/lib/auth/types.ts` | 前端类型定义 | 新建 |
| `frontend/lib/auth/draft-store.ts` | 通用草稿读写（localStorage key-value） | 新建，F2/F5 复用 |

---

## 2. 数据流向

### 2.1 首次设置密码

```mermaid
sequenceDiagram
    participant U as 用户
    participant LS as LockScreen
    participant PSU as PasswordSetup
    participant API as auth/api.ts
    participant BE as Go /api/auth/setup
    participant SVC as auth/service.go
    participant DB as SQLite

    U->>LS: 打开 localhost
    LS->>BE: GET /api/auth/status
    BE->>DB: SELECT password_hash
    DB-->>BE: NULL (无密码)
    BE-->>LS: { hasPassword: false }
    LS->>PSU: 渲染密码设置界面
    U->>PSU: 输入密码 ×2 + 选择锁定时间
    PSU->>PSU: 校验：≥4位，两次一致
    PSU->>API: POST /api/auth/setup { password, lockTimeout }
    API->>BE: HTTP POST
    BE->>SVC: Setup(password, lockTimeout)
    SVC->>SVC: bcrypt.GenerateFromPassword(password, cost=10)
    SVC->>DB: INSERT password_hash, lock_timeout
    SVC-->>BE: ok
    BE-->>API: 200 { success: true }
    API->>LS: 切换为已解锁态
    LS->>U: 显示主界面（看板 + 侧边栏）
```

### 2.2 正常解锁

```mermaid
sequenceDiagram
    participant U as 用户
    participant LS as LockScreen
    participant PUL as PasswordUnlock
    participant API as auth/api.ts
    participant BE as Go /api/auth/unlock
    participant SVC as auth/service.go
    participant DB as SQLite

    U->>LS: 打开 localhost
    LS->>BE: GET /api/auth/status
    BE->>DB: SELECT password_hash, lock_state
    DB-->>BE: { hasPassword: true, lockedUntil: null }
    BE-->>LS: { hasPassword: true, isLocked: false }
    LS->>PUL: 渲染密码输入界面
    U->>PUL: 输入密码 + 回车
    PUL->>API: POST /api/auth/unlock { password }
    API->>BE: HTTP POST
    BE->>SVC: Unlock(password)
    SVC->>DB: SELECT password_hash, lock_state
    DB-->>SVC: hash, attempts, lockedUntil
    alt 暴力锁定中
        SVC-->>BE: { error: "locked", remaining: 42 }
        BE-->>API: 423 { remaining: 42 }
        PUL->>U: 显示倒计时
    else 密码错误
        SVC->>SVC: attempts++; if >=5 → 写入 lockedUntil
        SVC->>DB: UPDATE lock_state
        SVC-->>BE: { error: "wrong_password", attemptsLeft: 3 }
        BE-->>API: 401 { attemptsLeft: 3 }
        PUL->>U: "密码错误，剩余 3 次"
    else 密码正确
        SVC->>DB: UPDATE lock_state SET attempts=0
        SVC-->>BE: { success: true }
        BE-->>API: 200 { success: true }
        PUL->>LS: 切换为已解锁态
        LS->>U: 显示主界面
    end
```

### 2.3 自动锁定流程

```mermaid
sequenceDiagram
    participant U as 用户
    participant AP as AuthProvider
    participant F2 as F2 快速捕获
    participant DS as draft-store.ts
    participant LS as LockScreen

    Note over AP: 计时器运行中，等待无操作事件

    U->>AP: 5分钟无 click/keydown/touchstart
    AP->>AP: 检测到超时
    AP->>F2: 广播 "lock-imminent" 事件
    AP->>AP: 等待 500ms
    F2->>DS: saveDraft("quick-capture", editorContent)
    DS->>DS: localStorage.setItem("draft:quick-capture", JSON)
    AP->>LS: 显示锁定覆盖层
    LS->>U: 密码输入页（主界面被覆盖）

    Note over U,LS: --- 用户回来解锁后 ---

    U->>LS: 输入正确密码
    LS->>AP: setUnlocked(true)
    AP->>F2: 广播 "unlocked" 事件
    F2->>DS: loadDraft("quick-capture")
    DS-->>F2: "跨部门数据问题"
    F2->>U: 编辑器恢复内容
```

---

## 3. 依赖清单

### 3.1 运行时环境

| 依赖 | 版本 | 用途 |
|------|------|------|
| Go | ≥ 1.22 | 后端运行时 |
| Node.js | ≥ 20 LTS | 前端运行时（Next.js 15 要求） |
| npm / pnpm | 最新稳定版 | 前端包管理 |

### 3.2 后端 Go 依赖

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| `github.com/labstack/echo/v4` | v4.12+ | HTTP 框架（路由、中间件） | MIT |
| `golang.org/x/crypto` | 最新稳定 | bcrypt 密码哈希 | BSD-3 |
| `modernc.org/sqlite` | v1.30+ | 纯 Go SQLite 驱动（无 CGO，跨平台编译） | BSD-3 |
| `github.com/mattn/go-sqlite3` | — | 备选：CGO SQLite（若 pure-Go 性能不够） | MIT |

### 3.3 前端依赖

| 包 | 版本 | 用途 | 许可证 |
|---|------|------|:--:|
| next | ^15.0 | React 框架 | MIT |
| react | ^19.0 | UI 库 | MIT |
| react-dom | ^19.0 | DOM 渲染 | MIT |
| tailwindcss | ^4.0 | 原子化 CSS | MIT |
| shadcn/ui | 最新 | UI 组件（Button, Input, Card） | MIT |
| lucide-react | 最新 | 图标（Lock, Eye, EyeOff, AlertTriangle） | ISC |
| sonner | ^2.0 | Toast 通知（"密码错误"提示） | MIT |

### 3.4 开发依赖

| 包 | 用途 |
|---|------|
| typescript | 前端类型检查 |
| eslint + prettier | 代码规范 |
| go test | 后端单元测试 |
| testing-library/react | 前端组件测试 |

---

## 4. 与现有系统的集成点

### 4.1 F1 提供给后续 Feature 的接口契约

```typescript
// ── AuthProvider Context（F2-F5 通过 useAuth() 消费）──

interface AuthContextValue {
  isUnlocked: boolean;            // F3 看板用：决定是否渲染数据
  lockTimeout: number;            // 当前配置的锁定分钟数
  onLockImminent: (callback: () => void) => void;  // F2/F5 注册草稿保存回调
  onUnlocked: (callback: () => void) => void;      // F2/F5 注册草稿恢复回调
}
```

```go
// ── Auth 中间件（F2-F5 后端路由复用）──

// 用法：e.POST("/api/pains", createPain, auth.RequireUnlock)
// 若未解锁 → 返回 401
func RequireUnlock(next echo.HandlerFunc) echo.HandlerFunc
```

### 4.2 F1 依赖的基础设施（全部新建，无现有系统可复用）

| 基础设施 | 说明 | F1 角色 |
|---------|------|--------|
| SQLite 数据库文件 | `data/paintracker.db` | F1 创建，后续 feature 追加表 |
| Go HTTP 服务 | `localhost:57080` | F1 创建 + 启动 |
| Next.js 前端 | `localhost:3000` 或反向代理 | F1 创建 |
| 草稿存储抽象 | `draft-store.ts` | F1 创建接口，F2/F5 调用 |

### 4.3 架构基线确认

| 基线决策 | F1 遵循 |
|---------|:------:|
| Go + Echo 后端（参考 Memos API 设计） | ✅ handler.go 风格参考 Memos |
| Next.js 15 + React 19 + shadcn/ui | ✅ 全部使用 |
| SQLite 存储（非加密 MVP，加密 Phase 1 末尾） | ✅ 先用明文 SQLite |
| Markdown + YAML 混合存储 | ⬜ F1 不涉及（密码是结构化数据，纯 SQLite） |
| bcrypt 认证 | ✅ cost ≥ 10 |
| 纯本地，无网络依赖 | ✅ 所有 API 走 localhost |
| dnd-kit / Tiptap | ⬜ F1 不涉及 |

---

## 5. 风险点清单

| # | 风险 | 严重度 | 缓解方案 |
|---|------|:--:|------|
| R1 | **自动锁定计时器不可靠**：浏览器 Tab 后台运行时 `setTimeout` 被节流（≥1 分钟），计时器可能不触发 | 🟡 | 结合 `Page Visibility API` + 时间戳差值检测；恢复可见时若 `now - lastActivity > lockTimeout` 则立即锁定。不依赖单一定时器 |
| R2 | **bcrypt cost=10 验证延迟过高**：100ms+ 的哈希比对在 UI 上感知为"卡顿" | 🟢 | bcrypt cost=10 在 2026 年硬件上约 50-80ms，可接受。若实际 > 200ms → 降为 cost=8（个人本地工具，安全要求低于生产服务） |
| R3 | **SQLite 写入锁冲突**：F1 更新 lock_state 时若其他请求正写 pain_points，SQLite 串行写会阻塞 | 🟢 | Auth 表读写为低频操作（分钟级），与其他表冲突概率极低。若实际遇到 → WAL 模式解决 |
| R4 | **localStorage 草稿被浏览器清理**：用户清理浏览数据时草稿丢失 | 🟢 | 草稿是"便利功能"而非数据保障。正文数据在 SQLite + Markdown 文件中，草稿仅保存最近一次未提交编辑 |
| R5 | **纯 Go SQLite 驱动性能**：`modernc.org/sqlite` 比 CGO 慢 2-3×，但 auth 表操作极轻量，无影响 | 🟢 | 仅 auth 场景无风险。若后续 F4 FTS5 搜索遇到性能问题 → 切换 CGO driver |
| R6 | **密码哈希存储在同一 SQLite 中**：攻击者拿到 `paintracker.db` → 可离线暴力破解 bcrypt 哈希 | 🟡 | bcrypt cost=10 + 5 次锁定机制已大幅增加破解成本。接受此残余风险（个人本地工具，攻击面 = 物理接触设备） |

---

## 6. 前端设计实现（DESIGN.md 注入）

> **视觉真理来源**：`DESIGN.md`（项目根目录）
> **视觉参考样本**：`design-reference/stitch-export/stitch_colorful_design_system_web_gui/login_painmanager/code.html`

### 6.1 组件-设计系统映射

| # | 前端组件 | DESIGN.md 章节 | 使用的 token | shadcn/ui 基底 | 参考样本位置 |
|---|---------|---------------|-------------|---------------|------------|
| 1 | LockScreen（锁定覆盖层） | §Hero Band（布局）、§Spacing（section 间距） | `spacing.section`, `colors.canvas`, `colors.primary` | —（布局容器） | `code.html` 第 136-138 行：主画布容器 |
| 2 | PasswordSetup（首次设置密码） | §Buttons → `button-primary`、§Inputs → `text-input`、§Colors → Semantic（error） | `typography.title-lg`, `typography.body-md`, `typography.caption-caps`, `rounded.xl`, `spacing.lg` | `Input`, `Button`, `Select` | `code.html` 第 158-226 行：登录表单卡片 |
| 3 | PasswordUnlock（密码解锁） | §Inputs → `text-input`（含 focused 态）、§Buttons → `button-primary` | `typography.button`, `rounded.md`, `spacing.md`, `colors.on-primary` | `Input`, `Button` | `code.html` 第 169-197 行：密码输入 + 可见性切换 + 提交按钮 |
| 4 | BruteForceTimer（暴力锁定倒计时） | §Tabs/Badges → `badge-pill`、§Colors → Semantic（`error`） | `typography.caption`, `colors.error`, `rounded.pill` | `Badge` | `code.html` 第 188-191 行：安全提示 badge |
| 5 | 品牌/安全提示区 | §Cards → `surface-card` 系列、§Typography → `display-sm` | `colors.surface-container-low`, `typography.display-sm`, `rounded.xl` | `Card` | `code.html` 第 140-155 行：品牌插图 + 标题 + 描述 |
| 6 | 暗色/亮色切换按钮 | §Colors（dark surface tokens）、§Buttons → text-link 变体 | `colors.dark-surface`, `colors.brand-peach` | `Button`（ghost 变体） | `code.html` 第 129-134 行：`#theme-toggle` |

### 6.2 设计系统覆盖详情

**颜色（DESIGN.md §Colors）**：

| 设计 token | 本 feature 用途 | 对应参考样本 |
|-----------|----------------|------------|
| `colors.canvas`（暖调底色） | 锁定页整体背景 | `code.html` `<body class="bg-background">` |
| `colors.primary`（近黑色） | 主按钮（Sign In）、标题文字 | `code.html` 第 194 行：`bg-primary` |
| `colors.on-primary`（白色） | 主按钮文字 | `code.html` 第 194 行：`text-on-primary` |
| `colors.brand-peach`（暖桃色） | 暗色模式下的强调色、安全提示边框 | `code.html` 第 214 行：`border-brand-peach/20` |
| `colors.error`（红色） | 密码错误提示、暴力锁定警示 | — |
| `colors.surface-container-low`（浅暖色卡片底） | 登录卡片背景 | `code.html` 第 115-117 行：`.clay-card` |
| `colors.dark-surface` / `colors.dark-navy` | 暗色模式下的卡片和背景 | `code.html` 第 158 行：`dark:bg-dark-surface` |

**字体（DESIGN.md §Typography）**：

| 设计 token | 本 feature 用途 | 对应参考样本 |
|-----------|----------------|------------|
| `typography.display-sm`（32px/500） | 应用标题 "PainManager" | `code.html` 第 150 行：`font-display-sm` |
| `typography.title-lg`（24px/600） | "Welcome back" 标题 | `code.html` 第 165 行：`text-title-lg` |
| `typography.body-md`（16px/400） | 描述文字、输入框文字 | `code.html` 第 151 行：`text-body-md` |
| `typography.caption-caps`（12px/600） | 输入框标签 "EMAIL ADDRESS" / "PASSWORD" | `code.html` 第 171 行：`font-caption-caps` |
| `typography.button`（14px/600） | 按钮文字 "Sign In" | `code.html` 第 194 行 |

**间距与圆角（DESIGN.md §Spacing, §Shapes）**：

| 设计 token | 本 feature 用途 |
|-----------|----------------|
| `spacing.xl`（32px） | 登录卡片内边距 |
| `spacing.lg`（24px） | 表单字段间距 |
| `spacing.md`（16px） | 按钮内部 padding (12px×20px → 约 md) |
| `rounded.xl`（24px） | 登录卡片圆角 |
| `rounded.md`（12px） | 输入框 + 按钮圆角 |

**组件（DESIGN.md §Components）**：

| 设计组件 | 本 feature 对应 |
|---------|---------------|
| `text-input`（44px 高，canvas 底，hairline 边框，rounded.md） | 密码输入框 |
| `text-input-focused`（边框加深） | 输入框聚焦态 |
| `button-primary`（primary 底，on-primary 字，44px 高，rounded.md） | "Sign In" 主按钮 |
| `button-secondary`（canvas 底，hairline 边框） | 暗色/亮色切换按钮、"Google" 等辅助按钮 |
| `badge-pill`（surface-card 底，caption 字，rounded.pill） | bcrypt 安全提示 badge |
| 登录卡片（自定义 clay-card） | 基于 DESIGN.md card 系统：surface-container-low 底 + hairline 边框 + rounded.xl |

### 6.3 暗色模式（DESIGN.md §Colors dark tokens）

参考样本 `login_painmanager/code.html` 完整实现了暗色模式切换：
- 策略：`class` 模式，`<html class="dark">` 切换
- 持久化：`localStorage.getItem/setItem('theme')`
- 本 feature 的 AuthProvider 初始化时读取 `localStorage.theme` 并设置 `<html>` class

### 6.4 未改动内容

本 plan 的以下章节完全保留，未做任何修改：
- §1 项目文件结构（前端文件路径不变）
- §2 数据流向（mermaid 序列图不变）
- §3 依赖清单（npm 包不变，shadcn/ui 已在其中）
- §4 与现有系统的集成点（接口契约不变）
- §5 风险点清单（6 条风险不变）

---

## 7. 未决事项

| # | 事项 | 解决阶段 |
|---|------|:--:|
| OQ-F1-P1 | 锁定事件广播用自定义 Event 还是 Context callback？ | tasks 阶段选型 |
| OQ-F1-P2 | 前端 API base URL 配置方式（硬编码 `localhost:57080` vs 环境变量） | tasks 阶段定 |
| OQ-F1-P3 | SQLite 表结构：auth 单行表 vs key-value 表？ | tasks 阶段定 |
| OQ-F1-P4 | 前端如何检测后端未启动（`GET /api/auth/status` 超时 = 后端未运行） | 已在 spec 决策 |
