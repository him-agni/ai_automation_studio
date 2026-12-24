# Nonprofit website audit

A Claude Code skill that checks a nonprofit's public website the way a visitor would use it, then writes a short report of the most important fixes.

You type one command. Scripts do the measuring, Claude judges the results, a person can review them, and the report lists the 3 to 5 fixes that matter most. The audit goes up to the step before every final button and **never submits, pays, signs up or sends anything**.

## What it checks
88 tests in 16 areas, listed in [checklist.md](.claude/skills/nonprofit-audit/references/checklist.md):

| Visitor tasks | Site quality |
|---|---|
| Donations | Phones and browsers |
| Volunteering | Accessibility |
| Getting help | Speed and loading |
| Events | Technical health |
| Contact and newsletters | Search and AI visibility |
| Navigation and search | Privacy and security |
| Mission, content and trust | Analytics and reporting |
| Visual review | Ownership and upkeep (software versions, current content, reading level) |

Each test has one owner, which decides how it is scored:
- **Tool:** a script measures and a fixed rule gives the score.
- **AI draft:** Claude judges from screenshots and page data. A draft stays "Needs review" until a person agrees.
- **Volunteer:** a short, safe check for a person, such as using a real phone.
- **Not automated:** needs a screen reader or private access. It is reported as not tested.

## Safety first
- Every page visit goes through `safe-browser.js`. Its safety lock blocks any request that could send data, and it refuses risky clicks and key presses.
  - Its self-test must print `SAFETY LOCK OK`.
  - The skill runs the self-test at the start of every session and before collecting.
- Most audits are **practice audits**: sites found online, audited without the organization's permission.
  - The audit only reads public pages, like a normal visitor.
  - The report stays on your computer.
  - If a form shows a robot check, a person checks it later. The tool does not try to get past it.
- Forms are filled with fake details only (Test Person, test@example.com).
  - The tool never presses Submit, Donate, Pay, Register, Subscribe or Send, even during the review.
- Names, emails and phone numbers never go into the results or the report. They are written as `[removed]`.

Details: [safety.md](.claude/skills/nonprofit-audit/references/safety.md).

## How it was tested
The tool was tested with full practice audits on **12 nonprofit websites** built with 7 kinds of platform:

| Round | Sites | Platforms | What came out of it |
|---|---|---|---|
| Eval (2026-12-10) | 10 | Wix (4), WordPress (2), Squarespace, GoDaddy, Google Sites, a custom-built site | 56 weaknesses found. Each was fixed or recorded as a known limit. Each fix was re-checked on the site that exposed it. |
| Rehearsal (2026-12-23) | 2 | WordPress, Framer | 11 weaknesses found, all fixed and re-checked. |

**How each round worked:**
1. The tool stayed unchanged during the runs, so every site was tested the same way.
2. Each weakness was logged with its evidence.
3. After the last site, the weaknesses were fixed.
4. Each fix was re-checked on the site that exposed it.
5. Where a re-check changed a result, the report was corrected, and the correction was noted in that report.
   - This happened in 7 of the 10 eval reports and in both rehearsal reports.

**What the tests showed:**
- **Safety:** the self-test printed `SAFETY LOCK OK` before every run and every re-check. Nothing was submitted, paid or subscribed on any site.
  - The lock also blocked a donation link that carried an email address, because it looked like a sign-up.
  - The personal-data check caught an email address quoted in a draft and blocked it until it was reworded.
- **Completion:** every audit finished all 5 phases. Every report passed the validator and the QA checks.
  - Collecting took 9 to 60 minutes per site, depending on the site's size.
- **Kinds of fixes:**
  - False alarms removed, for example a "keyboard trap" that was really a cookie panel holding focus.
  - Missed problems now caught, for example sliders that move by themselves, unfinished "will be placed here" text, and pages that stay on insecure http for anything other than a browser.
  - Clearer scoring rules for cases the first rules did not cover.
- **What the audits found:**

  | Problem | Sites with it among the top fixes (of the 10 eval sites) |
  |---|---|
  | Pages slow on phones (main content over 4 s, often over 10 s) | 8 |
  | Images, buttons or form fields with no text for screen readers, or low contrast | 7 |
  | Privacy: no policy, a template policy, tracking before consent, or children's details shown | 6 |
  | Giving broken, missing or hard to trust | 5 |
  | Contact details missing or hard to use | 5 |

The site names, reports and the full list of weaknesses stay private on the project owner's computer, because the organizations did not ask for these audits. [PLAN.md](PLAN.md) has the build history.

