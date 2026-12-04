# Round 2: answers to the Round 1 feedback, and what we will fix

Team DOCKET_IQ is in the top 20. The senior and the judge raised 15 points in Round 1.
Each point below has a **short answer you can say** and a **what we build** plan.
Nothing in this file is built yet unless it says **(already built)**.

---

## 0. The idea in easy words

> **"DocketIQ is the emergency desk and the timetable for a district court."**
> In a hospital, the most serious patient is seen first, not whoever came first. DocketIQ does the
> same for legal-aid cases: it scores urgency, then builds a clash-free court timetable,
> and fixes the timetable in one click when something goes wrong. The judge always decides.

**USP means Unique Selling Point:** the one thing that makes us different. Ours:

> **"The only tool that connects the legal-aid desk to the court timetable: urgency with
> reasons, a clash-free list, and a fairness report, in Odia and English."**

---

## 1. "Which APIs, which AI, where is the code?"

**Say:** "Everything is open. The code is on GitHub at github.com/anurag00800/DOCKET_IQ.
We use Next.js for the website, Supabase for the database and logins, Vercel for hosting,
and Gmail SMTP for email notices. The scoring and scheduling run in our own TypeScript code,
covered by 80 automatic tests. **No AI decides any score today.** We used Claude, an AI coding
assistant, to help write the code, the way an engineer uses a calculator."

**What we build:** a one-page "Tech and data" sheet for the jury (stack, data sources, what is
simulated). `docs/BACKEND_CODE.md` already has the backend code in one file.

---

## 2. The big one: "Two cases in the same domain get the same score"

**The problem.** Today a POCSO case and a child-labour case are both "child" cases. Each gets
"+5 child", so the score cannot tell which is more serious.

**Our fix: add a 'Gravity' part to the score, taken from the law itself.**
Parliament has already ranked offences by seriousness through the **maximum punishment** it
sets. We don't invent the ranking. We read it from the statute.

| Maximum punishment of the offence (from its section) | Gravity points |
|---|---|
| Death or life imprisonment | +20 |
| More than 7 years | +15 |
| 3 to 7 years | +10 |
| Less than 3 years, or fine only | +5 |
| Civil / family matter (no punishment) | 0, already covered by protection rules (DV, maintenance) |

**Example: same domain, different scores.**

| Case | Section | Punishment set by law | Gravity |
|---|---|---|---|
| Penetrative sexual assault on a child | POCSO s.4 | at least 10 years, up to life (at least 20 if the child is under 16) | **+20** |
| Sexual assault (touch) on a child | POCSO s.8 | 3 to 5 years | **+10** |
| Child employed in a shop | Child Labour Act s.14 | 6 months to 2 years, or fine (2016 amendment, check on India Code) | **+5** |

So the POCSO s.4 case comes first, then s.8, then child labour. Every point is explained in the
"why" list, as today.

**Where machine learning fits (the senior's suggestion).** ML **reads**; the law **scores**.
1. The desk pastes the complaint or FIR text.
2. A reader model finds the **sections** (for example "POCSO 4", "BNS 106(2)") and the **facts**
   that change seriousness: the victim's age, injury or death, a weapon, a repeat offence, hit-and-run.
   - **Step 1 (quick):** keyword and section-number matching. Our `detect.ts` already guesses
     the case type from plain words.
   - **Step 2 (real ML):** InLegalBERT, an open model trained on 5.4 million Indian judgments,
     fine-tuned to tag sections and facts. OpenNyAI's open legal NER can also help.
3. The **desk confirms** what the model found.
4. The **Gravity table above turns it into points.**

**Why not let ML give the score directly?**
- A court must be able to explain every priority decision. A black-box number can't be challenged.
- A model trained on past cases copies past bias.
- So ML only fills in the facts, a human checks them, and the law sets the points.

**About the "multiplier":** we can also show Gravity as a multiplier (×1.0 to ×1.4 on the
case part of the score). We recommend **added points**. They are easier to check by hand,
and a multiplier would also enlarge the SC/ST and BPL points, which counts them twice.

**Honest line:** "We will not say ML is working until it is trained and tested on real
judgments. Until then the reader is rule-based, and we say so."

---

## 3. "A driver hits a random man and an IPS officer. The IPS case is more sensitive."

**Say:** "DocketIQ will **not** rank a case higher because the victim is important. Article 14
of the Constitution says everyone is equal before the law. A VIP-first queue is exactly the
unfairness we are fixing. What changes the score is **what happened**, not **who it happened to**."

- The injured man died, or the driver ran away: BNS 106(2) hit-and-run (up to 10 years) →
  Gravity +15. Simple hurt → lower.
- The law itself only treats a public servant differently when the act is done **because of
  their duty**, for example assaulting an officer to stop them working (BNS 121/132). That is a
  different section, so our Gravity table picks it up automatically. Our opinion doesn't
  come into it.

---

## 4. "Rich people could pay the DLSA to raise their score"

**Say:**
- "First, legal aid is for people who can't afford a lawyer (Legal Services Authorities Act
  1987, s.12), so most rich people aren't even in this queue.
