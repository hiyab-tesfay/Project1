# MacroCoach Lite Foundation Guide

This guide explains the foundation in beginner-friendly language. It assumes you understand basic variables, functions, classes, and data structures, but have not built a full-stack mobile application before.

The important idea is that this repository is not the finished nutrition app. It is the structure that lets us build the app without turning every new feature into a pile of unrelated code.

## 1. What was cleaned up

The following generated artifacts were removed:

- Python bytecode folders named `__pycache__`.
- Pytest cache folders named `.pytest_cache`.
- Ruff cache folders named `.ruff_cache`.
- Mypy cache folders named `.mypy_cache`.
- Expo's local `.expo` cache.
- Empty template folders.
- Expo tutorial images that our app did not reference.
- Generated editor recommendations and template-agent notes.
- A redundant root environment example and redundant nested `.gitignore`.

These files did not contain application logic. Tools generated them to make later runs faster.

They will reappear when you run tests, linting, type checking, or Expo. That is normal. The root `.gitignore` tells Git not to commit them.

Two large generated directories remain on your computer:

- `.venv` contains locally installed Python packages.
- `apps/mobile/node_modules` contains locally installed JavaScript packages.

They are not committed to Git. They are kept because the application cannot run locally without installed dependencies. If disk space matters, you can delete them and recreate them later.

```bash
rm -rf .venv
rm -rf apps/mobile/node_modules

python3 -m venv .venv
source .venv/bin/activate
make api-install
npm --prefix apps/mobile ci
```

Do not run deletion commands from the wrong directory. Confirm that your terminal is inside the project first with `pwd`.

## 2. The simplest mental model

Think of the system as a restaurant.

- The **mobile app** is the waiter. It collects what the user wants and displays the result.
- **FastAPI** is the kitchen manager. It validates the order and decides which work must happen.
- **PostgreSQL** is the storage room. It permanently stores profiles, foods, and diary entries.
- **Supabase Auth** is the person checking identification at the door.
- **Row Level Security** is a lock on each user's storage shelf.
- **USDA FoodData Central** is an outside supplier of food information.
- **OpenAI** is a consultant that explains already-calculated nutrition information.

The waiter should not enter the storage room, change the locks, or call suppliers using the restaurant owner's private credentials. That is why private keys and business rules belong on the backend.

## 3. What happens during one request

The only implemented backend request is currently `GET /health`.

Here is the complete journey:

```text
Mobile dashboard
  -> calls http://API_ADDRESS/health
  -> FastAPI receives the HTTP request
  -> request middleware creates a request ID
  -> the health route reads application settings
  -> the route creates a JSON response
  -> middleware adds the request ID response header
  -> middleware logs the result and duration
  -> mobile receives JSON
  -> React updates the screen to “Connected”
```

An example response is:

```json
{
  "status": "ok",
  "service": "MacroCoach API",
  "version": "0.1.0",
  "environment": "development",
  "request_id": "2db18374-5a64-49d1-9c74-d33778daf408"
}
```

This request seems simple, but it proves several important things:

1. The Python application can start.
2. FastAPI can match a URL to a Python function.
3. The backend can serialize Python data to JSON.
4. The phone can reach the backend.
5. The mobile app can parse the response.
6. React can update the user interface after asynchronous work.
7. A request can be traced in logs with a shared identifier.

This is why a health endpoint is a useful first vertical slice.

## 4. Repository map

```text
Project1/
  .github/workflows/ci.yml     automated checks
  .editorconfig                basic editor formatting rules
  .gitignore                   files Git must ignore
  Makefile                     short development commands
  README.md                    project entry point
  FOUNDATION_GUIDE.md          this explanation
  architecture.md              system and trust-boundary diagrams
  roadmap.md                   seven-day implementation plan
  apps/
    api/                       Python/FastAPI application
      app/
        api/routes/            HTTP endpoints
        common/                settings, errors, logs, middleware
        main.py                constructs FastAPI
      tests/                   backend automated tests
      .env.example             backend configuration names
      pyproject.toml           Python dependencies and tool settings
    mobile/                    React Native/Expo application
      src/app/                 file-based screens
      src/components/          reusable visual building blocks
      src/constants/           colors, spacing, typography
      src/lib/                 non-visual application helpers
      assets/                  icons and splash assets
      .env.example             public mobile configuration names
      app.json                 Expo application configuration
      package.json             JavaScript dependencies and commands
      package-lock.json        exact JavaScript dependency versions
      tsconfig.json            TypeScript configuration
      eslint.config.js         JavaScript/TypeScript lint rules
```

