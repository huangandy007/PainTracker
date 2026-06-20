package auth

import (
	"database/sql"
	"fmt"
	"strconv"
	"time"

	"paintracker/internal/db"
)

// Store provides persistence for auth data using the key-value auth table.
type Store struct {
	db *db.DB
}

// NewStore creates a new auth Store.
func NewStore(database *db.DB) *Store {
	return &Store{db: database}
}

// ── Password hash ──

// GetPasswordHash returns the stored bcrypt password hash.
// Returns empty string if no password has been set.
func (s *Store) GetPasswordHash() (string, error) {
	return s.getKV(keyPasswordHash)
}

// SetPasswordHash stores the bcrypt hash and lock timeout.
func (s *Store) SetPasswordHash(hash string, lockTimeout int) error {
	tx, err := s.db.Conn.Begin()
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback()

	if err := s.setKVTx(tx, keyPasswordHash, hash); err != nil {
		return err
	}
	if err := s.setKVTx(tx, keyLockTimeout, strconv.Itoa(lockTimeout)); err != nil {
		return err
	}
	// Reset lock state on new password + activate session.
	if err := s.setKVTx(tx, keyLockAttempts, "0"); err != nil {
		return err
	}
	if err := s.setKVTx(tx, keyLockedUntil, ""); err != nil {
		return err
	}
	if err := s.setKVTx(tx, keySessionActive, "1"); err != nil {
		return err
	}

	return tx.Commit()
}

// ── Lock state ──

// LockState holds the brute-force lock state.
type LockState struct {
	Attempts    int
	LockedUntil time.Time // zero time if not locked
}

// GetLockState returns the current lock state.
func (s *Store) GetLockState() (*LockState, error) {
	attemptsStr, err := s.getKV(keyLockAttempts)
	if err != nil {
		return nil, err
	}
	lockedUntilStr, err := s.getKV(keyLockedUntil)
	if err != nil {
		return nil, err
	}

	state := &LockState{}
	if attemptsStr != "" {
		state.Attempts, _ = strconv.Atoi(attemptsStr)
	}
	if lockedUntilStr != "" {
		unix, _ := strconv.ParseInt(lockedUntilStr, 10, 64)
		state.LockedUntil = time.Unix(unix, 0)
	}
	return state, nil
}

// UpdateLockState writes the lock state to the database.
func (s *Store) UpdateLockState(attempts int, lockedUntil time.Time) error {
	tx, err := s.db.Conn.Begin()
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback()

	if err := s.setKVTx(tx, keyLockAttempts, strconv.Itoa(attempts)); err != nil {
		return err
	}
	lockedUntilStr := ""
	if !lockedUntil.IsZero() {
		lockedUntilStr = strconv.FormatInt(lockedUntil.Unix(), 10)
	}
	if err := s.setKVTx(tx, keyLockedUntil, lockedUntilStr); err != nil {
		return err
	}

	return tx.Commit()
}

// GetLockTimeout returns the configured auto-lock timeout in minutes.
func (s *Store) GetLockTimeout() (int, error) {
	val, err := s.getKV(keyLockTimeout)
	if err != nil {
		return 0, err
	}
	if val == "" {
		return 5, nil // default 5 minutes
	}
	return strconv.Atoi(val)
}

// IncrementAttempts atomically increments the brute-force attempt counter.
// Uses a single INSERT-ON-CONFLICT-UPDATE to avoid read-modify-write races.
// If the count reaches maxAttempts (5), locked_until is set to now+60s.
// Returns (newCount, lockedAt) — lockedAt is zero time if lock not triggered.
func (s *Store) IncrementAttempts() (count int, lockedAt time.Time, err error) {
	// Atomically increment (or insert if first time).
	_, err = s.db.Conn.Exec(
		`INSERT INTO auth (key, value) VALUES (?, '1')
		 ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1`,
		keyLockAttempts,
	)
	if err != nil {
		return 0, time.Time{}, fmt.Errorf("increment attempts: %w", err)
	}

	// Read back the new count.
	var countStr string
	err = s.db.Conn.QueryRow("SELECT value FROM auth WHERE key = ?", keyLockAttempts).Scan(&countStr)
	if err != nil {
		return 0, time.Time{}, fmt.Errorf("read attempts: %w", err)
	}
	count, _ = strconv.Atoi(countStr)

	if count >= 5 {
		lockedAt = time.Now().Add(60 * time.Second)
		s.setKV(keyLockedUntil, strconv.FormatInt(lockedAt.Unix(), 10))
	}

	return count, lockedAt, nil
}

// ── Session state ──

// IsSessionActive returns true if the current session is unlocked.
func (s *Store) IsSessionActive() (bool, error) {
	val, err := s.getKV(keySessionActive)
	if err != nil {
		return false, err
	}
	return val == "1", nil
}

// UpdatePasswordHash atomically replaces the password hash and resets lock state
// (but preserves session — user stays logged in after changing password).
func (s *Store) UpdatePasswordHash(hash string) error {
	tx, err := s.db.Conn.Begin()
	if err != nil {
		return fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback()

	if err := s.setKVTx(tx, keyPasswordHash, hash); err != nil {
		return err
	}
	// Reset brute-force counter (successful password change clears lock state).
	if err := s.setKVTx(tx, keyLockAttempts, "0"); err != nil {
		return err
	}
	if err := s.setKVTx(tx, keyLockedUntil, ""); err != nil {
		return err
	}
	// Preserve session_active — user stays logged in.

	return tx.Commit()
}

// SetSessionActive sets the session unlocked state.
func (s *Store) SetSessionActive(active bool) error {
	val := "0"
	if active {
		val = "1"
	}
	return s.setKV(keySessionActive, val)
}

// ── Key-value helpers ──

func (s *Store) getKV(key string) (string, error) {
	var val sql.NullString
	err := s.db.Conn.QueryRow("SELECT value FROM auth WHERE key = ?", key).Scan(&val)
	if err == sql.ErrNoRows {
		return "", nil
	}
	if err != nil {
		return "", fmt.Errorf("get %s: %w", key, err)
	}
	if !val.Valid {
		return "", nil
	}
	return val.String, nil
}

func (s *Store) setKV(key, value string) error {
	_, err := s.db.Conn.Exec(
		"INSERT INTO auth (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
		key, value,
	)
	return err
}

func (s *Store) setKVTx(tx *sql.Tx, key, value string) error {
	_, err := tx.Exec(
		"INSERT INTO auth (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
		key, value,
	)
	return err
}
