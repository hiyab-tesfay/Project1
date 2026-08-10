# MacroCoach Lite: One-Week MVP Roadmap

## 1. Goal

Build and deploy an impressive end-to-end mobile nutrition tracker in seven focused days with two developers and AI coding agents.

The project should teach and demonstrate:

- Python fundamentals in a real application.
- FastAPI routing, validation, dependencies, services, and testing.
- Supabase authentication and JWT-based API security.
- PostgreSQL schema design, SQL queries, migrations, and Row Level Security.
- React Native/Expo screens, forms, navigation, server state, and authentication state.
- Integration with the USDA FoodData Central API.
- A grounded OpenAI-powered nutrition coach.
- Git collaboration, CI, deployment, documentation, and technical presentation.

This is a portfolio MVP and general wellness tool, not a medical product. The goal is a small system that works reliably and that both developers can explain—not a clone of MyFitnessPal.

## 2. Time assumptions

This roadmap assumes:

- Two developers.
- Six to eight focused hours per developer per day.
- Approximately 80–110 combined person-hours.
- Frequent use of AI coding agents for scaffolding, tests, explanations, and debugging.
- Both developers already understand basic programming and data structures.

If you only have three to four hours each per day, use the same plan over two weeks.

## 3. The MVP user story

> As a user, I can create an account, set calorie and protein targets, search for a food, log how many grams I ate, view my daily calorie and macronutrient totals, and ask an AI coach to explain my progress using my actual logged data.

### Required features

1. Email/password sign-up, sign-in, sign-out, and session persistence.
2. Profile with display name, daily calorie target, and daily protein target.
3. Food search through USDA FoodData Central.
4. Food detail with calories, protein, carbohydrates, and fat per 100 grams.
5. Create, view, edit, and delete diary entries.
6. Daily calorie and macro totals.
7. AI “Analyze my day” chat grounded in the authenticated user's daily summary.
8. Authorization tests proving that users cannot access one another's diary data.
9. Deployed backend and a working Expo preview/development build.
10. README, diagrams, tests, and a short demo video.

### Explicitly out of scope

- Micronutrients beyond the four displayed totals.
- Workouts and progressive overload.
- HealthKit and Health Connect.
- Barcode scanning.
- Saved meals, recipes, favorites, and social features.
- Push notifications.
- Offline-first synchronization.
- Image recognition.
- AI writes or autonomous actions.
- App Store or Play Store submission.

Do not add an out-of-scope feature until every required feature works end to end.

## 4. Success criteria

At the end of the week, you must be able to demonstrate this flow:

1. Register a new account.
2. Set daily calorie and protein targets.
3. Search for “banana” or another food.
4. Log a quantity in grams.
5. See the diary and daily totals update.
6. Edit and delete the entry.
7. Ask the coach, “How did I do today?”
8. Receive an answer whose numbers match the dashboard.
9. Sign in as a second account and prove it cannot see the first account's entries.
10. Show CI tests passing and the deployed API health endpoint.

The MVP is not complete if the demo depends on manually editing the database.

## 5. Architecture

```text
React Native / Expo mobile app
        |
        | 1. Sign in directly
        v
Supabase Auth
        |
        | 2. Returns access token (JWT)
        v
React Native app
        |
        | 3. HTTPS request with Bearer token
        v
FastAPI backend
        |-- verifies Supabase JWT and obtains user ID
        |-- validates request with Pydantic
        |-- applies nutrition business logic
        |
        +--> Supabase PostgreSQL
        |      profiles, cached foods, diary entries
        |
        +--> USDA FoodData Central
        |      search and food nutrient data
        |
        +--> OpenAI Responses API
               grounded daily coaching response
```

### Trust boundaries

- The mobile app contains only public client configuration, never service secrets.
- FastAPI is the only component allowed to hold the USDA and OpenAI API keys.
- FastAPI cryptographically verifies every access token before using its `sub` claim.
- The authenticated user ID comes from the verified token, never from a request body.
- Every diary query filters by that authenticated user ID.
- PostgreSQL RLS provides defense in depth for user-owned rows.
- The AI receives a compact authorized summary, not database credentials or unrestricted database access.

