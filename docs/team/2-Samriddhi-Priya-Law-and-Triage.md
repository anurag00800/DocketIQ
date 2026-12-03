# Samriddhi Priya
## Your key topic: the law, the urgency score and fairness

You answer **"How do you decide which case is urgent, and is it fair and legal?"**

> **Your 20-second answer (memorise):**
> "Every case gets an urgency score from 0 to 100, and every point has a written reason: days in
> custody, release eligibility under BNSS Section 479, juvenile, domestic violence, SC/ST, BPL. It's a
> transparent checklist, not a black box. DocketIQ only orders hearings; the judge always decides."

### Words you must know
| Word | Plain meaning |
|---|---|
| **BNSS** | Bharatiya Nagarik Suraksha Sanhita, 2023: India's new criminal procedure law (replaced the CrPC) |
| **Section 479** | An undertrial who has spent **half** the maximum sentence in jail must be released on bond. **First-time offenders: one-third.** Not for offences punishable by death or life |
| **Undertrial** | In jail, trial not finished, not proven guilty |
| **SC/ST, BPL** | Scheduled Castes/Tribes; Below Poverty Line families: groups legal aid is meant to protect |
| **DLSA / NALSA** | District / National Legal Services Authority: they provide free lawyers |
| **DPDP Act 2023** | India's personal-data protection law |

### The scoring rules (capped at 100)
| Check | Points |
|---|---|
| Days in custody ÷ 12 | up to 25 |
| BNSS 479: eligible now / within 60 days / within 180 days | 25 / 18 / 8 |
| Criminal case, accused in custody | 8 |
| Juvenile · domestic violence | 10 · 8 |
| SC/ST · BPL | 6 · 6 |
| Woman, child, senior or disability | 5 |
| Pending 12+ months (months ÷ 6) | up to 12 |
| Base (every legal-aid case) | 6 |

**High ≥ 45 · Medium ≥ 25 · Low below 25.**

### Likely questions
**Q: Why these weights?**
They follow the law and the problem statement: liberty first (custody, BNSS 479), then vulnerable groups.
They're simple and visible, so a DLSA can change them after a pilot.

**Q: Isn't scoring by caste or poverty unfair?**
Legal aid exists *for* these groups under the Legal Services Authorities Act. The points are small (6 each);
custody and BNSS 479 matter far more. And every reason is shown, so nothing is hidden.

**Q: Does the computer decide bail?**
No. DocketIQ never decides a case or bail. It only orders and schedules hearings. The judge can pin or
move any hearing; a reason is required and it's logged.

**Q: How do you handle first-time offenders and serious offences?**
First-time offenders reach BNSS 479 at one-third of the maximum sentence. Offences punishable by death or
life get no BNSS 479 points, with a written reason. If the maximum sentence is unknown, we give no points: we never guess.

**Q: Is it fair overall?**
On our simulated day, children waited 265 → 62 minutes, BPL 196 → 143, SC/ST 162 → 142, women 133 → 112.
Everyone else waits longer (156 → 192), which is the point of triage, and we show it openly.

**Q: What about privacy?**
Families see only their own case (case number + last 4 phone digits). Honest gap: logged-in viewers can
still download full phone numbers in the background. Hiding them is our next fix.

**Q: Was legal aid actually delivered?**
We track every case: registered → lawyer assigned → first hearing → outcome, split by SC/ST, BPL, women and
children.

### Example to tell
Ramesh's brother: 14 months in jail, theft, max 3 years, tribal, BPL → 420 days **+25**, BNSS 479 in 128 days
**+8**, in custody **+8**, SC/ST + BPL **+12**, base **+6** = **59, High**.

### Pass the question to
Algorithm, re-plan → **Anurag Pradhan** · Website, Odia, offline → **Unnati** · Database, login, security → **Prabin** · Demo, story → **Anurag Dandpat**

**Golden rule:** if you don't know, say so, then explain what the system does. Never make up a legal fact.
