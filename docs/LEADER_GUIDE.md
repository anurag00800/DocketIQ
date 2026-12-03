# The Leader's Book: everything about DocketIQ

Anurag, this is the one document to read before the final. It explains **every part of the
project, every screen, every button, every number and every word** a judge might use. You don't
need to know coding to understand any of it.

**How this book is organised:**

| Part | What you learn | Time |
|---|---|---|
| A | Your leader checklist (before and during the final) | 5 min |
| B | The project in 10 lines (memorise this) | 5 min |
| C | The law and court words (the "Law" part of TX-LAW-01) | 20 min |
| D | Every screen and every button on the website | 25 min |
| E | Every number: what it means and where it comes from | 15 min |
| F | Every technical word, A to Z | 20 min |
| G | Every file in the project, and what it does | 10 min |
| H | The story of how we built it (Phases 0–6) | 5 min |
| Appendix | The 2-minute pitch, Round 1 Q&A, the full study guide, the 25 hard questions | as needed |

---

# PART A: Your leader checklist

## Before the final (today)
- [ ] **Read Part B** until you can say it without looking.
- [ ] **Open the live site once on every laptop and phone**, with internet, so it works offline.
- [ ] **Sign in as registrar** on the presenter laptop (Sign in → Password).
- [ ] **Check the Brave bookmarks bar**: the DocketIQ folder with 7 links.
- [ ] **Install VS Code**, open the project, and run `npm test` once (77 green ticks).
- [ ] **Screen-record a 60–90-second backup demo** (Win + Alt + R).
- [ ] **Each teammate fills in their contribution line** (Round 1 Q&A, question 21).
- [ ] **Practise the 2-minute pitch** with the speaker, twice, with a timer.
- [ ] **Charge everything** and carry a charger, a phone hotspot and the backup video (save `docket-iq-psi.vercel.app/video/docketiq-tour.mp4` on the laptop and a phone, so it plays with no internet).
- [ ] **Check the rules**: are AI tools allowed during the final?

## At the venue (day 1)
- [ ] Connect to the projector early. Check the site at the projector's size (it's tested at
      1366×768 and 1280×720).
- [ ] Turn off laptop notifications (Windows: Focus / Do not disturb).
- [ ] Open the site and press **R** (reset) so the demo starts clean.
- [ ] Keep one phone with the site already open, as a backup screen.

## During judging
- You **introduce the team**, then hand over to the speaker.
- You **press the demo keys** (R → S → O → A → I).
- You **take the hard questions**, using this book. "I don't know that detail, but here's what
  it does" is always allowed.
- At the end, **thank them and offer the link**: "You can try it yourself at
  docket-iq-psi.vercel.app."

## If something goes wrong
| Problem | What you do |
|---|---|
| Wi-Fi is down | Keep going. The site works offline (status shows "Offline: Demo mode"). |
| The screen looks wrong | Press **R** and start again. |
| The laptop or projector dies | Show the site on a phone, or play the backup video. |
| A judge asks something you don't know | "We haven't tested that yet. Here's how we'd find out." |
| The numbers look different | Press **R**, then S → O → A → I in that order. Registering a case first changes the numbers. |

---

# PART B: The project in 10 lines (memorise this)

1. **Team:** DOCKET_IQ, ITER (SOA), Bhubaneswar. Problem **TX-LAW-01**.
2. **Problem:** legal aid in Odisha's district courts is allocated **by hand**, and cause lists
   **ignore how long hearings take**. Urgent cases get lost; courtrooms are idle in the morning
   and overloaded in the afternoon.
3. **Who suffers:** undertrials, SC/ST and BPL families, women, children.
4. **Product:** **DocketIQ**, decision support for the **legal-aid desk (DLSA)** and the **court
   registry**. **The judge always decides.**
