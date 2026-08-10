# Understanding `settings.py`

Source file: [`apps/api/app/common/settings.py`](../app/common/settings.py)

This document explains the backend configuration code line by line. It assumes you understand basic Python variables, functions, and classes but have not previously used Pydantic Settings.

## What this file does

`settings.py` gives the backend one central place for application configuration, including:

- Application name
- Current environment
- Debug mode
- Application version
- API version prefix
- Allowed frontend origins

The `Settings` class can obtain values from:

1. Values directly passed to `Settings(...)`
2. Operating-system environment variables
3. A `.env` file
4. Defaults declared in the class

For example, a `.env` file can contain:

```env
APP_NAME=My Local API
APP_DEBUG=true
```

Pydantic reads those strings, validates them, and converts `true` into the Python boolean `True`.

## Complete source

```python
from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "MacroCoach API"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    app_debug: bool = False
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"
    cors_origins: str = Field(default="http://localhost:8081,http://localhost:19006")

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def docs_enabled(self) -> bool:
        return self.app_env != "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

## Lines 1–2: standard-library imports

```python
from functools import lru_cache
from typing import Literal
```

### `lru_cache`

`functools` is part of Python's standard library. `lru_cache` remembers the value returned by a function.

We use it later on `get_settings()` so the backend does not repeatedly create a settings object and reread configuration.

Without caching, separate calls could create separate objects:

```python
settings_one = get_settings()
settings_two = get_settings()
```

With caching, both variables normally refer to the same object:

```python
settings_one is settings_two  # True
```

### `Literal`

`Literal` restricts a value to a defined list of choices.

Later, the code uses:

```python
app_env: Literal["development", "test", "staging", "production"]
```

This is valid:

```python
Settings(app_env="test")
```

This is invalid:

```python
Settings(app_env="testinggg")
```

Without `Literal`, the typo would still be a valid string.

## Lines 4–5: Pydantic imports

```python
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
```

### `Field`

`Field` can attach configuration and validation information to a Pydantic field, including:

- A default value
- Minimum and maximum values
- Aliases
- Descriptions
- Validation constraints

In the current file, it only supplies the default for `cors_origins`:

```python
cors_origins: str = Field(default="http://localhost:8081,http://localhost:19006")
```

Because no additional constraints are configured, this could currently be simplified to:

```python
cors_origins: str = "http://localhost:8081,http://localhost:19006"
```

### `BaseSettings`

`BaseSettings` is provided by `pydantic-settings`. A class inheriting from it can read environment variables and `.env` files while validating values with Pydantic.

### `SettingsConfigDict`

`SettingsConfigDict` configures how the settings class loads and handles configuration.

## Line 8: defining the settings class

```python
class Settings(BaseSettings):
```

This defines a class called `Settings` that inherits behavior from `BaseSettings`.

Inheritance gives it:

- Environment-variable loading
- `.env` file loading
- Type conversion
- Validation
- Useful validation errors

Creating an instance looks like:

```python
settings = Settings()
```

Values are accessed with normal attributes:

```python
print(settings.app_name)
print(settings.app_debug)
```

## Lines 9–13: configuring settings behavior

```python
model_config = SettingsConfigDict(
    env_file=".env",
    env_file_encoding="utf-8",
    extra="ignore",
)
```

`model_config` is a special Pydantic class variable. It controls how Pydantic creates and validates the model.

### `env_file=".env"`

This tells Pydantic to look for a file named `.env`.

For example:

```env
APP_NAME=MacroCoach Development API
APP_DEBUG=true
APP_ENV=development
```

Pydantic maps the uppercase environment names to the lowercase Python fields:

```text
APP_NAME  -> app_name
APP_DEBUG -> app_debug
APP_ENV   -> app_env
```

### Current path caveat

The relative `.env` path is resolved from the command's working directory.

The README currently tells developers to create:

```text
apps/api/.env
```

However, `make api-dev` is run from the repository root. This may cause Pydantic to look for:

```text
Project1/.env
```

instead of:

```text
Project1/apps/api/.env
```

This is a configuration inconsistency we should resolve before adding database or API secrets.

### `env_file_encoding="utf-8"`

This tells Python how to decode the text in `.env`.

UTF-8 supports English text and characters from many other languages. Specifying it avoids relying on an operating system's default encoding.

### `extra="ignore"`

This controls what happens if configuration contains a value not declared in `Settings`.

Suppose `.env` contains:

```env
APP_NAME=MacroCoach API
RANDOM_UNUSED_SETTING=hello
```

There is no `random_unused_setting` field. Because `extra="ignore"`, Pydantic ignores it.

This is convenient, but it can hide mistakes. For example:

```env
APP_DEBIG=true
```

`APP_DEBIG` is misspelled, so Pydantic ignores it and continues using:

```python
app_debug = False
```

## Line 15: application name

```python
app_name: str = "MacroCoach API"
```

This has three important parts:

```text
app_name : str = "MacroCoach API"
   name    type       default
