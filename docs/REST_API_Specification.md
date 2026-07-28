# REST API Specification

Base URL: `http://localhost:8000`  
Interactive docs: `http://localhost:8000/docs`

Unless noted otherwise, every route below requires:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Public routes:** `GET /`, `GET /health`, `POST /auth/register`, `POST /auth/login`, `POST /auth/token`

---

## Conventions

| Item | Values / notes |
|------|----------------|
| Roles | `reporter`, `developer`, `manager`, `admin` |
| Severity | `low`, `medium`, `high`, `critical` |
| Priority | `low`, `medium`, `high`, `urgent` |
| Status | `open`, `assigned`, `in_progress`, `resolved`, `testing`, `closed`, `reopened` |
| Open bugs (dashboard / prediction) | `open`, `assigned`, `in_progress`, `testing`, `reopened` |
| Success create | `201 Created` |
| Auth failure | `401 Unauthorized` |
| Forbidden | `403 Forbidden` |
| Missing resource | `404 Not Found` |
| Illegal workflow transition | `409 Conflict` |
| Validation error | `422 Unprocessable Entity` |

Trailing slashes match the FastAPI routers (e.g. `POST /bugs/`). Clients that omit the slash are usually redirected.

---

## Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | Public | Create user (always role `reporter`) and return JWT |
| `POST` | `/auth/login` | Public | Login with JSON email/password; return JWT |
| `POST` | `/auth/token` | Public | Form login for Swagger Authorize (`username` = email) |
| `GET` | `/auth/me` | JWT | Current user profile |

### Register / login request

```json
{
  "email": "user@example.com",
  "password": "secret1",
  "name": "Ada Lovelace",
  "role": "reporter"
}
```

`role` on register is accepted by the schema but **ignored** — new accounts are always `reporter`. Only an admin can change roles via `PUT /users/{user_id}`.

Login body is email + password only.

### Token response

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer"
}
```

---

## Users

All routes require JWT. Create / update / delete require **admin**.

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/users/` | admin | Create user (any role) |
| `GET` | `/users/` | any | List users |
| `GET` | `/users/{user_id}` | any | Get user |
| `PUT` | `/users/{user_id}` | admin | Update email, password, name, and/or role |
| `DELETE` | `/users/{user_id}` | admin | Delete user |

**Create body:** `email`, `password` (min 6), `name`, `role`  
**Update body:** any subset of those fields (all optional)

---

## Projects

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/projects/` | admin | Create project |
| `GET` | `/projects/` | any | List projects |
| `GET` | `/projects/{project_id}` | any | Get project |
| `PUT` | `/projects/{project_id}` | admin | Update name / description |
| `DELETE` | `/projects/{project_id}` | admin | Delete project |

```json
{
  "name": "Bug Tracking System",
  "description": "CS 4398 project"
}
```

---

## Modules

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/modules/` | admin | Create module (project must exist) |
| `GET` | `/modules/` | any | List modules |
| `GET` | `/modules/{module_id}` | any | Get module |
| `PUT` | `/modules/{module_id}` | admin | Update name / project_id |
| `DELETE` | `/modules/{module_id}` | admin | Delete module |

```json
{
  "name": "Authentication",
  "project_id": 1
}
```

---

## Bugs

| Method | Path | Who | Description |
|--------|------|-----|-------------|
| `POST` | `/bugs/` | any authenticated | Create bug |
| `GET` | `/bugs/` | any | List bugs |
| `GET` | `/bugs/{bug_id}` | any | Get bug |
| `PUT` | `/bugs/{bug_id}` | reporter (while `open`) or manager/admin | Edit descriptive fields only |
| `DELETE` | `/bugs/{bug_id}` | admin | Delete bug (also clears its activity logs) |
| `POST` | `/bugs/{bug_id}/transitions` | depends on edge | Change status along the legal graph |
| `PATCH` | `/bugs/{bug_id}/assignment` | manager/admin | Assign developer; sets status to `assigned` |
| `PATCH` | `/bugs/{bug_id}/priority` | manager/admin | Change priority |

### Create bug

Server always sets: `status=open`, `priority=medium`, `assigned_to=null`, `created_by=<current user>`.  
Clients must **not** send status, priority, assigned_to, or created_by.

```http
POST /bugs/
```

```json
{
  "title": "Login button does not work",
  "description": "When the user clicks the login button, nothing happens.",
  "severity": "high",
  "project_id": 1,
  "module_id": 1
}
```

```json
{
  "id": 1,
  "title": "Login button does not work",
  "description": "When the user clicks the login button, nothing happens.",
  "severity": "high",
  "priority": "medium",
  "status": "open",
  "project_id": 1,
  "module_id": 1,
  "created_by": 7,
  "assigned_to": null,
  "created_at": "2026-07-27T12:00:00",
  "updated_at": null,
  "resolved_at": null
}
```