5. **Five steps:** Register → Triage → Schedule → Re-plan → Track.
6. **Triage:** an urgency score **0–100 with written reasons**. 45+ HIGH, 25+ MEDIUM, else LOW.
7. **Schedule:** urgent cases first; each gets the **earliest slot where a free courtroom and a
   free skill-matched advocate meet**. No double-booking, no lunch overlap, nobody past 4:30.
8. **Proof (45 simulated cases, Bhubaneswar):** urgent wait **3.9 h → 0.5 h**, double-bookings
   **16 → 0**, skill match **50% → 100%**.
9. **Built:** a live website (**docket-iq-psi.vercel.app**) that works offline and syncs live on
   a real database, with **77 automatic tests**.
10. **Honest:** all data is simulated; SMS is a preview; next step is a pilot with one DLSA.

---

# PART C: The law and court words

Judges from Law will use these words. Know what each one means in one sentence.

## The courts

| Word | Meaning |
|---|---|
| **District court** | The main court of a district. Bhubaneswar's is the **Khurda District Court**; Cuttack has its own. |
| **Courtroom / bench** | A room where one judge hears cases. "The bench" also means the judge. |
| **Presiding judge** | The judge in charge of that courtroom. In DocketIQ, the judge can pin or move any hearing. |
| **Registry / registrar** | The court office that manages files and makes the daily list. The **registrar** runs it. |
| **Cause list** | The **daily list of cases** each courtroom will hear, and in what order. DocketIQ builds this. |
| **Hearing** | One session where a case is heard by the judge. |
| **Adjournment** | When a hearing is **postponed** to another date (lawyer absent, documents missing, no time). Repeated adjournments are a big problem. |
| **Filing date** | The day the case was first registered in court. Older cases go first when scores tie. |
| **Pending** | A case still waiting to be decided. |
| **Litigant** | A person who is part of a case (the one asking for justice, or the one accused). |
| **Advocate** | A lawyer. **Legal-aid advocates** are paid by the state to help people who can't afford one. |

## Legal aid

| Word | Meaning |
|---|---|
| **Legal aid** | A **free lawyer and court help** for people who can't afford it. It's a constitutional promise (**Article 39A**). |
| **Legal Services Authorities Act, 1987** | The law that sets up legal aid. **Section 12** lists who gets free legal aid: SC/ST, women, children, people with disabilities, people **in custody**, victims of trafficking or disaster, industrial workers, and people with low income. That's why our score gives points for these groups. |
| **NALSA** | **National Legal Services Authority**, the top legal-aid body in India. Helpline **15100**. |
| **OSLSA** | **Odisha State Legal Services Authority**, the state level. |
| **DLSA** | **District Legal Services Authority**, the district level, chaired by the District Judge. **This is our main user.** |
| **Legal-aid desk** | The DLSA counter where people ask for a free lawyer. In DocketIQ, the "desk" role registers cases. |
| **Aid delivered** | Did the person actually get a lawyer and a hearing? DocketIQ tracks: registered → advocate assigned → first hearing → outcome. |

## Criminal law words

| Word | Meaning |
|---|---|
| **Undertrial** | A person **in jail while their trial is still going on**, not yet found guilty. **72.6%** of India's prisoners are undertrials (NCRB). |
| **Custody** | Being held in jail or by police. "Custody days" = days spent inside. |
| **Bail** | Release from jail while the case continues, often with conditions. |
| **Bond** | A promise (sometimes with money) to come back to court. Section 479 release is "on bond". |
| **Remand** | When the court sends an accused person back into custody. |
| **Maximum sentence** | The longest punishment the law allows for that offence. Section 479 uses it. |
| **First-time offender** | Someone never convicted before. Under Section 479 they're eligible earlier (one-third). |
| **BNSS 2023** | **Bharatiya Nagarik Suraksha Sanhita, 2023**: India's new criminal procedure law. It replaced the old **CrPC** from **1 July 2024**. |
| **BNSS Section 479** | An undertrial who has spent **half the maximum sentence** in custody (**one-third** for a first-time offender) must be released on bond. It **doesn't apply** to offences punishable by death or life imprisonment. It replaced the old **CrPC Section 436A**. **DocketIQ flags these people automatically.** |
| **BNS 2023 / BSA 2023** | The new penal code (crimes) and the new evidence law, also from 1 July 2024. We don't use them directly. |

