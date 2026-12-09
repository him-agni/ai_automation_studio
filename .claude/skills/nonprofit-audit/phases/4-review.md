# Phase 4: Person review (optional)

A person checks the AI and tool results. It takes about 30 to 40 minutes. It is optional, but without it nothing in the report is Confirmed: every problem stays "Needs checking" and the fix guide gives checks only, no fix steps.

## Ask first
Tell the user the review-checklist.md is ready and ask:
- **Review now:** go to "Hand over" below.
- **Skip the review:** write "Review: skipped (<date>)" in `audit-state.md`, set Phase to 5 and go to [5-report.md](5-report.md). `reviewer_notes.md` is not written.

## Hand over (then stop)
Tell the user, in plain words:
1. Open `review-checklist.md` in the audit folder. Screenshots are in `evidence/`, and each item names its file.
2. For each item, mark **Agree**, **Change** (with the new result, score and what you saw) or **Not sure**. Tick "live page" if you also opened the real page.
3. Do the phone checks on your own phone. Stop before any Submit, Donate, Pay, Register or Subscribe button, and use fake details only.
4. The shortest useful path: key pages (R-01), then the problems (section 2), then the phone checks (section 3). Section 4 is a skim. Blank items stay "not reviewed".
5. Write your initials at the top, save the file, and come back and say "review done". You can also answer here in chat, item by item.

Set Phase to `4 (waiting for review)` and stop.

## Apply the decisions (when the reviewer returns)
Follow "Applying decisions" in [../references/review-format.md](../references/review-format.md):
- Update `test-log.csv`, `findings.csv` and `journeys.csv`.
- Write `reviewer_notes.md`, one line per decision.
- Read back any change whose result is Issue but whose note is empty, and ask the reviewer what they saw. A problem description must come from the person, never from a tool message.

**Done when:**
- every review item has a decision or "not reviewed";
- `reviewer_notes.md` has a line for each decision;
- Phase is set to 5.
