"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { DateInfo, PainPoint } from "@/lib/pain/types";
import { fetchDates, fetchPainsByDateRange } from "@/lib/pain/api";

interface DailyNotesContextValue {
  // Month state
  year: number;
  month: number;
  setYear: (y: number) => void;
  setMonth: (m: number) => void;
  // Date data
  dates: DateInfo[];
  loading: boolean;
  // Selected date
  selectedDate: string | null;
  selectDate: (date: string) => void;
  // Pain cards for selected date
  selectedPains: PainPoint[];
  // Group levels (today, yesterday, lastWeek, older)
  todayPains: PainPoint[];
  yesterdayPains: PainPoint[];
  lastWeekPains: PainPoint[];
  olderPains: PainPoint[];
  // Empty state
  isEmpty: boolean;
}

const DailyNotesContext = createContext<DailyNotesContextValue | null>(null);

export function useDailyNotes() {
  const ctx = useContext(DailyNotesContext);
  if (!ctx) throw new Error("useDailyNotes must be used within DailyNotesProvider");
  return ctx;
}

function dateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function DailyNotesProvider({ children }: { children: ReactNode }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [dates, setDates] = useState<DateInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [todayPains, setTodayPains] = useState<PainPoint[]>([]);
  const [yesterdayPains, setYesterdayPains] = useState<PainPoint[]>([]);
  const [lastWeekPains, setLastWeekPains] = useState<PainPoint[]>([]);
  const [olderPains, setOlderPains] = useState<PainPoint[]>([]);

  const [selectedPains, setSelectedPains] = useState<PainPoint[]>([]);

  const dateSet = new Set(dates.map((d) => d.date));

  // Fetch dates list
  const loadDates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchDates();
      setDates(res.dates);
    } catch {
      toast.error("加载日期列表失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDates();
  }, [loadDates]);

  // Load today's pains
  useEffect(() => {
    const todayStr = dateStr(now);
    const tomorrowStr = dateStr(addDays(now, 1));
    fetchPainsByDateRange(tomorrowStr, todayStr).then(setTodayPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load yesterday's pains
  useEffect(() => {
    const yesterdayStr = dateStr(addDays(now, -1));
    const todayStr = dateStr(now);
    fetchPainsByDateRange(todayStr, yesterdayStr).then(setYesterdayPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load last week's pains (2-7 days ago)
  useEffect(() => {
    const weekAgo = dateStr(addDays(now, -7));
    const yesterday = dateStr(addDays(now, -1));
    fetchPainsByDateRange(yesterday, weekAgo).then(setLastWeekPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load older pains (>7 days)
  useEffect(() => {
    const weekAgo = dateStr(addDays(now, -7));
    fetchPainsByDateRange(weekAgo, "1970-01-01").then(setOlderPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load selected date pains
  const selectDate = useCallback(
    (date: string) => {
      setSelectedDate(date);
      const nextDay = dateStr(addDays(new Date(date + "T00:00:00"), 1));
      fetchPainsByDateRange(nextDay, date).then(setSelectedPains).catch(() => {});
    },
    []
  );

  const isEmpty = !loading && dates.length === 0;

  return (
    <DailyNotesContext.Provider
      value={{
        year,
        month,
        setYear,
        setMonth,
        dates,
        loading,
        selectedDate,
        selectDate,
        selectedPains,
        todayPains,
        yesterdayPains,
        lastWeekPains,
        olderPains,
        isEmpty,
      }}
    >
      {children}
    </DailyNotesContext.Provider>
  );
}
