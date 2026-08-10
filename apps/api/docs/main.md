# Understanding `main.py`

Source file: [`apps/api/app/main.py`](../app/main.py)

`main.py` is the backend's **composition root**. A composition root is the place where separately defined pieces are created and connected.

This file does not contain nutrition calculations, database queries, or authentication rules. Its responsibility is to construct the FastAPI application.

## Complete source

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.health import router as health_router
from app.common.errors import register_exception_handlers
from app.common.logging import configure_logging
from app.common.middleware import RequestContextMiddleware
from app.common.settings import Settings, get_settings


def create_app(settings: Settings | None = None) -> FastAPI:
    app_settings = settings or get_settings()
    configure_logging(app_settings.app_env)

    application = FastAPI(
        title=app_settings.app_name,
        version=app_settings.app_version,
        debug=app_settings.app_debug,
        docs_url="/docs" if app_settings.docs_enabled else None,
        redoc_url=None,
    )
    application.state.settings = app_settings

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
    )
    application.add_middleware(RequestContextMiddleware)

    register_exception_handlers(application)
    application.include_router(health_router)
    return application


app = create_app()
```

## Lines 1–2: framework imports

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
```

`FastAPI` is the main application class. An instance stores routes, middleware, exception handlers, OpenAPI settings, and application state.

`CORSMiddleware` handles browser Cross-Origin Resource Sharing rules. It answers questions such as: “May JavaScript loaded from `http://localhost:8081` call this API?”

CORS is not authentication. A non-browser client can ignore browser CORS rules, so protected endpoints still need verified JWTs and authorization.

## Lines 4–8: internal imports

```python
from app.api.routes.health import router as health_router
from app.common.errors import register_exception_handlers
from app.common.logging import configure_logging
from app.common.middleware import RequestContextMiddleware
from app.common.settings import Settings, get_settings
```

Each import represents one responsibility:

- `health_router` owns the health endpoint.
- `register_exception_handlers` controls public error responses.
- `configure_logging` configures structured logs.
- `RequestContextMiddleware` adds request IDs and timing.
- `Settings` describes configuration.
- `get_settings` loads the cached configuration object.

The alias:

```python
router as health_router
```

makes the imported variable's purpose clearer in this file. Multiple route modules will all export a variable called `router`; aliases distinguish them during assembly.

## Line 11: application factory

```python
def create_app(settings: Settings | None = None) -> FastAPI:
```

This is the **application-factory pattern**.

The parameter can be either:

- A `Settings` object
- `None`

The `|` symbol is a union type. `Settings | None` means “a Settings instance or no supplied value.”

The return annotation says the function returns a FastAPI application.

Why use a factory instead of only writing `app = FastAPI()` globally?

- Tests can inject test settings.
- Different environments can construct isolated applications.
- Application assembly stays in one function.
- Future startup dependencies can be configured consistently.

## Line 12: injected or default settings

```python
app_settings = settings or get_settings()
```

If `settings` is a supplied object, Python uses it. If it is `None`, Python calls `get_settings()`.

Normal startup:

```python
create_app()
```

Test startup:

```python
create_app(Settings(app_env="test", _env_file=None))
```

This is a simple form of dependency injection: a dependency can be supplied from outside rather than created unconditionally inside the function.

## Line 13: logging configuration

```python
configure_logging(app_settings.app_env)
```

Logging is configured before the application handles requests.

The environment determines the level:

- Development uses `DEBUG`.
- Other environments use `INFO`.

## Lines 15–21: FastAPI construction

```python
application = FastAPI(
    title=app_settings.app_name,
    version=app_settings.app_version,
    debug=app_settings.app_debug,
    docs_url="/docs" if app_settings.docs_enabled else None,
    redoc_url=None,
)
```

### `title`

The title appears in generated OpenAPI documentation.

### `version`

The application version also appears in the OpenAPI schema. It is not the same thing as `/api/v1`; one describes the deployed software, while the other versions the HTTP contract.

### `debug`

Debug mode can provide additional development behavior. It should normally be disabled in production because detailed errors can expose implementation information.

### `docs_url`

This is a conditional expression:

```python
"/docs" if app_settings.docs_enabled else None
```

If documentation is enabled, Swagger UI is available at `/docs`. If not, FastAPI does not expose it at that route.

### `redoc_url=None`

FastAPI can expose a second documentation interface called ReDoc. It is disabled to keep the foundation small.

## Line 22: application state

```python
application.state.settings = app_settings
```

FastAPI/Starlette provides `application.state` for application-wide objects.

The health route later reads:

```python
request.app.state.settings
```

This works for a small application. As the backend grows, a FastAPI dependency such as `get_settings_dependency()` could provide stronger typing and easier per-route overrides.

## Lines 24–31: CORS middleware

```python
application.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID"],
)
```

### `allow_origins`

Only configured browser origins receive permission.

### `allow_credentials=False`

This controls browser credential behavior such as cookies. Our planned authentication uses an explicit Bearer token in the `Authorization` header rather than cookie-based authentication.

### `allow_methods`

These are the HTTP methods the frontend may use across origins:

- `GET`: read
- `POST`: create or trigger work
- `PATCH`: partially update
- `DELETE`: delete
- `OPTIONS`: browser preflight request

### `allow_headers`

The browser may send:

- `Authorization`: Supabase Bearer token later
- `Content-Type`: format such as JSON
- `X-Request-ID`: correlation identifier

### `expose_headers`

Browsers do not expose every response header to JavaScript automatically. This setting lets the frontend read `X-Request-ID`.

## Line 32: custom middleware

```python
application.add_middleware(RequestContextMiddleware)
```

This adds request IDs, duration measurement, and completion/failure logs to every request.

Middleware order matters because middleware wraps other middleware. When more middleware is added, verify the actual execution order rather than assuming the visual order in the file.

## Line 34: exception handlers

```python
register_exception_handlers(application)
```

This configures global mappings:

- Request validation failure → standardized `422`
- Unexpected exception → standardized `500`

The route does not need to duplicate this behavior.

## Line 35: route registration

```python
application.include_router(health_router)
```

The route exists in its own module but does not become reachable until included in the application.

Future registration may look like:

```python
application.include_router(profile_router, prefix=app_settings.api_v1_prefix)
application.include_router(food_router, prefix=app_settings.api_v1_prefix)
```

The health route commonly remains unversioned because infrastructure uses it to check the service itself.

## Line 36: return the application

```python
return application
```

The fully assembled FastAPI object is returned to tests or startup code.

## Line 39: ASGI application object

```python
app = create_app()
```

Uvicorn starts the backend using:

```bash
uvicorn app.main:app
```

The first portion, `app.main`, is the module. The second `app` is this variable.

## Request flow through `main.py`

```text
Uvicorn imports app.main:app
  -> create_app loads settings
  -> logging is configured
  -> FastAPI is created
  -> middleware is registered
  -> error handlers are registered
  -> routers are included
  -> application waits for requests
```

## Interview explanation

> `main.py` is our composition root. We use an application-factory pattern so configuration can be injected in tests. The factory constructs FastAPI, configures structured logging, attaches CORS and request-context middleware, registers centralized exception handlers, and mounts routers. Business logic stays outside this file so application assembly remains explicit and testable.

## Current limitations

1. Settings are stored on untyped application state instead of provided through a dedicated FastAPI dependency.
2. There is no lifespan handler for database pools or other startup/shutdown resources.
3. Only the health router is registered.
4. The configured `/api/v1` prefix is not used yet.
5. Disabling docs in production is not a security substitute for authentication.

