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
POST /bugs
GET /bugs
GET /bugs/{bug_id}
PUT /bugs/{bug_id}
DELETE /bugs/{bug_id}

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

Request body:

{
  "title": "Login button does not work",
  "description": "When the user clicks the login button, nothing happens.",
  "severity": "High",
  "priority": "High",
  "status": "Open",
  "project_id": 1,
  "module_id": 1,
  "assigned_to": 2
}

Response:

{
  "id": 1,
  "title": "Login button does not work",
  "status": "Open",
  "severity": "High",
  "priority": "High",
  "module_id": 1,
  "assigned_to": 2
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