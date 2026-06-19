# F1 密码登录 + 自动锁定 · 任务拆分

> **基于**：specs/001-password-auth/spec.md v1.1 + plan.md v1.0
> **版本**：v1.1-design-injected
> **状态**：待实现（DESIGN.md 已注入）
> **总任务数**：15
> **标签**：[FE]=7, [BE]=7, [INT]=1
> **并行组**：A（后端 [BE] 7 条）∥ B（前端 [FE] 7 条）+ [INT] 1 条

---

## 任务总览

```
A组（后端 Go）               B组（前端 Next.js）
─────────────────            ─────────────────────
T01 项目初始化               T08 项目初始化
  ├─ T02 模型+Store           ├─ T09 API客户端+类型
  ├─ T03 Service              ├─ T10 草稿存储
  └─ T04 Handler              ├─ T11 AuthProvider
       ├─ T05 中间件           │    ├─ T12 PasswordSetup
       └─ T06 main.go         │    ├─ T13 Unlock+Timer
            └─ T07 验证        │    └─ T14 LockScreen
                               └─ T15 根布局+入口
                                     └─ T07 联调
```

---

## A组：后端（Go）

### [BE] T01 · Go 项目初始化 + SQLite 建表

| 项 | 内容 |
|---|------|
| **输入** | 无（从零开始） |
| **职责** | 创建 Go module，初始化 SQLite 连接，创建 auth 表 |
| **产出** | `backend/go.mod`, `backend/cmd/server/main.go`(骨架), `backend/internal/db/sqlite.go` |
| **验证** | `go build ./...` 编译通过；SQLite 文件 `data/paintracker.db` 自动创建；auth 表存在 |
| **来源** | [FR-F1 §2.1 子功能 1.1/1.2] |
| **依赖** | 无 |
| **并行** | 可与 [FE] T08 同时执行 |

**具体步骤**：
1. `mkdir -p backend/cmd/server backend/internal/{auth,middleware,db}`
2. `cd backend && go mod init paintracker`
3. 安装依赖：`go get github.com/labstack/echo/v4 modernc.org/sqlite golang.org/x/crypto`
4. 编写 `db/sqlite.go`：Open() 连接 + 自动执行 `CREATE TABLE IF NOT EXISTS auth (key TEXT PRIMARY KEY, value TEXT)`
5. 编写 `cmd/server/main.go` 骨架：创建 Echo 实例，调用 db.Open()，启动 `:57080`

---

### [BE] T02 · Auth 数据模型 + Store 层

| 项 | 内容 |
|---|------|
| **输入** | T01 的 db 连接 + auth 表结构 |
| **职责** | 定义数据类型，提供密码哈希和锁定状态的 CRUD |
| **产出** | `backend/internal/auth/model.go`, `backend/internal/auth/store.go` |
| **验证** | `go test ./internal/auth/` — 测试 Store 读写密码哈希、更新 locked_until 时间戳 |
| **来源** | [FR-F1 §5.1 密码设置, §5.3 暴力防护] |
| **依赖** | T01 |
| **并行** | — |

**具体步骤**：
1. `model.go` 定义：
   - `SetupRequest { Password string; LockTimeout int }`
   - `UnlockRequest { Password string }`
   - `UnlockResponse { Success bool; Error string; AttemptsLeft int; LockedRemaining int }`
   - `StatusResponse { HasPassword bool; IsLocked bool; LockedRemaining int }`
2. `store.go` 定义接口 + 实现：
   - `GetPasswordHash() (string, error)`
   - `SetPasswordHash(hash string, lockTimeout int) error`
   - `GetLockState() (attempts int, lockedUntil time.Time, err error)`
   - `UpdateLockState(attempts int, lockedUntil time.Time) error`
3. SQL 用 key-value 表：`password_hash`, `lock_timeout`, `lock_attempts`, `locked_until`

---

### [BE] T03 · Auth Service 层

| 项 | 内容 |
|---|------|
| **输入** | T02 的 Store 接口 |
| **职责** | bcrypt 哈希/比对，锁定状态机（失败计数、锁定/解锁判定） |
| **产出** | `backend/internal/auth/service.go` |
| **验证** | `go test` — 测试 Setup 创建哈希、Unlock 正确密码返回成功、5 次错误返回锁定、锁定期间拒绝正确密码 |
| **来源** | [FR-F1 §5.2 密码解锁, §5.3 暴力防护, §7 边界条件] |
| **依赖** | T02 |
| **并行** | — |