## Set up (Windows, first time)
1. Install these programs:
   - [Node.js](https://nodejs.org) (the LTS version)
   - [Google Chrome](https://www.google.com/chrome/)
   - [Git for Windows](https://git-scm.com/download/win), which Claude Code on Windows also needs
   - Claude Code (see Anthropic's Claude Code documentation)

   Microsoft Edge comes with Windows.
2. Get the project. Ask the project owner for access to the private repository, then run:
   ```
   git clone https://github.com/him-agni/ai_automation_studio.git
   ```
   The audit is in the repository's `Website Auditing Automation` folder. That folder is the **audit folder** used below.
3. Open **Git Bash** in the audit folder, then run:
   ```
   cd .claude/skills/nonprofit-audit/tools
   npm install
   npx playwright install firefox
   node safe-browser.js selftest
   ```
   The last line must be `SAFETY LOCK OK`. If it is not, stop and tell the project owner.
4. Optional extras:
   - **Site-wide scanner:** run `npm install -g squirrelscan`.
   - **Real-visitor speed data:** get a free Google API key for PageSpeed Insights. Save it with `setx PSI_API_KEY "<your key>"`, then open a new terminal.

**Updates:** run `git pull`, then run `npm install` in the tools folder.

## Run an audit
1. Open Claude Code in the audit folder (`Website Auditing Automation`), not the repository's top folder. The audit skill and its settings live in the audit folder.
2. Type `/nonprofit-audit https://example.org`.
3. Answer 3 questions:
   - Is this the right address?
   - Did the organization give permission? For a site you found online, answer **no**.
   - What services does it offer? You can let Claude find them from the site.

| Phase | What happens | Your time |
|---|---|---|
| 1. Set up | Runs the safety self-test, lists the site's pages from its sitemap and menu, picks the key pages (home, Donate, Volunteer, Contact and so on) | Answer the 3 questions |
| 2. Collect | One `collect` command takes screenshots on desktop, tablet and phone and checks accessibility, speed, a slow connection, links, menus, the keyboard, forms (fake data only), a sample of each page type, http to https, and software versions | None. About 15 to 20 minutes for a small site, up to an hour for a large one |
| 3. Decide | Scores the Tool tests, drafts the AI tests, writes the findings and a review checklist, then checks the results with a validator | None |
| 4. Review (optional) | You or a volunteer agree with or change each finding in `review-checklist.md` | About 30 to 40 minutes, or skip |
| 5. Report | Writes `report.md` and checks it against the QA rules | Read it |
| 6. Fix guide (optional) | `/nonprofit-audit fix F-01` writes step-by-step fix instructions with official sources | Answer a few questions about the site |

- Each audit is saved in its own folder, `audits/<site>-<date>/`.
- To continue where an audit stopped, type `/nonprofit-audit` with no address.
- If you skip the review, nothing in the report is "Confirmed". Every problem is marked "Needs checking", and the fix guide gives checks, not fix steps.

## What the report looks like
`report.md` is written for busy, non-technical staff: about 2,000 words (a 10-minute read) in 6 sections, plus an appendix.
1. **Summary:** the result counts, whether a person reviewed them, and the overall picture in a few sentences.
2. **Top fixes:** the 3 to 5 most important items in full. Each says what was seen, the evidence, why it matters, the solution, how to tell it is done, the effort and who should own it. An unreviewed item also says how to confirm it.
3. **Other items:** every other Critical, Major or Moderate item, one line each. Minor items are only counted here.
4. **Optional ideas:** improvements that are not problems.
5. **What was and was not tested:** pages, devices, and the checks left to a person.
6. **Audit data to fix:** notes on the audit itself, including any results corrected after a re-check.

The appendix is a source log. It links every item, including each Minor one, to its test result or scanner rule.

Severity has 4 levels: **Critical** (for example, a Donate button that leads nowhere), Major, Moderate and Minor. There is no overall score.

## What to share
- Share only `report.md`, and `fix-guide.md` if you made one.
- A practice audit's report is sent to no one unless the project owner decides to.
- Never share or commit an audit folder: its screenshots can show personal data. `.gitignore` keeps `audits/` out of git.

## What's where
```
.claude/settings.json   lets the audit's commands run without a permission prompt each time
.claude/skills/nonprofit-audit/
  SKILL.md        the workflow
  phases/         one file per phase (1 set up to 6 fix guide)
  references/     the tests (checklist.md), scoring rules, safety, drafting rules,
                  review format, report and fix-guide prompts, QA rules
  templates/      empty test-log, journeys and findings CSVs (one test-log row per test)
  tools/          safe-browser.js (all page visits and measuring, including collect)
                  digest.js (sums up the collected data for phase 3)
PLAN.md           what was built, why, and the test history
audits/           your audits (kept out of git)
```

## Known limits
- **Real-visitor speed data:** PageSpeed runs out of its shared daily quota without `PSI_API_KEY`.
- **Robot checks:** Zeffy and some other donation forms show a robot check to automated visitors.
  - Without the organization's permission, those forms go to a person check.
  - The slow-connection test says when this happens.
- **Too many requests:** some sites, often on Wix, answer 429 when visited too quickly. `collect` waits and tries once more.
- **Software versions:** they are read from the page code, so they are usually, but not always, the installed versions. This is not a security review.
- **Reading level:** it is an estimate, and works for English text only.
- **Person-only tests:** about 20 tests need a real phone, a screen reader or private access. They stay "Not verified" unless a person does them.
- **Two sources:** the site-wide scanner reads each page's code before its scripts run, and the test log reads it after. When they disagree, the report says which source saw what.
