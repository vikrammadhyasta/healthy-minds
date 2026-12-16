from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"


def test_researcher_endpoints_require_auth():
    for path in ["/api/v1/researcher/summary", "/api/v1/researcher/participants"]:
        response = client.get(path)
        assert response.status_code == 401


def test_login_rejects_invalid_credentials():
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "wrong@example.com", "password": "WrongPassword123!"},
    )
    assert response.status_code == 401
