# Understanding `health.py`

Source file: [`apps/api/app/api/routes/health.py`](../app/api/routes/health.py)

This file contains the backend's first real HTTP endpoint.

## Complete source

```python
from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.common.settings import Settings

router = APIRouter(tags=["system"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    request_id: str


@router.get("/health", response_model=HealthResponse, summary="Check API health")
async def health(request: Request) -> HealthResponse:
    settings: Settings = request.app.state.settings
    request_id = request.state.request_id
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        request_id=request_id,
    )
```

## Lines 1–4: imports

`APIRouter` groups routes outside `main.py`.

`Request` exposes request metadata, request state, and application state.

`BaseModel` creates a Pydantic data model.

`Settings` supplies the type annotation for configuration retrieved from application state.

## Line 6: router object

```python
router = APIRouter(tags=["system"])
```

The router collects related endpoints. `tags=["system"]` groups them under “system” in Swagger/OpenAPI documentation.

Defining a router does not automatically expose it. `main.py` must include it:

```python
application.include_router(health_router)
```

## Lines 9–14: response model

```python
class HealthResponse(BaseModel):
```

This schema defines exactly what a successful response contains.

Every field is required because none has a default.

```python
status: str
service: str
version: str
environment: str
request_id: str
```

Benefits:

- Runtime validation
- JSON serialization
- Generated OpenAPI schema
- Editor/type-checker information
- Protection against accidentally returning unrelated fields

In a more constrained version, `status` could use `Literal["ok"]`, and `environment` could reuse a shared environment type.

## Line 17: route decorator

```python
@router.get("/health", response_model=HealthResponse, summary="Check API health")
```

A decorator modifies/registers the function immediately below it.

### `.get`

The endpoint responds to HTTP `GET`, which is intended for reading and should not modify server state.

### `"/health"`

This is the URL path.

### `response_model`

FastAPI validates and documents the returned response using `HealthResponse`.

### `summary`

This short description appears in generated API documentation.

## Line 18: asynchronous endpoint

```python
async def health(request: Request) -> HealthResponse:
```

FastAPI supplies the current request based on its type annotation.

The function is asynchronous. It does not currently await I/O, but async routes are appropriate for later endpoints that await database or HTTP clients.

The return annotation helps static type checking; `response_model` handles FastAPI runtime behavior.

## Line 19: application settings

```python
settings: Settings = request.app.state.settings
```

`request.app` is the FastAPI application handling this request. `state.settings` was assigned in `main.py`.

The annotation tells Mypy and editors to treat the value as `Settings`; application state itself is dynamically typed.

## Line 20: request-scoped identifier

```python
request_id = request.state.request_id
```

The custom middleware placed the ID on this request before the route executed.

Application state lives for the process. Request state lives only for one request.

## Lines 21–27: construct response

```python
return HealthResponse(...)
```

The route creates an explicit Pydantic model rather than returning a free-form dictionary.

FastAPI serializes it into JSON:

```json
{
  "status": "ok",
  "service": "MacroCoach API",
  "version": "0.1.0",
  "environment": "development",
  "request_id": "abc-123"
}
```

## Liveness versus readiness

This route is currently a **liveness** check:

> The Python process is alive and can execute a route.

It is not a complete **readiness** check:

> The process can reach every dependency needed to serve product traffic.

It does not currently check PostgreSQL, Supabase, USDA, or OpenAI.

Do not make a health route depend on optional providers unnecessarily. A future design might use:

- `/health/live`: process is alive
- `/health/ready`: required dependencies are ready

## Why the route is unversioned

Infrastructure health describes the deployed service, not a consumer business API contract. Keeping it at `/health` is common and convenient for load balancers and hosting platforms.

Product endpoints will live under `/api/v1`.

## Interview explanation

> The health module uses an `APIRouter` to keep endpoints outside the composition root and a Pydantic response model to provide runtime validation and OpenAPI documentation. The route reads process-wide settings from application state and a correlation ID from request state. It is currently a liveness endpoint, not a dependency-readiness check.

## Current limitations

1. No database readiness check exists.
2. Application-state settings are dynamically retrieved.
3. `status` and `environment` could use narrower types.
4. No caching headers are explicitly defined.
5. Exposing environment/version is useful for development but should be reviewed against production information-disclosure policy.
