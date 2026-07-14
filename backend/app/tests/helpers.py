"""Shared test helper functions. Kept out of conftest.py so importing it from
test modules doesn't risk pytest loading conftest.py as a second module
instance (which would silently rebind app.dependency_overrides to a
different, table-less test database)."""


def create_bug(client, headers, project_id, module_id, title="A bug"):
    response = client.post(
        "/bugs/",
        json={
            "title": title,
            "description": "Something is broken",
            "severity": "high",
            "project_id": project_id,
            "module_id": module_id,
        },
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()
