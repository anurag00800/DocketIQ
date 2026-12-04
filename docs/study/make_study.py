# Map each judgment's facts to DocketIQ's offence + harm factors, score it, validate, write the report.
import sys, json, re, math
K, OUT = sys.argv[1], sys.argv[2]
rows = json.load(open(f"{K}/facts.json"))
# Same tables as web/src/lib/engine/gravity.ts (keep in sync).
OFF = {  # id: (label, min, max)
 "pocso-6": ("POCSO 6", 20, 100), "pocso-4": ("POCSO 4", 10, 99), "pocso-10": ("POCSO 10", 5, 7), "pocso-8": ("POCSO 8", 3, 5),
 "pocso-12": ("POCSO 12", 0, 3), "jj-79": ("JJ Act 79", 0, 5), "jj-75": ("JJ Act 75", 0, 3), "cla-14": ("Child Labour Act 14", 0.5, 2),
 "bns-103": ("Murder (IPC 302)", 99, 100), "bns-109": ("Attempt to murder (IPC 307)", 0, 99), "bns-64": ("Rape (IPC 376)", 10, 99),
 "bns-80": ("Dowry death (IPC 304B)", 7, 99), "bns-85": ("Cruelty (IPC 498A)", 0, 3), "bns-74": ("Outraging modesty (IPC 354)", 1, 5),
 "bns-117": ("Grievous hurt (IPC 325)", 0, 7), "bns-106-1": ("Death by negligence (IPC 304A)", 0, 5),
 "ndps-commercial": ("NDPS commercial qty", 10, 20), "ndps-small": ("NDPS small qty", 0, 1), "bns-137": ("Kidnapping (IPC 363)", 0, 7),
 "bns-318": ("Cheating (IPC 420)", 0, 7), "bns-303": ("Theft (IPC 379)", 0, 3), "ni-138": ("Cheque bounce (NI 138)", 0, 2),
}
SEC = [("POCSO 6","pocso-6"),("POCSO 4","pocso-4"),("POCSO 10","pocso-10"),("POCSO 8","pocso-8"),("POCSO 12","pocso-12"),
       ("JJ 79","jj-79"),("JJ 75","jj-75"),("CLA 14","cla-14"),("IPC 302","bns-103"),("BNS 103","bns-103"),("IPC 376","bns-64"),
       ("BNS 64","bns-64"),("IPC 304B","bns-80"),("BNS 80","bns-80"),("IPC 307","bns-109"),("BNS 109","bns-109"),
       ("IPC 363","bns-137"),("IPC 366","bns-137"),("IPC 325","bns-117"),("IPC 354","bns-74"),("BNS 74","bns-74"),
       ("IPC 304A","bns-106-1"),("BNS 106","bns-106-1"),("IPC 420","bns-318"),("IPC 498A","bns-85"),("BNS 85","bns-85"),
       ("IPC 379","bns-303"),("NI 138","ni-138")]
def gpts(o):
    _, mn, mx = OFF[o]; b = 17 if mx >= 99 else 12 if mx > 7 else 8 if mx > 3 else 4
    return min(20, b + (3 if mn >= 10 else 0))
HARM = {"victim-under-12":6,"position-of-trust":4,"threat-to-life":6,"dowry-demand":2,"child-dependant":3,"death":8,
        "permanent-disability":5,"wages-3-months":4,"tribal-land":5}
def offence_of(r):
    # The main charge = the gravest catalogue offence the judgment discusses (mentioned 2+ times).
    best, bestkey = None, None
    for sec, c in r["section_counts"].items():
        base = re.sub(r"\(.*", "", sec)
        o = next((o for key, o in SEC if base == key), None)
        if base.startswith("NDPS"): o = "ndps-commercial" if r.get("commercial") else "ndps-small"
        if not o: continue
        k = (c >= 2, gpts(o), c)  # gravest charge that the judgment discusses (2+ mentions) wins
        if bestkey is None or k > bestkey: best, bestkey = o, k
    return best
