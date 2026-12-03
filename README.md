<p align="center">
  <img src="docs/assets/banner.svg" alt="DocketIQ — legal-aid triage and dynamic cause lists for Odisha's district courts" width="100%">
</p>

<p align="center">
  <a href="https://github.com/anurag00800/DocketIQ/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/anurag00800/DocketIQ/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Problem statement" src="https://img.shields.io/badge/problem-TX--LAW--01-E0A526?style=flat-square">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-0F1B33?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Vitest" src="https://img.shields.io/badge/tested_with-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2A3D66?style=flat-square"></a>
</p>

<p align="center">
  <b><a href="https://docket-iq-psi.vercel.app">▶ Live demo: docket-iq-psi.vercel.app</a></b>
  &nbsp;·&nbsp; <a href="https://anurag00800.github.io/docketiq-prototype/">Original prototype</a>
  &nbsp;·&nbsp; <a href="#-how-it-works">How it works</a>
  &nbsp;·&nbsp; <a href="#-results-on-a-simulated-45-case-day">Results</a>
  &nbsp;·&nbsp; <a href="#-run-it-locally">Run locally</a>
  &nbsp;·&nbsp; <a href="#-team-docket_iq">Team</a>
</p>

---

## 🏛️ The problem

Legal-aid allocation in Odisha's district courts is **manual**. Nobody measures how urgent a case
is, matches its complexity to an available lawyer, or tracks whether aid was actually delivered.
The results are repeated adjournments, long detention, and access gaps for **SC/ST and BPL**
litigants.

Daily cause lists in Bhubaneswar and Cuttack also **ignore how long hearings really take**, so
courtrooms sit idle in the morning and are overloaded in the afternoon.

<table>
  <tr>
    <td align="center" width="33%"><h2>72.6%</h2>of India's prisoners are undertrials<br><sub>NCRB, Prison Statistics India</sub></td>
    <td align="center" width="33%"><h2>11,448</h2>undertrials in custody for 5+ years (end-2022)<br><sub>India Justice Report 2025</sub></td>
    <td align="center" width="33%"><h2>3.9 h → 0.5 h</h2>average wait for urgent cases on our simulated day<br><sub>DocketIQ vs manual list</sub></td>
  </tr>
</table>

## 💡 What DocketIQ does

**DocketIQ is decision support** for the District Legal Services Authority (DLSA) desk and the
court registry. **The presiding judge always decides the final list**, and every override is
logged with a reason.

<p align="center">
  <a href="https://docket-iq-psi.vercel.app"><img src="docs/assets/screenshot-landing.png" alt="DocketIQ landing page: 'Justice shouldn't wait in the queue', with a live mini cause list re-planned by the engine" width="100%"></a>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshot-board.png" alt="Cause-list board: three courtrooms, hearings coloured by urgency, clash-free badge, after an overrun and an absent advocate"><br><sub><b>Cause-list board</b> after a 40-min overrun and an absent advocate: re-planned in one click, clash-free.</sub></td>
    <td width="50%"><img src="docs/assets/screenshot-insights.png" alt="Insights: manual list vs DocketIQ, urgent wait 3.9 h to 0.5 h, double-bookings 16 to 0, skill match 50% to 100%"><br><sub><b>Insights:</b> the manual list vs DocketIQ on the same 45 cases, measured by the same code.</sub></td>
  </tr>
</table>

