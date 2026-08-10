# MacroCoach mobile

This Expo SDK 57 application is the mobile client for MacroCoach Lite. It currently contains the Day 1 navigation shell, design tokens, feature placeholders, and a typed FastAPI health client.

## Run locally

```bash
cp .env.example .env.local
npm ci
npm run start
```

Use your computer's LAN IP in `EXPO_PUBLIC_API_URL` when testing on a physical phone. Values prefixed with `EXPO_PUBLIC_` are bundled into the app and must not contain secrets.

## Validate

```bash
npm run typecheck
npm run lint
npx expo export --platform web
```

Routes under `src/app` correspond to the roadmap's planned user-facing areas. Authentication, profile, food search, and coach screens are placeholders until their backend boundaries are implemented.
