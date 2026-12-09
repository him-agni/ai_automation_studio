# QA before showing a report or fix guide

Go through every line. Fix what fails; tell the user about anything you cannot fix.

## Report
- [ ] **Sections:** the 7 sections are present in the prompt's order, and sections 1 to 6 are about 2,000 words or fewer.
- [ ] **No score:** no overall score is calculated; Summary gives counts from the test log; any scanner score is labelled as the scanner's own.
- [ ] **Pre-submission sentence:** it appears word for word in Summary and in "What was and was not tested".
- [ ] **Top fixes:** 3 to 5 items (more only for Critical items), confirmed fixes before Needs checking items, and every Top fix has all its labels.
- [ ] **Confirmed fixes:** every one (F-xx) traces to a person's line in reviewer_notes.md that agreed with or changed the test to Issue. A Top fix confirmed only from a screenshot carries "Confirmed from a saved screenshot; check the live page before fixing."
- [ ] **Other items:** each Moderate-or-higher item appears once. Minor items appear only in the source log, with their ID as the result and "Minor:" first, and the stated count of Minor items matches.
- [ ] **Source log:** accounts for every finding, every Issue or Needs review row, every scanner error or warning rule, every not-checked scanner rule, and every reviewer note (N1…). Information-only scanner rules say "Not a problem (info only)".
- [ ] **Sources and URLs:** every source ID cited exists in the inputs, and every URL appears in the inputs.
- [ ] **Privacy and legal wording:** no names, emails, phone numbers or user names (including inside URLs); privacy, consent and child-data items say "Organization review needed"; nothing is called compliant or non-compliant.
- [ ] **Scanner advice:** nothing recommends the scanner's aggressive or penetration-test probes.

## Fix guide
- [ ] **Sections:** Start here, Questions and approvals, Work order and Sources are present, and every selected ID has its own section and a row in Work order.
- [ ] **Confirmed only:** only Confirmed items have steps that change the site. Needs checking items have safe checks only, ending with a review-decision line.
- [ ] **Sources:** every step has exactly one Basis label ([Official: S#], [Site evidence], [General check], [Unverified]), no [Unverified] step changes anything, and every [Official: S#] is in the Sources table with a URL, every source is cited, and each was opened and read.
- [ ] **Approvals:** every step that publishes, deletes, installs, disables or changes form handling, tracking, payments, permissions or domains carries "APPROVAL NEEDED" on that same step.
- [ ] **Each section** has Before you start (with "Check the problem" and saving the current state), Check the fix with "Pass if" lines, Undo, and a Completion record reading "Retest result: Not retested".
- [ ] **Safe and private:** no sentence tells the reader to click a final Submit, Donate, Pay, Register, Subscribe or Send button; no emails or phone numbers; `[removed]` stays as written; organization facts (policy text, consent wording, dates) are listed as decisions, not invented.
