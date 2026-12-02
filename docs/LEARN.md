# LEARN.md: Coding from zero, for DocketIQ

Hi Anurag. This file is for you. You don't need to know anything before reading it.
Read it slowly, one part at a time. Each phase will add a new part.

---

## Part 1: What is "code"?

**Code is a list of instructions for a computer.**

That's all it is. It's like a recipe.

A recipe says:
> 1. Take 2 eggs.
> 2. Break them into a bowl.
> 3. Stir.

Code says:
> 1. Take the number of days the person has been in jail.
> 2. Divide it by 12.
> 3. Add that to the urgency score.

The computer is like a very obedient cook who **cannot think**. It does **exactly** what the
recipe says, nothing more. If the recipe has a mistake, the cook makes the mistake.

We write code in special languages that both humans and computers can read. Ours is called
**TypeScript**. (More on that below.)

---

## Part 2: What is a website?

When you open a website, three things happen:

1. Your phone or laptop **asks** another computer somewhere: "Please send me the page."
2. That other computer **sends** the page.
3. Your **browser** (Chrome, Edge, Safari) **shows** it.

So a website is just **files kept on a computer that is always switched on**, ready to be sent
to anyone who asks.

👉 Our job: write those files, then put them on a computer that is always on.

---

## Part 3: Our tools, one by one

Think of building DocketIQ like **building a small office building**.

| Tool | What it is in simple words | In our building it is… |
|------|---------------------------|------------------------|
| **Node.js** | A program that lets your laptop run our code. | The **electricity**. Nothing works without it. |
| **npm** | A shop that gives free ready-made code pieces. | The **hardware shop** where we buy doors and windows instead of making them. |
| **Git** | Saves a photo of all our code every time we finish something. | A **camera**. If we break something, we look at an old photo and go back. |
| **GitHub** | A website that keeps those photos safe online. | A **locker** outside the building. |
| **Next.js** | A ready skeleton for websites. | The **walls and floors**. |
| **React** | Lets us build the screen from small reusable blocks. | **LEGO bricks**. One brick = one button or one card. |
| **TypeScript** | The language we write in. It checks our mistakes. | A **strict teacher** who says "this should be a number, not a word!" before anyone gets hurt. |
| **Tailwind** | A quick way to choose colours, sizes and spacing. | **Paint and furniture**. |
| **shadcn/ui** | Ready-made nice buttons, boxes and pop-ups. | **Ready-made furniture** from a good shop. |
| **Vitest** | Runs automatic checks on our code. | A **safety inspector** who checks every room before opening day. |
| **Vercel** | A computer that is always on and shows our website to the world. | The **land** where the building stands, with a public address. |
| **Supabase** | An online cupboard to store data (maybe later). | A **shared filing cabinet** that many offices can open. |
| **localStorage** | A small storage box inside each browser. | A **drawer in your own desk**. Works even with no internet. |

---

## Part 4: How the pieces of DocketIQ talk to each other

Imagine a **court office** with three people.

```
   👤 You (the user) click a button on the website
                 │
                 ▼
   🪟 THE SCREEN (front desk)
      Shows forms, buttons, the cause list.
      It does NOT decide anything. It only shows.
                 │  "Here is a new bail case. What should we do?"
                 ▼
   🧠 THE ENGINE (the brain / the clerk who thinks)
      Gives the urgency score (0 to 100).
      Finds a free courtroom, a free time and a matching lawyer.
                 │  "Please save this."
                 ▼
   🗄️ THE DATA LAYER (the filing cabinet)
      Today: a drawer in the browser (localStorage).
      Later: an online cabinet (Supabase).
```

Why split it like this?
- **The brain can be tested alone.** The safety inspector (Vitest) checks the brain without
  needing any screen.
- **The screen never makes up numbers.** It only shows what the brain calculated. So when a
  judge asks "is this number real?", the answer is always yes.
