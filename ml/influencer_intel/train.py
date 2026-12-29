# Author: Praveen Kumar Jayswal
"""Train CreatorX Influencer Intel on real public Instagram posts.

Data: vargr/main_instagram (Hugging Face), sampled through the datasets-server
rows API. Raw captions/usernames are never written to the repository; only
aggregate metrics and the exported tree ensemble are saved.

Target: log1p(likes + 5*comments) — weighted engagement.
Split: strictly temporal (train 60% / calibration 20% / later-post test 20%).
Creator-history features use only posts strictly earlier than each row.
"""
import json, math, os, re, sys, urllib.parse, urllib.request
from datetime import datetime
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
CACHE = os.path.join(os.path.dirname(__file__), ".cache_rows.json")
MODEL_OUT = os.path.join(ROOT, "server", "ml", "influencer-intel-model.json")
METRICS_OUT = os.path.join(os.path.dirname(__file__), "metrics.json")
TOTAL_ROWS = 606_000
SAMPLE_BLOCKS = 400          # 400 blocks x 100 rows = 40,000 real posts
BLOCK = 100

def fetch_rows():
    if os.path.exists(CACHE):
        return json.load(open(CACHE))
    rows = []
    step = TOTAL_ROWS // SAMPLE_BLOCKS
    for i in range(SAMPLE_BLOCKS):
        offset = i * step
        q = urllib.parse.urlencode({
            "dataset": "vargr/main_instagram", "config": "default",
            "split": "train", "offset": offset, "length": BLOCK})
        url = "https://datasets-server.huggingface.co/rows?" + q
        with urllib.request.urlopen(url, timeout=60) as r:
            payload = json.load(r)
        rows.extend(x["row"] for x in payload.get("rows", []))
        print(f"block {i+1}/{SAMPLE_BLOCKS} rows={len(rows)}", flush=True)
    json.dump(rows, open(CACHE, "w"))
    return rows

EMOJI = re.compile(r"[\U0001F300-\U0001FAFF☀-➿]")

def clean(rows):
    out = []
    for r in rows:
        try:
            followers = int(r["followers"]); likes = int(r["likes"]); comments = int(r["comments"])
            date = datetime.strptime(r["date"], "%Y-%m-%d %H:%M:%S")
        except Exception:
            continue
        if followers < 1000 or likes < 0 or comments < 0:
            continue
        desc = r.get("description") or ""
        out.append({
            "profile_id": int(r["profile_id"]), "date": date,
            "followers": followers, "following": int(r.get("following") or 0),
            "num_posts": int(r.get("num_posts") or 0),
            "business": 1 if r.get("is_business_account") else 0,
            "post_type": int(r.get("post_type") or 1),
            "category": r.get("description_category") or "other",
            "desc_grade": float(r.get("description_grade") or 0),
            "image_grade": float(r.get("image_grade") or 0),
            "caption_len": len(desc), "hashtags": desc.count("#"),
            "mentions": desc.count("@"), "emoji": len(EMOJI.findall(desc)),
            "engagement": likes + 5 * comments,
            "y": math.log1p(likes + 5 * comments),
        })
    out.sort(key=lambda x: x["date"])
    # leakage-free creator history: expanding mean of earlier posts only
    hist = {}
    for r in out:
        h = hist.get(r["profile_id"])
        r["hist_mean_y"] = h[0] / h[1] if h else None
        r["hist_count"] = h[1] if h else 0
        if h: h[0] += r["y"]; h[1] += 1
        else: hist[r["profile_id"]] = [r["y"], 1]
    return out

def features(rows, categories, global_mean_y):
    X = []
    for r in rows:
        hour = r["date"].hour; dow = r["date"].weekday()
        f = [
            math.log1p(r["followers"]), math.log1p(r["following"]),
            math.log1p(r["num_posts"]),
            r["followers"] / max(1, r["following"]),
            r["business"], r["post_type"],
            math.sin(2 * math.pi * hour / 24), math.cos(2 * math.pi * hour / 24),
            math.sin(2 * math.pi * dow / 7), math.cos(2 * math.pi * dow / 7),
            math.log1p(r["caption_len"]), r["hashtags"], r["mentions"], r["emoji"],
            r["desc_grade"], r["image_grade"],
            r["hist_mean_y"] if r["hist_mean_y"] is not None else global_mean_y,
            math.log1p(r["hist_count"]),
            1 if r["hist_count"] else 0,
        ]
        f += [1 if r["category"] == c else 0 for c in categories]
        X.append(f)
    return np.array(X, dtype=float)

