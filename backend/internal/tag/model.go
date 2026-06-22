package tag

// ── Domain model ──

// Tag is a user-defined label.
type Tag struct {
	Name      string `json:"name"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

// TagTreeNode is a recursive tree node for the tag hierarchy.
type TagTreeNode struct {
	Name      string         `json:"name"`
	PainCount int            `json:"painCount"`
	Children  []*TagTreeNode `json:"children"`
}

// ── Request types ──

// CreateTagRequest is sent to POST /api/tags.
type CreateTagRequest struct {
	Name string `json:"name"`
}

// RenameTagRequest is sent to PUT /api/tags/:name/rename.
type RenameTagRequest struct {
	NewName string `json:"newName"`
}

// MergeTagRequest is sent to PUT /api/tags/:name/merge.
type MergeTagRequest struct {
	Target string `json:"target"`
}

// ── Response types ──

// CreateTagResponse is returned after successful tag creation.
type CreateTagResponse struct {
	Name      string `json:"name"`
	CreatedAt string `json:"createdAt"`
}

// RenameTagResponse is returned after successful rename.
type RenameTagResponse struct {
	OldName       string `json:"oldName"`
	NewName       string `json:"newName"`
	AffectedPains int    `json:"affectedPains"`
}

// MergeTagResponse is returned after successful merge.
type MergeTagResponse struct {
	Source        string `json:"source"`
	Target        string `json:"target"`
	AffectedPains int    `json:"affectedPains"`
	SourceDeleted bool   `json:"sourceDeleted"`
}

// DeleteTagResponse is returned after successful deletion.
type DeleteTagResponse struct {
	Name          string `json:"name"`
	Deleted       bool   `json:"deleted"`
	AffectedPains int    `json:"affectedPains"`
}

// TagsResponse wraps the tag tree list.
type TagsResponse struct {
	Tags []*TagTreeNode `json:"tags"`
}
