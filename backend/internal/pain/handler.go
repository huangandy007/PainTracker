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
	g.GET("", h.ListAll)
	g.GET("/search", h.Search)
	g.GET("/:id", h.GetByID)
	g.PATCH("/:id", h.UpdateStatus)
}

// Create handles POST /api/pains — create a new pain point.
func (h *Handler) Create(c echo.Context) error {
	var req CreatePainRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
	}
	resp, err := h.svc.Create(&req)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, ErrTitleRequired) || errors.Is(err, ErrTitleTooLong) || errors.Is(err, ErrDescriptionTooLong) {
			status = http.StatusBadRequest
		}
		return c.JSON(status, map[string]string{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, resp)
}

// TodayCount handles GET /api/pains/today-count.
func (h *Handler) TodayCount(c echo.Context) error {
	resp, err := h.svc.TodayCount()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	return c.JSON(http.StatusOK, resp)
}

// ListAll handles GET /api/pains — return all pain points.
func (h *Handler) ListAll(c echo.Context) error {
	pains, err := h.svc.ListAll()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	return c.JSON(http.StatusOK, pains)
}

// GetByID handles GET /api/pains/:id — return a single pain point.
func (h *Handler) GetByID(c echo.Context) error {
	id := c.Param("id")
	p, err := h.svc.GetByID(id)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	if p == nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "痛点不存在"})
	}
	return c.JSON(http.StatusOK, p)
}

// UpdateStatus handles PATCH /api/pains/:id — partially update a pain point.
func (h *Handler) UpdateStatus(c echo.Context) error {
	id := c.Param("id")
	var body struct {
		Status string `json:"status"`
	}
	if err := c.Bind(&body); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
	}
	if err := h.svc.UpdateStatus(id, body.Status); err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, ErrInvalidStatus) {
			status = http.StatusBadRequest
		} else if errors.Is(err, ErrPainNotFound) {
			status = http.StatusNotFound
		}
		return c.JSON(status, map[string]string{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, map[string]string{"status": body.Status})
}

// Search handles GET /api/pains/search?q= — full-text search.
func (h *Handler) Search(c echo.Context) error {
	q := c.QueryParam("q")
	if q == "" {
		return c.JSON(http.StatusOK, []SearchResult{})
	}
	results, err := h.svc.Search(q)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "搜索失败"})
	}
	return c.JSON(http.StatusOK, results)
}
