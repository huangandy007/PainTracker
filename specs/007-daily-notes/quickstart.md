# Quickstart: 每日记录 (007-daily-notes)

> 手动验证场景——运行前确认前后端均已启动（`backend:57080` + `frontend:3000`）

## Prerequisites

- 后端已启动 (port 57080)
- 前端已启动 (port 3000)
- 已完成登录（密码已设置）
- 数据库中至少有 3 条不同日期的痛点（可通过快速捕获或 curl 创建）

## Scenario 1: 月度热力图正确渲染

```
Given:  3 条痛点分别创建于 6/19, 6/20, 6/21（今天）
When:   打开 http://localhost:3000/daily-notes
Then:
  1. 月历中 6/19, 6/20, 6/21 日期显示 teal 色块
  2. 6/21 (今天) 有特殊边框标识
  3. 无痛点的日期无任何色块
  4. "今天"分组默认展开
  5. "昨天"分组默认展开
  6. "上周"分组默认折叠
```

## Scenario 2: 日期分组展开/折叠

```
Given:  Scenario 1 的前提
When:   点击"上周"分组头部
Then:   分组展开，显示上周（6/14-6/19）的所有痛点卡片
When:   再次点击"上周"分组头部
Then:   分组折叠
```

## Scenario 3: 待回顾卡片高亮

```
Given:  数据库中某条痛点的 next_review_date 被手动设为今天
       （SQL: UPDATE pain_points SET next_review_date = date('now') WHERE id = '...'）
When:   打开 http://localhost:3000/daily-notes
Then:
  1. 该卡片在日期分组内以橙色左边框高亮（var(--color-brand-ochre)）
  2. 右上角显示橙色"回顾"角标
  3. 所在日期分组头部显示"待回顾 N"计数
```

## Scenario 4: 回顾打分流程

```
Given:  Scenario 3 中有待回顾卡片
When:   点击该橙色卡片
Then:
  1. 弹出回顾打分对话框（三个选项：完全记得 / 有些模糊 / 完全忘了）
  2. 选择"完全记得" → 点击确认
  3. 对话框关闭
  4. 卡片详情面板自动打开
  5. 该卡片的橙色高亮消失
```

## Scenario 5: SM-2 间隔计算正确性

```
Given:  某痛点 reviewInterval=1, nextReviewDate=今天
When:   打分 0 (完全记得) → 确认
Then:   reviewInterval 变为 3, nextReviewDate = 今天 + 3 天
When:   手动将 nextReviewDate 改回今天，打分 1 (有些模糊) → 确认
Then:   reviewInterval 回退为 1, nextReviewDate = 今天 + 1 天
When:   再次打分 2 (完全忘了) → 确认
Then:   reviewInterval 重置为 1, reviewCount 重置为 0
```

## Scenario 6: 状态切换

```
Given:  每日记录中某卡片，当前状态为"已记录"
When:   点击卡片上的状态下拉 → 选择"分析中"
Then:  卡片状态即时更新
When:   切回看板 http://localhost:3000/
Then:  该卡片已出现在"分析中"列
```

## Scenario 7: SM-2 重置（已解决 → 其他）

```
Given:  一条"已内化"的痛点（reviewCount=5），当前在看板"已解决"列
When:   在看板中将其拖到"分析中"列
Then:   SM-2 状态自动重置：reviewInterval=1, reviewCount=0, nextReviewDate=今天+1天
```

## Scenario 8: 空白月历引导

```
Given:  新安装的数据库（无任何痛点）
When:   打开 http://localhost:3000/daily-notes
Then:
  1. 月历全部空白
  2. 显示引导文案"还没有记录的痛点，去快速捕获一条吧"
  3. 点击引导文案 → 触发快速捕获编辑器
```
