# DocketIQ – Legal-aid triage & dynamic cause lists

**SOA TechXpress 2026 · TX-LAW-01 · Law**
*Legal Aid Case Triage and Dynamic Cause-List Scheduling for Odisha's District Courts*

**Live demo:** https://anurag00800.github.io/docketiq-prototype/  
**Repo:** https://github.com/anurag00800/docketiq-prototype

## The problem
District courts in Odisha publish a daily cause list that ignores how long hearings really take. Legal-aid cases, often undertrial prisoners from SC/ST and BPL families, wait months, and lawyers are double-booked across courtrooms. Nobody tracks whether legal aid was actually delivered.

## What DocketIQ does
1. **Register**: describe the case in plain words; DocketIQ detects the case type (bail, BNSS 479 undertrial review, maintenance, domestic violence, motor accident, land, cheque bounce, wages, juvenile).
2. **Triage**: an urgency score (0–100) with the reasons shown: days in custody, **BNSS Section 479** eligibility (half the maximum sentence served), SC/ST, BPL, woman/child/senior/disability, case age.
3. **Schedule**: hearing time by case type plus an overrun buffer, **courtrooms in parallel** (10:30–4:30, lunch break), advocates matched by **skill and workload** with **no double-booking**. Low-urgency cases roll over to the next working days.
4. **Re-plan**: one click for *Hearing overran +40 min* or *Advocate absent*; the list re-plans and every change is logged.
5. **Track**: SMS to the litigant in **Odia and English**, a one-screen litigant view, hearing outcomes (held / adjourned), a fairness view (wait time for SC/ST, BPL, women, children) and a **manual list vs DocketIQ** comparison.

DocketIQ is decision support: the presiding judge decides the final list, and every override is logged with a reason.

## Try it
Open the live demo → **Today's cause list** → **Simulate full day (45 cases)**, then press **Hearing overran** and **Advocate absent**. Check **Insights** for the comparison and **Litigant view** for the Odia card.
URL shortcuts: `?full=1#list` (full day), `?full=1&replan=1#insights`.

## Tech
Single-file HTML/CSS/JavaScript prototype, no build step. Data is simulated and resets on reload.
Planned production stack: Next.js + Supabase (PostgreSQL, Auth, Realtime), SMS gateway, Odia/English templates, CSV import from court case-management exports.

## Not built yet (planned)
Real OTP login, saved data, CSV import, travel time between court buildings, hearing-time estimates learned from real court data.

## Team DOCKET_IQ (ITER, SOA)
Anurag Dandpat (Leader) · Samriddhi Priya · Anurag Pradhan · Unnati Gupta · Prabin Choudhury

*All cases and names in the demo are simulated. Hearing times are planning estimates, not court records.*
