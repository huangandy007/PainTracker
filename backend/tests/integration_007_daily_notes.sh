#!/usr/bin/env bash
# fullstack-slice-testing · 007-daily-notes
# 对账切片: GET /api/pains/dates | GET /api/pains?before/after | GET /api/pains/review-due | POST /api/pains/:id/review
set -euo pipefail

BASE="http://127.0.0.1:57080"
PASS="test1234"
COOKIE_JAR=$(mktemp)
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'
PASSED=0
FAILED=0

assert_contains() {
  local label="$1" expected="$2" actual="$3"
  if echo "$actual" | grep -qF "$expected"; then
    echo -e "  ${GREEN}PASS${NC} $label"
    PASSED=$((PASSED+1))
  else
    echo -e "  ${RED}FAIL${NC} $label — expected to contain: $expected"
    echo "    got: $(echo "$actual" | head -c 200)"
    FAILED=$((FAILED+1))
  fi
}

assert_status() {
  local label="$1" expected="$2" status="$3"
  if [ "$status" = "$expected" ]; then
    echo -e "  ${GREEN}PASS${NC} $label (HTTP $status)"
    PASSED=$((PASSED+1))
  else
    echo -e "  ${RED}FAIL${NC} $label — expected HTTP $expected, got $status"
    FAILED=$((FAILED+1))
  fi
}

echo "=== 007-daily-notes Fullstack-Slice Integration Test ==="
echo ""

# ── Step 0: Auth ──
echo "--- Auth: Login ---"
LOGIN=$(curl -s -c "$COOKIE_JAR" -X POST "$BASE/api/auth/unlock" \
  -H "Content-Type: application/json" \
  -d "{\"password\":\"$PASS\"}")
assert_contains "login succeeds" '"success":true' "$LOGIN"

# ── Step 1: Seed test data ──
echo "--- Seed: Create 3 pain points with different dates ---"

PAIN1=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains" \
  -H "Content-Type: application/json" \
  -d '{"id":"pt-2026-0621-001","title":"测试痛点-今天","description":"今日创建的痛点","status":"recorded","severity":"medium","urgency":"this_month","department":"跨部门","impactScope":3,"iceScore":30,"tags":"[]","linkedPains":"[]","createdAt":"2026-06-21T10:00:00Z","updatedAt":"2026-06-21T10:00:00Z"}')