## The 9 case types in DocketIQ

| Case type | What it is | Lawyer skill |
|---|---|---|
| **Bail** | Asking to be released from custody | criminal |
| **Undertrial review (BNSS 479)** | Checking whether an undertrial must be released | criminal |
| **Maintenance (BNSS 144)** | A wife, child or parent asking for monthly support money (old CrPC 125) | family |
| **Domestic violence** | Protection under the **Protection of Women from Domestic Violence Act, 2005** | family |
| **MACT** | **Motor Accident Claims Tribunal**: compensation after a road accident | civil |
| **Land / property** | Disputes over land or property | civil |
| **Cheque bounce (NI Act 138)** | A cheque that failed. **Negotiable Instruments Act, Section 138** | civil |
| **Labour (wages)** | Unpaid wages or worker disputes | labour |
| **Juvenile** | Cases involving a child, under the **Juvenile Justice Act, 2015** | criminal |

## Groups and other words

| Word | Meaning |
|---|---|
| **SC/ST** | Scheduled Castes / Scheduled Tribes, groups protected by the Constitution. +6 points. |
| **BPL** | Below Poverty Line. +6 points. |
| **Vulnerable** | In our score: woman, child, senior citizen or person with a disability. +5 points (once). |
| **eCourts** | The government's online system for case status and cause lists (ecourts.gov.in). |
| **CIS** | Case Information System, the software courts use to record cases. Real data would come from here. |
| **NJDG** | National Judicial Data Grid, national statistics on pending cases. |
| **DPDP Act 2023** | **Digital Personal Data Protection Act**, India's privacy law. Data must be collected with consent, used only for its purpose, and protected. |
| **DLT registration** | To send business SMS in India, the sender must register on a **DLT (Distributed Ledger Technology) platform** under TRAI rules. That's why our SMS is a preview. |
| **NCRB** | National Crime Records Bureau. It publishes **Prison Statistics India** (our 72.6% figure). |
| **India Justice Report** | An independent report ranking states on justice. Its 2025 edition gives our **11,448** figure (undertrials in custody 5+ years, end-2022). |

---

# PART D: Every screen and every button

Live site: **docket-iq-psi.vercel.app**. There are 7 pages.

## D1. The top bar (on every app page)

| Item | What it does |
|---|---|
| **DocketIQ logo** | Back to the landing page. |
| **Register · Cause list · Insights** | The 3 main pages. The gold pill slides to the page you're on. |
| **Demo / Live switch** | **Demo** = saved only in this browser, works offline. **Live** = shared database, every device updates. |
| **Status dot + text** | "Demo mode" = saved in this browser. Green "Live" = connected to the database. "Connecting…" = still connecting. "Offline: Demo mode" = no internet, so it switched to Demo automatically. |
| **Role label** | In Live mode: Viewer, Desk or Registrar. |
| **Sign in / Sign out** | Goes to the login page. |
| **Court** | Switch between **Bhubaneswar** (Khurda) and **Cuttack**. |
| **Start demo** (bottom-left) | Opens the guided 90-second tour. |
| **Keyboard icon** (bottom-left) | Shows the presenter shortcuts. |

## D2. Landing page `/`
- **Headline:** "Justice shouldn't wait in the queue."
- **Mini board** (right): a real engine output. After about 4 seconds, a hearing overruns and the
  board re-plans itself ("16 re-timed · 0 clashes").
- **Register a case**: goes to the Register page.
- **Start the 90-second demo**: opens the cause list with the guided tour.
- **Sign in** (top right): jumps down to the **"Who are you?"** cards.
- **Watch the video** (next to the demo button): jumps to the **1:53 stick-figure video**. It plays only
  when someone clicks the big gold play button, needs internet, and every scene says "Simulated
  demo data". Use it as the **backup** if the live demo fails.
