package db

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

// DB wraps the SQLite connection.
type DB struct {
	Conn *sql.DB
}

// Open opens (or creates) the SQLite database at dbPath and runs auto-migration.
// It ensures the parent directory exists.
func Open(dbPath string) (*DB, error) {
	dir := filepath.Dir(dbPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, fmt.Errorf("create data dir: %w", err)
	}

	conn, err := sql.Open("sqlite", dbPath+"?_journal_mode=WAL&_busy_timeout=5000")
	if err != nil {
		return nil, fmt.Errorf("open sqlite: %w", err)
	}

	if err := conn.Ping(); err != nil {
		return nil, fmt.Errorf("ping sqlite: %w", err)
	}

	db := &DB{Conn: conn}
	if err := db.migrate(); err != nil {
		return nil, fmt.Errorf("migrate: %w", err)
	}

	return db, nil
}

// migrate creates tables if they don't exist and applies schema additions.
func (db *DB) migrate() error {
	query := `
	CREATE TABLE IF NOT EXISTS auth (
		key   TEXT PRIMARY KEY,
		value TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS pain_points (
		id           TEXT PRIMARY KEY,
		title        TEXT NOT NULL,
		description  TEXT NOT NULL DEFAULT '',
		status       TEXT NOT NULL DEFAULT 'recorded',
		severity     TEXT NOT NULL DEFAULT 'medium',
		urgency      TEXT NOT NULL DEFAULT 'this_month',
		department   TEXT NOT NULL DEFAULT '跨部门',
		impact_scope INTEGER NOT NULL DEFAULT 1,
		ice_score    INTEGER NOT NULL DEFAULT 0,
		tags         TEXT NOT NULL DEFAULT '[]',
		linked_pains TEXT NOT NULL DEFAULT '[]',
		created_at   TEXT NOT NULL,
		updated_at   TEXT NOT NULL
	);

	`

	if _, err := db.Conn.Exec(query); err != nil {
		return err
	}

	// 008-tag-management: tags table (idempotent)
	db.Conn.Exec(`CREATE TABLE IF NOT EXISTS tags (
		name        TEXT NOT NULL PRIMARY KEY,
		created_at  TEXT NOT NULL DEFAULT (datetime('now')),
		updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
	)`)

	// 007-daily-notes: SM-2 columns (idempotent — ignored if already present)
	sm2Columns := []string{
		`ALTER TABLE pain_points ADD COLUMN review_interval INTEGER NOT NULL DEFAULT 1`,
		`ALTER TABLE pain_points ADD COLUMN review_count INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE pain_points ADD COLUMN next_review_date TEXT`,
		`ALTER TABLE pain_points ADD COLUMN last_review_date TEXT`,
		`ALTER TABLE pain_points ADD COLUMN last_review_score INTEGER NOT NULL DEFAULT -1`,
	}
	for _, col := range sm2Columns {
		db.Conn.Exec(col) // best-effort; ignore "duplicate column" errors
	}
	// Backfill existing rows: set next_review_date = created_at + 1 day for unset rows
	db.Conn.Exec(`UPDATE pain_points SET next_review_date = datetime(created_at, '+1 day') WHERE next_review_date IS NULL`)

	return nil
}

// Close closes the database connection.
func (db *DB) Close() error {
	return db.Conn.Close()
}
