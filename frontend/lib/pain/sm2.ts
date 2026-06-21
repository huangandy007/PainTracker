// SM-2 interval progression (mirrors backend/internal/pain/service.go)
const SM2_INTERVALS = [1, 3, 7, 14, 30];

export function CalculateNextReview(
  currentInterval: number,
  currentCount: number,
  score: number
): [number, number] {
  switch (score) {
    case 0: {
      const idx = SM2_INTERVALS.indexOf(currentInterval);
      if (idx < 0 || idx >= SM2_INTERVALS.length - 1) {
        return [currentInterval, currentCount + 1];
      }
      return [SM2_INTERVALS[idx + 1], currentCount + 1];
    }
    case 1: {
      const idx = SM2_INTERVALS.indexOf(currentInterval);
      if (idx <= 0) return [1, currentCount];
      return [SM2_INTERVALS[idx - 1], currentCount];
    }
    case 2:
      return [1, 0];
    default:
      return [currentInterval, currentCount];
  }
}

export function IsSMDone(reviewCount: number): boolean {
  return reviewCount >= SM2_INTERVALS.length;
}

export function formatNextReview(nextReviewDate: string | undefined): string {
  if (!nextReviewDate) return "未激活";
  const diff = new Date(nextReviewDate).getTime() - Date.now();
  const days = Math.ceil(diff / 86400000);
  if (days <= 0) return "今天";
  if (days === 1) return "明天";
  return `${days} 天后`;
}
