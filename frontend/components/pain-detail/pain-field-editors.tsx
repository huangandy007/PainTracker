"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PainTagInput } from "./pain-tag-input";

interface PainFieldEditorsProps {
  title: string;
  description: string;
  department: string;
  severity: string;
  urgency: string;
  impactScope: number;
  tags: string[];
  onFieldChange: (field: string, value: unknown) => void;
}

const DEPARTMENTS = [
  "政工室",
  "警务保障科",
  "情报指挥中心",
  "督察审计大队",
  "政治安全保卫大队",
  "经济犯罪侦查大队",
  "治安管理大队",
  "刑事侦查大队",
  "反恐怖大队",
  "网络安全保卫大队",
  "交通管理大队",
  "巡特警大队",
  "法制大队",
  "出入境管理大队",
  "禁毒大队",
  "危险爆炸物品管理大队",
  "警卫保卫大队",
  "科技信息化大队",
  "机关党委",
  "森林公安中心派出所",
  "看守所",
  "拘留所",
  "公安强制隔离戒毒所",
  "派出所",
  "内设机构",
  "直属机构",
  "派出机构",
];
const SEVERITY_OPTIONS = [
  { value: "critical", label: "🔴 严重", color: "var(--color-error)" },
  { value: "high", label: "🟠 高", color: "var(--color-brand-ochre)" },
  { value: "medium", label: "🟡 中", color: "var(--color-brand-peach)" },
  { value: "low", label: "⚪ 低", color: "var(--color-outline-variant)" },
];
const URGENCY_OPTIONS = [
  { value: "this_week", label: "本周" },
  { value: "this_month", label: "本月" },
  { value: "this_quarter", label: "本季度" },
  { value: "next_year", label: "明年" },
];

const labelStyle = { color: "var(--color-on-surface-variant)" } as const;
const inputBg = { backgroundColor: "var(--color-surface-container-low)", borderColor: "var(--color-outline-variant)" } as const;

export function PainFieldEditors(props: PainFieldEditorsProps) {
  const { onFieldChange } = props;

  return (
    <div className="flex flex-col gap-5">
      {/* Title */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>标题</label>
        <Input
          value={props.title}
          onChange={(e) => onFieldChange("title", e.target.value)}
          maxLength={200}
          className="h-11 rounded-xl text-base font-semibold"
          style={inputBg}
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>描述</label>
        <textarea
          value={props.description}
          onChange={(e) => onFieldChange("description", e.target.value)}
          maxLength={10000}
          rows={12}
          className="w-full rounded-xl p-3 resize-none text-base leading-relaxed focus:outline-none focus:ring-2"
          style={{ ...inputBg, fontSize: "var(--design-font-body-md, 1rem)" }}
        />
      </div>

      {/* Tags — placed above Department for visibility */}
      <PainTagInput tags={props.tags} onChange={(tags) => onFieldChange("tags", tags)} />

      {/* Department + Severity */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>部门</label>
          <Select value={props.department} onValueChange={(v) => onFieldChange("department", v)}>
            <SelectTrigger className="h-11 rounded-xl" style={inputBg}><SelectValue /></SelectTrigger>
            <SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>严重度</label>
          <Select value={props.severity} onValueChange={(v) => onFieldChange("severity", v)}>
            <SelectTrigger className="h-11 rounded-xl" style={inputBg}><SelectValue /></SelectTrigger>
            <SelectContent>{SEVERITY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {/* Urgency + Impact Scope */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>紧迫度</label>
          <Select value={props.urgency} onValueChange={(v) => onFieldChange("urgency", v)}>
            <SelectTrigger className="h-11 rounded-xl" style={inputBg}><SelectValue /></SelectTrigger>
            <SelectContent>{URGENCY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2" style={labelStyle}>影响范围 (1-10)</label>
          <Input
            type="number" min={1} max={10}
            value={props.impactScope}
            onChange={(e) => onFieldChange("impact_scope", parseInt(e.target.value, 10) || 1)}
            className="h-11 rounded-xl"
            style={inputBg}
          />
        </div>
      </div>
    </div>
  );
}
