"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { DateInfo, PainPoint } from "@/lib/pain/types";
import { fetchDates, fetchPainsByDateRange, fetchReviewDue, updatePainStatus } from "@/lib/pain/api";

interface DailyNotesContextValue {
  year: number;
  month: number;
  setYear: (y: number) => void;
  setMonth: (m: number) => void;
  dates: DateInfo[];
  loading: boolean;
  selectedDate: string | null;
  selectDate: (date: string) => void;
  selectedPains: PainPoint[];
  todayPains: PainPoint[];
  yesterdayPains: PainPoint[];
  lastWeekPains: PainPoint[];
  olderPains: PainPoint[];
  reviewDueIds: Set<string>;
  isEmpty: boolean;
  changePainStatus: (id: string, status: string) => Promise<void>;
}

const DailyNotesContext = createContext<DailyNotesContextValue | null>(null);

export function useDailyNotes() {
  const ctx = useContext(DailyNotesContext);
  if (!ctx) throw new Error("useDailyNotes must be used within DailyNotesProvider");
  return ctx;
}

function dateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
  const [reviewDueIds, setReviewDueIds] = useState<Set<string>>(new Set());

  const [todayPains, setTodayPains] = useState<PainPoint[]>([]);
  const [yesterdayPains, setYesterdayPains] = useState<PainPoint[]>([]);
  const [lastWeekPains, setLastWeekPains] = useState<PainPoint[]>([]);
  const [olderPains, setOlderPains] = useState<PainPoint[]>([]);
  const [selectedPains, setSelectedPains] = useState<PainPoint[]>([]);

  // Fetch dates + review-due on mount
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [datesRes, reviewRes] = await Promise.all([
        fetchDates(),
        fetchReviewDue(),
      ]);
      setDates(datesRes.dates);
      setReviewDueIds(new Set(reviewRes.pains.map((p) => p.id)));
    } catch {
      toast.error("加载数据失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load group pains
  useEffect(() => {
    const todayStr = dateStr(now);
    const tomorrowStr = dateStr(addDays(now, 1));
    fetchPainsByDateRange(tomorrowStr, todayStr).then(setTodayPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const yesterdayStr = dateStr(addDays(now, -1));
    const todayStr = dateStr(now);
    fetchPainsByDateRange(todayStr, yesterdayStr).then(setYesterdayPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const weekAgo = dateStr(addDays(now, -7));
    const yesterday = dateStr(addDays(now, -1));
    fetchPainsByDateRange(yesterday, weekAgo).then(setLastWeekPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const weekAgo = dateStr(addDays(now, -7));
    fetchPainsByDateRange(weekAgo, "1970-01-01").then(setOlderPains).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectDate = useCallback((date: string) => {
    setSelectedDate(date);
    setSelectedPains([]); // clear stale data immediately
    const nextDay = dateStr(addDays(new Date(date + "T00:00:00"), 1));
    fetchPainsByDateRange(nextDay, date).then(setSelectedPains).catch(() => setSelectedPains([]));
  }, []);

  const changePainStatus = useCallback(async (id: string, status: string) => {
    await updatePainStatus(id, status);
    // Refresh all data
    const todayStr = dateStr(now);
    const tomorrowStr = dateStr(addDays(now, 1));
    const yesterdayStr = dateStr(addDays(now, -1));
    const weekAgo = dateStr(addDays(now, -7));

    const [t, y, lw, old, rd] = await Promise.all([
      fetchPainsByDateRange(tomorrowStr, todayStr),
      fetchPainsByDateRange(todayStr, yesterdayStr),
      fetchPainsByDateRange(yesterdayStr, weekAgo),
      fetchPainsByDateRange(weekAgo, "1970-01-01"),
      fetchReviewDue(),
    ]);
    setTodayPains(t);
    setYesterdayPains(y);
    setLastWeekPains(lw);
    setOlderPains(old);
    setReviewDueIds(new Set(rd.pains.map((p) => p.id)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isEmpty = !loading && dates.length === 0;

  return (
    <DailyNotesContext.Provider
      value={{
        year, month, setYear, setMonth,
        dates, loading,
        selectedDate, selectDate, selectedPains,
        todayPains, yesterdayPains, lastWeekPains, olderPains,
        reviewDueIds, isEmpty,
        changePainStatus,
      }}
    >
      {children}
    </DailyNotesContext.Provider>
  );
}