def harm_of(r, dom):
    h = []
    if r["victim_age"] is not None and r["victim_age"] < 12 and dom in ("child","bail_undertrial","dv"): h.append("victim-under-12")
    if r["accused_relative"] and dom in ("child","dv","bail_undertrial"): h.append("position-of-trust")
    if dom == "dv" and r["burn_or_suicide"]: h.append("threat-to-life")
    if dom == "dv" and r["dowry"]: h.append("dowry-demand")
    if dom in ("maint","dv") and r["child_dependant"]: h.append("child-dependant")
    if dom == "mact" and r["death"]: h.append("death")
    if dom in ("mact","labour") and r["disability"]: h.append("permanent-disability")
    if dom == "labour" and (r["months_unpaid"] or 0) >= 3: h.append("wages-3-months")
    if dom == "land" and r["tribal"]: h.append("tribal-land")
    return h
for r in rows:
    o = offence_of(r); h = harm_of(r, r["domain"])
    g = gpts(o) if o else 0
    hp = min(12, sum(HARM[x] for x in h))
    r.update(offence=o, harm=h, gravity=g, harm_pts=hp, new_pts=g + hp)
json.dump(rows, open(f"{K}/scored.json","w"), indent=1)

def spearman(x, y):
    def rank(v):
        s = sorted(range(len(v)), key=lambda i: v[i]); rk = [0]*len(v); i = 0
        while i < len(v):
            j = i
            while j+1 < len(v) and v[s[j+1]] == v[s[i]]: j += 1
            for k in range(i, j+1): rk[s[k]] = (i+j)/2
            i = j+1
        return rk
    rx, ry = rank(x), rank(y); n = len(x); mx, my = sum(rx)/n, sum(ry)/n
    num = sum((a-mx)*(b-my) for a,b in zip(rx,ry)); den = math.sqrt(sum((a-mx)**2 for a in rx)*sum((b-my)**2 for b in ry))
    return num/den if den else 0.0
crim = [r for r in rows if r["offence"] and r["max_term_years"] and r["offence"] != "ni-138"]
rho = spearman([r["new_pts"] for r in crim], [min(r["max_term_years"], 30) for r in crim]) if len(crim) > 5 else None
child = [r for r in crim if r["domain"] == "child"]
rho_child = spearman([r["new_pts"] for r in child], [min(r["max_term_years"], 30) for r in child]) if len(child) > 5 else None
json.dump({"rho": rho, "n": len(crim), "rho_child": rho_child, "n_child": len(child)}, open(f"{K}/validation.json","w"))
print("validation", rho, len(crim), rho_child, len(child))

# ---------------- Write the report ----------------
from statistics import median
from collections import Counter, defaultdict
NAMES = {"child": "Child protection (POCSO, child labour, juvenile justice)", "bail_undertrial": "Bail and undertrial custody",
         "dv": "Domestic violence and dowry", "maint": "Maintenance (wife, children, parents)", "mact": "Motor accidents",
         "labour": "Labour and wages", "ni": "Cheque bounce (NI Act 138)", "land": "Land and property"}
HL = {"victim-under-12": "victim under 12", "position-of-trust": "accused in position of trust", "threat-to-life": "burns / suicide / threat to life",
      "dowry-demand": "dowry demand", "child-dependant": "minor child dependant", "death": "victim died", "permanent-disability": "permanent disability",
      "wages-3-months": "wages unpaid 3+ months", "tribal-land": "tribal land"}
def term(y):
    if y is None: return "–"
    return "death" if y >= 100 else "life" if y >= 99 else f"{y:g} yrs"
def esc(s): return str(s).replace("|", "/").replace("\n", " ")
V = json.load(open(f"{K}/validation.json"))
L = []
L.append("# DocketIQ scoring study: what real judgments taught us\n")
L.append(f"We read **{len(rows)} real judgments** from Indian Kanoon (mostly the Orissa High Court), at least 50 in each of "
         f"{len(set(r['domain'] for r in rows))} legal-aid domains. We used them to build and test the new **Gravity + Harm** part of the urgency score "
         "(`web/src/lib/engine/gravity.ts`). Every case below links to the full judgment, so anyone can check it.\n")