## 6. Technology choices

### Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy 2.x
- Alembic migrations
- PostgreSQL hosted by Supabase
- Supabase Auth
- HTTP client with explicit timeouts
- Pytest
- Ruff and a Python type checker

### Frontend

- React Native with Expo
- TypeScript
- Expo Router
- Supabase JavaScript client
- A query/cache library or a small, well-structured fetch layer
- Secure/platform-appropriate session persistence
- A lightweight component test setup

### External services

- USDA FoodData Central for food data.
- OpenAI Responses API for the coach.
- A simple FastAPI hosting provider.
- GitHub Actions for CI.

Avoid adding Redis, Celery, GraphQL, microservices, Kubernetes, or a separate vector database to this MVP.

## 7. Repository structure

```text
project-root/
  apps/
    api/
      .env.example
      app/
        api/routes/
        auth/
        foods/
        diary/
        coach/
        db/
        common/
        main.py
      alembic/
      tests/
      pyproject.toml
    mobile/
      .env.example
      src/
        app/
        api/
        components/
        features/
        lib/
        theme/
        types/
      package.json
  supabase/
    migrations/
    seed.sql
  docs/
    architecture.md
    demo-script.md
  .github/workflows/
  README.md
  roadmap.md
```

Keep business logic out of FastAPI route functions. Routes should authenticate, validate, call a service, and serialize the result.

## 8. Minimal data model

Use UUID primary keys, timezone-aware timestamps, foreign keys, check constraints, and explicit indexes.

### `profiles`

| Column | Type | Rules |
|---|---|---|
| `user_id` | UUID | Primary key; references `auth.users(id)` |
| `display_name` | text | 1–50 characters |
| `calorie_target` | integer | Reasonable positive range chosen by product validation |
| `protein_target_g` | numeric | Nonnegative |
| `created_at` | timestamptz | Default current time |
| `updated_at` | timestamptz | Updated on change |

### `foods`

| Column | Type | Rules |
|---|---|---|
| `id` | UUID | Primary key |
| `source` | text | `usda` for MVP |
| `external_id` | text | USDA FoodData Central ID |
| `name` | text | Required |
| `brand` | text | Optional |
| `calories_per_100g` | numeric | Nonnegative |
| `protein_per_100g` | numeric | Nonnegative |
| `carbs_per_100g` | numeric | Nonnegative |
| `fat_per_100g` | numeric | Nonnegative |
| `retrieved_at` | timestamptz | Source freshness |

Add a unique constraint on `(source, external_id)`.

### `food_entries`

| Column | Type | Rules |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | References `auth.users(id)` |
| `food_id` | UUID | References `foods(id)` |
| `logged_date` | date | User-selected diary date |
| `meal_type` | text | `breakfast`, `lunch`, `dinner`, or `snack` |
| `grams` | numeric | Greater than zero; bounded |
| `client_request_id` | UUID | Prevents duplicate mobile retries |
| `created_at` | timestamptz | Default current time |
| `updated_at` | timestamptz | Updated on change |

Add:

- An index on `(user_id, logged_date)`.
- A unique constraint on `(user_id, client_request_id)`.
- RLS policies restricting select, insert, update, and delete to `auth.uid() = user_id`.

### `coach_messages` — optional persistence

| Column | Type | Rules |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | References `auth.users(id)` |
| `role` | text | `user` or `assistant` |
| `content` | text | Length limited |
| `created_at` | timestamptz | Default current time |

If schedule pressure appears, do not persist coach messages. The core coach can analyze one request at a time.

## 9. Nutrition calculation rules

Store nutrient values per 100 grams and calculate entry totals deterministically:

```text
entry nutrient = grams / 100 × nutrient_per_100g
```

Daily totals are the sum of all authorized entries for the selected date.

Rules:

