package auth

// ── Request types ──

// SetupRequest is sent on first-time password creation.
type SetupRequest struct {
	Password    string `json:"password"`
	LockTimeout int    `json:"lockTimeout"` // minutes: 1/3/5/10/30, or 0 for never
}

// UnlockRequest is sent to unlock the application.
type UnlockRequest struct {
	Password string `json:"password"`
}

// ── Response types ──

// StatusResponse reports the current auth state to the frontend.
type StatusResponse struct {
	HasPassword     bool `json:"hasPassword"`
	IsLocked        bool `json:"isLocked"`
	LockedRemaining int  `json:"lockedRemaining"` // seconds, 0 if not locked
	LockTimeout     int  `json:"lockTimeout"`     // minutes, 0 = never
}

// UnlockResponse is returned after an unlock attempt.
type UnlockResponse struct {
	Success         bool   `json:"success"`
	Error           string `json:"error,omitempty"`
	AttemptsLeft    int    `json:"attemptsLeft"`
	LockedRemaining int    `json:"lockedRemaining"` // seconds, 0 if not locked
}

// ChangePasswordRequest is sent to change the login password.
type ChangePasswordRequest struct {
	CurrentPassword string `json:"currentPassword"`
	NewPassword     string `json:"newPassword"`
}

// ── Internal key constants for the auth key-value store ──

const (
	keyPasswordHash  = "password_hash"
	keyLockTimeout   = "lock_timeout"
	keyLockAttempts  = "lock_attempts"
	keyLockedUntil   = "locked_until"
	keySessionActive = "session_active"
)
