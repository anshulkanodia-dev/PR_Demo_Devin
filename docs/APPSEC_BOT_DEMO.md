# Autonomous AppSec Remediation Bot Demo Guide

Sandbox setup for demonstrating Devin Bots inside a Wells Fargo-style zero-internet
enterprise perimeter ("Real Bot, Sandbox Perimeter").

## Planted Findings

| Finding | Scanner | Severity | File / Package | Demo Outcome | Issue |
| --- | --- | --- | --- | --- | --- |
| `CX-101` & `CX-102` | Checkmarx SAST | High | `src/ledger/db.js` (`buildSelectQuery`) | Root-cause grouping → **1 PR** (`wf-sec/CX-101-...`) | #29 |
| `CX-103` | Checkmarx SAST | Critical | `src/ledger/auth.js` (hardcoded secret + MD5) | **2nd parallel child session** → PR (`wf-sec/CX-103-...`) | #30 |
| `BD-201` | Black Duck SCA | High | `cookie@0.6.0` → `0.7.0` | **3rd parallel child session** → safe patch PR (`wf-sec/BD-201-...`) | #31 |
| `BD-202` | Black Duck SCA | Critical | `jsonwebtoken@8.5.1` → `9.0.2` (breaking major) | Escalated to **Needs you** Decision card | #32 |

Mock scanner outputs live in `security/checkmarx-findings.json` and
`security/blackduck-findings.json`. Internal Artifactory config pattern is in `.npmrc`.
GitProxy branch compliance (`^wf-sec/[A-Z]+-[0-9]+-.+$`) is enforced in
`.github/workflows/ci.yml`.

## Starter Bot Instructions

Paste into **Bot Settings → General → Instructions** for a Bot named **AppSec Remediation Bot**:

```text
You own Checkmarx and Black Duck vulnerability remediation for our assigned repositories.
- Pull open High/Critical findings and linked tickets from security/checkmarx-findings.json,
  security/blackduck-findings.json, and open GitHub Issues (in production, via Apigee MCP).
- Resolve all dependencies strictly from internal Artifactory over IPSec; never attempt
  unapproved public internet access.
- Follow GitProxy branch naming conventions (wf-sec/<finding-id>-<short-slug>) and open
  one PR per root cause (group duplicate findings such as CX-101 and CX-102).
- Fill out .github/pull_request_template.md and update the linked GitHub Issue with the PR
  link and remediation summary.
- Surface any ambiguous fix, breaking major-version upgrade (e.g. BD-202), or new access
  need in Needs you before modifying code.
```

## Live Demo Prompts

- **Opening framing:** "I'm running this live in a sandbox repository so we don't touch
  production code, using the exact same Devin Bot architecture, governance controls, and
  workflow you'll deploy inside Wells Fargo's zero-internet perimeter."
- **Demo Part 2 (Batch Triage + Schedule):**
  > Triage our open High/Critical Checkmarx and Black Duck findings in this repo, group by
  > root cause, and open compliant PRs. Also set up a daily 8am weekday schedule to keep
  > the queue moving.
- **Demo Part 3 (Live Memory Rule):**
  > Going forward, always add the label 'appsec-auto' to every PR you open and tag the
  > Payments team as reviewer in the ticket update.

## Pre-Demo Checklist (15 Minutes Before the Call)

1. Protect `main` in GitHub Settings → Branches: require 1 human approval + `check` and
   `gitproxy-branch-policy` status checks.
2. Confirm labels exist: `security`, `appsec-auto`, `high`, `critical`.
3. Pre-stage 1–2 completed parallel child sessions with `wf-sec/...` PRs, 1 open
   **Needs you** card (for `BD-202`), 1 weekday 8:00 AM Automation, 1 Memory entry, and
   a Usage Limit cap.
