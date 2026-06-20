package auth

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

// Handler holds HTTP handlers for auth endpoints.
type Handler struct {
	svc *Service
}

// NewHandler creates a new auth Handler.
func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes registers all auth routes on the given Echo group.
func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("/status", h.GetStatus)
	g.POST("/setup", h.Setup)
	g.POST("/unlock", h.Unlock)
	g.POST("/lock", h.Lock)
	g.POST("/change-password", h.ChangePassword)
}

// GetStatus returns the current auth state.
// GET /api/auth/status
func (h *Handler) GetStatus(c echo.Context) error {
	status, err := h.svc.GetStatus()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "获取状态失败",
		})
	}
	return c.JSON(http.StatusOK, status)
}

// Setup handles first-time password creation.
// POST /api/auth/setup
func (h *Handler) Setup(c echo.Context) error {
	var req SetupRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "请求格式错误",
		})
	}

	if err := h.svc.Setup(req.Password, req.LockTimeout); err != nil {
		status := http.StatusBadRequest
		if err.Error() == "密码已设置" {
			status = http.StatusConflict
		}
		return c.JSON(status, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, map[string]bool{"success": true})
}

// Unlock verifies the password and returns lock state.
// POST /api/auth/unlock
func (h *Handler) Unlock(c echo.Context) error {
	var req UnlockRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "请求格式错误",
		})
	}

	result, err := h.svc.Unlock(req.Password)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "验证失败",
		})
	}

	if result.Success {
		return c.JSON(http.StatusOK, &UnlockResponse{
			Success: true,
		})
	}

	status := http.StatusUnauthorized
	if result.Error == "已锁定" {
		status = http.StatusLocked // 423
	}

	return c.JSON(status, &UnlockResponse{
		Success:         false,
		Error:           result.Error,
		AttemptsLeft:    result.AttemptsLeft,
		LockedRemaining: result.LockedRemaining,
	})
}

// ChangePassword verifies current password and sets a new one.
// POST /api/auth/change-password
func (h *Handler) ChangePassword(c echo.Context) error {
	var req ChangePasswordRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "请求格式错误",
		})
	}

	if err := h.svc.ChangePassword(req.CurrentPassword, req.NewPassword); err != nil {
		status := http.StatusBadRequest
		errMsg := err.Error()
		if errMsg == "密码未设置" {
			status = http.StatusUnauthorized
		}
		return c.JSON(status, map[string]string{
			"error": errMsg,
		})
	}

	return c.JSON(http.StatusOK, map[string]bool{"success": true})
}

// Lock manually locks the application.
// POST /api/auth/lock
func (h *Handler) Lock(c echo.Context) error {
	if err := h.svc.Lock(); err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "锁定失败",
		})
	}
	return c.JSON(http.StatusOK, map[string]bool{"success": true})
}
