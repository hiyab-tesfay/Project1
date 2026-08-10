# Understanding `logging.py`

Source file: [`apps/api/app/common/logging.py`](../app/common/logging.py)

This module converts Python log records into structured JSON and configures the process-wide root logger.

## Complete source

```python
import json
import logging
from datetime import UTC, datetime
from typing import Any


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for field in ("request_id", "method", "path", "status_code", "duration_ms"):
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def configure_logging(environment: str) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(JsonFormatter())

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(logging.DEBUG if environment == "development" else logging.INFO)
```

## Lines 1–4: imports

`json` serializes dictionaries into JSON strings.

`logging` is Python's standard event logging framework.

`UTC` and `datetime` create timezone-aware timestamps.

`Any` describes a dictionary whose values can have different types, such as strings, integers, and floats.

## Line 7: custom formatter

```python
class JsonFormatter(logging.Formatter):
```

A logger creates a `LogRecord`. A handler decides where it goes. A formatter decides how the record becomes text.

```text
logger call -> LogRecord -> handler -> formatter -> output stream
```

Our formatter inherits from Python's base formatter and overrides `format`.

## Line 8: format one record

```python
def format(self, record: logging.LogRecord) -> str:
```

The method accepts one `LogRecord` and must return a string. Even though the content represents JSON, a console stream ultimately writes text.

## Lines 9–14: base payload

```python
payload: dict[str, Any] = {
    "timestamp": datetime.now(UTC).isoformat(),
    "level": record.levelname,
    "logger": record.name,
    "message": record.getMessage(),
}
```

### Timestamp

`datetime.now(UTC)` creates an aware UTC time. `.isoformat()` produces a standardized value such as:

```text
2026-08-10T01:01:32.151322+00:00
```

UTC prevents ambiguity across servers and users in different timezones.

### Level

Typical levels are:

- `DEBUG`: detailed development information
- `INFO`: normal operation
- `WARNING`: unexpected but recoverable condition
- `ERROR`: operation failed
- `CRITICAL`: severe process/system problem

### Logger name

`record.name` identifies which subsystem emitted the event, such as `macrocoach.request`.

### Message

`record.getMessage()` resolves the log message and any interpolation arguments.

## Lines 15–18: optional structured fields

```python
for field in ("request_id", "method", "path", "status_code", "duration_ms"):
```

Not every log record has request fields. The loop checks for each field:

```python
value = getattr(record, field, None)
```

`getattr` reads an attribute dynamically and returns `None` when it is absent.

Only present values enter the JSON payload.

The middleware supplies them through:

```python
logger.info("request_completed", extra={...})
```

Python attaches `extra` values to the `LogRecord`.

## Lines 19–20: exception information

```python
if record.exc_info:
    payload["exception"] = self.formatException(record.exc_info)
```

`logger.exception(...)` stores the active exception type, value, and traceback on the record.

`formatException` converts that traceback into readable text.

The client does not receive this stack trace. It is for internal diagnostics.

## Line 21: JSON serialization

```python
return json.dumps(payload, default=str)
```

`json.dumps` converts the dictionary into one JSON string.

`default=str` converts otherwise unsupported values to strings. It prevents logging itself from crashing on an unfamiliar object, although deliberate explicit serialization is preferable for important fields.

## Line 24: configuration function

```python
def configure_logging(environment: str) -> None:
```

This function configures logging for the process and returns nothing.

## Lines 25–26: stream handler and formatter

```python
handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter())
```

With no explicit stream, `StreamHandler` writes to standard error. Container and cloud platforms commonly collect standard output/error and forward it to centralized logging.

The custom formatter makes each record one JSON line.

## Lines 28–30: root logger

```python
root_logger = logging.getLogger()
root_logger.handlers.clear()
root_logger.addHandler(handler)
```

Calling `getLogger()` without a name returns the root logger.

Most child loggers propagate records to it. Clearing handlers prevents duplicate output if configuration runs more than once, then the JSON handler is attached.

This is simple for the MVP, but production logging may need separate Uvicorn access/error logger configuration rather than replacing every root handler.

## Line 31: environment-specific level

```python
root_logger.setLevel(logging.DEBUG if environment == "development" else logging.INFO)
```

Development includes debug events. Test, staging, and production begin at info.

A production application may eventually configure levels independently by subsystem.

## Why structured logging matters

Plain text:

```text
GET health completed in 1.42 milliseconds with 200
```

Structured log:

```json
{
  "method": "GET",
  "path": "/health",
  "status_code": 200,
  "duration_ms": 1.42
}
```

Monitoring tools can accurately filter structured fields:

- `status_code >= 500`
- `duration_ms > 500`
- `request_id = "abc-123"`

## Privacy rules

Do not add the following to general request logs:

- Authorization headers
- Access or refresh tokens
- Passwords
- API keys
- Raw health histories
- Full AI conversations by default
- Database connection strings

Domain audit logs and diagnostic logs should have deliberate schemas and retention policies.

## Interview explanation

> We use Python's logging framework with a custom JSON formatter. It emits UTC timestamps, severity, logger name, message, and optional request fields supplied through `LogRecord.extra`. Exceptions include internal stack traces. A stream handler writes JSON lines for container-friendly collection, with more verbose logging in development.

## Current limitations

1. Root handler replacement can conflict with Uvicorn or hosting-platform logging configuration.
2. There is no automatic redaction layer yet.
3. No user ID should be added until we define pseudonymization and privacy requirements.
4. There are no metrics or distributed traces yet; logs are only one observability signal.
5. Log schema changes are not versioned.

