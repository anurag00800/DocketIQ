# DocketIQ — Project Briefing

Team DOCKET_IQ (ITER, SOA, Bhubaneswar) is in the top 30 of SOA TechXpress 2026. The offline
final is on 4–5 Dec 2026 at the ITER campus. Members: Anurag Dandpat (leader; not a coder, so any
member answers by explaining what the system does), Samriddhi Priya, Anurag Pradhan, Unnati Gupta, Prabin Choudhury.

## Problem statement TX-LAW-01
Legal Aid Case Triage and Dynamic Cause-List Scheduling for Odisha's District Courts.
Disciplines: Law, Operations Research, Data Science. Legal-aid allocation in Odisha's district
courts is manual and unfair. There is no way to assess urgency, match case complexity to
available lawyers, or track whether aid was delivered. The results are repeated adjournments,
long detention, and access gaps for SC/ST and BPL litigants. Cause lists in Bhubaneswar and
Cuttack ignore how long hearings really take, so courtrooms sit idle in the morning and are
overloaded in the afternoon. No data-driven way exists to allocate slots by case type or
historical duration. Tags: case triage, legal-aid allocation, prioritization, court management,
court scheduling, cause-list optimization, resource efficiency, DURATION PREDICTION.

## Product: DocketIQ
Decision support for the legal-aid desk (DLSA) and the court registry. The judge always decides.
Flow: Register (plain-words intake) → Triage (0–100 urgency score with reasons) → Schedule
(parallel courtrooms, skill-matched advocates, no double-booking) → Re-plan (overrun / absent
advocate, one click, logged) → Track (Odia/English SMS preview, litigant view, outcomes,
fairness, manual list vs DocketIQ).

