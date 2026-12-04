# Learn point values from the judgments (explainable linear regression, with bootstrap checks).
#  Criminal: log(1 + sentence years) = a·gravity + Σ b_f·fact  →  fact points = b_f / a
#            ("this fact moves real sentences as much as N gravity points").
#  Motor accidents: log(compensation) = c + Σ b_f·fact  → relative weights of death vs disability.
#  Maintenance: log(monthly amount) = c + b·child dependant.
import sys, json, math, random
import numpy as np
K = sys.argv[1]
R = json.load(open(f"{K}/scored.json"))
random.seed(2026)
def fit(X, y):
    X = np.array(X, float); y = np.array(y, float)
    coef, *_ = np.linalg.lstsq(X, y, rcond=None); return coef
def boot(X, y, B=500):
    n = len(y); out = []
    for _ in range(B):
        idx = [random.randrange(n) for _ in range(n)]
        out.append(fit([X[i] for i in idx], [y[i] for i in idx]))
    return np.array(out)
res = {}
# ---- Criminal ----
CF = ["victim-under-12", "position-of-trust", "threat-to-life", "dowry-demand"]
crim = [r for r in R if r["offence"] and r["max_term_years"] and r["offence"] != "ni-138" and r["domain"] in ("child", "dv", "bail_undertrial", "mact")]
X = [[r["gravity"]] + [1 if f in r["harm"] else 0 for f in CF] + [1] for r in crim]
y = [math.log1p(min(r["max_term_years"], 30)) for r in crim]
if len(crim) >= 15:
    c = fit(X, y); b = boot(X, y); a = c[0]
    res["criminal"] = {"n": len(crim), "per_gravity_point": float(a), "facts": {}}
    for i, f in enumerate(CF, 1):
        cnt = sum(row[i] for row in X)
        ratio = b[:, i] / np.where(b[:, 0] > 1e-6, b[:, 0], np.nan)
        lo, hi = np.nanpercentile(ratio, [10, 90]) if cnt >= 3 else (float("nan"), float("nan"))
        res["criminal"]["facts"][f] = {"cases_with_fact": int(cnt), "points": float(c[i] / a) if a > 0 else None, "p10": float(lo), "p90": float(hi)}
# ---- Motor accidents (compensation) ----
MF = ["death", "permanent-disability"]
mact = [r for r in R if r["domain"] == "mact" and r["compensation"] and r["compensation"] >= 10000]
if len(mact) >= 10:
    X = [[1 if f in r["harm"] else 0 for f in MF] + [1] for r in mact]; y = [math.log(r["compensation"]) for r in mact]
    c = fit(X, y); b = boot(X, y)
    res["mact"] = {"n": len(mact), "facts": {f: {"cases_with_fact": int(sum(x[i] for x in X)), "log_effect": float(c[i]),
                   "times_higher": float(math.exp(c[i])), "p10": float(np.percentile(np.exp(b[:, i]), 10)), "p90": float(np.percentile(np.exp(b[:, i]), 90))} for i, f in enumerate(MF)}}
# ---- Maintenance (monthly amount) ----
mt = [r for r in R if r["domain"] == "maint" and r["monthly_amount"] and 300 <= r["monthly_amount"] <= 200000]
if len(mt) >= 10:
    X = [[1 if "child-dependant" in r["harm"] else 0, 1] for r in mt]; y = [math.log(r["monthly_amount"]) for r in mt]
    c = fit(X, y); b = boot(X, y)
    res["maint"] = {"n": len(mt), "child-dependant": {"cases_with_fact": int(sum(x[0] for x in X)), "times_higher": float(math.exp(c[0])),
                    "p10": float(np.percentile(np.exp(b[:, 0]), 10)), "p90": float(np.percentile(np.exp(b[:, 0]), 90))}}
json.dump(res, open(f"{K}/calibration.json", "w"), indent=1)
print(json.dumps(res, indent=1))