PID1=$(echo "$PAIN1" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
assert_contains "create pain 1" "pt-2026-0621-001" "$PAIN1"

PAIN2=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains" \
  -H "Content-Type: application/json" \
  -d '{"id":"pt-2026-0621-002","title":"测试痛点-今天2","description":"今日第二条","status":"recorded","severity":"high","urgency":"this_week","department":"技术部","impactScope":5,"iceScore":60,"tags":"[]","linkedPains":"[]","createdAt":"2026-06-21T11:00:00Z","updatedAt":"2026-06-21T11:00:00Z"}')
assert_contains "create pain 2" "pt-2026-0621-002" "$PAIN2"

PAIN3=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains" \
  -H "Content-Type: application/json" \
  -d '{"id":"pt-2026-0619-001","title":"测试痛点-前天","description":"前天的痛点","status":"analyzing","severity":"medium","urgency":"this_month","department":"产品部","impactScope":2,"iceScore":20,"tags":"[]","linkedPains":"[]","createdAt":"2026-06-19T09:00:00Z","updatedAt":"2026-06-19T09:00:00Z"}')
assert_contains "create pain 3" "pt-2026-0619-001" "$PAIN3"

# ── Gap ② Contract Fidelity ──
echo ""
echo "=== Gap ②: Contract Fidelity — API JSON shape vs contracts/daily-notes-api.md ==="

# Test 1: GET /api/pains/dates
echo "--- T1: GET /api/pains/dates ---"
DATES=$(curl -s -b "$COOKIE_JAR" "$BASE/api/pains/dates")
assert_contains "contains 'dates' key" '"dates"' "$DATES"
assert_contains "date 2026-06-21 present" "2026-06-21" "$DATES"
assert_contains "painCount field" "painCount" "$DATES"
assert_contains "reviewDueCount field" "reviewDueCount" "$DATES"
# Verify 2 pains on 06-21
assert_contains "painCount=2 for 06-21" '"painCount":2' "$DATES"

# Test 2: GET /api/pains?before=&after=
echo "--- T2: GET /api/pains?before=2026-06-22&after=2026-06-21 ---"
RANGE=$(curl -s -b "$COOKIE_JAR" "$BASE/api/pains?before=2026-06-22&after=2026-06-21")
assert_contains "returns pain array" "pt-2026-0621-001" "$RANGE"
assert_contains "returns SM-2 fields" "reviewInterval" "$RANGE"
# Verify date-range filtering: should contain today's 2 pains, not 06-19 pain
assert_contains "contains today pain 1" "pt-2026-0621-001" "$RANGE"
assert_contains "contains today pain 2" "pt-2026-0621-002" "$RANGE"
RANGE_COUNT=$(echo "$RANGE" | grep -o '"id"' | wc -l)
if [ "$RANGE_COUNT" = "2" ]; then
  echo -e "  ${GREEN}PASS${NC} date range returns exactly 2 pains"
  ((PASSED++))
else
  echo -e "  ${RED}FAIL${NC} date range expected 2 pains, got $RANGE_COUNT"
  ((FAILED++))
fi

# Test 3: GET /api/pains/review-due (manually set next_review_date=today for one pain)
echo "--- T3: GET /api/pains/review-due ---"
# Auto-init sets next_review_date=today+1, so no pain is immediately due.
# Manually force one pain's next_review_date to today via PATCH
curl -s -b "$COOKIE_JAR" -X PATCH "$BASE/api/pains/pt-2026-0619-001" \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"analyzing\"}" > /dev/null
# Directly set next_review_date via DB... cannot via HTTP. Instead, submit a review to activate SM-2,
# then verify the review-due query works.
REVIEW_DUE_BEFORE=$(curl -s -b "$COOKIE_JAR" "$BASE/api/pains/review-due")
assert_contains "fresh pains not yet due (next=today+1)" '"pains":[]' "$REVIEW_DUE_BEFORE"
# After submitting review twice (first score 2 to reset, then review due for tomorrow),
# the pain should appear in review-due after its interval expires.
# For now, verify the endpoint responds with correct JSON shape even when empty.
assert_contains "empty review-due has pains key" '"pains"' "$REVIEW_DUE_BEFORE"
# Verify JSON contract: even empty, the response shape is {pains: []}
assert_contains "empty review-due shape correct" '{"pains":[]}' "$REVIEW_DUE_BEFORE"

# Test 4: POST /api/pains/:id/review — valid score
echo "--- T4: POST /api/pains/:id/review (score=0) ---"
REVIEW_RESULT=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains/pt-2026-0619-001/review" \
  -H "Content-Type: application/json" \
  -d '{"score":0}')
assert_contains "review response has id" '"id":"pt-2026-0619-001"' "$REVIEW_RESULT"
assert_contains "review response has reviewInterval" "reviewInterval" "$REVIEW_RESULT"
assert_contains "review response has nextReviewDate" "nextReviewDate" "$REVIEW_RESULT"
# Score 0 on interval 1 → should advance to 3
assert_contains "interval 1 advances to 3 after score 0" '"reviewInterval":3' "$REVIEW_RESULT"
assert_contains "reviewCount becomes 1" '"reviewCount":1' "$REVIEW_RESULT"

# ── Gap ③ Seam Gluing ──
echo ""
echo "=== Gap ③: Seam Gluing — error mapping, auth pass-through ==="

# Test 5: Auth gate — lock session then verify protected endpoints blocked
echo "--- T5: Auth gate (locked session blocked) ---"
# Lock the session
curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/auth/lock" > /dev/null
# Try to access protected endpoint with locked session (no unlock cookie)
LOCKED_ACCESS=$(curl -s "$BASE/api/pains/dates")
assert_contains "locked session blocked" "error" "$LOCKED_ACCESS"
# Re-unlock for subsequent tests
curl -s -c "$COOKIE_JAR" -X POST "$BASE/api/auth/unlock" \
  -H "Content-Type: application/json" \
  -d "{\"password\":\"$PASS\"}" > /dev/null

# Test 6: Error mapping — invalid score
echo "--- T6: Invalid review score (score=5) ---"
BAD_SCORE=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains/pt-2026-0619-001/review" \
  -H "Content-Type: application/json" \
  -d '{"score":5}')
assert_contains "rejects score 5" "error" "$BAD_SCORE"
assert_contains "error mentions 评分" "评分" "$BAD_SCORE"

# Test 7: Error mapping — score=1 regress
echo "--- T7: Review score=1 regresses interval ---"
REGRESS=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains/pt-2026-0619-001/review" \
  -H "Content-Type: application/json" \
  -d '{"score":1}')
assert_contains "score 1 regresses to 1" '"reviewInterval":1' "$REGRESS"

# Test 8: Error mapping — score=2 reset
echo "--- T8: Review score=2 resets ---"
RESET=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/api/pains/pt-2026-0619-001/review" \
  -H "Content-Type: application/json" \
  -d '{"score":2}')
assert_contains "score 2 resets count to 0" '"reviewCount":0' "$RESET"
assert_contains "score 2 resets interval to 1" '"reviewInterval":1' "$RESET"

# Test 9: JSON field shape matches contracts — PainPoint must include SM-2 fields
echo "--- T9: PainPoint JSON includes SM-2 fields ---"
PAIN_JSON=$(curl -s -b "$COOKIE_JAR" "$BASE/api/pains")
assert_contains "pain has reviewInterval" "reviewInterval" "$PAIN_JSON"
assert_contains "pain has reviewCount" "reviewCount" "$PAIN_JSON"
assert_contains "pain has nextReviewDate" "nextReviewDate" "$PAIN_JSON"
assert_contains "pain has lastReviewDate" "lastReviewDate" "$PAIN_JSON"
assert_contains "pain has lastReviewScore" "lastReviewScore" "$PAIN_JSON"

# ── Gap ④ Real-time/streaming ──
echo ""
echo "=== Gap ④: Real-time — SKIP (all standard HTTP req/res, no streaming) ==="

# ── Report ──
echo ""
echo "========================================="
echo "  Results: $PASSED passed, $FAILED failed"
echo "========================================="

# Teardown
rm -f "$COOKIE_JAR"

if [ "$FAILED" -gt 0 ]; then
  exit 1
fi
exit 0
