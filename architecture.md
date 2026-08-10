# MacroCoach Lite Architecture

## System context

```text
User
  |
  v
Expo / React Native app
  |-- public Supabase project configuration
  |-- public FastAPI base URL
  |
  +--> Supabase Auth: creates and refreshes the user's session
  |
  `--> FastAPI: sends the Supabase JWT as a Bearer token
         |-- verifies identity and enforces ownership
         |-- owns nutrition calculations and application rules
         |-- reads/writes Supabase PostgreSQL
         |-- normalizes USDA food data
         `-- calls OpenAI with authorized aggregate data
```

## Trust boundaries

1. The mobile bundle is untrusted and contains no private keys.
2. Supabase authenticates users; FastAPI must still verify each JWT and authorize each object.
3. FastAPI derives the user ID from a verified token, never from request JSON.
4. PostgreSQL Row Level Security adds defense in depth for user-owned rows.
5. External API responses are untrusted and validated before use.
6. The AI receives bounded daily aggregates and no database credentials.

## Foundation request flow

```text
Mobile dashboard
  -> GET /health with optional X-Request-ID
  -> FastAPI request middleware assigns or preserves request ID
  -> health route returns status, version, environment, and request ID
  -> middleware logs completion and returns X-Request-ID header
  -> mobile renders connected or unavailable state
```

## Planned module boundaries

- `auth`: Supabase JWT verification and authenticated request context.
- `foods`: provider adapter, USDA normalization, and cached food records.
- `diary`: entry CRUD, ownership checks, and idempotency.
- `nutrition`: deterministic daily aggregate calculations.
- `coach`: read-only tools and the OpenAI response loop.
- `db`: engine, sessions, models, and migrations.
- `common`: configuration, errors, logging, and middleware.

The backend starts as a modular monolith. This keeps transactions and deployment simple while preserving boundaries that can be extracted later only if measurements justify it.

