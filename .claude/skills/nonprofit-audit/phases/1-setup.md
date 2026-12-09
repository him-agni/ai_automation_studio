# Phase 1: Set up

1. **Confirm the scope with the user.** Ask for:
   - the website address;
   - who asked for or approved the audit;
   - which services the organization offers (donations, volunteering, getting help, events, contact or newsletters).

   The audit mode is "Public pages only" unless the user gives private access.
2. **Prepare the tool.** In the skill's `tools/` folder:
   - If `node_modules/` is missing, run `npm install` (needs Node.js 18 or later).
   - Run `node safe-browser.js selftest`. Continue only on `SAFETY LOCK OK`.
   - If `squirrel --version` fails, ask the user before installing it: `npm install -g squirrelscan`. If they decline, skip the scanner and note it.
3. **Create the audit folder** `audits/<host>-<YYYY-MM-DD>/`. Copy in `test-log.csv`, `journeys.csv` and `findings.csv` from `templates/`. Create `audit-state.md` with these headings:
   - Phase
   - Site and scope
   - Key pages
   - Platform clues
   - Collection log
   - Open questions
4. **Find the key pages.** Run `page <homepage> --out <audit folder>`. From `menuLinks` and `links`, choose one page for each of these, and write it with how you found it:
   - home
   - donate (may be on another site)
   - volunteer
   - programs or get-help
   - events (prefer a calendar)
   - contact
   - about
   - news

   Also list every page the main menu links to; phase 2 checks each one.
5. **Record platform clues** from `platformClues` (builder, theme, plugins) as *unverified*.

**Done when:**
- `audit-state.md` shows `SAFETY LOCK OK` with today's date;
- the three CSVs are in the audit folder;
- every key page has a URL or "not found";
- the menu-page list is written;
- Phase is set to 2.