- **We can change the filing cabinet later** without touching the brain or the screen.

> 🎤 **How to say it to a judge:**
> "DocketIQ has three layers: the screen, a tested scheduling engine, and a data layer. The
> engine makes every decision, so every number on screen is really calculated."

---

## Part 5: Where our files are

A folder is like a cupboard. Here is what's inside ours:

```
docketiq-prototype/            ← the whole project
├─ index.html                  ← our OLD demo. We never touch it. It's the backup.
├─ CLAUDE.md                   ← notes about the project (the briefing)
├─ docs/
│  └─ LEARN.md                 ← this file you are reading
└─ web/                        ← the NEW website lives here
   ├─ src/app/                 ← the pages (each folder = one web page)
   ├─ src/components/          ← the LEGO bricks (buttons, cards…)
   ├─ src/lib/                 ← the brain (engine) and filing cabinet (data layer)
   └─ package.json             ← the shopping list of tools we bought from npm
```

---

## Part 6: Three magic words (commands)

A **command** is a sentence you type to tell the computer to do something.
You type it in the **terminal** (a black or blue window where you type instead of click).
You must be inside the `web` folder.

| You type | What happens |
|----------|--------------|
| `npm run dev` | Switches the website ON, only on your laptop. Open **http://localhost:3000** to see it. (`localhost` means "this same laptop".) |
| `npm test` | The safety inspector checks everything. Green = good. Red = something is wrong. |
| `npm run build` | Makes the final, fast version. If this works on your laptop, it will work on Vercel too. |

---

## Part 7: Tiny dictionary

- **Browser**: the app you use to open websites (Chrome, Edge).
- **Bug**: a mistake in the code.
- **Commit**: one saved photo of the code (Git).
- **Branch**: a separate copy to try new things without breaking the main copy.
- **Main**: the main copy, the one that goes live.
- **Deploy**: put the website on the internet.
- **Function**: one small recipe inside the code, with a name, like `triage` (give a score).
- **Test**: a small check, like "a lawyer is never in two courtrooms at the same time".

---

---

# 🧠 PART 8: THE ENGINE (the brain) — built in Phase 1

The engine lives in `web/src/lib/engine/`. It has **no buttons and no screens**. It only takes
cases in and gives decisions out. Think of it as the **clerk who thinks**.

Each file is one job:

| File | Its one job | Like a… |
|------|-------------|---------|
| `types.ts` | Describes what a "case", a "hearing" and a "day" look like | Blank forms with fixed boxes |
| `reference.ts` | Fixed facts: 9 case types, 2 courts, 3 rooms each, 5 advocates each, court hours | The notice board on the wall |
| `detect.ts` | Reads plain words and guesses the case type | A receptionist who listens |
| `triage.ts` | Gives the urgency score 0–100 with reasons | A doctor in an emergency room |
| `scheduler.ts` | Makes today's cause list | A timetable maker |
| `replan.ts` | Fixes the timetable when something goes wrong | A station master when a train is late |
| `manual.ts` | Copies how lists are made by hand today | The "before" photo |
| `metrics.ts` | Measures both lists with the same ruler | A scorekeeper |
| `simulate.ts` | Makes 45 realistic pretend cases, the same every time | A practice exam |
| `*.test.ts` | 50 automatic checks | The safety inspector |

---

## 8.1 detect: "what kind of case is this?"

The litigant says: *"My brother has been in jail for 14 months in a theft case. Maximum
punishment is 3 years."*

1. Each case type has a list of **clue words**. Bail: `bail, jail, custody, arrest, jamin, remand, police`.
2. The engine counts the clue words for each type. "jail" appears, so **bail** gets 1 point.
3. The type with the most clue words wins. More clue words mean more **confidence**.
4. It also finds **numbers with units**: "14 months" sits next to "jail", so it means
   **custody = 14 × 30 = 420 days**. "3 years" sits next to "maximum punishment", so it means
   **max sentence = 3 years**.

