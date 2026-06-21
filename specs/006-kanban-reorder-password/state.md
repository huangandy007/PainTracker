# State: 006-kanban-reorder-password

**Status**: ✅ Complete
**Merged**: 2026-06-20
**Tag**: `v0.1.0-kanban-reorder-password`
**Commit**: `243583c`

## Deliverables

| Story | Description | Status |
|-------|------------|:--:|
| US1 | 列内拖拽排序 (dnd-kit SortableContext + localStorage) | ✅ |
| US2 | 修改登录密码 (POST /api/auth/change-password + Dialog) | ✅ |

## Test Results

| Suite | Result |
|-------|:--:|
| Backend `go test` | ✅ (1 pre-existing date bug) |
| Frontend `vitest` | ✅ 22/22 |
| Fullstack-slice | ✅ 8/8 contract + seam assertions |
| Frontend-testing L0/L1 | ✅ 11 new tests |

## Accumulated Fixes

- kanban-column-header manual mode indicator + reset button
- quick-capture handlePainCreated for immediate kanban display
- pain-detail manual save mode + handlePainDeleted + dedup close button
- FTS5 → Go strings.Contains search (modernc.org/sqlite compat)
- SQLite corruption fix (double FTS insert + content= trigger)
