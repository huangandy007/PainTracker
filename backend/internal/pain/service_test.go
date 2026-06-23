package pain

import (
	"os"
	"path/filepath"
	"testing"

	"paintracker/internal/db"
)

func setupTestStore(t *testing.T) (*Store, func()) {
	t.Helper()
	tmpDir := t.TempDir()
	dbPath := filepath.Join(tmpDir, "test.db")
	painsDir := filepath.Join(tmpDir, "pains")

	database, err := db.Open(dbPath)
	if err != nil {
		t.Fatalf("open test db: %v", err)
	}

	store := NewStore(database, painsDir)
	cleanup := func() {
		database.Close()
		os.RemoveAll(tmpDir)
	}
	return store, cleanup
}

func TestService_CreateSuccess(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	req := &CreatePainRequest{
		ID:          "pt-2026-0619-001",
		Title:       "跨部门数据口径不一致",
		Description: "财务和运营各维护一套",
		Status:      "recorded",
		Severity:    "medium",
		Urgency:     "this_month",
		Department:  "跨部门",
		ImpactScope: 1,
	}

	resp, err := svc.Create(req)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if resp.ID != "pt-2026-0619-001" {
		t.Errorf("expected id pt-2026-0619-001, got %s", resp.ID)
	}

	// Verify markdown file exists.
	mdPath := filepath.Join(store.painsDir, "pt-2026-0619-001.md")
	if _, err := os.Stat(mdPath); os.IsNotExist(err) {
		t.Errorf("markdown file not created at %s", mdPath)
	}
}

func TestService_CreateTitleRequired(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	_, err := svc.Create(&CreatePainRequest{ID: "pt-2026-0619-002"})
	if err != ErrTitleRequired {
		t.Errorf("expected ErrTitleRequired, got %v", err)
	}
}

func TestService_CreateTitleTooLong(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	longTitle := ""
	for i := 0; i < 210; i++ {
		longTitle += "测"
	}
	_, err := svc.Create(&CreatePainRequest{
		ID:    "pt-2026-0619-003",
		Title: longTitle,
	})
	if err != ErrTitleTooLong {
		t.Errorf("expected ErrTitleTooLong, got %v", err)
	}
}

func TestService_CreateDefaultsApplied(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	// Only provide minimal fields — everything else gets default.
	req := &CreatePainRequest{
		ID:    "pt-2026-0619-004",
		Title: "测试默认值",
	}
	resp, err := svc.Create(req)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if resp.ID != "pt-2026-0619-004" {
		t.Errorf("expected id pt-2026-0619-004, got %s", resp.ID)
	}
	// Markdown file should exist and contain defaults.
	mdPath := filepath.Join(store.painsDir, "pt-2026-0619-004.md")
	data, err := os.ReadFile(mdPath)
	if err != nil {
		t.Fatalf("read markdown: %v", err)
	}
	content := string(data)
	if !contains(content, "status: recorded") {
		t.Error("expected default status=recorded in markdown")
	}
	if !contains(content, "severity: medium") {
		t.Error("expected default severity=medium in markdown")
	}
	if !contains(content, "department: \"跨部门\"") {
		t.Error("expected default department=跨部门 in markdown")
	}
}

func TestService_TodayCount(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	// Create 2 pains for today.
	for i := 1; i <= 2; i++ {
		id := "pt-2026-0619-00" + string(rune('0'+i))
		_, err := svc.Create(&CreatePainRequest{
			ID:    id,
			Title: "测试",
		})
		if err != nil {
			t.Fatalf("Create %d: %v", i, err)
		}
	}

	countResp, err := svc.TodayCount()
	if err != nil {
		t.Fatalf("TodayCount: %v", err)
	}
	if countResp.Count != 2 {
		t.Errorf("expected count=2, got %d", countResp.Count)
	}
}

func contains(s, sub string) bool {
	return len(s) >= len(sub) && searchSubstring(s, sub)
}

func TestService_ListAll(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	// Create 3 pains.
	for i := 1; i <= 3; i++ {
		id := "pt-2026-0619-10" + string(rune('0'+i))
		_, err := svc.Create(&CreatePainRequest{
			ID:    id,
			Title: "测试" + string(rune('0'+i)),
		})
		if err != nil {
			t.Fatalf("Create %d: %v", i, err)
		}
	}

	pains, err := svc.ListAll()
	if err != nil {
		t.Fatalf("ListAll: %v", err)
	}
	if len(pains) != 3 {
		t.Errorf("expected 3 pains, got %d", len(pains))
	}
}

func TestService_GetByID(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	_, err := svc.Create(&CreatePainRequest{
		ID:    "pt-2026-0619-200",
		Title: "查找测试",
	})
	if err != nil {
		t.Fatalf("Create: %v", err)
	}

	p, err := svc.GetByID("pt-2026-0619-200")
	if err != nil {
		t.Fatalf("GetByID: %v", err)
	}
	if p == nil {
		t.Fatal("expected pain, got nil")
	}
	if p.Title != "查找测试" {
		t.Errorf("expected title 查找测试, got %s", p.Title)
	}

	// Not found.
	p, err = svc.GetByID("pt-9999-9999-999")
	if err != nil {
		t.Fatalf("GetByID not found: %v", err)
	}
	if p != nil {
		t.Error("expected nil for non-existent pain")
	}
}

func TestService_UpdateStatus(t *testing.T) {
	store, cleanup := setupTestStore(t)
	defer cleanup()
	svc := NewServiceLegacy(store)

	_, err := svc.Create(&CreatePainRequest{
		ID:    "pt-2026-0619-300",
		Title: "更新测试",
	})
	if err != nil {
		t.Fatalf("Create: %v", err)
	}

	err = svc.UpdateStatus("pt-2026-0619-300", "analyzing")
	if err != nil {
		t.Fatalf("UpdateStatus: %v", err)
	}

	p, err := svc.GetByID("pt-2026-0619-300")
	if err != nil {
		t.Fatalf("GetByID after update: %v", err)
	}
	if p.Status != "analyzing" {
		t.Errorf("expected status analyzing, got %s", p.Status)
	}

	// Soft delete — "deleted" must be a valid status (F5).
	err = svc.UpdateStatus("pt-2026-0619-300", "deleted")
	if err != nil {
		t.Fatalf("UpdateStatus deleted: %v", err)
	}
	p, err = svc.GetByID("pt-2026-0619-300")
	if err != nil {
		t.Fatalf("GetByID after delete: %v", err)
	}
	if p.Status != "deleted" {
		t.Errorf("expected status deleted, got %s", p.Status)
	}

	// Deleted pains should NOT appear in ListAll.
	pains, err := svc.ListAll()
	if err != nil {
		t.Fatalf("ListAll after delete: %v", err)
	}
	for _, pain := range pains {
		if pain.ID == "pt-2026-0619-300" {
			t.Error("deleted pain should not appear in ListAll")
		}
	}

	// Invalid status.
	err = svc.UpdateStatus("pt-2026-0619-300", "invalid")
	if err != ErrInvalidStatus {
		t.Errorf("expected ErrInvalidStatus, got %v", err)
	}

	// Not found.
	err = svc.UpdateStatus("pt-9999-9999-999", "recorded")
	if err != ErrPainNotFound {
		t.Errorf("expected ErrPainNotFound, got %v", err)
	}
}

func searchSubstring(s, sub string) bool {
	for i := 0; i <= len(s)-len(sub); i++ {
		if s[i:i+len(sub)] == sub {
			return true
		}
	}
	return false
}
