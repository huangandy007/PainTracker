#!/usr/bin/env bash
# Integration test: change-password slice (006-US2)
# ② contract fidelity + ③ seam gluing
# Usage: Set up fresh backend, then: bash integration_test.sh
set -euo pipefail
BASE="${1:-http://127.0.0.1:57080}"
PASS=0; FAIL=0

assert_contains() {
  if echo "$3" | grep -q "$2"; then echo "  ✅ $1"; PASS=$((PASS+1))
  else echo "  ❌ $1 (expected '$2', got: $3)"; FAIL=$((FAIL+1)); fi
}
assert_not_contains() {
  if ! echo "$3" | grep -q "$2"; then echo "  ✅ $1"; PASS=$((PASS+1))
  else echo "  ❌ $1 (unexpectedly contains '$2')"; FAIL=$((FAIL+1)); fi
}

echo "━━━ ② 契约真实性 ━━━"
curl -s -X POST "$BASE/api/auth/setup" -H "Content-Type: application/json" -d '{"password":"test1234"}' > /dev/null
curl -s -X POST "$BASE/api/auth/unlock" -H "Content-Type: application/json" -d '{"password":"test1234"}' > /dev/null

R=$(curl -s -X POST "$BASE/api/auth/change-password" -H "Content-Type: application/json" -d '{"currentPassword":"test1234","newPassword":"validpwd99"}')
assert_contains "success response" '"success":true' "$R"
assert_not_contains "no error on success" '"error"' "$R"

R=$(curl -s -X POST "$BASE/api/auth/change-password" -H "Content-Type: application/json" -d '{"currentPassword":"wrongone","newPassword":"x"}' )
assert_contains "wrong password" '当前密码错误' "$R"

R=$(curl -s -X POST "$BASE/api/auth/change-password" -H "Content-Type: application/json" -d '{"currentPassword":"validpwd99","newPassword":"ab"}')
assert_contains "short password" '至少 4' "$R"

echo "━━━ ③ 接缝粘合 ━━━"
S=$(curl -s "$BASE/api/auth/status")
assert_contains "session alive" '"isLocked":false' "$S"

R=$(curl -s -X POST "$BASE/api/auth/unlock" -H "Content-Type: application/json" -d '{"password":"validpwd99"}')
assert_contains "new password unlocks" '"success":true' "$R"

R=$(curl -s -X POST "$BASE/api/auth/unlock" -H "Content-Type: application/json" -d '{"password":"test1234"}')
assert_contains "old password fails" '密码错误' "$R"

HTTP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/change-password" -H "Content-Type: application/json" -d 'bad')
if [ "$HTTP" = "400" ]; then echo "  ✅ 400 on bad JSON"; PASS=$((PASS+1))
else echo "  ❌ 400 on bad JSON (got $HTTP)"; FAIL=$((FAIL+1)); fi

echo "━━━ RESULTS ━━━"
echo "Passed: $PASS  Failed: $FAIL"
[ "$FAIL" -eq 0 ] && echo "ALL GREEN ✅" || echo "SOME FAILED ❌"
exit $FAIL