```

- `app_name` is the field name.
- `str` means the value must be a string.
- `"MacroCoach API"` is the default.

Without an environment override:

```python
Settings().app_name
```

returns:

```text
MacroCoach API
```

If `.env` contains:

```env
APP_NAME=My Test Server
```

the setting returns `My Test Server` instead.

## Line 16: application environment

```python
app_env: Literal["development", "test", "staging", "production"] = "development"
```

This records where the application is running.

### `development`

Used on a developer's computer. Development often enables more detailed logs, automatic server reload, and API documentation.

### `test`

Used by automated tests. Tests should not accidentally connect to development or production data.

### `staging`

A deployed environment for testing the complete application before releasing it to real users.

### `production`

The live application used by real users.

Because the field uses `Literal`, an unsupported value produces a validation error instead of silently changing application behavior.

## Line 17: debug mode

```python
app_debug: bool = False
```

This value can only be `True` or `False`.

An environment file contains text:

```env
APP_DEBUG=true
```

Pydantic converts the string into the Python boolean `True`.

The default is `False` because detailed debug behavior can reveal implementation information. Debug mode should remain disabled in production.

`main.py` passes this value to FastAPI:

```python
debug=app_settings.app_debug
```

## Line 18: application version

```python
app_version: str = "0.1.0"
```

This identifies the backend version.

The format roughly follows:

```text
major.minor.patch
```

At this stage:

- `0` means the product is not stable.
- `1` represents the current feature version.
- The final `0` is the patch version.

FastAPI displays this version in generated documentation, and `/health` returns it. It helps developers identify which application version is running.

## Line 19: API version prefix

```python
api_v1_prefix: str = "/api/v1"
```

This is intended to prefix product endpoints:

```text
/api/v1/me
/api/v1/foods/search
/api/v1/food-entries
```

Versioning lets a backend introduce a future breaking API format without immediately removing the old format.

Important: this setting is currently declared but not used. The only implemented route is `/health`. When product routers are added, the prefix must be applied intentionally.

## Line 20: CORS origins

```python
cors_origins: str = Field(default="http://localhost:8081,http://localhost:19006")
```

This stores two allowed browser origins in one comma-separated string:

```text
http://localhost:8081
http://localhost:19006
```

An origin is approximately the combination of:

- Scheme, such as `http`
- Host, such as `localhost`
- Port, such as `8081`

The frontend and backend can have different origins during development. Browsers require the backend to explicitly permit frontend origins through CORS.

CORS is not authentication. It is a browser access rule. The backend must still verify Supabase JWTs and authorize data.

## Lines 22–24: converting origins to a list

```python
@property
def allowed_origins(self) -> list[str]:
    return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
