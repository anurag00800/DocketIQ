# Read each downloaded judgment and pull out facts with simple, checkable patterns.
import sys, os, re, json
K = sys.argv[1]
index = json.load(open(f"{K}/index.json"))
W = {"one":1,"two":2,"three":3,"four":4,"five":5,"six":6,"seven":7,"eight":8,"nine":9,"ten":10,"eleven":11,"twelve":12,
     "thirteen":13,"fourteen":14,"fifteen":15,"sixteen":16,"seventeen":17,"eighteen":18,"nineteen":19,"twenty":20,"twenty five":25,"thirty":30}
NUM = r"(\d{1,2}(?:\.\d)?|" + "|".join(sorted(W, key=len, reverse=True)) + r")"
def n(x):
    x = x.lower(); return W.get(x) if x in W else float(x)

def sections(t):
    out = {}
    for m in re.finditer(r"(?:[Ss]ections?|u/s\.?|U/s\.?)\s*(\d{1,3}[A-Z]?(?:\(\d\))?(?:\([a-z]\))?(?:\s*(?:,|/|&|and)\s*\d{1,3}[A-Z]?(?:\(\d\))?(?:\([a-z]\))?)*)\s*(?:of\s+(?:the\s+)?)?(POCSO|P\.O\.C\.S\.O|I\.?P\.?C|Indian Penal Code|B\.?N\.?S\.?S|B\.?N\.?S\b|Bharatiya Nyaya|Cr\.?\s?P\.?C|N\.?D\.?P\.?S|N\.?I\.? Act|Negotiable Instruments|D\.?V\.? Act|Domestic Violence|M\.?V\.? Act|Motor Vehicles|Dowry Prohibition|Child Labour|J\.?J\.? Act|Juvenile Justice|SC/?ST|Atrocities)", t):
        act = re.sub(r"[.\s]", "", m.group(2)).upper()
        act = {"INDIANPENALCODE":"IPC","PROCSO":"POCSO","NEGOTIABLEINSTRUMENTS":"NI","NIACT":"NI","DOMESTICVIOLENCE":"DV","DVACT":"DV",
               "MOTORVEHICLES":"MV","MVACT":"MV","JUVENILEJUSTICE":"JJ","JJACT":"JJ","BHARATIYANYAYA":"BNS","CHILDLABOUR":"CLA",
               "DOWRYPROHIBITION":"DP","ATROCITIES":"SCST","SC/ST":"SCST","SCST":"SCST"}.get(act, act)
        for s in re.findall(r"\d{1,3}[A-Z]?(?:\(\d\))?", m.group(1)):
            k = f"{act} {s}"; out[k] = out.get(k, 0) + 1
    return out

def first(pat, t, g=1, flags=re.I):
    m = re.search(pat, t, flags); return m.group(g) if m else None

