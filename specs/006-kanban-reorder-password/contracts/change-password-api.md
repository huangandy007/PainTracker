# Contract: POST /api/auth/change-password

**Feature**: 006-kanban-reorder-password
**Protocol**: REST/JSON over HTTP
**Auth**: Required (RequireUnlock middleware — session must be active)

## Request

```
POST /api/auth/change-password
Content-Type: application/json
```

```json
{
  "currentPassword": "<string, required, minimum 4 characters>",
  "newPassword": "<string, required, minimum 4 characters>"
}
```

## Response

### Success (200)

```json
{
  "success": true
}
```

### Errors

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{"error":"当前密码错误"}` | currentPassword does not match stored bcrypt hash |
| 400 | `{"error":"新密码至少 4 位"}` | newPassword length < 4 |
| 401 | `{"error":"未设置密码"}` | No password set (should not happen in normal flow) |
| 401 | `{"error":"未解锁"}` | Session not active |
| 423 | `{"error":"已锁定 N 秒"}` | Too many wrong attempts (inherited from F1 brute-force protection) |
| 500 | `{"error":"修改密码失败"}` | Unexpected server error |

## Side Effects

- Updates `password_hash` in auth table (bcrypt, cost ≥10)
- Resets `lock_attempts` counter to 0
- `session_active` unchanged (user stays logged in)
- Old password immediately invalidated

## Implementation Notes

- Reuse `auth.Service` for password verification and hashing
- Reuse `auth.Store` for atomic password update (existing `SetPasswordHash` method)
- The `lock_attempts` field should be reset after successful change to avoid stale lock counts
