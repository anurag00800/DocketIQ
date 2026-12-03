# Unnati Gupta
## Your key topic: the frontend (website) and the data science

You answer **"What is the website built with, how do people use it, and how does it learn from data?"**

> **Your 20-second answer (memorise):**
> "The frontend is Next.js with React and TypeScript, styled with Tailwind. It works on laptops and phones,
> in English and Odia, and keeps working offline. On the data side, it detects the case type from plain
> words and learns how long each type of hearing really takes from past hearings."

### Words you must know
| Word | Plain meaning |
|---|---|
| **Frontend** | The part you see and click: pages, buttons, charts |
| **Next.js / React** | The tools that build the pages (React = building blocks, Next.js = the full website framework) |
| **TypeScript** | JavaScript with type checks that catch mistakes early |
| **Tailwind** | A quick way to style colours, spacing and layout |
| **PWA / service worker** | Installable web app / a helper that saves pages so the site works offline |
| **P50 / P90** | Median time (half finish faster) / time within which 9 in 10 hearings finish |

### The pages
Front page (sign-in cards, video) · **Register** (plain-words intake) · **Cause list** (timetable board) ·
**Insights** (manual vs DocketIQ, fairness, aid tracking) · **Litigant view** (phone, Odia/English) · **About**.
Charts use **Recharts**, icons **lucide**, animations **Motion**, fonts **Inter + Noto Sans Oriya**.

### Likely questions
**Q: What's your frontend stack?**
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Hosted on Vercel.

**Q: Does it work on phones and slow internet?**
Yes, the layout adapts to phones. After one online visit, a service worker saves the pages so it opens with
Wi-Fi off. If the database can't be reached, it switches to Demo mode in about half a second.

**Q: How does it support Odia?**
The litigant view and SMS preview switch between Odia and English, using the Noto Sans Oriya font.

**Q: How does it detect the case type?**
Each type has clue words (bail: jail, custody, arrest, jamin…). The most matches wins, and we show which words
matched. It also reads numbers like "14 months" next to "jail" = 420 days in custody. The desk can always change the type.
Honest limit: keywords in English and some romanised words; it doesn't read Odia script yet.

**Q: Is that AI?**
It's transparent rules and statistics, not a black-box AI model. That's deliberate: courts need to see why.

**Q: How does duration prediction work?**
When a hearing is marked Held, the real minutes are saved. Per case type we use P50 for normal and P90 for long
hearings, blended with the planning table: weight w = n ÷ (n + 10). 0 records → all table, 10 → half and half,
90 → 90% data. The demo learns from 300 simulated past hearings.

**Q: Why not use the learned times by default?**
The cause list has a switch: "Planning table" or "Learned P50/P90". Default is the table so the pitch numbers stay fixed.

**Q: Is it accessible?**
Big readable numbers, one colour code for urgency (high red, medium amber, low blue), keyboard shortcuts, works at 1366×768 projectors and on phones.

### Pass the question to
Law, score → **Samriddhi** · Scheduling algorithm → **Anurag Pradhan** · Database, login, security, hosting → **Prabin** · Demo → **Anurag Dandpat**

**Golden rule:** if you don't know, say *"I don't know that detail, but here's what the user sees…"*.