**具体步骤**：
1. `Setup(password, lockTimeout)` → bcrypt cost=10 哈希 → Store.SetPasswordHash
2. `Unlock(password)` → 检查锁定状态 → bcrypt 比对 → 成功重置 attempts / 失败 attempts+1 → 5 次后写入 lockedUntil = now+60s
3. `GetStatus()` → 返回 HasPassword / IsLocked / LockedRemaining
4. `Lock()` → 直接写入 lockedUntil = now（手动锁定入口，供后续使用）

---

### [BE] T04 · Auth Handler 层

| 项 | 内容 |
|---|------|
| **输入** | T03 的 Service |
| **职责** | 4 个 HTTP 端点：请求解析、调用 Service、返回 JSON |
| **产出** | `backend/internal/auth/handler.go` |
| **验证** | `curl -X POST localhost:57080/api/auth/setup -d '{"password":"test1234","lockTimeout":5}'` → 200；再次 setup → 400 |
| **来源** | [FR-F1 §5.1-5.4, §8 AC-F1-01~06] |
| **依赖** | T03 |
| **并行** | — |

**端点清单**：
| 方法 | 路径 | 请求体 | 响应 | 对应 AC |
|------|------|--------|------|:--:|
| GET | `/api/auth/status` | — | `{ hasPassword, isLocked, lockedRemaining }` | — |
| POST | `/api/auth/setup` | `{ password, lockTimeout }` | `{ success }` 或 `{ error }` | AC-F1-01,02 |
| POST | `/api/auth/unlock` | `{ password }` | `{ success }` 或 `{ error, attemptsLeft, lockedRemaining }` | AC-F1-03,04,05 |
| POST | `/api/auth/lock` | — | `{ success }` | AC-F1-07 |

---

### [BE] T05 · Auth 中间件

| 项 | 内容 |
|---|------|
| **输入** | T03 的 Service |
| **职责** | HTTP 中间件：检查解锁状态，未解锁返回 401 |
| **产出** | `backend/internal/middleware/auth.go` |
| **验证** | 未解锁时调用受保护端点 → 401 `{ error: "locked" }`；已解锁 → 正常通过 |
| **来源** | [FR-F1 §3 集成契约] |
| **依赖** | T03 |
| **并行** | 可与 T04 同时执行 |

---

### [BE] T06 · main.go 路由注册 + 服务启动

| 项 | 内容 |
|---|------|
| **输入** | T01 骨架 + T04 Handler + T05 中间件 |
| **职责** | 注册路由，配置 CORS（localhost 前端调用），启动 HTTP 服务 |
| **产出** | 更新 `backend/cmd/server/main.go` |
| **验证** | `go run ./cmd/server/` → `curl localhost:57080/api/auth/status` 返回 JSON |
| **来源** | [FR-F1 §3 运行环境] |
| **依赖** | T01, T04, T05 |
| **并行** | — |

---

### [INT] T07 · 后端自测 + 联调准备

| 项 | 内容 |
|---|------|
| **输入** | T06 运行中的服务 |
| **职责** | 用 curl 覆盖全部 4 个端点 + 异常场景；确认 API 响应与前端 `auth/api.ts` 类型对齐 |
| **产出** | 测试通过清单（文字记录） |
| **验证** | 全部 8 条 AC 的后端部分可手动跑通 |
| **来源** | [FR-F1 §8 全部 AC] |
| **依赖** | [BE] T06（后端部分可与 [FE] T08-T14 并行，最终联调在 [FE] T15 之后） |
| **并行** | 与 B 组并行 |

---

## B组：前端（Next.js 15）

### [FE] T08 · Next.js 项目初始化 + Tailwind 主题配置

