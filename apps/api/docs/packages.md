# Understanding the `__init__.py` files

Related files:

- [`app/__init__.py`](../app/__init__.py)
- [`app/api/__init__.py`](../app/api/__init__.py)
- [`app/api/routes/__init__.py`](../app/api/routes/__init__.py)
- [`app/common/__init__.py`](../app/common/__init__.py)

These files contain only short docstrings, but they help define the backend's package hierarchy.

## Python modules and packages

A `.py` file is a module.

A directory of modules can form a package.

Our hierarchy is:

```text
app
  api
    routes
      health.py
  common
    settings.py
    middleware.py
    logging.py
    errors.py
  main.py
```

This supports imports such as:

```python
from app.common.settings import Settings
from app.api.routes.health import router
```

## Why `__init__.py` exists

Modern Python can support namespace packages without `__init__.py`, but explicit package marker files provide predictable packaging/tool behavior and a place for package documentation.

They also make the intended package boundaries obvious to developers.

## Current contents

Example:

```python
"""MacroCoach API package."""
```

This is a module docstring. It describes the package but executes no product logic.

## Why not re-export everything?

An `__init__.py` can re-export values:

```python
from app.common.settings import Settings
```

Then callers could import from `app.common` directly.

We do not currently do this because explicit imports reveal the defining module and avoid creating a large hidden public API.

## Interview explanation

> The `__init__.py` files mark and document our package hierarchy. They support explicit imports such as `app.common.settings` while remaining intentionally free of side effects. We avoid broad re-exports so ownership stays visible and importing a package does not unexpectedly initialize infrastructure.

## Current package boundaries

- `app.api.routes`: HTTP transport layer
- `app.common`: cross-cutting infrastructure
- `app.main`: composition root

Future domain packages should include:

- `app.auth`
- `app.profiles`
- `app.foods`
- `app.diary`
- `app.nutrition`
- `app.coach`
- `app.db`

Each domain should separate route schemas, services/business rules, and persistence rather than putting every concern into one file.
