package pain

import (
	"errors"
	"strings"
	"time"
)

// TagSyncer is satisfied by *tag.Store to sync tag names into the tags table.
type TagSyncer interface {
	SyncTags(names []string) error
}

var (
	ErrTitleRequired      = errors.New("标题不能为空")
	ErrTitleTooLong       = errors.New("标题最多200字")
	ErrDescriptionTooLong = errors.New("描述最多10000字")
	ErrInvalidStatus      = errors.New("无效的状态值")
	ErrPainNotFound       = errors.New("痛点不存在")
)

var validStatuses = map[string]bool{
	"pending": true, "recorded": true, "analyzing": true,
	"planning": true, "pushing": true, "resolved": true,
	"deleted": true, // soft delete (F5)
}

const (
	maxTitleLen       = 200
	maxDescriptionLen = 10_000
)

// Service handles pain-point business logic.
type Service struct {
	store     *Store
	tagSyncer TagSyncer
}

// NewService creates a new pain Service.
func NewService(store *Store, tagSyncer TagSyncer) *Service {
	return &Service{store: store, tagSyncer: tagSyncer}
}

// NewServiceLegacy creates a pain Service without tag sync (for tests).
func NewServiceLegacy(store *Store) *Service {
	return &Service{store: store}
}
	return &Service{store: store}
}

// Create validates and creates a new pain point.
func (s *Service) Create(req *CreatePainRequest) (*CreatePainResponse, error) {
	// Validate title.
	title := strings.TrimSpace(req.Title)
	if title == "" {
		return nil, ErrTitleRequired
	}
	if len([]rune(title)) > maxTitleLen {
		return nil, ErrTitleTooLong
	}

	// Validate description.
	desc := strings.TrimSpace(req.Description)
	if len([]rune(desc)) > maxDescriptionLen {
		return nil, ErrDescriptionTooLong
	}

	// Apply defaults (spec §5.2).
	now := time.Now().UTC().Format(time.RFC3339)
	// SM-2 auto-init: nextReviewDate = created + 1 day (007-daily-notes FR-009)
	createdAt := defaultIfEmpty(req.CreatedAt, now)
	nextReview := time.Now().UTC().AddDate(0, 0, 1).Format("2006-01-02")

	pain := &PainPoint{
		ID:          req.ID,
		Title:       title,
		Description: desc,
		Status:      defaultIfEmpty(req.Status, "recorded"),
		Severity:    defaultIfEmpty(req.Severity, "medium"),
		Urgency:     defaultIfEmpty(req.Urgency, "this_month"),
		Department:  defaultIfEmpty(req.Department, "跨部门"),
		ImpactScope: defaultIfZero(req.ImpactScope, 1),
		ICEScore:    req.ICEScore,
		Tags:        parseJSONArray(req.Tags),
		LinkedPains: parseJSONArray(req.LinkedPains),
		CreatedAt:   createdAt,
		UpdatedAt:   defaultIfEmpty(req.UpdatedAt, now),
		// SM-2 auto-init (007-daily-notes)
		ReviewInterval:  1,
		ReviewCount:     0,
		NextReviewDate:  nextReview,
		LastReviewScore: -1,
	}

	if err := s.store.Create(pain); err != nil {
		return nil, err
	}

	return &CreatePainResponse{ID: pain.ID}, nil
}

// TodayCount returns the number of pain points created today.
func (s *Service) TodayCount() (*TodayCountResponse, error) {
	todayPrefix := "pt-" + time.Now().UTC().Format("2006-0102")
	count, err := s.store.TodayMaxSeq(todayPrefix)
	if err != nil {
		return nil, err
	}
	return &TodayCountResponse{Count: count}, nil
}

// ── F3 Queries ──

// ListAll returns all pain points.
func (s *Service) ListAll() ([]PainPoint, error) {
	return s.store.ListAll()
}

// GetByID returns a single pain point by ID.
func (s *Service) GetByID(id string) (*PainPoint, error) {
	return s.store.GetByID(id)
}

// ── 007-daily-notes: SM-2 review logic ──

// sm2Intervals defines the SM-2 interval progression.
var sm2Intervals = []int{1, 3, 7, 14, 30}

// CalculateNextReview computes the next SM-2 interval and review count based on score.
// score: 0=完全记得, 1=有些模糊, 2=完全忘了
func CalculateNextReview(currentInterval, currentCount int, score int) (nextInterval, nextCount int) {
	switch score {
	case 0: // Advance to next interval
		idx := indexOf(sm2Intervals, currentInterval)
		if idx < 0 || idx >= len(sm2Intervals)-1 {
			// Already at max or unknown interval → done (已内化)
			return currentInterval, currentCount + 1
		}
		return sm2Intervals[idx+1], currentCount + 1
	case 1: // Regress one step (min 1 day)
		idx := indexOf(sm2Intervals, currentInterval)
		if idx <= 0 {
			return 1, currentCount
		}
		return sm2Intervals[idx-1], currentCount
	case 2: // Reset
		return 1, 0
	default:
		return currentInterval, currentCount
	}
}

// IsSMDone returns true when the pain has completed SM-2 review (5+ successful reviews).
func IsSMDone(reviewCount int) bool {
	return reviewCount >= len(sm2Intervals)
}

