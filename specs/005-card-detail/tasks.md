# F5 卡片详情面板 · 任务拆分

> **基于**：specs/005-card-detail/spec.md v1.1 + plan.md v1.0
> **版本**：v1.1-design-injected
> **状态**：待实现（DESIGN.md 已注入）
> **总任务数**：17
> **标签**：[FE]=12, [BE]=4, [INT]=1

---

## 任务总览

```
A组（后端 Go）                        B组（前端 Next.js）
─────────────────                     ─────────────────────
T01 PATCH 模型 + status=deleted 过滤   T06 pain API+types 扩展
  └─ T02 Store 扩展                    T07 PainSaveIndicator
       └─ T03 Service 扩展                  ├─ T08 PainTagInput
            └─ T04 Handler 扩展              ├─ T09 PainIceFactors
                 └─ T05 后端自测              ├─ T10 PainFieldEditors
                                              ├─ T11 PainDeleteDialog
                                              └─ T12 PainDetailProvider
                                                   ├─ T13 PainDetailPanel
                                                   ├─ T14 page.tsx 集成
                                                   ├─ T15 F1 锁定集成
                                                   └─ T16 F3+F4 导航集成
                                                        └─ T17 端到端验证
```

---

## A组：后端（Go）

### [BE] T01 · PATCH 模型定义 + status=deleted 过滤

| 项 | 内容 |
|---|------|
| **输入** | F2 `pain/model.go`, F3 `pain/store.go` |
| **职责** | 定义 PatchPainRequest（所有字段 `*T` 指针可选）；在 ListAll/Search 查询加 `WHERE status != 'deleted'` |
| **产出** | 更新 `backend/internal/pain/model.go`, `backend/internal/pain/store.go` |
| **验证** | ListAll 不返回 status=deleted 的行；Search 不返回；PatchPainRequest JSON 反序列化仅含传入字段 |
| **来源** | [FR-F5 §5.4 删除, plan §4.2-4.3] |
| **依赖** | F3 T01（Store 已有 ListAll/Search） |
| **并行** | 可与 T06 同时执行 |

---

### [BE] T02 · pain Store 扩展

| 项 | 内容 |
|---|------|
| **输入** | T01 PatchPainRequest 类型 |
| **职责** | 新增 `UpdatePain(id, patch)` — 动态拼接 UPDATE SET 子句（只更新 patch 中非 nil 字段）；自动计算 ice_score（若 I/C/E 任一有值） |
| **产出** | 更新 `backend/internal/pain/store.go` |
| **验证** | patch 只含 title → 只 UPDATE title；patch 含 I/C/E → 自动计算 ice_score；patch 含 status="deleted" → 更新 status |
| **来源** | [FR-F5 §5.2 自动保存, §5.4 删除, plan §4.2] |
| **依赖** | T01 |
| **并行** | — |

**ICE 计算逻辑**：`if patch.Impact != nil || patch.Confidence != nil || patch.Ease != nil { ice_score = (I*C*E)/10 }`（取数据库中已有值补全未传的因子）

---

### [BE] T03 · pain Service 扩展

| 项 | 内容 |
|---|------|
| **输入** | T02 Store |
| **职责** | 校验 patch 字段：title 非空/≤200、desc ≤10000、severity/urgency/department 属于有效枚举值、I/C/E ∈ [0,10] |
| **产出** | 更新 `backend/internal/pain/service.go` |
| **验证** | title="" → error；severity="invalid" → error；正常 patch → 调用 Store |
| **来源** | [FR-F5 §5.1 字段校验, §7] |
| **依赖** | T02 |
| **并行** | — |

---

### [BE] T04 · pain Handler 扩展

| 项 | 内容 |
|---|------|
| **输入** | T03 Service |
| **职责** | 扩展 `PATCH /api/pains/:id` handler 支持全字段（F3 仅用 status，F5 用全部字段） |
| **产出** | 更新 `backend/internal/pain/handler.go` |
| **验证** | curl PATCH `{"title":"新标题"}` → 200；curl PATCH `{"impact":9,"confidence":6,"ease":5}` → 200 + ice_score 自动计算 |
| **来源** | [FR-F5 §5.1-5.4, AC-F5-01~06] |
| **依赖** | T03 |
| **并行** | — |

---

### [BE] T05 · 后端自测