- **"Who are you?"**: one card per user, so nobody types a special address.

| Card | Button | What happens |
|---|---|---|
| **Judge or visitor** | Judge login (one click) | Opens the login page with the gold one-click button first. Read-only. |
| **Legal-aid desk (DLSA)** | Desk sign-in | Opens "Legal-aid desk sign-in" with the email + password form. |
| **Court registrar** | Registrar sign-in | Opens "Registrar sign-in" with the email + password form. |
| **Litigant or family** | Find my hearing | Type the case number (e.g. DLSA/KHD/26/1418), then the last 4 digits of the phone (demo: **5249**). |

- **3 numbers:** 72.6% undertrials (NCRB) · 11,448 in custody 5+ years (India Justice Report
  2025) · 3.9 h → 0.5 h (our engine).
- Then: the "Who are you?" cards, the 5 steps, the results, the team, and a footer saying all cases are simulated.
- **About / Code** (top right): the About page and GitHub.

## D3. Register `/app/register` (the legal-aid desk)
| Item | What it does |
|---|---|
| **Description box** | Type the case in plain words, e.g. "My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years." |
| **Use example** | Fills in a ready example. |
| **Case type** | Detected automatically from keywords, with the matched words and a confidence label. The desk can change it. |
| **Numbers** | Custody days, maximum sentence, months pending: pulled out of the text, and editable. |
| **Checkboxes** | First-time offender · punishable by death or life · SC/ST · BPL · woman · child · senior · disability. |
| **Phone** | The litigant's phone (only the last 4 digits are used to open their page). |
| **Live triage preview** | The **score ring (0–100)**, the level (HIGH/MEDIUM/LOW) and **every reason with its points**. It updates as you type. "Nothing saved until you register." |
| **Slot** | The real courtroom, time and advocate the scheduler would give. |
| **Register** | Saves the case. A celebration appears ("Case registered") with its slot. |

## D4. Cause list `/app/list` (the court registry; the main demo screen)
| Item | What it does |
|---|---|
| **Simulate full day (45 cases)** | Loads 45 simulated cases (seed 2026) and plans them clash-free. Key **S**. |
| **Hearing overran** | "A hearing is running long": pick one and add minutes (default +40). Only the future is re-planned. Key **O** does the first hearing +40. |
| **Advocate absent** | Pick an advocate → "Mark absent and re-plan". Their hearings move to another skill-matched advocate or a new time. Key **A** = the busiest advocate. |
| **Log** | The change log: every move, with **from → to** and **why**. The number shows how many changes. |
| **Reset demo** | Back to the clean morning list. Key **R**. |
| **Stat cards** | Hearings listed · high urgency · rolled to later dates · % skill-matched · **Clash-free** (calculated every time; it would turn red with a count if there were a clash) · demo clock and who is absent. |
| **Hearing times: Planning table / Learned P50/P90** | Which hearing lengths to plan with. Default = planning table (keeps the slide numbers). |
| **Export CSV / Import CSV** | Download the list as a spreadsheet / add many cases from a spreadsheet (bad rows explained). |
| **The board** | Rows = courtrooms (Court 1 ADJ, Court 2 CJM in the Main block; Court 3 Family in the Family Court building). Columns = time 10:30–4:30. Lunch is the striped block. Each card = one hearing: litigant, score, case type, advocate. |
| **Colours** | Red/orange = HIGH, amber = MEDIUM, blue = LOW, green = held, striped grey = adjourned. Hatched tail = 5-minute buffer. Gold line = "now". |
| **Click a hearing** | A side panel opens: details, score reasons, SMS preview (Odia/English), and the buttons below. |
| ↳ **Hearing held** | Record that it happened and type the **actual minutes**. This teaches the duration model. |
| ↳ **Adjourned** | Record a postponement with a reason. |
| ↳ **Pin to top** | The judge's override: this case goes first. A reason is required, and it's logged. |
| ↳ **Move** | Move it to a chosen room and time, with a reason. Refused if it would cross lunch, clash or run past 4:30. |
| **Rolled to later dates** | Cases that didn't fit today, with their next date (8 per working day, Sundays skipped). |
| **Legal-aid advocates today** | Each advocate's skills, hearings and minutes (nobody over 330). |
| **Planned vs actual** | After hearings are marked held: green = on time, red = longer than planned. |

