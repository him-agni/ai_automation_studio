# Review checklist and applying decisions

## The checklist file (`review-checklist.md`)
Write it for a non-technical volunteer. Plain words, one item per heading, the most serious first. Start with:

```
# Review: <site>   Reviewer initials: ____   Date: ____
Safety: never click Submit, Donate, Pay, Register, Subscribe or Send; never press Enter in a form; fake details only.
For each item, fill in "Decision" with Agree, Change or Not sure. If you Change, give the new result and score and say what you saw.
```

Then four sections, numbering items R-01, R-02 and so on across the whole file:

**1. Key pages:** a table of the key pages, then:
`Decision: All correct / Some wrong   What is wrong:`

**2. Problems found** (Tool Issues and AI draft Issues):
```
### R-03 · C45c Data, consent and privacy · AI draft (high) · Issue 2
Found: <reason>
Good result: <from checklist.md>
Screenshot: evidence/<file>.png   Page: <url>
Look at: <volunteer check>
Decision: ______   (Agree / Change / Not sure)
If Change, new result and score: ______   I also checked the live page: yes / no
What I saw: ______
```

**3. Checks only a person can do** (Volunteer tests, a Tool error with a volunteer check, unfinished journeys). Same layout, but with `Do this:` instead of `Look at:`, and:
`Result: ______ (Pass / Issue / Not applicable / Not verified)   Score: __   Device: my own phone   What I saw: ______`

For journeys:
`Reached the step before the final button? Yes / Blocked / Not verified / Not applicable   Where I stopped: ______   Note (required if Blocked or Not applicable): ______`

**4. Passes and "does not apply"** (AI draft Pass and Not applicable): one line each, `R-xx · ID · result · reason · Decision: Agree / Change`. End with:
`I skimmed this section and agree with every row I did not change: yes / no`

## Applying decisions
For each item, read the decision. Blank means "not reviewed".

| Decision | Test log | Findings |
|---|---|---|
| Agree (Tool or AI draft Issue) | Result and score = the Tool or draft result | Verification `Confirmed`, details filled (below) |
| Agree (AI draft Pass or Not applicable) | Result = draft result and score | none |
| Change to Issue | Result = new result and score; Notes start with the volunteer's note | `Confirmed`. If there was no finding, add one whose Problem is "Reviewer saw: <note>". |
| Change to Pass or Not applicable | New result | Existing finding becomes `False alarm` |
| Not sure / blank | Unchanged (stays Needs review or Not verified) | Unchanged (`Candidate`) |
| Person check answered | Result and score; Device "Volunteer's own phone (real device)"; Date; Evidence "Volunteer check, <date>" | Issue: new `Confirmed` finding, "Reviewer saw: <note>" |

- **Test log:** Checked by = `Person review (<initials>, <date>): agreed with <Tool/AI draft>` or `…: changed from <old result>`. Notes start "Reviewed by [<initials>] on <date>: <note>."
- **Confirmed findings, details** (fill every field):
  - Priority from severity (scoring.md);
  - Why it matters: "Affects visitors in the <area> area: expected '<good result>'";
  - How to fix: "To be decided. The report suggests a fix; check it before acting.";
  - Owner: "To be decided";
  - Effort: "Unknown";
  - Depends on: "None known";
  - How to retest: "Repeat test <ID> as checklist.md describes, on the same page and nearby pages.";
  - Retest result: "Not retested";
  - Checked by: `Person review (<initials>, <date>)`.
- **Journeys:** answer, page, device, date, where stopped, note; Checked by `Person review (<initials>, <date>)`.
- **A change to Issue with no "What I saw":** ask the volunteer before writing anything. Never use a tool or draft message as the person's description.

## reviewer_notes.md
One line per decision, numbered N1, N2 and so on, in exactly this form. The report prompt and the QA check read it:

```
N1: Person [AB] checked C25b (Menus and links) on <page> on <date> (<how>): agreed with the Tool result Issue 2.
N2: Person [AB] checked C11a (Find help) on <page> on <date> (<how>): changed it to Pass 4. Note: <note>
N3: Person [AB] checked the Donations journey on <date>: Yes, stopped at <button>.
N4: C38a (Page loading tests): reviewer [AB] was not sure on <date>.
```

`<how>` is one of:
- `on the live page and the saved screenshot`;
- `saved screenshot and evidence only, not the live page`;
- `<device>, live site` (for person checks).
