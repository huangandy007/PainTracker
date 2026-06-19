package pain

import (
	"errors"
	"strings"
	"time"
)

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
}

const (
	maxTitleLen       = 200
	maxDescriptionLen = 10_000
)

// Service handles pain-point business logic.
type Service struct {
	store *Store
}

// NewService creates a new pain Service.
func NewService(store *Store) *Service {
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
		CreatedAt:   defaultIfEmpty(req.CreatedAt, now),
		UpdatedAt:   defaultIfEmpty(req.UpdatedAt, now),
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
	return s.store.UpdateStatus(id, newStatus)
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
