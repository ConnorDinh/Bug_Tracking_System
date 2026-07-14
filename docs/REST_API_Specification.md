Base URL: http://localhost:8000

Authentication APIs:
POST /auth/register
POST /auth/login
GET /auth/me

User APIs:
POST /users
GET /users
GET /users/{user_id}
PUT /users/{user_id}
DELETE /users/{user_id}

Project APIs:
POST /projects
GET /projects
GET /projects/{project_id}
PUT /projects/{project_id}
DELETE /projects/{project_id}

Module APIs:
POST /modules
GET /modules
GET /modules/{module_id}
PUT /modules/{module_id}
DELETE /modules/{module_id}

Bug APIs:
POST /bugs                          (any authenticated user; always created Open/unassigned)
GET /bugs
GET /bugs/{bug_id}
PUT /bugs/{bug_id}                  (descriptive fields only: title/description/severity/project_id/module_id)
DELETE /bugs/{bug_id}               (admin only)
POST /bugs/{bug_id}/transitions     (body: {"to_status": "..."} — actor depends on the transition)
PATCH /bugs/{bug_id}/assignment     (body: {"assigned_to": <user_id>} — manager/admin only)
PATCH /bugs/{bug_id}/priority       (body: {"priority": "..."} — manager/admin only)

Activity Log APIs:
GET /bugs/{bug_id}/activity-logs
GET /activity-logs

Comment APIs:
POST /bugs/{bug_id}/comments
GET /bugs/{bug_id}/comments

Dashboard APIs:
GET /dashboard/summary
GET /dashboard/bug-zero
GET /dashboard/psp/{user_id}
GET /dashboard/module-risk

Bug Prediction APIs:
POST /prediction/train
GET /prediction/status
GET /prediction/modules
GET /prediction/modules/{module_id}

Example: Create Bug
POST /bugs

Request body (status, priority, assigned_to, and created_by are never accepted here —
new bugs are always Open, unassigned, and owned by the authenticated caller):

{
  "title": "Login button does not work",
  "description": "When the user clicks the login button, nothing happens.",
  "severity": "high",
  "project_id": 1,
  "module_id": 1
}

Response:

{
  "id": 1,
  "title": "Login button does not work",
  "status": "open",
  "severity": "high",
  "priority": "medium",
  "module_id": 1,
  "created_by": 7,
  "assigned_to": null
}

Example: Assign Bug
PATCH /bugs/1/assignment   (manager/admin only)

Request body:

{
  "assigned_to": 2
}

Example: Transition Bug
POST /bugs/1/transitions

Request body:

{
  "to_status": "in_progress"
}
Example: Dashboard Summary
GET /dashboard/summary

Response:

{
  "total_bugs": 25,
  "open_bugs": 8,
  "closed_bugs": 12,
  "critical_bugs": 2,
  "average_resolution_time_days": 2.4
}
Example: Module Risk Prediction
GET /dashboard/module-risk

Response:

[
  {
    "module": "Authentication",
    "total_bugs": 15,
    "critical_bugs": 4,
    "reopened_bugs": 3,
    "risk": "High"
  },
  {
    "module": "Dashboard",
    "total_bugs": 7,
    "critical_bugs": 1,
    "reopened_bugs": 1,
    "risk": "Medium"
  }
]