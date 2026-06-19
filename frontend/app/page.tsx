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
          className="text-3xl font-medium tracking-tight"
          style={{ color: "var(--color-primary)" }}
        >
          PainTracker
        </h1>
        <p
          className="text-base leading-relaxed"
          style={{ color: "var(--color-on-surface-variant)" }}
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