| 项 | 内容 |
|---|------|
| **输入** | T04 Handler |
| **职责** | curl 覆盖：单字段更新/多字段更新/ICE 计算/非法字段/status=deleted/删除后 ListAll 过滤 |
| **产出** | 测试清单 |
| **验证** | 全部 6 个场景通过 |
| **来源** | [FR-F5 AC-F5-01~06] |
| **依赖** | T04 |
| **并行** | 可与 B 组全部任务并行 |

---

## B组：前端（Next.js 15）

### [FE] T06 · pain API + types 扩展

| 项 | 内容 |
|---|------|
| **输入** | F2 `lib/pain/api.ts`, `lib/pain/types.ts` |
| **职责** | 新增 `getPain(id)` / `patchPain(id, fields)` 函数 + `PatchPainRequest` 类型 |
| **产出** | 更新 `frontend/lib/pain/api.ts`, `frontend/lib/pain/types.ts` |
| **验证** | TypeScript 编译通过；PatchPainRequest 所有字段 optional |
| **来源** | [FR-F5 §3, §5.2] |
| **依赖** | F2 T07 |
| **并行** | 可与 T01 同时执行 |

---

### [FE] T07 · PainSaveIndicator 组件

| 项 | 内容 |
|---|------|
| **输入** | lucide-react (Check, Loader2, AlertTriangle) |
| **职责** | 三态保存指示器：✅ 已保存（`colors.success` 绿）/ 💾 保存中...（旋转 Loader2）/ ❌ 保存失败 + 重试按钮（`colors.error` 红） |
| **产出** | `frontend/components/pain-detail/pain-save-indicator.tsx` |
| **验证** | 传入 saveState='saved' → 绿色 Check；'saving' → 旋转 Loader2；'error' → 红色 AlertTriangle + 重试按钮 |
| **DESIGN.md** | §Colors → Semantic（`success` 绿 #22c55e、`error` 红 #ef4444）、§Typography → `caption`（12px/500 状态文字） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 269 行：`All changes saved` 指示器 + 绿色圆点 `animate-pulse` |
| **shadcn/ui** | —（纯图标 + 文字组件） |
| **来源** | [FR-F5 §5.2, AC-F5-02,04] |
| **依赖** | 无（纯展示组件） |
| **并行** | 可与 [FE] T08,T09,T10 同时执行 |

---

### [FE] T08 · PainTagInput 组件

