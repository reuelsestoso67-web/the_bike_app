# CLAUDE.md — Project Memory (read this first, every session)

> Source of truth for this project. Do NOT rely on past chat history.
> If something isn't written here or in the code, ask Ron — don't guess.
> Update the "Progress" and "Decisions" sections at the end of every session.

## App
- Name: Otter Lane (temporary, Ron 2026-12-05). Use APP_NAME, never hardcode it.
- Mascot: Ollie the Otter. Tagline: "Move together. Go further."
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
- ALWAYS make the UI adjust to the keyboard (Ron). Fields AND the submit button
  must stay visible or reachable. Use components/Screen; lists, chat and modals
  need the same. Check on a real phone with the keyboard open.
- Reuse Field, Button, Message and constants/theme: visible labels, 48px touch
  targets, loading states, errors near the action.
- Import Text from components/Text, not react-native: it applies Nunito (body)
  and Poppins (big bold headings). Text inputs set fontFamily: fonts.regular.

## Progress (roadmap replaced 2026-12-05 by Ron's social fitness brief)
- [x] Phase 1: setup, Supabase, email login (Facebook off), profile, password reset
- [ ] Stage 1: feed, create/schedule, detail, join/leave incl. ongoing, filters,
  intensity badges (code done; migration + phone test pending)
- [ ] Stage 2: maps (start/finish pins, route), nearby discovery
  (code done; migration + phone test pending)
- [ ] Stage 3: per-activity live chat, plus basic report and block
  (code done; migration + two-phone test pending)
- [ ] Stage 4: live GPS group tracking, off-route / falling-behind, organizer view
  (code done, app-open tracking only; migration + two-phone test pending)
- [ ] Stage 5: friends, groups, block, report, moderation
  (block, report done; moderation code and migration done, phone test pending; friends, groups next)
- Later: reminders, share to Facebook, attendance + reliability, weekly repeat

## Live location and safety defaults (Ron approved)
- Sharing is off until turned on per activity; only current participants see it;
  stops on leave or end; store latest position only, no history.
- Blocking and reporting must ship before strangers use chat or live location.
- Never fake tracking. Background tracking needs a development build.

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
- 2026-12-05: Types are run | ride | workout. Activities have end_at (max 24h);
  status is derived from start_at/end_at. Map coordinates optional until stage 2.
- 2026-12-05: Joining allowed until end_at. Early joiners can't cancel after start;
  late joiners can leave. Errors: workout_full, workout_ended.
- 2026-12-05: Phosphor icons via components/icons.ts only. Lists use FlatList
  instead of components/Screen.
- 2026-12-05: Footer tabs (Home, Create, Profile) in app/(tabs). Add Chat/Groups
  tabs only when they work. Feed shows status chips; type/level behind a filter icon.
- 2026-12-05: Profile has name + bio (edit-profile), change-password screen and
  "My activity" (posted/joined). LoginMethods removed: a "Connect Facebook" button
  would go on the profile screen (connectFacebook is still in lib/auth).
- 2026-12-05: Demo posts are titled "[Demo]": `npm run db:demo` /
  `npm run db:demo:remove`. Remove before public testing.
- 2026-12-05: Demo posts are hosted by a password-less dummy account "Demo Host"
  (demo-host@example.com), created and removed by the demo scripts.
- 2026-12-05: Routes are workouts.route jsonb [[lat,lng],...], max 200, drawn by
  tapping the map (straight lines; GPX later). Nearby sorting uses foreground
  location only, on tap, never uploaded; it sorts the 50 soonest activities.
- 2026-12-05: Before any APK with maps: add a Google Maps Android API key to the
  react-native-maps config, or the map screens will not work.
- 2026-12-05: Chat members = host + non-cancelled participants; access stays after
  the activity ends and stops on leaving. No push notifications or unread counts yet.
- 2026-12-05: Blocking hides each side's activities and messages and prevents
  joining. private.is_blocked() must also guard live location in stage 4.
- 2026-12-05: Reports are insert-only; review them in Supabase Table Editor
  (public.reports). Chats tab added to the footer.
- 2026-12-05: Ron is turning Supabase "Confirm email" OFF for testing (supersedes
  the keep-ON note above). Turn it back ON before public launch and before
  Facebook login returns: automatic account linking depends on it.
