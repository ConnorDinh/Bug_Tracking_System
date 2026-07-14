"""Bug creation forces status/creator/assignment; validation and PUT editing rules."""

from app.tests.helpers import create_bug


def test_create_bug_forces_open_unassigned_and_creator(client, reporter_headers, reporter, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    assert bug["status"] == "open"
    assert bug["assigned_to"] is None
    assert bug["created_by"] == reporter.id
    assert bug["priority"] == "medium"


def test_create_bug_ignores_client_supplied_status_and_assignment(
    client, reporter_headers, developer, project, module
):
    response = client.post(
        "/bugs/",
        json={
            "title": "Sneaky bug",
            "description": "Trying to smuggle fields",
            "severity": "high",
            "project_id": project.id,
            "module_id": module.id,
            "status": "closed",
            "assigned_to": developer.id,
            "created_by": 9999,
            "priority": "urgent",
        },
        headers=reporter_headers,
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "open"
    assert body["assigned_to"] is None
    assert body["priority"] == "medium"


def test_create_bug_blank_title_fails(client, reporter_headers, project, module):
    response = client.post(
        "/bugs/",
        json={
            "title": "   ",
            "description": "desc",
            "severity": "high",
            "project_id": project.id,
            "module_id": module.id,
        },
        headers=reporter_headers,
    )
    assert response.status_code == 422


def test_create_bug_missing_module_fails(client, reporter_headers, project):
    response = client.post(
        "/bugs/",
        json={
            "title": "Bug",
            "description": "desc",
            "severity": "high",
            "project_id": project.id,
            "module_id": 999999,
        },
        headers=reporter_headers,
    )
    assert response.status_code == 404


def test_create_bug_unauthenticated_fails(client, project, module):
    response = client.post(
        "/bugs/",
        json={
            "title": "Bug",
            "description": "desc",
            "severity": "high",
            "project_id": project.id,
            "module_id": module.id,
        },
    )
    assert response.status_code == 401


def test_creator_can_edit_own_open_bug(client, reporter_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = client.put(
        f"/bugs/{bug['id']}",
        json={"title": "Updated title"},
        headers=reporter_headers,
    )
    assert response.status_code == 200
    assert response.json()["title"] == "Updated title"


def test_other_reporter_cannot_edit_bug(client, reporter_headers, developer_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = client.put(
        f"/bugs/{bug['id']}",
        json={"title": "Hijacked title"},
        headers=developer_headers,
    )
    assert response.status_code == 403


def test_manager_can_edit_bug_regardless_of_status(client, reporter_headers, manager_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = client.put(
        f"/bugs/{bug['id']}",
        json={"title": "Manager edited"},
        headers=manager_headers,
    )
    assert response.status_code == 200


def test_put_cannot_change_status_or_assignment(client, reporter_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = client.put(
        f"/bugs/{bug['id']}",
        json={"title": "Still open", "status": "closed", "assigned_to": 1},
        headers=reporter_headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "open"
    assert body["assigned_to"] is None
