"use client";

import { Bolt, ShieldCheck, Gauge } from "lucide-react";

interface PainIceFactorsProps {
  impact: number;
  confidence: number;
  ease: number;
  onChange: (field: "impact" | "confidence" | "ease", value: number) => void;
}

export function PainIceFactors({ impact, confidence, ease, onChange }: PainIceFactorsProps) {
  const iceScore = (impact * confidence * ease) / 10;

  return (
    <div className="p-5 rounded-2xl" style={{ backgroundColor: "var(--color-surface-container-low)" }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-on-surface-variant)" }}>
          ICE 优先级分析
        </h3>
        <div className="text-right">
          <span className="block text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-on-surface-variant)" }}>
            总分
          </span>
          <span className="text-3xl font-medium tracking-tight" style={{ color: "var(--color-primary)" }}>
            {iceScore}
          </span>
        </div>
      </div>

      {[
        { label: "影响 (I)", field: "impact" as const, value: impact, icon: Bolt, color: "var(--color-brand-pink)" },
        { label: "信心 (C)", field: "confidence" as const, value: confidence, icon: ShieldCheck, color: "var(--color-brand-ochre)" },
        { label: "容易度 (E)", field: "ease" as const, value: ease, icon: Gauge, color: "var(--color-brand-mint)" },
      ].map(({ label, field, value, icon: Icon, color }) => (
        <div key={field} className="flex items-center gap-3 mb-3 last:mb-0">
          <Icon className="h-4 w-4 flex-shrink-0" style={{ color }} />
          <span className="text-xs font-medium w-20 flex-shrink-0" style={{ color: "var(--color-on-surface-variant)" }}>
            {label}
          </span>
          <input
            type="range"
            min={1}
            max={10}
            value={value}
            onChange={(e) => onChange(field, parseInt(e.target.value, 10))}
            className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
            style={{ accentColor: color }}
          />
          <span className="text-sm font-bold w-6 text-right" style={{ color: "var(--color-primary)" }}>
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}
