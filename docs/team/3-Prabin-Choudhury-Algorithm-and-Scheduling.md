# Prabin Choudhury
## Your key topic: the scheduling algorithm (Operations Research)

You answer **"How does it build the timetable, how does it re-plan, and is it optimal?"**

> **Your 20-second answer (memorise):**
> "It's a greedy priority scheduler. Cases are sorted: judge-pinned first, then urgency score, then
> oldest filing. Each case takes the earliest slot where a free courtroom and a free lawyer with the
> right skill meet, with no double-booking, no lunch overlap and nobody past 4:30. Re-planning moves
> only future hearings and logs every change."

### Words you must know
| Word | Plain meaning |
|---|---|
| **Operations Research (OR)** | Maths for planning and scheduling |
| **Greedy algorithm** | Take the best choice now and never go back: fast and easy to explain |
| **Optimal** | The best possible answer overall (needs a solver like ILP or Google OR-Tools) |
| **NP-hard** | A problem that gets enormously harder as it grows; court scheduling is one |
| **Time complexity** | How much slower it gets when the work grows |
| **Skill match** | The lawyer's speciality (criminal, family, civil, labour) fits the case |

### The rules the scheduler follows
- Day 10:30 AM–4:30 PM, lunch 1:30–2:00 kept free, **5-minute buffer** after each hearing
- 3 courtrooms and 5 lawyers per court; a lawyer works at most **330 minutes (5½ h)**
- **30 minutes** to walk between buildings (Court 3 is in the Family Court building)
- Hearing length by case type (e.g. bail 15 min, land 30 min; "long" hearings get more)
- Day full → rolls to the next working day (Sundays skipped, 8 per day, up to 30 days ahead)

### Likely questions
**Q: Why greedy and not optimal?**
Speed and explainability. It plans a day in about 0.07 ms, every placement can be explained in one sentence,
and re-plans only move the future. It's not guaranteed optimal, and we haven't benchmarked against a solver.
Next step: an ILP/OR-Tools model overnight for tomorrow's list, greedy for live re-plans.

**Q: Where can greedy lose?**
An early urgent case can take the only family lawyer's morning slot, so a slightly lower family case rolls over.

**Q: What's the time complexity?**
Roughly O(n² × rooms × lawyers) in the worst case: each case tries every room-lawyer pair and scans existing
bookings. In practice: 0.07 ms for a day, 900 cases in 3.4 ms.

**Q: What happens when a hearing overruns or a lawyer is absent?**
Past and running hearings are frozen; only the future is re-planned. Absent lawyer's cases go to another
lawyer with the same skill. Every moved hearing is logged with the reason. (Pitch day: 17 re-assigned, 30 re-timed.)

**Q: What if no skilled lawyer is free?**
High/medium case: nearest free lawyer today, shown as "no match". Low case: waits for a later day.

**Q: Why does DocketIQ roll more cases to later days (10 vs 5)?**
Because it refuses to overbook a room or lawyer. The manual list "fits" more by double-booking and running
past 4:30, and those hearings get adjourned anyway. None of our rolled cases is urgent.

**Q: How was the manual list modelled?**
Filing order, fixed 20-minute slots, lawyers in rotation, no clash check. It's a model, not a recording.

### Numbers to remember (45 simulated cases, Bhubaneswar, overrun + absent lawyer)
| | Manual | DocketIQ |
|---|---|---|
| Urgent-case wait | 3.9 h | 0.5 h |
| Double-bookings | 16 | 0 |
| Skill-matched | 50% | 100% |
| Travel conflicts | 19 | 0 |
| Idle minutes before noon | 25 | 0 |
| Minutes past 4:30 | 130 | 0 |

### Pass the question to
Law, BNSS 479, score → **Samriddhi** · Duration prediction, website → **Anurag Pradhan** · Database, security, tests → **Unnati** · Demo → **Anurag Dandpat**

**Golden rule:** say "not guaranteed optimal" yourself before a judge says it. Never claim it is.