| 项 | 内容 |
|---|------|
| **输入** | 无（从零开始） |
| **职责** | 创建 Next.js 15 项目，安装 shadcn/ui + Tailwind + lucide-react + sonner；在 `tailwind.config.ts` 中注入 DESIGN.md 的颜色/spacing/字体/圆角 token |
| **产出** | `frontend/package.json`, `frontend/app/`, `frontend/components/`, Tailwind 配置（含 DESIGN.md token 扩展） |
| **验证** | `npm run dev` → `localhost:3000` 显示默认页；Tailwind 配置中可引用 DESIGN.md token class（如 `bg-canvas`、`text-primary`、`rounded-md`） |
| **DESIGN.md** | §Colors（30 个 token）、§Typography（12 级字体）、§Spacing（8 级间距）、§Shapes（6 级圆角） |
| **参考 HTML** | `login_painmanager/code.html` 第 11-108 行：完整 Tailwind 配置（所有 token 的 JS 定义） |
| **shadcn/ui** | 初始化 + `button`, `input`, `card`, `select`, `badge` |
| **来源** | [FR-F1 §3 运行环境] |
| **依赖** | 无 |
| **并行** | 可与 [BE] T01 同时执行 |

**具体步骤**：
1. `npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir=false`
2. `npx shadcn@latest init` (默认配置)
3. `npx shadcn@latest add button input card`
4. `npm install lucide-react sonner`
5. 创建目录 `components/auth/`, `lib/auth/`

---

### [FE] T09 · Auth API 客户端 + 类型定义

| 项 | 内容 |
|---|------|
| **输入** | [FE] T08 项目骨架 |
| **职责** | 封装 4 个 API 调用（setupPassword / unlock / getStatus / lock），定义前端类型（与后端 model.go 对齐） |
| **产出** | `frontend/lib/auth/api.ts`, `frontend/lib/auth/types.ts` |
| **验证** | 导入类型无 TS 报错；api 函数签名与后端 handler 对齐 |
| **DESIGN.md** | —（纯逻辑层，不涉及视觉 token） |
| **来源** | [FR-F1 §5.1-5.4] |
| **依赖** | [FE] T08 |
| **并行** | 可与 [FE] T10 同时执行 |

---

### [FE] T10 · 草稿存储模块

| 项 | 内容 |
|---|------|
| **输入** | [FE] T08 项目骨架 |
| **职责** | 提供通用 localStorage 草稿读写接口，供 F1 锁定事件和 F2/F5 编辑器使用 |
| **产出** | `frontend/lib/auth/draft-store.ts` |
| **验证** | 手动测试：`saveDraft("test", {a:1})` → 刷新页面 → `loadDraft("test")` 返回 `{a:1}` |
| **DESIGN.md** | —（纯逻辑层，不涉及视觉 token） |
| **来源** | [FR-F1 §5.4 自动锁定草稿保护] |
| **依赖** | [FE] T08 |
| **并行** | 可与 [FE] T09 同时执行 |

**接口定义**：
```typescript
saveDraft(moduleKey: string, data: unknown): void
loadDraft<T>(moduleKey: string): T | null
clearDraft(moduleKey: string): void
```

---

### [FE] T11 · AuthProvider Context

| 项 | 内容 |
|---|------|
| **输入** | [FE] T09 API 客户端 + [FE] T10 草稿存储 |
| **职责** | 全局认证状态管理：isUnlocked, lockTimeout, 自动锁定计时器, lock-imminent 广播, 页面可见性监听；初始化时读取 `localStorage.theme` 并设置 `<html>` class（亮色/暗色） |
| **产出** | `frontend/components/auth/auth-provider.tsx` |
| **验证** | 1) Provider 包裹的子组件能通过 useAuth() 获取 isUnlocked 2) 5 分钟无操作 → isUnlocked 变 false 3) 切到其他 Tab → 计时器暂停 4) 暗色模式持久化：刷新页面后 `<html>` class 恢复 |
| **DESIGN.md** | §Colors（`background` token 作为页面底色）、§Responsive Behavior（`class` 暗色模式策略）、`login_painmanager/code.html` 第 236-255 行（`#theme-toggle` localStorage 脚本） |
| **参考 HTML** | `login_painmanager/code.html` 第 128 行：`<body class="bg-background">`、第 236-255 行：暗色模式切换 JS |
| **shadcn/ui** | —（纯逻辑 Context，无 UI 组件） |
| **来源** | [FR-F1 §4.2-4.3, §5.4, §7 页面隐藏行为] |
| **依赖** | [FE] T09, [FE] T10 |
| **并行** | — |

**核心逻辑**：
- `useEffect` 中注册 `click/keydown/touchstart` 事件 → 重置计时器
- `document.addEventListener("visibilitychange", ...)` → 隐藏时记录时间戳，恢复时比对
- 超时触发 → 调用 `onLockImminent` 回调列表 → `setTimeout(500)` → `setIsUnlocked(false)`
- 提供 `useAuth()` hook 导出

