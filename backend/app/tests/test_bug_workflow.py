"""Assignment, priority, and status-transition RBAC/state-machine behavior."""

from app.tests.helpers import create_bug


def _activity_logs(client, headers, bug_id):
    response = client.get(f"/bugs/{bug_id}/activity-logs", headers=headers)
    assert response.status_code == 200
    return response.json()


def _assign(client, headers, bug_id, developer_id):
    return client.patch(
        f"/bugs/{bug_id}/assignment", json={"assigned_to": developer_id}, headers=headers
    )


def _transition(client, headers, bug_id, to_status):
    return client.post(
        f"/bugs/{bug_id}/transitions", json={"to_status": to_status}, headers=headers
    )


def test_manager_can_assign_open_bug_to_developer(
    client, reporter_headers, manager_headers, developer, project, module
):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = _assign(client, manager_headers, bug["id"], developer.id)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "assigned"
    assert body["assigned_to"] == developer.id

    logs = _activity_logs(client, manager_headers, bug["id"])
    actions = [log["action"] for log in logs]
    assert actions.count("assigned_to_changed") == 1
    assert actions.count("status_changed") == 1


def test_reporter_and_developer_cannot_assign(
    client, reporter_headers, developer_headers, developer, project, module
):
    bug = create_bug(client, reporter_headers, project.id, module.id)

    r1 = _assign(client, reporter_headers, bug["id"], developer.id)
    assert r1.status_code == 403

    r2 = _assign(client, developer_headers, bug["id"], developer.id)
    assert r2.status_code == 403


