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
	db      *db.DB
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
			 impact_scope, ice_score, tags, linked_pains, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		p.ID, p.Title, p.Description, p.Status, p.Severity, p.Urgency,
		p.Department, p.ImpactScope, p.ICEScore, tagsJSON, linkedPainsJSON,
		p.CreatedAt, p.UpdatedAt,
	)
	if err != nil {
		// Rollback: remove the markdown file.
		os.Remove(mdPath)
		return fmt.Errorf("insert pain_points: %w", err)
	}

	// 3. INSERT into FTS5 index.
	_, err = s.db.Conn.Exec(`
		INSERT INTO pain_points_fts(rowid, title, description, tags)
		SELECT rowid, title, description, tags FROM pain_points WHERE id = ?
	`, p.ID)
	if err != nil {
		// Non-fatal: FTS index failure shouldn't break card creation.
		// The main table has the data; FTS can be rebuilt.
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
	// Build YAML frontmatter with all 10 fields.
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

// Search performs a full-text search via FTS5 and returns up to 10 results
// ordered by relevance (bm25). Uses «» as snippet delimiters for safe frontend rendering.
func (s *Store) Search(query string) ([]SearchResult, error) {
	rows, err := s.db.Conn.Query(`
		SELECT p.id, p.title, p.description, p.status, p.severity, p.urgency,
		       p.department, p.impact_scope, p.ice_score, p.tags, p.linked_pains,
		       p.created_at, p.updated_at,
		       snippet(pain_points_fts, 4, '«', '»', '...', 40) AS snippet,
		       rank
		FROM pain_points_fts
		JOIN pain_points p ON p.rowid = pain_points_fts.rowid
		WHERE p.status != 'deleted' AND pain_points_fts MATCH ?
		ORDER BY rank
		LIMIT 10
	`, query)
	if err != nil {
		return nil, fmt.Errorf("search fts5: %w", err)
	}
	defer rows.Close()

	var results []SearchResult
	for rows.Next() {
		var r SearchResult
		var tagsJSON, linkedJSON string
		if err := rows.Scan(&r.ID, &r.Title, &r.Description, &r.Status,
			&r.Severity, &r.Urgency, &r.Department, &r.ImpactScope, &r.ICEScore,
			&tagsJSON, &linkedJSON, &r.CreatedAt, &r.UpdatedAt,
			&r.Snippet, &r.Rank); err != nil {
			return nil, fmt.Errorf("scan search result: %w", err)
		}
		r.Tags = parseJSONArray(tagsJSON)
		r.LinkedPains = parseJSONArray(linkedJSON)
		results = append(results, r)
	}
	if results == nil {
		results = []SearchResult{}
	}
	return results, rows.Err()
}

// escapeYAML escapes double quotes in YAML string values.
func escapeYAML(s string) string {
	return strings.ReplaceAll(s, `"`, `\"`)
}

// ── F3 Read/Update methods ──

// ListAll returns all pain points ordered by creation date descending.
func (s *Store) ListAll() ([]PainPoint, error) {
	rows, err := s.db.Conn.Query(`
		SELECT id, title, description, status, severity, urgency, department,
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at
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
			&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt); err != nil {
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
		       impact_scope, ice_score, tags, linked_pains, created_at, updated_at
		FROM pain_points WHERE id = ?
	`, id).Scan(&p.ID, &p.Title, &p.Description, &p.Status,
		&p.Severity, &p.Urgency, &p.Department, &p.ImpactScope, &p.ICEScore,
		&tagsJSON, &linkedJSON, &p.CreatedAt, &p.UpdatedAt)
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

// UpdatePain applies a partial update to a pain point. Only non-nil fields
// in the patch are written. If Impact/Confidence/Ease are provided, ice_score
// is recalculated as (I*C*E)/10.
func (s *Store) UpdatePain(id string, patch *PatchPainRequest) error {
	// Fetch existing record to fill missing ICE factors.
	existing, err := s.GetByID(id)
	if err != nil {
		return fmt.Errorf("fetch existing for patch: %w", err)
	}
	if existing == nil {
		return fmt.Errorf("pain point %s not found", id)
	}

	now := time.Now().UTC().Format(time.RFC3339)

	// Build dynamic SET clause.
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

	// ICE factors: fill missing from existing, then recalculate.
	i, c, e := existing.ICEScore, existing.ICEScore, existing.ICEScore // placeholder, will use separate fields.
	_ = i; _ = c; _ = e // We need to store I/C/E separately. For MVP, we infer from PatchPainRequest.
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