## 5. Root files

### `.gitignore`

Git records source code and intentional configuration. It should not record:

- Secrets.
- Installed dependency folders.
- Generated build output.
- Test caches.
- Editor-specific files.
- Operating-system junk files.

For example:

```gitignore
.env
.venv/
node_modules/
__pycache__/
.pytest_cache/
```

Ignoring `.env` is a safety measure. A real `.env` file will eventually contain database and API credentials. Committing it could expose your accounts.

Ignoring `.venv` and `node_modules` prevents hundreds of megabytes of third-party code from entering Git. Their definitions belong in `pyproject.toml`, `package.json`, and `package-lock.json` instead.

### `.editorconfig`

Different editors can otherwise save files with different indentation, newline styles, or encodings.

The file says:

- Use UTF-8 text.
- End files with a newline.
- Remove trailing whitespace.
- Use spaces for indentation.
- Use four spaces in Python and two spaces in common frontend/configuration files.

It reduces meaningless formatting disagreements between teammates.

### `Makefile`

A Makefile gives long commands short memorable names.

Instead of remembering:

```bash
python3 -m uvicorn app.main:app --reload --app-dir apps/api
```

you run:

```bash
make api-dev
```

Important commands:

| Command | Meaning |
|---|---|
| `make api-install` | Install Python backend and development tools |
| `make api-dev` | Start FastAPI with automatic restart after edits |
| `make api-check` | Run Python lint, format, and type checks |
| `make api-test` | Run backend tests |
| `make mobile-install` | Reinstall exact mobile dependencies |
| `make mobile-dev` | Start Expo |
| `make mobile-check` | Run TypeScript and Expo lint checks |
| `make check` | Run the main backend and mobile checks |

The Makefile does not contain application logic. It standardizes the team's workflow.

### `README.md`

The README is the front door of the repository. A recruiter or new teammate should learn:

- What the project does.
- What technology it uses.
- How to run it.
- How to test it.
- Where to find deeper documentation.

Keep the README concise. Put long explanations here in `FOUNDATION_GUIDE.md`.

### `architecture.md`

This document explains the relationships between systems and where trust changes.

The architecture document answers questions like:

- Which component authenticates users?
- Which component may contain private keys?
- Which component calculates nutrition totals?
- Which component can access PostgreSQL?
- What data is sent to the AI?

Architecture is not just a diagram. It is a record of responsibility.

### `roadmap.md`

The roadmap defines the product scope and daily work. It protects the project from an easy failure mode: repeatedly adding exciting features before the basic user journey works.

## 6. Python backend

## 6.1 `apps/api/pyproject.toml`

This is the backend's package definition.

It declares:

- The project name and version.
- The minimum Python version.
- Runtime dependencies.
- Development dependencies.
- Ruff rules.
- Mypy rules.
- Pytest configuration.

### Runtime dependencies

Runtime dependencies are required while the server is running:

- `fastapi` provides routing, validation integration, dependency injection, and OpenAPI documentation.
- `pydantic-settings` loads and validates environment configuration.
- `uvicorn` is the server process that speaks HTTP and runs the FastAPI application.

FastAPI is the application framework. Uvicorn is the process listening on a network port. They are related, but they are not the same thing.

### Development dependencies

Development dependencies help developers but are not product features:

- `pytest` executes tests.
- `httpx` supports the test client.
- `ruff` finds code problems and formats Python.
- `mypy` checks type annotations before runtime.

### Version ranges

A range such as:

```toml
"fastapi>=0.115,<1.0"
```

means:

- Do not install anything older than `0.115`.
- Do not automatically cross the potentially breaking `1.0` boundary.

For a longer-lived production project, add a deterministic Python lockfile so every environment installs the same resolved versions.

## 6.2 Python packages and `__init__.py`

Directories such as `app`, `app/api`, and `app/common` contain `__init__.py`.

These files tell Python that the directories form importable packages. That is why this works:

```python
from app.common.settings import Settings
```

The files are intentionally almost empty. Their job is organization, not business logic.

## 6.3 `app/common/settings.py`

