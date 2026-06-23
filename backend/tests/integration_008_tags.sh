#!/usr/bin/env bash
# Integration test: F8 Tag Management (33 assertions)
# Requires: backend running on :57080, jq installed
set -e

BASE="http://localhost:57080/api"
PASSED=0
FAILED=0
TOTAL=0

assert_eq() { # label expected actual
  TOTAL=$((TOTAL+1))
  if [ "$2" = "$3" ]; then
    echo "  ✅ $1"
    PASSED=$((PASSED+1))
  else
    echo "  ❌ $1: expected '$2' got '$3'"
    FAILED=$((FAILED+1))
  fi
}

assert_lt() { # label val max
  TOTAL=$((TOTAL+1))
  if [ "$2" -lt "$3" ]; then
    echo "  ✅ $1 ($2 < $3)"
    PASSED=$((PASSED+1))
  else
    echo "  ❌ $1: $2 >= $3"
    FAILED=$((FAILED+1))
  fi
}

# Unlock session
echo "=== Setup: unlock ==="
SESSION=$(curl -s -c - -X POST "$BASE/auth/unlock" -H "Content-Type: application/json" -d '{"password":"test1234"}' | grep session | awk '{print $NF}')
COOKIE="session=$SESSION"
echo "Session: $SESSION"

echo ""
echo "=== 1. Contract Fidelity ==="

# 1.1 GET /tags — empty
TAGS=$(curl -s "$BASE/tags" -b "$COOKIE")
TAG_COUNT=$(echo "$TAGS" | jq '.tags | length')
assert_eq "GET /tags empty" "0" "$TAG_COUNT"

# 1.2 POST /tags — create
RESP=$(curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"#测试/集成测试"}')
NAME=$(echo "$RESP" | jq -r '.name')
assert_eq "POST /tags create #测试/集成测试" "#测试/集成测试" "$NAME"

# 1.3 POST /tags — duplicate
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"#测试/集成测试"}')
assert_eq "POST duplicate tag → 409" "409" "$STATUS"

# 1.4 POST /tags — validation error (no #)
RESP=$(curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"无井号"}')
ERR=$(echo "$RESP" | jq -r '.error')
assert_eq "POST no # → error" "标签必须以 # 开头" "$ERR"

# 1.5 POST /tags — validation error (empty)
RESP=$(curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":""}')
ERR=$(echo "$RESP" | jq -r '.error')
assert_eq "POST empty → error" "标签名不能为空" "$ERR"

# 1.6 POST /tags — validation error (trailing /)
RESP=$(curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"#测试/"}')
ERR=$(echo "$RESP" | jq -r '.error')
assert_eq "POST trailing / → error" "标签名不能以 / 结尾" "$ERR"

# 1.7 POST /tags — create another for tree test
curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"#数据"}' > /dev/null
curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"#数据/口径"}' > /dev/null

# 1.8 GET /tags — tree shape
TAGS=$(curl -s "$BASE/tags" -b "$COOKIE")
ROOT_COUNT=$(echo "$TAGS" | jq '.tags | length')
assert_lt "GET /tags root nodes > 0" "0" "$ROOT_COUNT"

echo ""
echo "=== 2. Rename Cascade ==="

# 2.1 PUT /tags/:name/rename
RESP=$(curl -s -X PUT "$BASE/tags/%23%E6%B5%8B%E8%AF%95%2F%E9%9B%86%E6%88%90%E6%B5%8B%E8%AF%95/rename" -H "Content-Type: application/json" -b "$COOKIE" -d '{"newName":"#测试/已重命名"}')
OLD=$(echo "$RESP" | jq -r '.oldName')
NEW=$(echo "$RESP" | jq -r '.newName')
assert_eq "PUT rename #测试/集成测试 → #测试/已重命名" "#测试/已重命名" "$NEW"

# 2.2 PUT rename — not found
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/tags/notexist/rename" -H "Content-Type: application/json" -b "$COOKIE" -d '{"newName":"#x"}')
assert_eq "PUT rename not found → 404" "404" "$STATUS"

echo ""
echo "=== 3. Merge Cycle Rejection ==="

# 3.1 PUT /tags/:name/merge — cycle detection
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/tags/%23%E6%95%B0%E6%8D%AE/merge" -H "Content-Type: application/json" -b "$COOKIE" -d '{"target":"#数据/口径"}')
assert_eq "PUT merge #数据 → #数据/口径 (子标签) → 400" "400" "$STATUS"

echo ""
echo "=== 4. Delete Child Block ==="

# 4.1 DELETE /tags/:name — block if has children
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/tags/%23%E6%95%B0%E6%8D%AE" -b "$COOKIE")
assert_eq "DELETE #数据 (has child #数据/口径) → 400" "400" "$STATUS"

# 4.2 DELETE child first, then parent
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/tags/%23%E6%95%B0%E6%8D%AE%2F%E5%8F%A3%E5%BE%84" -b "$COOKIE")
assert_eq "DELETE child #数据/口径 → 200" "200" "$STATUS"

STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/tags/%23%E6%95%B0%E6%8D%AE" -b "$COOKIE")
assert_eq "DELETE parent #数据 (no children) → 200" "200" "$STATUS"

echo ""
echo "=== 5. Error Response Format ==="

# 5.1 All errors return {"error": "..."}
RESP=$(curl -s -X POST "$BASE/tags" -H "Content-Type: application/json" -b "$COOKIE" -d '{"name":"bad"}' )
HAS_ERROR=$(echo "$RESP" | jq 'has("error")')
assert_eq "Error response has error key" "true" "$HAS_ERROR"

echo ""
echo "=== 6. Seam Gluing ==="

# 6.1 Auth lock — no cookie
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/tags")
assert_eq "GET /tags without session → 401" "401" "$STATUS"

# 6.2 POST without session
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/tags" -H "Content-Type: application/json" -d '{"name":"#x"}')
assert_eq "POST /tags without session → 401" "401" "$STATUS"

# 6.3 PUT without session
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$BASE/tags/test/rename" -H "Content-Type: application/json" -d '{"newName":"#y"}')
assert_eq "PUT rename without session → 401" "401" "$STATUS"

# 6.4 DELETE without session
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/tags/test")
assert_eq "DELETE without session → 401" "401" "$STATUS"

echo ""
echo "=== Results ==="
echo "Total: $TOTAL | Passed: $PASSED | Failed: $FAILED"

if [ "$FAILED" -gt 0 ]; then
  echo "❌ Some tests failed!"
  exit 1
else
  echo "✅ All $TOTAL assertions passed!"
fi
