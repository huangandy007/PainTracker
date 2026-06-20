package auth

import (
	"errors"
	"fmt"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

const (
	bcryptCost          = 10
	maxAttempts         = 5
	bruteForceLockSecs  = 60
	minPasswordLen      = 4
	maxPasswordLen      = 128
)

// Service handles authentication business logic.
type Service struct {
	store *Store
}

// NewService creates a new auth Service.
func NewService(store *Store) *Service {
	return &Service{store: store}
}

// ── Setup ──

// Setup validates and stores a new password. Returns error if password
// already exists.
func (s *Service) Setup(password string, lockTimeout int) error {
	// Check password already set.
	existing, err := s.store.GetPasswordHash()
	if err != nil {
		return fmt.Errorf("check existing: %w", err)
	}
	if existing != "" {
		return errors.New("密码已设置")
	}

	// Validate password.
	password = strings.TrimSpace(password)
	if len(password) < minPasswordLen {
		return fmt.Errorf("密码至少 %d 位", minPasswordLen)
	}
	if len(password) > maxPasswordLen {
		password = password[:maxPasswordLen]
	}

	// Hash password.
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcryptCost)
	if err != nil {
		return fmt.Errorf("hash password: %w", err)
	}

	return s.store.SetPasswordHash(string(hash), lockTimeout)
}

// ── Unlock ──

// UnlockResult is the outcome of an unlock attempt.
type UnlockResult struct {
	Success         bool
	Error           string
	AttemptsLeft    int
	LockedRemaining int
}

// Unlock verifies a password and updates the lock state machine.
func (s *Service) Unlock(password string) (*UnlockResult, error) {
	// Load current state.
	hash, err := s.store.GetPasswordHash()
	if err != nil {
		return nil, fmt.Errorf("get hash: %w", err)
	}
	if hash == "" {
		return &UnlockResult{Success: false, Error: "密码未设置"}, nil
	}

	state, err := s.store.GetLockState()
	if err != nil {
		return nil, fmt.Errorf("get lock state: %w", err)
	}

	// Check if currently locked.
	if !state.LockedUntil.IsZero() && time.Now().Before(state.LockedUntil) {
		remaining := int(time.Until(state.LockedUntil).Seconds())
		if remaining < 0 {
			remaining = 0
		}
		return &UnlockResult{
			Success:         false,
			Error:           "已锁定",
			AttemptsLeft:    0,
			LockedRemaining: remaining,
		}, nil
	}

	// Note: expired lock counter persists (acceptable for single-user local tool).
	// Compare password.
	err = bcrypt.CompareHashAndPassword([]byte(hash), []byte(strings.TrimSpace(password)))
	if err != nil {
		// Wrong password — atomically increment + check threshold.
		count, lockedAt, incErr := s.store.IncrementAttempts()
		if incErr != nil {
			return nil, fmt.Errorf("increment attempts: %w", incErr)
		}

		attemptsLeft := maxAttempts - count
		if attemptsLeft < 0 {
			attemptsLeft = 0
		}

		errMsg := "密码错误"
		lockedRemaining := 0
		if !lockedAt.IsZero() {
			errMsg = "已锁定"
			lockedRemaining = int(time.Until(lockedAt).Seconds())
			if lockedRemaining < 0 {
				lockedRemaining = 0
			}
			attemptsLeft = 0
		}

		return &UnlockResult{
			Success:         false,
			Error:           errMsg,
			AttemptsLeft:    attemptsLeft,
			LockedRemaining: lockedRemaining,
		}, nil
	}

	// Correct password — reset lock state and activate session.
	if err := s.store.UpdateLockState(0, time.Time{}); err != nil {
		return nil, fmt.Errorf("reset lock state: %w", err)
	}
	if err := s.store.SetSessionActive(true); err != nil {
		return nil, fmt.Errorf("activate session: %w", err)
	}

	return &UnlockResult{Success: true}, nil
}

// ── Status ──

// GetStatus returns the current auth status.
func (s *Service) GetStatus() (*StatusResponse, error) {
	hash, err := s.store.GetPasswordHash()
	if err != nil {
		return nil, fmt.Errorf("get hash: %w", err)
	}

	lockTimeout, err := s.store.GetLockTimeout()
	if err != nil {
		return nil, fmt.Errorf("get lock timeout: %w", err)
	}

	resp := &StatusResponse{HasPassword: hash != "", LockTimeout: lockTimeout}
	if !resp.HasPassword {
		return resp, nil
	}

	state, err := s.store.GetLockState()
	if err != nil {
		return nil, fmt.Errorf("get lock state: %w", err)
	}

	// Check brute-force lock (future lockedUntil).
	if !state.LockedUntil.IsZero() && time.Now().Before(state.LockedUntil) {
		resp.IsLocked = true
		resp.LockedRemaining = int(time.Until(state.LockedUntil).Seconds())
	}

	// Also check session state (manual lock via Lock() or auto-lock).
	if !resp.IsLocked {
		active, err := s.store.IsSessionActive()
		if err != nil {
			return nil, fmt.Errorf("check session active: %w", err)
		}
		resp.IsLocked = !active
	}

	return resp, nil
}

// ── Lock ──

// ── Change Password ──

// ChangePassword validates the current password, then updates to newPassword.
func (s *Service) ChangePassword(currentPassword, newPassword string) error {
	hash, err := s.store.GetPasswordHash()
	if err != nil {
		return fmt.Errorf("get hash: %w", err)
	}
	if hash == "" {
		return errors.New("密码未设置")
	}

	// Verify current password.
	err = bcrypt.CompareHashAndPassword([]byte(hash), []byte(strings.TrimSpace(currentPassword)))
	if err != nil {
		return errors.New("当前密码错误")
	}

	// Validate new password.
	newPassword = strings.TrimSpace(newPassword)
	if len(newPassword) < minPasswordLen {
		return fmt.Errorf("新密码至少 %d 位", minPasswordLen)
	}
	if len(newPassword) > maxPasswordLen {
		newPassword = newPassword[:maxPasswordLen]
	}

	// Hash new password.
	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcryptCost)
	if err != nil {
		return fmt.Errorf("hash new password: %w", err)
	}

	// Atomically update: set new hash + reset lock attempts.
	return s.store.UpdatePasswordHash(string(newHash))
}

// IsSessionActive returns true if the current session is unlocked.
func (s *Service) IsSessionActive() (bool, error) {
	return s.store.IsSessionActive()
}

// Lock manually locks the application (auto-lock or user-initiated).
func (s *Service) Lock() error {
	if err := s.store.SetSessionActive(false); err != nil {
		return fmt.Errorf("deactivate session: %w", err)
	}
	return s.store.UpdateLockState(0, time.Now())
}