## Live links
- New website (Vercel, auto-deploys from main of https://github.com/anurag00800/DocketIQ, Root Directory = web): https://docket-iq-psi.vercel.app
- Original prototype (GitHub Pages): https://anurag00800.github.io/docketiq-prototype/

## Existing prototype (source of truth for the logic)
https://github.com/anurag00800/docketiq-prototype – a single index.html (HTML/CSS/vanilla JS),
live on GitHub Pages. Port its logic faithfully, then improve it.
**Never delete or modify the prototype's index.html. It is our backup demo.**

Case types (id, short/long minutes, advocate skill):
- bail 15/30 criminal
- undertrial (BNSS 479) 15/25 criminal
- maint (BNSS 144) 20/40 family
- dv (domestic violence) 20/35 family
- mact (motor accident) 25/45 civil
- land 30/60 civil
- ni (cheque bounce, NI 138) 15/30 civil
- labour (wages) 20/35 labour
- juv (juvenile) 15/25 criminal

Keyword lists and Odia names are in TYPES[] in index.html.

Courts: BBSR = Bhubaneswar (Khurda) District Court, CTC = Cuttack District Court; 3 rooms each
and 5 advocates with skill tags (see CX and ADV in index.html). Day 10:30–16:30 (630–990 min),
lunch 13:30–14:00, 5-min buffer per hearing, advocate max 330 min/day.

### Urgency score (capped at 100)
- custody days ÷ 12 (max 25)
- BNSS 479 for bail/undertrial (half of max sentence = max years × 365 ÷ 2 days):
  eligible now +25, within 60 days +18, within 180 days +8
- criminal case with the accused in custody +8
- juvenile +10
- domestic violence +8
- SC/ST +6
- BPL +6
- woman/child/senior/disability +5
- pending ≥ 12 months: months ÷ 6 (max 12)
- base +6

Level: ≥ 45 high, ≥ 25 medium, else low.

### Scheduling
Pinned first, then score (descending), then filing date (oldest first); earliest slot where a
room AND a skill-matched advocate are free, no lunch overlap; overflow rolls to later working
days (Sundays skipped), 8 per day, up to 30 days out.

### Pitch numbers (45-case simulated day)
Team decision (3 Dec 2026): use **seed 2026** (BBSR; CTC = 2027). Bhubaneswar, 45 cases, after a
40-min overrun and the busiest advocate absent (`pitchScenario()` in simulate.ts):
- urgent-case wait 3.9 h → 0.5 h (exact 3.94 → 0.50)
- advocate double-bookings 16 → 0
- skill-matched hearings 50% → 100%

The old slides said 3.1 → 0.7, 9 → 0, 63% → 100%: those are the prototype's seed-7 numbers, which
the engine still reproduces exactly (tested). The slides must be updated to the seed-2026 numbers.

"Simulate full day" MUST use a FIXED SEED so the numbers are identical on every run. If the
engine's numbers change, tell the team; never quietly change or fake them.

## Stack
Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + lucide-react + Recharts. Engine in
pure TypeScript (web/src/lib/engine), tests with Vitest. Storage: localStorage demo mode first
(works offline), Supabase later behind the same data-layer interface. Hosting: Vercel. SMS is a
simulated preview only (real Indian SMS needs DLT registration – "planned"). Fonts: Inter +
Noto Sans Oriya.

## Design
Serious, trustworthy, government-grade but modern. Navy (#0F1B33-ish) + gold accent, generous
white space, big readable numbers, one urgency colour code (high red/orange, medium amber, low
blue). Must look great at 1366×768 (projector) and on a phone. Realistic Odia names, no lorem
ipsum. Every claim the UI makes ("Clash-free", "Logged") must actually be computed.

## Honesty
All cases are simulated (say so in the footer); hearing times are estimates until learned from
data; never show a feature as working if it isn't.

## Working rules
- Team are beginners: explain every step in plain English.
- Work in Phases 0–6 with a gate (summary + checks + explicit consent) between phases.
- Run tests and `npm run build` before ending a phase.
- Commit after every task; one branch per phase; merge to main only when the phase works.
- Never commit secrets: keys go in web/.env.local (git-ignored) and Vercel environment variables.
- Keep docs/LEARN.md up to date: simple explanations of how each part of the code works.

## Machine note
On the team laptop's network, `github.com` resolves to an address that doesn't respond. This
repo's local git config pins `http.curloptResolve=github.com:443:20.207.73.82` (GitHub's India
server) so clone/fetch/push work. Remove it with
`git config --local --unset http.curloptResolve` if it ever causes trouble.

## Supabase (Live mode, Phase 4)
- Project ref `yjohojnrzgcozffsebqm` (region Mumbai). Keys: `NEXT_PUBLIC_SUPABASE_URL` + publishable key in
  `web/.env.local` (git-ignored) and in Vercel env vars (plain config). The service_role/secret key is never used.
- Schema/RLS/functions in `supabase/migrations/0001–0004`; `supabase/seed.sql` is generated by
  `npx tsx web/scripts/make-seed.ts`. All writes go through `sync_day()` (role + version check); litigants use
  `litigant_lookup(case_id, last4)`.
- Roles: desk / registrar / viewer via `role_invites` (emails set directly in the database, not committed).
  Desk and registrar sign in with email + password (accounts created in the Supabase dashboard with Auto Confirm,
  because the free email sender is rate-limited); judges use the one-click anonymous "Judge login" (viewer).
- Front page "Who are you?" cards (`web/src/components/sign-in-doors.tsx`, `#sign-in`): judge → `/login?as=judge`,
  desk → `/login?as=desk`, registrar → `/login?as=registrar`, litigant types a case number → `/case/<id>`.
- Front-page video `web/public/video/docketiq-tour.mp4` (1:53, ~13 MB) via `components/video-tour.tsx`: poster only
  until clicked (no download before), not cached by sw.js. It's an animated stick-figure explainer drawn in code
  (docs/video/anim.html), voice = edge-tts en-IN-NeerjaExpressiveNeural, recorded in Chrome; see docs/video/README.md.
- Fallback: if Supabase is unreachable while the site is open, it switches to Demo mode (localStorage).
  A full offline reload needs the PWA cache (Phase 5).

## Demo flow (Phase 5)
- Guided tour order: simulate → overrun → absent → Insights (= slide numbers) → register bail case → litigant view.
  Registering first would change the 45-case set (Insights 3.1→0.6 instead of 3.9→0.5), so it comes after.
- Presenter keys: R reset · S simulate · O overrun · A absent · I insights · L list · G register · ? help.
- Offline: public/sw.js caches pages + /_next/static after one online visit; tested offline in headless Chrome.

## Judge prep (Phase 6)
- docs/LEARN.md is the study guide (cheat sheet, architecture diagram, 🎤 judge boxes, Part 13 engineering, Part 14 self-test).
- docs/JUDGE_QA.md: 25 hard questions with honest answers. Keep both in sync with the engine's numbers
  (current pitch day with travel gap: rolled over 5 → 10; fairness waits SC/ST 162→142, BPL 196→143,
  women 133→112, children 265→62, everyone else 156→192 minutes).
- Measured speed: plan ≈ 0.07 ms, pitch scenario + compare ≈ 3 ms, 900 cases ≈ 3.4 ms.
- Known privacy gap: logged-in viewers can read the full day plan (names, phone numbers in day_states JSON).
