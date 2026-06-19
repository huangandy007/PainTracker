"use client";

import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";
import { LockScreen } from "@/components/auth/lock-screen";
import { QuickCaptureProvider } from "@/components/quick-capture/quick-capture-provider";
import { QuickCaptureTrigger } from "@/components/quick-capture/quick-capture-trigger";

function AppContent() {
  const { isUnlocked } = useAuth();

  if (!isUnlocked) {
    return <LockScreen />;
  }

  return (
    <QuickCaptureProvider>
      <main
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "var(--color-background)" }}
      >
        {/* Top bar with trigger button (temporary — F3 will move it to sidebar) */}
        <header
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{
            borderColor: "var(--color-outline-variant)",
          }}
        >
          <h1
            className="text-xl font-semibold tracking-tight"
            style={{ color: "var(--color-primary)" }}
          >
            PainTracker
          </h1>
          <div className="w-48">
            <QuickCaptureTrigger />
          </div>
        </header>

        {/* Main area — placeholder for F3 kanban */}
        <div className="flex-1 flex items-center justify-center">
          <p
            className="text-base leading-relaxed"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            看板视图将在 F3 实现
          </p>
        </div>
      </main>
    </QuickCaptureProvider>
  );
}

export default function Page() {
  return (
    <AuthProvider>
      <AppContent />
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
    </AuthProvider>
  );
}