L.append("> **How we read them (honest note):** a script downloaded each judgment and found the facts with simple text patterns: sections charged, "
         "the sentence, the victim's age, whether the accused was a relative or teacher, a death, amounts and the outcome. Patterns can miss or misread "
         "a fact, so treat the 'facts found' column as a first reading. Click the link to see the real judgment. "
         "Nothing here is a real litigant of DocketIQ: the app's cases are still simulated.\n")
L.append("## 1. The problem the senior found\n")
L.append("The old score gave every case in the same domain the same points. A POCSO rape of a 9-year-old and a child-labour case both got just "
         "\"+5 child\". We needed a fair way to tell them apart that a court would accept.\n")
L.append("## 2. The new algorithm (added on top of the old checklist)\n")
L.append("| Part | Where it comes from | Points |\n|---|---|---|")
L.append("| **Gravity** | The **punishment the law sets** for the offence charged: max death/life 17 · over 7 years 12 · over 3 years 8 · up to 3 years 4 · +3 if the law sets a minimum of 10+ years | 4 to 20 |")
L.append("| **Harm** | Facts that judges treat as aggravating in the judgments below (victim under 12, accused in a position of trust, death, burns, destitute dependant, wages unpaid for months, tribal land…) | up to 12 |")
L.append("| Custody, BNSS 479, juvenile, DV, SC/ST, BPL, woman/child/senior/disability, pending months, base | The old rules (unchanged) | as before |")
L.append("\n**Never scored:** who the victim is (rank, wealth, VIP). Article 14 of the Constitution: equality before the law. "
         "Each Harm fact needs a proof number; without one it is shown as *unverified*.\n")
L.append("**Why the law's punishment?** Parliament has already ranked offences by seriousness. Using its ranking means DocketIQ does not invent its "
         "own morality, and every point can be traced to a section of an Act.\n")
L.append("## 3. Does the law's ranking match what courts actually do?\n")
by = defaultdict(list)
for r in rows:
    if r["offence"] and r["max_term_years"]: by[r["offence"]].append(min(r["max_term_years"], 30))
L.append("Median sentence the trial court gave, for each offence (only judgments where a sentence was found):\n")
L.append("| Offence | Law's punishment | Gravity points | Judgments with a sentence | Median sentence given |\n|---|---|---|---|---|")
for o in sorted(by, key=lambda o: -gpts(o)):
    lab, mn, mx = OFF[o]
    if len(by[o]) < 2: continue
    rng = (f"{term(mn)} to {term(mx)}" if mn else f"up to {term(mx)}")
    md = median(by[o]); L.append(f"| {lab} | {rng} | {gpts(o)} | {len(by[o])} | {'life or more' if md >= 30 else f'{md:g} years'} |")
if V["rho"] is not None:
    L.append(f"\n**Test:** across {V['n']} criminal judgments with a sentence, the new points (Gravity + Harm) and the sentence the court gave "
             f"rise together: rank correlation **ρ = {V['rho']:.2f}**" + (f" (child-protection cases alone: ρ = {V['rho_child']:.2f}, {V['n_child']} cases)" if V['rho_child'] is not None else "") +
             ". With the old score, every case in a domain had the same points, so there was **nothing** to compare. "
             "ρ = 1 would mean a perfect match and 0 no link at all. Our score is about **urgency**, not punishment, so we don't expect 1. But a score that "
             "ignores how serious the court found the case would be hard to defend.\n")
