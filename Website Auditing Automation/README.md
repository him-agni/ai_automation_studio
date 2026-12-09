# Nonprofit website audit

A Claude Code skill that audits a nonprofit's public website. Its tests cover donating, volunteering, getting help, events, contact, accessibility, speed, search, privacy, security, content and software upkeep. It goes up to the step before every final button and **never submits, pays, signs up or sends anything**. It ends with a short report of the 3 to 5 most important fixes.

## Safety first
- Every page visit goes through `safe-browser.js`, whose safety lock blocks any request that could send data and refuses risky clicks and keys. Its self-test must print `SAFETY LOCK OK`; the skill runs it every session and before collecting.
- Most audits are **practice audits**: sites found online, audited without the organization's permission. The audit only reads public pages, like a normal visitor. The report stays on your computer.
- Use fake details only. Never press Submit, Donate, Pay, Register, Subscribe or Send, even during the review.

Details: [safety.md](.claude/skills/nonprofit-audit/references/safety.md).

## Set up (Windows, first time)
1. Install:
   - [Node.js](https://nodejs.org) (the LTS version);
   - [Google Chrome](https://www.google.com/chrome/);
   - [Git for Windows](https://git-scm.com/download/win) (Claude Code on Windows needs it too);
   - Claude Code (see Anthropic's Claude Code documentation).

   Microsoft Edge comes with Windows.
2. Get the project (ask the project owner for access to the private repository):
   ```
   git clone https://github.com/him-agni/ai_automation_studio.git
   ```
   The audit is in the `Website Auditing Automation` folder of the repository. That folder is the **audit folder** used below.
3. Open **Git Bash** in the audit folder, then run:
   ```
   cd .claude/skills/nonprofit-audit/tools
   npm install
   npx playwright install firefox
   node safe-browser.js selftest
   ```
   The last line must be `SAFETY LOCK OK`. If it is not, stop and tell the project owner.
4. Optional:
   - `npm install -g squirrelscan` adds a site-wide scanner;
   - a free Google API key for PageSpeed Insights, saved with `setx PSI_API_KEY "<your key>"` (then open a new terminal), gives real-visitor speed data.

**Updates:** run `git pull`, then `npm install` in the tools folder.

## Run an audit
1. Open Claude Code in the `Website Auditing Automation` folder, not the repository's top folder: the audit skill and its settings live here.
2. Type `/nonprofit-audit https://example.org`.

| Phase | What happens | Your time |
|---|---|---|
| 1. Set up | Safety self-test, finds the key pages, writes `key-pages.json` | Answer 3 questions: address, permission, services |
| 2. Collect | One `collect` command: screenshots, accessibility, speed, links, forms (fake data only), page-type sample, software versions | None (about 20 min for a small site, about an hour for a large one) |
| 3. Decide | Tool results, AI drafts, findings, review checklist | None |
| 4. Review (optional) | You or a volunteer agree or change each finding in `review-checklist.md` | About 30 to 40 min, or skip |
| 5. Report | `report.md`: top fixes, other items, what was not tested | Read it |
| 6. Fix guide (optional) | `/nonprofit-audit fix F-01`: step-by-step fix with official sources | Answer site questions |

Each audit lives in `audits/<site>-<date>/`. Type `/nonprofit-audit` with no address to continue where it stopped.

If you skip the review, nothing in the report is "Confirmed": every problem is marked "Needs checking", and the fix guide gives checks, not fix steps.

## What to share
- Share only `report.md` (and `fix-guide.md`). A practice audit's report is not sent to anyone unless the project owner decides to.
- Never share or commit the audit folder: its screenshots can show personal data. `.gitignore` keeps `audits/` out of git.

## What's where
```
.claude/settings.json   lets the audit's commands run without a permission prompt each time
.claude/skills/nonprofit-audit/
  SKILL.md        the workflow
  phases/         one file per phase
  references/     the tests (checklist.md), scoring, safety, drafting rules, review format, report and fix-guide prompts, QA
  templates/      empty test-log, journeys and findings CSVs (one test-log row per test)
  tools/          safe-browser.js (the only code), including the collect command
PLAN.md           what was built and why
```

## Known limits
- PageSpeed real-visitor data runs out of quota without `PSI_API_KEY`.
- Some cookie banners (such as Usercentrics) are not detected; the AI judges them from screenshots.
- Zeffy and some other forms show a robot check to automated visitors. Without the organization's permission, that form goes to a person check.
- Wix sites sometimes answer 429 (too many requests); `collect` waits a minute and tries once more.
- Software versions are read from the page code, so they are usually, not always, the installed versions. This is not a security review.
- Reading level is an estimate, for English text only.
- About 20 tests need a real phone, a screen reader or private access, so they stay "Not verified" unless a person does them.
