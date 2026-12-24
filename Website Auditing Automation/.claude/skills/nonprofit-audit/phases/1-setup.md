# Phase 1: Set up

1. **Confirm the scope with the user.** Ask for:
   - the website address;
   - **permission:** did the organization ask for or agree to this audit? Yes or no. Most audits are practice audits on sites found online, so the answer is usually "no". See [../references/safety.md](../references/safety.md), "Practice audits";
   - which services the organization offers (donations, volunteering, getting help, events, contact or newsletters).

   The audit mode is "Public pages only" unless the user gives private access.
2. **Prepare the tool.** In the skill's `tools/` folder:
   - If `node_modules/` is missing, run `npm install` (needs Node.js 18 or later).
   - Run `node safe-browser.js selftest`. Continue only on `SAFETY LOCK OK`.
   - If `squirrel --version` fails, ask the user before installing it: `npm install -g squirrelscan`. If they decline, `collect` skips the scanner and logs it.
3. **Create the audit folder** `audits/<host>-<YYYY-MM-DD>/`. Copy in `test-log.csv`, `journeys.csv` and `findings.csv` from `templates/`. Create `audit-state.md` with these headings. The `checklist` command reads the first three, so keep their layout exactly:
   - `## Site and scope`: a line `Website: <address>`, a line `Permission: yes` or `Permission: no (practice audit)`, the mode, and the services as indented lines such as `  - Donations: Yes` or `  - Events: No`;
   - `## Key pages`: a table starting on the line right after the heading (no blank line between), one row per key page with its address and how you found it;
   - `## Phase`;
   - `## Platform clues`;
   - `## Page types` (filled in phase 2);
   - `## Open questions`.
4. **Find the key pages.** Run `page <homepage> --out <audit folder>`, then `inventory <homepage> --out <audit folder>`. If its output has `sitemapsFailed`, run `inventory` again; if it still fails, note it in Open questions. Read the page types in `data/inventory.json` before choosing: sitemaps named for events, donations or volunteering often hold pages the menu does not show. From `menuLinks`, `menuTargets`, `links` and the page types, choose one page for each of these:
   - home
   - donate (may be on another site)
   - volunteer
   - programs or get-help
   - events (prefer a calendar)
   - contact
   - about
   - news

   A contact page has a contact form only if one of its `forms` has `messageBox` true; a form with only names and an email is a newsletter sign-up.

   Also list every page the main menu links to. Run `page` on any key page you need to look at to find the next three items.
5. **Find what phase 2 needs beyond the key pages:**
   - **Outside forms:** forms that live on another site, such as donation, tickets, volunteer application or help referral (links to Microsoft Forms, Google Forms, Jotform, Zeffy, Eventbrite and similar). Forms embedded in a frame on a key page (`frames` and `donate.inFrames` in the `page` data) are added automatically in phase 2; list only linked ones.
   - **Event pages:** up to 5 pages for single events that a visitor opens from the events list. Leave out sponsor and thank-you pages.
   - **Site search:** read `search` in the home page data. `resultsUrl` is the results address with `{term}`; use it as `searchUrl`. If `box` is true but `resultsUrl` is null (a search run by a script, common on Wix and Google Sites), or only `searchButton` is true, set `searchUrl` to null and note in Open questions that a person checks search. Choose 4 search terms: a program name, a common word, a misspelling and nonsense text.
6. **Write `key-pages.json`** in the audit folder. `collect` reads it. Use `null` for a key page that does not exist, and empty lists when there is nothing:

   ```json
   {
     "site": "https://example.org",
     "permission": "no",
     "keyPages": {
       "home": "https://example.org/",
       "donate": "https://example.org/donate/",
       "volunteer": "https://example.org/volunteer/",
       "programs": "https://example.org/programs/",
       "events": "https://example.org/events/",
       "contact": "https://example.org/contact/",
       "about": "https://example.org/about/",
       "news": null
     },
     "menuPages": ["https://example.org/about/", "https://example.org/team/"],
     "outsideForms": [{ "name": "donation", "url": "https://www.zeffy.com/en-US/donation-form/..." }],
     "eventPages": ["https://example.org/events/spring-fair/"],
     "searchUrl": "https://example.org/?s={term}",
     "searchTerms": ["food pantry", "help", "volunter", "xqzv"]
   }
   ```

   `site` is the address the site starts at. For a free Wix site that includes its path, such as `https://name.wixsite.com/site`. `searchUrl` is `null` when there is no search box; `{term}` marks where each term goes.
7. **Record platform clues** from `platformClues` (builder, theme, plugins) as *unverified*.

**Done when:**
- `audit-state.md` shows `SAFETY LOCK OK` with today's date and the Permission line;
- the three CSVs are in the audit folder;
- `key-pages.json` has every key page as an address or `null`, and the menu-page list;
- Phase is set to 2.
