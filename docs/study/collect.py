# Collect real judgments from Indian Kanoon search, politely (1.5 s between requests).
import sys, os, re, json, time, html, urllib.parse, urllib.request
OUT = sys.argv[1]
UA = {"User-Agent": "Mozilla/5.0 (DocketIQ student research project)"}
DOMAINS = {
 "child": ["POCSO section 6 sentence Orissa High Court", "POCSO section 4 sentence Orissa High Court",
           "POCSO section 8 sexual assault sentence", "POCSO section 10 aggravated sexual assault sentence",
           "POCSO section 12 sexual harassment sentence", "Child Labour Prohibition and Regulation Act section 14 conviction",
           "Juvenile Justice Act section 75 cruelty to child conviction"],
 "bail_undertrial": ["bail long incarceration undertrial Orissa High Court", "section 436A CrPC undertrial half maximum sentence",
                     "section 479 BNSS undertrial bail", "bail NDPS long custody Orissa High Court"],
 "dv": ["Protection of Women from Domestic Violence Act section 12 Orissa High Court", "section 498A IPC dowry sentence Orissa High Court",
        "section 304B dowry death sentence Orissa High Court"],
 "maint": ["section 125 CrPC maintenance wife Orissa High Court", "section 144 BNSS maintenance", "interim maintenance child section 125 Orissa"],
 "mact": ["Motor Vehicles Act section 166 compensation Orissa High Court MACT", "section 304A IPC rash negligent driving sentence Orissa",
          "hit and run compensation MACT Orissa High Court"],
 "labour": ["Payment of Wages Act Orissa High Court", "Minimum Wages Act claim Orissa High Court", "Industrial Disputes Act retrenchment workman Orissa High Court"],
 "ni": ["section 138 Negotiable Instruments Act Orissa High Court sentence", "cheque dishonour section 138 conviction compensation"],
 "land": ["partition suit second appeal Orissa High Court", "Orissa Land Reforms Act tribal land restoration", "right of way easement suit Orissa High Court"],
}
TARGET = 55
def get(url):
    time.sleep(1.5)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode("utf-8", "replace")
def clean(s): return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()
os.makedirs(OUT, exist_ok=True)
index = json.load(open(f"{OUT}/index.json")) if os.path.exists(f"{OUT}/index.json") else {}
for dom, queries in DOMAINS.items():
    found = index.setdefault(dom, {})
    for q in queries:
        for page in range(4):
            if len(found) >= TARGET: break
            per_q = sum(1 for v in found.values() if v["query"] == q)
            if per_q >= TARGET // len(queries) + 4: break
            url = "https://indiankanoon.org/search/?" + urllib.parse.urlencode({"formInput": q, "pagenum": page})
            try: t = get(url)
            except Exception as e: print("search fail", q, e); break
            hits = re.findall(r'class="result_title">\s*<a href="/doc(?:fragment)?/(\d+)/[^"]*"[^>]*>(.*?)</a>.*?class="docsource">(.*?)</', t, re.S)
            if not hits: print("no hits", q, page); break
            for d, ti, src in hits:
                if d not in found and all(d not in index[o] for o in index if o != dom):
                    found[d] = {"id": d, "title": clean(ti), "court": clean(src), "query": q}
        print(dom, q[:40], len(found)); sys.stdout.flush()
    json.dump(index, open(f"{OUT}/index.json", "w"), indent=1)
# Fetch each judgment once.
for dom in index:
    for d, rec in index[dom].items():
        p = f"{OUT}/raw/{d}.txt"
        if os.path.exists(p): continue
        try:
            t = get(f"https://indiankanoon.org/doc/{d}/")
            m = re.search(r'<div class="judgments">(.*)', t, re.S)
            open(p, "w", encoding="utf-8").write(clean(m.group(1) if m else t))
        except Exception as e: print("doc fail", d, e)
    print("fetched", dom); sys.stdout.flush()
