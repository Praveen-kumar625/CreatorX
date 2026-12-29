#!/usr/bin/env python3
"""Verify CreatorX docs: local links, common secret patterns, login safety."""
import os, re, sys, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
files = []
for dp, dn, fn in os.walk(os.path.join(ROOT, "docs")):
    dn[:] = [d for d in dn if d != "__pycache__"]
    files += [os.path.join(dp, f) for f in fn if f.endswith(".md")]
files.append(os.path.join(ROOT, "README.md"))
bad, links = [], 0
for p in files:
    text = open(p, encoding="utf-8", errors="ignore").read()
    for m in re.finditer(r"\]\(([^)]+)\)", text):
        u = m.group(1).strip().strip("<>").split()[0]
        if u.startswith(("http://", "https://", "mailto:", "#")):
            continue
        links += 1
        target = urllib.parse.unquote(u.split("#")[0])
        if target and not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(p), target))):
            bad.append(f"{os.path.relpath(p, ROOT)} -> {u}")
secret = re.compile(r"(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})")
hits = [os.path.relpath(p, ROOT) for p in files if secret.search(open(p, encoding="utf-8", errors="ignore").read())]
login = os.path.join(ROOT, "docs/01-getting-started/LOGIN_DETAILS.md")
pw = bool(re.search(r"(?im)^\s*(password|passwd|pwd)\s*[:=]\s*\S+", open(login, encoding="utf-8").read())) if os.path.exists(login) else False
print(f"files={len(files)} local_links={links} broken={len(bad)} secret_files={len(hits)} login_password_assignment={pw}")
for b in bad: print("BROKEN", b)
for h in hits: print("SECRET_PATTERN", h)
sys.exit(1 if (bad or hits or pw) else 0)
