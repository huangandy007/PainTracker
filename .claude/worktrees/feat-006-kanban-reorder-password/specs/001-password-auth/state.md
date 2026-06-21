# 实施进度 · F1 密码登录 + 自动锁定

## 当前任务
全部 15 个 task 已完成并验证。

## 已完成
- [x] T01 · Go 项目初始化 + SQLite 建表
- [x] T02 · Auth 数据模型 + Store 层
- [x] T03 · Auth Service 层
- [x] T04 · Auth Handler 层
- [x] T05 · Auth 中间件
- [x] T06 · main.go 路由注册 + 服务启动
- [x] T08 · Next.js 项目初始化 + Tailwind 主题配置
- [x] T09 · Auth API 客户端 + 类型定义
- [x] T10 · 草稿存储模块
- [x] T11 · AuthProvider Context
- [x] T12 · PasswordSetup 组件
- [x] T13 · PasswordUnlock + BruteForceTimer 组件
- [x] T14 · LockScreen 组件
- [x] T15 · 根布局 + 入口页

## 已验证
- [x] T07 · 后端自测
- [x] `go build ./...` ✅ 编译通过
- [x] `go test ./...` ✅ 全部 12 个测试通过
- [x] `npm run build` ✅ 前端构建通过
- [x] `tsc --noEmit` ✅ 零类型错误
- [ ] 前后端联调（`curl` + 浏览器手动 AC 验证）

## 阻塞项
无

## 已知偏离
- Next.js 版本：16.2.9（plan 中指定 ^15.0），向前兼容
- Tailwind CSS v4（plan 中指定 ^4.0），使用 @theme inline 配置策略
- Go 版本：1.24.5（plan 中指定 ≥ 1.22）

## 最后更新
2026-06-19 — 后端 12/12 测试通过，前端 build 通过，待联调
