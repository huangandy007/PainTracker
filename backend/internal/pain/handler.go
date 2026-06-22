package pain

import (
	"errors"
	"net/http"
	"strings"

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
	g.GET("/dates", h.Dates)
	g.GET("/review-due", h.ReviewDue)
	g.GET("/search", h.Search)
	g.GET("/:id", h.GetByID)
	g.POST("/:id/review", h.SubmitReview)
	g.PATCH("/:id", h.UpdateStatus)
	g.GET("", h.ListAll)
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

// ListAll handles GET /api/pains — return all pain points (optionally filtered by date range).
func (h *Handler) ListAll(c echo.Context) error {
	tagsParam := c.QueryParam("tags")
	before := c.QueryParam("before")
	after := c.QueryParam("after")

	var pains []PainPoint
	var err error
	if tagsParam != "" {
		tags := splitComma(tagsParam)
		pains, err = h.svc.ListByTags(tags)
	} else if before != "" || after != "" {
		pains, err = h.svc.ListByDateRange(before, after)
	} else {
		pains, err = h.svc.ListAll()
	}
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	return c.JSON(http.StatusOK, pains)
}

// Dates handles GET /api/pains/dates — return heatmap date list with counts.
func (h *Handler) Dates(c echo.Context) error {
	dates, err := h.svc.Dates()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	return c.JSON(http.StatusOK, map[string]interface{}{"dates": dates})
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
// F3 sends {status}; F5 sends full PatchPainRequest.
func (h *Handler) UpdateStatus(c echo.Context) error {
	id := c.Param("id")
	var patch PatchPainRequest
	if err := c.Bind(&patch); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
	}

	// If only status is provided (F3 drag), use simple path.
	if patch.Status != nil && patch.Title == nil && patch.Department == nil {
		if err := h.svc.UpdateStatus(id, *patch.Status); err != nil {
			status := http.StatusInternalServerError
			if errors.Is(err, ErrInvalidStatus) {
				status = http.StatusBadRequest
			} else if errors.Is(err, ErrPainNotFound) {
				status = http.StatusNotFound
			}
			return c.JSON(status, map[string]string{"error": err.Error()})
		}
		return c.JSON(http.StatusOK, map[string]string{"status": *patch.Status})
	}

	// Full partial update (F5).
	if err := h.svc.UpdatePain(id, &patch); err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, ErrTitleRequired) || errors.Is(err, ErrTitleTooLong) ||
			errors.Is(err, ErrDescriptionTooLong) || errors.Is(err, ErrInvalidStatus) {
			status = http.StatusBadRequest
		} else if errors.Is(err, ErrPainNotFound) {
			status = http.StatusNotFound
		}
		return c.JSON(status, map[string]string{"error": err.Error()})
	}

	// Return updated pain.
	p, _ := h.svc.GetByID(id)
	if p != nil {
		return c.JSON(http.StatusOK, p)
	}
	return c.JSON(http.StatusOK, map[string]string{"id": id})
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

// ReviewDue handles GET /api/pains/review-due — list pains due for SM-2 review.
func (h *Handler) ReviewDue(c echo.Context) error {
	pains, err := h.svc.ReviewDue()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": "查询失败"})
	}
	return c.JSON(http.StatusOK, ReviewDueResponse{Pains: pains})
}

// SubmitReview handles POST /api/pains/:id/review — record SM-2 review score.
func (h *Handler) SubmitReview(c echo.Context) error {
	id := c.Param("id")
	var req struct {
		Score int `json:"score"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
	}
	if req.Score < 0 || req.Score > 2 {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的评分（0/1/2）"})
	}
	resp, err := h.svc.SubmitReview(id, req.Score)
	if err != nil {
		status := http.StatusInternalServerError
		if err.Error() == "无效的评分" || err.Error() == "请求格式错误" {
			status = http.StatusBadRequest
		} else if errors.Is(err, ErrPainNotFound) {
			status = http.StatusNotFound
		}
		return c.JSON(status, map[string]string{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, resp)
}

// splitComma splits a comma-separated string, trimming whitespace.
func splitComma(s string) []string {
	parts := strings.Split(s, ",")
	result := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			result = append(result, p)
		}
	}
	return result
}
