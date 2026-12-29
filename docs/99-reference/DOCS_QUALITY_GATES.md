# Documentation Quality Gates

> Author: Praveen Kumar Jayswal. Purpose: keep the CreatorX docs vault accurate, navigable and safe to publish.

## Adapted model

CreatorX adapts the Diataxis idea - separate learning, task, reference and explanation - to this repository:

| Need | Start in | Rule |
|---|---|---|
| Learn the product | `01-getting-started/` | Show the shortest successful path first. |
| Complete a task | role and operations folders | State prerequisites, steps, result and recovery. |
| Look up a fact | `99-reference/` and API folders | Prefer tables, exact names and source paths. |
| Understand a decision | architecture and decision records | Record context, alternatives, consequence and date. |

## Evidence standard

- Label claims **Verified** (checked in code or by a command), **Inferred** (reasoned from evidence) or **Unknown** (not yet checked).
- Name the source file, route, command or commit for operational claims.
- Date time-sensitive claims and re-check them when the linked code changes.
- A short page is acceptable only when it still gives purpose, evidence and the next useful link; never pad a stub to look complete.

## Safety standard

- Never commit passwords, tokens, API keys, private keys, session cookies or real customer data.
- Login documents may name roles, routes and recovery flows, but never credential values.
- Use placeholders such as `<your-api-key>` and point readers to the approved secret store or environment variable.
- Treat a suspected secret as compromised: revoke or rotate it, then remove it from history following the security process.

## Link and navigation standard

- Every document must be reachable from `docs/README.md` (see the complete vault index there).
- Prefer relative links so the vault works on GitHub, in Codespaces and offline.
- Link text must describe the destination; avoid bare URLs in prose except for canonical external sources.
- Renaming a file requires updating the index and every inbound link in the same commit.

## Verification gate

Run before committing documentation changes:

```bash
python3 docs/tools/check_docs.py
git diff --check
```

The checker verifies local Markdown links, scans for common secret patterns, and fails if a password assignment appears in the login document. It does not replace human review of accuracy, tone or accessibility.

## Writing standard

- Lead with the reader outcome, then detail.
- Use plain language, short headings and one idea per paragraph.
- Give commands exactly as run, with the expected result.
- Describe images and diagrams in text so the meaning survives without rendering.