Applications behave differently in development, testing, staging, and production. Configuration examples include:

- Application name.
- Debug mode.
- Allowed mobile/web origins.
- Database URL.
- External API credentials.

Hard-coding these values in Python would make the code difficult to deploy and could expose secrets.

The `Settings` class defines the expected values and their types:

```python
app_debug: bool = False
app_env: Literal["development", "test", "staging", "production"]
```

If `APP_DEBUG=true` comes from an environment file, Pydantic converts it to a real Python boolean.

The `Literal` type prevents misspellings such as `prodution` from silently becoming valid configuration.

`get_settings()` uses `lru_cache`. Without caching, the application could rebuild and re-read settings for every request. Caching creates the settings object once per process.

### Why documentation is disabled in production

FastAPI automatically exposes `/docs`. It is extremely useful during development. The foundation disables it in production to reduce unnecessary exposed surface. This is not a complete security control; authentication and authorization remain necessary.

## 6.4 `app/common/logging.py`

Logs help developers understand what happened on a running server.

Plain text is readable:

```text
request completed successfully
```

Structured JSON is easier for monitoring software to search:

```json
{
  "level": "INFO",
  "message": "request_completed",
  "request_id": "abc-123",
  "method": "GET",
  "path": "/health",
  "status_code": 200,
  "duration_ms": 1.42
}
```

You can now ask monitoring tools questions such as:

- Show requests slower than 500 milliseconds.
- Show errors from a particular request ID.
- Count failures by route.

Do not log access tokens, passwords, private keys, raw health histories, or unrestricted AI conversations.

## 6.5 `app/common/middleware.py`

Middleware runs around requests.

Imagine wrapping a function:

```text
middleware before work
  -> route work
middleware after work
```

Our middleware:

1. Reads an incoming `X-Request-ID` if it is reasonably sized.
2. Generates a UUID if the caller did not provide one.
3. Stores it on `request.state` so routes can use it.
4. Starts a timer.
5. Calls the next layer.
6. Adds the request ID to the response headers.
7. Logs method, path, response status, and duration.

### Why request IDs matter

Suppose the mobile app shows an error and customer support sees request ID `abc-123`. The backend team can search logs for the same ID and find the exact request.

The foundation limits incoming IDs to 128 characters so a caller cannot put an enormous value into every log line.

## 6.6 `app/common/errors.py`

If every route invents its own error response, the mobile app must understand many formats.

The foundation standardizes errors:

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

The difference between fields:

- `code` is stable and intended for software decisions.
- `message` is readable by a person.
- `request_id` connects the response to logs.
- `details` explains validation problems when safe.

Unexpected exceptions return a generic message. Returning raw exception text could leak database details, file paths, or implementation secrets.

## 6.7 `app/api/routes/health.py`

An API route maps an HTTP method and URL to a Python function.

```python
@router.get("/health")
async def health(request: Request) -> HealthResponse:
    ...
```

This means:

- `GET` is the HTTP method.
- `/health` is the URL path.
- `health` is the Python function FastAPI calls.
- `HealthResponse` describes the returned data.

### Why `async def`?

Web servers spend much of their time waiting for databases, networks, and files. An asynchronous function can let the server work on another request while waiting.

Using `async` does not automatically make CPU-heavy work faster. It is most useful for waiting on I/O.

### Why a response model?

The Pydantic response model:

- Documents the response.
- Validates the data.
- Produces an OpenAPI schema.
- Gives editors and type checkers useful information.

## 6.8 `app/main.py`

`main.py` assembles the backend.

The `create_app()` factory:

1. Loads settings.
2. Configures logging.
3. creates a FastAPI object.
4. Stores settings on application state.
5. adds CORS middleware.
6. adds request-context middleware.
7. registers error handlers.
8. registers routes.

Keeping construction inside a function makes testing easier. Tests can create an application using test-specific settings instead of modifying global production configuration.

### CORS in simple language

CORS means Cross-Origin Resource Sharing.

Browsers restrict one origin from calling another origin unless the server explicitly permits it. An origin consists roughly of scheme, host, and port:

```text
http://localhost:8081
```

The CORS configuration specifies:

- Allowed origins.
- Allowed HTTP methods.
- Allowed request headers.
- Headers JavaScript is allowed to read.

CORS is mainly a browser rule. It is not authentication. A malicious non-browser client can still send requests, so the backend must verify JWTs and authorize data.

