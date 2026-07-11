# Bug Tracking System — Frontend (Group 3)

React frontend for the Bug Tracking System (CS Software Engineering group project).

Team: Marcio Bratfisch Jr., Connor Dinh, Ryder Edwards

## Features implemented

- Login / Register with role selection (reporter, developer, manager, admin)
- Bug list with search + filters (status, priority, severity, module, assignee) and a "My bugs" shortcut
- Create bug form (title, description, severity, priority, module)
- Bug detail page with enforced status workflow (Open → In Progress → Resolved → Closed / Reopened), assignment and priority controls for managers/admins, comments, and full change history
- Dashboard with summary stats and the **Bug Zero** indicator
- **Module Risk** page (bug prediction feature)
- **Developer Performance (PSP)** dashboard

## Running locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

The app runs at http://localhost:5173 and proxies all `/api/*` requests to the
backend at `http://localhost:8000` (see `vite.config.js` — change the target if
the Flask/FastAPI server runs on a different port).

## API contract the frontend expects

All endpoints are relative to the backend root (the `/api` prefix is stripped by the dev proxy). Authenticated requests send `Authorization: Bearer <token>`.

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/register` | `{name, email, password, role}` |
| POST | `/auth/login` | returns `{token, user: {id, name, email, role}}` |
| GET | `/bugs` | query params: `status, priority, severity, module_id, assigned_to, search` |
| POST | `/bugs` | `{title, description, severity, priority, module_id}` → returns created bug |
| GET | `/bugs/{id}` | bug object, ideally with `comments`, `module_name`, `assigned_to_name`, `created_by_name` |
| PUT | `/bugs/{id}` | partial update: `{status}` or `{assigned_to}` or `{priority}` |
| DELETE | `/bugs/{id}` | admin only |
| POST | `/bugs/{id}/comments` | `{comment_text}` |
| GET | `/bugs/{id}/history` | list of `{id, changed_at, user_name, field_changed, old_value, new_value}` |
| GET | `/modules` | `[{id, project_id, name}]` |
| GET | `/users` | `[{id, name, role}]` |
| GET | `/dashboard/summary` | `{open_bugs, open_critical_bugs, high_priority_open_bugs, resolved_this_week, avg_resolution_days, overdue_bugs}` |
| GET | `/modules/risk` | `[{module_id, module_name, total_bugs, critical_bugs, reopened_bugs, avg_fix_days, risk_level}]` |
| GET | `/developers/stats` | `[{user_id, name, assigned_bugs, resolved_bugs, reopened_bugs, avg_fix_days, defect_removal_rate}]` |

Risk levels for `/modules/risk` follow the SRS: 0–3 bugs = Low, 4–9 = Medium, 10+ = High.

## Project structure

```
src/
  api.js                  # all backend calls in one place
  App.jsx                 # routes
  context/AuthContext.jsx # login session (token + user)
  components/             # Navbar, badges, route guard
  pages/                  # Login, Register, Dashboard, BugList,
                          # BugDetail, CreateBug, ModuleRisk, DeveloperStats
  styles.css
```