func indexOf(arr []int, val int) int {
	for i, v := range arr {
		if v == val {
			return i
		}
	}
	return -1
}

// ── 007-daily-notes: Date queries ──

// Dates returns all dates with pain counts for the heatmap.
func (s *Service) Dates() ([]DateInfo, error) {
	return s.store.GetDates()
}

// ListByDateRange returns pains in a date range.
func (s *Service) ListByDateRange(before, after string) ([]PainPoint, error) {
	return s.store.ListByDateRange(before, after)
}

// ListByTags returns pain points that have ALL of the given tags.
func (s *Service) ListByTags(tags []string) ([]PainPoint, error) {
	return s.store.ListByTags(tags)
}

// ReviewDue returns all pain points due for review today.
func (s *Service) ReviewDue() ([]PainPoint, error) {
	return s.store.ListReviewDue()
}

// SubmitReview records a review score and updates SM-2 state.
func (s *Service) SubmitReview(id string, score int) (*ReviewResponse, error) {
	if score < 0 || score > 2 {
		return nil, errors.New("无效的评分")
	}
	p, err := s.store.GetByID(id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, ErrPainNotFound
	}

	today := time.Now().UTC().Format("2006-01-02")
	nextInterval, nextCount := CalculateNextReview(p.ReviewInterval, p.ReviewCount, score)
	nextReviewDate := time.Now().UTC().AddDate(0, 0, nextInterval).Format("2006-01-02")

	if err := s.store.UpdateReview(id, nextInterval, nextCount, nextReviewDate, today, score); err != nil {
		return nil, err
	}

	return &ReviewResponse{
		ID:              id,
		ReviewInterval:  nextInterval,
		ReviewCount:     nextCount,
		NextReviewDate:  nextReviewDate,
		LastReviewDate:  today,
		LastReviewScore: score,
	}, nil
}

// UpdateStatus validates and updates the status of a pain point.
func (s *Service) UpdateStatus(id string, newStatus string) error {
	if !validStatuses[newStatus] {
		return ErrInvalidStatus
	}
	// Verify pain exists.
	p, err := s.store.GetByID(id)
	if err != nil {
		return err
	}
	if p == nil {
		return ErrPainNotFound
	}
	if err := s.store.UpdateStatus(id, newStatus); err != nil {
		return err
	}

	// 007-daily-notes: Reset SM-2 when moved out of "resolved" (FR-011)
	if p.Status == "resolved" && newStatus != "resolved" {
		tomorrow := time.Now().UTC().AddDate(0, 0, 1).Format("2006-01-02")
		if err := s.store.UpdateReviewReset(id, tomorrow); err != nil {
			return err
		}
	}
	return nil
}

// ── helpers ──

func defaultIfEmpty(val, def string) string {
	if val == "" {
		return def
	}
	return val
}

func defaultIfZero(val, def int) int {
	if val == 0 {
		return def
	}
	return val
}

// parseJSONArray parses a JSON-encoded string array, returning empty slice on failure.
func parseJSONArray(raw string) []string {
	raw = strings.TrimSpace(raw)
	if raw == "" || raw == "[]" || raw == "null" {
		return []string{}
	}
	// Simple parser for ["a","b"] format.
	inner := strings.TrimPrefix(raw, "[")
	inner = strings.TrimSuffix(inner, "]")
	if inner == "" {
		return []string{}
	}
	parts := strings.Split(inner, ",")
	result := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		p = strings.Trim(p, `"`)
		if p != "" {
			result = append(result, p)
		}
	}
	return result
}

// ── F4 Search ──

// Search validates and performs FTS5 full-text search.
func (s *Service) Search(query string) ([]SearchResult, error) {
	q := strings.TrimSpace(query)
	if q == "" {
		return []SearchResult{}, nil
	}
	if len([]rune(q)) > 200 {
		q = string([]rune(q)[:200])
	}
	return s.store.Search(q)
}

// ── F5: Partial Update ──

// UpdatePain validates and applies a partial update.
func (s *Service) UpdatePain(id string, patch *PatchPainRequest) error {
	if patch.Title != nil {
		t := strings.TrimSpace(*patch.Title)
		if t == "" {
			return ErrTitleRequired
		}
		if len([]rune(t)) > maxTitleLen {
			return ErrTitleTooLong
		}
	}
	if patch.Description != nil && len([]rune(*patch.Description)) > maxDescriptionLen {
		return ErrDescriptionTooLong
	}
	if patch.Severity != nil && !validSeverity(*patch.Severity) {
		return errors.New("无效的严重度")
	}
	if patch.Urgency != nil && !validUrgency(*patch.Urgency) {
		return errors.New("无效的紧迫度")
	}
	if patch.Status != nil && !validStatuses[*patch.Status] {
		return ErrInvalidStatus
	}
	if err := s.store.UpdatePain(id, patch); err != nil {
		return err
	}
	if patch.Tags != nil && s.tagSyncer != nil {
		_ = s.tagSyncer.SyncTags(*patch.Tags)
	}
	return nil
}

var validSeverityMap = map[string]bool{"low": true, "medium": true, "high": true, "critical": true}
var validUrgencyMap = map[string]bool{"this_week": true, "this_month": true, "this_quarter": true, "next_year": true}

func validSeverity(s string) bool { return validSeverityMap[s] }
func validUrgency(s string) bool  { return validUrgencyMap[s] }
