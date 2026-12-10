# Screenshot gotchas for Dexter

Shared pipeline: the `generate-screenshots` skill in `~/.agents`. This file holds
only what is specific to this app. `src/utils/__tests__/screenshotManifest.test.ts`
checks every link in `screens.tsv` against the app's route parsers.

**The demo OTP is a secret.** Sign in as `demo@dexterplanner.com` with the
`DEMO_OTP` Supabase function secret; ask for it, never commit it. `login.yaml`
reads it from `MAESTRO_DEMO_OTP` in the environment.

**A bare `dexter://today` is not a navigation.** `parseDayLink` returns null
without a `date` or `mode`, so the link reads as a tab press and won't close a
drawer the previous shot left open. Every Today row carries `mode=` and a
distinct `n=` nonce.

**Ritual rows pin `mode=am`.** The Ritual tab picks morning or evening from the
clock, but the link's mode wins, so any hour shoots the morning flow.

**AlarmKit needs iOS 26+ and asks once.** Below iOS 26 the task "Add alarm" row
is hidden, so an older runtime captures a different screen. Its permission
dialog can land seconds after login or navigation, over the anchor; tap Allow.

**The Debug dev client shows its launcher and tools.** `src/app.config.ts` sets
no `expo-dev-client` options to hide them, so check every iOS shot for them.

**Demo data resets daily** (`.github/workflows/reset-demo.yml`, 12:00 UTC) from
`supabase/scripts/demoData.ts`, and the text anchors are strings from it. If you
hand-edit the account to stage a shot, reconcile `demoData.ts` before the next
reseed, and prefer inserting rows over a full reseed: a reseed resets the demo
password, which the App Store reviewer also uses.