> 🎤 **Say to a judge:** "Intake is keyword-based and fully transparent: we show which words
> matched. The desk officer can always change the type by hand."

---

## 8.2 triage: the urgency score

Like a hospital emergency room: **the most urgent patient is seen first.** Every rule adds
points, and every point is shown on screen as a reason.

| Rule | Points |
|------|--------|
| Days in custody ÷ 12 | up to 25 |
| **BNSS 479**: half the max sentence already served → can be released on bond now | +25 |
| ...will be eligible within 60 days / within 180 days | +18 / +8 |
| Criminal case and the person is locked up | +8 |
| Child (juvenile) case | +10 |
| Domestic violence (someone needs protection) | +8 |
| SC/ST · BPL | +6 each |
| Woman / child / senior / disability | +5 |
| Case pending 12+ months: months ÷ 6 | up to 12 |
| Every legal-aid case | +6 |

**45 or more = HIGH (red)**, 25 or more = MEDIUM (amber), below 25 = LOW (blue).

### Two NEW law rules we added (BNSS Section 479)
- **First-time offender:** they can be released after **one-third** of the max sentence, not half.
  Example: max 3 years = 1,095 days. Half = 547 days. One-third = **365 days**. So a first-timer
  who has spent 400 days inside is **already eligible**.
- **Death or life imprisonment offences:** Section 479 **does not apply**. The engine gives 0
  points and writes the reason "BNSS 479 does not apply" so nobody is confused.

### Worked example: Sushila Nayak (our demo case)
640 days in custody, max sentence 3 years, SC/ST, BPL, pending 21 months:
- custody 640 ÷ 12 = 53 → capped at **25**
- BNSS 479: half of 3 years = 547 days; 640 > 547 → eligible now **+25**
- criminal + in custody **+8**
- SC/ST **+6**, BPL **+6**
- pending 21 months: 21 ÷ 6 = 3.5 → **+4**
- base **+6**
- **Total = 80 → HIGH**

> 🎤 **Say to a judge:** "The score is a transparent checklist, not a black box. Every point
> has a written reason, and the reasons always add up to the score."

---

## 8.3 scheduler: making the timetable (the most important part)

Imagine **3 courtrooms** and **5 lawyers**, open 10:30 AM to 4:30 PM, lunch 1:30–2:00.

The scheduler is **greedy**. Greedy means: *take the most important case and give it the best
free slot right now. Then the next case. Never go back.* It's like letting the most urgent
patients pick their appointment first.

**Step by step:**
1. **Line up the cases**: cases pinned by the judge first, then highest score, then the oldest
   filing.
2. For the first case in line, **try every courtroom with every lawyer** (3 × 5 = 15 pairs).
3. For each pair, find the **earliest time both are free**, with these rules:
   - add **5 minutes of buffer** after each hearing (people leaving, the next case called)
   - **never** cross lunch
   - finish by 4:30 PM
   - no lawyer works more than **330 minutes** in a day
4. Choose the best pair:
   - a lawyer with the **right skill** (criminal / family / civil / labour) always wins
   - among those, pick the **earliest time**, with a tiny nudge towards the less busy lawyer
5. **Book it.** That room and that lawyer are now busy at that time.
6. Repeat for the next case.
7. Cases that don't fit **roll over** to the next working days: 8 per day, Sundays skipped,
   most urgent first.

**Why can't a lawyer be in two rooms at once?** In step 3 the engine checks the lawyer's own
diary as well as the room's diary. A slot is used only if **both** diaries are empty. Our tests
check this on 48 different pretend days.

> 🎤 **Say to a judge:** "We use a greedy priority scheduler: urgent cases choose first, and
> each gets the earliest slot where a free courtroom and a skill-matched advocate meet. It runs
> in milliseconds and every decision is explainable in one sentence. An optimal solver could
> squeeze a little more, but it would be slower and much harder to explain to a registrar."

