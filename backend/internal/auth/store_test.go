package auth

import (
	"os"
	"path/filepath"
	"testing"
	"time"

	"paintracker/internal/db"
)

func setupTestDB(t *testing.T) (*db.DB, func()) {
	t.Helper()
	tmpDir := t.TempDir()
	dbPath := filepath.Join(tmpDir, "test.db")

	database, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("open test db: %v", err)
	}

	cleanup := func() {
		database.Close()
		os.Remove(dbPath)
	}
	return database, cleanup
}

func TestStore_SetAndGetPasswordHash(t *testing.T) {
	database, cleanup := setupTestDB(t)
	defer cleanup()

	store := NewStore(database)

	// Initially no password.
	hash, err := store.GetPasswordHash()
	if err != nil {
		t.Fatalf("GetPasswordHash: %v", err)
	}
	if hash != "" {
		t.Errorf("expected empty hash, got %q", hash)
	}

	// Set password.
	err = store.SetPasswordHash("$2a$10$hashedvalue", 5)
	if err != nil {
		t.Fatalf("SetPasswordHash: %v", err)
	}

	// Read back.
	hash, err = store.GetPasswordHash()
	if err != nil {
		t.Fatalf("GetPasswordHash after set: %v", err)
	}
	if hash != "$2a$10$hashedvalue" {
		t.Errorf("expected hash, got %q", hash)
	}

	// Lock timeout should be persisted.
	timeout, err := store.GetLockTimeout()
	if err != nil {
		t.Fatalf("GetLockTimeout: %v", err)
	}
	if timeout != 5 {
		t.Errorf("expected timeout 5, got %d", timeout)
	}
}

func TestStore_LockState(t *testing.T) {
	database, cleanup := setupTestDB(t)
	defer cleanup()

	store := NewStore(database)

	// Initial state: no lock.
	state, err := store.GetLockState()
	if err != nil {
		t.Fatalf("GetLockState: %v", err)
	}
	if state.Attempts != 0 {
		t.Errorf("expected 0 attempts, got %d", state.Attempts)
	}
	if !state.LockedUntil.IsZero() {
		t.Errorf("expected zero LockedUntil, got %v", state.LockedUntil)
	}

	// Update lock state.
	lockedUntil := time.Now().Add(60 * time.Second).Truncate(time.Second)
	err = store.UpdateLockState(5, lockedUntil)
	if err != nil {
		t.Fatalf("UpdateLockState: %v", err)
	}

	// Read back.
	state, err = store.GetLockState()
	if err != nil {
		t.Fatalf("GetLockState after update: %v", err)
	}
	if state.Attempts != 5 {
		t.Errorf("expected 5 attempts, got %d", state.Attempts)
	}
	if !state.LockedUntil.Equal(lockedUntil) {
		t.Errorf("expected lockedUntil %v, got %v", lockedUntil, state.LockedUntil)
	}
}

func TestStore_SetPasswordHashResetsLockState(t *testing.T) {
	database, cleanup := setupTestDB(t)
	defer cleanup()

	store := NewStore(database)

	// Set up a locked state.
	err := store.UpdateLockState(5, time.Now().Add(60*time.Second))
	if err != nil {
		t.Fatalf("UpdateLockState: %v", err)
	}

	// Setting a new password should reset lock.
	err = store.SetPasswordHash("$2a$10$newhash", 10)
	if err != nil {
		t.Fatalf("SetPasswordHash: %v", err)
	}

	state, err := store.GetLockState()
	if err != nil {
		t.Fatalf("GetLockState: %v", err)
	}
	if state.Attempts != 0 {
		t.Errorf("expected attempts reset to 0, got %d", state.Attempts)
	}
	if !state.LockedUntil.IsZero() {
		t.Errorf("expected LockedUntil reset to zero, got %v", state.LockedUntil)
	}
}
