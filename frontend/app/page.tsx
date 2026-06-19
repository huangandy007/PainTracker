"use client";

import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";
import { LockScreen } from "@/components/auth/lock-screen";
import { QuickCaptureProvider } from "@/components/quick-capture/quick-capture-provider";
import { KanbanProvider, useKanban } from "@/components/kanban/kanban-provider";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Sidebar } from "@/components/sidebar/sidebar";
import { SearchProvider } from "@/components/search/search-provider";
import { PainDetailProvider } from "@/components/pain-detail/pain-detail-provider";
import { PainDetailPanel } from "@/components/pain-detail/pain-detail-panel";

function AppContent() {
  const { isUnlocked } = useAuth();
  const {
    groupedPains,
    selectedPainId,
    setSelectedPainId,
    movePain,
    isLoading,
  } = useKanban();

  if (!isUnlocked) {
    return <LockScreen />;
  }

  if (isLoading) {
    return (
      <main
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "var(--color-background)" }}
      >
        <p style={{ color: "var(--color-on-surface-variant)" }}>加载中…</p>
      </main>
    );
  }

  return (
    <SearchProvider>
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: "var(--color-background)" }}>
      <QuickCaptureProvider>
        <Sidebar />
        <main className="flex-1 flex flex-col overflow-hidden p-6 pt-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: "var(--color-primary)" }}>
              看板视图
            </h1>
            {selectedPainId && (
              <p className="text-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                已选中: {selectedPainId}（详情面板将在 F5 实现）
              </p>
            )}
          </div>
          <div className="flex-1 overflow-hidden">
            <KanbanBoard
              groupedPains={groupedPains}
              selectedPainId={selectedPainId}
              onCardClick={setSelectedPainId}
              onMovePain={movePain}
            />
          </div>
        </main>
      </QuickCaptureProvider>
    </div>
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
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--color-surface-container-low)",
              color: "var(--color-on-surface)",
              border: "1px solid var(--color-outline-variant)",
            },
          }}
        />
      </KanbanProvider>
    </AuthProvider>
  );
}