---

## 8.4 replan: when things go wrong

Real courts are messy. Two buttons handle it:

**"Hearing overran +40 min"**
- That hearing keeps its start time and becomes 40 minutes longer.
- Hearings that **already started stay where they are**. You can't change the past.
- Everything after "now" is planned again by the same scheduler.

**"Advocate absent"**
- That lawyer is removed from today.
- Their hearings get **another skill-matched lawyer** or a new time.
- Hearings already finished never move.

**Every change is written in the change log**: which case, **from** (old room, time, lawyer)
**→ to** (new ones), and **why**.

> 🎤 **Say to a judge:** "Re-planning only touches the future. Finished and running hearings
> are frozen, and every moved hearing is logged with its old slot, new slot and the reason."

---

## 8.5 manual vs DocketIQ: a fair comparison

To prove DocketIQ helps, we compare it with how lists are made **by hand today**, on the
**same 45 cases**. The manual list:
- takes cases in **filing order** (it ignores urgency)
- gives every case a **fixed 20-minute slot**
- fills courtrooms in turn: 1, 2, 3, 1, 2, 3…
- gives lawyers in rotation, with **no clash check** and **no skill check**

Then both lists are measured with the **same ruler** (`metrics.ts`):

| What we measure | Simple meaning |
|---|---|
| Urgent-case wait | How long a HIGH-urgency case waits from 10:30 until its hearing |
| Double-bookings | Times one lawyer is booked in two rooms at the same time |
| Skill match | % of hearings where the lawyer has the right skill |
| Idle morning minutes | Minutes a courtroom stands empty before 12:00 (lawyer stuck in another room) |
| Overrun past 4:30 | Minutes hearings would run after closing time |
| Rolled over | Cases moved to a later day |
| Wait by group | Average wait for SC/ST, BPL, women, children, everyone else |

---

## 8.6 Our numbers (write these down for the pitch!)

**Bhubaneswar (Khurda) District Court, 45 simulated cases, seed 2026.**
The pitch story: a full day, then a hearing overruns by 40 minutes, then the busiest lawyer is
absent.

| | Manual | DocketIQ |
|---|---|---|
| ⭐ Urgent-case wait (after overrun + absent lawyer) | **3.94 h** | **0.50 h** |
| ⭐ Lawyer double-bookings | **16** | **0** |
| ⭐ Skill-matched hearings | **50%** | **100%** |
| Idle courtroom minutes before noon | 25 | **0** |
| Minutes running past 4:30 PM | 130 (6 hearings) | **0** |
| Cases rolled to another day | 5 | 11 |
| Urgent cases rolled to another day | 0 | **0** |
| *(Full day, before any disruption)* urgent wait · double-bookings · skill | *3.57 h · 10 · 48.8%* | *0.17 h · 0 · 100%* |

**On the slides (rounded): urgent wait 3.9 h → 0.5 h · double-bookings 16 → 0 · skill match
50% → 100%.** An automatic test fails if these numbers ever change.

**Why does DocketIQ roll MORE cases forward (11 vs 5)?** Because it **refuses to overbook**.
The manual list "fits" more cases only by double-booking lawyers and running past closing
time. In real life those cases get adjourned anyway, but nobody knows in advance.

**Wait by group (minutes from 10:30 to the hearing, manual → DocketIQ):**
SC/ST 162 → 132 · BPL 196 → 143 · Women 133 → 115 · Children 265 → 62 · Everyone else 156 → 185.
The vulnerable groups wait less. "Everyone else" waits a bit longer, because urgent and
vulnerable cases now go first. That is the point of triage, and it's fair to say so if a judge
asks.

### What is a "seed"?
The computer makes "random" pretend cases with a formula. The **seed** is the starting number.
**Same seed = exactly the same 45 cases, every time, on every laptop.** That's why our numbers
never change between runs. We use **seed 2026** (Bhubaneswar) and **2027** (Cuttack).

