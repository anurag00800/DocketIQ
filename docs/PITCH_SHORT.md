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

## 🔢 If a judge asks: "How is the urgency score calculated?"

**Say this first (one line):**
> "It's a **checklist, not a black box**. Each rule adds points, every point is shown on screen
> with its reason, and the total is capped at 100."

**The rules:**

| Rule | Points |
|---|---|
| Days in jail ÷ 12 | up to **25** |
| **BNSS Section 479**: served half the maximum sentence (one-third for a first-time offender), so eligible for release on bond **now** | **+25** |
| … eligible within 60 days / within 180 days | **+18** / **+8** |
| Criminal case and the person is in jail | **+8** |
| Child (juvenile) case | **+10** |
| Domestic violence | **+8** |
| SC/ST | **+6** |
| BPL (below poverty line) | **+6** |
| Woman, child, senior citizen or disability | **+5** |
| Case pending 12+ months: months ÷ 6 | up to **12** |
| Every legal-aid case (base) | **+6** |

**45 or more = HIGH** (red) · **25–44 = MEDIUM** (amber) · **below 25 = LOW** (blue).
*(Offences punishable by death or life imprisonment: Section 479 doesn't apply, and the screen
says so.)*

**Example to say out loud: Sushila Nayak** (simulated case)
> "Sushila has been in jail **640 days**. The maximum sentence is **3 years**, so half is 547
> days, which means she's **already eligible** under Section 479. She's SC/ST and BPL, and her
> case has been pending 21 months.
> **25** (jail time) + **25** (Section 479) + **8** (in custody) + **6** (SC/ST) + **6** (BPL) +
> **4** (pending) + **6** (base) = **80, HIGH**. That's why she's first on the list."

**If they ask "who chose these points?":**
> "We did, based on the problem statement and the law. They aren't learned from data. Because
> every rule is written down, a legal-aid authority can change the weights openly."

---

## 🛡️ If a judge asks…

- **"Is this real data?"** "No, all cases are simulated, so anyone can re-run our numbers and get
  the same result."
- **"Does the computer decide cases?"** "No. It only plans the hearing order. The judge decides
  everything."
- **"Why is this fair?"** "Every point in the score has a written reason, so anyone can check it."

**Live:** docket-iq-psi.vercel.app · **Team DOCKET_IQ**, ITER, SOA
