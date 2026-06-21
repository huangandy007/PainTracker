"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

interface DailyNotesContextValue {
  selectedMonth: Date;
  setSelectedMonth: (d: Date) => void;
}

const DailyNotesContext = createContext<DailyNotesContextValue | null>(null);

export function useDailyNotes() {
  const ctx = useContext(DailyNotesContext);
  if (!ctx) throw new Error("useDailyNotes must be used within DailyNotesProvider");
  return ctx;
}

export function DailyNotesProvider({ children }: { children: ReactNode }) {
  const [selectedMonth] = useState(new Date());

  return (
    <DailyNotesContext.Provider value={{ selectedMonth, setSelectedMonth: () => {} }}>
      {children}
    </DailyNotesContext.Provider>
  );
}