The old prototype used seed 7. The new engine gives *exactly* the prototype's numbers on seed 7
(3.08 h → 0.74 h, 9 → 0, 62.5% → 100%), and a test checks this. That proves the new engine is a
faithful copy of the prototype's logic.

> 🎤 **Say to a judge:** "All cases are simulated with a fixed seed, so anyone can re-run our
> numbers and get exactly the same result. The test suite enforces it."

---

---

# 🖥️ PART 9: THE SCREENS — built in Phase 2

Remember the three people in the office (Part 4)? The **screens are the front desk**. They show
things and pass button clicks to the brain. **They never calculate a number themselves.**

## 9.1 The five pages

| Web address | Who it's for | What it shows |
|---|---|---|
| `/` | Judges, visitors | Landing page: the problem in 3 numbers, the 5 steps, our results, the team |
| `/app/register` | Legal-aid desk | Type the case in plain words → live score, reasons and the **real** slot |
| `/app/list` | Court registry | The cause-list board: rooms × time, with all the demo buttons |
| `/app/insights` | Everyone | Manual list vs DocketIQ on the same cases, plus fairness |
| `/case/DLSA-KHD-26-1418` | The litigant | One big card on the phone, in Odia (English toggle) |

Each page is a folder in `web/src/app/`. For example, `web/src/app/app/list/page.tsx` **is** the
page at `/app/list`. That's the Next.js "App Router" from Part 3.

## 9.2 How a button click travels (example: "Advocate absent")

```
You click "Mark absent and re-plan"
   │
   ▼
cause-list.tsx (the screen)  → calls absent("S. Das")
   │
   ▼
lib/data/demo.tsx (the connector) → calls the ENGINE: advocateAbsent(day, "S. Das", clock)
   │
   ▼
lib/engine/replan.ts (the brain) → re-plans, writes the change log, returns a NEW day
   │
   ▼
demo.tsx saves the new day (localStorage) and tells the screens "the day changed"
   │
   ▼
The board redraws; the moved hearings flash gold; a toast says what happened
```

## 9.3 The data layer (the filing cabinet) — `web/src/lib/data/`

- `store.ts` defines a **DataStore**: a small "socket" with 3 holes: `load()`, `save()`, `clear()`.
- Today the plug in that socket is **localStorage**: a small storage box inside each browser.
  It works with **no internet**, so venue Wi-Fi can't break the demo.
- In Phase 4 (optional), a **Supabase** plug can go in the same socket. The engine and the
  screens don't change at all.
- `demo.tsx` holds the current day in memory, saves it after every change, and offers one
  function per button.

**Why does each laptop have its own demo?** Because localStorage lives inside *that* browser.
Reset demo puts back the exact seeded morning list (seed 2026), so every demo starts the same.

## 9.4 Honesty built into the screens

- "**Clash-free**" on the board is **calculated** every time. It checks all pairs of hearings
  for the same room or the same advocate overlapping. If there were a clash, the badge would turn
  red and show the count.
- The landing page's numbers are **calculated by the engine** when the website is built, not
  typed in.
- The footer on every page says the cases are simulated and the SMS is only a preview.
- The litigant view says "Simulated demo data · not a court record".

## 9.5 Words you might hear

- **Component**: one LEGO brick of the screen (e.g. `ScoreRing`, `Board`, `CaseSheet`).
- **Toast**: the small message that pops up at the top ("Re-planned: 29 hearings re-timed…").
- **Slide-over / sheet**: the panel that slides in from the right when you click a hearing.
- **Dialog**: the small box in the middle asking "Which hearing?" / "Which advocate?".
- **Responsive**: the same page rearranges itself for a phone or a projector.

> 🎤 **Say to a judge:** "The screens are thin. Every number and every decision comes from the
> tested engine. The data sits behind a small interface, so today it runs offline in the browser,
> and tomorrow the same screens can run on a shared Supabase database."