## 6.9 `tests/test_health.py`

Tests are small programs that verify behavior automatically.

The current tests verify:

1. `/health` returns `200 OK` and the correct fields.
2. A valid caller request ID is preserved.
3. An oversized request ID is replaced.

The tests create the application with `app_env="test"`. That keeps test behavior separate from development configuration.

### What tests do not prove yet

These tests do not prove that:

- Supabase tokens are secure.
- PostgreSQL works.
- RLS works.
- Food calculations are correct.
- The AI is safe.

Those features have not been implemented. Tests should make specific claims, not create vague confidence.

## 7. Mobile application

## 7.1 Expo, React Native, React, and TypeScript

These names can be confusing:

- **JavaScript** is the programming language executed by the app.
- **TypeScript** adds static types to JavaScript source code.
- **React** provides the component and state model.
- **React Native** turns React components into native mobile interface elements.
- **Expo** supplies tooling, compatible native modules, building, and development workflows.
- **Expo Router** maps files to screens and navigation.

TypeScript catches certain mistakes before running the app, but it does not validate untrusted network responses at runtime. The API contract will eventually need stronger generated or runtime validation.

## 7.2 `package.json`

This file is similar to `pyproject.toml` for the mobile application.

It declares:

- Application package name and version.
- Runtime dependencies.
- Development dependencies.
- Commands such as `npm run start`.

Important scripts:

```json
{
  "start": "expo start",
  "lint": "expo lint",
  "typecheck": "tsc --noEmit"
}
```

`tsc --noEmit` checks types but does not create compiled output.

## 7.3 `package-lock.json`

`package.json` can contain compatible ranges. `package-lock.json` records the exact dependency graph npm resolved.

Commit the lockfile. It helps teammates and CI install the same versions with:

```bash
npm ci
```

Do not manually edit the lockfile. npm updates it when dependencies change.

## 7.4 `app.json`

This is Expo's application configuration.

It defines:

- Display name: `MacroCoach Lite`.
- Project slug.
- App version.
- Portrait orientation.
- Deep-link scheme.
- iOS icon.
- Android adaptive icons.
- Web favicon.
- Splash screen.
- Expo Router plugin.
- Typed routes and React Compiler experiments.

The image files remaining under `assets` are referenced here. Removing them without updating `app.json` would break builds.

## 7.5 `tsconfig.json`

TypeScript configuration currently enables strict checking and the `@/` path alias.

Instead of a fragile relative import:

```typescript
import { Screen } from '../../components/screen';
```

we use:

```typescript
import { Screen } from '@/components/screen';
```

The alias points to `src`.

Strict mode catches more potentially unsafe assumptions. It can feel annoying while learning, but it teaches you to model `undefined`, `null`, and different states intentionally.

## 7.6 `eslint.config.js`

ESLint analyzes TypeScript/JavaScript patterns that can be legal but problematic.

During foundation validation, it caught an effect that synchronously changed state through a callback. We rewrote the initial health request so state changes occur after the asynchronous request resolves.

TypeScript asks, “Are the types compatible?” ESLint asks broader questions such as, “Is this React pattern likely to cause problems?”

## 7.7 File-based routes

Expo Router treats files under `src/app` as routes:

| File | Route |
|---|---|
| `index.tsx` | `/` |
| `auth.tsx` | `/auth` |
| `profile.tsx` | `/profile` |
| `food-search.tsx` | `/food-search` |
| `coach.tsx` | `/coach` |

`_layout.tsx` is special. It wraps the routes and configures the navigation stack, titles, colors, and status bar.

The four feature routes are intentionally placeholders. They make the planned navigation visible without pretending the features exist.

## 7.8 React components

A React component is a function that returns a description of interface elements.

```typescript
export function Screen({ children }: PropsWithChildren) {
  return (...);
}
```

The reusable components are:

- `Screen`: consistent safe-area handling, scrolling, and padding.
- `FeatureCard`: a pressable navigation card.
- `FeaturePlaceholder`: common layout for future feature screens.

Without shared components, every screen would invent slightly different spacing and behavior.

### Props

Props are inputs to a component:

```typescript
type FeaturePlaceholderProps = {
  day: string;
  title: string;
  description: string;
  learn: string;
};
```

TypeScript ensures callers provide all required props with the right types.