FEATURE_NAMES = ["log_followers","log_following","log_num_posts","follower_ratio",
    "is_business","post_type","hour_sin","hour_cos","dow_sin","dow_cos",
    "log_caption_len","hashtags","mentions","emoji","description_grade",
    "image_grade","creator_history_mean_log_engagement","log_history_count",
    "has_history"]

def spearman(a, b):
    from scipy.stats import spearmanr
    return float(spearmanr(a, b).statistic) if False else float(
        np.corrcoef(np.argsort(np.argsort(a)), np.argsort(np.argsort(b)))[0, 1])

def evaluate(name, y, pred):
    return {"model": name,
            "mae_log": round(float(mean_absolute_error(y, pred)), 4),
            "rmse_log": round(float(math.sqrt(mean_squared_error(y, pred))), 4),
            "spearman": round(spearman(y, pred), 4),
            "median_abs_pct_error": round(float(np.median(
                np.abs(np.expm1(pred) - np.expm1(y)) / np.maximum(1, np.expm1(y)))) * 100, 2)}

def export_gb(model):
    trees = []
    for est in model.estimators_[:, 0]:
        t = est.tree_
        trees.append({
            "children_left": t.children_left.tolist(),
            "children_right": t.children_right.tolist(),
            "feature": t.feature.tolist(),
            "threshold": [round(float(x), 6) for x in t.threshold],
            "value": [round(float(x), 6) for x in t.value[:, 0, 0]],
        })
    return {"init": float(model.init_.constant_[0][0]) if hasattr(model.init_, "constant_") else float(model.init_.predict([[0]*model.n_features_in_])[0]),
            "learning_rate": model.learning_rate, "trees": trees}