- 2026-12-05: Keyboard handling is components/KeyboardSpace (keyboard height as
  bottom padding); don't use KeyboardAvoidingView. Screen already includes it.
- 2026-12-05: Create form location fields search Photon (OpenStreetMap, free,
  fair-use; typed text only leaves the phone) with a map pin button beside each.
  Revisit the provider before wide launch. Home filter bar is fixed above the feed.
- 2026-12-05: Look follows a Duolingo-style reference (Ron approved): green primary,
  chunky buttons with a solid bottom edge, 2px outlines (constants/theme). No
  Duolingo mascot, art or logo. Splash animation waits for a real name and logo.
- 2026-12-05: Empty location fields list POPULAR_PLACES (lib/places.ts) in a
  dropdown below the field.
- 2026-12-05: Live map (app/track/[id]) opens 30 min before start until end_at.
  Foreground only; screen kept awake; sharing stops on leaving the screen. Table
  live_locations holds latest position, hidden after 15 min; polled every 10 s.
- 2026-12-05: Off-route = 300 m from the sketched line; behind = 500 m (run,
  workout) or 1.5 km (ride) behind the front (lib/track.ts). Tune after field tests.
- 2026-12-05: Signed-out users land on app/welcome, then login (mode=signup opens
  sign-up). Join is pinned with Screen's `footer` prop.
- 2026-12-05: Moderation (stage 5, part 1): moderators are rows in private.moderators,
  added only in the SQL editor. They hide content or suspend accounts (reversible
  flags, no deletes) via public.mod_* functions. Suspended users can read, leave,
  block and report only. Friends and groups are not started.
- 2026-12-05: Palette is Ron's "Move Together" board (constants/theme): deep forest
  primary, lime for live/highlights, coral for people, GPS blue routes, warm cloud
  background; chunky buttons kept. The board's name and logo are NOT adopted yet.
- 2026-12-05: Activity detail follows Ron's mockup (drawn banner with back button,
  icon stats, avatars, inline "Join activity", start/finish). This replaces the
  pinned Join footer; no stack header on this screen.
- 2026-12-05: Home, footer (Home, Explore, +, Chats, Profile) and live map follow
  Ron's mockups. Home chips: Nearby, Running, Cycling, Workouts; funnel holds time
  and level. Cards draw the route shape (components/RoutePreview), not a live map.
- 2026-12-05: Explore searches activities (words, places, type, level, organizer,
  past included) and people (name, bio). Chats are not searched.
- 2026-12-05: Applied Ron's second mockup board where real data exists: dark welcome,
  home city/name/search, activity chat row, live group progress, chat previews,
  create type tiles, profile counts, Grab-style live map (zooms to you, free pan,
  recenter). Own position shows without sharing and stays on the phone.
- Not built from that board (needs real features first): photos, groups,
  communities, friends, notifications, unread counts, streaks, achievements,
  elevation, visibility, invites, "Move Together" name and logo.
- 2026-12-05: Activities show a bundled Unsplash photo by type (assets/defaults,
  CREDITS.md). Replace with our own before a store launch. No photo upload yet.
- 2026-12-05: Ron's third board ("better UIUX") is the UI target. Done: featured
  card + compact rows on Home, Explore map and list, chat avatars, Settings screen,
  About section. Still needs features first: friends, groups, notifications,
  achievements, Google sign-in, mascot, profile photos.
- 2026-12-05: Brand (Ron): name Otter Lane (temporary; app.json name too, slug and
  scheme unchanged), mascot Ollie the Otter, fonts Nunito + Poppins via
  @expo-google-fonts (loaded in app/_layout). Supersedes "no mascot" and "name and
  logo not adopted" above. Ollie poses are cut from Ron's sheet into assets/ollie
  (components/Ollie); used on welcome, login, empty lists and the join cheer.
  components/Logo is a drawn stand-in mark: replace with the real logo file, and
  make the app icon and splash from it, before a store build.
- 2026-12-05: Login and sign-up follow the board: drawn landscape (components/Scenery,
  SVG, no image download) with Ollie, own back button, form below, "or" divider and
  an outlined button to switch modes. Screen has a `hero` prop for full-width art.
