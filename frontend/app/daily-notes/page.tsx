"use client";

import { useState } from "react";
import { DailyNotesProvider, useDailyNotes } from "@/components/daily-notes/daily-notes-provider";
import { MonthHeatmap } from "@/components/daily-notes/month-heatmap";
import { DailyDateGroup } from "@/components/daily-notes/daily-date-group";
import { DailyPainCardList } from "@/components/daily-notes/daily-pain-card-list";
import { ReviewRatingDialog } from "@/components/daily-notes/review-rating-dialog";
import { AuthProvider } from "@/components/auth/auth-provider";
import { KanbanProvider, useKanban } from "@/components/kanban/kanban-provider";
import { QuickCaptureProvider, useQuickCapture } from "@/components/quick-capture/quick-capture-provider";
import { PainDetailProvider, usePainDetail } from "@/components/pain-detail/pain-detail-provider";
import { PainDetailPanel } from "@/components/pain-detail/pain-detail-panel";
import type { PainPoint } from "@/lib/pain/types";
import { submitReview } from "@/lib/pain/api";

function DailyNotesContent() {
  const {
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
    reviewDueIds,
    isEmpty,
    changePainStatus,
  } = useDailyNotes();

  const { openEditor } = useQuickCapture();
  const { setSelectedPainId } = useKanban();
  const { painId } = usePainDetail();

  const [reviewPain, setReviewPain] = useState<PainPoint | null>(null);

  function handlePrevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function handleNextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  function handleCardClick(pain: PainPoint) {
    setSelectedPainId(pain.id);
  }

  function handleReviewClick(pain: PainPoint) {
    setReviewPain(pain);
  }

  async function handleReviewSubmit(score: number) {
    if (!reviewPain) return;
    await submitReview(reviewPain.id, score);
    setReviewPain(null);
    // After review, open detail panel
    setSelectedPainId(reviewPain.id);
  }

  if (loading) {
    return (
      <main
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "var(--color-canvas)" }}
      >
        <p style={{ color: "var(--color-on-surface-variant)", fontSize: "var(--design-font-body-md, 1rem)" }}>
          加载中…
        </p>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen p-6 md:p-8"
      style={{
        backgroundColor: "var(--color-canvas)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--design-spacing-xl, 32px)",
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      {/* Page title */}
      <div>
        <h1
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: "var(--design-font-title-lg, 24px)",
            fontWeight: 600,
            color: "var(--color-ink)",
          }}
        >
          📅 每日记录
        </h1>
      </div>

      {/* Two-column layout: heatmap left, date groups right */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          gap: "var(--design-spacing-lg, 24px)",
          alignItems: "flex-start",
        }}
      >
        {/* Left column: Heatmap */}
        <div style={{ width: 320, flexShrink: 0 }}>
          <MonthHeatmap
            year={year}
            month={month}
            dates={dates}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
          />
        </div>

        {/* Right column: Date groups or empty state */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--design-spacing-md, 16px)" }}>
          {/* Empty state */}
          {isEmpty && (
            <div
              className="text-center py-12 px-6"
              style={{
                backgroundColor: "var(--color-surface-container-low)",
                borderRadius: "var(--design-rounded-xl, 24px)",
              }}
            >
              <p
                className="mb-4"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-body-md, 1rem)",
                  color: "var(--color-muted)",
                }}
              >
                还没有记录的痛点，去快速捕获一条吧
              </p>
              <button
                onClick={openEditor}
                className="px-6 py-3 rounded-xl font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--color-primary)",
                  color: "var(--color-on-primary)",
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-button, 14px)",
                  fontWeight: 600,
                }}
              >
                快速捕获
              </button>
            </div>
          )}

          {/* Date groups */}
          {!isEmpty && (
            <>
              <DailyDateGroup
                label="今天"
                reviewDueCount={todayPains.filter((p) => reviewDueIds.has(p.id)).length}
                defaultExpanded
              >
                <DailyPainCardList
                  pains={todayPains}
                  reviewDueIds={reviewDueIds}
                  onCardClick={handleCardClick}
                  onReviewClick={handleReviewClick}
                />
              </DailyDateGroup>

              <DailyDateGroup
                label="昨天"
                reviewDueCount={yesterdayPains.filter((p) => reviewDueIds.has(p.id)).length}
                defaultExpanded
              >
                <DailyPainCardList
                  pains={yesterdayPains}
                  reviewDueIds={reviewDueIds}
                  onCardClick={handleCardClick}
                  onReviewClick={handleReviewClick}
                />
              </DailyDateGroup>

              <DailyDateGroup label="上周" defaultExpanded={false}>
                <DailyPainCardList
                  pains={lastWeekPains}
                  reviewDueIds={reviewDueIds}
                  onCardClick={handleCardClick}
                  onReviewClick={handleReviewClick}
                />
              </DailyDateGroup>

              <DailyDateGroup label="更早" defaultExpanded={false}>
                <DailyPainCardList
                  pains={olderPains}
                  reviewDueIds={reviewDueIds}
                  onCardClick={handleCardClick}
                  onReviewClick={handleReviewClick}
                />
              </DailyDateGroup>
            </>
          )}

          {/* Selected date detail */}
          {selectedDate && selectedPains.length > 0 && (
            <div
              className="p-4"
              style={{
                backgroundColor: "var(--color-surface-container-low)",
                borderRadius: "var(--design-rounded-lg, 16px)",
              }}
            >
              <h3
                className="mb-3"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "var(--design-font-title-md, 18px)",
                  fontWeight: 600,
                  color: "var(--color-ink)",
                }}
              >
                {selectedDate}
              </h3>
              <DailyPainCardList
                pains={selectedPains}
                reviewDueIds={reviewDueIds}
                onCardClick={handleCardClick}
                onReviewClick={handleReviewClick}
              />
            </div>
          )}
        </div>
      </div>

      {/* Review dialog */}
      {reviewPain && (
        <ReviewRatingDialog
          open={!!reviewPain}
          painTitle={reviewPain.title}
          onConfirm={(score) => handleReviewSubmit(score)}
          onClose={() => setReviewPain(null)}
        />
      )}

      {/* Detail panel */}
      <PainDetailPanel />
    </main>
  );
}

export default function DailyNotesPage() {
  return (
    <AuthProvider>
      <KanbanProvider>
        <PainDetailProvider>
          <QuickCaptureProvider>
            <DailyNotesProvider>
              <DailyNotesContent />
            </DailyNotesProvider>
          </QuickCaptureProvider>
        </PainDetailProvider>
      </KanbanProvider>
    </AuthProvider>
  );
}
