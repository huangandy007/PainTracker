# Research: 每日记录 (007-daily-notes)

> **Phase**: 0 · Outline & Research | **Date**: 2026-06-21

## R1: SM-2 间隔回顾算法

**Decision**: 使用标准 SM-2 算法变体，间隔序列 1→3→7→14→30→已内化，评分 0/1/2。

**Rationale**:
- SM-2 是 SuperMemo 系列中最简单、最广泛实现的间隔重复算法
- 标准 SM-2 用 EF (Ease Factor) 动态调整间隔，但本项目简化为固定间隔序列——因为痛点回顾不是"记忆卡片"，评分的主观性更强，动态 EF 可能过度拟合
- 评分 0/1/2 三档（而非 0-5 六档）降低用户决策疲劳

**Alternatives considered**:
- 标准 SM-2 with EF → 拒绝了：EF 迭代对"知识记忆"有意义，对"痛点进展回顾"过度设计
- Leitner 盒子系统 → 拒绝了：需要 5 个物理/逻辑盒子，增加复杂度，SM-2 的日期驱动更直观
- 简单 N 天提醒 → 拒绝了：无间隔递增，用户体验等同于"设置闹钟"

**Implementation notes**:
- 评分 0 (完全记得) → 推进到下一档间隔
- 评分 1 (有些模糊) → 回退一档（min = 1 天）
- 评分 2 (完全忘了) → 重置为 1 天
- 5 次成功回顾（走完 1→3→7→14→30）→ 标记"已内化"
- SM-2 逻辑在后端 service 层实现，前端只传评分

## R2: 月度热力图渲染方案

**Decision**: 自定义 React 月历组件 + CSS Grid 网格，使用 `var(--color-brand-teal)` 色阶渐变。

**Rationale**:
- 不引入第三方日历库（如 react-calendar）——热力图只需"月网格 + 色块"，不需要日期选择、范围选择等重型功能
- CSS Grid 7列（周一~周日）天然适配月历布局
- 色块动态 `opacity` 或 `background-color` 基于当天痛点数量（1条 = 浅, 3+条 = 深）

**Alternatives considered**:
- react-calendar / react-day-picker → 拒绝了：引入 50+KB 依赖只为一个"不可点击日期选择"的静态网格
- 纯 table 布局 → 拒绝了：CSS Grid 语义更清晰、响应式更好
- 用 `@nivo/calendar` 热力图库 → 拒绝了：为本项目引入 D3 依赖过重；Nivo 的日历图是年视图，不是月视图

**Implementation notes**:
- 色阶：0 条 → 透明背景 / 1 条 → `color-mix(in srgb, var(--color-brand-teal) 30%, transparent)` / 2 条 → 60% / 3+ 条 → 100%
- 今天：加粗边框（`var(--color-primary)` 2px solid ring），不依赖色块
- 无痛点的未来日期 → 禁用样式（灰色文字）
