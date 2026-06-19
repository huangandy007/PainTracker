package auth

import (
	"testing"
	"time"

	"paintracker/internal/db"
)

func setupService(t *testing.T) (*Service, func()) {
	t.Helper()
	database, dbCleanup := setupTestDB(t)
	store := NewStore(database)
	svc := NewService(store)
	cleanup := func() {
		dbCleanup()
	}
	return svc, cleanup
}

func TestService_SetupSuccess(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	err := svc.Setup("test1234", 5)
	if err != nil {
		t.Fatalf("Setup: %v", err)
	}

	// Cannot set twice.
	err = svc.Setup("another", 5)
	if err == nil {
		t.Error("expected error on second setup")
	}
}

func TestService_SetupPasswordTooShort(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	err := svc.Setup("ab", 5)
	if err == nil {
		t.Error("expected error for short password")
	}
}

func TestService_SetupPasswordOnlySpaces(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	err := svc.Setup("   ", 5)
	if err == nil {
		t.Error("expected error for spaces-only password")
	}
}

func TestService_UnlockCorrectPassword(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("mypassword", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	result, err := svc.Unlock("mypassword")
	if err != nil {
		t.Fatalf("Unlock: %v", err)
	}
	if !result.Success {
		t.Errorf("expected success, got error: %s", result.Error)
	}
}

func TestService_UnlockWrongPassword(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("correct", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	result, err := svc.Unlock("wrong")
	if err != nil {
		t.Fatalf("Unlock: %v", err)
	}
	if result.Success {
		t.Error("expected failure for wrong password")
	}
	if result.AttemptsLeft != 4 {
		t.Errorf("expected 4 attempts left, got %d", result.AttemptsLeft)
	}
}

func TestService_UnlockBruteForceLockout(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("secret", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	// 5 wrong attempts.
	for i := 0; i < 5; i++ {
		result, err := svc.Unlock("wrong")
		if err != nil {
			t.Fatalf("Unlock attempt %d: %v", i+1, err)
		}
		if i == 4 {
			// Last attempt should trigger lock.
			if result.Error != "已锁定" {
				t.Errorf("attempt %d: expected locked error, got %s", i+1, result.Error)
			}
			if result.LockedRemaining <= 0 {
				t.Errorf("expected positive remaining, got %d", result.LockedRemaining)
			}
		}
	}

	// Correct password during lock should be rejected.
	result, err := svc.Unlock("secret")
	if err != nil {
		t.Fatalf("Unlock during lock: %v", err)
	}
	if result.Success {
		t.Error("expected correct password to be rejected during lockout")
	}
}

func TestService_GetStatus(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	// No password set.
	status, err := svc.GetStatus()
	if err != nil {
		t.Fatalf("GetStatus: %v", err)
	}
	if status.HasPassword {
		t.Error("expected HasPassword=false initially")
	}

	// After setup.
	if err := svc.Setup("test1234", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}
	status, err = svc.GetStatus()
	if err != nil {
		t.Fatalf("GetStatus: %v", err)
	}
	if !status.HasPassword {
		t.Error("expected HasPassword=true after setup")
	}
	if status.IsLocked {
		t.Error("expected IsLocked=false after setup")
	}
}

func TestService_Lock(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("test1234", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	if err := svc.Lock(); err != nil {
		t.Fatalf("Lock: %v", err)
	}

	status, err := svc.GetStatus()
	if err != nil {
		t.Fatalf("GetStatus: %v", err)
	}
	if !status.IsLocked {
		t.Error("expected IsLocked=true after Lock()")
	}
}

func TestService_LockExpiredByTime(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("test1234", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	// Simulate an expired lock (lockedUntil in the past).
	store := svc.store
	store.UpdateLockState(0, time.Now().Add(-10*time.Second))

	// Unlock with correct password should succeed (lock expired).
	result, err := svc.Unlock("test1234")
	if err != nil {
		t.Fatalf("Unlock: %v", err)
	}
	if !result.Success {
		t.Errorf("expected success after lock expiry, got: %s", result.Error)
	}
}