---

### [FE] T12 · PasswordSetup 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T09 API 客户端 + shadcn/ui (Input, Button, Select, Card) |
| **职责** | 首次设置密码表单：密码输入 + 确认 + 锁定时间下拉 + 校验 + 提交。视觉参考登录表单卡片布局 |
| **产出** | `frontend/components/auth/password-setup.tsx` |
| **验证** | 1) 密码 < 4 位 → 按钮置灰 2) 两次不一致 → 红色提示（`colors.error`） 3) 提交成功 → 调用 api.setupPassword → 触发 onSetupComplete |
| **DESIGN.md** | §Components → `text-input`（密码输入框：44px 高、canvas 底、rounded.md、hairline 边框）、§Components → `text-input-focused`（聚焦态）、§Components → `button-primary`（提交按钮：primary 底、on-primary 字、44px 高、rounded.md）、§Typography → `caption-caps`（标签）、§Typography → `title-lg`（标题）、§Spacing（`lg` 字段间距、`xl` 卡片内边距）、§Shapes → `rounded.xl`（卡片圆角） |
| **参考 HTML** | `login_painmanager/code.html` 第 158-226 行：登录表单卡片（`clay-card` 样式、`rounded-[24px]`、表单字段间距、按钮布局） |
| **shadcn/ui** | `Input`（映射 DESIGN.md `text-input`）、`Button`（映射 `button-primary`）、`Select`（锁定时间下拉）、`Card`（映射 clay-card） |
| **来源** | [FR-F1 §5.1, AC-F1-01,02] |
| **依赖** | [FE] T09 |
| **并行** | 可与 [FE] T13 同时执行 |

**Props**：`{ onSetupComplete: () => void }`

---

### [FE] T13 · PasswordUnlock + BruteForceTimer 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T09 API 客户端 + shadcn/ui (Input, Button, Badge) + lucide-react (Eye, EyeOff) |
| **职责** | 密码输入表单（掩码 + Eye 显示切换）+ 暴力锁定倒计时显示（Badge 样式 + `colors.error` 红色） |
| **产出** | `frontend/components/auth/password-unlock.tsx`, `frontend/components/auth/brute-force-timer.tsx` |
| **验证** | 1) 输入密码 → 正确 → 触发 onUnlock 2) 错误 → 显示 attemptsLeft（`colors.error` 红色提示） 3) 5 次错误 → 渲染 BruteForceTimer，输入框禁用 4) 锁定期间刷新页面 → 倒计时继续（读 API） |
| **DESIGN.md** | §Components → `text-input`（密码框：含 Eye 图标切换）、§Components → `text-input-focused`、§Components → `button-primary`（提交按钮）、§Components → `badge-pill`（倒计时 Badge）、§Colors → Semantic（`error` 红色用于错误提示）、§Typography → `caption-caps`（"PASSWORD" 标签）、§Typography → `button`（按钮文字） |
| **参考 HTML** | `login_painmanager/code.html` 第 175-186 行：密码输入 + Eye 可见性切换按钮；第 188-191 行：bcrypt 安全信息 Badge（样式参考暴力锁定 Badge） |
| **shadcn/ui** | `Input`（映射 DESIGN.md `text-input`）、`Button`（映射 `button-primary`）、`Badge`（映射 `badge-pill`） |
| **来源** | [FR-F1 §5.2-5.3, AC-F1-03,04,05,06] |
| **依赖** | [FE] T09 |
| **并行** | 可与 [FE] T12 同时执行 |

---

### [FE] T14 · LockScreen 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T11 AuthProvider + [FE] T12 PasswordSetup + [FE] T13 Unlock/Timer |
| **职责** | 锁定覆盖层：根据后端 status 切换三态（无密码→Setup / 有密码→Unlock / 锁定中→Timer）。整体布局参考 login 页面的居中卡片 + 品牌区结构 |
| **产出** | `frontend/components/auth/lock-screen.tsx` |
| **验证** | 1) 无密码 → 显示 PasswordSetup 2) 有密码 → 显示 PasswordUnlock 3) 暴力锁定 → 显示 BruteForceTimer 4) 解锁后 LockScreen 消失，主界面可见 |
| **DESIGN.md** | §Layout（1280px 居中容器）、§Spacing → `section`（96px 垂直间距）、§Colors → `canvas`（页面底色）、§Typography → `display-sm`（应用标题） |
| **参考 HTML** | `login_painmanager/code.html` 第 136-232 行：整体页面布局（`min-h-screen flex items-center justify-center` + 居中 grid 2 列） |
| **shadcn/ui** | —（布局容器，组合 T12+T13 子组件） |
| **来源** | [FR-F1 §4.1-4.3 全部流程, AC-F1-01~08] |
| **依赖** | [FE] T11, [FE] T12, [FE] T13 |
| **并行** | — |

