# Anurag Pradhan
## Your key topic: the frontend (the website people see) and the data science

You answer **"What is the website built with, how does it work when I click, and how does it learn from data?"**

> **Your 20-second answer (memorise):**
> "The frontend is Next.js with React and TypeScript, styled with Tailwind. It has three layers: the screen
> shows things, a tested engine makes every decision, and a data layer saves them. It works on laptops and
> phones, in English and Odia, even offline. On the data side, it detects the case type from plain words and
> learns how long hearings really take."

### Words you must know
| Word | Plain meaning |
|---|---|
| **Frontend** | Everything you see and click in the browser: pages, buttons, charts |
| **React** | Builds the page out of small reusable blocks called *components* (a button, a case card) |
| **Next.js** | The framework around React: pages, web addresses, fast loading |
| **TypeScript** | JavaScript with type checks: catches mistakes before the site goes live |
| **Tailwind CSS** | Styling (colours, spacing, layout) written as short class names |
| **Responsive** | The same page rearranges itself for a phone or a projector |
| **localStorage** | A small storage box inside the browser; Demo mode saves here |
| **PWA / service worker** | Installable web app / a helper that saves pages so the site opens offline |

### The 3 layers (the most important idea)
```
 SCREEN  (pages + components)      shows forms, the board, charts. Decides nothing.
    │  "a new bail case arrived"
 ENGINE  (web/src/lib/engine)      scores urgency, finds room + time + lawyer, re-plans
    │  "save this new day"
 DATA LAYER (web/src/lib/data)     Demo: localStorage in the browser · Live: Supabase online
```
Why: the engine can be tested alone (77 tests), and the screen **never makes up numbers**: everything it
shows was calculated.

### What happens when you click "Advocate absent"
1. The **cause-list screen** calls the data layer.
2. The data layer asks the **engine** to re-plan the day.
3. The engine moves only future hearings, writes the change log and returns a new day.
4. The new day is **saved** (browser in Demo, database in Live).
5. The board redraws, moved hearings flash gold, and a message says what changed. All in milliseconds.

### The pages (each is a folder in `web/src/app/`)
| Address | For | Shows |
|---|---|---|
| `/` | Everyone | Problem in numbers, "Who are you?" sign-in cards, video, results |
| `/app/register` | Legal-aid desk | Plain-words intake with live score, reasons and slot |
| `/app/list` | Registrar | The cause-list board (rooms × time) with re-plan buttons |
| `/app/insights` | Everyone | Manual vs DocketIQ, fairness, aid tracking |
| `/case/...` | Family | Their hearing on a phone, Odia or English |
| `/about` | Judges | Architecture, built vs planned, sources |

Other tools: **Recharts** (charts), **lucide** (icons), **Motion** (animations), fonts **Inter + Noto Sans Oriya**.

### Likely questions
**Q: What's your frontend stack?**
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, hosted on Vercel.

**Q: Where does the logic run?**
The engine runs in the browser in TypeScript, so re-planning is instant and works offline. The database only stores and checks.

**Q: Does it work on phones and bad internet?**
Yes. The layout adapts to phones. After one online visit, the service worker saves the pages, so it opens with
Wi-Fi off. If the database can't be reached, it switches to Demo mode in about half a second.

**Q: How do you support Odia?**
The litigant page and SMS preview switch between Odia and English, with the Noto Sans Oriya font.

**Q: How does it detect the case type?**
Each type has clue words (bail: jail, custody, arrest, jamin…). Most matches wins, and the screen shows which
words matched. It also reads numbers: "14 months" near "jail" = 420 days in custody. The desk can change the type.
*Honest limit:* English and some romanised words; it can't read Odia script yet.

**Q: Is that AI?**
It's transparent rules and statistics, not a black-box model, on purpose: courts need to see *why*.

**Q: How does duration prediction work?**
When a hearing is marked Held, the real minutes are saved. Per case type: **P50** (median) for normal hearings,
**P90** for long ones, blended with the planning table using **w = n ÷ (n + 10)**. 0 records → all table, 10 → half
and half, 90 → 90% data. The demo learns from 300 simulated past hearings. A switch on the board turns it on.

**Q: How do you keep the design usable?**
Big numbers, one colour code for urgency (high red, medium amber, low blue), keyboard shortcuts, tested at
1366×768 (projector) and on phones.

### Pass the question to
Law, score → **Samriddhi** · Scheduling algorithm → **Prabin** · Database, login, security, hosting → **Unnati** · Demo → **Anurag Dandpat**

**Golden rule:** if you don't know, say *"I don't know that detail, but here's what the user sees…"*.