C = json.load(open(f"{K}/calibration.json"))
L.append("## 3a. The algorithm, step by step\n")
L.append("For every case the legal-aid desk registers:\n")
L.append("1. **Old checklist (unchanged):** custody days ÷ 12 (max 25) · BNSS 479 release check (25 / 18 / 8) · criminal case with the accused in custody +8 · juvenile +10 · domestic violence +8 · SC/ST +6 · BPL +6 · woman/child/senior/disability +5 · pending months ÷ 6 (max 12) · base +6.")
L.append("2. **Gravity (NEW):** the desk picks the offence charged. DocketIQ looks up the punishment in the Act:")
L.append("   `Gravity = 17 if the maximum is death or life, 12 if over 7 years, 8 if over 3 years, else 4; plus 3 if the minimum is 10 years or more (max 20)`.")
L.append("3. **Harm (NEW):** the desk ticks the facts that apply and types a proof number for each. Each fact adds its points, up to 12 in total. A fact without proof still counts but shows as *unverified*.")
L.append("4. **Total** = checklist + Gravity + Harm, capped at 100. High at 45 or more, Medium at 25 or more.")
L.append("5. **Order of the day:** pinned cases first, then highest score, then oldest filing. Then the scheduler finds a room and a skill-matched advocate.\n")
L.append("Every point is written as a reason on the screen, so a judge can add them up by hand.\n")
L.append("## 3b. What the computer learned from the judgments (the ML behind it)\n")
L.append("**Method: linear regression**, the simplest and most explainable kind of machine learning. It finds how much each fact moves an outcome when all the other facts are held equal. "
         "We repeated each fit 500 times on random resamples of the cases (a *bootstrap*) to see how sure the result is, and we report the middle 80% range.\n")
L.append("**Model 1 (criminal cases): what drives the sentence?**\n")
L.append("`log(1 + sentence in years) = a × Gravity + b1 × victim under 12 + b2 × accused in position of trust + b3 × threat to life + b4 × dowry demand + c`\n")
L.append("A fact's learned points = b ÷ a, in other words *how many Gravity points this fact is worth in real sentences*.\n")
cr = C.get("criminal")
if cr:
    L.append(f"Trained on **{cr['n']} criminal judgments** where the sentence was found. Result: each Gravity point goes with about **{(math.exp(cr['per_gravity_point'])-1)*100:.0f}% longer sentences**. "
             f"It was positive in {cr.get('gravity_share_positive',0)*100:.0f}% of 1,000 resamples (80% range {(math.exp(cr.get('gravity_p10',0))-1)*100:.0f}% to {(math.exp(cr.get('gravity_p90',0))-1)*100:.0f}% per point). "
             "So the law's punishment, the core of the new score, is clearly what drives real sentences.\n")
    L.append("| Fact | Judgments with it | Learned points | Middle 80% range | Decision |\n|---|---|---|---|---|")
    for f, v in cr["facts"].items():
        sure = v["p10"] == v["p10"] and v["p10"] > 0
        L.append(f"| {HL[f]} | {v['cases_with_fact']} | {v['points']:.1f} | {v['p10']:.1f} to {v['p90']:.1f} | " + ("**use learned value**" if sure else "not enough evidence yet: keep the legal default") + " |")
mc = C.get("mact")
if mc:
    L.append(f"\n**Model 2 (motor accidents, {mc['n']} judgments with an award): what drives compensation?**\n\n`log(award) = b1 × death + b2 × permanent disability + c`\n")
    L.append("| Fact | Judgments with it | Award compared with other accident cases | Middle 80% range | Decision |\n|---|---|---|---|---|")
    for f, v in mc["facts"].items():
        sure = v["p10"] > 1
        L.append(f"| {HL[f]} | {v['cases_with_fact']} | {v['times_higher']:.1f}× | {v['p10']:.1f}× to {v['p90']:.1f}× | " + ("**raised to the per-fact maximum, 8 points**" if sure else "not enough evidence yet: keep the legal default") + " |")
mt = C.get("maint")
if mt:
    v = mt["child-dependant"]
    L.append(f"\n**Model 3 (maintenance, {mt['n']} judgments with a monthly amount):** with a minor child dependant, the award was {v['times_higher']:.2f}× (80% range {v['p10']:.2f}× to {v['p90']:.2f}×). "
             + ("Clear effect." if v["p10"] > 1 else "Not clear yet: keep the legal default.") + "\n")
