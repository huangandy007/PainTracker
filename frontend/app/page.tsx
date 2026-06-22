"use client";

import { useEffect, useRef, useState } from "react";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";
import { LockScreen } from "@/components/auth/lock-screen";
import { QuickCaptureProvider, useQuickCapture } from "@/components/quick-capture/quick-capture-provider";
import { KanbanProvider, useKanban } from "@/components/kanban/kanban-provider";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Sidebar, type AppView } from "@/components/sidebar/sidebar";
import { SearchProvider } from "@/components/search/search-provider";
import { PainDetailProvider } from "@/components/pain-detail/pain-detail-provider";
import { PainDetailPanel } from "@/components/pain-detail/pain-detail-panel";
import { DailyNotesProvider, useDailyNotes } from "@/components/daily-notes/daily-notes-provider";
import { MonthHeatmap } from "@/components/daily-notes/month-heatmap";
import { TagManagementDrawer } from "@/components/tag-management/tag-management-drawer";
import { DailyDateGroup } from "@/components/daily-notes/daily-date-group";
import { DailyPainCardList } from "@/components/daily-notes/daily-pain-card-list";
import { ReviewRatingDialog } from "@/components/daily-notes/review-rating-dialog";
import type { PainPoint } from "@/lib/pain/types";
import { submitReview } from "@/lib/pain/api";

function DailyNotesContent() {
  const {
    year,
    month,
    setYear,
    setMonth,
    dates,
    loading: dnLoading,
    selectedDate,
    selectDate,
    selectedPains,
    todayPains,
    yesterdayPains,
    lastWeekPains,
    olderPains,
    reviewDueIds,
    isEmpty,
  } = useDailyNotes();

  const { openEditor } = useQuickCapture();
  const { setSelectedPainId } = useKanban();
  const [reviewPain, setReviewPain] = useState<PainPoint | null>(null);

  function handlePrevMonth() {
    if (month === 1) { setMonth(12); setYear(year - 1); }
    else { setMonth(month - 1); }
  }
  function handleNextMonth() {
    if (month === 12) { setMonth(1); setYear(year + 1); }
    else { setMonth(month + 1); }
  }
  function handleCardClick(pain: PainPoint) { setSelectedPainId(pain.id); }
  function handleReviewClick(pain: PainPoint) { setReviewPain(pain); }
  async function handleReviewSubmit(score: number) {
    if (!reviewPain) return;
    await submitReview(reviewPain.id, score);
    setReviewPain(null);
    setSelectedPainId(reviewPain.id);
  }

  if (dnLoading) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: "var(--color-canvas)" }}>
        <p style={{ color: "var(--color-on-surface-variant)" }}>加载中…</p>
      </div>
    );
  }

  return (
    <>
      <main className="flex-1 flex flex-col overflow-hidden p-4 md:p-6" style={{ backgroundColor: "var(--color-canvas)" }}>
        <div className="mb-4">
          <h1 className="text-xl font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
            📅 每日记录
          </h1>
        </div>

        {/* Two-panel: heatmap left, date columns right */}
        <div className="flex-1 flex gap-4 overflow-hidden" style={{}}>
          {/* Heatmap sidebar */}
          <div className="flex flex-col gap-4 overflow-y-auto" style={{ width: 280, flexShrink: 0 }}>
            <MonthHeatmap
              year={year} month={month} dates={dates}
              selectedDate={selectedDate} onSelectDate={selectDate}
              onPrevMonth={handlePrevMonth} onNextMonth={handleNextMonth}
            />

            {/* Selected date detail — directly below heatmap */}
            {selectedDate && (
              selectedPains.length > 0 ? (
                <div className="flex-shrink-0 max-h-80 overflow-y-auto p-3 rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
                    {selectedDate} · {selectedPains.length} 条
                  </h3>
                  <DailyPainCardList pains={selectedPains} reviewDueIds={reviewDueIds}
                    onCardClick={handleCardClick} onReviewClick={handleReviewClick} />
                </div>
              ) : (
                <div className="text-center py-6 px-3 rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                    {selectedDate}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>
                    这天没有记录
                  </p>
                </div>
              )
            )}
          </div>

          {/* Date group columns — horizontal row (like kanban lanes) */}
          <div className="flex-1 overflow-y-hidden overflow-x-auto">
            {/* Empty state */}
            {isEmpty && (
              <div className="text-center py-12 px-6"
                style={{ backgroundColor: "var(--color-surface-container-low)", borderRadius: "var(--design-rounded-xl, 24px)" }}>
                <p className="mb-4" style={{ color: "var(--color-muted)" }}>还没有记录的痛点，去快速捕获一条吧</p>
                <button onClick={openEditor}
                  className="px-6 py-3 rounded-xl font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" }}>
                  快速捕获
                </button>
              </div>
            )}

            {!isEmpty && (
              <div className="flex gap-3" style={{ flexDirection: "row", height: "100%" }}>
                {/* Today column */}
                <div className="flex-1 min-w-[260px] min-h-0 overflow-y-auto rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <DailyDateGroup
                    label="今天"
                    reviewDueCount={todayPains.filter((p) => reviewDueIds.has(p.id)).length}
                    defaultExpanded
                  >
                    <DailyPainCardList pains={todayPains} reviewDueIds={reviewDueIds}
                      onCardClick={handleCardClick} onReviewClick={handleReviewClick} />
                  </DailyDateGroup>
                </div>

                {/* Yesterday column */}
                <div className="flex-1 min-w-[260px] min-h-0 overflow-y-auto rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <DailyDateGroup
                    label="昨天"
                    reviewDueCount={yesterdayPains.filter((p) => reviewDueIds.has(p.id)).length}
                    defaultExpanded
                  >
                    <DailyPainCardList pains={yesterdayPains} reviewDueIds={reviewDueIds}
                      onCardClick={handleCardClick} onReviewClick={handleReviewClick} />
                  </DailyDateGroup>
                </div>

                {/* Last Week column */}
                <div className="flex-1 min-w-[260px] min-h-0 overflow-y-auto rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <DailyDateGroup label="上周" defaultExpanded={false}>
                    <DailyPainCardList pains={lastWeekPains} reviewDueIds={reviewDueIds}
                      onCardClick={handleCardClick} onReviewClick={handleReviewClick} />
                  </DailyDateGroup>
                </div>

                {/* Older column */}
                <div className="flex-1 min-w-[260px] min-h-0 overflow-y-auto rounded-xl"
                  style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                  <DailyDateGroup label="更早" defaultExpanded={false}>
                    <DailyPainCardList pains={olderPains} reviewDueIds={reviewDueIds}
                      onCardClick={handleCardClick} onReviewClick={handleReviewClick} />
                  </DailyDateGroup>
                </div>
              </div>
            )}

          </div>
        </div>

      </main>

      {reviewPain && (
        <ReviewRatingDialog open={!!reviewPain} painTitle={reviewPain.title}
          onConfirm={(score) => handleReviewSubmit(score)} onClose={() => setReviewPain(null)} />
      )}
    </>
  );
}