- Second, every point must come from a **proof**, and every change is **logged with a name**."

**What we build:**
1. **Proof per point:**
   - custody days ← jail warrant date
   - BPL ← ration-card number
   - SC/ST ← caste certificate number
   - age ← birth certificate
   - section ← FIR copy

   A point without proof shows as "unverified" in amber.
2. **Two-person rule:** once a case is registered, any change that raises its score needs a
   second officer to approve it.
3. **Score history that can't be erased:** who changed what, when, from what to what, and why.
   The litigant and the judge can see it.
4. **Unusual-pattern report:** a monthly report flags any officer whose cases get many more
   score edits or "high" ratings than others.
5. **The judge can override,** but must type a reason, and that reason is logged too.

---

## 5. "Why would the government trust you? What if someone hacks it?"

**Say:** "Nobody can promise a system can never be hacked. We design so that **a breach leaks
as little as possible** and **every access leaves a trace**."

**Already built:**
- Logins with roles (desk, registrar, judge-viewer).
- Database rules (Row Level Security) so each role only reaches what it is allowed to.
- The powerful admin key is never used in the app.
- HTTPS everywhere; data stored in Mumbai, India.
- Email sending limited to staff, with a rate limit.

**Honest gap we will fix:** a signed-in viewer can currently read the whole day plan,
including names and phone numbers. **Fix:** viewers get a masked copy (phone `98XXXXXX21`,
initials only).

**What we build:**
- Two-step login (OTP) for staff.
- An access log table.
- Masked personal data.
- A data-retention rule.
- Follow India's data protection law (**DPDP Act 2023**: collect only what is needed, use it
  only for this purpose).

**For a real government rollout:**
- Host on NIC / MeitY-approved government cloud.
- Pass a CERT-In-empanelled security audit.
- Start with a **shadow pilot**: run beside the manual list in one court for 3 months and
  compare, before anyone relies on it.
- It fits eCourts Phase III, which plans "smart" scheduling for registries.

---

## 6. "What if the judge refuses or leaves the case (recusal)?"

**What we build: a 'Judge unavailable / recused' button on a case.**
1. The case moves to a **"needs reassignment"** list for the Principal District Judge. Only
   they can transfer cases (BNSS s.448 for criminal, CPC s.24 for civil; check the exact
   sections with our law member).
2. Once reassigned, DocketIQ puts the case in the earliest free slot of the new court.
   **It keeps its score and its waiting time,** so the litigant doesn't go back to the end of
   the queue.
3. The change is logged with the reason, and the litigant gets a new Odia/English notice.

This is like our existing "advocate absent → re-plan" feature **(already built)**, but for the judge.

---

## 7. "A case never ends in one hearing. What then?"

**What we build: the case lifecycle.**
1. Each case gets a **stage**:
   - filing
   - appearance
   - charge / issues
   - evidence
   - arguments
   - judgment
2. After each hearing the registrar records: **heard / adjourned (reason) / disposed**.
3. DocketIQ **suggests the next date** from the stage and the case type, and books it
   automatically in a future day's list.
4. **Adjournments add urgency:** each adjournment adds points, and after the 3rd it shows a red
   flag. CPC Order XVII allows a party no more than three adjournments, and BNSS asks for
   trials to run day to day.
5. The timeline shows every hearing, so the DLSA can **track whether aid was really delivered.**
   That is part of the problem statement.

---

## 8. "What if the judge changes in the middle of the trial?"

**Say:** "In DocketIQ a case belongs to the **court**, not to the person. When a judge is
transferred, the new judge opens the same case and sees the full history."

**What we build:** a one-page **case brief** for the new judge: stage, past hearings,
adjournments, pending applications and the urgency reasons. The law already lets a successor
judge continue on evidence recorded by the previous judge, so nothing restarts.

---

## 9. "Can the system predict how many more days the case will take?"

**Today (already built):** we estimate each **hearing's length in minutes** by case type
(`duration.ts`). The problem statement asks for this ("duration prediction").

**What we build: the whole case's remaining time.**
- Input: case type, current stage, number of adjournments so far, court.
- Method: "survival analysis", the standard way to predict "how long until it ends" when
  some cases haven't ended yet. Start with simple averages by type and stage, then a
  learned model as data comes in.
- Output: a **range**, not a fake exact date. For example: "Likely 4 to 9 more months
  (based on 312 similar cases)".
