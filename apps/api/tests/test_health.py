from fastapi.testclient import TestClient

from app.common.settings import Settings
from app.main import create_app


def build_client() -> TestClient:
    settings = Settings(app_env="test", app_debug=False, _env_file=None)
    return TestClient(create_app(settings))


def test_health_returns_service_metadata_and_request_id() -> None:
    with build_client() as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "MacroCoach API",
        "version": "0.1.0",
        "environment": "test",
        "request_id": response.headers["X-Request-ID"],
    }


def test_health_preserves_valid_caller_request_id() -> None:
    with build_client() as client:
        response = client.get("/health", headers={"X-Request-ID": "mobile-test-request"})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "mobile-test-request"
    assert response.json()["request_id"] == "mobile-test-request"


def test_health_replaces_oversized_request_id() -> None:
    with build_client() as client:
        response = client.get("/health", headers={"X-Request-ID": "a" * 129})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] != "a" * 129
