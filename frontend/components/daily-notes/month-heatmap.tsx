"use client";

import type { DateInfo } from "@/lib/pain/types";

interface MonthHeatmapProps {
  year: number;
  month: number; // 1-12
  dates: DateInfo[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
}

const DAY_NAMES = ["一", "二", "三", "四", "五", "六", "日"];

export function MonthHeatmap({
  year,
  month,
  dates,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}: MonthHeatmapProps) {
  const dateMap = new Map(dates.map((d) => [d.date, d]));
  const today = new Date().toISOString().slice(0, 10);

  // Compute grid cells.
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const daysInMonth = lastDay.getDate();
  // 0=Sun, 1=Mon, ..., 6=Sat → convert to Mon=0
  const startDow = firstDay.getDay();
  const startCol = startDow === 0 ? 6 : startDow - 1;

  const cells: (number | null)[] = [];
  for (let i = 0; i < startCol; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const maxPain = Math.max(1, ...dates.map((d) => d.painCount));

  function painOpacity(count: number): number {
    if (count === 0) return 0;
    return 0.25 + (count / maxPain) * 0.75;
  }

  return (
    <div
      className="p-6"
      style={{
        backgroundColor: "var(--color-surface-container-low)",
        borderRadius: "var(--design-rounded-xl, 24px)",
      }}
    >
      {/* Header with month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => onPrevMonth?.()}
          className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
          style={{ color: "var(--color-on-surface-variant)" }}
          title="上个月"
        >
          ◀
        </button>
        <h3
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "var(--design-font-title-md, 18px)",
            fontWeight: 600,
            color: "var(--color-ink)",
          }}
        >
          {year} 年 {month} 月
        </h3>
        <button
          onClick={() => onNextMonth?.()}
          className="p-1.5 rounded-lg hover:opacity-80 transition-opacity"
          style={{ color: "var(--color-on-surface-variant)" }}
          title="下个月"
        >
          ▶
        </button>
      </div>

      {/* Day names */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_NAMES.map((name) => (
          <div
            key={name}
            className="text-center py-1"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "var(--design-font-caption, 13px)",
              fontWeight: 500,
              color: "var(--color-muted)",
              letterSpacing: "1.5px",
            }}
          >
            {name}
          </div>
        ))}
      </div>

      {/* Date cells */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          if (day === null) {
            return <div key={`empty-${i}`} className="aspect-square" />;
          }
          const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const info = dateMap.get(dateStr);
          const count = info?.painCount ?? 0;
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDate;
          const opacity = painOpacity(count);

          return (
            <button
              key={dateStr}
              onClick={() => onSelectDate(dateStr)}
              className="aspect-square flex items-center justify-center rounded-lg relative transition-all hover:scale-105"
              style={{
                backgroundColor:
                  count > 0
                    ? `color-mix(in srgb, var(--color-brand-teal) ${Math.round(opacity * 100)}%, transparent)`
                    : "transparent",
                border: isToday
                  ? "2px solid var(--color-primary)"
                  : isSelected
                    ? "2px solid var(--color-brand-ochre)"
                    : "2px solid transparent",
                color: count > 0 ? "var(--color-on-dark)" : "var(--color-on-surface-variant)",
                fontFamily: "Inter, sans-serif",
                fontSize: "var(--design-font-caption, 13px)",
                fontWeight: 500,
              }}
              title={count > 0 ? `${count} 条痛点` : undefined}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
