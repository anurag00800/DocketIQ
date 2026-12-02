# LEARN.md — How DocketIQ works, in simple words

This file is Anurag's study guide for the judges' questions. Each phase adds a section.

---

## 1. The tools we use

### Next.js
Next.js is a framework (a ready-made skeleton) for building websites with React. It decides
which page to show for which web address: the file `web/src/app/page.tsx` becomes `/`, and
`web/src/app/app/list/page.tsx` will become `/app/list`. This is called the **App Router**. It
also turns our code into a fast, optimised website when we run `npm run build`.

### React
React is a JavaScript library for building screens out of small reusable pieces called
**components**, like a `ScoreRing` or a `HearingBlock`. Each component is a function that
takes some data and returns what should appear on screen. When the data changes (for example a
new case is registered), React redraws only the parts that changed.

### TypeScript
TypeScript is JavaScript with **types**: labels that say what kind of data something is, for
example "custody days is a number". The editor and the build check these labels and catch
mistakes before the website runs, such as passing text where a number was expected. Files end
in `.ts` (plain logic) or `.tsx` (logic plus screen layout).

### Tailwind CSS
Tailwind is a way to style the page by writing short class names right on each element, for
example `p-4` (padding), `text-lg` (larger text) or `bg-slate-900` (dark background). There's no
separate stylesheet to keep in sync, so the design stays consistent. **shadcn/ui** gives us
ready-made, good-looking components (buttons, cards, dialogs) built with Tailwind, copied into
`web/src/components/ui/` so we own and can edit them.

### Vercel
Vercel is a hosting company made by the creators of Next.js. We connect it to our GitHub
repository once; after that, every time we push code to the `main` branch, Vercel rebuilds the
site and puts it live on a `….vercel.app` web address within a minute or two. The free plan is
enough for us.

### Supabase
Supabase is an online database service (a PostgreSQL database plus login and live updates). In
Phase 4 (optional) it can store cases so that several laptops see the same data and update
live. Until then we store everything in the browser's **localStorage** (a small storage box
inside each browser), which also means the demo works with no internet.

### Smaller helpers
- **lucide-react**: a set of clean icons (gavel, clock, user…).
- **Recharts**: draws the bar charts on the Insights page.
- **Vitest**: runs our automatic tests (`npm test`). A test is a small program that checks, for
  example, that "an advocate is never in two rooms at once".
- **Git / GitHub**: Git saves snapshots of the code (commits); GitHub stores them online.

---

## 2. How they fit together in DocketIQ

```
 Litigant / desk officer / registrar
              │  (browser: laptop or phone)
              ▼
 ┌──────────────────────────────────────────────┐
 │  Next.js website (React + TypeScript +       │
 │  Tailwind + shadcn/ui)                       │
 │   Screens: Landing · Register · Cause list · │
 │            Insights · Litigant view          │
 │              │ calls                         │
 │              ▼                               │
 │  Engine (pure TypeScript, tested by Vitest)  │
 │   detect → triage → schedule → re-plan       │
 │              │ reads/saves through           │
 │              ▼                               │
 │  Data layer (one small interface)            │
 │   ├─ Demo mode: localStorage (offline)       │
 │   └─ Live mode: Supabase (optional, Phase 4) │
 └──────────────────────────────────────────────┘
              ▲
     Vercel builds and hosts it from GitHub
```

- The **engine** is the brain: it scores urgency and builds the cause list. It is plain
  TypeScript with no screen code, so it can be tested on its own and explained line by line.
- The **screens** only show what the engine computes. They never invent numbers.
- The **data layer** is a small "socket": today the localStorage plug is in it, and later we can
  swap in the Supabase plug without changing the engine or the screens.

---

## 3. Where things live in the repository

```
docketiq-prototype/
├─ index.html        ← original prototype (backup demo, never edited)
├─ CLAUDE.md         ← project briefing
├─ docs/LEARN.md     ← this file
└─ web/              ← the new Next.js website
   ├─ package.json   ← list of libraries + commands (dev, build, test)
   ├─ src/app/       ← pages (each folder = a web address)
   ├─ src/components ← reusable screen pieces
   └─ src/lib/       ← engine (Phase 1) and data layer (Phase 2)
```

### Commands (run inside the `web` folder)
- `npm run dev`: starts the website on your laptop at http://localhost:3000 (changes appear
  instantly).
- `npm test`: runs all automatic tests.
- `npm run build`: makes the optimised production version (what Vercel runs). If this fails,
  Vercel would fail too.
