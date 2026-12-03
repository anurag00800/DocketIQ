# JUDGE_QA.md: The 25 hardest questions, with honest answers

For Anurag (and the whole team). Each answer is 2–3 sentences you can say out loud.
**Rule: never claim more than we built.** If you don't know, say "We haven't measured that yet;
here's how we would." Judges respect that far more than a bluff.

Numbers used below: Bhubaneswar, 45 simulated cases, seed 2026, after a 40-minute overrun and the
busiest advocate absent. More detail is in [LEARN.md](LEARN.md); the part is given in brackets.

---

## A. The algorithm

**1. Which algorithm do you use for scheduling, and why that one?**
A greedy priority scheduler: cases are sorted by judge pin, then urgency score, then filing date,
and each one takes the earliest slot where a free courtroom and a free skill-matched advocate meet.
We chose it because it runs in milliseconds, and every placement can be explained in one sentence
to a registrar, which matters more in a court than squeezing out the last few minutes. *(8.3)*

**2. Greedy isn't optimal. Why not use an optimal solver?**
Correct: greedy can give a slot to an early case that would have suited a later case better, and
court scheduling is NP-hard, so an exact solver (ILP / OR-Tools) can be slow and its results are
hard to explain. We haven't benchmarked against an optimal solver yet. Our plan is to use an
optimiser overnight for the next day's list and keep greedy for live re-plans, where speed and
stability matter most. *(13.2)*

**3. What is the time complexity?**
For each case we try every room-advocate pair and scan the bookings already made, so the worst case
is roughly O(n² × rooms × advocates), plus O(n log n) for the initial sort. Measured on our laptop,
one day's list plans in about 0.07 ms, the whole pitch scenario in about 3 ms, and a 900-case
stress test in about 3.4 ms. *(13.1)*

**4. How exactly do you prevent an advocate being double-booked?**
A slot is accepted only if the time is free in **both** the room's diary and the advocate's own
diary, including a 5-minute buffer, with no lunch overlap and before 4:30. If the advocate's other
hearing is in a different building, their busy time is widened by a 30-minute travel gap. Automated
tests check for zero double-bookings across 48 different simulated days. *(8.3, 10.4)*

**5. How is the urgency score calculated? Isn't it arbitrary?**
It's a transparent checklist: custody days ÷ 12 (up to 25), BNSS 479 eligibility (+25 / +18 / +8),
criminal and in custody +8, juvenile +10, domestic violence +8, SC/ST +6, BPL +6, vulnerable
person +5, long pending (up to 12), and a base of 6, capped at 100. The weights are our design
choice based on the problem statement and the law, not learned from data, and every point is shown
as a written reason, so a DLSA could adjust them openly. *(8.2)*

**6. How does re-planning work when a hearing overruns or an advocate is absent?**
Finished and running hearings are frozen. Only hearings after "now" are re-planned by the same
scheduler, with the absent advocate removed. Every moved hearing is logged with its old slot, new
slot and the reason, so nothing changes silently. *(8.4)*

**7. How do you predict how long a hearing will take?**
For each case type we take the median (P50) of past hearing times for normal hearings and the 90th
percentile (P90) for long ones, blended with the planning table using weight n ÷ (n + 10), so a
few records don't swing it. In the demo it learns from 300 simulated past hearings and from every
hearing marked "held"; real eCourts data would replace the simulated history with the same method.
*(10.1)*

**8. Your scheduler rolls over 10 cases and the manual list only 5. Isn't that worse?**
No. The manual list "fits" more cases only by double-booking advocates 16 times and running 130
minutes past closing, so in reality those hearings get adjourned anyway, just without warning.
DocketIQ refuses to overbook, rolls over only low-priority cases, and no urgent case is rolled over.
*(8.6)*

## B. Edge cases and bad data

**9. What edge cases does the scheduler handle?**
Lunch-crossing hearings move to 2:00 PM. Anything that would end after 4:30 rolls over (8 per
working day, Sundays skipped, at most 30 days ahead). An advocate's day is capped at 330 minutes. If
no skill-matched advocate is free, a high or medium case still gets the nearest free advocate
(shown as "no match"), while a low case waits. There's a full table in LEARN.md. *(13.3)*

**10. What if the data entered is wrong or incomplete?**
Rules that need a missing number simply don't fire, so we never invent points. Every point is shown
as a reason, so a wrong custody figure is visible immediately. Every change is logged. CSV import
rejects bad rows with the row number and the reason before anything is saved. *(13.4)*

**11. What if keyword detection picks the wrong case type?**
We show the matched words and a confidence label (high / medium / low / none), and the desk officer
can change the type with one click before registering. It's deliberately simple and transparent;
it reads English and a few romanised words like "jamin" and "saja", but not Odia script yet. *(8.1,
13.5)*

**12. What happens if two registrars change the list at the same time?**
Every save carries a version number. If someone else saved first, the database rejects the save as
a conflict, the screen loads the newer list and tells the user, so nobody's change is silently
overwritten. *(11.4)*

