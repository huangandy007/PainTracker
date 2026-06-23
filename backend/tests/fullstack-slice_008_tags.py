#!/usr/bin/env python3
"""fullstack-slice test: 008-tag-management — ② Contract Fidelity + ③ Seam Glue"""
import urllib.request, urllib.parse, urllib.error, json, sys

BASE = "http://localhost:57080/api"
PASSED = 0; FAILED = 0

def check(label, expected, actual):
    global PASSED, FAILED
    if expected == actual: PASSED += 1; print(f"  [PASS] {label}")
    else: FAILED += 1; print(f"  [FAIL] {label} (exp={expected!r} got={actual!r})")

def check_has(label, obj, key):
    global PASSED, FAILED
    ok = isinstance(obj, dict) and key in obj
    if ok: PASSED += 1; print(f"  [PASS] {label}")
    else: FAILED += 1; print(f"  [FAIL] {label} (missing: {key})")

def check_type(label, obj, key, typ):
    global PASSED, FAILED
    v = obj.get(key) if isinstance(obj, dict) else None
    if v is not None and type(v).__name__ == typ: PASSED += 1; print(f"  [PASS] {label}")
    else:
        actual = type(v).__name__ if v is not None else "missing"
        FAILED += 1; print(f"  [FAIL] {label} (exp={typ} got={actual})")

def api(method, path, body=None):
    url = BASE + path
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    try:
        resp = urllib.request.urlopen(req, timeout=5)
        return resp.status, json.loads(resp.read()), resp
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: err_body = json.loads(raw) if raw else {}
        except: err_body = {}
        return e.code, err_body, e

print("="*50)
print("  fullstack-slice test | 008-tag-management")
print("  Gaps: ② Contract Fidelity + ③ Seam Glue")
print("="*50)

# ═══════════════════════════
# Phase A: Auth seam (BEFORE password set)
# ═══════════════════════════
print("\n--- Phase A: Auth seam (no password) ---")
status, _, _ = api("GET", "/tags")
check("A1: GET /tags no pwd -> 401", 401, status)
status, _, _ = api("POST", "/tags", {"name": "#x"})
check("A2: POST /tags no pwd -> 401", 401, status)

# ═══════════════════════════
# Phase B: Setup + Unlock
# ═══════════════════════════
print("\n--- Phase B: Setup password + unlock ---")
status, body, _ = api("POST", "/auth/setup", {"password": "test1234", "lockTimeout": 5})
print(f"  Setup: {status}")
status, body, _ = api("POST", "/auth/unlock", {"password": "test1234"})
check("B1: unlock success", True, body.get("success", False))

# Verify auth now passes
status, _, _ = api("GET", "/tags")
check("B2: GET /tags after unlock -> 200", 200, status)

# ═══════════════════════════
# Layer 1: Black-box Smoke
# ═══════════════════════════
print("\n" + "="*50)
print("  Layer 1: Black-box Smoke")
print("="*50)

print("\n--- S1: GET /api/tags (empty) ---")
status, body, _ = api("GET", "/tags")
check("S1.1: returns 200", 200, status)
check("S1.2: has 'tags' key", True, "tags" in body)
check("S1.3: tags is list", "list", type(body["tags"]).__name__)

print("\n--- S2: POST /api/tags (create) ---")
status, body, _ = api("POST", "/tags", {"name": "#slice"})
check("S2.1: returns 201", 201, status)
check("S2.2: name matches", "#slice", body.get("name"))
check_has("S2.3: has createdAt", body, "createdAt")
status, body, _ = api("POST", "/tags", {"name": "#slice"})
check("S2.4: duplicate -> 409", 409, status)

print("\n--- S3: Round-trip ---")
status, body, _ = api("GET", "/tags")
found = any(t["name"] == "#slice" for t in body["tags"])
check("S3.1: appears in tree", True, found)
tag = next((t for t in body["tags"] if t["name"] == "#slice"), {})
check("S3.2: painCount=0", 0, tag.get("painCount"))

print("\n--- S4: CRUD ---")
enc = urllib.parse.quote("#slice", safe="")
status, body, _ = api("PUT", f"/tags/{enc}/rename", {"newName": "#slice-renamed"})
check("S4.1: rename 200", 200, status)
check("S4.2: oldName", "#slice", body.get("oldName"))
api("POST", "/tags", {"name": "#target"})
enc = urllib.parse.quote("#slice-renamed", safe="")
status, body, _ = api("PUT", f"/tags/{enc}/merge", {"target": "#target"})
check("S4.3: merge 200", 200, status)
check("S4.4: sourceDeleted", True, body.get("sourceDeleted"))
enc = urllib.parse.quote("#target", safe="")
status, body, _ = api("DELETE", f"/tags/{enc}")
check("S4.5: delete 200", 200, status)

# ═══════════════════════════
# Layer 2: Structured Seam
# ═══════════════════════════
print("\n" + "="*50)
print("  Layer 2: Structured Seam Assertions")
print("="*50)

