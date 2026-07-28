# Bug Tracking System

CS 4398 Software Engineering project — a full-stack app for reporting, assigning, tracking, and analyzing software bugs.

**Team:** Marcio Bratfisch Jr., Connor Dinh, Ryder Edwards

---

## Features

- **Auth & RBAC** — JWT login/register with roles: `reporter`, `developer`, `manager`, `admin`
- **Bug lifecycle** — create bugs, assign developers, change priority, and move status along an enforced workflow
- **Comments & activity logs** — discussion on bugs plus a full audit trail of changes
- **Projects & modules** — organize defects by project/module (admin-managed)
- **Dashboard** — summary stats, Bug Zero status, and per-developer PSP metrics
- **Module risk** — heuristic risk ranking and ML prediction (scikit-learn RandomForest)

---

## Tech stack

| Layer | Stack |
|-------|--------|
| Frontend | React (Vite), React Router, Axios, Recharts |
| Backend | FastAPI, SQLAlchemy, SQLite, Pydantic, JWT (python-jose), bcrypt |
| ML | scikit-learn, joblib |
| Tests | pytest + FastAPI TestClient |

---

## Project structure

```
Bug_Tracking_System/
├── backend/                 # FastAPI API
│   ├── app/
│   │   ├── main.py          # App entry, CORS, routers
│   │   ├── routers/         # HTTP endpoints
│   │   ├── models/          # SQLAlchemy ORM
│   │   ├── schemas/         # Pydantic request/response models
│   │   ├── services/        # Workflow, activity log, ML prediction
│   │   ├── core/            # Config, security, roles, authorization
│   │   ├── ml/              # Saved prediction model (.joblib)
│   │   └── tests/           # pytest suite
│   ├── requirements.txt
│   ├── pytest.ini
│   └── .env.example
├── frontend/                # React SPA
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── services/
│       ├── context/
│       └── api/
└── docs/                    # Specs and diagrams
```

---

## Prerequisites

- Python 3.11+ (3.13 works)
- Node.js 18+
- npm

---

## Setup

### 1. Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
# source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env          # Windows
# cp .env.example .env          # macOS / Linux
```

Edit `.env` and set a real `SECRET_KEY` for anything beyond local demos.

Start the API:

```bash
uvicorn app.main:app --reload
```

- API: http://localhost:8000  
- Swagger UI: http://localhost:8000/docs  
- SQLite DB file is created automatically at `backend/bug_tracking.db`

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173  

API base URL defaults to `http://localhost:8000` (`frontend/.env` → `VITE_API_URL`).

---

## Running tests

From the `backend` directory (with the venv active):

```bash
cd backend
pytest
```

You can also run from `backend/app`; `pytest.ini` and `conftest.py` set up the `app` package path either way.

---

## Roles & bug workflow

| Role | Typical capabilities |
|------|----------------------|
| Reporter | Register/report bugs, comment, edit own open bugs, move testing → closed/reopened |
| Developer | Work assigned bugs (`assigned` → `in_progress` → `resolved`) |
| Manager | Assign bugs, change priority, dashboard / risk views, broader edit rights |
| Admin | All of the above plus manage users, projects, and modules |

**Status flow (simplified):**  
`open` → (assign) → `assigned` → `in_progress` → `resolved` → `testing` → `closed` or `reopened`  
(Reopened bugs are reassigned to continue.)

Public registration always creates a **reporter**. Only an admin can change roles afterward.

---

## Documentation

| Doc | Contents |
|-----|----------|
| [docs/REST_API_Specification.md](docs/REST_API_Specification.md) | Endpoints, auth, payloads, workflow rules |
| [docs/Backend_Documentation.md](docs/Backend_Documentation.md) | Backend layout and behavior |
| [docs/ER_Diagram.md](docs/ER_Diagram.md) | Database entities |
| [docs/Use_Case_Diagram.md](docs/Use_Case_Diagram.md) | Actors and use cases |
| [docs/UI_Wireframes.md](docs/UI_Wireframes.md) | UI wireframes |

---

## Quick smoke check

1. Start backend and frontend as above  
2. Register at http://localhost:5173  
3. Have an admin create a project and module (Swagger or Users/admin flow)  
4. Report a bug, assign a developer, walk the status transitions  
5. Open Dashboard for Bug Zero / summary and module risk