## 7.9 Design tokens

`src/constants/theme.ts` centralizes:

- Colors.
- Spacing.
- Border radii.
- Typography.

Instead of placing the color `#2D6A4F` in twenty components, components use `colors.primary`.

If the brand color changes, one definition changes. The name also communicates intent better than a raw hex value.

## 7.10 `src/lib/api.ts`

This file is the beginning of the mobile API boundary.

It:

1. Reads the public backend base URL.
2. Rejects missing configuration with a useful error.
3. Calls `/health` with `fetch`.
4. Parses successful JSON.
5. Converts failed responses into a consistent `ApiError`.
6. Preserves status, stable error code, and request ID.

### Why centralize API calls?

Later, every authenticated request must attach a Supabase access token. If calls are scattered across screens, authentication and error behavior will be duplicated.

A shared API layer gives us one place to add:

- `Authorization: Bearer TOKEN`.
- Request timeouts.
- Token refresh behavior.
- Response parsing.
- Error normalization.
- Request IDs.

## 7.11 Dashboard state

The dashboard represents API connectivity as a union:

```typescript
type ConnectionState =
  | { status: 'loading' }
  | { status: 'connected'; health: HealthResponse }
  | { status: 'error'; message: string };
```

This is better than unrelated booleans such as:

```text
isLoading = true
hasError = true
isConnected = true
```

Those booleans can produce impossible combinations. A union says the request is in exactly one valid state.

### `useState`

`useState` stores information that affects rendering. Calling its setter tells React to render again.

### `useEffect`

`useEffect` runs work connected to the outside world after the component renders. The dashboard uses it to perform the initial network request.

The cleanup variable `isCurrent` prevents a completed request from updating the component after the user navigates away and the component is removed.

### `useCallback`

`useCallback` keeps the retry function stable between renders. This is not always necessary, but it makes the function's identity predictable when passed to event handlers or dependencies.

## 8. Environment variables and secrets

There are two different categories.

### Backend secrets

Future `apps/api/.env` values include:

- `DATABASE_URL`.
- Supabase server configuration.
- `USDA_API_KEY`.
- `OPENAI_API_KEY`.

They remain on the server and are never included in a mobile build.

### Public mobile configuration

`apps/mobile/.env.local` contains:

```text
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

Expo embeds `EXPO_PUBLIC_` values in the application. Anyone using the app can inspect them. They are configuration, not secrets.

Later, the public Supabase URL and publishable key can be in the mobile configuration because Supabase is designed to pair them with Auth and RLS. The service-role key must never be there.

### Why `127.0.0.1` fails on a physical phone

On your laptop, `127.0.0.1` means “this laptop.”

On your phone, `127.0.0.1` means “this phone.” It does not mean your laptop.

For a physical phone, use the laptop's local network address:

```text
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
```

Both devices must be on a network that allows them to communicate.

## 9. Continuous integration

`.github/workflows/ci.yml` tells GitHub Actions to validate pushes to `main` and pull requests.

The backend job:

1. Checks out repository code.
2. Installs Python.
3. Installs dependencies.
4. Runs Ruff lint and format checks.
5. Runs Mypy.
6. Runs Pytest.

The mobile job:

1. Checks out repository code.
2. Installs Node.
3. Runs `npm ci` using the lockfile.
4. Runs TypeScript checking.
5. Runs Expo lint.

CI does not prove the app is bug-free. It prevents known automated checks from being forgotten or bypassed accidentally.

## 10. How to run everything from a clean checkout

From the project root:

### Backend setup

```bash
python3 -m venv .venv
source .venv/bin/activate
make api-install
cp apps/api/.env.example apps/api/.env
make api-dev
```

Visit:

- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/docs`

Keep that terminal running.

### Mobile setup