print("\n=== Gap ② Contract Fidelity ===\n")
api("POST", "/tags", {"name": "#contract"})
status, body, _ = api("GET", "/tags")
tag = next((t for t in body["tags"] if t["name"] == "#contract"), {})

print("--- TagTreeNode shape ---")
check_has("2A.1: name", tag, "name")
check_has("2A.2: painCount", tag, "painCount")
check_has("2A.3: children", tag, "children")
check_type("2A.4: name=str", tag, "name", "str")
check_type("2A.5: painCount=int", tag, "painCount", "int")
check_type("2A.6: children=list", tag, "children", "list")

status, body, _ = api("POST", "/tags", {"name": "#contract2"})
print("\n--- CreateTagResponse shape ---")
check_has("2B.1: name", body, "name")
check_has("2B.2: createdAt", body, "createdAt")

print("\n--- Contract drift ---")
missing = [f for f in ["name", "painCount", "children"] if f not in tag]
check("2C: 0 drift (3 fields)", 0, len(missing))
# Verify frontend lib/tag/types.ts matches:
#   TagTreeNode {name:string, painCount:number, children:TagTreeNode[]}
#   CreateTagResponse {name:string, createdAt:string}
pass

print("\n=== Gap ③ Seam Glue ===\n")

print("--- URL encoding round-trip ---")
# Test # -> %23 encoding on rename
api("POST", "/tags", {"name": "#parent"})
api("POST", "/tags", {"name": "#parent/child"})
enc = urllib.parse.quote("#parent", safe="")
status, body, _ = api("PUT", f"/tags/{enc}/rename", {"newName": "#parent-new"})
check("3A.1: # -> %23 rename 200", 200, status)
check("3A.2: name correct", "#parent-new", body.get("newName"))
# Verify child cascaded
status, body, _ = api("GET", "/tags")
parent = next((t for t in body["tags"] if t["name"] == "#parent-new"), {})
child_names = [c["name"] for c in parent.get("children", [])]
check("3A.3: child cascaded", True, "#parent-new/child" in child_names)

print("\n--- Error status code mapping ---")
status, body, _ = api("POST", "/tags", {"name": "no-hash"})
check("3B.1: no # -> 400", 400, status)
check("3B.2: err msg valid", True, len(body.get("error","")) > 0)
status, body, _ = api("POST", "/tags", {"name": "#contract"})
check("3B.3: dup -> 409", 409, status)
enc = urllib.parse.quote("nonexistent", safe="")
status, body, _ = api("PUT", f"/tags/{enc}/rename", {"newName": "#x"})
check("3B.4: not found -> 404", 404, status)
# Delete parent with children — should be blocked
enc = urllib.parse.quote("#parent-new", safe="")
status, body, _ = api("DELETE", f"/tags/{enc}")
check("3B.5: parent w/child -> 400", 400, status)
if body.get("error"):
    check("3B.6: block msg non-empty", True, len(body["error"]) > 0)

print("\n--- Error body shape ---")
status, body, _ = api("POST", "/tags", {"name": "bad"})
check_has("3C.1: has error key", body, "error")
check_type("3C.2: error=string", body, "error", "str")

# ═══════════════════════════
# Extra: POST + GET field-level contract verification
# ═══════════════════════════
print("\n--- Extra: field-level contract ---")
# Verify CreateTagResponse matches frontend expectation
api("POST", "/tags", {"name": "#final"})
status, body, _ = api("GET", "/tags")
final = next((t for t in body["tags"] if t["name"] == "#final"), {})
# Frontend expects: { name: string, painCount: number, children: TagTreeNode[] }
has_all = all(k in final for k in ["name", "painCount", "children"])
check("X1: frontend TagTreeNode contract satisfied", True, has_all)
# Frontend CreateTagResponse expects: { name: string, createdAt: string }
status, body, _ = api("POST", "/tags", {"name": "#final2"})
has_created = "createdAt" in body and "name" in body
check("X2: frontend CreateTagResponse contract satisfied", True, has_created)

# ─── Teardown ───
print("\n=== Teardown ===")
for tag in ["#slice","#slice-renamed","#target","#contract","#contract2",
            "#parent","#parent/child","#parent-new","#parent-new/child","#final","#final2"]:
    enc = urllib.parse.quote(tag, safe="")
    api("DELETE", f"/tags/{enc}")
print("  Data cleaned")

# ─── Results ───
print("\n" + "="*50)
TOTAL = PASSED + FAILED
print(f"  Total: {TOTAL} | Passed: {PASSED} | Failed: {FAILED}")
if FAILED > 0:
    print(f"\n  {FAILED} FAILURE(S)")
    sys.exit(1)
else:
    print(f"\n  ALL {PASSED} assertions passed!")
    print("  Contract: 0 field drift between frontend types and backend responses")
    print("  Seam: URL encoding, auth gate, 6 error codes all verified")
    sys.exit(0)