| 项 | 内容 |
|---|------|
| **输入** | shadcn/ui (Badge, Input) + lucide-react (X) |
| **职责** | Tag chip：Badge 列表（× 删除，使用 brand-lavender/brand-mint 等色编码）+ 底部 Input（Enter 添加新标签，Backspace 删最后一个）+ "+ Add tag" 虚线按钮 |
| **产出** | `frontend/components/pain-detail/pain-tag-input.tsx` |
| **验证** | 输入"流程" + Enter → Badge "流程"出现（`colors.brand-lavender/20` 底色）；点击 Badge × → 移除；输入框空 + Backspace → 删除最后一个 Badge |
| **DESIGN.md** | §Components → `badge-pill`（Badge：`surface-card` 底、`caption` 字 12px/500、`rounded.pill`）；§Colors → `brand-lavender`（淡紫 Badge）、`brand-mint`（薄荷 Badge）、`brand-teal`（标签管理链接色）；§Typography → `caption`（Badge 文字）、`caption-caps`（"HIERARCHY TAGS" 标签） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 317-336 行：Hierarchy Tags 区——`bg-brand-lavender/20 text-brand-lavender border-brand-lavender/30` Badge ×2 + `border-dashed` "+ Add tag" 按钮 |
| **shadcn/ui** | `Badge`（映射 `badge-pill`）、`Input`（标签输入框） |
| **来源** | [FR-F5 §5.1 字段#9] |
| **依赖** | F1 [FE] T08（项目骨架） |
| **并行** | 可与 [FE] T07,T09,T10 同时执行 |

---

### [FE] T09 · PainIceFactors 组件

| 项 | 内容 |
|---|------|
| **输入** | shadcn/ui (Input type="range") + lucide-react (Bolt, Verified, Speed) |
| **职责** | ICE 三因子滑块（I=Impact/Bolt icon brand-pink、C=Confidence/Verified icon brand-ochre、E=Ease/Speed icon brand-mint）+ ice_score 实时计算显示（`display-sm` 32px 大号数字 + "TOTAL" `caption-caps` 标签）。整个 ICE 区使用 `surface-container-low` 卡片背景 + `rounded.xl` |
| **产出** | `frontend/components/pain-detail/pain-ice-factors.tsx` |
| **验证** | 滑块 I=8, C=6, E=5 → 显示 ice_score=(8×6×5)/10=24；任一因子改为 0 → ice_score=0；拖动滑块时实时更新总分 |
| **DESIGN.md** | §Colors → `brand-pink`（Impact 图标 + 滑块 accent）、`brand-ochre`（Confidence 图标）、`brand-mint`（Ease 图标）、`surface-container-low`（ICE 卡片背景）；§Typography → `display-sm`（总分 32px/500）、`caption-caps`（"TOTAL"/"IMPACT" 等标签 12px/600）；§Shapes → `rounded.xl`/`rounded-2xl`（ICE 卡片圆角 ~16-20px）；§Spacing → `lg`/`xl`（卡片内边距、因子间距） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 339-394 行：完整 ICE Score Analysis 区——`bg-surface-container-low rounded-2xl p-lg` 卡片 + 3 个 `<input type="range">` slider + 实时 JS 计算 `iceTotal.textContent = total` + `display-sm` 大号总分 + `caption-caps` "TOTAL" 标签 |
| **shadcn/ui** | `Input`（type="range" slider） |
| **来源** | [FR-F5 §5.1 字段#8, AC-F5-03] |
| **依赖** | F1 [FE] T08 |
| **并行** | 可与 [FE] T07,T08,T10 同时执行 |

---

### [FE] T10 · PainFieldEditors 组件

| 项 | 内容 |
|---|------|
| **输入** | shadcn/ui (Input, Textarea, Select) + [FE] T08 TagInput + [FE] T09 IceFactors |
| **职责** | 各字段编辑器集合：标题（Input ≤200，`title-lg` 样式）、描述（Textarea ≤10000，`body-md`）、部门（Select `@radix-ui/react-select`）、严重度（Select + 颜色预览圆点：critical=`error`红、high=橙、medium=黄、low=`muted`灰）、紧迫度（Select）、影响范围（Input type="number" 1-10）。字段标签使用 `caption-caps`（12px/600 uppercase） |
| **产出** | `frontend/components/pain-detail/pain-field-editors.tsx` |
| **验证** | 每个字段可修改 → onChange 触发 → 传入的 onFieldChange 被调用 |
| **DESIGN.md** | §Components → `text-input`（所有输入框：44px 高、surface-container-low 底、rounded.md、hairline 边框）、§Components → `text-input-focused`（聚焦 ring primary）；§Typography → `title-lg`（标题 24px）、`body-md`（描述 16px）、`caption-caps`（字段标签 12px/600）；§Colors → Semantic（`error` 红 = critical、`warning` 橙 = high、`muted` 灰 = low）；§Spacing → `sm`/`md`（字段间距） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 286-313 行：标题 Input（`text-title-lg font-bold`）+ Status/Priority Select（`bg-surface-container-low border-outline-variant/30 rounded-xl`）；第 398-410 行：描述 Textarea（`min-h-[120px]`）+ 数字 Input |
| **shadcn/ui** | `Input`（映射 `text-input`）、`Textarea`（映射 `text-input` 多行变体）、`Select`（@radix-ui） |
| **来源** | [FR-F5 §5.1 全部可编辑字段] |
| **依赖** | [FE] T08, [FE] T09 |
| **并行** | — |

---

### [FE] T11 · PainDeleteDialog 组件

| 项 | 内容 |
|---|------|
| **输入** | shadcn/ui (Dialog, Button) + lucide-react (Warning, Trash2) |
| **职责** | 删除确认模态框：`bg-primary/40 backdrop-blur-sm` 遮罩 + `bg-surface rounded-3xl` Dialog + `error/10` 底色圆形 Warning 图标 + "Delete this record?" 标题 + "This action cannot be undone" 描述 + [Yes, Delete Entry] `bg-error` 按钮 + [Keep Record] `button-secondary` 按钮 |
| **产出** | `frontend/components/pain-detail/pain-delete-dialog.tsx` |
| **验证** | 点"确认删除" → onConfirm()；点"取消" → onCancel()；Dialog 关闭 |
| **DESIGN.md** | §Elevation → Level 2（`bg-primary/40 backdrop-blur-sm` 遮罩）；§Colors → `error`（删除按钮 + Warning 图标底色 `error/10`）、`surface`（Dialog 背景）、`on-primary`（error 按钮白色文字）；§Typography → `title-lg`（Dialog 标题）；§Shapes → `rounded.xl`（Dialog 圆角 ~24px）；§Components → `button-primary`（"Yes, Delete" 用 error 色变体）、`button-secondary`（"Keep Record"） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 431-449 行：完整删除确认模态框——`bg-primary/40 backdrop-blur-sm` 遮罩、`rounded-3xl` Dialog、`bg-error/10` 圆形 Warning 图标、`bg-error text-white` 确认按钮、`text-on-surface-variant` 取消按钮 |
| **shadcn/ui** | `Dialog`, `Button`（映射 `button-primary` error 变体 + `button-secondary`） |
| **来源** | [FR-F5 §5.4, AC-F5-05,06] |
| **依赖** | F1 [FE] T08 |
| **并行** | 可与 [FE] T07-T10 同时执行 |

---

### [FE] T12 · PainDetailProvider

| 项 | 内容 |
|---|------|
| **输入** | T06 API + F3 KanbanProvider (selectedPainId) |
| **职责** | 状态机：监听 selectedPainId → getPain 加载 → 编辑 draft → 1s debounce → patchPain 保存 → 结果 → 通知 F3 乐观更新 |
| **产出** | `frontend/components/pain-detail/pain-detail-provider.tsx` |
| **验证** | 1) selectedPainId 变化 → 加载新卡片 2) updateField → draft 更新 + 重置计时器 3) 1s 无修改 → patchPain 调用 4) 关闭面板 → isDirty 时立即保存 |
| **来源** | [FR-F5 §5.2, §5.3, AC-F5-01,02,04,07,08] |
| **依赖** | T06, F3 T12（KanbanProvider 已就绪） |
| **并行** | — |

