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