- **Honest line:** "We have no real court data yet, so the first version uses public pendency
  figures (NJDG) and gets better from the court's own records."

---

## 10. "Explain the scoring algorithm"

Score = add up points, with a reason for each, capped at 100.

| Rule | Points |
|---|---|
| Days in custody ÷ 12 | up to 25 |
| BNSS 479 (undertrial release): eligible now / within 60 days / within 180 days | 25 / 18 / 8 |
| Criminal case, accused in custody | 8 |
| Juvenile | 10 |
| Domestic violence (protection needed) | 8 |
| SC/ST · BPL | 6 each |
| Woman / child / senior / disability (counted once) | 5 |
| Pending 12+ months: months ÷ 6 | up to 12 |
| Every legal-aid case (base) | 6 |
| **NEW: Gravity from the law's maximum punishment** | 0 to 20 |
| **NEW: each adjournment** | small, capped |

**Levels:**
- **High** at 45 or more.
- **Medium** at 25 or more.

**Scheduling order:**
1. Pinned cases first.
2. Then score, highest first.
3. Then oldest filing date.

**Why these numbers?**
- They come from what the law says is urgent: liberty (custody, BNSS 479), protection
  (juvenile, DV), and access gaps (SC/ST, BPL, as in the problem statement).
- They are **settings, not hidden code**. A DLSA committee can change them, and every change
  is logged.

---

## 11. "There are existing websites like this. Why is yours better?"

They are live and tested; we are a prototype. **We should not attack them.** Our answer is
that **we fill the gap between them**, and could plug into them.

| Existing tool | What it does | What it doesn't do (our gap) |
|---|---|---|
| **NALSA LSMS** (legal aid portal + app) | Apply for free legal aid online, upload documents, track the application | No urgency score, no link to the court timetable |
| **eCourts services / NJDG** | Case status, published cause lists, pendency statistics | **Publishes** the list; doesn't **optimise** it by hearing length, advocate skill or urgency |
| **eCourts Phase III "smart scheduling"** | Planned AI help for registries (₹7,210 crore, from 2023) | Still being rolled out; we show what it could look like at district level for legal aid |
| **SUPACE** (Supreme Court) | AI research help: precedents, facts of a case | Research tool, not triage or scheduling |
| **SUVAS** (Supreme Court) | Translates judgments into Indian languages | Translation only |
| **Adalat AI** (non-profit) | Speech-to-text for court records, case files and calendars in one place for judges | Not legal-aid triage; not for the DLSA desk |
| **Nyayanidhi** (start-up) | Litigation workflow software for lawyers and firms | Built for paying clients, not legal-aid litigants |
| **Research: case prioritisation framework** (arXiv, 2025) | Ranks court cases using severity, sections, holidays, judge leave | A research paper, not a working tool; no legal-aid fairness factors or litigant view |

**What only DocketIQ does, together in one place:**
1. Legal-aid urgency score **with reasons** (BNSS 479 release check built in).
2. Clash-free list across parallel courtrooms with **skill-matched advocates**.
3. **One-click re-plan** when a hearing overruns or an advocate is absent, with a log.
4. **Fairness report:** are SC/ST, BPL, women and children waiting less or more?
5. **Odia + English** notices and a litigant view: no login, case number plus last 4 phone digits.
6. Works **offline** in a court with weak internet.

---

## 12. Build order on the `dev` branch (nothing goes live until the team says so)

| # | Feature | Answers point | Size |
|---|---|---|---|
| 1 | Gravity points from offence sections + section picker + rule-based complaint reader | 2, 3, 10 | Medium |
| 2 | Proof per point, two-person approval, score history, override reason | 4, 5 | Medium |
| 3 | Mask phone numbers and names for viewers (privacy fix) | 5 | Small |
| 4 | Case lifecycle: stages, hearing outcomes, next date, adjournment points | 7 | Large |
| 5 | Judge recused / transferred → reassignment queue + case brief | 6, 8 | Medium |
| 6 | Remaining-time prediction as a range | 9 | Medium |
| 7 | InLegalBERT reader (real ML), only after it is tested | 2 | Large |

**Sources:**
- [NALSA LSMS](https://nalsa.gov.in/lsams_public)
- [eCourts Phase III, PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1956919)
- [Adalat AI, Stanford CodeX](https://law.stanford.edu/2025/10/16/adalat-ai-codex-group-meeting-october-16-2025/)
- [Nyayanidhi](https://techindex.law.stanford.edu/companies/nyayanidhi)
- [Case prioritisation paper, arXiv 2510.14892](https://arxiv.org/pdf/2510.14892v1)
- [POCSO 2019 amendment](https://blog.ipleaders.in/analysis-pocso-amendment-bill-2019/)

Check every section number with the team's law member before the round.
