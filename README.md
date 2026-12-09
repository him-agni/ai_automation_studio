# Nonprofit website audit

A Claude Code skill that audits a nonprofit's public website: 85 tests covering donating, volunteering, getting help, events, contact, accessibility, speed, search, privacy and security. It goes up to the step before every final button and never submits, pays, signs up or sends anything. It ends with a short report of the 3 to 5 most important fixes.

## Run it
1. Open Claude Code in this folder (`Website Auditing Automation`).
2. Type `/nonprofit-audit https://example.org`.

| Phase | What happens | Your time |
|---|---|---|
| 1. Set up | Safety self-test, finds the key pages | Answer 3 scope questions |
| 2. Collect | Screenshots, accessibility, speed, links, forms (fake data only) | None (about 20 to 40 min) |
| 3. Decide | Tool results, AI drafts, findings, review checklist | None |
| 4. Review (optional) | You or a volunteer agree or change each finding in `review-checklist.md` | About 30 to 40 min, or skip |
| 5. Report | `report.md`: top fixes, other items, what was not tested | Read it |
| 6. Fix guide (optional) | `/nonprofit-audit fix F-01`: step-by-step fix with official sources | Answer site questions |

Each audit lives in `audits/<site>-<date>/`. Type `/nonprofit-audit` with no address to continue where it stopped.

If you skip the review, nothing in the report is "Confirmed": every problem is marked "Needs checking", and the fix guide gives checks, not fix steps.

## Safety
Every page visit goes through `tools/safe-browser.js`, which blocks any request that could send data and refuses risky clicks and keys. `node safe-browser.js selftest` (in the skill's `tools/` folder) must print `SAFETY LOCK OK`; the skill runs it at the start of every session. Details: `.claude/skills/nonprofit-audit/references/safety.md`.

## What's where
```
.claude/skills/nonprofit-audit/
  SKILL.md        the workflow
  phases/         one file per phase
  references/     the 85 tests, scoring, safety, drafting rules, review format, report and fix-guide prompts, QA
  templates/      empty test-log, journeys and findings CSVs
  tools/          safe-browser.js (the only code)
```

## Needs
Node.js 18+, Google Chrome and Claude Code. First time only: `npm install` in `.claude/skills/nonprofit-audit/tools/`. Optional: `npm install -g squirrelscan` (site-wide scanner); a free Google API key as `PSI_API_KEY` (real-visitor speed).

## Known limits
- PageSpeed real-visitor data runs out of quota without `PSI_API_KEY`.
- Some cookie banners (such as Usercentrics) are not detected; the AI judges them from screenshots.
- Zeffy shows a robot check to a hidden browser; the skill asks before opening a visible one.
- Wix sites sometimes answer 429 (too many requests): wait a minute and rerun.
- About 20 tests need a real phone, a screen reader or private access, so they stay "Not verified" unless a person does them.