## D5. Insights `/app/insights`
| Item | What it shows |
|---|---|
| **6 cards: Manual vs DocketIQ** | Urgent wait · double-bookings · skill match · travel conflicts · idle morning minutes · minutes past 4:30. Same 45 cases, same measuring code. |
| **Fairness: average wait by group** | Bars for SC/ST, BPL, women, children, everyone else (minutes from 10:30). |
| **Why DocketIQ rolls more cases forward** | It refuses to overbook; the manual list "fits" more only by double-booking. |
| **Hearing-time model** | For each case type: planned minutes vs learned P50 / P90, and how many records it learned from. |
| **Aid delivery** | Registered → advocate assigned → first hearing → outcome; average days to get an advocate; held vs adjourned, by group. |
| **Change log** | Every override and re-plan: when, what, why. |

## D6. Litigant page `/case/DLSA-KHD-26-1418`
- The litigant types the **last 4 digits of their phone** (demo: **5249**).
- They see **one big card in Odia**: their hearing date, time, courtroom and advocate, and
  **what to bring**. There's an **English** toggle.
- It says clearly: "Simulated demo data · not a court record."

## D7. Login `/login` and About `/about`
- **The heading changes with the card you came from:** "Judge login", "Legal-aid desk sign-in" or
  "Registrar sign-in". On the desk and registrar pages, the judge button moves to a small link
  at the bottom ("Just looking?").
- **← Home** and **Open the cause list (Demo mode, no login)** links are at the bottom.
- **Password**: for desk and registrar accounts (created by the administrator).
- **Email link**: a sign-in link sent by email (limited to a few per hour on the free plan).
- **Judge login**: one click, read-only (viewer).
- **About**: the problem, the approach, the **architecture diagram**, built vs planned, sources,
  team.

## D8. Presenter shortcuts (press ? to see them)
**R** reset · **S** simulate · **O** overran · **A** absent · **I** Insights · **L** cause list ·
**G** Register · **Esc** close the tour. They don't fire while you're typing in a box.

---

# PART E: Every number, and where it comes from

| Number | What it means | Source |
|---|---|---|
| **72.6%** | Share of India's prisoners who are undertrials | NCRB, Prison Statistics India |
| **11,448** | Undertrials in custody for 5+ years (end-2022) | India Justice Report 2025 |
| **3.9 h → 0.5 h** | Average wait for HIGH-urgency cases, from 10:30 until their hearing, manual vs DocketIQ (exact 3.94 → 0.50) | Our engine, seed 2026, after overrun + absent advocate |
| **16 → 0** | Times one advocate was booked in two rooms at once | Our engine |
| **50% → 100%** | Hearings whose advocate has the right skill | Our engine |
| **19 → 0** | Advocate travel conflicts between buildings (less than 30 minutes to walk) | Our engine |
| **25 → 0** | Courtroom minutes idle before noon | Our engine |
| **130 → 0** | Minutes of hearings running past 4:30 PM (6 manual hearings) | Our engine |
| **5 → 10** | Cases rolled to later days. DocketIQ rolls more because it refuses to overbook; **no urgent case** is rolled | Our engine |
| **45** | Simulated cases in the pitch day | Our simulation |
| **2026** | The **seed** for Bhubaneswar (Cuttack = 2027). Same seed = same cases = same numbers | Team decision |
| **80** | Sushila Nayak's score: 25 + 25 + 8 + 6 + 6 + 4 + 6 | Our triage rules |
| **547 days** | Half of 3 years (3 × 365 ÷ 2). Sushila has 640 days, so she's eligible under Section 479 | BNSS 479 |
| **45 / 25** | Score cut-offs: 45+ HIGH, 25+ MEDIUM | Our design |
| **10:30–4:30** | Court day. Lunch 1:30–2:00 | Our assumption (from the problem statement) |
| **5 minutes** | Buffer after each hearing | Our design |
| **330 minutes** | Most an advocate can be booked in a day | Our design |
| **30 minutes** | Gap for walking between buildings | Our assumption |
| **8 per day, 30 days** | Rolled-over cases: at most 8 per working day, at most 30 working days ahead | Our design |
| **3 rooms, 5 advocates** | Per court in the simulation | Our assumption |
| **77** | Automatic tests | Our code |
| **≈ 0.07 ms / ≈ 3 ms** | Time to plan a day / the whole pitch scenario | Measured on our laptop |
| **≈ 0.5 s** | Time to switch to offline mode when the database drops | Measured |
| **300** | Simulated past hearings the duration model starts with | Our simulation |
| **n ÷ (n + 10)** | How much the model trusts real data (0 records = table only; 10 = half; 90 = mostly data) | Our design |
| **90 / 100 / 100 / 100** | Lighthouse scores on mobile (performance / accessibility / best practices / SEO). Desktop: all 100 | Google Lighthouse |