---

---

# ⏱️ PART 10: WHAT JUDGES WILL ASK ABOUT — built in Phase 3

## 10.1 Duration prediction (learning how long hearings really take)

**The problem:** the old list says "a land case takes 30 minutes". In real life it often takes
40. So the afternoon overflows.

**Our fix, in 3 steps** (file: `web/src/lib/engine/duration.ts`):

1. **Write down how long each hearing really took.** When a hearing is marked *Held*, the
   desk types the real minutes (the box is already filled with the planned time).
2. **For each case type, find two numbers from those records:**
   - **P50 ("typical")**: line up all the times from shortest to longest and take the one in
     the **middle**. Half the hearings were shorter, half were longer.
     Example: 10, 20, 30, 40 minutes → P50 = 25.
   - **P90 ("long")**: 9 out of 10 hearings finished within this time. We use it for hearings
     marked "long".
3. **Don't trust a few records too much. Blend them with the old table:**

   > planned time = **w** × (data) + (1 − **w**) × (table), where **w = n ÷ (n + 10)**

   - n = number of records for that case type
   - 0 records → w = 0 → 100% table
   - 10 records → w = 0.5 → half data, half table
   - 90 records → w = 0.9 → mostly data

   It's like a new cricket coach: after one match he doesn't throw away everything he knew.
   After 90 matches, he trusts what he has seen.

**In the demo:** we start with **300 simulated past hearings** (fixed seed). Insights shows a
card per case type: planned vs learned P50/P90 and how many records it learned from. **Real court
data would replace the simulated history; the method stays the same.**

**The switch:** the cause list has a **"Hearing times: Planning table / Learned P50/P90"**
switch. The default is the planning table, so the pitch numbers stay exactly as on the slides.
Flip it to see the scheduler plan with learned times live.

> 🎤 **Say to a judge:** "We predict hearing length per case type from past hearings: the median
> (P50) for normal hearings and P90 for long ones. With few records we lean on the planning
> table, and trust the data more as it grows: weight = n over n plus 10. Every held hearing
> makes the model better."

## 10.2 Judge / registrar overrides

On any hearing: **Pin to top** or **Move** (choose room and time). **A reason is required.**
- The log records **who** (Presiding judge / Registrar), **when**, **what** and **why**.
- The engine re-plans everyone else around the change.
- A "Move" is refused, with a plain message, if it would cross lunch, run past 4:30, clash with
  another hearing in that room, or leave no advocate free.
- A moved hearing **stays where the judge put it** in later re-plans (unless its advocate goes
  absent).

> 🎤 **Say to a judge:** "The bench always has the last word. Overrides need a reason and are
> audited. The system plans around them; it never undoes them."

## 10.3 Aid-delivery tracking (was legal aid actually delivered?)

Each case moves through: **registered → advocate assigned → first hearing → outcome**.
Insights shows the counts at each step, the **average days to get an advocate**, and **held vs
adjourned**, overall and for SC/ST, BPL, women and children. Adjournment reasons are counted too.
*(Registration dates of the simulated cases are simulated.)*

## 10.4 Travel gap between buildings

Court 1 and Court 2 are in the **Main block**; Court 3 is in the **Family Court building**. A lawyer
can't be in two buildings at once, so the scheduler keeps **at least 30 minutes** between a
lawyer's hearings in different buildings.
- Bhubaneswar pitch day: manual list **19 travel conflicts**, DocketIQ **0**.
- This did **not** change our main slide numbers (3.9 → 0.5 h, 16 → 0, 50% → 100%).

## 10.5 CSV import and export

- **Export CSV:** downloads today's cause list as a spreadsheet file (opens in Excel).
- **Import CSV:** add many cases at once. Download the sample file, fill it in, upload.
  Only `name` is required; the case type is detected from the description if empty. Every bad
  row is explained (e.g. *"Row 4: unknown type "robbery""*) and nothing is saved until you
  press Import.

