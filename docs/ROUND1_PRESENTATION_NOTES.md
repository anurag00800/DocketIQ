# Round 1 presentation: what to say on each slide

**Slides:** `docs/pdf/DocketIQ-Round1-Presentation.pdf` (16 slides). **Total time: about 8½ minutes.**
Learn the **bold line** on each slide and say the rest in your own words. Speak slowly and pause
after every number.

**Only 5 minutes?** Skip slides 10, 12 and 14 and keep each step slide to 20 seconds (about 5½ minutes).
**10 minutes?** After slide 9, open the live site and show the demo for 90 seconds (see the end).

| # | Slide | Time | Running total |
|---|---|---|---|
| 1 | Title | 0:15 | 0:15 |
| 2 | Sushila: 640 days | 0:40 | 0:55 |
| 3 | Three things break | 0:40 | 1:35 |
| 4 | Our solution: 5 steps | 0:35 | 2:10 |
| 5 | Step 1 Register | 0:25 | 2:35 |
| 6 | Step 2 Triage (rules) | 0:40 | 3:15 |
| 7 | Step 3 Schedule (rules) | 0:40 | 3:55 |
| 8 | Step 4 Re-plan | 0:30 | 4:25 |
| 9 | Step 5 Track | 0:30 | 4:55 |
| 10 | Duration prediction | 0:30 | 5:25 |
| 11 | Manual vs DocketIQ | 0:45 | 6:10 |
| 12 | Fairness | 0:25 | 6:35 |
| 13 | Under the hood (database) | 0:40 | 7:15 |
| 14 | Trust and honesty | 0:30 | 7:45 |
| 15 | Impact and next steps | 0:25 | 8:10 |
| 16 | Thank you | 0:15 | 8:25 |

---

## 1. Title (15 s)
**"Good morning. We're team DocketIQ from ITER, and we took problem TX-LAW-01: legal-aid triage and
cause-list scheduling for Odisha's district courts."** The website is live; the link is on the screen.

## 2. Sushila (40 s)
**"Sushila has spent 640 days in jail waiting for trial. She should already be out."** Her offence
carries at most 3 years. Under BNSS Section 479, an undertrial who has served half the maximum
sentence, about 547 days, is entitled to release on bond. Nobody noticed, because nobody tracks it.
She's a simulated case, but the pattern is real: 72.6% of India's prisoners are undertrials, and
11,448 have waited more than five years.

## 3. Three things break (40 s)
**"Three things go wrong today."** One: legal aid is allocated by hand, with no urgency score and no
skill matching. Two: cause lists ignore how long hearings really take, so courtrooms are idle in the
morning and overloaded in the afternoon. Three: when a hearing runs late or a lawyer is absent, the
list breaks. The people who suffer are SC/ST and BPL families, women, children and undertrials.

## 4. Our solution (35 s)
**"DocketIQ is decision support for the legal-aid desk and the court registry, in five steps:
Register, Triage, Schedule, Re-plan, Track."** Four people use it: the desk registers, the registrar
plans, the judge sees and can override, the litigant checks on a phone. **The judge always decides.**

## 5. Register (25 s)
**"The desk just types what the family says, in plain words."** DocketIQ detects the case type, pulls
out days in custody and the maximum sentence, and shows the score, slot and lawyer before saving.

## 6. Triage (40 s)
**"Every case gets an urgency score out of 100, and every point has a written reason."** Walk through
the example: 420 days in custody gives the full 25, BNSS 479 eligibility within 128 days adds 8,
custody in a criminal case 8, SC/ST and BPL 12, base 6: total 59, high urgency. It's a checklist a
registrar can check by hand, not a black box.

## 7. Schedule (40 s)
**"The most urgent case chooses first, and takes the earliest slot where a free courtroom and a free
lawyer with the right skill meet."** Lunch is kept free, every hearing gets a 5-minute buffer, a lawyer
works at most 5½ hours and gets 30 minutes to walk between buildings. If the day is full, the case
rolls to the next working day: we never overbook.

## 8. Re-plan (30 s)
**"When something goes wrong, one click re-plans only the future."** Here a lawyer was absent: 17 cases
moved to lawyers with the same skill and 30 hearings were re-timed, and every change is in the log
with the reason. The judge can pin or move any case, with a reason.

## 9. Track (30 s)
**"The family sees their hearing on their phone, in Odia."** Date, time, court, lawyer, and what
documents to bring. The legal-aid authority sees whether aid was actually delivered, split by SC/ST,
BPL, women and children.

## 10. Duration prediction (30 s)
**"DocketIQ learns how long hearings really take."** Each held hearing records the real minutes. Per
case type we use the median (P50) and P90 for long hearings, and we blend with the planning table:
with few records we trust the table, as data grows we trust the data. Weight = n over n + 10.

## 11. Manual vs DocketIQ (45 s)
**"Same 45 cases, same bad day: urgent cases waited 3.9 hours with the manual list, and half an hour
with DocketIQ."** Double-bookings 16 to zero, skill-matched hearings 50% to 100%, and travel
conflicts, idle mornings and late evenings all go to zero. Say the honest trade-off yourself:
DocketIQ rolls 10 cases to later dates instead of 5, none of them urgent, because it refuses to overbook.

## 12. Fairness (25 s)
**"The people legal aid is for wait less."** Children's average wait drops from 265 to 62 minutes;
BPL, SC/ST and women all wait less. Everyone else waits a bit longer, and that's the point of triage:
we show it openly.

## 13. Under the hood (40 s)
**"It's a real, live web app, not a mock-up."** Next.js website, an engine in TypeScript, and a
Supabase PostgreSQL database in Mumbai. Security rules live inside the database: judges can only
read, the desk registers, the registrar re-plans. It syncs live across devices and works offline.
77 automated tests; it plans a court day in 0.07 milliseconds.

## 14. Trust and honesty (30 s)
**"We built it to be trusted in a courtroom."** The judge has the final word, every score shows its
reasons, every move is logged. And we say upfront: all cases are simulated, the manual list is a model,
and SMS is a preview.

## 15. Impact and next steps (25 s)
**"Next: a pilot with one District Legal Services Authority, using real eCourts data."** Then real
SMS in Odia, and all 30 districts: each court is planned on its own in milliseconds.

## 16. Thank you (15 s)
**"DocketIQ makes sure the most urgent case is never lost in the queue. Thank you; you can try it on
your phone right now. We'd love your questions."**

---

## If you have time for a live demo (90 s, after slide 9 or at the end)
Open the site in **Demo mode**. On the cause list press **R** (reset), **S** (simulate 45 cases),
**O** (overrun), **A** (absent), **I** (Insights shows 3.9 h → 0.5 h). If anything goes wrong, press
**R** and carry on with the slides.

**Questions:** answer from `docs/ROUND1_QA.md`. If you don't know, say *"I don't know that detail, but
here's what it does…"*. Never make up an answer.