**If a judge's numbers differ from ours:** "Did you register a case first? That changes the set of
45 cases. Press R, then S, O, A, I, and you'll get exactly 3.9 → 0.5, 16 → 0, 50% → 100%."

**The old slides said 3.1 → 0.7, 9 → 0, 63% → 100%.** Those came from the first prototype's
seed 7. We switched to seed 2026. The new engine still reproduces the old numbers exactly on seed 7,
and a test checks it. Make sure every slide uses the **new** numbers.

---

# PART F: Every technical word, A to Z

| Word | Simple meaning |
|---|---|
| **Algorithm** | A step-by-step recipe for solving a problem. Our scheduler is one. |
| **Anonymous sign-in** | Logging in without an account. Our "Judge login" uses it, read-only. |
| **API / RPC** | A way for the website to ask the database to do something, e.g. `sync_day`. |
| **App Router** | The Next.js way of making pages: each folder in `src/app` is one web address. |
| **Browser** | The app you open websites in (Brave, Chrome, Edge). |
| **Bug** | A mistake in code. |
| **Build** | Turning our code into the fast final version (`npm run build`). |
| **Cache** | A saved copy, kept so it loads fast or offline. |
| **CI (Continuous Integration)** | GitHub automatically runs all tests and a build every time we push code. |
| **Clash-free** | No room and no advocate is booked twice at the same time. We calculate it every time. |
| **Commit** | One saved snapshot of the code in Git. |
| **Component** | One reusable piece of the screen (a button, a card, the board). |
| **Complexity (Big-O)** | How much slower it gets as the input grows. Ours is about O(n² × rooms × advocates); in practice milliseconds. |
| **Confidence** | How sure the keyword detector is about the case type (high / medium / low / none). |
| **CSV** | A simple spreadsheet file (opens in Excel). |
| **Data layer** | The part that saves and loads data. It has two "plugs": Demo (browser) and Live (Supabase). |
| **Database** | Organised tables on a computer that's always on. Ours is **PostgreSQL** via Supabase. |
| **Demo mode** | Data saved only in this browser (localStorage). Works offline. |
| **Deploy** | Putting the website on the internet. Vercel does it automatically when we push to `main`. |
| **Duration model** | Learns how long each case type's hearings really take (P50 / P90). |
| **Edge case** | An unusual situation, e.g. a hearing that would cross lunch. |
| **Engine** | The "brain": pure code that scores and schedules. No screens. In `web/src/lib/engine`. |
| **Fallback** | Plan B. If the database fails, we fall back to Demo mode automatically. |
| **Function** | A named mini-recipe in code, e.g. `triage()` gives a score. |
| **Git / GitHub** | Git saves snapshots of code; GitHub stores them online. Ours: github.com/anurag00800/DocketIQ |
| **Greedy algorithm** | Takes the best choice right now, one case at a time, and never goes back. Fast and explainable, not guaranteed perfect. |
| **Heuristic** | A smart rule of thumb that gives a good answer quickly. |
| **ILP / OR-Tools** | Maths tools that find the *optimal* schedule. Slower; our "next step" for overnight planning. |
| **Lighthouse** | Google's tool that scores a website's speed, accessibility, best practices and SEO. |
| **Live mode** | Data saved in the shared Supabase database; all devices update within a second. |
| **localStorage** | A small storage box inside each browser. |
| **Manifest** | A small file that lets phones install the site like an app. |
| **Median (P50)** | The middle value: half the hearings were shorter, half longer. |
| **Metrics** | The measurements we compare (wait, double-bookings, skill match…). |
| **Migration** | A file that creates or changes database tables (`supabase/migrations/`). |
| **Motion** | The animation library: hearings glide to new slots so you can *see* the re-plan. |
| **Next.js** | The framework our website is built with (by Vercel). |
| **Node.js / npm** | Node runs our code on a laptop; npm is the shop for free code packages. |
| **NP-hard** | A maths term: no known method finds the perfect answer quickly for big inputs. Court scheduling is like this, which is why we use a heuristic. |
| **Offline-first / PWA** | **Progressive Web App**: a website that can be installed and works without internet. |
| **Optimal** | The best possible answer. Greedy isn't guaranteed optimal. |
| **Override** | A judge's manual change (pin or move), with a reason, logged. |
| **P90** | 9 out of 10 hearings finish within this time. Used for "long" hearings. |
| **PostgreSQL** | A popular, free, powerful database. Supabase runs it for us. |
| **Prototype** | Our first version: a single `index.html` file, still live as a backup. |
| **React** | The library for building screens from components. |
| **Realtime** | The database pushes changes to every open screen instantly. |
| **Re-plan** | Re-scheduling only the future after an overrun or an absent advocate. |
| **Repository (repo)** | The project's folder of code on GitHub. |
| **Responsive** | The page rearranges itself for a phone, laptop or projector. |
| **Role** | What a user may do: **viewer** (read), **desk** (register), **registrar** (everything). |
| **RLS (Row Level Security)** | Security rules inside the database, so even someone skipping our website can't break them. |
| **Seed** | The starting number for our "random" cases. Same seed = same cases every time. |
| **Service worker** | A helper the browser keeps for our site; it saves pages for offline use (`public/sw.js`). |
| **shadcn/ui, Tailwind** | Ready-made good-looking components, and a quick way to style colours and spacing. |
| **Simulation** | Pretend but realistic data, made by code. |
| **Supabase** | The online service giving us the PostgreSQL database, login and realtime. Region: Mumbai. |
| **`sync_day`** | The one database function every change goes through. It checks the role and the version. |
| **Test (automated)** | A small program that checks the code does what it should. We have 77. |
| **Triage** | Sorting by urgency, like a hospital emergency room. |
| **TypeScript** | Our programming language: JavaScript plus type checking that catches mistakes early. |
| **Vercel** | The company that hosts our website and redeploys it on every push. |
| **Version number (conflict check)** | Each save says which version it's changing; if someone saved first, it's refused, so nobody is overwritten. |
| **Vitest** | The tool that runs our tests (`npm test`). |
| **VS Code** | A free code editor for opening and reading the project. |

