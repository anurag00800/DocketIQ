# Round 1 presentation: what to say on each slide

**Slides:** `docs/pdf/DocketIQ-Round1-Presentation.pdf` (17 slides). **Total time: about 9 minutes.**
Learn the **bold line** on each slide and say the rest in your own words. Speak slowly and pause
after every number.

**Only 5–6 minutes?** Skip slides 11, 13 and 15, and keep slides 3 and 6–10 to about 20 seconds each (about 5½–6 minutes).
**10 minutes or more?** After slide 10, open the live site and show the demo for 90 seconds (see the end).

| # | Slide | Time | Running total |
|---|---|---|---|
| 1 | Title | 0:15 | 0:15 |
| 2 | The problem statement we chose | 0:40 | 0:55 |
| 3 | Why it happens: 4 root causes | 0:45 | 1:40 |
| 4 | What it costs one person: Sushila | 0:35 | 2:15 |
| 5 | Our solution: 5 steps | 0:35 | 2:50 |
| 6 | Step 1 Register | 0:25 | 3:15 |
| 7 | Step 2 Triage (rules) | 0:40 | 3:55 |
| 8 | Step 3 Schedule (rules) | 0:40 | 4:35 |
| 9 | Step 4 Re-plan | 0:30 | 5:05 |
| 10 | Step 5 Track | 0:30 | 5:35 |
| 11 | Duration prediction | 0:30 | 6:05 |
| 12 | Manual vs DocketIQ | 0:45 | 6:50 |
| 13 | Fairness | 0:25 | 7:15 |
| 14 | Under the hood (database) | 0:40 | 7:55 |
| 15 | Trust and honesty | 0:30 | 8:25 |
| 16 | Impact and next steps | 0:25 | 8:50 |
| 17 | Thank you | 0:15 | 9:05 |

---

## 1. Title (15 s)
**"Good morning. We're team DocketIQ from ITER, and we took problem TX-LAW-01: legal-aid triage and
cause-list scheduling for Odisha's district courts."** The website is live; the link is on the screen.

## 2. The problem statement we chose (40 s)
**"We chose TX-LAW-01: legal-aid case triage and dynamic cause-list scheduling for Odisha's district
courts. It combines law, operations research and data science."** It has two parts. Part one: legal
aid is allocated by hand, so nobody assesses urgency, matches the case to the right lawyer, or tracks
whether aid was delivered. Part two: cause lists in Bhubaneswar and Cuttack ignore how long hearings
take, so courtrooms are idle in the morning and overloaded in the afternoon. The result: repeated
adjournments, undertrials detained for too long, and SC/ST and BPL litigants left behind.

## 3. Why it happens: four root causes (45 s)
**"Behind this problem are four root causes."** One: decisions are made by hand from paper, with no
common rule for "urgent", so an undertrial eligible for release can go unnoticed. Two: nobody records
how long hearings really take, so lists use guesses and fixed slots. Three: courtrooms and lawyers
aren't planned together, so one lawyer can be listed in two rooms. Four: there's no way to re-plan
when the day goes wrong, and no feedback on outcomes. The people who pay are SC/ST and BPL families,
women, children and undertrials.

## 4. What it costs one person: Sushila (35 s)
**"Here's what that means for one person. Sushila has spent 640 days in jail waiting for trial. She
should already be out."** Her offence
carries at most 3 years. Under BNSS Section 479, an undertrial who has served half the maximum
sentence, about 547 days, is entitled to release on bond. Nobody noticed, because nobody tracks it.
She's a simulated case, but the pattern is real: in Odisha, 85% of prisoners are undertrials,
the second highest share among India's large states, after Bihar.

## 5. Our solution (35 s)
**"DocketIQ is decision support for the legal-aid desk and the court registry, in five steps:
Register, Triage, Schedule, Re-plan, Track."** Four people use it: the desk registers, the registrar
plans, the judge sees and can override, the litigant checks on a phone. **The judge always decides.**

