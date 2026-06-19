package middleware

import (
	"net/http"
	"strconv"

	"github.com/labstack/echo/v4"

	"paintracker/internal/auth"
)

// RequireUnlock returns middleware that blocks requests when the session
// is not unlocked. F2-F5 routes must use this middleware.
func RequireUnlock(svc *auth.Service) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			status, err := svc.GetStatus()
			if err != nil {
				return c.JSON(http.StatusInternalServerError, map[string]string{
					"error": "无法获取认证状态",
				})
			}

			if !status.HasPassword {
				return c.JSON(http.StatusUnauthorized, map[string]string{
					"error": "未设置密码",
				})
			}

			if status.IsLocked {
				return c.JSON(http.StatusLocked, map[string]string{
					"error":           "应用已锁定",
					"lockedRemaining": strconv.Itoa(status.LockedRemaining),
				})
			}

			// Check if session was explicitly deactivated (auto-lock).
			active, err := svc.IsSessionActive()
			if err != nil {
				return c.JSON(http.StatusInternalServerError, map[string]string{
					"error": "无法获取会话状态",
				})
			}
			if !active {
				return c.JSON(http.StatusUnauthorized, map[string]string{
					"error": "会话已锁定，请重新解锁",
				})
			}

			return next(c)
		}
	}
}