---

### [FE] T15 · 根布局 + 入口页

| 项 | 内容 |
|---|------|
| **输入** | [FE] T14 LockScreen + [FE] T11 AuthProvider |
| **职责** | `layout.tsx` 包裹 AuthProvider + Toaster + 全局暗色模式 class；`page.tsx` 根据 isUnlocked 渲染 LockScreen 或主界面占位。页面底色使用 DESIGN.md `colors.canvas` |
| **产出** | `frontend/app/layout.tsx`, `frontend/app/page.tsx`, `frontend/app/globals.css`（含 Tailwind @apply 指令引用 DESIGN.md token） |
| **验证** | 1) 未解锁 → 显示 LockScreen 2) 解锁 → 显示主界面占位 3) Toast 通知可显示 4) 暗色模式：`<html class="dark">` 时所有颜色切换到 dark token |
| **DESIGN.md** | §Colors → `canvas`（全局背景）、§Typography（全局字体 Inter）、§Shapes（全局圆角默认值）、§Responsive Behavior（`class` 暗色模式策略） |
| **参考 HTML** | `login_painmanager/code.html` 第 1-10 行（`<html class="light">` + Google Fonts Inter 加载 + Tailwind CDN 配置）；第 128 行（`<body class="bg-background">`） |
| **shadcn/ui** | `Toaster`（sonner Toast 通知容器） |
| **来源** | [FR-F1 §3 运行环境, §4 业务流程] |
| **依赖** | [FE] T11, [FE] T14 |
| **并行** | — |

---

## 并行执行计划

```
第一波（[BE] ∥ [FE] 并行）
  [BE] T01 ∥ [FE] T08           ← 项目初始化（后端 Go ∥ 前端 Next.js + DESIGN.md token 注入）

第二波（[BE] 串行，[FE] 分支并行）
  [BE] T02 → T03 → T04          ← 后端核心链路
     └── [BE] T05               ← 中间件（与 T04 并行）
  [FE] T09 ∥ [FE] T10          ← 前端基础设施（API 客户端 ∥ 草稿存储）

第三波（[BE] 收尾，[FE] 组件链）
  [BE] T06                      ← 后端路由注册
  [FE] T11 → {[FE] T12 ∥ [FE] T13} → [FE] T14  ← 前端组件链

第四波（集成）
  [FE] T15 → [INT] T07          ← 前端入口 + 联调验证
```

---

## 任务-验收矩阵

| 任务 | 标签 | 覆盖的 AC |
|------|:--:|----------|
| T01+T02 | [BE] | 数据库就绪（前置） |
| T03+T04 | [BE] | AC-F1-01,02,03,04,05,06 |
| T05 | [BE] | AC-F1-03,04（未解锁拒绝） |
| T06 | [BE] | 服务可启动 |
| T07 | [INT] | 全部 8 条 AC 端到端 |
| T08 | [FE] | 项目骨架就绪 + DESIGN.md token 注入 Tailwind 配置 |
| T09+T10 | [FE] | 前后端通信基础设施 |
| T11 | [FE] | AC-F1-07,08（自动锁定 + 草稿信号 + 暗色模式持久化） |
| T12 | [FE] | AC-F1-01,02（设置密码 UI，DESIGN.md §text-input + §button-primary） |
| T13 | [FE] | AC-F1-03,04,05,06（解锁 UI + 暴力防护，DESIGN.md §text-input + §badge-pill） |
| T14 | [FE] | 全部 8 条 AC（三态切换 UI，DESIGN.md §Layout + §Spacing） |
| T15 | [FE] | AC-F1-07（主界面/锁定页切换 + 全局 DESIGN.md canvas 底色 + 暗色模式） |