## 6. Register (25 s)
**"The desk just types what the family says, in plain words."** DocketIQ detects the case type, pulls
out days in custody and the maximum sentence, and shows the score, slot and lawyer before saving.

## 7. Triage (40 s)
**"Every case gets an urgency score out of 100, and every point has a written reason."** Walk through
the example: 420 days in custody gives the full 25, BNSS 479 eligibility within 128 days adds 8,
custody in a criminal case 8, SC/ST and BPL 12, base 6: total 59, high urgency. It's a checklist a
registrar can check by hand, not a black box.

## 8. Schedule (40 s)
**"The most urgent case chooses first, and takes the earliest slot where a free courtroom and a free
lawyer with the right skill meet."** Lunch is kept free, every hearing gets a 5-minute buffer, a lawyer
works at most 5½ hours and gets 30 minutes to walk between buildings. If the day is full, the case
rolls to the next working day: we never overbook.

## 9. Re-plan (30 s)
**"When something goes wrong, one click re-plans only the future."** Here a lawyer was absent: 17 cases
moved to lawyers with the same skill and 30 hearings were re-timed, and every change is in the log
with the reason. The judge can pin or move any case, with a reason.

## 10. Track (30 s)
**"The family sees their hearing on their phone, in Odia."** Date, time, court, lawyer, and what
documents to bring. The legal-aid authority sees whether aid was actually delivered, split by SC/ST,
BPL, women and children.

## 11. Duration prediction (30 s)
**"DocketIQ learns how long hearings really take."** Each held hearing records the real minutes. Per
case type we use the median (P50) and P90 for long hearings, and we blend with the planning table:
with few records we trust the table, as data grows we trust the data. Weight = n over n + 10.

## 12. Manual vs DocketIQ (45 s)
**"Same 45 cases, same bad day: urgent cases waited 3.9 hours with the manual list, and half an hour
with DocketIQ."** Double-bookings 16 to zero, skill-matched hearings 50% to 100%, and travel
conflicts, idle mornings and late evenings all go to zero. Say the honest trade-off yourself:
DocketIQ rolls 10 cases to later dates instead of 5, none of them urgent, because it refuses to overbook.

## 13. Fairness (25 s)
**"The people legal aid is for wait less."** Children's average wait drops from 265 to 62 minutes;
BPL, SC/ST and women all wait less. Everyone else waits a bit longer, and that's the point of triage:
we show it openly.

## 14. Under the hood (40 s)
**"It's a real, live web app, not a mock-up."** Next.js website, an engine in TypeScript, and a
Supabase PostgreSQL database in Mumbai. Security rules live inside the database: judges can only
read, the desk registers, the registrar re-plans. It syncs live across devices and works offline.
77 automated tests; it plans a court day in 0.07 milliseconds.

## 15. Trust and honesty (30 s)
**"We built it to be trusted in a courtroom."** The judge has the final word, every score shows its
reasons, every move is logged. And we say upfront: all cases are simulated, the manual list is a model,
and SMS is a preview.

## 16. Impact and next steps (25 s)
**"Next: a pilot with one District Legal Services Authority, using real eCourts data."** Then real
SMS in Odia, and all 30 districts: each court is planned on its own in milliseconds.

## 17. Thank you (15 s)
**"DocketIQ makes sure the most urgent case is never lost in the queue. Thank you; you can try it on
your phone right now. We'd love your questions."**

---

## If you have time for a live demo (90 s, after slide 10 or at the end)
Open the site in **Demo mode**. On the cause list press **R** (reset), **S** (simulate 45 cases),
**O** (overrun), **A** (absent), **I** (Insights shows 3.9 h → 0.5 h). If anything goes wrong, press
**R** and carry on with the slides.

**Questions:** answer from `docs/ROUND1_QA.md`. If you don't know, say *"I don't know that detail, but
here's what it does…"*. Never make up an answer.