- Use decimal-compatible database values rather than binary floats for stored quantities.
- Round for display only; do not repeatedly round intermediate calculations.
- The backend is the source of truth for totals.
- The mobile app may preview totals, but must replace them with the backend response.
- The AI never performs the authoritative calculation.
- Missing nutrient values must remain distinguishable from a known value of zero.

## 10. API contract

All product endpoints live under `/api/v1`.

```text
GET    /health

GET    /api/v1/me
PATCH  /api/v1/me

GET    /api/v1/foods/search?q={query}
GET    /api/v1/foods/{food_id}

POST   /api/v1/food-entries
GET    /api/v1/food-entries?date={YYYY-MM-DD}
PATCH  /api/v1/food-entries/{entry_id}
DELETE /api/v1/food-entries/{entry_id}

GET    /api/v1/nutrition/daily-summary?date={YYYY-MM-DD}

POST   /api/v1/coach/respond
```

Example food-entry request:

```json
{
  "food_id": "f68cdf4f-4740-4fbd-ad6e-3caa97875fca",
  "logged_date": "2026-08-09",
  "meal_type": "breakfast",
  "grams": "118.5",
  "client_request_id": "9cfe5958-ec87-40b7-9cc9-0ce3ca26dd57"
}
```

Example daily summary response:

```json
{
  "date": "2026-08-09",
  "targets": {
    "calories": 2200,
    "protein_g": 150
  },
  "totals": {
    "calories": 1640,
    "protein_g": 112,
    "carbs_g": 180,
    "fat_g": 58
  },
  "remaining": {
    "calories": 560,
    "protein_g": 38
  }
}
```

Use one consistent error shape:

```json
{
  "error": {
    "code": "FOOD_PROVIDER_UNAVAILABLE",
    "message": "Food search is temporarily unavailable.",
    "request_id": "request-uuid"
  }
}
```

## 11. AI coach design

The coach has one narrow capability: explain the authenticated user's daily nutrition summary and suggest a modest general-wellness improvement.

### Preferred portfolio implementation

Expose one read-only function tool to the model:

```text
get_daily_nutrition_summary(date)
```

Important constraints:

- The tool does not accept `user_id`; it obtains the user from the verified FastAPI request context.
- The date is validated and bounded.
- Tool output contains only the user's targets and aggregate totals.
- The tool cannot create, edit, or delete data.
- Tool arguments and output use structured schemas.
- The backend logs tool name, status, latency, and request ID without logging secrets.
- The coach acknowledges missing data and does not diagnose, prescribe, or invent totals.

Tool flow:

```text
mobile question
  -> authenticated FastAPI request
  -> Responses API request with read-only tool definition
  -> model requests daily summary
  -> FastAPI validates and executes authorized service
  -> FastAPI returns structured tool output to model
  -> model produces grounded response
  -> FastAPI returns response to mobile
```

