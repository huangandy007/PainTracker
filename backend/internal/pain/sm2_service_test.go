package pain

import (
	"testing"
)

func TestCalculateNextReview_Score0_Advance(t *testing.T) {
	// 1 → 3
	nextInterval, nextCount := CalculateNextReview(1, 0, 0)
	if nextInterval != 3 {
		t.Errorf("expected interval 3, got %d", nextInterval)
	}
	if nextCount != 1 {
		t.Errorf("expected count 1, got %d", nextCount)
	}

	// 3 → 7
	nextInterval, nextCount = CalculateNextReview(3, 1, 0)
	if nextInterval != 7 {
		t.Errorf("expected interval 7, got %d", nextInterval)
	}

	// 30 → 30 (max), count still increments
	nextInterval, nextCount = CalculateNextReview(30, 4, 0)
	if nextInterval != 30 {
		t.Errorf("expected interval 30 (max), got %d", nextInterval)
	}
	if nextCount != 5 {
		t.Errorf("expected count 5 (done), got %d", nextCount)
	}
}

func TestCalculateNextReview_Score1_Regress(t *testing.T) {
	// 7 → 3
	nextInterval, nextCount := CalculateNextReview(7, 2, 1)
	if nextInterval != 3 {
		t.Errorf("expected interval 3, got %d", nextInterval)
	}
	if nextCount != 2 {
		t.Errorf("expected count unchanged 2, got %d", nextCount)
	}

	// 1 → 1 (min floor)
	nextInterval, nextCount = CalculateNextReview(1, 0, 1)
	if nextInterval != 1 {
		t.Errorf("expected interval 1 (floor), got %d", nextInterval)
	}
}

func TestCalculateNextReview_Score2_Reset(t *testing.T) {
	nextInterval, nextCount := CalculateNextReview(14, 3, 2)
	if nextInterval != 1 {
		t.Errorf("expected interval 1, got %d", nextInterval)
	}
	if nextCount != 0 {
		t.Errorf("expected count 0, got %d", nextCount)
	}
}

func TestIsSMDone(t *testing.T) {
	if IsSMDone(4) {
		t.Error("expected not done at count 4")
	}
	if !IsSMDone(5) {
		t.Error("expected done at count 5")
	}
	if !IsSMDone(6) {
		t.Error("expected done at count 6")
	}
}

func TestSM2Intervals_Sequence(t *testing.T) {
	expected := []int{1, 3, 7, 14, 30}
	if len(sm2Intervals) != len(expected) {
		t.Fatalf("expected %d intervals, got %d", len(expected), len(sm2Intervals))
	}
	for i, v := range expected {
		if sm2Intervals[i] != v {
			t.Errorf("interval[%d]: expected %d, got %d", i, v, sm2Intervals[i])
		}
	}
}
