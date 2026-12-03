# DocketIQ: what to say when you first meet the judges

**Team DOCKET_IQ · ITER, SOA · Problem TX-LAW-01 · SOA TechXpress 2026 final**

Live demo: **https://docket-iq-psi.vercel.app** · Code: **https://github.com/anurag00800/DocketIQ**

How to use this script:
- **Don't read it word for word.** Learn the **bold key lines**; say the rest in your own words.
- Speak slowly. Pause after every number. Look at the judge, not the screen.
- Every number here is computed by our engine. If a judge asks "is this real data?", say
  **"No, every case is simulated with a fixed seed, so anyone can re-run our numbers."**

---

## ⏱️ Version A: the 30-second introduction (when a judge walks up to your table)

> "Good morning, sir / ma'am. We're team DocketIQ from ITER, and we took problem **TX-LAW-01**:
> legal aid and cause-list scheduling in Odisha's district courts.
>
> **Today, legal-aid cases are allocated by hand, and cause lists ignore how long hearings
> really take.** So an undertrial who should already be free can wait months, and courtrooms sit
> idle in the morning and overflow in the afternoon.
>
> **DocketIQ scores how urgent each legal-aid case is, builds a clash-free cause list, and
> re-plans in one click when something goes wrong. The judge always decides.**
>
> On a simulated day at the Bhubaneswar court, urgent cases waited **3.9 hours with the manual
> list, and half an hour with DocketIQ**, with **zero** advocate double-bookings.
> May I show you in 90 seconds?"

Then open the live site and press **Start the 90-second demo**.

---

## 🎤 Version B: the full 3-minute pitch (problem → solution → proof → close)

### 1. Hook (15 seconds)
> "Imagine a woman who has spent **640 days in jail** waiting for trial, for an offence whose
> maximum sentence is 3 years. Under **BNSS Section 479**, she became eligible for release on
> bond after about 547 days. Nobody noticed, because nobody is tracking it.
> That's Sushila Nayak, a simulated case in our demo, and it's the problem we're solving."

### 2. The problem (45 seconds)
> "In India, **72.6% of prisoners are undertrials**, according to NCRB Prison Statistics, and
> the India Justice Report 2025 counts **11,448 undertrials who've been in custody for more
> than five years.**
>
> In Odisha's district courts, three things go wrong:
> - **First, legal aid is allocated by hand.** There's no urgency score, no matching of the case
>   to a lawyer with the right skill, and no record of whether aid was actually delivered.
> - **Second, cause lists ignore how long hearings really take.** Courtrooms sit idle in the
>   morning and overflow in the afternoon.
> - **Third, when one hearing overruns or an advocate is absent, the whole list breaks**, and
>   it's fixed on paper, if at all.
>
> The people who pay the price are SC/ST and BPL litigants, women and children: the people
> legal aid exists for."

### 3. Our solution (60 seconds)
> "**DocketIQ is decision support for the legal-aid desk and the court registry. It works in
> five steps.**
>
> 1. **Register.** The desk types the case in plain words. DocketIQ detects the case type and
>    pulls out numbers like days in custody.
> 2. **Triage.** Every case gets an **urgency score from 0 to 100, with written reasons**:
>    custody time, BNSS 479 eligibility, juvenile, domestic violence, SC/ST, BPL. It's a
>    transparent checklist, not a black box.
> 3. **Schedule.** The most urgent cases choose first. Each one gets **the earliest slot where a
>    free courtroom and a free advocate with the right skill meet**: no double-booking, no lunch
>    overlap, nobody running past 4:30.
> 4. **Re-plan.** If a hearing overruns or an advocate is absent, **one click re-plans only the
>    future**, and every moved hearing is logged with the reason.
> 5. **Track.** The litigant sees their hearing on their phone **in Odia**, and the DLSA sees
>    whether aid was delivered, broken down for SC/ST, BPL, women and children.
>
> **The judge always has the last word.** Any hearing can be pinned or moved, with a reason,
> and it's audited."

### 4. Proof (30 seconds)
> "We compared DocketIQ with a model of today's manual list, on the **same 45 simulated cases**
> at the Bhubaneswar court, after a 40-minute overrun and an absent advocate:
> - urgent-case wait: **3.9 hours → 0.5 hours**
> - advocate double-bookings: **16 → 0**
> - hearings with a skill-matched advocate: **50% → 100%**
>
> These numbers come from our engine, which has **75 automated tests**, and a test fails if they
> ever change. It's a live website: it works offline, and it syncs across devices on a real
> database with role-based security."

### 5. Close (15 seconds)
> "**DocketIQ doesn't replace the judge. It makes sure the most urgent case is never lost in
> the queue.** Our next step is a pilot with one District Legal Services Authority, using real
> eCourts data. Thank you. We'd love your questions, or you can try it yourself right now."

---

## 🖥️ Demo cues (if they say "show me")

| Say | Do | Key |
|---|---|---|
| "Here's a normal morning at the Bhubaneswar court." | Open `/app/list` | **R** (reset) |
| "45 cases arrive. DocketIQ plans them in milliseconds, clash-free." | Simulate full day | **S** |
| "The first hearing runs 40 minutes over. One click." | Hearing overran | **O** |
| "Now the busiest advocate is absent. Watch the hearings move." | Advocate absent | **A** |
| "Same cases, manual list vs DocketIQ: 3.9 h → 0.5 h, 16 → 0, 50% → 100%." | Insights | **I** |
| "A new bail case arrives. Plain words in, score and slot out." | Register → Use example | **G** |
| "And this is what the litigant sees, in Odia." | `/case/DLSA-KHD-26-1418`, type **5249** | — |

If anything goes wrong: press **R** and start again, or play the backup video.

---

## 👥 Who says what (suggested split for 5 people)

| Part | Speaker | Time |
|---|---|---|
| Hook + problem | Samriddhi Priya | 60 s |
| Solution (5 steps) | Anurag Pradhan | 60 s |
| Live demo | Anurag Dandpat (presses the keys) | 90 s |
| Proof + honesty | Unnati Gupta | 30 s |
| Close + "questions?" | Prabin Choudhury | 15 s |
| **Technical questions** | **Anurag Dandpat** | — |

*(Change the names freely. The point is that everyone speaks, and one person owns the technical
questions.)*

---

## 🛡️ Five honest lines to have ready

1. **"All cases are simulated.** We had no access to real court records, so we used a fixed seed
   that anyone can re-run."
2. **"The manual list is a model of today's practice,** not a recording of a real court day."
3. **"The scheduler is greedy:** fast and explainable, but not guaranteed optimal. An overnight
   optimiser is our next step."
4. **"SMS is a preview.** Real SMS in India needs DLT registration."
5. **"DocketIQ never decides a case or bail.** It only orders and schedules hearings. The judge
   decides."

---

## ❓ The 3 questions you'll almost certainly get (short answers)

**"Why greedy and not an optimal algorithm?"**
"Speed and explainability. It plans a day in under a millisecond, and every placement can be
explained in one sentence to a registrar. It isn't guaranteed optimal, so we'd add an overnight
optimiser for the next day's list."

**"Is your data real?"**
"No, it's simulated with a fixed seed. The method takes real eCourts exports, and the hearing-time
model learns from every hearing marked as held."

**"How is privacy handled?"**
"Litigants see only their own case, after matching the last 4 digits of their phone. Roles are
enforced inside the database. All demo data is simulated. For a real deployment we'd add consent,
OTP and a retention policy under the DPDP Act 2023."

More questions: see **JUDGE_QA.md** (25 questions with honest answers).
