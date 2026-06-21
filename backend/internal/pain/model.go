package pain

// ── Domain model ──

// PainPoint is the full pain-point entity (10 fields + timestamps).
type PainPoint struct {
	ID           string   `json:"id"`           // pt-YYYY-MMDD-NNN
	Title        string   `json:"title"`
	Description  string   `json:"description"`
	Status       string   `json:"status"`       // recorded/analyzing/in_progress/pushing/resolved
	Severity     string   `json:"severity"`     // low/medium/high
	Urgency      string   `json:"urgency"`      // this_week/this_month/this_quarter
	Department   string   `json:"department"`
	ImpactScope  int      `json:"impactScope"`
	ICEScore     int      `json:"iceScore"`
	Tags         []string `json:"tags"`
	LinkedPains  []string `json:"linkedPains"`
	CreatedAt    string   `json:"createdAt"`    // ISO 8601
	UpdatedAt    string   `json:"updatedAt"`    // ISO 8601

	// SM-2 review fields (007-daily-notes)
	ReviewInterval  int    `json:"reviewInterval"`
	ReviewCount     int    `json:"reviewCount"`
	NextReviewDate  string `json:"nextReviewDate,omitempty"`
	LastReviewDate  string `json:"lastReviewDate,omitempty"`
	LastReviewScore int    `json:"lastReviewScore"`
}

// ── Request types ──

// CreatePainRequest is sent to POST /api/pains.
type CreatePainRequest struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Status      string `json:"status"`
	Severity    string `json:"severity"`
	Urgency     string `json:"urgency"`
	Department  string `json:"department"`
	ImpactScope int    `json:"impactScope"`
	ICEScore    int    `json:"iceScore"`

	// JSON-encoded arrays (client sends stringified JSON)
	Tags        string `json:"tags"`
	LinkedPains string `json:"linkedPains"`
	CreatedAt   string `json:"createdAt"` // ISO 8601
	UpdatedAt   string `json:"updatedAt"` // ISO 8601
}

// ── Response types ──

// CreatePainResponse is returned after successful creation.
type CreatePainResponse struct {
	ID string `json:"id"`
}

// TodayCountResponse is returned by GET /api/pains/today-count.
type TodayCountResponse struct {
	Count int `json:"count"`
}

// ReviewResponse is returned after a review submission.
type ReviewResponse struct {
	ID              string `json:"id"`
	ReviewInterval  int    `json:"reviewInterval"`
	ReviewCount     int    `json:"reviewCount"`
	NextReviewDate  string `json:"nextReviewDate"`
	LastReviewDate  string `json:"lastReviewDate"`
	LastReviewScore int    `json:"lastReviewScore"`
}

// ReviewDueResponse wraps the list of pains due for review.
type ReviewDueResponse struct {
	Pains []PainPoint `json:"pains"`
}

// ── F5: Patch (partial update) ──

// PatchPainRequest is a partial update request. All fields are optional pointers
// to distinguish "not provided" (nil) from "intentionally set to zero/empty".
type PatchPainRequest struct {
	Title       *string   `json:"title,omitempty"`
	Description *string   `json:"description,omitempty"`
	Department  *string   `json:"department,omitempty"`
	Severity    *string   `json:"severity,omitempty"`
	Urgency     *string   `json:"urgency,omitempty"`
	ImpactScope *int      `json:"impact_scope,omitempty"`
	Impact      *int      `json:"impact,omitempty"`     // ICE - I
	Confidence  *int      `json:"confidence,omitempty"`  // ICE - C
	Ease        *int      `json:"ease,omitempty"`        // ICE - E
	Tags        *[]string `json:"tags,omitempty"`
	Status      *string   `json:"status,omitempty"`      // F3 drag

	// SM-2 review fields (007-daily-notes)
	ReviewInterval  *int    `json:"reviewInterval,omitempty"`
	ReviewCount     *int    `json:"reviewCount,omitempty"`
	NextReviewDate  *string `json:"nextReviewDate,omitempty"`
	LastReviewDate  *string `json:"lastReviewDate,omitempty"`
	LastReviewScore *int    `json:"lastReviewScore,omitempty"`
}
