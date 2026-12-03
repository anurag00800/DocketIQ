# Anurag Dandpat · Team leader
## Your key topic: the story, the demo and the impact

You answer **"What is DocketIQ, why does it matter, and show me."** You don't need to explain code:
when a question is technical, pass it to the right teammate (see the last box).

> **Your 20-second answer (memorise):**
> "Legal aid in Odisha's district courts is allocated by hand, and cause lists ignore how long hearings
> take. DocketIQ scores how urgent each case is, builds a clash-free list across courtrooms, and
> re-plans in one click when something goes wrong. The judge always decides. On a simulated day,
> urgent cases waited 3.9 hours with the manual list and half an hour with DocketIQ."

### Words you must know
| Word | Plain meaning |
|---|---|
| **TX-LAW-01** | Our problem statement: legal-aid triage and cause-list scheduling for Odisha's district courts |
| **Cause list** | The court's timetable for the day: which case, which room, what time |
| **Legal aid / DLSA** | Free lawyers for people who can't pay / the District Legal Services Authority that gives them |
| **Undertrial** | Someone in jail whose trial hasn't finished |
| **Triage** | Deciding who is most urgent, like in a hospital |
| **Demo mode / Live mode** | Demo = try everything on this device only. Live = the shared real database |

### Likely questions
**Q: What problem are you solving?**
Legal aid is given out by hand, with no urgency check, and cause lists ignore real hearing times. So
urgent cases get lost and courtrooms are idle in the morning and overloaded in the afternoon.

**Q: Who uses it?**
Four people: the legal-aid desk registers cases, the registrar plans the day, the judge sees the list and
can override it, and families check their hearing on a phone.

**Q: Is it better than what exists?**
eCourts shows case status and lists. As far as we know, nothing scores legal-aid urgency or plans around
lawyers' skills and real hearing times. DocketIQ decides the *order*.

**Q: Show me it working.** → do the demo below.

**Q: Is the data real?**
No. Every case is simulated with a fixed seed, so anyone can re-run our numbers. We had no access to real
court records.

**Q: What's next?**
A pilot with one DLSA using real eCourts data, then real SMS in Odia, then all 30 districts.

**Q: What did you do personally?**
Say one specific thing you did and one thing you learned. Be honest.

### The demo (2 minutes)
Before: open the site, click **Start the 90-second demo**, check it says **Demo**, press **R**.

| Say | Press |
|---|---|
| "45 cases arrive at Bhubaneswar court." | **S** |
| "Urgent first, no lawyer in two rooms: see Clash-free." | point |
| "A hearing runs 40 minutes late. One click." | **O** |
| "The busiest lawyer is absent. Cases move to the same skill." | **A** |
| "Manual vs DocketIQ: 3.9 h → 0.5 h, 16 → 0." | **I** |

More time: **G** → Use example (register a case). Family view: `/case/DLSA-KHD-26-1418`, code **5249**.
Something broke? Press **R** and start again. A judge wants to register a case? Do it in **Demo mode**
(show Insights first, because a new case changes the numbers).

### Numbers to remember
| | Manual | DocketIQ |
|---|---|---|
| Urgent-case wait | 3.9 h | 0.5 h |
| Lawyer double-bookings | 16 | 0 |
| Skill-matched hearings | 50% | 100% |

45 simulated cases · Bhubaneswar · 40-minute overrun + busiest lawyer absent.

### Pass the question to
- Law, BNSS 479, urgency score, fairness → **Samriddhi**
- Scheduling algorithm, re-plan, "is it optimal?" → **Prabin**
- Website, screens, Odia, offline, duration prediction → **Anurag Pradhan**
- Database, login, security, hosting, tests → **Unnati**

**Golden rule:** if nobody knows, say *"I don't know that detail, but here's what it does…"*. Never make up an answer.