---

### [FE] T13 · PainDetailPanel 组件

| 项 | 内容 |
|---|------|
| **输入** | [FE] T12 Provider + [FE] T07 Indicator + [FE] T10 Editors + [FE] T11 Dialog + shadcn/ui Sheet |
| **职责** | 面板 UI 壳：右侧 Sheet 滑入（~448px `max-w-lg`，`shadow-2xl`，`bg-surface`，`border-l border-outline-variant/30`）；顶部 Header（✕ 关闭 + Entry #ID + [FE] T07 保存状态指示器 + share/delete 图标按钮）；可滚动内容区（[FE] T10 字段编辑器）；底部 Footer（"Finalize Entry" `button-primary` + `⋯` more 按钮） |
| **产出** | `frontend/components/pain-detail/pain-detail-panel.tsx` |
| **验证** | 1) selectedPainId 非空 → 面板滑入（`slideIn 0.4s ease-out`）2) ✕ 关闭 → 面板滑出 + setSelectedPainId(null) 3) ID/创建时间/status/linked_pains 只读（`caption` + `muted` 灰色）4) 其他字段可编辑 |
| **DESIGN.md** | §Elevation → Level 2（`shadow-2xl`、`z-40`）；§Colors → `surface`（面板背景）、`outline-variant`（左边框 + 底部分隔线）、`primary`（"Finalize Entry" 按钮）、`error`（删除图标按钮 hover 色）；§Typography → `caption-caps`（"ENTRY #1024" 10px tracking-widest）、`caption`（保存状态 "All changes saved"）；§Layout → `max-w-lg`(~448px)；§Spacing → `lg`（header/footer 内边距）、§Components → `button-primary`（"Finalize Entry"） |
| **参考 HTML** | `card_details_painmanager/code.html` 第 258-429 行：完整侧面板——第 258 行 `fixed right-0 top-0 h-full w-full max-w-lg bg-surface border-l shadow-2xl z-40 side-panel-enter`；第 260-281 行 Header（✕ + Entry #1024 + 保存指示器 + delete/share 按钮）；第 420-429 行 Footer（"Finalize Entry" `bg-primary` + `more_vert` 按钮） |
| **shadcn/ui** | `Sheet`（侧面板容器，默认 slide-in 动画） |
| **来源** | [FR-F5 §5.1, §5.3, AC-F5-01,07,08] |
| **依赖** | [FE] T07, [FE] T10, [FE] T11, [FE] T12 |
| **并行** | — |

---

### [FE] T14 · page.tsx 集成

| 项 | 内容 |
|---|------|
| **输入** | T13 Panel + F3 layout |
| **职责** | 在根布局中包裹 PainDetailProvider + 渲染 PainDetailPanel（与 Sidebar + Board 同级） |
| **产出** | 更新 `frontend/app/layout.tsx` 或 `page.tsx` |
| **验证** | 点击看板卡片 → 面板从右侧滑出；点击面板外 → 面板关闭 |
| **来源** | [FR-F5 §3, §5.3] |
| **依赖** | T13, F3 T13（page.tsx 已有 Board+Sidebar 布局） |
| **并行** | — |