**13. What if the internet fails during a hearing?**
The site is an installable web app with a service worker, so after one visit every page opens
offline. If the database can't be reached, it switches to offline Demo mode in about half a second.
We tested this with Wi-Fi off on the live site. *(12.1)*

**14. What if the judge disagrees with the system?**
The bench always has the last word: any hearing can be pinned to the top or moved to a chosen room
and time, with a required reason. The override is logged with who, when and why, and later re-plans
keep it where the judge put it. *(10.2)*

## C. Law, fairness and privacy

**15. How does BNSS Section 479 work in your system?**
An undertrial who has served half of the maximum sentence (one-third for a first-time offender) is
eligible for release on bond, so the score adds +25 if eligible now, +18 within 60 days and +8
within 180 days. Offences punishable by death or life imprisonment are excluded, and the screen
says so rather than silently giving zero. *(8.2)*

**16. How do you comply with the DPDP Act 2023?**
Today: all demo data is simulated; litigants see only their own case, and only after matching
the last 4 phone digits; the report tables store only those 4 digits; the database is in Supabase's
Mumbai region with Row Level Security. Honest gap: logged-in viewers can currently read the full
day plan, including names. A real deployment needs consent at intake, purpose limitation, a
retention policy, a redacted view for viewers, and OTP for litigants, which we've listed as next
steps.

**17. Doesn't prioritising some groups make the system unfair to others?**
It's deliberate and visible: SC/ST, BPL and vulnerable litigants get small, written bonuses because
the problem statement identifies access gaps for them. On our pitch day their average wait drops (BPL
196 → 143 minutes, SC/ST 162 → 142), and "everyone else" waits a little longer (156 → 192
minutes). We show that openly on Insights instead of hiding it. *(8.6)*

**18. Is this AI deciding court cases?**
No. DocketIQ never decides a case or bail. It only orders and schedules hearings, and every
suggestion has a written reason. The judge and registrar can override anything, and every override
is audited.

## D. Data, scale and deployment

**19. Where does your data come from? Is any of it real?**
The cases are simulated with a fixed seed, so anyone can reproduce our numbers exactly. The rules
come from BNSS 2023 and the case types and durations from the problem statement and our prototype.
The context statistics on the landing page (72.6% undertrials; 11,448 in custody 5+ years) are cited
from NCRB Prison Statistics India and India Justice Report 2025. We had no access to real Odisha
court records.

**20. How would you get real data?**
eCourts and the court's Case Information System already record case types, hearing dates and
outcomes, and our CSV import plus the duration model are built to take such exports. The first step
would be a pilot with one DLSA that shares anonymised past hearings, so the P50/P90 times are learned
from reality.

**21. How would this scale to all 30 district courts in Odisha?**
Each court is planned independently in milliseconds and stored as one row of state in the database,
so adding courts is mostly configuration: rooms, advocates and buildings as data. The real work is
integration with eCourts, linking each account to its own court, and training staff, so we'd start
with a pilot.

**22. How is it secured? Couldn't someone just call your database directly?**
Permissions are enforced inside PostgreSQL with Row Level Security, not just by hiding buttons. No
one can write to the tables directly: every change goes through one function, `sync_day`, which
checks the user's role (viewer, desk or registrar) and the version. Roles are assigned only by the
administrator in the database, and we tested a viewer's write being refused from outside the
website.

## E. Honesty and proof

**23. How do we know your numbers aren't made up?**
Every number on screen and on the slides is computed by the engine from the same seeded 45 cases,
and the landing page computes them at build time. Automated tests fail if the slide numbers ever
change. The code is public, so you can run `npm test` and get exactly 3.94 → 0.50 h, 16 → 0 and
50% → 100%.

**24. Isn't your "manual list" a straw man?**
It's a model of current practice (filing order, fixed 20-minute slots, rooms in turn, advocates in
rotation without a clash check), not a recording of a real court, and we say so. Both lists get the
same cases and the same measuring code. Even if real registrars do better than our model, the
measures DocketIQ brings to zero (double-bookings, travel conflicts, overrun past 4:30) are ones
manual lists can't check at all.

**25. What's built and what's only planned?**
Built and live: intake with detection, triage with BNSS 479, the clash-free scheduler, one-click
re-planning with a log, overrides, duration prediction, metrics and fairness, aid tracking, CSV,
the Odia/English litigant view, Live mode with roles and realtime, offline mode, and 75 automated
tests. Planned: real SMS (needs DLT registration) and OTP, learning from real eCourts data, an
overnight optimiser, Odia-script intake, and a DLSA pilot.

---

### If you get a question that isn't here
1. Repeat the question in your own words (this buys you time).
2. Answer what we **built**, then what we'd **do next**.
3. If you don't know: "We haven't tested that yet. Here's how we'd find out." That's a good answer.
