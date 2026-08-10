# MacroCoach Backend Documentation

This directory explains the current FastAPI foundation in a recommended learning order. Each guide links to the source file and includes technical details, interview language, and honest limitations.

## Recommended reading order

1. [`settings.md`](settings.md) — how configuration becomes typed Python data
2. [`main.md`](main.md) — how the application is constructed
3. [`middleware.md`](middleware.md) — what wraps every request
4. [`logging.md`](logging.md) — how request events become structured JSON
5. [`errors.md`](errors.md) — how exceptions become safe HTTP responses
6. [`health-route.md`](health-route.md) — how the first endpoint works
7. [`testing.md`](testing.md) — how the request stack is verified
8. [`pyproject.md`](pyproject.md) — dependencies, packaging, and tool configuration
9. [`environment.md`](environment.md) — public configuration names and secret boundaries
10. [`automation.md`](automation.md) — local Make commands and GitHub Actions CI
11. [`packages.md`](packages.md) — Python package markers and module boundaries

## Current backend execution flow

```text
Developer starts Uvicorn
  -> Uvicorn imports app.main:app
  -> create_app() loads Settings
  -> structured logging is configured
  -> FastAPI is constructed
  -> CORS and RequestContextMiddleware are attached
  -> global exception handlers are registered
  -> health router is included

Client sends GET /health
  -> request middleware reads or generates X-Request-ID
  -> middleware starts elapsed-time measurement
  -> FastAPI matches the health route
  -> route reads application settings and request state
  -> route returns HealthResponse
  -> FastAPI validates and serializes JSON
  -> middleware adds X-Request-ID to response
  -> middleware writes a structured completion log
  -> Uvicorn returns the HTTP response
```

## What is actually implemented

- FastAPI application factory
- Typed environment settings
- Environment-based debug/documentation behavior
- CORS policy
- Request correlation IDs
- Request duration measurements
- Structured JSON logs
- Central validation and unexpected-error responses
- Typed health response
- Health endpoint
- Three API integration tests
- Ruff, Mypy, and Pytest configuration
- Local Make commands
- GitHub Actions verification

## What is not implemented

- PostgreSQL connection
- SQLAlchemy models or sessions
- Alembic migrations
- Supabase Auth integration
- JWT verification
- Authorization or RLS policies
- Profile endpoints
- USDA food provider
- Diary or nutrition calculations
- OpenAI integration
- Deployment

Do not claim these unfinished capabilities during an interview.

## Sixty-second interview summary

> We built the initial backend as a FastAPI modular monolith. An application factory accepts injected Pydantic settings, configures environment-specific structured logging, attaches CORS and request-context middleware, registers centralized exception handlers, and mounts typed routers. Each request receives a correlation ID and latency measurement. The first health endpoint uses a Pydantic response contract and is tested through FastAPI's in-process HTTP client with isolated test settings. Ruff, strict Mypy, and Pytest run locally and in GitHub Actions. The next vertical slice is Supabase JWT verification and a PostgreSQL-backed user profile with RLS and cross-user authorization tests.

## Core design principles

### Composition over hidden initialization

`main.py` explicitly connects settings, middleware, handlers, and routers. Infrastructure should not initialize unexpectedly merely because a module was imported.

### Thin route handlers

Routes should validate transport input, obtain authenticated context, call an application service, and serialize output. They should not grow into files containing SQL, provider calls, and business rules together.

### Typed boundaries

Pydantic validates data at runtime boundaries. Mypy analyzes internal source relationships before runtime. Both are useful; neither replaces the other.

### Centralized cross-cutting behavior

Request logging and error formatting belong in middleware/handlers rather than being copied into every endpoint.

### Honest tests

Tests should state exactly which layers they exercise. Current health tests do not prove database or authentication security.

### Server-side secrets and business rules

Database credentials, USDA/OpenAI keys, authorization, and authoritative nutrition calculations belong on the backend, not in the mobile bundle.

## Questions to practice

1. What is the difference between Uvicorn and FastAPI?
2. Why use an application factory?
3. How are test settings isolated from local `.env` values?
4. What runs before and after an endpoint?
5. Why use a monotonic performance clock?
6. Why re-raise exceptions from middleware?
7. What is the difference between an internal stack trace and a public error response?
8. How do `response_model` and a return annotation differ?
9. What is liveness versus readiness?
10. Why are runtime and development dependencies separated?
11. What does strict Mypy provide that Pydantic does not?
12. What does CORS do, and why is it not authorization?
13. Why is a request ID useful across the frontend and backend?
14. What quality checks run in CI?
15. What would you build next without weakening the current boundaries?

