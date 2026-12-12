# Changelog

## v2.5.0

- Add a task by saying it out loud: tap the mic beside the title and Dexter fills in the dates, priority, list, alarm and checklist for you to check. It all happens on your device.
- Task cards on iPhone and iPad now stretch to fill the full width of their column
- Fixed bugs and improved the user experience

---

- DEX-244: Add voice task creation with on-device Apple models (#219)
- Use the shared MCP servers from the agents repo (#218)
- DEX-243: Move agent skills to the shared cvburgess/agents repo (#217)
- DEX-242: Fix task cards shrinking to content width on iOS (#216)
- DEX-242: Stretch task cards to full column width on native (#215)

## v2.4.0

- Notes on Android now turn a typed `# `, `- ` or `1. ` into a heading or list, just like on iPhone
- Fixed bugs and improved the user experience

---

- DEX-233: Upgrade to Expo SDK 58 (RN 0.88, React 19.3)
- DEX-228: Point pi's dexter MCP server at the new endpoint (#206)
- DEX-228: Replace legacy MCP server with official Supabase block (#205)
- DEX-227: Adopt Declarative Schemas 2.0 (pg-delta) as the migration workflow (#204)
- DEX-226: start the local stack via get-local-stack.sh (#203)
- DEX-226: Adopt Supabase's Docker-free, per-worktree local stack (#202)

## v2.3.1

- Dexter on Mac no longer interrupts you about alarms it can't set
- Fixed bugs and improved the user experience

---

- DEX-230: Stop alarm-failure alerts on the Mac app
- Remove summarize-pr skill (#200)
- DEX-225: Fix MCP OAuth issuer mismatch behind the custom domain (#199)
- DEX-224: Commit shared pi MCP config (#198)
- DEX-218: Opt the web app out of Dark Reader (#197)

## v2.3.0

- Plan across all your lists at once on larger screens — a new Lists board shows each list as a column, and you can drag tasks between them
- See your calendar right in the Week view, with a toggle to show or hide each day's events
- Times now match your device's 12- or 24-hour clock setting
- Fixed bugs and improved the user experience

---

- DEX-223: Honor the device's 12h/24h clock setting (#195)
- DEX-186: Add a calendar toggle to the Week view (#194)
- DEX-222: Fix Week task cards not stretching to their column (#193)
- DEX-221: Add a large-screen Lists kanban tab (#192)
- DEX-179: Write the Habits tips page (#191)
- DEX-220: Add /start-dev-server, replacing the env-swap skills (#190)
- DEX-219: Move skills to vendor-neutral .agents/skills (#189)
- DEX-217: Rename /implement-issue to /implement, accept descriptions (#188)
- DEX-216: Make the daily habit bootstrap idempotent (#187)
- DEX-215: Report Supabase errors to Sentry as PostgrestError (#186)

## v2.2.1

- Start a line in a note with `#` for a heading, or `-` or `1.` for a list, and it formats as you type
- Press Tab to jump to the next journal prompt when you're using a keyboard
- Fixed bugs and improved the user experience

---

- DEX-208: Add a /build-local-apple-app skill (#184)
- DEX-207: Fix Week's horizontal scroll stealing card drags (#183)
- DEX-202: Sync the enriched-markdown patch with upstream review (#182)
- DEX-206: Retire dead agent config — CLAUDE.md symlink, .cursor, BugBot skill (#181)
- DEX-205: Draw the unschedule button as a calendar with a minus on iOS (#180)
- DEX-203: Move to the next journal prompt on Tab (#179)
- DEX-204: Hide scroll indicators on task lists (#178)
- DEX-202: Typed markdown shortcuts in notes via upstream patch (#177)

## v2.2.0

- Your morning ritual now closes with a gentle sunrise tone that rises with the light
- Ritual steps arrive once a day — come back to one later and it's there instantly, no waiting through the animation again
- Step through your ritual with arrow buttons on larger screens, and jump to any step from the menu
- See how much is waiting behind each backlog filter without opening it
- Select text in a note to turn it into a heading or a list, or make it bold, italic, underlined, struck through, or a link
- Notes keep their formatting on the web, and match whichever theme you've chosen
- Fixed bugs and made improvements to improve the user experience

---

- DEX-201: Upgrade enriched-markdown to 1.0.2, theme notes, and add a formatting toolbar (#175)
- DEX-199: Play ritual step animations and audio once per day (#174)
- Use arrow glyphs for the large-screen ritual step buttons (#173)
- DEX-198: Play a generated sunrise sound on the final AM ritual step (#172)
- DEX-200: Flanking step arrows and menu control on large-screen ritual (#171)
- DEX-195: Remove pi claude-hooks extension superseded by pi-lens (#169)
- DEX-126: Backlog counts on filters (#168)
- DEX-194: Configure pi coding agent for the repo (#167)
- DEX-193: Optimize repo for readability (#166)
- Add NSMicrophoneUsageDescription to fix App Store submission (#165)
- Refresh App Store screenshots and cut v2.1.0 release notes (#164)

## v2.1.0

- Start and end your day with the new Ritual tab — guided morning and evening flows with journaling, a mood check-in, a daily horoscope, a breathing exercise, and a look at the day ahead
- Stay on task with the new focus timer — it even rings on your lock screen
- Keep tasks and habits on your home screen and lock screen with widgets — tap a habit to log it
- Search everything: tasks, notes, and journal entries
- Plan your week on bigger screens with the new Week view and drag-and-drop scheduling
- Save task templates, break work into subtasks, delegate tasks, edit deadlines, and pick a custom alarm sound
- Keep a link with any task and open it in a tap — or share a page to Dexter from any app to turn it into a task
- Fixed bugs and made improvements to improve the user experience

---

- DEX-192: Add /optimize-for-readability cleanup skill (#163)
- DEX-191: Add a 1-5 mood score to the journal step (#162)
- DEX-151: Split journal prompts into AM/PM (#161)
- DEX-190: Capture App Store screenshots with one command, plus an iPad set (#160)
- DEX-169: Derive the app version from package.json and fix bump-version (#159)
- DEX-187: Fix breathe audio blurring after three breaths (#158)
- DEX-188: Add opencode config and plugin reusing the Claude hooks (#156)
- DEX-171: Consolidate audio onto react-native-audio-api (#155)
- DEX-170: Update the marketing site and docs for the App Store launch (#154)
- DEX-167: Sound the Breathe step (#153)
- DEX-166: Derive horoscope sentiment from the majority life-area bucket (#152)
- DEX-165: Default a new task's deadline to the day selected in the navigation (#151)
- DEX-164: Add Breathe as the first step of the PM ritual (#150)
- DEX-157: Replace the Focus Blocks placeholder with real art and copy (#149)
- DEX-136: Minimize the tab bar on scroll on the Today and Search tabs (#148)
- DEX-162: Load old days and weeks on demand (#147)
- DEX-161: Recognize a new day when the app returns to the foreground (#146)
- DEX-160: Add home screen habit widgets with tap-to-increment (#145)
- DEX-83: Add home screen and lock screen task widgets (#144)
- DEX-158: Fork expo-alarm-kit and send primaryContent to the lock screen (#143)
- DEX-156: Ring the focus block on the lock screen (#142)
- DEX-49: Add the focus timer (#141)
- DEX-130: Clear the act(...) warnings and fail the suite on new ones (#140)
- DEX-153: Simplify subtasks to complete or incomplete (#139)
- DEX-149: Add the evening ritual's Preview tomorrow step (#137)
- DEX-150: Give the Backlog step's "+" its circle back (#136)
- DEX-148: Add the evening ritual's Review step (#135)
- DEX-147: Split feature specifics into features.md and api-routes.md (#134)
- DEX-146: Add the evening ritual's Open tasks step (#133)
- DEX-145: Swap horoscope provider to astrology-api.io v3 (#132)
- DEX-144: Close the ritual with a Summary step (#131)
- Disable Sentry in development, and warn-color the calendar event count (#130)
- DEX-143: Condense docs, AGENTS.md, and READMEs; fix skill doc maps (#128)
- DEX-143: Prune low-value tests and refocus testing.md (#127)
- DEX-141: Add the Backlog ritual step (#126)
- DEX-142: Add a Horoscope preference and toggle (#125)
- DEX-140: Add the Calendar preview ritual step (#124)
- DEX-137: Describe the priority and status enums on MCP task tools (#123)
- DEX-138: Cap the ritual page and hold its step across days (#122)
- DEX-105: Move the journal from the Today tab to the Ritual tab (#121)
- DEX-128: Add the Horoscope ritual step and a sun sign preference (#120)
- Fix the quick-code-review argument hint's YAML parsing (#119)
- DEX-127: Add the Ritual destination, navigation and placeholder steps (#118)
- DEX-134: Route every web overlay through a shared WebOverlay primitive (#117)
- DEX-133: Add /quick-code-review skill and retire /review-as-staff (#116)
- DEX-132: Add a /idea skill for rapid prototyping (#115)
- DEX-131: Draw the Appearance theme swatches as circles (#114)
- DEX-129: Match Magic Meal Kit's 24pt row icons (#113)
- DEX-129: Give Settings rows and the alarm sound picker more room (#112)
- DEX-84: Generate daily horoscopes on a pg_cron schedule (#111)
- DEX-125: Let web context menus float over the page instead of dimming it (#110)
- DEX-77: Drag tasks to schedule on large screens (#109)
- DEX-119/DEX-120: Ship the expo-modules-core patch on iOS, fix a masked type error (#107)
- DEX-85: Add an opt-in Mac Catalyst target (#106)
- DEX-66: Add task links and a share extension, and cut 2.1.0 (#105)
- DEX-117: Reset the production demo account daily via GitHub Actions (#104)
- DEX-116: Unblock the SDK 57 dependency bumps expo-doctor asks for (#103)
- DEX-104: Use the nav rail on every tablet (#102)
- DEX-114: Refine task cards, spacing ownership, and settings chrome (#101)
- DEX-107: Fix the iPad Search header, plus DEX-61 style follow-ups (#100)
- DEX-112: Return every unresolved BugBot thread, not just the latest review's (#99)
- DEX-61: Refine styles across the app with a real token system (#98)
- DEX-93: Give the Tasks settings list its back button back (#97)
- DEX-100: Tell a failed tasks fetch apart from a deleted task (#96)
- DEX-101: Give every async modal gate a working close button (#95)
- DEX-94: Seed a first occurrence from the MCP template write paths (#94)
- DEX-102: Extract the showSaveError helper duplicated across five screens (#93)
- DEX-98: Share one task form between create and edit, and shrink MoreMenu (#92)
- DEX-97: Extract shared period-nav and large-screen header from Today/Week (#91)
- DEX-99: Port the /triage-sentry skill from magic-meal-kit (#90)
- DEX-95: Lint all of /src and gate it in CI (#89)
- DEX-96: Add a Week tab for large screens (#88)
- DEX-47: Search across tasks, notes, and journal entries (#87)
- Fix stuck deploy: apply migrations with --include-all (#86)
- DEX-92: Scroll a focused journal field clear of the keyboard (#85)
- DEX-91: Scroll lists under the native tab bar instead of stopping at it (#83)
- DEX-90: Drop the deprecated public.days table (#82)
- DEX-65: Add task templates (#81)
- DEX-51: Split journal and notes into their own tables (#80)
- DEX-86: Auto-apply Edge Function secrets and seed demo on preview branches (#79)
- DEX-72: Add a custom alarm sound, selectable in Settings (#78)
- DEX-87: Allow users to edit a task's deadline (#77)
- DEX-68: Add Delegated task status (#76)
- DEX-74: Add web navigation rail and dock with a create-task button (#75)
- DEX-70: Add subtasks as an in-card checklist, plus inline title editing (#74)
- DEX-75: Fix settings lists scrolling under native tab bar (#71)

## v2.0.0

- Dexter is now a single, universal app for iOS, Android, and the web — one planner, everywhere you work
- Plan your day with prioritization, markdown notes, a customizable journal, habit and goal tracking, and calendar feeds
- Set native alarms on tasks so nothing slips
- Connect your favorite AI tools like Claude, ChatGPT, and Gemini to plan alongside you
- Dexter is now open source under the MIT license
