# Understanding the Makefile and backend CI

Related files:

- [`Makefile`](../../../Makefile)
- [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml)

These files do not implement product behavior. They make development and verification repeatable.

## Makefile backend targets

```make
.PHONY: api-install api-dev api-check api-test mobile-install mobile-dev mobile-check check

api-install:
	python3 -m pip install -e './apps/api[dev]'

api-dev:
	python3 -m uvicorn app.main:app --reload --app-dir apps/api

api-check:
	python3 -m ruff check apps/api
	python3 -m ruff format --check apps/api
	python3 -m mypy apps/api/app

api-test:
	python3 -m pytest apps/api/tests
```

## `.PHONY`

Make normally treats targets as files. Declaring command targets phony says they should run even if a file with the same name exists.

## `api-install`

```make
python3 -m pip install -e './apps/api[dev]'
```

Using `python3 -m pip` associates pip with that Python interpreter more explicitly than calling a potentially unrelated `pip` executable.

`-e` installs the source editably. `[dev]` includes optional development tools.

You should activate the intended virtual environment first:

```bash
source .venv/bin/activate
make api-install
```

## `api-dev`

```make
python3 -m uvicorn app.main:app --reload --app-dir apps/api
```

### `app.main:app`

- `app.main` is the Python module.
- The final `app` is the FastAPI variable in that module.

### `--reload`

Watches source files and restarts the development server after changes. Do not use development reload mode as the production process strategy.

### `--app-dir apps/api`

Adds `apps/api` to Python's import path so `import app` works from the repository root.

It does not guarantee that relative dotenv file paths are resolved from `apps/api`.

## `api-check`

Three commands run sequentially:

1. Ruff lint checks correctness/style rules.
2. Ruff format check verifies files already match formatting.
3. Mypy performs strict type checking.

`ruff format --check` does not modify files. To format intentionally:

```bash
python3 -m ruff format apps/api
```

## `api-test`

```make
python3 -m pytest apps/api/tests
```

Runs backend tests using the active Python environment.

## Combined target

```make
check: api-check api-test mobile-check
```

Make runs the prerequisites. This provides one project-wide local validation command:

```bash
make check
```

## GitHub Actions triggers

```yaml
on:
  pull_request:
  push:
    branches: [main]
```

CI runs for pull requests and pushes to `main`.

The pull-request run helps review code before merging. The main run verifies the merged state.

## Backend job

```yaml
backend:
  runs-on: ubuntu-latest
```

GitHub creates a clean temporary Ubuntu machine. A clean environment catches missing dependencies and hidden local assumptions.

## Checkout

```yaml
- uses: actions/checkout@v4
```

Downloads repository contents into the runner.

## Python setup

```yaml
- uses: actions/setup-python@v5
  with:
    python-version: "3.13"
    cache: pip
```

This installs Python 3.13 and enables pip download caching between eligible workflow runs.

The project supports Python 3.12+, while local development happened on a newer interpreter. CI on 3.13 provides one supported stable baseline but is not a complete version matrix.

## Install backend

```yaml
run: python -m pip install -e './apps/api[dev]'
```

The runner starts empty, so every declared dependency must be installable from repository metadata.

## Lint and format step

```yaml
run: |
  python -m ruff check apps/api
  python -m ruff format --check apps/api
```

The pipe symbol in YAML introduces a multiline shell script.

If the first command fails, the step fails and subsequent workflow progress is stopped according to GitHub's default shell behavior.

## Type-check step

```yaml
run: python -m mypy apps/api/app
```

Only runtime application code is type-checked currently, not tests.

## Test step

```yaml
run: python -m pytest apps/api/tests
```

Any failing test causes a nonzero process exit code and fails the job.

## CI is not deployment

The current workflow validates code. It does not:

- Build a backend container
- Apply database migrations
- Deploy the API
- Run staging smoke tests
- Roll back releases

These should be introduced only after deployment architecture is selected.

## Why local and CI commands match

Both environments run the same underlying Ruff, Mypy, and Pytest commands. This reduces “works on my machine” disagreements.

The Makefile is developer ergonomics. GitHub Actions explicitly records commands for automation.

## Interview explanation

> We standardized local backend tasks through Make targets and enforce the same lint, formatting, type, and test checks in GitHub Actions. CI runs in a clean Ubuntu environment on pull requests and main, installs the backend from `pyproject.toml`, and fails the quality gate on any nonzero check. The workflow currently performs verification rather than deployment.

## Current limitations

1. No deterministic Python lockfile means CI can resolve newer compatible packages over time.
2. CI tests only one Python version.
3. No database service or migration test exists.
4. No coverage threshold, dependency scan, or secret scan is configured.
5. No deployment job exists.
6. Cache generation is normal and ignored locally; CI cache is managed by the setup action.