function AppContent() {
  const { isUnlocked } = useAuth();
  const { groupedPains, selectedPainId, setSelectedPainId, isLoading } = useKanban();
  const [view, setView] = useState<AppView>("kanban");
  const [refreshKey, setRefreshKey] = useState(0);
  const prevPainId = useRef<string | null>(null);
  const [tagDrawerOpen, setTagDrawerOpen] = useState(false);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());

  // When detail panel closes (selectedPainId goes null), refresh daily-notes data
  useEffect(() => {
    if (prevPainId.current !== null && selectedPainId === null) {
      setRefreshKey((k) => k + 1);
    }
    prevPainId.current = selectedPainId;
  }, [selectedPainId]);

  if (!isUnlocked) {
    return <LockScreen />;
  }

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--color-background)" }}>
        <p style={{ color: "var(--color-on-surface-variant)" }}>加载中…</p>
      </main>
    );
  }

  return (
    <SearchProvider>
      <div className="flex h-screen overflow-hidden" style={{ backgroundColor: "var(--color-background)" }}>
        <QuickCaptureProvider>
          <Sidebar
            activeView={view}
            onNavigate={setView}
            onTagManagementClick={() => {
              setSelectedPainId(null); // mutual exclusion FR-019
              setTagDrawerOpen(true);
            }}
          />

          {view === "kanban" && (
            <main className="flex-1 flex flex-col overflow-hidden p-6 pt-4">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
                  看板视图
                </h1>
              </div>
              <div className="flex-1 overflow-hidden">
                <KanbanBoard groupedPains={groupedPains} selectedPainId={selectedPainId}
                  onCardClick={setSelectedPainId} />
              </div>
            </main>
          )}

          {view === "daily-notes" && (
            <DailyNotesProvider key={refreshKey}>
              <DailyNotesContent />
            </DailyNotesProvider>
          )}
        </QuickCaptureProvider>
      </div>

      <TagManagementDrawer
        open={tagDrawerOpen}
        onClose={() => setTagDrawerOpen(false)}
        selectedTags={selectedTags}
        onSelectTag={(name) => {
          setSelectedTags((prev) => {
            const next = new Set(prev);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
          });
        }}
        onTagClick={(name) => {
          // will be wired in US6 T024
        }}
      />
    </SearchProvider>
  );
}

export default function Page() {
  return (
    <AuthProvider>
      <KanbanProvider>
        <PainDetailProvider>
          <AppContent />
          <PainDetailPanel />
        </PainDetailProvider>
        <Toaster position="top-center" toastOptions={{
          style: {
            background: "var(--color-surface-container-low)",
            color: "var(--color-on-surface)",
            border: "1px solid var(--color-outline-variant)",
          },
        }} />
      </KanbanProvider>
    </AuthProvider>
  );
}
