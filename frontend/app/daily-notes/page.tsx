"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DailyNotesProvider, useDailyNotes } from "@/components/daily-notes/daily-notes-provider";
import { MonthHeatmap } from "@/components/daily-notes/month-heatmap";
import { DailyDateGroup } from "@/components/daily-notes/daily-date-group";
import { DailyPainCardList } from "@/components/daily-notes/daily-pain-card-list";
import { ReviewRatingDialog } from "@/components/daily-notes/review-rating-dialog";
import { AuthProvider } from "@/components/auth/auth-provider";
import { KanbanProvider } from "@/components/kanban/kanban-provider";
import { QuickCaptureProvider, useQuickCapture } from "@/components/quick-capture/quick-capture-provider";
import type { PainPoint } from "@/lib/pain/types";
import { submitReview } from "@/lib/pain/api";

function DailyNotesContent() {
  const {
    year,
    month,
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
  const router = useRouter();

  const [reviewPain, setReviewPain] = useState<PainPoint | null>(null);
  const [statusChangeId, setStatusChangeId] = useState<string | null>(null);

  async function handleStatusChange(id: string, newStatus: string) {
    await changePainStatus(id, newStatus);
    setStatusChangeId(null);
  }

  function handleCardClick(pain: PainPoint) {
    // Navigate to kanban to view detail (detail panel requires kanban context)
    router.push(`/?pain=${encodeURIComponent(pain.id)}`);
  }

  function handleReviewClick(pain: PainPoint) {
    setReviewPain(pain);
  }

  async function handleReviewSubmit(score: number) {
    if (!reviewPain) return;
    await submitReview(reviewPain.id, score);
    setReviewPain(null);
    // After review, navigate to kanban detail
    router.push(`/?pain=${encodeURIComponent(reviewPain.id)}`);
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
        maxWidth: 960,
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

      {/* Heatmap */}
      <MonthHeatmap
        year={year}
        month={month}
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
      />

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
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--design-spacing-md, 16px)" }}>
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
        </div>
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

      {/* Review dialog */}
      {reviewPain && (
        <ReviewRatingDialog
          open={!!reviewPain}
          painTitle={reviewPain.title}
          onConfirm={(score) => handleReviewSubmit(score)}
          onClose={() => setReviewPain(null)}
        />
      )}
    </main>
  );
}

export default function DailyNotesPage() {
  return (
    <AuthProvider>
      <KanbanProvider>
        <QuickCaptureProvider>
          <DailyNotesProvider>
            <DailyNotesContent />
          </DailyNotesProvider>
        </QuickCaptureProvider>
      </KanbanProvider>
    </AuthProvider>
  );
}
