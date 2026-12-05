# CLAUDE.md — Project Memory (read this first, every session)

> Source of truth for this project. Do NOT rely on past chat history.
> If something isn't written here or in the code, ask Ron — don't guess.
> Update the "Progress" and "Decisions" sections at the end of every session.

## App
- Name: [App] (placeholder — use APP_NAME constant, never hardcode a name)
- What: social workout app for runners and cyclists. Users host or join group
  workouts (runs/rides). Goal: meet people, stay motivated, build community.
- Audience: Filipino runners & cyclists, launching in Bacolod City first.
  Mostly Android, mid/low-end phones, often on mobile data.
- Owner: Ron (solo dev, knows TypeScript/Next.js/Supabase)

## Stack
- Expo (React Native) + TypeScript + Expo Router
- Supabase: Auth, Postgres, Realtime (chat), Storage (avatars, GPX)
- Migrations: Prisma 7 (CLI only, no Prisma Client)
- Maps: react-native-maps
- Notifications: expo-notifications (local scheduled reminders for MVP)

## Core concepts
- Workout: type (run | ride), difficulty (easy | moderate | hard), title,
  description, start_at, meetup point (name + lat/lng), distance_km,
  optional route (GPX file), max_slots, no_drop (rides), repeat weekly (optional)
- Difficulty meaning:
  - Run: easy = 7:30+/km, moderate = 6:00–7:30/km, hard = under 6:00/km
  - Ride: easy = under 20 km/h, moderate = 20–28 km/h, hard = 28+ km/h or climbs
- Anyone can host. Anyone can join until slots are full.
- Each workout has its own group chat.
- Reliability score = workouts attended / workouts joined (host marks attendance).

## Safety & trust
- Login: Facebook (public_profile + email ONLY for now) or email + password, via
  Supabase Auth. One person = one account across both methods.
- Sharing: user taps Share → opens Facebook share with workout link. NO auto-posting
  (Facebook removed that API).
- Later (needs Meta App Review): user_link (show FB profile), user_friends (mutuals)
- Later: phone OTP, host ratings, women-only sessions

## Database (planned)
- profiles, workouts, workout_participants (joined | attended | no_show | cancelled),
  workout_messages
- RLS on every table.

## Rules
- Keep it simple. MVP first. No features outside the current phase.
- Secrets only in .env (never commit). Use EXPO_PUBLIC_ only for anon key + URL.
- Every DB change goes in a Prisma migration under /prisma/migrations. Edit
  prisma/schema.prisma; hand-write RLS, grants, triggers, checks in the SQL.
- Prisma is laptop-only tooling. Never import it in the app; DATABASE_URL never
  gets the EXPO_PUBLIC_ prefix.

## UX (Ron: always invest in UX)
- Use the UX skills (e.g. ui-ux-pro-max) when building or changing UI.
- Every screen uses components/Screen: responsive, scrollable, keyboard never
  covers the focused field. Lists need the same keyboard check.
- Reuse Field, Button, Message and constants/theme: visible labels, 48px touch
  targets, loading states, errors near the action.

## Progress
- [x] Phase 1: project setup, Supabase connection, Facebook login, profile
  (code done; live email/Facebook login and linking not yet tested)
- [ ] Phase 2: create workout, feed + map, workout detail, join/leave
- [ ] Phase 3: workout chat, reminders, share to Facebook
- [ ] Phase 4: attendance + reliability score, weekly repeat

## Decisions log
- 2026-12-03: Expo SDK 58; routes in /app, shared code in /lib and /constants.
- 2026-12-03: Placeholder scheme `workoutapp`, slug `workout-app`, name `[App]`
  in app.json. Change before first store build (also update Supabase redirect URLs).
- 2026-12-03: Profile row created by a DB trigger on auth.users, so it can't be
  skipped by a dropped connection. Email is not stored in profiles.
- 2026-12-03: Leaving a workout sets status = cancelled (no deletes). Cancel only
  before start; host marks attendance only after start.
- 2026-12-03: Started workouts can't be edited or deleted (protects reliability
  history). Weekly repeat should create new rows.
- 2026-12-03: Slot limit enforced by DB trigger. Errors: workout_full, workout_started.
- 2026-12-03: Any signed-in user can read profiles, workouts and participants.
  Chat is limited to the host and non-cancelled participants.
- 2026-12-03: PKCE uses the "plain" challenge (React Native lacks WebCrypto).
  Revisit with a crypto polyfill before public launch.
- 2026-12-05: Prisma owns migrations (Ron's choice); initial SQL moved from
  /supabase/migrations. auth.users is an external table in prisma.config.ts.
  New tables need their own RLS + grants: use `npm run db:migrate -- --create-only`,
  edit the SQL, then `npm run db:migrate`.
- 2026-12-05: Initial migration applied to Supabase. `migrate deploy` gave P3005 on the
  fresh project, so it was run with `db execute` + `migrate resolve --applied`.
- 2026-12-05: Added email + password login as a fallback (Ron). Same email links
  automatically (Supabase; keep "Confirm email" ON). Different or missing Facebook
  email: user taps "Connect Facebook" in profile (needs "Allow manual linking" ON).
  Facebook-first users can set a password in profile.
- 2026-12-05: Facebook login commented out in app/login.tsx and
  components/LoginMethods.tsx (Ron: no Meta business verification yet). Email +
  password is the only login for now. Code in lib/auth.ts is kept.
- 2026-12-05: Public prototype uses email login only. Forgot password added
  (app/reset-password; add workoutapp://reset-password to Supabase redirect URLs).
- 2026-12-05: Test APK via EAS (`preview` profile in eas.json). Temporary Android
  package `com.workoutapp.prototype`: change before any Play Store upload.
- 2026-12-05: Added react-native-keyboard-controller (+ reanimated, worklets) for
  keyboard handling.
