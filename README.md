# MacroCoach Lite

MacroCoach Lite is a one-week portfolio MVP for learning full-stack mobile development. The target product lets a user authenticate with Supabase, search USDA foods, log food by weight, see daily macros, and ask a grounded AI coach to explain the day.

The current repository contains the Day 1 foundation: a layered FastAPI service, an Expo Router mobile shell, shared configuration examples, tests, and CI.

## Architecture

```text
Expo mobile app -> Supabase Auth -> FastAPI -> Supabase PostgreSQL
                                      |----> USDA FoodData Central
                                      `----> OpenAI Responses API
```

See [architecture.md](architecture.md) for trust boundaries and request flows, and [roadmap.md](roadmap.md) for the seven-day build plan.

For file-by-file backend explanations and interview preparation, start with the [backend documentation index](apps/api/docs/README.md).

## Requirements

- Python 3.12 or newer
- Node.js compatible with Expo SDK 57
- npm
- A Supabase account is required beginning on Day 2

## Start the API

```bash
python3 -m venv .venv
source .venv/bin/activate
make api-install
cp apps/api/.env.example apps/api/.env
make api-dev
```

Open `http://127.0.0.1:8000/health` or `http://127.0.0.1:8000/docs`.

## Start the mobile app

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
npm --prefix apps/mobile ci
npm --prefix apps/mobile run start
```

The default API URL works for an iOS simulator or web browser. A physical device must use the development computer's LAN IP, for example `http://192.168.1.20:8000`, and both devices must be able to reach each other.

Only values prefixed with `EXPO_PUBLIC_` are bundled into the client. They are public and must never contain service-role, USDA, or OpenAI secrets.

## Quality checks

```bash
make check
```

Run the backend and mobile checks individually with `make api-check`, `make api-test`, and `make mobile-check`.

## Current routes

- `GET /health` returns service metadata and echoes the request ID.
- `/api/v1` is reserved for authenticated product routes added in later roadmap days.

## Team workflow

Use short-lived feature branches and review every pull request. Each pull request should explain the behavior, tests, security impact, and anything the other developer should learn. Do not merge generated code that neither developer can explain.
