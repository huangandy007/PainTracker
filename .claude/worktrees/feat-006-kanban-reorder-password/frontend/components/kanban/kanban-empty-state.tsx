"use client";

interface KanbanEmptyStateProps {
  showGuide?: boolean;
}

export function KanbanEmptyState({ showGuide = false }: KanbanEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center min-h-[120px]">
      <p
        className="text-sm"
        style={{ color: "var(--color-on-surface-variant)", opacity: 0.6 }}
      >
        拖拽卡片到此处
      </p>
      {showGuide && (
        <p
          className="text-sm mt-2 font-medium"
          style={{ color: "var(--color-brand-peach)" }}
        >
          点击 📥 快速捕获 开始记录第一个痛点
        </p>
      )}
    </div>
  );
}