> **Try it yourself:** open the [live demo](https://docket-iq-psi.vercel.app) and press
> **Start the 90-second demo**. No login is needed, and it works offline after the first visit.
>
> **Prefer to watch?** The front page has a **1:53 animated stick-figure video** that explains the problem and the five steps
> (*Watch the video* in the top section). It only loads and plays when you click it. How it was
> made: [docs/video/README.md](docs/video/README.md).
>
> **Signing in:** the front page has a **"Who are you?"** section with one card per user, so nobody
> has to type a special address:
> **Judge or visitor** (one-click read-only login) · **Legal-aid desk** and **Court registrar**
> (email + password from the administrator) · **Litigant or family** (type the case number, then the
> last 4 digits of the phone; demo case `DLSA/KHD/26/1418`, code `5249`). The **Sign in** button at
> the top of the front page jumps to it.

## 🔄 How it works

```mermaid
flowchart LR
    A["📝 <b>Register</b><br/>plain-words intake<br/>auto-detects case type"] --> B["⚖️ <b>Triage</b><br/>0–100 urgency score<br/>with reasons"]
    B --> C["🗓️ <b>Schedule</b><br/>parallel courtrooms<br/>skill-matched advocates<br/>no double-booking"]
    C --> D["🔁 <b>Re-plan</b><br/>overrun · absent advocate<br/>one click, every change logged"]
    D --> E["📊 <b>Track</b><br/>Odia/English SMS preview<br/>litigant view · outcomes<br/>fairness · manual vs DocketIQ"]
    style A fill:#0F1B33,color:#fff,stroke:#E0A526
    style B fill:#0F1B33,color:#fff,stroke:#E0A526
    style C fill:#0F1B33,color:#fff,stroke:#E0A526
    style D fill:#0F1B33,color:#fff,stroke:#E0A526
    style E fill:#0F1B33,color:#fff,stroke:#E0A526
```

<details>
<summary><b>The urgency score, rule by rule</b> (click to open)</summary>

| Rule | Points |
|---|---|
| Days in custody ÷ 12 | up to **25** |
| **BNSS §479** (bail / undertrial): half the maximum sentence served → eligible now | **+25** |
| ↳ eligible within 60 days / within 180 days | **+18** / **+8** |
| ↳ first-time offender: eligible after **one-third** of the maximum sentence | same scale |
| ↳ offence punishable by death or life imprisonment | §479 **does not apply** |
| Criminal case with the accused in custody | **+8** |
| Juvenile matter | **+10** |
| Domestic violence (protection needed) | **+8** |
| SC/ST · BPL | **+6** each |
| Woman / child / senior citizen / disability | **+5** |
| Pending 12+ months: months ÷ 6 | up to **12** |
| Every legal-aid case (base) | **+6** |

Score capped at 100. **High ≥ 45 · Medium ≥ 25 · Low below 25.** Every point appears on screen as
a reason, so a registrar or judge can see exactly why a case ranks where it does.
</details>

<details>
<summary><b>How the scheduler decides</b> (click to open)</summary>

1. Sort cases: **pinned by the bench** first → **urgency score** (highest first) → **filing date** (oldest first).
2. For each case, try every courtroom × every advocate and find the **earliest time** when both
   the room **and** the advocate are free: no lunch overlap, a 5-minute buffer after each
   hearing, and no advocate over 330 minutes a day.
3. Prefer an advocate whose **skill matches** the case (criminal, family, civil, labour), then the
   least-loaded one.
4. Cases that don't fit **roll over** to the next working days (Sundays skipped), 8 per day,
   most urgent first.

A simple, explainable **greedy algorithm**: every decision can be read back in plain English.
</details>

## 📈 Results on a simulated 45-case day

Same 45 simulated cases at the Bhubaneswar (Khurda) District Court, with a fixed random seed, so the
numbers are identical on every run. The DocketIQ figures are measured **after** a hearing overran
by 40 minutes **and** an advocate was marked absent.

| | Manual cause list | **DocketIQ** |
|---|:---:|:---:|
| ⏱️ Average wait for high-urgency cases | 3.9 h | **0.5 h** |
| 👥 Advocate double-bookings | 16 | **0** |
| 🎯 Hearings with a skill-matched advocate | 50% | **100%** |
| 🚶 Advocate travel conflicts between buildings | 19 | **0** |
| 🏛️ Idle courtroom minutes before noon | 25 | **0** |
| 🌇 Minutes running past 4:30 PM | 130 | **0** |

> Seed 2026. Exact values: 3.94 h → 0.50 h, 16 → 0, 50% → 100%. An automated test fails if
> these numbers ever change. The TypeScript engine also reproduces the original prototype
> ([`index.html`](index.html)) exactly on the prototype's own seed.
>
> The manual baseline mirrors today's practice: filing order, fixed 20-minute slots, advocates in
> rotation, no clash check. DocketIQ rolls **more** routine cases to later dates than the manual list,
> because it refuses to overbook a courtroom or an advocate.

## 🧱 Tech stack

| Layer | Choice | Why |
|---|---|---|
| Web app | **Next.js 16** (App Router) + **React 19** | Fast pages, one codebase for desk, registry and litigant views |
| Language | **TypeScript** (strict) | Catches mistakes before they reach a courtroom |
| UI | **Tailwind CSS 4** + **shadcn/ui** + **lucide** icons | Clean, accessible, government-grade look |
| Charts | **Recharts** | Manual vs DocketIQ and fairness charts |
| Engine | Pure TypeScript in `web/src/lib/engine` | No screen code, so it can be tested on its own |
| Tests | **Vitest** (77 tests) + GitHub Actions CI | Every scoring rule and scheduling guarantee is checked automatically |
| Motion | **Motion** (`motion/react`) | Re-plans you can see: hearings glide to their new slots; respects reduce-motion |
| Storage | **Supabase** (PostgreSQL, Row Level Security, Realtime) in Live mode · `localStorage` in Demo mode | Shared live boards with database-enforced roles; offline fallback |
| Offline | Service worker + web app manifest | Installable; reloads with no internet after one visit |
| Hosting | **Vercel** | Redeploys on every push to `main` |
| Fonts | Inter + Noto Sans Oriya | Full Odia support |

## 🗺️ Status: built vs planned

| Feature | Status |
|---|:---:|
| Working prototype (single-file HTML), [live on GitHub Pages](https://anurag00800.github.io/docketiq-prototype/) | ✅ Built |
| Next.js + TypeScript project, automated tests, CI | ✅ Built |
| Scheduling engine in TypeScript (triage, BNSS 479 incl. first-time-offender rule, scheduler, re-plan, metrics), covered by automated tests (77 in total) | ✅ Built |
| Website: landing page, plain-words register with live triage, cause-list board (simulate, overrun, absent, outcomes, change log), insights, Odia litigant view | ✅ Built |
| Hearing-duration prediction: P50 / P90 per case type, blended with the planning table (weight n ÷ (n+10)), learns from every held hearing | ✅ Built |
| Judge / registrar overrides (Pin to top, Move) with required reason and audit log · aid-delivery tracking · 30-min travel gap between buildings · planned vs actual | ✅ Built |
| CSV export of the cause list; CSV import with sample file, column guide and row-by-row errors | ✅ Built |
| Supabase Live mode: password and email-link login, desk / registrar / viewer roles enforced by Row Level Security, one-click judge login, realtime updates on every board, automatic offline fallback, litigant lookup by case ID + last 4 phone digits | ✅ Built |
| Installable offline-ready web app (service worker), guided 90-second demo, presenter shortcuts, About page with architecture · Lighthouse: mobile 90 / 100 / 100 / 100, desktop 100 across the board | ✅ Built |
| Study guide ([LEARN.md](docs/LEARN.md)) and 25 judge questions with honest answers ([JUDGE_QA.md](docs/JUDGE_QA.md)) | ✅ Built |
| Real SMS (needs DLT registration in India), OTP for litigant lookup | 🔜 Future |
| Hearing times learned from real eCourts / CIS data (today: simulated history, same method) | 🔜 Future |
| Overnight optimiser (ILP / OR-Tools) for the next day's list; greedy kept for live re-plans | 🔜 Future |
| Odia-script intake, each account linked to its own court, pilot with one DLSA | 🔜 Future |

## 🚀 Run it locally

You need [Node.js](https://nodejs.org) 20.9 or newer and [Git](https://git-scm.com).

```bash
git clone https://github.com/anurag00800/DocketIQ.git
cd DocketIQ/web
npm install
npm run dev        # open http://localhost:3000
```

| Command (inside `web/`) | What it does |
|---|---|
| `npm run dev` | Start the site on your laptop with live reload (Demo mode; add `web/.env.local` from `.env.local.example` for Live mode) |
| `npm test` | Run all automated tests |
| `npm run build` | Make the optimised production build (what Vercel runs) |

The original single-file prototype is [`index.html`](index.html) in the repository root. Open it
directly in any browser; it needs no installation.

## 📁 Project structure

```text
DocketIQ/
├── index.html            ← original prototype (kept unchanged as the backup demo)
├── docs/
│   ├── LEARN.md          ← study guide: how everything works, in plain English
│   ├── JUDGE_QA.md       ← 25 hard questions with honest answers
│   └── assets/           ← images used in this README
├── supabase/             ← database schema, Row Level Security, functions, seed data
└── web/                  ← the new Next.js app
    ├── public/sw.js      ← service worker (offline support)
    └── src/
        ├── app/          ← pages (each folder is a web address)
        ├── components/   ← reusable UI pieces
        ├── lib/engine/   ← triage + scheduling engine (pure TypeScript, tested)
        └── lib/data/     ← data layer: Demo mode (localStorage) and Live mode (Supabase)
```

**How fast?** The scheduler plans a day's list in about 0.07 ms; the full pitch scenario (three
plans, the manual list and every measurement) takes about 3 ms, measured on a laptop. It's a
greedy heuristic, chosen for speed and explainability. It isn't guaranteed optimal; see
[JUDGE_QA.md](docs/JUDGE_QA.md) Q2.

## 👥 Team DOCKET_IQ

**Institute of Technical Education and Research (ITER), Siksha 'O' Anusandhan, Bhubaneswar**

| | |
|---|---|
| **Anurag Dandpat** | Team leader · technical lead |
| **Samriddhi Priya** | Team member |
| **Anurag Pradhan** | Team member |
| **Unnati Gupta** | Team member |
| **Prabin Choudhury** | Team member |

Built for the **SOA TechXpress 2026** offline final (4–5 December 2026, ITER campus).
Disciplines: Law · Operations Research · Data Science.

---

<p align="center"><sub>
⚠️ <b>All cases and names are simulated.</b> No real litigant data is used. Hearing times are
planning estimates until learned from real court data. DocketIQ supports, and never replaces,
the judgment of the court.
</sub></p>
