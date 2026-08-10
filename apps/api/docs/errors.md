# Understanding `errors.py`

Source file: [`apps/api/app/common/errors.py`](../app/common/errors.py)

This module separates internal Python failures from the stable JSON error contract returned to clients.

## Complete source

```python
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


def _error_body(request: Request, code: str, message: str, details: Any = None) -> dict[str, Any]:
    error: dict[str, Any] = {
        "code": code,
        "message": message,
        "request_id": getattr(request.state, "request_id", "unknown"),
    }
    if details is not None:
        error["details"] = details
    return {"error": error}


async def validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, RequestValidationError):
        raise exc
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=_error_body(
            request,
            code="VALIDATION_ERROR",
            message="The request was not valid.",
            details=exc.errors(),
        ),
    )


async def unexpected_error_handler(request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=_error_body(
            request,
            code="INTERNAL_ERROR",
            message="An unexpected error occurred.",
        ),
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_exception_handler(Exception, unexpected_error_handler)
```

## Imports

`Any` allows error details to have varying JSON-compatible structures.

`FastAPI` is needed when registering handlers.

`Request` provides request state, including the correlation ID.

`status` provides named HTTP constants instead of unexplained numbers.

`RequestValidationError` is raised when incoming request data fails FastAPI/Pydantic validation.

`JSONResponse` lets the handler explicitly choose status and JSON content.

## `_error_body`

```python
def _error_body(request: Request, code: str, message: str, details: Any = None) -> dict[str, Any]:
```

The leading underscore communicates that this is an internal helper, not a public module API.

It accepts:

- Current request
- Stable machine-readable code
- Human-readable message
- Optional details

## Core error fields

```python
error = {
    "code": code,
    "message": message,
    "request_id": getattr(request.state, "request_id", "unknown"),
}
```

### `code`

Frontend logic should use a stable code:

```typescript
if (error.code === 'VALIDATION_ERROR') { ... }
```

It should not depend on human wording that may change or be translated.

### `message`

This gives a person a safe general explanation.

### `request_id`

`getattr` reads `request.state.request_id` and returns `"unknown"` if middleware did not set it. That fallback prevents error construction from raising a second exception.

## Optional details

```python
if details is not None:
    error["details"] = details
```

Using `is not None` matters. Empty lists or dictionaries can still be meaningful details and should not be dropped merely because they are falsey.

## Envelope shape

```python
return {"error": error}
```

All errors live under a top-level `error` key:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request was not valid.",
    "request_id": "abc-123",
    "details": []
  }
}
```

An envelope allows future top-level metadata without colliding with error fields.

## Validation handler

```python
async def validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
```

The handler accepts the broad `Exception` type because Starlette's handler registration type expects it. The runtime check narrows it:

```python
if not isinstance(exc, RequestValidationError):
    raise exc
```

This satisfies strict static typing while ensuring the function only processes its intended exception.

## HTTP 422

```python
status_code=status.HTTP_422_UNPROCESSABLE_ENTITY
```

The HTTP request was syntactically valid, but its declared data did not meet the endpoint schema.

Examples:

- Missing required field
- Negative quantity when only positive is allowed
- Malformed date
- String where a numeric value is expected

`exc.errors()` returns structured Pydantic validation errors.

## Unexpected handler

```python
async def unexpected_error_handler(request: Request, _exc: Exception) -> JSONResponse:
```

The leading underscore on `_exc` communicates that the parameter is intentionally unused in the response handler.

The real exception is logged by middleware. The client receives:

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred.",
    "request_id": "abc-123"
  }
}
```

Returning raw exception text could expose SQL, paths, secrets, or internals.

## Handler registration

```python
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(Exception, unexpected_error_handler)
```

FastAPI searches for the most specific matching exception handler. Validation errors use the first; other ordinary exceptions fall back to the second.

Expected business errors should eventually have explicit application exception classes rather than all becoming `500` responses.

Examples:

- `NotFoundError` → `404`
- `ConflictError` → `409`
- `FoodProviderUnavailableError` → `503`
- Authentication error → `401`
- Authorization error → `403` or non-leaking `404`

## Interview explanation

> We centralize exception-to-HTTP translation so clients receive one stable error envelope. Validation errors return a structured 422 with field details, while unexpected failures return a generic 500 and correlation ID. Full stack traces remain in internal logs. This separates public API contracts from implementation exceptions.

## Current limitations

1. Only validation and generic unexpected errors are modeled.
2. `exc.errors()` should be encoded with FastAPI's JSON encoder to safely handle unusual context values.
3. There is no formal Pydantic error response model yet.
4. Error codes are strings without a centralized enum/catalog.
5. Business exceptions, authentication errors, provider errors, and database conflicts still need explicit handling.

