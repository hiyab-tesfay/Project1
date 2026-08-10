# Understanding `middleware.py`

Source file: [`apps/api/app/common/middleware.py`](../app/common/middleware.py)

Middleware runs around every HTTP request. It is appropriate for cross-cutting behavior that should not be copied into every endpoint.

Our middleware provides:

- Request correlation IDs
- Request duration measurement
- Success logs
- Failure logs
- An `X-Request-ID` response header

## Complete source

```python
import logging
from time import perf_counter
from uuid import uuid4

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

logger = logging.getLogger("macrocoach.request")


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        incoming_request_id = request.headers.get("X-Request-ID", "").strip()
        request_id = incoming_request_id if 0 < len(incoming_request_id) <= 128 else str(uuid4())
        request.state.request_id = request_id
        started_at = perf_counter()

        try:
            response = await call_next(request)
        except Exception:
            logger.exception(
                "request_failed",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "duration_ms": round((perf_counter() - started_at) * 1000, 2),
                },
            )
            raise

        duration_ms = round((perf_counter() - started_at) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request_completed",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
            },
        )
        return response
```

## Lines 1–3: standard-library imports

```python
import logging
from time import perf_counter
from uuid import uuid4
```

`logging` sends events through Python's logging system.

`perf_counter` measures elapsed time using a high-resolution monotonic clock. A monotonic clock only moves forward, so system clock adjustments do not corrupt duration calculations.

`uuid4` creates a random UUID such as:

```text
fa54cb99-8bbc-4dbf-ad1f-bb56c2df4dbd
```

UUIDs make useful request identifiers because independently running processes are extremely unlikely to generate the same value.

## Lines 5–6: request and middleware types

```python
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
```

FastAPI is built on Starlette, so some lower-level middleware types come directly from Starlette.

- `Request` represents the incoming HTTP request.
- `Response` represents the outgoing HTTP response.
- `BaseHTTPMiddleware` is a convenient middleware base class.
- `RequestResponseEndpoint` describes the callable for the next request-processing layer.

## Line 8: named logger

```python
logger = logging.getLogger("macrocoach.request")
```

Named loggers identify the source of events. Structured output includes:

```json
{"logger": "macrocoach.request"}
```

This lets production systems filter request logs separately from database or third-party client logs.

## Line 11: middleware class

```python
class RequestContextMiddleware(BaseHTTPMiddleware):
```

The class inherits the protocol required by Starlette's convenient HTTP middleware system.

“Request context” means data associated with one request, such as its correlation ID and timing.

## Line 12: `dispatch`

```python
async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
```

Starlette calls `dispatch` once for each request.

- `request` is the incoming request.
- `call_next` sends it to the next middleware or route.
- The method returns a response.
- `async` allows waiting on the remaining asynchronous request stack.

## Line 13: read incoming request ID

```python
incoming_request_id = request.headers.get("X-Request-ID", "").strip()
```

HTTP headers are key/value metadata.

`.get(..., "")` returns an empty string when the header is absent. `.strip()` removes surrounding whitespace.

Accepting a caller ID lets the mobile app, proxy, or load balancer correlate its logs with ours.

## Line 14: validate or generate ID

```python
request_id = incoming_request_id if 0 < len(incoming_request_id) <= 128 else str(uuid4())
```

This conditional expression accepts IDs from 1 through 128 characters. Empty or oversized values are replaced.

Why limit the length?

- Prevent enormous log fields.
- Reduce log-storage abuse.
- Keep headers manageable.

The value is not treated as proof of identity. It is only an observability identifier.

## Line 15: store request-scoped state

```python
request.state.request_id = request_id
```

Starlette's `request.state` is a place for information associated with this request.

The health route and error handler later read the same value.

## Line 16: start timer

```python
started_at = perf_counter()
```

This records a time point before route execution.

## Lines 18–19: continue request processing

```python
try:
    response = await call_next(request)
```

`call_next` sends the request deeper into the application.

This can include:

- Other middleware
- Route matching
- Input validation
- Route execution
- Response serialization

The middleware waits until a response returns.

## Lines 20–30: failure path

```python
except Exception:
```

This catches ordinary exceptions raised below the middleware.

```python
logger.exception("request_failed", extra={...})
```

`logger.exception` records the message and active stack trace.

The `extra` dictionary attaches structured fields to the `LogRecord`. Our JSON formatter extracts them later.

```python
"duration_ms": round((perf_counter() - started_at) * 1000, 2)
```

The elapsed seconds are multiplied by 1,000 to become milliseconds and rounded to two decimals.

```python
raise
```

A bare `raise` re-raises the same exception. The middleware observes the error but does not decide the HTTP response. The global exception handler does that.

If the exception were swallowed, the client might never receive a proper response and FastAPI's error handling would be bypassed.

## Lines 32–33: success path

```python
duration_ms = round((perf_counter() - started_at) * 1000, 2)
response.headers["X-Request-ID"] = request_id
```

The duration is calculated after successful response creation. The same request ID is added to the response.

The mobile API client can display or report it when a request fails.

## Lines 34–43: completion log

```python
logger.info("request_completed", extra={...})
```

The event includes:

- Correlation ID
- HTTP method
- URL path
- Response status
- Duration

Example:

```json
{
  "message": "request_completed",
  "request_id": "abc-123",
  "method": "GET",
  "path": "/health",
  "status_code": 200,
  "duration_ms": 1.42
}
```

## Line 44: return response

```python
return response
```

The completed response continues to Uvicorn and then to the client.

## Success and failure flows

```text
Success:
request -> assign ID -> start timer -> route -> add header -> log -> return

Failure:
request -> assign ID -> start timer -> route raises -> log stack -> re-raise
        -> exception handler creates public response
```

## Interview explanation

> We implemented request-context middleware for correlation and latency observability. It accepts a bounded upstream request ID or creates a UUID, stores it in request-scoped state, times the downstream request with a monotonic clock, adds the ID to the response, and emits structured completion or failure logs. It re-raises failures so centralized exception handlers retain responsibility for public HTTP responses.

## Current limitations

1. Caller-supplied IDs are bounded but not format-restricted.
2. There is no distributed tracing standard such as `traceparent` yet.
3. `BaseHTTPMiddleware` has limitations around context variables and streaming; pure ASGI middleware may be better later.
4. Request bodies are intentionally not logged, which protects privacy but means domain-specific audit events must be designed separately.
5. Cancelled requests and some low-level failures may require additional handling in production.