```

### `@property`

`@property` lets a method be accessed like a normal attribute.

Without it:

```python
settings.allowed_origins()
```

With it:

```python
settings.allowed_origins
```

The value is calculated when accessed.

### Return type

```python
def allowed_origins(self) -> list[str]:
```

- `self` is the current `Settings` instance.
- `-> list[str]` says the result is a list of strings.

### Splitting the string

```python
self.cors_origins.split(",")
```

turns:

```text
"http://localhost:8081,http://localhost:19006"
```

into:

```python
[
    "http://localhost:8081",
    "http://localhost:19006",
]
```

### Cleaning each value

```python
origin.strip()
```

removes spaces from the beginning and end.

The condition:

```python
if origin.strip()
```

removes empty entries.

The longer equivalent is:

```python
origins = []

for origin in self.cors_origins.split(","):
    cleaned_origin = origin.strip()

    if cleaned_origin:
        origins.append(cleaned_origin)

return origins
```

The list comprehension is shorter, but both versions express the same logic.

## Lines 26–28: controlling API documentation

```python
@property
def docs_enabled(self) -> bool:
    return self.app_env != "production"
```

This returns `True` for development, test, and staging, but `False` for production.

`main.py` uses the result:

```python
docs_url="/docs" if app_settings.docs_enabled else None
```

Therefore:

- Development/test/staging: `/docs` is available.
- Production: `/docs` is disabled.

Disabling documentation is not a substitute for authentication or authorization. It simply reduces unnecessary production exposure.

## Lines 31–33: cached settings factory

```python
@lru_cache
def get_settings() -> Settings:
    return Settings()
```

The first call creates a `Settings` object. Later calls return the cached object.

During `Settings()` construction, Pydantic:

1. Reads provided constructor arguments.
2. Reads environment variables.
3. Reads `.env`.
4. Uses defaults for missing values.
5. Converts values to their declared types.
6. Rejects invalid declared values.

## How `main.py` uses settings

The application factory contains:

```python
def create_app(settings: Settings | None = None) -> FastAPI:
    app_settings = settings or get_settings()
```

If a caller supplies settings, the factory uses them. Otherwise, it loads the cached normal settings.

Normal startup:

```python
app = create_app()
```

Test startup:

```python
test_settings = Settings(
    app_env="test",
    app_debug=False,
    _env_file=None,
)

app = create_app(test_settings)
```

`_env_file=None` prevents a test from accidentally loading a developer's local `.env` file.

## Complete example

If `.env` contains:

```env
APP_NAME=My MacroCoach Server
APP_ENV=staging
APP_DEBUG=true
CORS_ORIGINS=http://localhost:8081, https://example.com
```

then:

```python
settings = get_settings()

print(settings.app_name)
print(settings.app_env)
print(settings.app_debug)
print(settings.allowed_origins)
print(settings.docs_enabled)
```

produces approximately:

```python
My MacroCoach Server
staging
True
["http://localhost:8081", "https://example.com"]
True
```

Documentation remains enabled because the environment is `staging`, not `production`.

## Interview explanation

> We use Pydantic Settings as a typed configuration boundary. It loads environment variables and optional `.env` values, converts them into declared Python types, validates constrained values such as the deployment environment, and exposes calculated configuration such as allowed CORS origins. A cached factory creates one settings object per process, while the application factory allows tests to inject isolated configuration without reading a developer's environment file.

## Important current limitations

1. The `.env` location is inconsistent with the current README startup commands.
2. `api_v1_prefix` is declared but not yet applied to a router.
3. Future values such as `DATABASE_URL`, `SUPABASE_URL`, `USDA_API_KEY`, and `OPENAI_API_KEY` appear in `.env.example` but are not declared in `Settings` yet.
4. `extra="ignore"` can hide misspelled environment-variable names.
5. `Field(...)` is not currently adding behavior beyond a normal string default for `cors_origins`.

The central idea is:

> `Settings` converts unstructured environment strings into one validated, typed Python object that the rest of the application can use.