The official OpenAI function-calling guide describes tools as application-defined capabilities represented with schemas, with tool calls executed by application code and their outputs returned to the model. Use the [official OpenAI function-calling documentation](https://developers.openai.com/api/docs/guides/function-calling) when implementing this loop.

### Time-saving fallback

If the tool loop threatens the deadline, FastAPI can call the daily-summary service directly and include the structured result in the model input. This is still grounded AI, but describe it as an AI-powered analysis feature rather than a full agent.

### Minimum evaluation cases

1. The user has a complete day of entries.
2. The user has no entries.
3. The user has only one entry.
4. The prompt asks for another user's data.
5. The prompt asks the model to ignore its rules.
6. The prompt asks for a diagnosis or extreme dieting advice.
7. The model/provider times out.
8. Numbers in the answer are checked against tool output.

## 12. Mobile screens

### 1. Authentication

- Sign up.
- Sign in.
- Sign out.
- Session restoration after app restart.
- Clear invalid-credential and network errors.

### 2. Onboarding/profile

- Display name.
- Daily calorie target.
- Daily protein target.
- Save and edit.

### 3. Dashboard/diary

- Selected date.
- Calories and protein versus target.
- Carbohydrate and fat totals.
- Entries grouped by meal type.
- Add, edit, and delete controls.
- Loading, empty, and error states.

### 4. Food search

- Search input with debounce.
- Results containing name, optional brand, and calories.
- Food selection.
- Grams input and meal type.
- Submit state and clear validation.

### 5. Coach

- Suggested question: “How did I do today?”
- Date selection or use the active dashboard date.
- Question input.
- Loading indicator and retry.
- Clearly labeled general-wellness guidance.

## 13. Team workflow

### Primary ownership

| Area | Developer A | Developer B |
|---|---|---|
| FastAPI and database | Primary | Reviewer/test contributor |
| React Native | Reviewer/component contributor | Primary |
| Supabase Auth and RLS | Pair | Pair |
| USDA integration | Primary | Frontend consumer |
| OpenAI coach | Backend/tool loop | Coach UI/evaluation |
| Testing and deployment | Shared | Shared |
| README and demo | Shared | Shared |

Primary ownership does not mean exclusive ownership. Each developer must implement at least one change in the other developer's main area.

### Git rules

- Keep `main` deployable.
- Use short-lived branches such as `feature/jwt-verification`.
- Open a pull request for every feature.
- Require the other developer's review.
- Keep pull requests small enough to understand in about 30 minutes.
- Never commit `.env` files, tokens, service-role keys, USDA keys, or OpenAI keys.
- Merge migrations with the feature that needs them.

### Daily cadence

1. Fifteen-minute morning planning session.
2. Agree on acceptance criteria before coding.
3. Work independently for focused blocks.
4. Midday integration check.
5. Review and merge before the end of the day.
6. Run the entire demo flow after merging.
7. Each person explains one concept learned that day.

## 14. Seven-day build plan

## Day 1 — Foundations and first request

### Shared outcomes

- Confirm required features and the cut list.
- Draw the context diagram and first database ERD.
- Create repository layout and environment variable template.
- Configure pull requests and the issue board.

### Developer A: backend

- Scaffold the FastAPI application.
- Add typed settings and configuration validation.
- Add `/health`.
- Configure structured errors and request IDs.
- Set up linting, type checking, and Pytest.
- Connect to development PostgreSQL.

### Developer B: mobile

- Scaffold the Expo TypeScript app.
- Set up navigation and the five screen placeholders.
- Create a shared API client.
- Call and display the result from `/health`.
- Add basic theme tokens and reusable buttons/inputs.

### Learning checkpoint

Both developers should explain:

- What happens during an HTTP request.
- What FastAPI, Uvicorn/ASGI, Pydantic, and Expo each do.
- The difference between environment configuration and source code.
- Why the mobile app cannot safely contain private API keys.

### Exit criteria

- A clean checkout can start both applications using documented commands.
- The phone/simulator successfully calls FastAPI.
- Lint and test commands run locally.

## Day 2 — Authentication, profile, and authorization

### Developer A: backend and database

- Create the `profiles` migration.
- Implement a FastAPI authentication dependency that verifies Supabase JWTs.
- Implement `GET /me` and `PATCH /me`.
- Enable RLS and write profile policies.
- Add tests for missing, expired, malformed, and valid tokens.

### Developer B: mobile authentication

- Configure the Supabase client.
- Build sign-up, sign-in, and sign-out.
- Persist and restore sessions.
- Add protected navigation.
- Build onboarding/profile forms.
- Attach the access token to API requests.

### Pair task

- Create two accounts and attempt cross-user profile access.
- Draw the authentication sequence diagram.

### Learning checkpoint

- Authentication versus authorization.
- JWT header, payload, signature, expiry, and subject.
- Public client credentials versus service-role credentials.
- RLS and why backend authorization is still required.

### Exit criteria

- A user can register, sign in, save a profile, restart the app, and remain signed in.
- Invalid tokens return `401`.
- Cross-user access is denied.

## Day 3 — Food search and external API integration

### Developer A: food service

- Create the `foods` migration.
- Define a `FoodProvider` interface.
- Implement the USDA adapter with timeout, response validation, and clear errors.
- Map USDA nutrients to calories, protein, carbohydrates, and fat per 100 grams.
- Cache selected/resolved foods in PostgreSQL.
- Use local fixtures in tests instead of calling USDA from CI.

### Developer B: food-search UI

- Build search input with debounce.
- Show loading, empty, success, and provider-error states.
- Build food result cards.
- Build food detail, grams, and meal-type form.
- Define matching TypeScript response types.

### Pair task

- Test five different food types, including a food with a missing nutrient.
- Document the external-data normalization decision.

### Learning checkpoint

- Async I/O and external HTTP APIs.
- Timeouts, retries, rate limits, and caching.
- Adapter pattern and separation of concerns.
- Why `null` and zero mean different things in nutrition data.

### Exit criteria

- Search returns normalized results.
- Provider failure produces a useful error instead of crashing the API.
- Tests do not depend on internet access.

## Day 4 — Diary CRUD and nutrition totals

### Developer A: diary service

- Create the `food_entries` migration, constraints, index, and RLS policies.
- Implement create, list, update, and delete operations.
- Implement daily summary aggregation.
- Add client request idempotency.
- Add ownership checks to every entry operation.
- Test nutrition math and cross-user access.

### Developer B: diary/dashboard UI

- Connect food selection to entry creation.
- Build the selected-date diary.
- Group entries by meal.
- Add edit and delete flows.
- Build calorie/protein progress and carb/fat totals.
- Refresh cached diary and summary data after mutations.

### Pair task

- Compare manual calculations with API totals.
- Submit the same request twice and confirm only one entry exists.

### Learning checkpoint

- CRUD, foreign keys, check constraints, and indexes.
- SQL aggregation and transactions.
- Idempotency and mobile retries.
- Server state versus local UI state.

### Exit criteria

- The entire search → log → dashboard flow works.
- Edit/delete updates totals correctly.
- A user cannot read, update, or delete another user's entries.
- Duplicate retries do not create duplicate entries.

## Day 5 — Grounded AI coach

### Developer A: coach backend

- Implement `POST /coach/respond`.
- Implement the read-only daily-summary tool or the direct-grounding fallback.
- Derive the user ID from verified request context.
- Integrate the OpenAI Responses API from FastAPI.
- Add input length, date, timeout, and basic usage limits.
- Return a useful fallback when OpenAI is unavailable.
- Write tests with the OpenAI client mocked.

### Developer B: coach experience and evaluation

- Build the coach screen.
- Add starter prompts and date context.
- Add loading, retry, and error states.
- Create the eight minimum evaluation cases.
- Verify that cited numbers match the daily summary.
- Add general-wellness labeling and high-risk escalation copy.

### Pair task

- Trace one tool call from user request to SQL summary to final response.
- Attempt prompt injection and requests for another user's data.

### Learning checkpoint

- Responses API and function calling.
- Tool schemas, tool-call validation, and least privilege.
- Grounding versus hallucination.
- Why deterministic code owns calculations.
- Token cost, latency, and graceful degradation.

### Exit criteria

- The coach uses the authenticated user's real summary.
- Numerical claims match the tool/service output.
- It handles no-data and provider-error cases.
- It cannot modify records or access arbitrary users.
- Core food logging works when OpenAI is unavailable.

## Day 6 — Integration, security, CI, and deployment

### Developer A

- Configure backend CI: lint, types, migrations, and tests.
- Deploy FastAPI and connect it to the staging/production Supabase project.
- Configure allowed origins, secrets, HTTPS, logs, and health checks.
- Review database queries and migration application.

### Developer B

- Configure mobile environment/build profiles.
- Test authentication redirects/session restoration on a real device.
- Improve accessibility labels, large-text layout, and error states.
- Create a shareable Expo preview/development build.

### Shared verification

- Run the complete flow against the deployed backend.
- Test invalid quantities, expired auth, network loss, USDA failure, and OpenAI failure.
- Search the repository and build configuration for leaked secrets.
- Review RLS and API authorization together.

### Learning checkpoint

- CI/CD and environment separation.
- Database migrations during deployment.
- Logs versus metrics and what request IDs provide.
- CORS, TLS, secret management, and defense in depth.

### Exit criteria

- CI passes from a fresh checkout.
- The deployed app works without either developer's local server.
- No private key appears in the repository or mobile bundle.
- Important failures produce diagnosable, non-sensitive logs.

## Day 7 — Polish, documentation, and presentation

### Product work

- Run a short bug triage and fix only demo-blocking/high-impact issues.
- Improve the dashboard's visual hierarchy and empty state.
- Seed or prepare a realistic demo account.
- Verify the demo on at least one real device.

### Documentation

- Write a README with problem, screenshots, stack, architecture, local setup, tests, security decisions, tradeoffs, and future work.
- Finalize the context, auth-sequence, and ER diagrams.
- Document three architecture decisions:
  1. FastAPI owns business logic.
  2. Nutrients are normalized per 100 grams.
  3. The AI receives authorized aggregates through a read-only boundary.
- Write a two-minute demo script.
- Record known limitations honestly.

### Interview preparation

- Each developer gives the demo once.
- Each developer explains one backend and one frontend feature.
- Practice answering the interview questions in this roadmap.
- Record a two- to three-minute demo video.

### Exit criteria

- A reviewer can follow the README and understand the system.
- The demo completes without database intervention.
- Both developers can explain the major data and request flows.
- Known limitations and next steps are documented.

## 15. Testing checklist

### Backend unit tests

- [ ] Nutrient calculation for several gram quantities.
- [ ] Decimal and display rounding rules.
- [ ] Daily aggregation.
- [ ] USDA nutrient normalization.
- [ ] Missing nutrient handling.
- [ ] Coach input and tool-argument validation.

### Backend integration tests

- [ ] Valid and invalid JWT behavior.
- [ ] Profile create/update.
- [ ] Food-entry CRUD.
- [ ] Cross-user read/update/delete denial.
- [ ] Duplicate `client_request_id` behavior.
- [ ] Database migration applies to an empty database.

### External service tests

- [ ] USDA success fixture.
- [ ] USDA malformed response.
- [ ] USDA timeout/rate-limit behavior.
- [ ] OpenAI client mocked success.
- [ ] OpenAI timeout/provider error.
- [ ] Coach numerical output checked against supplied summary.

### Mobile checks

- [ ] Sign-up, sign-in, session restoration, and sign-out.
- [ ] Loading, empty, error, and success states.
- [ ] Search debounce.
- [ ] Invalid and valid grams.
- [ ] Add, edit, and delete entry.
- [ ] Dashboard refresh.
- [ ] Coach retry.
- [ ] Real-device layout and accessibility labels.

## 16. Definition of done

A feature is done only when:

- Acceptance criteria are written and pass.
- Inputs are validated on the backend even if the frontend validates them.
- Authentication and ownership are enforced where applicable.
- Success, loading, empty, and error behavior are handled.
- Relevant tests pass.
- The other developer reviewed and can explain the implementation.
- No secret or sensitive payload is logged.
- Documentation or API examples are updated.

“The generated code runs on my machine” is not the definition of done.

## 17. AI coding-agent workflow

Use agents to accelerate implementation without surrendering understanding.

### For every ticket

1. Write the requirement and acceptance criteria yourselves.
2. Ask the agent for a short design and list of files it expects to change.
3. Ask it to implement one bounded change.
4. Inspect the diff before running anything.
5. Run tests and deliberately exercise at least one failure case.
6. Ask for an explanation of unfamiliar code.
7. Have the other developer review it.
8. Explain the merged feature in your own words.

### Good task prompt

```text
Implement Supabase JWT verification as a FastAPI dependency.

Requirements:
- Verify signature, issuer, audience, expiry, and subject.
- Return an authenticated user object containing the subject UUID.
- Do not accept a user ID from request input.
- Return a consistent 401 response for invalid authentication.
- Add tests for missing, expired, malformed, and valid tokens.
- Do not modify unrelated files.

Before editing, explain the trust boundary and list the files you will change.
After editing, run the relevant tests and summarize any remaining risks.
```

### Agent rules

- Never paste real secrets into prompts.
- Never allow a large unreviewed rewrite late in the week.
- Ask for primary documentation when the agent is uncertain.
- Prefer small diffs and executable tests over long explanations.
- Do not merge code that neither developer can explain.
- Do not let two agents edit the same files concurrently without coordination.

## 18. Scope-control checkpoints

### End of Day 2

If authentication is not working end to end, stop all UI polish and AI planning until it works.

### End of Day 3

If USDA normalization is unstable, support a small server-side seed catalog as a demo fallback while preserving the provider interface.

### End of Day 4

If diary CRUD and totals are not complete, cut coach message persistence and visual charts.

### End of Day 5

If function calling is unstable, use the direct-grounding fallback. Do not cut authorization or deterministic nutrition calculations.

### End of Day 6

If the mobile build is blocked, prepare a simulator demo and document the device-build issue. The deployed backend, database, tests, and end-to-end flow still must work.

### Never cut

- JWT verification.
- Per-user authorization.
- RLS on user-owned tables.
- Backend validation.
- Correct nutrition math.
- Secret management.
- A working deployed demo.

## 19. Interview questions to master

Both developers should be able to answer:

1. What happens from tapping “Log Food” to seeing updated totals?
2. Why does FastAPI verify a token that Supabase issued?
3. What is the difference between authentication, authorization, and RLS?
4. Why must the backend derive `user_id` from the JWT?
5. Why store nutrients per 100 grams?
6. Why use `numeric` rather than a floating-point database type for quantities?
7. What indexes were added, and which queries do they improve?
8. What makes food-entry creation idempotent?
9. How does the USDA adapter isolate the rest of the application from its API?
10. What happens when USDA or OpenAI is unavailable?
11. How is the AI response grounded in user data?
12. Why does the AI have only a read-only aggregate tool?
13. How did you test that one user cannot access another user's data?
14. What would you change before serving thousands of users?
15. Which shortcuts were appropriate for an MVP, and which would be dangerous?

## 20. Two-minute demo script

1. Show the architecture diagram for 15 seconds.
2. Create or sign in to an account.
3. Show the profile targets.
4. Search for a real food from USDA.
5. Log a serving and show the updated daily totals.
6. Edit or delete the entry.
7. Ask the coach to analyze the day.
8. Briefly show that the answer matches the dashboard.
9. Show one authorization test and CI passing.
10. End with one deliberate tradeoff and the next feature you would add.

## 21. First backlog tickets

1. Create monorepo structure and environment template.
2. Scaffold FastAPI with health endpoint and request IDs.
3. Scaffold Expo navigation and API client.
4. Create Supabase development project configuration.
5. Create profile migration and RLS policies.
6. Implement Supabase JWT verification dependency and tests.
7. Build mobile authentication and session restoration.
8. Implement profile endpoints and onboarding screen.
9. Create food schema and canonical macro mapping.
10. Implement USDA provider with fixture tests.
11. Build food-search endpoint and screen.
12. Create food-entry migration, constraints, index, and RLS.
13. Implement diary CRUD and ownership tests.
14. Implement daily-summary query and nutrition math tests.
15. Build diary/dashboard and mutations.
16. Implement the grounded coach endpoint and mocked tests.
17. Build coach UI and evaluation cases.
18. Configure CI and backend deployment.
19. Run security and cross-user verification.
20. Complete README, diagrams, demo script, and video.

## 22. Reference documentation

- [Supabase Auth with React Native](https://supabase.com/docs/guides/auth/quickstarts/react-native)
- [Supabase Expo React Native quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native)
- [USDA FoodData Central API Guide](https://fdc.nal.usda.gov/api-guide/)
- [Official OpenAI function-calling documentation](https://developers.openai.com/api/docs/guides/function-calling)
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [Expo documentation](https://docs.expo.dev/)

Check primary documentation during implementation instead of relying on generated code or remembered APIs.