---

# PART G: Every file, and what it does

```
docketiq-prototype/
├─ index.html                 the original prototype (never changed; our backup demo)
├─ README.md                  the GitHub front page (screenshots, results, how to run)
├─ CLAUDE.md                  the project briefing (rules, numbers, decisions)
├─ LICENSE                    MIT: free for anyone to use
├─ .github/workflows/ci.yml   runs the tests + build on every push (CI)
├─ docs/
│  ├─ LEADER_GUIDE.md         this book
│  ├─ LEARN.md                the study guide (coding from zero)
│  ├─ JUDGE_QA.md             25 hard questions
│  ├─ ROUND1_QA.md            30 easy questions
│  ├─ PITCH_SHORT.md          the 2-minute pitch
│  ├─ PITCH_SCRIPT.md         the longer pitch script
│  ├─ ROUND1_PRESENTATION_NOTES.md  what to say on each Round 1 slide (≈8½ min)
│  ├─ presentation/           the Round 1 slides (HTML source + screenshots)
│  └─ pdf/                    PDFs of all of these, incl. DocketIQ-Round1-Presentation.pdf
├─ supabase/
│  ├─ migrations/0001–0004    database tables, security rules, sync_day, litigant lookup, grants
│  └─ seed.sql                starting data for the database
└─ web/                       the website
   ├─ public/sw.js            service worker (offline)
   ├─ public/sample-cases.csv example spreadsheet for CSV import
   └─ src/
      ├─ app/                 the pages: page.tsx (landing), app/register, app/list,
      │                       app/insights, case/[id] (litigant), login, about
      ├─ components/          shared pieces: top bar, tour, motion, urgency ring, diagram
      └─ lib/
         ├─ engine/           THE BRAIN:
         │   reference.ts       fixed facts: 9 case types, 2 courts, rooms, advocates, hours
         │   detect.ts          reads plain words → case type + numbers
         │   triage.ts          the 0–100 score with reasons (BNSS 479 here)
         │   scheduler.ts       the greedy scheduler (the algorithm)
         │   replan.ts          overrun, absent advocate, pin, move, outcomes
         │   duration.ts        learned hearing times (P50 / P90)
         │   manual.ts          the "manual list" model
         │   metrics.ts         measures both lists the same way
         │   simulate.ts        the seeded 45-case day, pitch scenario
         │   csv.ts, aid.ts     spreadsheet import/export, aid-delivery tracking
         │   *.test.ts          the automatic tests
         ├─ data/             THE FILING CABINET: store.ts (Demo), live.ts (Supabase),
         │                    demo.tsx (connects screens ↔ engine ↔ storage)
         └─ present.ts        formatting: Odia dates, SMS text, "what to bring"
```

