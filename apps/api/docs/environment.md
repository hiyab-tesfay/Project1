# Understanding `.env.example`

Source file: [`apps/api/.env.example`](../.env.example)

The environment template documents which configuration names the backend expects or will expect. It must contain names and safe examples, never real secrets.

## Complete source

```env
APP_NAME=MacroCoach API
APP_ENV=development
APP_DEBUG=true
APP_VERSION=0.1.0
API_V1_PREFIX=/api/v1
CORS_ORIGINS=http://localhost:8081,http://localhost:19006

# Added in later roadmap days. Keep these server-side only.
DATABASE_URL=
SUPABASE_URL=
SUPABASE_JWT_AUDIENCE=authenticated
USDA_API_KEY=
OPENAI_API_KEY=
```

## `.env.example` versus `.env`

`.env.example` is committed to Git. It documents configuration and contains no private values.

`.env` is local/private and ignored by Git. It can contain real development credentials.

Typical setup:

```bash
cp apps/api/.env.example apps/api/.env
```

Then fill required private values locally.

## Application metadata

### `APP_NAME`

Human-readable backend name used by FastAPI docs and `/health`.

### `APP_ENV`

Deployment category. The Settings model accepts only development, test, staging, or production.

### `APP_DEBUG`

Enables FastAPI debug behavior. Keep it false in production.

### `APP_VERSION`

Identifies the deployed software version.

### `API_V1_PREFIX`

Intended prefix for versioned product routes. It is not used yet.

### `CORS_ORIGINS`

Comma-separated browser origins permitted to call the API cross-origin.

## Future server-only values

### `DATABASE_URL`

PostgreSQL connection string. It can contain username, password, host, port, and database name, so it is secret.

Example shape only:

```text
postgresql+driver://USER:PASSWORD@HOST:PORT/DATABASE
```

Do not paste a real URL into documentation or frontend configuration.

### `SUPABASE_URL`

Identifies the Supabase project. Some Supabase project information is public in frontend contexts, but backend configuration should still be intentionally categorized rather than copied indiscriminately.

### `SUPABASE_JWT_AUDIENCE`

Expected `aud` claim when verifying access tokens. Validating audience helps prevent accepting a token intended for a different service/context.

### `USDA_API_KEY`

Server-side credential for FoodData Central requests. Shipping it in the mobile bundle would expose it and allow others to consume the quota.

### `OPENAI_API_KEY`

Server-side OpenAI credential. It must never appear in Expo `EXPO_PUBLIC_` variables, logs, repository files, or screenshots.

## Current inconsistency

`SettingsConfigDict(env_file=".env")` resolves the file relative to the working directory.

The Makefile starts Uvicorn from the repository root with `--app-dir apps/api`. `--app-dir` changes Python's import path; it does not necessarily change the process working directory.

Therefore, Pydantic may look for `Project1/.env` while setup instructions create `Project1/apps/api/.env`.

We should choose one policy before adding real credentials:

1. Run backend commands from `apps/api`, or
2. Resolve the `.env` path from the backend package/project location, or
3. Rely on environment injection and pass an explicit dotenv path only in local commands.

Production should prefer deployment-platform secret/environment injection over storing `.env` files on the server.

## Configuration precedence

Pydantic Settings generally prioritizes direct initialization and environment sources over defaults. Tests use direct initialization plus `_env_file=None` to avoid local dotenv influence.

When debugging configuration, identify the actual source rather than assuming the template is loaded.

Never print all environment variables to diagnose a problem; that can expose credentials.

## Why `extra="ignore"` matters

Future keys listed here are currently not declared in `Settings`. Because extra dotenv values are ignored, they would not become accessible automatically.

Every required key must be added to the Settings class with an appropriate type and validation.

This also means a misspelled key can be silently ignored. Tests should verify required production configuration fails safely.

## Secret handling rules

- Never commit `.env`.
- Never send `.env` through chat or screenshots.
- Never put private values in `EXPO_PUBLIC_` variables.
- Never log database URLs, tokens, or API keys.
- Use separate credentials for development, staging, and production.
- Rotate a credential immediately if exposed.
- Give credentials the least privilege possible.

## Interview explanation

> We commit a secret-free `.env.example` as the backend configuration contract while real values are injected through ignored local files or deployment secrets. Pydantic Settings validates declared values. Database and external-provider credentials remain server-side, are separated by environment, and are never embedded in the React Native bundle.

## Current limitations

1. The dotenv path and startup working directory are inconsistent.
2. Future secret fields are documented but not declared in `Settings`.
3. Required production-field validation does not exist.
4. No secret manager or rotation procedure is configured.
5. Development, staging, and production templates are not separated.

