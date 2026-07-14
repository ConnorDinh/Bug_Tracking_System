# Backend Documentation

Base URL: `http://localhost:8000`  
Interactive docs: `http://localhost:8000/docs`

## Overview

The backend is a **FastAPI** application with **SQLAlchemy** (SQLite), **JWT auth**, CRUD APIs for bugs/projects/modules/users/comments, **activity logging**, **dashboard metrics**, and **ML module-risk prediction** (scikit-learn).

Protected routes expect:

```http
Authorization: Bearer <access_token>
```

Public routes: `/`, `/health`, `/auth/register`, `/auth/login`, `/auth/token`.

---

## How to run

```bash
cd backend
# optional: create venv and install
pip install -r requirements.txt
copy .env.example .env   # set SECRET_KEY
uvicorn app.main:app --reload
```

Database file: `backend/bug_tracking.db` (created automatically). SQLite foreign-key enforcement is enabled on every connection (`app/database/database.py`).

Run the test suite from `backend/`:

```bash
pytest app/tests -q
```

---

## Directory structure

```
backend/
├── .env / .env.example          # JWT secret and token settings
├── requirements.txt             # Python dependencies
├── bug_tracking.db              # SQLite database (runtime)
└── app/
    ├── main.py                  # App entry, CORS, routers
    ├── dependencies.py          # get_current_user (JWT)
    ├── core/                    # Config + password/JWT helpers
    ├── database/                # Engine, session, Base
    ├── models/                  # SQLAlchemy ORM tables
    ├── schemas/                 # Pydantic request/response models
    ├── routers/                 # HTTP endpoints
    ├── services/                # Business logic (logs, ML)
    └── ml/                      # Saved prediction model (.joblib)
```

---

## File reference

### Entry & shared

| File | Purpose |
|------|---------|
| `app/main.py` | Creates FastAPI app, CORS for `localhost:5173`, creates DB tables, mounts all routers, exposes `/` and `/health`. |
| `app/dependencies.py` | `OAuth2PasswordBearer` + `get_current_user`: decode JWT `sub`, load `User` or 401. |
| `app/database/database.py` | SQLite engine, `SessionLocal`, declarative `Base`, `get_db()` dependency. |
| `app/models/__init__.py` | Imports all models so `Base.metadata.create_all` registers every table. |
| `app/core/config.py` | Loads `.env`: `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`. |
| `app/core/security.py` | `hash_password` / `verify_password` (bcrypt), `create_access_token` / `decode_access_token` (python-jose). |
| `app/ml/__init__.py` | Package marker for trained models. |
| `app/ml/module_risk_model.joblib` | Persisted RandomForest (created by `POST /prediction/train`). |
| `app/services/__init__.py` | Services package marker. |

### Models (`app/models/`)

ORM mappings to database tables.

| File | Table | Main fields |
|------|-------|-------------|
| `user.py` | `users` | name, email (unique), password_hash, role, created_at |
| `project.py` | `projects` | name, description |
| `module.py` | `modules` | name, project_id (FK) |
| `bug.py` | `bugs` | title, description, severity, priority, status, project_id, module_id, created_by, assigned_to, created_at, updated_at, resolved_at |
| `comment.py` | `comments` | bug_id, user_id, comment_text, created_at |
| `activity_log.py` | `activity_logs` | bug_id, user_id, action, old_value, new_value, created_at |

### Schemas (`app/schemas/`)

Pydantic models for validation and OpenAPI.

| File | Contents |
|------|----------|
| `auth.py` | `LoginRequest`, `TokenResponse` |
| `user.py` | `UserCreate`, `UserUpdate`, `UserResponse` |
| `project.py` | `ProjectCreate`, `ProjectUpdate`, `ProjectResponse` |
| `module.py` | `ModuleCreate`, `ModuleUpdate`, `ModuleResponse` |
| `bug.py` | Enums (`Severity`, `Priority`, `Status`), `BugCreate`, `BugUpdate`, `BugResponse` |
| `comment.py` | `CommentCreate`, `CommentUpdate`, `CommentResponse` |
| `activity_log.py` | `ActivityLogResponse` |
| `dashboard.py` | `DashboardSummary`, `BugZeroStatus`, `PspMetrics`, `ModuleRisk` |
| `prediction.py` | `ModuleFeatures`, `ModulePrediction`, `TrainResponse`, `ModelStatus` |

### Routers (`app/routers/`)