Open another terminal:

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
npm --prefix apps/mobile ci
npm --prefix apps/mobile run start
```

Then choose web, simulator, or a supported device workflow from Expo.

### Run checks

```bash
make check
```

## 11. Why cache folders return

Tools trade disk space for speed.

- Python creates `__pycache__` so it does not recompile every module from source every time.
- Pytest caches test information.
- Ruff caches analysis.
- Mypy caches type information.
- Expo caches bundler and route information.

Deleting caches is safe when tools behave strangely or when cleaning the workspace. The next command may recreate them.

They are ignored by Git, so their presence should not affect commits.

## 12. What has not been built

The foundation currently does not include:

- Supabase project credentials.
- Sign-up or sign-in implementation.
- JWT verification.
- PostgreSQL connection or SQLAlchemy models.
- Alembic migrations.
- RLS policies.
- USDA food search.
- Diary entries.
- Nutrition totals.
- OpenAI integration.
- Deployment.

The screens labeled for these features are placeholders, not partial implementations.

The next correct step is authentication and profiles. Do not begin food or AI work before the backend can identify and authorize a user.

## 13. Known warnings

### Python TestClient warning

The current backend tests pass but the installed FastAPI/Starlette stack emits an upstream deprecation warning about its HTTP test client dependency.

This does not currently fail tests. Track it when updating dependencies instead of silencing every warning without understanding it.

### npm audit findings

The generated Expo dependency graph currently reports transitive moderate and high advisories in Expo, React Native, and Metro tooling.

npm's suggested automatic fix would downgrade major framework versions and break SDK compatibility. We intentionally did not run `npm audit fix --force`.

Before a production release:

1. Check Expo's supported SDK updates.
2. Determine whether advisories affect development tooling or shipped runtime behavior.
3. Upgrade through Expo's supported migration path.
4. Re-run type checks, lint, device builds, and functional tests.

Never force dependency changes merely to make an audit count display zero.

## 14. Common mistakes to avoid

### Committing secrets

Never run `git add -f` on `.env` files. Check staged files before every commit:

```bash
git status
git diff --cached
```

### Trusting user IDs from JSON

This is unsafe:

```json
{
  "user_id": "someone-elses-id",
  "food_id": "..."
}
```

FastAPI must derive the authenticated user from a verified Supabase token.

### Treating CORS as security

CORS does not prove identity and does not protect requests made outside browsers.

### Calculating authoritative totals in the app

The mobile app can show a preview, but FastAPI/PostgreSQL must own final totals so iOS, Android, and future clients agree.

### Letting the AI calculate or access everything

The AI will receive a small daily summary through a read-only boundary. It will not receive SQL access, credentials, or unrestricted user history.

### Adding features before tests

Every user-owned resource requires cross-user authorization tests. A working screen is not evidence of secure data access.

## 15. Questions both developers should answer

1. What is the difference between FastAPI and Uvicorn?
2. Why are settings stored outside source code?
3. Why does the request middleware generate an ID?
4. What is a response model?
5. Why do unexpected errors use generic messages?
6. What does CORS do, and what does it not do?
7. What is the difference between `package.json` and `package-lock.json`?
8. How does a file become a route in Expo Router?
9. Why is `EXPO_PUBLIC_API_URL` not a secret?
10. Why does `127.0.0.1` behave differently on a phone?
11. What do `useState` and `useEffect` do?
12. Why is the connection state modeled as a union?
13. What does CI protect the team from?
14. Why are cache folders ignored?
15. Which features are still placeholders?

If either developer cannot answer one, reopen the referenced file and trace it together.

## 16. Suggested learning exercises

These exercises change little code but strengthen understanding:

1. Change `APP_NAME` in a local backend `.env` and observe `/health`.
2. Send a custom `X-Request-ID` with `curl` and find it in the response and log.
3. Send an ID longer than 128 characters and observe replacement.
4. Temporarily use the wrong mobile API port and inspect the error state.
5. Add a harmless field to `HealthResponse`, update the mobile type, and trace every required change.
6. Add a failing test, read the failure, then correct the behavior.
7. Explain why a browser CORS failure and a backend `401` are different.
8. Delete a cache, rerun its tool, and observe the cache return.

Commit or discard exercises deliberately. Do not leave random experiments mixed into feature pull requests.

## 17. Recommended next pull request

The next pull request should implement only the first authenticated vertical slice:

1. Create/configure the Supabase development project.
2. Add the mobile Supabase client using public configuration.
3. Build sign-up, sign-in, sign-out, and session restoration.
4. Implement FastAPI JWT verification.
5. Add a `profiles` migration.
6. Add RLS policies.
7. Implement `GET /api/v1/me` and `PATCH /api/v1/me`.
8. Add tests for missing, expired, invalid, and valid tokens.
9. Add tests proving one account cannot access another account's profile.

Do not combine food search or AI into that pull request. Authentication and authorization deserve focused review.
