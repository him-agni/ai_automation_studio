# Drafting rules (the 43 AI draft tests)

A draft is your best judgment from saved evidence. A person approves or changes it in the review.

1. **Judge only from the evidence.** Use the test's "Do this" and "Good result" in checklist.md and the evidence the audit folder holds (`data/*.json`, screenshots, `scanner_llm.txt`). Leave the organization's reputation and your own knowledge of it out. When the evidence is thin, say so and lower the confidence.
2. **Choose a result and score** as in scoring.md:
   - If a service is advertised but cannot be used, the result is **Issue**, not Not applicable.
   - When the safety lock stopped the evidence (for example a blocked calendar filter), the result is **Not verified**, with a Volunteer check.
3. **Write the reason** in plain English, in 350 characters or fewer. Say what you saw and on which page. Start inferences with "Likely:" or "Possible:". In the test log it goes in Notes as "AI draft: <reason>".
4. **Cite evidence:** at least one screenshot file name, or a data file, for example `data/contact_us-forms-desktop.json`.
5. **Confidence:** high (clear from the evidence), medium (some judgment), low (thin evidence). Put it at the start of the Volunteer check, for example "(medium) …".
6. **Volunteer check:** one safe action of under 2 minutes that would confirm or overturn the draft. It is required for every Issue, Not verified, Needs review and non-high-confidence draft. Never ask the volunteer to submit, pay or sign up.
7. **Privacy:**
   - No names, email addresses, phone numbers or user names: write `[removed]`.
   - Describe the organization's contact details rather than copying them.
   - For privacy, consent or child-data issues, add "Organization review needed".
   - Never say compliant or non-compliant.
8. **Look at screenshots for visual tests** (C54a, C35b), opening at least the desktop and phone screenshots of each key page. Describe the effect on visitors, not your taste.
9. **Forms on another site** (Microsoft Forms, Google Forms, Jotform, Zeffy, Eventbrite): use `firstscreen` only, never `forms`. Judge what the first screen shows: does it open, is it the right organization, is it closed ("not accepting responses")? Give the typing, keyboard and phone tests to the volunteer. A closed form that the site still links to is an **Issue**.
10. **Look at forms carefully.** In `forms` output:
   - `invalidEmail.messages` empty with `browserMarksInvalid: true` means no visible message;
   - `label` empty with only a `placeholder` means no programmatic label;
   - a field whose label asks for an upload but whose type is `text` is a mismatch.