def main():
    rows = clean(fetch_rows())
    n = len(rows)
    print("clean rows", n, rows[0]["date"], rows[-1]["date"])
    train = rows[: int(n * 0.6)]; calib = rows[int(n * 0.6): int(n * 0.8)]; test = rows[int(n * 0.8):]
    from collections import Counter
    categories = [c for c, _ in Counter(r["category"] for r in train).most_common(12)]
    gmean = float(np.mean([r["y"] for r in train]))
    Xtr, ytr = features(train, categories, gmean), np.array([r["y"] for r in train])
    Xca, yca = features(calib, categories, gmean), np.array([r["y"] for r in calib])
    Xte, yte = features(test, categories, gmean), np.array([r["y"] for r in test])

    candidates = {
        "ridge": Ridge(alpha=10.0),
        "gradient_boosting": GradientBoostingRegressor(
            n_estimators=350, learning_rate=0.05, max_depth=4,
            subsample=0.85, random_state=42),
        "random_forest": RandomForestRegressor(
            n_estimators=250, max_depth=14, min_samples_leaf=4,
            n_jobs=-1, random_state=42),
    }
    results = {}
    for name, m in candidates.items():
        m.fit(Xtr, ytr)
        results[name] = evaluate(name, yte, m.predict(Xte))
        print(results[name])
    model = candidates["gradient_boosting"]

    # Baselines on the later-post test set
    creator_avg = np.array([r["hist_mean_y"] if r["hist_mean_y"] is not None else gmean for r in test])
    # Prompt-only proxy: engagement-rate heuristic an LLM guess approximates
    # (followers x typical 2% rate). Labelled proxy, not a real LLM call.
    llm_proxy = np.log1p(np.array([r["followers"] for r in test], dtype=float) * 0.02)
    baselines = [evaluate("creator_average_baseline", yte, creator_avg),
                 evaluate("prompt_only_proxy_baseline", yte, llm_proxy)]

    # Split-conformal calibration on the calibration window (90% interval)
    calib_pred = model.predict(Xca)
    scores = np.sort(np.abs(yca - calib_pred))
    k = min(len(scores) - 1, math.ceil((len(scores) + 1) * 0.90) - 1)
    qhat = float(scores[k])
    test_pred = model.predict(Xte)
    coverage = float(np.mean(np.abs(yte - test_pred) <= qhat))
    coverage80 = float(np.mean(np.abs(yte - test_pred) <= float(scores[min(len(scores)-1, math.ceil((len(scores)+1)*0.80)-1)])))

    # Plan test: same budget, model-ranked vs most-followed selection.
    # Cost proxy: ₹ price proportional to followers^0.7 (documented assumption);
    # value = actual later-post engagement of selected creators' test posts.
    creators = {}
    for r, p in zip(test, test_pred):
        c = creators.setdefault(r["profile_id"], {"followers": r["followers"], "pred": [], "actual": []})
        c["pred"].append(float(np.expm1(p))); c["actual"].append(r["engagement"])
    pool = [{"followers": c["followers"], "pred": float(np.mean(c["pred"])),
             "actual": float(np.mean(c["actual"])),
             "cost": 500 + 40 * (c["followers"] / 1000) ** 0.7} for c in creators.values()]
    budget = 100_000
    def greedy(key):
        spent = value = 0.0; picked = 0
        for c in sorted(pool, key=key, reverse=True):
            if spent + c["cost"] <= budget:
                spent += c["cost"]; value += c["actual"]; picked += 1
        return {"creators": picked, "spent_inr": round(spent), "actual_engagement": round(value)}
    # Exact knapsack (DP over ₹100 units) maximising predicted engagement
    units = budget // 100
    dp = [0.0] * (units + 1); keep = []
    for c in pool:
        w = max(1, round(c["cost"] / 100)); row = [False] * (units + 1)
        for u in range(units, w - 1, -1):
            if dp[u - w] + c["pred"] > dp[u]:
                dp[u] = dp[u - w] + c["pred"]; row[u] = True
        keep.append(row)
    chosen = []; u = units
    for i in range(len(pool) - 1, -1, -1):
        if keep[i][u]:
            chosen.append(pool[i]); u -= max(1, round(pool[i]["cost"] / 100))
    plan_model = {"creators": len(chosen),
                  "spent_inr": round(sum(c["cost"] for c in chosen)),
                  "actual_engagement": round(sum(c["actual"] for c in chosen)),
                  "method": "exact knapsack on predicted engagement"}
    plan_followers = greedy(lambda c: c["followers"])

    metrics = {
        "dataset": "vargr/main_instagram (Hugging Face), sampled real public posts",
        "sampled_posts": SAMPLE_BLOCKS * BLOCK, "clean_posts": n,
        "creators": len({r['profile_id'] for r in rows}),
        "date_range": [str(rows[0]["date"].date()), str(rows[-1]["date"].date())],
        "split": {"train": len(train), "calibration": len(calib), "later_post_test": len(test),
                  "test_from": str(test[0]["date"].date())},
        "target": "log1p(likes + 5*comments)",
        "models": results, "baselines": baselines,
        "conformal": {"nominal": 0.90, "qhat_log": round(qhat, 4),
                      "test_coverage_90": round(coverage, 4),
                      "test_coverage_80_interval": round(coverage80, 4)},
        "plan_test_budget_inr": budget,
        "plan_model_ranked": plan_model, "plan_most_followed": plan_followers,
        "categories": categories, "global_mean_log_engagement": gmean,
    }
    json.dump(metrics, open(METRICS_OUT, "w"), indent=2)
    exported = export_gb(model)
    exported.update({"feature_names": FEATURE_NAMES + [f"category:{c}" for c in categories],
                     "categories": categories, "global_mean_log_engagement": gmean,
                     "conformal_qhat_log": qhat, "target": metrics["target"],
                     "trained_on_posts": len(train), "metrics": results["gradient_boosting"]})
    os.makedirs(os.path.dirname(MODEL_OUT), exist_ok=True)
    json.dump(exported, open(MODEL_OUT, "w"))
    print(json.dumps(metrics, indent=2))
    print("model bytes", os.path.getsize(MODEL_OUT))

if __name__ == "__main__":
    main()