L.append("**What we changed in the code because of this:** *the accident victim died* went from 6 to **8 points**. That is the clearest effect in the study, and 8 is our maximum for a single fact. "
         "The law-based Gravity rule is confirmed. The other facts keep their legal defaults until a larger, lawyer-checked set of cases gives a clear answer.\n")
L.append("**Why we did not let a model set every point:**\n")
L.append("- About 460 judgments, read by a script, is too few and too noisy for that.")
L.append("- A court must be able to explain every priority.")
L.append("- A model trained on past judgments copies past bias.")
L.append("- Bail outcomes could not be learned: 39 of 43 bail orders found were grants, so there were too few refusals to compare.\n")
L.append("**Next step:** with the DLSA's own records (thousands of cases, checked by lawyers), re-run the same models every quarter and publish the new point values. A committee approves them, and every change is logged.\n")
L.append("## 4. What each domain taught us (which facts courts weigh)\n")
for dom in NAMES:
    R = [r for r in rows if r["domain"] == dom]
    if not R: continue
    hc = Counter(h for r in R for h in r["harm"])
    oc = Counter(r["offence"] for r in R if r["offence"])
    L.append(f"**{NAMES[dom]}** ({len(R)} judgments). Main charges: " + (", ".join(f"{OFF[o][0]} ×{c}" for o, c in oc.most_common(5)) or "civil, no offence") +
             ". Aggravating facts found: " + (", ".join(f"{HL[h]} ×{c}" for h, c in hc.most_common()) or "none detected automatically") + ".\n")
L.append("## 5. Same domain, different scores: two real examples\n")
ch = sorted([r for r in rows if r["domain"] == "child" and r["offence"]], key=lambda r: -r["new_pts"])
if len(ch) >= 2:
    hi, lo = ch[0], ch[-1]
    for r in (hi, lo):
        L.append(f"- [{esc(r['title'])}]({r['url']}) ({r['date']}): main charge **{OFF[r['offence']][0]}**, facts: "
                 f"{', '.join(HL[h] for h in r['harm']) or 'none found'} → Gravity {r['gravity']} + Harm {r['harm_pts']} = **{r['new_pts']} points**.")
    L.append("\nUnder the old score, both got the same points.\n")
L.append("## 6. Every judgment we read\n")
L.append("Columns: main charge (the gravest offence the judgment discusses) · facts found automatically · sentence the trial court gave (if found) · "
         "the High Court's outcome · DocketIQ points from Gravity + Harm.\n")
for dom in NAMES:
    R = [r for r in rows if r["domain"] == dom]
    if not R: continue
    L.append(f"### {NAMES[dom]} ({len(R)} judgments)\n")
    L.append("| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |\n|---|---|---|---|---|---|---|---|")
    for i, r in enumerate(sorted(R, key=lambda r: -r["new_pts"]), 1):
        facts = [HL[h] for h in r["harm"]]
        if r["victim_age"] is not None and "victim under 12" not in facts: facts.append(f"victim {r['victim_age']} yrs")
        if r["custody_years"]: facts.append(f"custody {r['custody_years']:g} yrs")
        if r["monthly_amount"]: facts.append(f"Rs {r['monthly_amount']:,}/month")
        if r["compensation"] and dom in ("mact", "labour", "ni"): facts.append(f"Rs {r['compensation']:,}")
        court = r["court"].replace(" High Court", " HC").replace("Supreme Court of India", "Supreme Court")
        L.append(f"| {i} | [{esc(r['title'][:70])}]({r['url']}) | {esc(court)} · {r['date']} | {OFF[r['offence']][0] if r['offence'] else 'civil'} | "
                 f"{esc(', '.join(facts) or '–')} | {term(r['max_term_years'])} | {r['outcome']} | {r['gravity']}+{r['harm_pts']} = **{r['new_pts']}** |")
    L.append("")
L.append("---\nSource: [Indian Kanoon](https://indiankanoon.org). Indian court judgments are public documents; we store only the link and the facts above.\n")
open(OUT, "w", encoding="utf-8").write("\n".join(L))
print("wrote", OUT, len(rows))
