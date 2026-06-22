package tag

import (
	"net/http"
	"net/url"

	"github.com/labstack/echo/v4"
)

// Handler exposes tag HTTP endpoints.
type Handler struct {
	service *Service
}

// NewHandler creates a new tag Handler.
func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes registers all tag routes on the given Echo group.
func (h *Handler) RegisterRoutes(g *echo.Group) {
	g.GET("/tags", h.ListTags)
	g.POST("/tags", h.CreateTag)
	g.PUT("/tags/:name/rename", h.RenameTag)
	g.PUT("/tags/:name/merge", h.MergeTag)
	g.DELETE("/tags/:name", h.DeleteTag)
}

// ListTags returns all tags as a hierarchical tree with pain counts.
// GET /api/tags
func (h *Handler) ListTags(c echo.Context) error {
	resp, err := h.service.GetTagTree()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": "加载标签列表失败",
		})
	}
	return c.JSON(http.StatusOK, resp)
}

// CreateTag creates a new tag.
// POST /api/tags
func (h *Handler) CreateTag(c echo.Context) error {
	var req CreateTagRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "无效的请求格式",
		})
	}

	resp, err := h.service.CreateTag(req.Name)
	if err != nil {
		code := http.StatusInternalServerError
		errMsg := err.Error()
		// Map known validation errors to 400/409
		if errMsg == "标签必须以 # 开头" ||
			errMsg == "标签名不能包含空格" ||
			errMsg == "标签名不能为空" ||
			errMsg == "标签名至少需要 # 后面有一个字符" ||
			errMsg == "标签名不能以 / 结尾" ||
			errMsg == "标签名不能超过 100 个字符" ||
			errMsg == "标签名只能包含中文、字母、数字、/、_、-、." {
			code = http.StatusBadRequest
		} else if errMsg == "标签已存在" {
			code = http.StatusConflict
		}
		return c.JSON(code, map[string]string{"error": errMsg})
	}

	return c.JSON(http.StatusCreated, resp)
}

// RenameTag renames a tag and cascades to all associated pains.
// PUT /api/tags/:name/rename
func (h *Handler) RenameTag(c echo.Context) error {
	oldName, err := url.PathUnescape(c.Param("name"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的标签名"})
	}

	var req RenameTagRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的请求格式"})
	}

	resp, err := h.service.RenameTag(oldName, req.NewName)
	if err != nil {
		code := http.StatusInternalServerError
		errMsg := err.Error()
		if errMsg == "标签不存在" {
			code = http.StatusNotFound
		} else if errMsg == "标签已存在" {
			code = http.StatusConflict
		} else if errMsg == "标签必须以 # 开头" ||
			errMsg == "标签名不能包含空格" ||
			errMsg == "标签名不能为空" ||
			errMsg == "标签名至少需要 # 后面有一个字符" ||
			errMsg == "标签名不能以 / 结尾" ||
			errMsg == "标签名不能超过 100 个字符" ||
			errMsg == "标签名只能包含中文、字母、数字、/、_、-、." {
			code = http.StatusBadRequest
		}
		return c.JSON(code, map[string]string{"error": errMsg})
	}

	return c.JSON(http.StatusOK, resp)
}

// MergeTag merges source tag into target tag.
// PUT /api/tags/:name/merge
func (h *Handler) MergeTag(c echo.Context) error {
	sourceName, err := url.PathUnescape(c.Param("name"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的标签名"})
	}

	var req MergeTagRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的请求格式"})
	}

	resp, err := h.service.MergeTag(sourceName, req.Target)
	if err != nil {
		code := http.StatusInternalServerError
		errMsg := err.Error()
		if errMsg == "标签不存在" {
			code = http.StatusNotFound
		} else if errMsg == "不能合并到自己的子标签" {
			code = http.StatusBadRequest
		}
		return c.JSON(code, map[string]string{"error": errMsg})
	}

	return c.JSON(http.StatusOK, resp)
}

// DeleteTag deletes a tag and removes all pain references.
// DELETE /api/tags/:name
func (h *Handler) DeleteTag(c echo.Context) error {
	name, err := url.PathUnescape(c.Param("name"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "无效的标签名"})
	}

	resp, err := h.service.DeleteTag(name)
	if err != nil {
		code := http.StatusInternalServerError
		errMsg := err.Error()
		if errMsg == "标签不存在" {
			code = http.StatusNotFound
		} else if errMsg == "该标签下有子标签，请先删除或移走子标签后再删除此标签" {
			code = http.StatusBadRequest
		}
		return c.JSON(code, map[string]string{"error": errMsg})
	}

	return c.JSON(http.StatusOK, resp)
}
