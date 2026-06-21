"use client";

import { DailyNotesProvider } from "@/components/daily-notes/daily-notes-provider";

export default function DailyNotesPage() {
  return (
    <DailyNotesProvider>
      <main
        className="min-h-screen p-8"
        style={{ backgroundColor: "var(--color-canvas)" }}
      >
        <h1
          className="mb-8"
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "var(--design-font-title-lg, 24px)",
            fontWeight: 600,
            color: "var(--color-ink)",
          }}
        >
          📅 每日记录
        </h1>
      </main>
    </DailyNotesProvider>
  );
}
