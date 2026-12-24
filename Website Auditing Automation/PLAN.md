# Build plan: Website audit

**Goal:** you or a volunteer type `/nonprofit-audit <url>` in Claude Code on Windows. Scripts do the measuring in one step, Claude does the judging, a person can review, and the result is a report with the top fixes. Nothing is ever submitted.

**Sites:** we find nonprofit sites on Google and audit them without the organization's permission. So every request must look like a normal visitor reading pages, and no form is ever submitted anywhere.

## Where we are now
| Part | Status |
|---|---|
| Phases 1–6, tests, scoring, drafting rules | Done |
| `safe-browser.js` (safety lock, all measuring commands) | Done |
| Validator and review checklist | Done |
| Phase 2: Claude runs 19 commands one by one | Works, but done by hand |
| Coverage: key pages and menu pages only | To extend |
| Upkeep and content checks | Missing |
| Permission question, git repo, setup steps for volunteers | Missing |

## What to build
1. **Git repo:** private GitHub repo, with a `.gitignore` that keeps out `audits/`, `node_modules/`, `tools/evidence/` and `tools/data/`.
2. **`collect` command:** phase 1 saves Claude's page choices to `key-pages.json`. `collect` runs the self-test (and stops unless it prints `SAFETY LOCK OK`), then every phase 2 command through `safe-browser.js`, and writes the collection log.
3. **Page-type sampling, inside `collect`:** list pages from the sitemap and the menu (plus squirrelscan if installed), skip pages `robots.txt` asks tools to avoid, check one page per type, at most 15 types. The results feed existing tests C25b, C30a, C39a, C42a and C46b.
4. **Three new Tool tests:**

| ID | Test | Rule |
|---|---|---|
| C55a | Software up to date | Any old version: Issue 4. Up to date: Pass 5. Version unknown: Not verified. Wix and Squarespace: Not applicable (the platform updates itself). Add "This is not a security review." Errors caused by the software are scored in C39a. |
| C56a | Content is current | Copyright year older than last year, or no news post in 6 months: Issue 4. |
| C56b | Easy to read | Main text grade 9 or lower: Pass 5. Above 9, up to 12: Pass 4. Above 12: Issue 3. English only. |

5. **Safety and permission:**
   - Phase 1 asks "Permission from the organization: yes / no". No means a practice audit: the report stays in the audit folder.
   - The visible-browser retry for robot checks only with permission; otherwise the test goes to a person.
   - Both rules go in `references/safety.md`.
6. **Keep the docs in step:** add the new tests to `checklist.md`, `scoring.md` and `templates/test-log.csv`; the validator counts the template's rows; remove fixed test counts and guide-version wording everywhere; rewrite phases 1 and 2.
7. **Setup steps for Windows volunteers, in the README:** install Node, Chrome, Git for Windows and Claude Code; clone; `npm install`; self-test; run an audit; share the report only. Add a shared `.claude/settings.json` so the audit's commands don't ask for permission each time.
8. **Test:** pick 3 nonprofit sites from Google (one each on WordPress, Wix and Squarespace), run full practice audits, and check that each report passes QA.

## Not in this plan
The other agent's layout; n8n or Zapier; separate prioritizer and fixer agents; pull requests to a site's code; checking versions against a vulnerability database; a check for pages with very little text.

## Status (2026-12-09)
- Steps 1 to 7: built, committed and pushed.
- Step 8: `collect` ran on three practice sites: a free Wix site (19 min), a WordPress site (60 min) and a Squarespace site (13 min). Bugs it found were fixed: sampling addresses, webcal calendar links, http duplicates, Divi reading text, WordPress-bundled libraries.
- Full audit, phases 1 to 5, on the free Wix site: collect 9 min, test log passed the validator, report passed QA (review skipped). Fixed on the way: home link and http check on sites under a path, street addresses, the C56b grade gap, C38a with no Donate button, and how the report treats unreviewed AI drafts and tool passes.
- Still to do: full audits of the WordPress and Squarespace sites.
- Known: PageSpeed real-visitor data (C37a) hits the daily limit without `PSI_API_KEY`.

## Status (2026-12-10)
- Step 8 done as an eval: 10 full practice audits (Wix, WordPress, Squarespace, GoDaddy, Google Sites and a custom site), every report through QA. The list is `audits/_queue.md`, the cross-site summary `audits/_summary.md`.
- The tool stayed unchanged during the 10 runs. The 56 weaknesses found (W1-W56) are in `audits/_tool-eval.md`, each with its fix and the re-check on the site that exposed it.
- Fixes are in `tools/safe-browser.js` and a new `tools/digest.js` (phase 3 reads one digest instead of many data files); phases 1-3, `scoring.md` and `safety.md` (Known limits) are updated.
- Re-checks corrected 7 of the 10 reports; each correction is noted in that report's section 6.
- Still open: PageSpeed real-visitor data (C37a) needs `PSI_API_KEY`; robot checks and donation widgets stay person checks.

## Status (2026-12-23)
- Rehearsal: 2 more full practice audits with the final tool, on sites outside the eval set (a WordPress site and a Framer site). Both reports passed QA; review skipped.
- The tool stayed unchanged during the 2 runs. The 11 weaknesses found (R1-R11) are in `audits/_rehearsal-notes.md`, each fixed and re-checked on the site that exposed it.
- Fixes: `inventory` retries sitemaps and reports any it could not read; `menu` presses a small control, never the header; menu items that link to their own page are no longer flagged; `slow` says when the donation frame shows a robot check; the http check also makes a plain request and checks addresses the scanner flagged; unfinished-section wording, Framer, self-moving sliders and visible form fields are detected. Phases 1-2, `scoring.md`, `checklist.md` and `report-prompt.md` updated.
- Re-checks corrected both reports; each correction is noted in that report's section 6.
