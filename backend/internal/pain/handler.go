package pain

import (
	"errors"
	"net/http"

	"github.com/labstack/echo/v4"
)

// Handler holds HTTP handlers for pain endpoints.
type Handler struct {
	svc *Service
}

// NewHandler creates a new pain Handler.
func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes registers pain routes on the given Echo group.
func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.POST("", h.Create)
	g.GET("/today-count", h.TodayCount)
}

// Create handles POST /api/pains — create a new pain point.
func (h *Handler) Create(c echo.Context) error {
	var req CreatePainRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "请求格式错误",
		})
	}

	resp, err := h.svc.Create(&req)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, ErrTitleRequired) || errors.Is(err, ErrTitleTooLong) || errors.Is(err, ErrDescriptionTooLong) {
			status = http.StatusBadRequest
		}
		return c.JSON(status, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, resp)
}

// TodayCount handles GET /api/pains/today-count — return today's max sequence number.
func (h *Handler) TodayCount(c echo.Context) error {
	resp, err := h.svc.TodayCount()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "查询失败",
		})
	}
	return c.JSON(http.StatusOK, resp)
}
