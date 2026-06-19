"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PainTagInput } from "./pain-tag-input";
import { PainIceFactors } from "./pain-ice-factors";

interface PainFieldEditorsProps {
  title: string;
  description: string;
  department: string;
  severity: string;
  urgency: string;
  impactScope: number;
  tags: string[];
  impact: number;
  confidence: number;
  ease: number;
  onFieldChange: (field: string, value: unknown) => void;
}

const DEPARTMENTS = ["跨部门", "技术部", "运营部", "财务部", "产品部", "其他"];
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
          rows={4}
          className="w-full rounded-xl p-3 resize-none text-base leading-relaxed focus:outline-none focus:ring-2"
          style={{ ...inputBg, fontSize: "var(--design-font-body-md, 1rem)" }}
        />
      </div>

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

      {/* Tags */}
      <PainTagInput tags={props.tags} onChange={(tags) => onFieldChange("tags", tags)} />

      {/* ICE Factors */}
      <PainIceFactors
        impact={props.impact}
        confidence={props.confidence}
        ease={props.ease}
        onChange={(field, value) => onFieldChange(field, value)}
      />
    </div>
  );
}