**The 3 files to open if a judge asks to see code:** `triage.ts` (the score), `scheduler.ts`
(the algorithm, explained in comments at the top), `scheduler.test.ts` (the tests). Then run
`npm test` in the `web` folder.

---

# PART H: How we built it (the story)

| Phase | What we did |
|---|---|
| **Before** | Built a working single-file prototype (`index.html`), live on GitHub Pages. Got into the top 30. |
| **0. Setup** | Set up the new project: Next.js, TypeScript, tests, GitHub, Vercel. Wrote the learning guide. |
| **1. Engine** | Moved all the logic into a tested TypeScript engine; added BNSS 479 first-time-offender and death/life rules. Chose **seed 2026**. |
| **2. Screens** | Built the website: landing, Register, cause-list board, Insights, Odia litigant page, with motion design. |
| **3. Judge features** | Duration prediction (P50/P90), judge overrides, aid tracking, travel gap, CSV, planned vs actual. |
| **4. Database** | Supabase Live mode: roles with Row Level Security, realtime, Judge login, automatic offline fallback. |
| **5. Unbreakable demo** | Works offline (service worker), guided tour, shortcuts, About page, icons, projector and Lighthouse checks. |
| **6. Judge prep** | Study guide, judge questions, README, pitch scripts, this book. |

**Who built the code?** Be honest: *"We designed the rules, the features and the story, checked
every number and tested the website; an AI coding assistant helped write the code."*

---

**Next pages:** the 2-minute pitch, the Round 1 questions, the full study guide, and the 25 hard
questions. Good luck, Team DOCKET_IQ. 🏆
