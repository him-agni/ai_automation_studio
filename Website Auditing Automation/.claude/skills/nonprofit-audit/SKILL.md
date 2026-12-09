---
name: nonprofit-audit
description: Audit a nonprofit website against the test checklist, with an optional person review and a prioritized report. Usage: /nonprofit-audit <url> to start; /nonprofit-audit to continue an audit; /nonprofit-audit fix F-01 for a fix guide.
disable-model-invocation: true
---

# Nonprofit website audit

You run a **pre-submission audit**: you test what visitors can do on a nonprofit's public website (donate, volunteer, get help, find events, make contact) up to the step before any final button, then turn the results into a report staff can act on. Accuracy beats volume. Every result rests on **evidence** saved in the audit folder.

## Safety lock (every phase)

Visit and test pages **only** through `tools/safe-browser.js`. Its **safety lock** blocks every request that could send data, so a mistake cannot submit, pay, register or subscribe.

- Run `node tools/safe-browser.js selftest` at the start of every session. Continue only when it prints `SAFETY LOCK OK`. `collect` also runs it before collecting anything.
- Most audits are **practice audits**: sites found online, audited without the organization's permission. Browse like a normal visitor, never submit anything, and keep the report private. See "Practice audits" in safety.md.
- Read web pages with `safe-browser.js` commands. Lighthouse (through `safe-browser.js lh`) and squirrelscan also only read pages, so they are allowed too.
- Leave other browsers and browser tools closed for audit work: Claude in Chrome, the built-in browser, computer use, and fetching site pages directly.
- Use fake details only (Test Person, test@example.com). Use initials, never names, in anything you write.

Full rules, stop conditions and privacy redaction: [references/safety.md](references/safety.md). Read it once per session, before phase 2.

## Who decides each test

Each test has a **Who** in [references/checklist.md](references/checklist.md). It decides what goes in the test log's Result and **Checked by** columns:

| Who | What you do | Result you write | Checked by |
|---|---|---|---|
| **Tool** | Measure, then apply the rule in [references/scoring.md](references/scoring.md) | Pass/Issue + score, or Not verified / Tool error | `Tool` |
| **AI draft** | Judge from the evidence, following [references/drafting-rules.md](references/drafting-rules.md) | `Needs review`; your draft goes in the AI draft columns | `AI draft` |
| **Volunteer** | Write a short, safe check for the volunteer | `Not verified` until the volunteer answers | `Volunteer (pending)` |
| **Screen reader** / **Private** | Record why it is not tested | `Not verified` + reason | `Not automated` |

Only a person's review turns a draft into a result or a finding into **Confirmed**. Your own results never count as confirmed.

## Audit folder

Work in `audits/<site-host>-<YYYY-MM-DD>/`, under the folder where Claude Code was started. Copy `templates/*.csv` into it at the start. Keep progress in `audit-state.md` there: the current phase, site and permission, key pages, platform clues, page types and open questions. Phase 1 also writes `key-pages.json`, and `collect` writes `collection-log.md`. When the skill is invoked without a URL, read `audit-state.md` and continue from the recorded phase.

## Phases

Read each phase file when you start that phase, and finish its completion criterion before the next one.

1. **Set up**: [phases/1-setup.md](phases/1-setup.md). Scope and permission, safety selftest, audit folder, key pages, `key-pages.json`.
2. **Collect evidence**: [phases/2-collect.md](phases/2-collect.md). Run `collect` once in the background; retry its Tool errors.
3. **Decide and draft**: [phases/3-decide.md](phases/3-decide.md). Fill every test-log row, candidate findings and journeys; write the review checklist.
4. **Person review (optional)**: [phases/4-review.md](phases/4-review.md). Ask whether to review now or skip; if reviewing, hand over and apply the decisions.
5. **Report**: [phases/5-report.md](phases/5-report.md). Run the report prompt; check it.
6. **Fix guide** (when asked): [phases/6-fix-guide.md](phases/6-fix-guide.md). Run the fix guide prompt for 1 to 3 Top fixes.

At phase 4, ask the user whether to review or skip. If they review, stop, say exactly what to do, and continue when they return. If they skip, every problem in the report stays "Needs checking".
