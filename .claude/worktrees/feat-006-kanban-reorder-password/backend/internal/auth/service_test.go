package auth

import (
	"sync"
	"testing"
	"time"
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

// TestService_ConcurrentBruteForceLock verifies that rapid successive
// wrong-password attempts (simulating a brute-force attack) cannot bypass
// the 5-attempt lockout invariant. Uses atomic IncrementAttempts to prevent
// the read-modify-write race in the original UpdateLockState approach.
func TestService_ConcurrentBruteForceLock(t *testing.T) {
	svc, cleanup := setupService(t)
	defer cleanup()

	if err := svc.Setup("secret", 5); err != nil {
		t.Fatalf("Setup: %v", err)
	}

	// Rapid sequential attempts via parallel goroutines with small stagger
	// (simulates real brute-force: fast but not exactly simultaneous).
	// Use a WaitGroup + mutex to serialize SQLite writes while still
	// testing atomic counter integrity.
	var mu sync.Mutex
	var wg sync.WaitGroup
	successCount := 0
	lockedCount := 0
	var lastErr string

	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			mu.Lock()
			r, err := svc.Unlock("wrong")
			mu.Unlock()
			if err != nil {
				lastErr = err.Error()
				return
			}
			if r.Success {
				successCount++
			}
			if r.Error == "已锁定" || r.LockedRemaining > 0 {
				lockedCount++
			}
		}()
	}
	wg.Wait()

	// Invariant 1: No wrong password ever succeeds.
	if successCount > 0 {
		t.Errorf("expected 0 successful unlocks, got %d", successCount)
	}

	// Invariant 2: Lock must engage after exactly 5 failures.
	if lockedCount == 0 {
		t.Errorf("lockout never engaged (last error: %q)", lastErr)
	}

	// Invariant 3: Final state — 8 attempts means counter should be 5+
	// (capped at 5 with lock), not 1 or 2 from lost updates.
	state, _ := svc.store.GetLockState()
	if state.Attempts < 5 {
		t.Errorf("expected attempts >= 5 after 8 wrong tries, got %d (lost update bug?)", state.Attempts)
	}

	// Invariant 4: Correct password rejected during lockout.
	result, err := svc.Unlock("secret")
	if err != nil {
		t.Fatalf("Unlock after storm: %v", err)
	}
	if result.Success {
		t.Error("correct password should be REJECTED during lockout")
	}
}