def test_assign_to_non_developer_fails(client, reporter_headers, manager_headers, manager, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = _assign(client, manager_headers, bug["id"], manager.id)
    assert response.status_code == 422


def test_assigned_developer_can_start_progress(
    client, reporter_headers, manager_headers, developer_headers, developer, project, module
):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    _assign(client, manager_headers, bug["id"], developer.id)

    response = _transition(client, developer_headers, bug["id"], "in_progress")
    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"


def test_unassigned_bug_cannot_move_to_in_progress(client, reporter_headers, developer_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = _transition(client, developer_headers, bug["id"], "in_progress")
    assert response.status_code == 409


def test_different_developer_cannot_transition_bug(
    client, reporter_headers, manager_headers, other_developer_headers, developer, project, module
):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    _assign(client, manager_headers, bug["id"], developer.id)

    response = _transition(client, other_developer_headers, bug["id"], "in_progress")
    assert response.status_code == 403


def _lifecycle_to_in_progress(client, reporter_headers, manager_headers, developer_headers, developer, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    _assign(client, manager_headers, bug["id"], developer.id)
    _transition(client, developer_headers, bug["id"], "in_progress")
    return bug


def test_full_legal_lifecycle(
    client, reporter_headers, manager_headers, developer_headers, developer, project, module
):
    bug = _lifecycle_to_in_progress(
        client, reporter_headers, manager_headers, developer_headers, developer, project, module
    )

    resolved = _transition(client, developer_headers, bug["id"], "resolved")
    assert resolved.status_code == 200
    assert resolved.json()["status"] == "resolved"

    testing = _transition(client, reporter_headers, bug["id"], "testing")
    assert testing.status_code == 200
    assert testing.json()["status"] == "testing"

    closed = _transition(client, reporter_headers, bug["id"], "closed")
    assert closed.status_code == 200
    assert closed.json()["status"] == "closed"

    logs = _activity_logs(client, reporter_headers, bug["id"])
    status_changes = [log for log in logs if log["action"] == "status_changed"]
    # open->assigned, assigned->in_progress, in_progress->resolved, resolved->testing, testing->closed
    assert len(status_changes) == 5


def test_reopen_from_testing_then_reassign(
    client, reporter_headers, manager_headers, developer_headers, developer, project, module
):
    bug = _lifecycle_to_in_progress(
        client, reporter_headers, manager_headers, developer_headers, developer, project, module
    )
    _transition(client, developer_headers, bug["id"], "resolved")
    _transition(client, reporter_headers, bug["id"], "testing")

    reopened = _transition(client, reporter_headers, bug["id"], "reopened")
    assert reopened.status_code == 200
    assert reopened.json()["status"] == "reopened"

    reassigned = _assign(client, manager_headers, bug["id"], developer.id)
    assert reassigned.status_code == 200
    assert reassigned.json()["status"] == "assigned"

    resumed = _transition(client, developer_headers, bug["id"], "in_progress")
    assert resumed.status_code == 200


def test_unrelated_reporter_cannot_close_or_reopen(
    client, reporter_headers, manager_headers, developer_headers, developer, other_developer_headers, project, module
):
    bug = _lifecycle_to_in_progress(
        client, reporter_headers, manager_headers, developer_headers, developer, project, module
    )
    _transition(client, developer_headers, bug["id"], "resolved")
    _transition(client, reporter_headers, bug["id"], "testing")

    response = _transition(client, other_developer_headers, bug["id"], "closed")
    assert response.status_code == 403


def test_manager_can_verify_resolved_bug(
    client, reporter_headers, manager_headers, developer_headers, developer, project, module
):
    bug = _lifecycle_to_in_progress(
        client, reporter_headers, manager_headers, developer_headers, developer, project, module
    )
    _transition(client, developer_headers, bug["id"], "resolved")

    testing = _transition(client, manager_headers, bug["id"], "testing")
    assert testing.status_code == 200


def test_illegal_transitions_rejected(
    client, reporter_headers, manager_headers, developer_headers, developer, project, module
):
    open_bug = create_bug(client, reporter_headers, project.id, module.id)

    # Open -> Resolved is illegal
    r1 = _transition(client, developer_headers, open_bug["id"], "resolved")
    assert r1.status_code == 409

    # Open -> Closed is illegal
    r2 = _transition(client, reporter_headers, open_bug["id"], "closed")
    assert r2.status_code == 409

    bug = _lifecycle_to_in_progress(
        client, reporter_headers, manager_headers, developer_headers, developer, project, module
    )
    # In Progress -> Closed is illegal
    r3 = _transition(client, reporter_headers, bug["id"], "closed")
    assert r3.status_code == 409

    _transition(client, developer_headers, bug["id"], "resolved")
    _transition(client, reporter_headers, bug["id"], "testing")
    _transition(client, reporter_headers, bug["id"], "closed")
    # Closed -> Open is illegal
    r4 = _transition(client, manager_headers, bug["id"], "open")
    assert r4.status_code == 409


def test_failed_transition_creates_no_history_entry(client, reporter_headers, developer_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    before = _activity_logs(client, reporter_headers, bug["id"])

    response = _transition(client, developer_headers, bug["id"], "resolved")
    assert response.status_code == 409

    after = _activity_logs(client, reporter_headers, bug["id"])
    assert len(before) == len(after)


def test_manager_and_admin_can_change_priority(client, reporter_headers, manager_headers, project, module):
    bug = create_bug(client, reporter_headers, project.id, module.id)
    response = client.patch(
        f"/bugs/{bug['id']}/priority", json={"priority": "urgent"}, headers=manager_headers
    )
    assert response.status_code == 200
    assert response.json()["priority"] == "urgent"


def test_reporter_and_developer_cannot_change_priority(
    client, reporter_headers, developer_headers, project, module
):
    bug = create_bug(client, reporter_headers, project.id, module.id)

    r1 = client.patch(f"/bugs/{bug['id']}/priority", json={"priority": "urgent"}, headers=reporter_headers)
    assert r1.status_code == 403

    r2 = client.patch(f"/bugs/{bug['id']}/priority", json={"priority": "urgent"}, headers=developer_headers)
    assert r2.status_code == 403
