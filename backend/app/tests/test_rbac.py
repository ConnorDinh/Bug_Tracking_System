"""Admin-only RBAC on user/project/module mutation routes."""

import pytest


@pytest.mark.parametrize("actor", ["reporter_headers", "developer_headers", "manager_headers"])
def test_non_admin_cannot_create_project(client, actor, request):
    headers = request.getfixturevalue(actor)
    response = client.post("/projects/", json={"name": "New Project"}, headers=headers)
    assert response.status_code == 403


def test_admin_can_create_project(client, admin_headers):
    response = client.post("/projects/", json={"name": "New Project"}, headers=admin_headers)
    assert response.status_code == 200


@pytest.mark.parametrize("actor", ["reporter_headers", "developer_headers", "manager_headers"])
def test_non_admin_cannot_create_module(client, actor, request, project):
    headers = request.getfixturevalue(actor)
    response = client.post(
        "/modules/", json={"name": "New Module", "project_id": project.id}, headers=headers
    )
    assert response.status_code == 403


def test_admin_can_create_module(client, admin_headers, project):
    response = client.post(
        "/modules/", json={"name": "New Module", "project_id": project.id}, headers=admin_headers
    )
    assert response.status_code == 200


@pytest.mark.parametrize("actor", ["reporter_headers", "developer_headers", "manager_headers"])
def test_non_admin_cannot_change_user_role(client, actor, request, developer):
    headers = request.getfixturevalue(actor)
    response = client.put(
        f"/users/{developer.id}", json={"role": "manager"}, headers=headers
    )
    assert response.status_code == 403


def test_admin_can_change_user_role(client, admin_headers, developer):
    response = client.put(
        f"/users/{developer.id}", json={"role": "manager"}, headers=admin_headers
    )
    assert response.status_code == 200
    assert response.json()["role"] == "manager"


def test_any_authenticated_user_can_read_projects(client, reporter_headers, project):
    response = client.get("/projects/", headers=reporter_headers)
    assert response.status_code == 200