def facts(dom, t):
    f = {}
    tl = t.lower()
    cnt = {k: v for k, v in sections(t).items() if not k.startswith(("CRPC", "BNSS"))}
    f["section_counts"] = cnt
    f["sections"] = [k for k, _ in sorted(cnt.items(), key=lambda kv: -kv[1])][:6]
    # Sentence actually imposed (largest term found in a sentencing phrase).
    terms = []
    m = re.search(r"sentenced? (?:him |them |the (?:appellant|accused|petitioner)s? )?to (?:undergo |suffer )?(?:rigorous |simple )?imprisonment (?:for (?:a (?:term|period) of )?" + NUM + r"\s*(?:\(\w+\)\s*)?years?|for life|till (?:the )?(?:remainder|rest) of)", t, re.I)
    if m: terms.append(n(m.group(1)) if m.group(1) else 99)
    elif re.search(r"sentenced? (?:him |them |the (?:appellant|accused)s? )?to death", t, re.I): terms.append(100)
    f["max_term_years"] = max(terms) if terms else None
    # Victim age (child cases): "victim ... aged about 12 years", "prosecutrix ... 14 years".
    ages = [int(a) for a in re.findall(r"(?:victim|prosecutrix|survivor|minor girl|minor boy|child)[^.]{0,60}?(?:aged? (?:about )?|age of |was )(\d{1,2})\s*years", t, re.I) if 0 < int(a) < 19]
    f["victim_age"] = min(ages) if ages else None
    f["accused_relative"] = bool(re.search(r"\b(?:own|biological|step)[- ]?(?:father|daughter)|accused (?:is|was) (?:her|his|the victim's) (?:father|uncle|teacher|brother|grandfather|relative|neighbour)|(?:father|uncle|teacher|guardian) of the victim", t, re.I))
    f["death"] = bool(re.search(r"\b(died|death of (?:the )?(?:deceased|victim)|succumbed)\b", t, re.I))
    f["custody_years"] = None
    m = re.search(r"(?:in custody|incarcerat\w+|behind bars|in jail)[^.]{0,40}?(?:for|since) (?:more than |about |over |nearly )?" + NUM + r"\s*(years?|months?)", t, re.I)
    if m:
        v = n(m.group(1)); f["custody_years"] = round(v if m.group(2).lower().startswith("y") else v/12, 2)
    amt = re.findall(r"Rs\.?\s?([\d,]{3,})(?:/-)?\s*(?:per month|p\.m\.|monthly)", t, re.I)
    f["monthly_amount"] = int(amt[0].replace(",", "")) if amt else None
    comp = re.findall(r"(?:compensation|award(?:ed)?)[^.]{0,40}?Rs\.?\s?([\d,]{4,})", t, re.I)
    f["compensation"] = max(int(c.replace(",", "")) for c in comp) if comp else None
    f["dowry"] = "dowry" in tl
    f["commercial"] = "commercial quantity" in tl
    f["burn_or_suicide"] = bool(re.search(r"\b(burn\w*|kerosene|suicide|hanging)\b", tl))
    f["disability"] = bool(re.search(r"permanent (?:disability|disablement)", tl))
    f["tribal"] = bool(re.search(r"scheduled tribe|tribal|adivasi", tl))
    f["child_dependant"] = bool(re.search(r"minor (?:son|daughter|child)|maintenance (?:of|to|for) (?:the )?(?:minor|child)", tl))
    f["months_unpaid"] = None
    m = re.search(r"wages?[^.]{0,60}?for (?:a period of )?" + NUM + r"\s*months", t, re.I)
    if m: f["months_unpaid"] = n(m.group(1))
    tail = tl[-3000:]
    if re.search(r"(?:appeal|crla|jcrla|revision)[^.]{0,30}(?:is|stands) (?:allowed|partly allowed)|acquitted of|set aside", tail): f["outcome"] = "appeal allowed (relief to accused)"
    elif re.search(r"bail[^.]{0,60}(?:is|stands|are) (?:granted|allowed)|released on bail|enlarged on bail|blapl[^.]{0,30}(?:is|stands) allowed", tail): f["outcome"] = "bail granted"
    elif re.search(r"bail[^.]{0,60}(?:rejected|refused|dismissed)|blapl[^.]{0,30}(?:is|stands) (?:rejected|dismissed)", tail): f["outcome"] = "bail refused"
    elif re.search(r"(?:appeal|crla|jcrla)[^.]{0,30}(?:is|stands) dismissed|conviction[^.]{0,60}(?:upheld|confirmed|affirmed)", tail): f["outcome"] = "appeal dismissed (conviction upheld)"
    elif re.search(r"(?:petition|writ|application|rvsn|crlmc|matac|rpfam|revision|case)[^.]{0,40}(?:is|stands) (?:allowed|partly allowed)", tail): f["outcome"] = "petition allowed"
    elif re.search(r"(?:petition|writ|application|rvsn|crlmc|matac|rpfam|revision|case)[^.]{0,40}(?:is|stands) dismissed", tail): f["outcome"] = "petition dismissed"
    elif re.search(r"disposed of", tail): f["outcome"] = "disposed of"
    else: f["outcome"] = "see judgment"
    return f

rows = []
for dom, recs in index.items():
    for d, r in recs.items():
        p = f"{K}/raw/{d}.txt"
        if not os.path.exists(p): continue
        t = open(p, encoding="utf-8").read()
        for mark in ("Related AI tags", "Translation About Disclaimer", "(function("):
            if mark in t: t = t[:t.index(mark)]
        if len(t) < 1500: continue
        date = re.search(r" on (\d{1,2} \w+, \d{4})", r["title"])
        import time as _t; _t0 = _t.time()
        rows.append({"domain": dom, "id": d, "url": f"https://indiankanoon.org/doc/{d}/", "title": re.sub(r" on \d{1,2} \w+, \d{4}$", "", r["title"]),
                     "date": date.group(1) if date else "", "court": r["court"], **facts(dom, t)})
        if _t.time() - _t0 > 2: print("slow", d, round(_t.time() - _t0, 1))
json.dump(rows, open(f"{K}/facts.json", "w"), indent=1)
from collections import Counter
print(len(rows), Counter(r["domain"] for r in rows))
