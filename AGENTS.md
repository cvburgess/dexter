# AI Agents

Dexter is a planner product delivered as an Expo (React Native) app with iOS, Android, and web support, backed by Supabase (PostgreSQL + Deno Edge Functions). It ships on the App Store for iPhone, iPad, and Mac (the iPad build on Apple Silicon), and as a web app.

## Monorepo at a glance

- `/src`: Expo (React Native) application
- `/supabase`: Supabase backend (Edge Functions + config + migrations)
- `/www`: Lume marketing website for [dexterplanner.com](https://dexterplanner.com)
- `/docs`: Engineering documentation
- `/scripts`: Repo-level developer utilities (not shipped with any app)

Skills are shared across projects and live in `~/.agents` (repo `cvburgess/agents`). They read this file's Project config, Task routing, Key constraints, Common commands, and Docs routing sections, so keep those headings.

**Issue tracking is Linear** (board: https://linear.app/cvburgess/team/DEX/all); GitHub (`gh`) is for pull requests, releases, and repository metadata only.

## Project config

| Key | Value |
|---|---|
| GitHub repo | `cvburgess/dexter` |
| Linear | workspace `cvburgess`, team `DEX` |
| Bundle ID | `com.dexterplanner` |
| URL scheme | `dexter://` |
| Apple team | `Q77C3BA452` |
| Xcode workspace and scheme | `Dexter.xcworkspace`, scheme `Dexter` (built app `Dexter.app`) |
| Prebuild-mangled files | `src/targets/DexterAlarmWidget/generated.entitlements` (prebuild strips its trailing newline; restore with `git checkout`) |
| App env file | `src/.env.local` |
| 1Password Environment (prod values, the only stage) | `Dexter`, ID `fuz3lnympm2unzme47kwllojlq`, mounted at the main checkout's `supabase/.env` |
| Supabase key variable | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Prod Supabase URL | `https://api.dexterplanner.com` |
| Parent (prod) Supabase project ref | `isreileykodwkyedcewv` |
| Local Supabase stack | Native and per-worktree: start it with `~/.agents/skills/start-dev-server/scripts/get-local-stack.sh`, never a bare `supabase start`. Email sign-in sends only the magic link (no 6-digit code) |
| Test login (prod and every preview branch) | None. Preview branches and local stacks share no users with prod, so sign up fresh |
| Demo login (store screenshots, App Store review, prod only) | `demo@dexterplanner.com` with the `DEMO_OTP` function secret (ask for it, never commit it); reset with `gh workflow run "Reset Demo Account" --repo cvburgess/dexter` |
| Sentry | org `cvburgess`, region `https://us.sentry.io`, projects `dexter-app` (Expo app) and `dexter-api` (edge functions) |
| Screenshots | screens dir `.maestro/screenshots`, output dir `www/src/assets/screenshots`; iOS only (no Android set, so no AVD or featured background) |

## Task routing

- App screens, hooks, navigation, client data flow: start in `/src`, read [docs/frontend.md](docs/frontend.md), and [docs/design.md](docs/design.md) before touching any style value.
- Schema, RLS, migrations, edge functions: start in `/supabase`, read [docs/backend.md](docs/backend.md), and [docs/api-routes.md](docs/api-routes.md) for an endpoint's contract.
- What a feature is end to end (its screens and tables): [docs/features.md](docs/features.md).
- Marketing site, SEO, help tips: start in `/www`, read [docs/website.md](docs/website.md).

## Key constraints

- **Supabase Edge Functions run on Deno, not Node.js.** Never import Node-only packages (`fs`, `path`, `child_process`); use Deno equivalents.
- **Never place test files inside `/src/app/`.** Expo Router treats that directory as routes. Tests live in `__tests__/` directories adjacent to source.
- **Migration ordering:** production applies migrations with `supabase db push --include-all`, so a migration can land *after* one with a later timestamp. Never write a migration that depends on a later-timestamped one; if two must land in order, ship them in one PR. See `docs/backend.md`.
- **Regenerate `src/types/database.types.ts` with every migration** (`supabase gen types typescript --local`, then prettier). Nothing regenerates it in CI, and its `/* eslint-disable */` first line must stay because the file is linted.
- **`src/package.json` is the only version source (DEX-169).** `src/app.config.ts` imports it; never add a `version` to `src/app.json`. Confirm a bump with `cd src && npx expo config --type prebuild --json`.

## Common commands

- App: `cd src && npm install | npm start | npm test | npm run lint | npm run typecheck | npm run format | npm run format:check` (Node.js >= 24); CI gates on `format:check`, `typecheck`, `lint` and `test`
- Supabase (Deno v2.x): `cd supabase && deno fmt`; tests: `deno test --allow-all --config __tests__/deno.json __tests__/` (add `--env-file=.env` for secrets); entrypoints: `deno check --config functions/<name>/deno.json functions/<name>/index.ts`. **`deno test` does not type-check entrypoints**, CI checks every function.
- Website: `cd www && deno task serve | deno task build`

## Documentation map (`/docs`)

- `frontend.md`: **Read first for any `/src` work.** Conventions for building *any* screen; build/tooling gotchas; error monitoring (Sentry)
- `design.md`: **Read before touching any style value.** The token system in `src/utils/theme.ts`
- `backend.md`: **Read first for any `/supabase` work.** Rules for any table, migration, or function
- `features.md`: What one feature *is*, end to end: its screens and its tables together
- `api-routes.md`: What one endpoint promises: Edge Functions, the search RPC, the cron job, OAuth
- `testing.md`: The test-harness gotchas (which tests to write: `/optimize-tests`)
- `website.md`: Marketing site in `/www` and dexterplanner.com
- `appstore.md`: App Store Connect metadata, IDs, and screenshot rules

## Docs routing

Route a durable fact by its kind, not by the directory you touched. Most changes need none, and doc additions cap at 4 lines per PR. A feature narrative inside `frontend.md`/`backend.md` is the specific failure this split exists to prevent: those two files grew to 1,260 lines that way.

| The fact is... | It goes in |
|---|---|
| A rule for building any screen | `docs/frontend.md` |
| A rule for any table, migration, or function | `docs/backend.md` |
| What one feature does and why, screens and tables together | `docs/features.md` |
| What one endpoint promises | `docs/api-routes.md` |
| What a style token means | `docs/design.md` |
| A test-harness gotcha | `docs/testing.md` |
| App Store metadata, screenshots, keywords | `docs/appstore.md` |
| A screenshot capture gotcha | `.maestro/screenshots/README.md` |
| User-facing behavior the marketing site claims | `www/src/tips/<feature>.md`, `www/src/_data/faqs.json`, `www/src/_data/features.json`, or `www/src/_data/releases.ts` (see `docs/website.md`) |
| A repo-wide constraint or command | this file |

## Gotchas

- **No plaintext `.env` files are committed.** `supabase/.env` is a 1Password mount holding production values, and `copy-env-files.sh` links each worktree to it. The one committed env file is `supabase/.env.preview` (dotenvx-encrypted for preview branches); its private key `supabase/.env.keys` is gitignored and must never be committed. See `docs/backend.md`.
- **Supabase local dev** needs no Docker: `supabase/config.toml` opts into the native per-directory stack (`[experimental] stack = true`), so parallel worktrees each get their own stack.
- **A green `npm test` is not a typecheck.** Jest strips types without checking them. Run `npm run typecheck` alongside the tests.
- **`npm run lint` is `eslint .`, not `expo lint` (DEX-95).** `expo lint` silently skipped 46% of the app while exiting 0. Don't switch it back.
- **Don't pass a file path through `npm run lint`/`npm run format`.** Both scripts carry their own `.` target, so an appended path rewrites the whole tree. Use `npx eslint --fix <file>` / `npx prettier --write <file>`.
- **Expo's generated type files are gitignored, so local and CI type-checking differ.** A stale `.expo/types/router.d.ts` fails typecheck on a route that exists (start the dev server once), and CI lacks the generated files entirely; `src/global.d.ts` compensates, so don't remove it. Details in `docs/frontend.md`.
- **Applying `expo-doctor`'s version bumps means regenerating the lockfile (DEX-116):** `rm -rf node_modules package-lock.json && npm install` in `/src`. Repairing the old lock does not work, and the regen floats every range, so re-run all four checks and re-verify `patches/`. Details in `docs/frontend.md`.
