# Understanding `test_health.py`

Source file: [`apps/api/tests/test_health.py`](../tests/test_health.py)

These tests exercise the API through an in-process HTTP client. They verify the route, middleware, settings injection, and response serialization together.

## Complete source

```python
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
```

## Imports

`TestClient` sends HTTP-style requests directly to the ASGI application without opening a real network port.

`Settings` creates deterministic test configuration.

`create_app` constructs a fresh application for the test client.

## `build_client`

```python
def build_client() -> TestClient:
```

This helper avoids repeating application setup in every test.

```python
settings = Settings(app_env="test", app_debug=False, _env_file=None)
```

The settings are explicit:

- Environment is `test`.
- Debug is disabled.
- `_env_file=None` tells Pydantic not to read a developer `.env` file.

This prevents local configuration from making tests behave differently across machines.

```python
return TestClient(create_app(settings))
```

The settings object is injected through the application factory. This is one major reason the factory exists.

## Test 1: response contract

```python
def test_health_returns_service_metadata_and_request_id() -> None:
```

Pytest discovers functions whose names begin with `test_`.

The `-> None` annotation states that the test returns no useful value. A test passes by completing its assertions without raising.

```python
with build_client() as client:
```

The context manager runs application startup/shutdown behavior correctly. This will matter once the app has lifespan-managed database resources.

```python
response = client.get("/health")
```

This request travels through:

```text
TestClient -> middleware -> route -> Pydantic serialization -> middleware -> response
```

```python
assert response.status_code == 200
```

An assertion raises `AssertionError` when false, causing the test to fail.

The dictionary equality assertion verifies all response fields together.

```python
"request_id": response.headers["X-Request-ID"]
```

This proves the body and header use the same generated ID.

## Test 2: preserve caller ID

```python
headers={"X-Request-ID": "mobile-test-request"}
```

The test supplies a valid correlation ID and verifies it survives in both header and body.

This tests the accepted branch of the middleware's conditional expression.

## Test 3: replace oversized ID

```python
"a" * 129
```

Python repeats the character 129 times. The middleware accepts at most 128 characters.

The assertion verifies the response does not echo the oversized input.

This is a boundary-value test: it exercises behavior immediately outside the permitted boundary.

A more complete set would also test lengths 0, 1, 128, and 129.

## Unit, integration, and end-to-end terminology

These tests are best described as small API integration tests because they combine multiple application layers in memory.

A pure unit test might call a nutrient-calculation function directly with no FastAPI app.

A fuller integration test might use a real temporary PostgreSQL database.

An end-to-end test might run deployed mobile/backend/database systems and perform an entire user journey.

The labels are less important than clearly stating what dependencies and behaviors are covered.

## What these tests prove

- App factory accepts injected settings.
- Health route is registered.
- Test environment appears in the response.
- Middleware generates/preserves/replaces request IDs.
- Pydantic/FastAPI serialize the response.
- Response header is added.

## What they do not prove

- PostgreSQL connectivity
- Supabase JWT verification
- Row Level Security
- Cross-user authorization
- Food normalization
- Nutrition math
- External provider behavior
- Deployment behavior

## Interview explanation

> Our foundation tests use FastAPI's in-process TestClient with an application created from explicit test settings. Disabling dotenv loading makes them deterministic across machines. Because requests pass through the ASGI app, the tests cover route registration, middleware, response serialization, and correlation headers together. Boundary tests verify valid and oversized request-ID behavior.

## Current limitations

1. Only the health path is tested.
2. Error handlers do not have direct tests.
3. CORS behavior is not tested.
4. Boundary coverage for request ID length is incomplete.
5. No fixtures or database isolation strategy exists yet.
6. The installed stack currently emits an upstream TestClient deprecation warning that should be handled during dependency upgrades.