---

### [FE] T15 · F1 锁定集成

| 项 | 内容 |
|---|------|
| **输入** | T12 Provider + F1 `useAuth().onLockImminent` |
| **职责** | lock-imminent → 若有 isDirty → 立即触发保存（≤ 2s 超时）→ 保存完或超时后允许锁定 |
| **产出** | 更新 `pain-detail-provider.tsx` |
| **验证** | 编辑字段 → 等待 5 分钟锁定 → 解锁后打开面板 → 修改已保存 |
| **来源** | [FR-F5 §7, F1 spec §5.4] |
| **依赖** | T12, F1 T11 |
| **并行** | 可与 T16 同时执行 |

---

### [FE] T16 · F3/F4 导航集成

| 项 | 内容 |
|---|------|
| **输入** | T12 Provider + F3 `setSelectedPainId` + F4 `selectResult` |
| **职责** | 1) 打开面板时通知 F3 标记卡片高亮 2) 关闭面板时通知 F3 取消选中 3) 保存后通知 F3 乐观更新卡片 4) 删除后通知 F3 移除卡片 |
| **产出** | 更新 `pain-detail-provider.tsx`（useEffect 监听 + 回调） |
| **验证** | 面板编辑保存 → 看板卡片即时更新；面板删除 → 看板卡片消失；F4 搜索结果点击 → 面板打开 |
| **来源** | [FR-F5 §9, AC-F5-04,05] |
| **依赖** | T12, F3 T12, F4 T11 |
| **并行** | 可与 T15 同时执行 |

---

### [INT] T17 · 端到端验证

| 项 | 内容 |
|---|------|
| **输入** | T16 完整前端 + T05 后端 |
| **职责** | 按 AC 逐条手动测试全部 8 条验收标准 |
| **产出** | 测试通过/失败清单 |
| **验证** | 全部 8 条 AC 通过（AC-F5-01~08） |
| **来源** | [FR-F5 §6 全部 AC] |
| **依赖** | T05, T16 |
| **并行** | — |

---

## 并行执行计划

```
第一波（[BE] ∥ [FE] 并行）
  [BE] T01 ∥ [FE] T06           ← PATCH 模型+过滤 ∥ API+types

第二波（[BE] 串行，[FE] 组件并行）
  [BE] T02 → T03 → T04 → T05    ← 后端 Store→Service→Handler→自测
  [FE] T07 ∥ T08 ∥ T09 ∥ T11  ← Indicator ∥ TagInput ∥ IceFactors ∥ DeleteDialog

第三波（[FE] 串联）
  [FE] T10                      ← FieldEditors（依赖 T08,T09）
  [FE] T12 → T13 → T14          ← Provider → Panel → page 集成

第四波（[FE] 集成收尾）
  [FE] T15 ∥ [FE] T16          ← F1 锁定 ∥ F3/F4 导航

第五波（联调）
  [INT] T17                     ← 端到端验证
```

---

## 任务-验收矩阵

| 任务 | 标签 | 覆盖的 AC |
|------|:--:|----------|
| T01+T02+T03+T04 | [BE] | AC-F5-01,02,03,04,05（PATCH 保存/ICE/删除/校验） |
| T05 | [BE] | AC-F5-01~06（后端独立验证） |
| T06 | [FE] | 基础设施 |
| T07 | [FE] | AC-F5-02,04（保存状态指示器，DESIGN.md §Colors Semantic） |
| T08 | [FE] | AC-F5-01（Tag chip，DESIGN.md §badge-pill + §brand-lavender/mint） |
| T09 | [FE] | AC-F5-03（ICE 滑块，DESIGN.md §brand-pink/ochre/mint + §display-sm） |
| T10 | [FE] | AC-F5-01（全字段编辑，DESIGN.md §text-input + §caption-caps） |
| T11 | [FE] | AC-F5-05,06（删除确认 Dialog，DESIGN.md §Elevation + §error） |
| T12 | [FE] | AC-F5-01,02,04,07,08（状态机 + 1s debounce 自动保存） |
| T13 | [FE] | AC-F5-01,07,08（面板 Sheet slide-in，DESIGN.md §Elevation + §Layout） |
| T14 | [FE] | AC-F5-01（面板集成到页面布局） |
| T15 | [FE] | AC-F5-04,08（锁定前保存） |
| T16 | [FE] | AC-F5-01,04,05（F3/F4 联动） |
| T17 | [INT] | 全部 8 条 AC（端到端） |