### Update bug (descriptive fields only)

```json
{
  "title": "Login button ignored on first click",
  "description": "…",
  "severity": "critical",
  "project_id": 1,
  "module_id": 2
}
```

Status, assignment, and priority must use the dedicated endpoints below.

### Assign bug

Allowed only when status is `open` or `reopened`. Assignee must have role `developer`. Assignment also moves the bug to `assigned`.

```http
PATCH /bugs/1/assignment
```

```json
{
  "assigned_to": 2
}
```

### Change priority

```http
PATCH /bugs/1/priority
```

```json
{
  "priority": "urgent"
}
```

### Transition status

```http
POST /bugs/1/transitions
```

```json
{
  "to_status": "in_progress"
}
```

**Legal transitions and actors**

| From | To | Actor |
|------|----|-------|
| `assigned` | `in_progress` | Assigned developer |
| `in_progress` | `resolved` | Assigned developer |
| `resolved` | `testing` | Reporter or manager/admin |
| `testing` | `closed` | Reporter or manager/admin |
| `testing` | `reopened` | Reporter or manager/admin |

Leaving `open` / `reopened` is done via **assignment**, not `/transitions`. Illegal edges return `409`; wrong actor returns `403`.

---

## Comments

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/comments/` | Create comment (`user_id` = current user) |
| `GET` | `/comments/` | List all comments |
| `GET` | `/comments/{comment_id}` | Get one comment |

```json
{
  "bug_id": 1,
  "comment_text": "Reproduced on Chrome 126."
}
```

```json
{
  "id": 1,
  "bug_id": 1,
  "user_id": 7,
  "comment_text": "Reproduced on Chrome 126.",
  "created_at": "2026-07-27T12:05:00"
}
```

There is no nested `/bugs/{bug_id}/comments` route; filter client-side or query the full list.

---

## Activity logs

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/bugs/{bug_id}/activity-logs` | History for one bug (newest first) |
| `GET` | `/activity-logs` | All activity (newest first) |

Typical `action` values: `created`, `status_changed`, `assigned_to_changed`, `priority_changed`, `{field}_changed` (e.g. `title_changed`, `severity_changed`).

```json
{
  "id": 1,
  "bug_id": 1,
  "user_id": 7,
  "action": "status_changed",
  "old_value": "assigned",
  "new_value": "in_progress",
  "created_at": "2026-07-27T12:10:00"
}
```

---

## Dashboard

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/dashboard/summary` | Totals and average resolution days |
| `GET` | `/dashboard/bug-zero` | Achieved when open bugs = 0 |
| `GET` | `/dashboard/psp/{user_id}` | Per-assignee productivity metrics |
| `GET` | `/dashboard/module-risk` | Heuristic High / Medium / Low per module |

### Summary

```json
{
  "total_bugs": 25,
  "open_bugs": 8,
  "closed_bugs": 12,
  "critical_bugs": 2,
  "average_resolution_time_days": 2.4
}
```

### Bug zero

```json
{
  "achieved": false,
  "status": "Not Achieved",
  "open_bugs": 8,
  "critical_open_bugs": 1
}
```

### Module risk (heuristic)

Score: `(critical × 3) + (reopened × 2) + (total × 0.5)`  
High if `critical ≥ 3` or `score ≥ 12`; Medium if any critical/reopen or `total ≥ 5`; else Low.

```json
[
  {
    "module": "Authentication",
    "module_id": 1,
    "total_bugs": 15,
    "critical_bugs": 4,
    "reopened_bugs": 3,
    "risk": "High"
  }
]
```

---

## Bug prediction (ML)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/prediction/train` | Train / retrain RandomForest on DB + synthetic samples |
| `GET` | `/prediction/status` | Whether a model file exists and its classes |
| `GET` | `/prediction/modules` | Predict risk for every module (auto-trains if needed) |
| `GET` | `/prediction/modules/{module_id}` | Predict risk for one module |

Features: `total_bugs`, `open_bugs`, `critical_bugs`, `high_severity_bugs`, `reopened_bugs`, `reopen_rate`.

```json
{
  "module_id": 1,
  "module": "Authentication",
  "predicted_risk": "High",
  "confidence": 0.82,
  "probabilities": {
    "High": 0.82,
    "Medium": 0.14,
    "Low": 0.04
  },
  "features": {
    "total_bugs": 15,
    "open_bugs": 6,
    "critical_bugs": 4,
    "high_severity_bugs": 5,
    "reopened_bugs": 3,
    "reopen_rate": 0.2
  },
  "model_used": true
}
```

---

## Health

| Method | Path | Auth | Response |
|--------|------|------|----------|
| `GET` | `/` | Public | `{ "message": "Bug Tracking System API is running" }` |
| `GET` | `/health` | Public | `{ "status": "healthy" }` |
