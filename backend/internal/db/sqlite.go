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

// migrate creates tables if they don't exist.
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

	CREATE VIRTUAL TABLE IF NOT EXISTS pain_points_fts USING fts5(
		title, description, tags,
		content='pain_points',
		content_rowid='rowid'
	);

	-- FTS auto-sync triggers (plan §4.3)
	CREATE TRIGGER IF NOT EXISTS pain_points_ai AFTER INSERT ON pain_points BEGIN
		INSERT INTO pain_points_fts(rowid, title, description, tags)
		VALUES (new.rowid, new.title, new.description, new.tags);
	END;

	CREATE TRIGGER IF NOT EXISTS pain_points_ad AFTER DELETE ON pain_points BEGIN
		INSERT INTO pain_points_fts(pain_points_fts, rowid, title, description, tags)
		VALUES ('delete', old.rowid, old.title, old.description, old.tags);
	END;

	CREATE TRIGGER IF NOT EXISTS pain_points_au AFTER UPDATE ON pain_points BEGIN
		UPDATE pain_points_fts
		SET title = new.title, description = new.description, tags = new.tags
		WHERE rowid = old.rowid;
	END;
	`
	_, err := db.Conn.Exec(query)
	return err
}

// Close closes the database connection.
func (db *DB) Close() error {
	return db.Conn.Close()
}
