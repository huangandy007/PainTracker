# 实施进度 · F1 密码登录 + 自动锁定

## 当前任务
全部 15 个 task 代码已完成，待 Go 环境就绪后跑后端测试。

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

## 待验证
- [ ] T07 · 后端自测 + 联调准备（需要 Go 安装）
- [ ] `go build ./...` 编译验证
- [ ] `go test ./...` 单元测试验证
- [ ] 前后端联调（`curl` + 浏览器手动测试）

## 阻塞项
- Go 未安装在当前环境（需要 Go ≥ 1.22）

## 已知偏离
- Next.js 版本：安装了 16.2.9（plan 中指定 ^15.0），向前兼容
- Tailwind CSS v4（plan 中指定 ^4.0），使用 @theme inline 配置策略

## 最后更新
2026-06-19 — 代码实现完成，前端 build 通过，后端待 Go 环境验证
