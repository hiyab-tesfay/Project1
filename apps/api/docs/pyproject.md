# Understanding `pyproject.toml`

Source file: [`apps/api/pyproject.toml`](../pyproject.toml)

`pyproject.toml` is the backend's package, dependency, build, and development-tool configuration.

TOML is a configuration format based on sections, keys, strings, numbers, booleans, and arrays.

## Complete source

```toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "macrocoach-api"
version = "0.1.0"
description = "FastAPI backend for the MacroCoach Lite portfolio MVP"
requires-python = ">=3.12"
dependencies = [
  "fastapi>=0.115,<1.0",
  "pydantic-settings>=2.7,<3.0",
  "uvicorn[standard]>=0.34,<1.0",
]

[project.optional-dependencies]
dev = [
  "httpx>=0.28,<1.0",
  "mypy>=1.14,<2.0",
  "pytest>=8.3,<10.0",
  "ruff>=0.9,<1.0",
]

[tool.hatch.build.targets.wheel]
packages = ["app"]

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-q"

[tool.ruff]
target-version = "py312"
line-length = 100

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "RUF"]

[tool.mypy]
python_version = "3.12"
strict = true
plugins = ["pydantic.mypy"]
```

## `[build-system]`

```toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

Python packaging tools need to know how to build/install the project.

Hatchling is the build backend. pip can install the application without relying on a legacy `setup.py` file.

When you run:

```bash
pip install -e './apps/api[dev]'
```

pip reads this section, installs Hatchling in an isolated build environment, and asks it to build editable package metadata.

## `[project]`

This standardized section describes the Python package.

### Name

```toml
name = "macrocoach-api"
```

This is the distribution name used by packaging tools. It does not need to equal the import package name `app`.

### Version

```toml
version = "0.1.0"
```

This versions the Python distribution. It currently matches the application default version, but they are separate values and can drift unless one source of truth is introduced.

### Description

Package metadata shown by packaging tools.

### Python requirement

```toml
requires-python = ">=3.12"
```

Installers should reject older Python versions. The project uses modern type syntax such as `Settings | None`, although that syntax itself arrived before 3.12.

## Runtime dependencies

```toml
dependencies = [ ... ]
```

These packages are needed to run the API.

### FastAPI

Provides:

- ASGI application framework
- Route decorators
- Dependency injection
- Pydantic integration
- OpenAPI generation
- Exception and middleware hooks

### Pydantic Settings

Loads environment configuration into typed, validated models.

### Uvicorn

Uvicorn is the ASGI server. The `[standard]` extra installs recommended performance and development dependencies such as event loops, HTTP parsers, file watching, and WebSocket support where compatible.

## Version constraints

```toml
"fastapi>=0.115,<1.0"
```

This means:

- Accept `0.115` or newer.
- Do not cross `1.0` automatically.

Benefits:

- Avoid extremely old unsupported behavior.
- Place an upper boundary around likely breaking changes.

Limitation:

Two installations on different days can resolve different versions within the range. A production project should use a lockfile or compiled requirements for deterministic resolution.

## Optional development dependencies

```toml
[project.optional-dependencies]
dev = [ ... ]
```

The `dev` group is installed with:

```bash
pip install -e './apps/api[dev]'
```

Production does not necessarily need testing and lint tools.

### HTTPX

Supports HTTP calls in tests through FastAPI/Starlette's test client. Later, it may also be used as an asynchronous external-service client, but then it should become a runtime dependency.

### Pytest

Discovers and executes test functions and provides fixtures/assertion reporting.

### Ruff

Provides fast Python linting and formatting.

### Mypy

Performs static type analysis without executing the program.

## Hatch wheel target

```toml
[tool.hatch.build.targets.wheel]
packages = ["app"]
```

This tells Hatchling that `app` is the Python package to include.

The `tests` directory is not part of the runtime package.

## Pytest settings

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-q"
```

`testpaths` limits default discovery to `tests`.

`-q` means quiet output. Failures still show useful details, while successful runs are compact.

## Ruff settings

```toml
[tool.ruff]
target-version = "py312"
line-length = 100
```

Ruff may recommend syntax compatible with Python 3.12. It formats lines around a preferred 100-character width.

### Selected lint families

```toml
select = ["E", "F", "I", "B", "UP", "RUF"]
```

- `E`: common style errors
- `F`: Pyflakes errors such as undefined names and unused imports
- `I`: import ordering
- `B`: likely bugs from flake8-bugbear
- `UP`: modernize outdated syntax
- `RUF`: Ruff-specific correctness rules

Linting is not a security scanner and does not prove correctness.

## Mypy settings

```toml
[tool.mypy]
python_version = "3.12"
strict = true
plugins = ["pydantic.mypy"]
```

`strict = true` enables a group of strong checks, including requiring typed function definitions and discouraging unchecked `Any` propagation.

The Pydantic plugin helps Mypy understand behavior generated by Pydantic models.

Static types do not validate network data at runtime. Pydantic handles runtime validation at boundaries; Mypy analyzes source before execution.

## Editable installation

```bash
pip install -e './apps/api[dev]'
```

`-e` means editable. Instead of copying a frozen version of `app` into site-packages, the environment links to the working source.

Changing a `.py` file therefore changes what Python imports without reinstalling.

## Interview explanation

> We use the standardized `pyproject.toml` format with Hatchling as the build backend. Runtime and development dependencies are separated, the application is installed editably during development, and Pytest, Ruff, and strict Mypy configuration live beside package metadata. Version ranges prevent unsupported old versions and automatic major upgrades, although we plan to add deterministic Python dependency locking before production.

## Current limitations

1. There is no Python lockfile.
2. `httpx` may need to move to runtime dependencies when external API adapters are implemented.
3. Package and application versions are duplicated.
4. There is no coverage configuration or threshold.
5. Security/dependency scanning is not configured.