## 10.6 Planned vs actual

After you mark hearings held with real minutes, the board shows a thin bar under each held
hearing (green = on time, red = longer than planned), plus a "Planned vs actual" panel.

## 10.7 Motion design (why the site moves)

The motion explains what the engine does: when the day re-plans, every hearing **glides** to its
new slot (even into another courtroom) and moved ones glow gold. Numbers count up. On a phone
with "reduce motion" turned on, everything still works with no animation. Library: **Motion**
(`motion/react`).

## 10.8 Numbers check (Phase 3)

| Bhubaneswar pitch day | Manual | DocketIQ |
|---|---|---|
| Urgent wait | 3.9 h | 0.5 h |
| Double-bookings | 16 | 0 |
| Skill match | 50% | 100% |
| **Travel conflicts (new)** | **19** | **0** |
| *If "Learned P50/P90" is switched on:* urgent wait · double-bookings · skill | *3.8 h · 8 · 53%* | *0.6 h · 0 · 100%* |

70 automated tests now check all of this (duration model, overrides + re-plan, travel gap,
CSV, aid tracking, and that the slide numbers never change silently).

---

---

# 🗄️ PART 11: SUPABASE — the shared filing cabinet (Phase 4)

## 11.1 What is a database?
A **database** is a set of very organised tables (like Excel sheets) kept on a computer that is
always on. **Supabase** gives us one (it's called PostgreSQL) plus login and live updates.

**Demo mode vs Live mode** (switch at the top right):
| | Demo mode | Live mode |
|---|---|---|
| Where cases are saved | In this browser only | In the Supabase database |
| Other laptops see changes? | No | **Yes, within a second** |
| Works with no internet? | **Yes** | Falls back to Demo mode automatically |
| Who can change things? | Anyone | Depends on your role |

## 11.2 Our tables (folder `supabase/migrations/`)
- `courts`, `rooms`, `advocates`: fixed facts.
- `day_states`: **one row per court** holding today's whole plan + a **version number**.
- `cases`, `hearings`, `outcomes`, `duration_records`, `change_log`: the same plan as normal
  tables, for reports and audits. `overrides` is a view of the change log.
- `profiles`, `role_invites`: who is desk, registrar or viewer.

## 11.3 RLS: security inside the database
**RLS = Row Level Security.** The rules live *inside the database*, so even someone who skips our
website and talks to the database directly can't break them.
- **Viewer** (judges, visitors, the one-click "Judge login"): can only **read**.
- **Desk**: can **register** cases.
- **Registrar**: can register, re-plan, record outcomes, override and reset.
- Nobody can write to the tables directly. Every change goes through one function,
  **`sync_day()`**, which checks your role first.
- Roles can't be changed from the website. They're set in the database by the administrator.
- Litigants don't log in. They use **`litigant_lookup()`**, which returns *one* case only if the
  last 4 phone digits match. (OTP by SMS is planned.)

We tested this from outside: a viewer trying to change the list gets *"forbidden: viewers cannot
change the list"*, and the list of role emails can't be read at all.

## 11.4 The version number (two people saving at once)
Each save says "I'm changing version 7". If someone else already made it version 8, the database
says **conflict**. The website then loads the newer list and tells you, so **nobody's change is
silently overwritten**.

## 11.5 Realtime: every board updates live
Every open board **listens** to the `day_states` table. When anyone saves, Supabase pushes the new
plan to every listener, and their board animates to the new slots, with moved hearings flashing
gold. The green **Live** dot means you're connected.

## 11.6 Login
- **Desk / registrar:** type your email, get a **magic link** (no password), click it.
- **Judge login:** one click, read-only (an "anonymous" sign-in).
- ⚠️ Supabase's free email sender allows only **a few emails per hour**. Sign in on each laptop
  **before** the event; you stay signed in.

## 11.7 Keys (and what must stay secret)
- `NEXT_PUBLIC_SUPABASE_URL` and the **publishable/anon key** are meant to be public. They're in
  `web/.env.local` (never uploaded to GitHub) and in Vercel's settings.
- The **service_role / secret key** bypasses all security. It is **not** in our code and must never
  be shared.

> 🎤 **Say to a judge:** "Live mode runs on Supabase (PostgreSQL). Permissions are enforced in the
> database with Row Level Security, so viewers are read-only and only the registrar can re-plan or
> override. Every board updates in real time. If the network fails, the app falls back to an
> offline demo mode, so the courtroom never waits on Wi-Fi."
>
> 🎤 **Privacy (DPDP Act 2023):** "Litigants see only their own case after matching their phone
> digits; only the last 4 digits are stored in the report tables; all demo data is simulated."

---

---

# 🛡️ PART 12: THE UNBREAKABLE DEMO (Phase 5)

## 12.1 Works with no internet (PWA + service worker)
- A **service worker** (`web/public/sw.js`) is a small helper the browser keeps for our site. On
  the first visit it **saves** the main pages and every file they need on the device.
- After that, the site opens even with **Wi-Fi off**, even after a full reload.
- Pages always try the internet first (so you get the newest version) and use the saved copy only
  when offline. The database (Supabase) is never cached, so Live mode stays truly live.
- If the database can't be reached, the site switches to **Demo mode in about half a second**.
- **PWA** = Progressive Web App. Phones can "Add to Home screen" and open DocketIQ like an app
  (manifest + icons in `web/src/app/manifest.ts` and `icon.tsx`).

**Tested in a real Chrome:** all 6 pages reloaded offline, and "Simulate full day" still worked
offline (36 hearings listed).

⚠️ It only works **after one online visit** on that device. **Open the site once on every laptop
and phone you'll use**, with internet, before the event.

## 12.2 Guided demo ("Start demo", bottom-left)
A small card walks through the story. Every step can be done by hand or with **"Do it for me"**:
1. A full day arrives → 2. A hearing overruns → 3. An advocate is absent → **4. Insights (the slide
numbers)** → 5. A new bail case is registered and lands near the top → 6. The litigant view in Odia
(Sushila Nayak's digits: **5249**).

**Why this order?** If the bail case is registered *first*, the day has a different set of 45
cases, so Insights would show 3.1 h → 0.6 h instead of the slides' 3.9 h → 0.5 h. Registering it
after the comparison keeps the screen and the slides identical.

If a read-only viewer presses Start demo, that device switches to Demo mode so every step works.
The landing page's **"Start the 90-second demo"** button opens the tour directly.

## 12.3 Presenter shortcuts (press ? to see them)
**R** reset · **S** simulate full day · **O** first hearing overran +40 · **A** busiest advocate
absent · **I** Insights · **L** cause list · **G** Register · **Esc** close the tour.
(They don't fire while you're typing in a box.)

## 12.4 Quality checks
- **Projector:** checked at 1366×768 and 1280×720, at 100% and 125% zoom, on all main pages:
  no sideways scrolling. Fixed a crowded header and overlapping time labels at 125%.
- **Lighthouse** (Google's quality score, landing page):
  mobile Performance 90 · Accessibility 100 · Best practices 100 · SEO 100;
  desktop 100 · 100 · 100 · 100.
- **Accessibility:** every text colour passes the contrast check; keyboard focus shows a gold
  outline; animations switch off when the device asks for reduced motion.

## 12.5 About page
`/about`: the problem, our approach, an **architecture diagram**, built vs planned, data sources
with links, and the team. Good to open if a judge asks "how does it all fit together?".

> 🎤 **Say to a judge:** "DocketIQ is an installable web app. After one visit it runs fully
> offline; with internet it syncs live across devices through Supabase; if the network drops
> mid-hearing it falls back to offline mode in under a second, so the courtroom never waits on Wi-Fi."
