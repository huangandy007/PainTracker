"use client";

import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/components/auth/auth-provider";
import { LockScreen } from "@/components/auth/lock-screen";

function AppContent() {
  const { isUnlocked } = useAuth();

  if (!isUnlocked) {
    return <LockScreen />;
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center"
      style={{ backgroundColor: "var(--color-background)" }}
    >
      <div className="text-center space-y-4">
        <h1
          style={{
            fontSize: "var(--font-size-display-sm)",
            lineHeight: "var(--line-height-display-sm)",
            fontWeight: "var(--font-weight-display-sm)",
            color: "var(--color-primary)",
          }}
        >
          PainTracker
        </h1>
        <p
          style={{
            fontSize: "var(--font-size-body-md)",
            color: "var(--color-on-surface-variant)",
          }}
        >
          已解锁 · 六列看板将在 F3 实现
        </p>
      </div>
    </main>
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
