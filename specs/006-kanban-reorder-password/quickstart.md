# Quickstart: 看板列内拖拽排序 + 修改密码

**Feature**: 006-kanban-reorder-password
**Date**: 2026-06-20

## Prerequisites

- 后端: `cd backend && go run ./cmd/server/` (port :57080)
- 前端: `cd frontend && npm run dev` (port :3000)
- 已设置密码并解锁

## Validation Scenarios

### VS-1: 列内拖拽排序

**Steps**:
1. 确保"已记录"列有 ≥3 张卡片
2. 拖拽第 3 张卡片到第 1 和第 2 张之间
3. 观察插入指示线在目标位置显示

**Expected**:
- 卡片停留在新位置
- 列头出现手动模式标记（GripVertical 图标或文本标记）
- 刷新页面后排序保持

**Verify**: `localStorage.getItem("kanban_manual_sort")` 包含该列的排序数组

### VS-2: 跨列拖拽到指定位置

**Steps**:
1. 将"分析中"列的某张卡片拖入"已记录"列
2. 放置在"已记录"列第 2 和第 3 张卡片之间

**Expected**:
- 卡片插入到指定位置
- 源列移除该卡片，保持手动模式（如果源列是手动模式）
- 目标列保持/进入手动模式

### VS-3: 恢复自动排序

**Steps**:
1. 点击处于手动模式列头的"恢复自动排序"按钮

**Expected**:
- 卡片按 ICE 降序重新排列
- 手动模式标记消失
- 刷新后仍为自动排序

### VS-4: 拖拽到列外回弹

**Steps**:
1. 拖拽一张卡片到看板外侧空白区域松开

**Expected**:
- 卡片回弹到原位
- 排序不变

### VS-5: 修改密码成功

**Steps**:
1. 点击侧边栏底部"🔒 修改密码"
2. 输入当前密码
3. 输入新密码（≥4 位）+ 确认新密码
4. 点击"保存"

**Expected**:
- 提示"密码已更新"
- 对话框关闭
- 退出登录后使用旧密码无法解锁
- 使用新密码可以解锁

### VS-6: 修改密码失败场景

**Steps**:
1. 输入错误当前密码 → **Expected**: "当前密码错误"
2. 新密码 <4 位 → **Expected**: "密码至少 4 位"
3. 新密码与确认不一致 → **Expected**: "两次输入的密码不一致"
4. 连续 5 次错误当前密码 → **Expected**: 锁定 1 分钟

### VS-7: 修改密码后会话保持

**Steps**:
1. 修改密码成功后，直接操作看板（拖拽/搜索）

**Expected**:
- 所有操作正常，不需要重新登录

## API Check

```bash
# 修改密码 (需要先解锁)
curl -X POST http://127.0.0.1:57080/api/auth/change-password \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"old","newPassword":"newpwd"}'
```