| File | Prefix / paths | Auth | Role |
|------|----------------|------|------|
| `auth.py` | `/auth` | register/login public; `/me` protected | Register (always creates a reporter), login (JSON + Swagger form `/token`), current user |
| `user.py` | `/users` | Yes | Read — any authenticated user. Create/update/delete — admin only |
| `project.py` | `/projects` | Yes | Read — any authenticated user. Create/update/delete — admin only |
| `module.py` | `/modules` | Yes | Read — any authenticated user. Create/update/delete — admin only (validates project exists) |
| `bug.py` | `/bugs` | Yes | Create/read — any authenticated user. Descriptive-field edit — creator while Open, or manager/admin any time. Status/assignment/priority — see [Bug workflow & authorization](#bug-workflow--authorization) below. Delete — admin only |
| `comment.py` | `/comments` | Yes | Create + list + get comment; author always taken from the token, never the request body |
| `activity_log.py` | `/activity-logs`, `/bugs/{id}/activity-logs` | Yes | Read audit trail — any authenticated user |
| `dashboard.py` | `/dashboard` | Yes | Summary, bug-zero, PSP metrics, heuristic module-risk — any authenticated user |
| `prediction.py` | `/prediction` | Yes | Train ML model, status, predict module risk — any authenticated user |

### Services (`app/services/`)

| File | Purpose |
|------|---------|
| `activity_log.py` | `log_activity(...)` inserts an audit row; `value_to_str` normalizes enums/values for storage. |
| `bug_workflow.py` | Encodes the legal status-transition graph and the actor authorized for each edge; `transition_bug`, `assign_bug`, `change_priority` validate the actor and legality before writing, and stage exactly one activity-log row per changed field. |
| `prediction.py` | Feature extraction, heuristic labels, synthetic samples, RandomForest train/predict, model load/save via joblib. |

---

## API groups (summary)

### Authentication
- `POST /auth/register` → JWT  
- `POST /auth/login` → JWT (JSON email/password)  
- `POST /auth/token` → JWT (form, for Swagger Authorize; username = email)  
- `GET /auth/me` → current user  

### Resources
- Users, Projects, Modules: standard REST list/create/get/update/delete. Create/update/delete require admin; list/get require only authentication.
- Bugs: `POST /bugs`, `GET /bugs`, `GET /bugs/{id}` — any authenticated user. `PUT /bugs/{id}` — descriptive fields only (title/description/severity/project_id/module_id); creator while Open, or manager/admin any time. `DELETE /bugs/{id}` — admin only. Status, assignment, and priority are **not** editable through `PUT`; see below.
- Comments: create/list/get; `user_id` is always the authenticated user, never accepted from the client.

### Bug workflow & authorization

Status, assignment, and priority changes go through three dedicated endpoints instead of the generic `PUT`, so every change can be validated against the legal transition graph and the correct actor before anything is written:

| Endpoint | Purpose | Who |
|---|---|---|
| `POST /bugs/{id}/transitions` `{"to_status": "..."}` | Move the bug's status along a legal edge | Depends on the edge (see table below) |
| `PATCH /bugs/{id}/assignment` `{"assigned_to": <user_id>}` | Assign/reassign to a developer | Manager or admin |
| `PATCH /bugs/{id}/priority` `{"priority": "..."}` | Change priority | Manager or admin, any status |

Legal status transitions:

| From | To | Authorized actor |
|---|---|---|
| open | assigned | manager or admin (via `/assignment`) |
| assigned | in_progress | the assigned developer only |
| in_progress | resolved | the assigned developer only |
| resolved | testing | original reporter, manager, or admin |
| testing | closed | original reporter, manager, or admin |
| testing | reopened | original reporter, manager, or admin |
| reopened | assigned | manager or admin (via `/assignment`, reassign) |

Any other transition returns `409 Conflict`. An authenticated user attempting a transition that exists in the table but isn't theirs to make (e.g. a different developer, or a non-manager trying to assign) gets `403 Forbidden`. Assignment additionally validates the target user has the `developer` role (`422` if not), and only fires from `open` or `reopened` status. Every successful transition/assignment/priority change writes exactly one `ActivityLog` row per changed field in the same flush as the change — a rejected request writes nothing.

### Roles and registration

Four roles: `reporter`, `developer`, `manager`, `admin` (`app/core/roles.py`). `POST /auth/register` always creates a `reporter` regardless of any `role` sent in the body — only an admin can change a user's role afterward, via `PUT /users/{id}`. Route-level role checks are enforced with the `require_role(...)` FastAPI dependency (`app/core/authorization.py`); hiding a UI control is never a substitute for this.

### Activity
- `GET /bugs/{bug_id}/activity-logs`  
- `GET /activity-logs`  

Actions written by bug router include `created` and `{field}_changed`.

### Dashboard
- `GET /dashboard/summary` — totals, open/closed/critical, avg resolution days  
- `GET /dashboard/bug-zero` — achieved when open bugs = 0  
- `GET /dashboard/psp/{user_id}` — per-developer assigned/resolved/reopened metrics  
- `GET /dashboard/module-risk` — rule-based High/Medium/Low per module  

**Heuristic score:** `(critical × 3) + (reopened × 2) + (total × 0.5)`  
High if `critical ≥ 3` or `score ≥ 12`; Medium if any critical/reopen or `total ≥ 5`; else Low.

### Prediction (ML)
- `POST /prediction/train` — fit RandomForest on real + synthetic data  
- `GET /prediction/status`  
- `GET /prediction/modules`  
- `GET /prediction/modules/{module_id}`  

Features: total, open, critical, high-severity, reopened, reopen_rate. Returns risk + confidence + probabilities.

---

## Bug status & severity values

**Status:** `open`, `assigned`, `in_progress`, `resolved`, `testing`, `closed`, `reopened`  

**Severity:** `low`, `medium`, `high`, `critical`  

**Priority:** `low`, `medium`, `high`, `urgent`  

Open bugs (dashboard/prediction) = `open`, `assigned`, `in_progress`, `testing`, `reopened`.

---

## Auth flow (typical)

1. `POST /auth/register` or `/auth/login`  
2. Store `access_token`  
3. Send `Authorization: Bearer <token>` on later requests  
4. Optional: Swagger → Authorize → username = email, password = password (uses `/auth/token`)  

---

## Configuration (`.env`)

| Variable | Meaning |
|----------|---------|
| `SECRET_KEY` | JWT signing secret (change in production) |
| `ALGORITHM` | Default `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime (default 60) |

---

## Dependencies (notable)

FastAPI, Uvicorn, SQLAlchemy, Pydantic, passlib/bcrypt, python-jose, python-dotenv, email-validator, scikit-learn, joblib, pandas/numpy (ML stack).
