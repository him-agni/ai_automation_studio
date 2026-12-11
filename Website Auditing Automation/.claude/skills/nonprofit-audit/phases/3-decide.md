# Phase 3: Decide and draft

Fill `test-log.csv` (one row per test, already in order), then `findings.csv` and `journeys.csv`, then write `review-checklist.md`. Read [../references/checklist.md](../references/checklist.md) for each test's Who, evidence and good result.

**Start with the digest.** From the audit folder run `node <skill>/tools/digest.js .` It prints, for each Tool test, the measured facts its rule in scoring.md needs, plus the page facts AI drafts need. `digest.js . text home-page-desktop` prints a page's visible text with emails and phone numbers masked. Open single data files only when the digest is not enough.

## Test log, by Who
- **Tool:** apply the test's rule in [../references/scoring.md](../references/scoring.md). Write:
  - Result and score;
  - Page address;
  - Device and browser (with "(simulated)");
  - Date;
  - Evidence (file names from `evidence/` or `data/`);
  - Notes: the measured facts, in one or two sentences;
  - Checked by: `Tool`.

  If the command failed, write `Tool error` with no score.
- **AI draft:** follow [../references/drafting-rules.md](../references/drafting-rules.md). Write:
  - Result: `Needs review`;
  - AI draft result and AI draft score: your draft;
  - Notes: "AI draft: " plus your reason;
  - Volunteer check: a short, safe check;
  - Evidence;
  - Checked by: `AI draft`.
- **AI draft you could not judge** (the evidence is behind the safety lock, such as questions on an outside form after "Start now", or an RSVP form): treat it like a Volunteer row below. Keep `Not verified` in AI draft result so the review shows it was attempted.
- **Volunteer:** Result `Not verified`; Notes "Volunteer check in review"; Volunteer check with exact, safe steps (stop before any final button); Checked by `Volunteer (pending)`.
- **Private and Screen reader:** Result `Not verified`; Notes with the reason (for example "Needs private access: Search Console"); Checked by `Not automated`.

## Findings
For every Tool Issue and every AI draft Issue, add one row to `findings.csv`:
- Test ID;
- Problem: what was seen and where, with personal data written as `[removed]`;
- Severity from the score (1 Critical, 2 Major, 3 Moderate, 4 Minor);
- Verification: `Candidate`;
- Page, device, evidence;
- Type: `Observed problem`;
- Checked by: `Tool` or `AI draft`.

Number rows from 5 upward in the Row column.

## Journeys
Fill a journey only when the evidence shows the step before the final button was reached. For example, `forms` reached Submit on the volunteer form; event pages showed full details. Answer `Yes`, with the page, device, date, where you stopped, evidence and Checked by `Tool`. Otherwise answer `Not verified` and leave it for the volunteer.

## Review checklist
Run `node safe-browser.js checklist --out <audit folder>` from `tools/`. It reads the three CSVs and audit-state.md, then:
- checks the files against the rules below and prints every problem it finds;
- writes `review-checklist.md` in the format of [../references/review-format.md](../references/review-format.md): key pages, then problems (most serious first), then person checks and unfinished journeys, then Passes and Not applicable rows.

A Tool row goes into the person-check section when its Volunteer check is filled in (for example C30b when Escape does not close the menu, or C37a after a Tool error). Fix each printed problem in the CSVs and run the command again.

**Done when:**
- the command prints `"problems": "none"`, which means:
  - every test in the template has a row with a Result and an allowed Checked by;
  - every row passes the row rules in scoring.md;
  - every AI draft and person check has a Volunteer check;
  - every Issue has a findings row;
  - every evidence file exists;
  - no email address or phone number appears;
- Phase is set to 4.
