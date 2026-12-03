# The 2-minute pitch (one speaker)

**Read it slowly. Pause after every bold number. About 2 minutes.**

---

## 1. Hello (10 seconds)

> "Good morning. We're **team DocketIQ from ITER**, and we solved problem **TX-LAW-01**: legal aid
> and cause-list scheduling in Odisha's district courts."

## 2. The problem (35 seconds)

> "**72.6% of India's prisoners are undertrials**, people still waiting for their trial.
> **11,448 of them have waited in custody for more than five years.**
>
> In Odisha's district courts, three things go wrong:
>
> **One:** legal aid is given out **by hand**. Nobody checks which case is most urgent, or
> whether the lawyer has the right skill.
>
> **Two:** the daily cause list **ignores how long hearings really take**, so courtrooms are
> empty in the morning and overloaded in the afternoon.
>
> **Three:** when one hearing runs late or a lawyer is absent, **the whole list breaks**.
>
> The people who suffer most are **SC/ST and BPL families, women and children.**"

## 3. Our solution (40 seconds)

> "**DocketIQ** is a website for the legal-aid office and the court registry. It works in
> **five steps**:
>
> 1. **Register:** type the case in plain words.
> 2. **Triage:** every case gets an **urgency score from 0 to 100, with the reasons written
>    out**: days in jail, release eligibility under **BNSS Section 479**, SC/ST, BPL, child.
> 3. **Schedule:** the most urgent case goes first, into the **earliest free courtroom with a
>    lawyer who has the right skill**. A lawyer is **never booked in two rooms at once**.
> 4. **Re-plan:** a hearing runs late or a lawyer is absent? **One click** fixes the rest of the
>    day, and every change is logged.
> 5. **Track:** the litigant sees their hearing on their phone **in Odia**, and the legal-aid
>    office sees whether aid was actually delivered.
>
> **The judge always has the final say.** They can pin or move any case."

## 4. The proof (25 seconds)

> "We tested it on **45 simulated cases** at the Bhubaneswar court, comparing it with how lists
> are made by hand today:
>
> - urgent cases waited **3.9 hours → only half an hour**
> - lawyers booked in two places at once: **16 → zero**
> - cases given a lawyer with the right skill: **50% → 100%**
>
> These numbers are calculated by our software, and **75 automatic tests** check them."

## 5. Close (10 seconds)

> "It's live right now, it **works even without internet**, and it updates on every device at
> once. **DocketIQ makes sure the most urgent case is never lost in the queue.**
> Let us show you."

Then open **docket-iq-psi.vercel.app** and press **Start the 90-second demo**.

---

## 🖥️ How the website tackles each problem

| Problem | What you show on the website |
|---|---|
| Nobody knows which case is urgent | **Register** page: type a case and the **score + reasons** appear instantly |
| Lawyers double-booked, wrong skill | **Cause list**: green **"Clash-free"** badge, every hearing has a skill-matched lawyer |
| A late hearing or absent lawyer breaks the day | Press **O** (overran) and **A** (absent): hearings **glide** to new slots, all logged |
| No proof it's better | **Insights** (press **I**): manual vs DocketIQ, **3.9 h → 0.5 h · 16 → 0 · 50% → 100%** |
| Litigants don't know their date | Litigant page in **Odia** (case DLSA-KHD-26-1418, code **5249**) |
| Court Wi-Fi might fail | It **works offline** after one visit |

---

## 🛡️ If a judge asks…

- **"Is this real data?"** "No, all cases are simulated, so anyone can re-run our numbers and get
  the same result."
- **"Does the computer decide cases?"** "No. It only plans the hearing order. The judge decides
  everything."
- **"Why is this fair?"** "Every point in the score has a written reason, so anyone can check it."

**Live:** docket-iq-psi.vercel.app · **Team DOCKET_IQ**, ITER, SOA
