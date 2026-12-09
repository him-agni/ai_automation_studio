# Phase 5: Report

Run [../references/report-prompt.md](../references/report-prompt.md) as your instructions, with these inputs:

| Prompt input | Fill with |
|---|---|
| `<site_context>` | Website, scope, services offered and platform clues from `audit-state.md`; goals "not provided" unless the user gave them |
| `<audit_results>` | An Intake block (site, auditor "AI-assisted audit; reviewed by [initials]" or "AI-assisted audit; not reviewed by a person", date, mode, permission "yes" or "no (practice audit)"), then `test-log.csv`, `journeys.csv` and `findings.csv` as CSV blocks. |
| `<scanner_results>` | `scanner_llm.txt`, or "none" |
| `<reviewer_notes>` | the N lines from `reviewer_notes.md`, or "none" if the review was skipped |
| `<review_decisions>` / `<previous_report>` | "none", unless this is a second run |

Write the report to `report.md` in the audit folder. For a practice audit (Permission: no), the first line of `report.md` is: "Practice audit: the organization did not ask for this audit. Keep this report private."

## Check it before showing it
Work through [../references/qa.md](../references/qa.md), "Report", and fix every failure. Then tell the user:
- the top fixes;
- the counts;
- any QA item you could not satisfy.

For an independent check, the user can paste the same inputs and the prompt into a new Claude chat and compare.

**Done when** `report.md` exists, every Report QA item passes or is explained to the user, and Phase is set to `done` (or 6 if a fix guide was requested).
