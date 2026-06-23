package pain

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"paintracker/internal/db"
)

// Store handles persistence for pain points.
type Store struct {
	db       *db.DB
	painsDir string
}

// NewStore creates a new pain Store.
func NewStore(database *db.DB, painsDir string) *Store {
	return &Store{db: database, painsDir: painsDir}
}

// Create writes a Markdown file first, then INSERTs into SQLite.
// If file write fails, no DB insert occurs (both-or-nothing).
func (s *Store) Create(p *PainPoint) error {
	// Ensure pains directory exists.
	if err := os.MkdirAll(s.painsDir, 0755); err != nil {
		return fmt.Errorf("create pains dir: %w", err)
	}

	// 1. Write Markdown file first (plan §5 R2: file-before-DB).
	mdPath := filepath.Join(s.painsDir, p.ID+".md")
	if err := s.writeMarkdown(mdPath, p); err != nil {
		return fmt.Errorf("write markdown: %w", err)
	}

	// 2. INSERT into pain_points.
	tagsJSON := strings.Join(p.Tags, `","`)
	if tagsJSON == "" {
		tagsJSON = "[]"
	} else {
		tagsJSON = `["` + tagsJSON + `"]`
	}
	linkedPainsJSON := strings.Join(p.LinkedPains, `","`)
	if linkedPainsJSON == "" {
		linkedPainsJSON = "[]"
	} else {
		linkedPainsJSON = `["` + linkedPainsJSON + `"]`
	}

	_, err := s.db.Conn.Exec(`
		INSERT INTO pain_points
			(id, title, description, status, severity, urgency, department,
			 impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
			 review_interval, review_count, next_review_date, last_review_date, last_review_score)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		p.ID, p.Title, p.Description, p.Status, p.Severity, p.Urgency,
		p.Department, p.ImpactScope, p.ICEScore, tagsJSON, linkedPainsJSON,
		p.CreatedAt, p.UpdatedAt,
		p.ReviewInterval, p.ReviewCount, p.NextReviewDate, p.LastReviewDate, p.LastReviewScore,
	)
	if err != nil {
		os.Remove(mdPath)
		return fmt.Errorf("insert pain_points: %w", err)
	}

	return nil
}

// TodayMaxSeq returns the maximum daily sequence number for a given date prefix
// (e.g., "pt-2026-0616"). Returns 0 if no cards created today.
func (s *Store) TodayMaxSeq(datePrefix string) (int, error) {
	var maxSeq sql.NullInt64
	err := s.db.Conn.QueryRow(`
		SELECT MAX(CAST(SUBSTR(id, -3) AS INTEGER))
		FROM pain_points
		WHERE id LIKE ?
	`, datePrefix+"-%").Scan(&maxSeq)
	if err != nil {
		return 0, fmt.Errorf("query today max seq: %w", err)
	}
	if !maxSeq.Valid {
		return 0, nil
	}
	return int(maxSeq.Int64), nil
}

// ── Markdown helpers ──

func (s *Store) writeMarkdown(path string, p *PainPoint) error {
	tagsYAML := "[]"
	if len(p.Tags) > 0 {
		items := make([]string, len(p.Tags))
		for i, t := range p.Tags {
			items[i] = `"` + t + `"`
		}
		tagsYAML = "[" + strings.Join(items, ", ") + "]"
	}
	linkedYAML := "[]"
	if len(p.LinkedPains) > 0 {
		items := make([]string, len(p.LinkedPains))
		for i, lp := range p.LinkedPains {
			items[i] = `"` + lp + `"`
		}
		linkedYAML = "[" + strings.Join(items, ", ") + "]"
	}

	content := fmt.Sprintf(`---
id: "%s"
title: "%s"
status: %s
severity: %s
urgency: %s
department: "%s"
impact_scope: %d
ice_score: %d
tags: %s
linked_pains: %s
created_at: "%s"
updated_at: "%s"
---
%s
`, p.ID, escapeYAML(p.Title),
		p.Status, p.Severity, p.Urgency,
		escapeYAML(p.Department),
		p.ImpactScope, p.ICEScore,
		tagsYAML, linkedYAML,
		p.CreatedAt, p.UpdatedAt,
		p.Description)

	return os.WriteFile(path, []byte(content), 0644)
}

// ── F4 FTS5 Search ──

// SearchResult is a pain point with snippet and rank from FTS5.
type SearchResult struct {
	PainPoint
	Snippet string  `json:"snippet"`
	Rank    float64 `json:"rank"`
}

// Search finds pain points whose title, description, or tags contain the query.
// Filtering is done in Go because the pure-Go SQLite driver has limited support
// for LIKE / INSTR with Unicode.
func (s *Store) Search(query string) ([]SearchResult, error) {
	pains, err := s.ListAll()
	if err != nil {
		return nil, fmt.Errorf("search list: %w", err)
	}

	lowerQ := strings.ToLower(query)
	var results []SearchResult
	for _, p := range pains {
		if strings.Contains(strings.ToLower(p.Title), lowerQ) ||
			strings.Contains(strings.ToLower(p.Description), lowerQ) ||
			strings.Contains(strings.ToLower(strings.Join(p.Tags, " ")), lowerQ) {
			snippet := p.Description
			if len([]rune(snippet)) > 80 {
				snippet = string([]rune(snippet)[:80]) + "..."
			}
			results = append(results, SearchResult{
				PainPoint: p,
				Snippet:   snippet,
				Rank:      1.0,
			})
		}
	}
	if results == nil {
		results = []SearchResult{}
	}
	if len(results) > 10 {
		results = results[:10]
	}
	return results, nil
}

func escapeYAML(s string) string {
	return strings.ReplaceAll(s, `"`, `\"`)
}

// ── F3 Read/Update methods ──

// ListAll returns all pain points ordered by creation date descending.
func (s *Store) ListAll() ([]PainPoint, error) {
	rows, err := s.db.Conn.Query(`
		SELECT id, title, description, status, severity, urgency, department,
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
		       review_interval, review_count,
		       COALESCE(next_review_date, '') AS next_review_date,
		       COALESCE(last_review_date, '') AS last_review_date,
		       last_review_score
		FROM pain_points
		WHERE status != 'deleted'
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list pains: %w", err)
	}
	defer rows.Close()

	var pains []PainPoint
	for rows.Next() {
		var p PainPoint
		var tagsJSON, linkedJSON string
		if err := rows.Scan(&p.ID, &p.Title, &p.Description, &p.Status,
			&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
			&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt,
			&p.ReviewInterval, &p.ReviewCount,
			&p.NextReviewDate, &p.LastReviewDate, &p.LastReviewScore); err != nil {
			return nil, fmt.Errorf("scan pain: %w", err)
		}
		p.Tags = parseJSONArray(tagsJSON)
		p.LinkedPains = parseJSONArray(linkedJSON)
		pains = append(pains, p)
	}
	if pains == nil {
		pains = []PainPoint{}
	}
	return pains, rows.Err()
}

// GetByID returns a single pain point by its primary key.
func (s *Store) GetByID(id string) (*PainPoint, error) {
	var p PainPoint
	var tagsJSON, linkedJSON string
	err := s.db.Conn.QueryRow(`
		SELECT id, title, description, status, severity, urgency, department,
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
		       review_interval, review_count,
		       COALESCE(next_review_date, '') AS next_review_date,
		       COALESCE(last_review_date, '') AS last_review_date,
		       last_review_score
		FROM pain_points WHERE id = ?
	`, id).Scan(&p.ID, &p.Title, &p.Description, &p.Status,
		&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
		&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt,
		&p.ReviewInterval, &p.ReviewCount,
		&p.NextReviewDate, &p.LastReviewDate, &p.LastReviewScore)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get pain %s: %w", id, err)
	}
	p.Tags = parseJSONArray(tagsJSON)
	p.LinkedPains = parseJSONArray(linkedJSON)
	return &p, nil
}

// UpdateStatus updates the status and updated_at of a pain point.
func (s *Store) UpdateStatus(id string, newStatus string) error {
	result, err := s.db.Conn.Exec(`
		UPDATE pain_points SET status = ?, updated_at = ? WHERE id = ?
	`, newStatus, time.Now().UTC().Format(time.RFC3339), id)
	if err != nil {
		return fmt.Errorf("update status %s: %w", id, err)
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return fmt.Errorf("pain point %s not found", id)
	}
	return nil
}

// ── F5: Partial Update ──

// UpdatePain applies a partial update to a pain point.
func (s *Store) UpdatePain(id string, patch *PatchPainRequest) error {
	existing, err := s.GetByID(id)
	if err != nil {
		return fmt.Errorf("fetch existing for patch: %w", err)
	}
	if existing == nil {
		return fmt.Errorf("pain point %s not found", id)
	}

	now := time.Now().UTC().Format(time.RFC3339)
	sets := []string{"updated_at = ?"}
	args := []interface{}{now}

	if patch.Title != nil {
		sets = append(sets, "title = ?")
		args = append(args, *patch.Title)
	}
	if patch.Description != nil {
		sets = append(sets, "description = ?")
		args = append(args, *patch.Description)
	}
	if patch.Department != nil {
		sets = append(sets, "department = ?")
		args = append(args, *patch.Department)
	}
	if patch.Severity != nil {
		sets = append(sets, "severity = ?")
		args = append(args, *patch.Severity)
	}
	if patch.Urgency != nil {
		sets = append(sets, "urgency = ?")
		args = append(args, *patch.Urgency)
	}
	if patch.ImpactScope != nil {
		sets = append(sets, "impact_scope = ?")
		args = append(args, *patch.ImpactScope)
	}
	if patch.Tags != nil {
		tagsJSON, _ := json.Marshal(*patch.Tags)
		sets = append(sets, "tags = ?")
		args = append(args, string(tagsJSON))
	}
	if patch.Status != nil {
		sets = append(sets, "status = ?")
		args = append(args, *patch.Status)
	}

	if patch.Impact != nil || patch.Confidence != nil || patch.Ease != nil {
		impact := coalesceInt(patch.Impact, 1)
		confidence := coalesceInt(patch.Confidence, 1)
		ease := coalesceInt(patch.Ease, 1)
		ice := (impact * confidence * ease) / 10
		sets = append(sets, "ice_score = ?")
		args = append(args, ice)
	}

	args = append(args, id)
	query := "UPDATE pain_points SET " + strings.Join(sets, ", ") + " WHERE id = ?"
	result, err := s.db.Conn.Exec(query, args...)
	if err != nil {
		return fmt.Errorf("update pain: %w", err)
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return fmt.Errorf("pain point %s not found", id)
	}

	return nil
}

func coalesceInt(p *int, def int) int {
	if p != nil {
		return *p
	}
	return def
}

// ── 007-daily-notes: SM-2 review operations ──

// UpdateReview updates SM-2 review fields for a pain point.
func (s *Store) UpdateReview(id string, reviewInterval, reviewCount int, nextReviewDate, lastReviewDate string, lastReviewScore int) error {
	now := time.Now().UTC().Format(time.RFC3339)
	result, err := s.db.Conn.Exec(`
		UPDATE pain_points SET
			review_interval = ?, review_count = ?, next_review_date = ?,
			last_review_date = ?, last_review_score = ?, updated_at = ?
		WHERE id = ?
	`, reviewInterval, reviewCount, nextReviewDate, lastReviewDate, lastReviewScore, now, id)
	if err != nil {
		return fmt.Errorf("update review %s: %w", id, err)
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return fmt.Errorf("pain point %s not found", id)
	}
	return nil
}

// ListReviewDue returns all pain points whose next_review_date has passed and review is not done.
func (s *Store) ListReviewDue() ([]PainPoint, error) {
	rows, err := s.db.Conn.Query(`
		SELECT id, title, description, status, severity, urgency, department,
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
		       review_interval, review_count,
		       COALESCE(next_review_date, '') AS next_review_date,
		       COALESCE(last_review_date, '') AS last_review_date,
		       last_review_score
		FROM pain_points
		WHERE status != 'deleted'
		  AND next_review_date IS NOT NULL
		  AND next_review_date <= datetime('now')
		  AND review_count < 5
		ORDER BY next_review_date ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("list review due: %w", err)
	}
	defer rows.Close()

	var pains []PainPoint
	for rows.Next() {
		var p PainPoint
		var tagsJSON, linkedJSON string
		if err := rows.Scan(&p.ID, &p.Title, &p.Description, &p.Status,
			&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
			&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt,
			&p.ReviewInterval, &p.ReviewCount,
			&p.NextReviewDate, &p.LastReviewDate, &p.LastReviewScore); err != nil {
			return nil, fmt.Errorf("scan review due: %w", err)
		}
		p.Tags = parseJSONArray(tagsJSON)
		p.LinkedPains = parseJSONArray(linkedJSON)
		pains = append(pains, p)
	}
	if pains == nil {
		pains = []PainPoint{}
	}
	return pains, rows.Err()
}

// UpdateReviewReset resets SM-2 state when a pain is moved out of "resolved".
func (s *Store) UpdateReviewReset(id string, nextReviewDate string) error {
	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Conn.Exec(`
		UPDATE pain_points SET
			review_interval = 1, review_count = 0, next_review_date = ?,
			updated_at = ?
		WHERE id = ?
	`, nextReviewDate, now, id)
	return err
}

// ── 007-daily-notes: Date queries ──

// DateInfo holds pain count and review count for a single date.
type DateInfo struct {
	Date           string `json:"date"`
	PainCount      int    `json:"painCount"`
	ReviewDueCount int    `json:"reviewDueCount"`
}

// GetDates returns all dates that have pain points, with daily counts.
func (s *Store) GetDates() ([]DateInfo, error) {
	rows, err := s.db.Conn.Query(`
		SELECT
			substr(created_at, 1, 10) AS date,
			COUNT(*) AS pain_count,
			SUM(CASE WHEN next_review_date <= datetime('now') AND review_count < 5 THEN 1 ELSE 0 END) AS review_due_count
		FROM pain_points
		WHERE status != 'deleted'
		GROUP BY date
		ORDER BY date DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("get dates: %w", err)
	}
	defer rows.Close()

	var dates []DateInfo
	for rows.Next() {
		var d DateInfo
		if err := rows.Scan(&d.Date, &d.PainCount, &d.ReviewDueCount); err != nil {
			return nil, fmt.Errorf("scan date: %w", err)
		}
		dates = append(dates, d)
	}
	if dates == nil {
		dates = []DateInfo{}
	}
	return dates, rows.Err()
}

// ListByDateRange returns pains created between after (inclusive) and before (exclusive).
func (s *Store) ListByDateRange(before, after string) ([]PainPoint, error) {
	rows, err := s.db.Conn.Query(`
		SELECT id, title, description, status, severity, urgency, department,
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
		       review_interval, review_count,
		       COALESCE(next_review_date, '') AS next_review_date,
		       COALESCE(last_review_date, '') AS last_review_date,
		       last_review_score
		FROM pain_points
		WHERE status != 'deleted'
		  AND created_at >= ? AND created_at < ?
		ORDER BY created_at DESC
	`, after, before)
	if err != nil {
		return nil, fmt.Errorf("list by date range: %w", err)
	}
	defer rows.Close()

	var pains []PainPoint
	for rows.Next() {
		var p PainPoint
		var tagsJSON, linkedJSON string
		if err := rows.Scan(&p.ID, &p.Title, &p.Description, &p.Status,
			&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
			&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt,
			&p.ReviewInterval, &p.ReviewCount,
			&p.NextReviewDate, &p.LastReviewDate, &p.LastReviewScore); err != nil {
			return nil, fmt.Errorf("scan pain range: %w", err)
		}
		p.Tags = parseJSONArray(tagsJSON)
		p.LinkedPains = parseJSONArray(linkedJSON)
		pains = append(pains, p)
	}
	if pains == nil {
		pains = []PainPoint{}
	}
	return pains, rows.Err()
}

// ListByTags returns pain points that have ALL of the given tags (AND logic).
func (s *Store) ListByTags(tags []string) ([]PainPoint, error) {
	if len(tags) == 0 {
		return s.ListByDateRange("9999-12-31", "1970-01-01")
	}

	where := ""
	args := make([]interface{}, len(tags))
	for i, t := range tags {
		if i > 0 {
			where += " AND "
		}
		where += "tags LIKE ?"
		args[i] = "%\"" + t + "\"%"
	}

	query := `SELECT id, title, description, status, severity, urgency, department,
		impact_scope, ice_score, tags, linked_pains, created_at, updated_at,
		review_interval, review_count, next_review_date, last_review_date, last_review_score
		FROM pain_points WHERE ` + where + ` ORDER BY created_at DESC`

	rows, err := s.db.Conn.Query(query, args...)
	if err != nil {
		return nil, fmt.Errorf("list by tags: %w", err)
	}
	defer rows.Close()

	var pains []PainPoint
	for rows.Next() {
		var p PainPoint
		var tagsJSON, linkedJSON string
		if err := rows.Scan(&p.ID, &p.Title, &p.Description, &p.Status,
			&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
			&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt,
			&p.ReviewInterval, &p.ReviewCount,
			&p.NextReviewDate, &p.LastReviewDate, &p.LastReviewScore); err != nil {
			return pains, fmt.Errorf("scan pain: %w", err)
		}
		p.Tags = parseJSONArray(tagsJSON)
		p.LinkedPains = parseJSONArray(linkedJSON)
		pains = append(pains, p)
	}
	if pains == nil {
		pains = []PainPoint{}
	}
	return pains, rows.Err()
}
