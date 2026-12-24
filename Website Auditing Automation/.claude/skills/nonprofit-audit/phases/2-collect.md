# Phase 2: Collect evidence

One command collects all the evidence. From the skill's `tools/` folder:

```
node safe-browser.js collect --out <audit folder>
```

It takes about 20 minutes for a small site and about an hour for a large one, so run it **in the background** and wait until it finishes. It:
- runs the self-test first, and collects nothing unless it prints `SAFETY LOCK OK`;
- runs every row in the table below for the pages in `key-pages.json`, each through `safe-browser.js`, so every visit stays behind the safety lock;
- saves screenshots to `evidence/` and data to `data/`;
- writes one line per command to `collection-log.md`: `ok`, `ok, but the page shows an error message`, `Tool error: <message>` or `skipped: <reason>`. When a site answers 429 (too many requests), it waits a minute and tries once more;
- stops when the site stops answering: after 3 failed loads in a row it checks home once, and if that also fails it logs "site not answering" and ends. Rerun the remaining rows later with `--rows`. A command that gets the browser's own error page stops with a Tool error instead of testing that page.

The menu, forms and keyboard tests wait 3.5 seconds for timed popups, then close covering layers with Escape or a Close button only, and list them in `layersClosedFirst`.

| Row | Collects | Feeds tests |
|---|---|---|
| 1 | Scanner crawl (squirrelscan, if installed) | C25a, C42b, C46b |
| 2 | Each key page, desktop and phone | most tests, C56a, C56b |
| 3 | Tablet, 320 px and 200% zoom for home, donate, contact, programs | C30a, C35a |
| 4 | Every menu destination | C25b |
| 5 | A missing page | C25c |
| 6 | The `http://` address of every key page on the site, and up to 3 that the scanner says do not redirect: once in the browser (its automatic https upgrade is turned off) and once as a plain request | C46a |
| 7 | Accessibility scan: key pages; phone for home, donate, contact | C33a, C35a |
| 8 | Keyboard: home, contact, volunteer | C34a |
| 9 | Phone and tablet menu | C30b |
| 10 | Forms: volunteer, contact, programs, events, home, donate and the first event page (fake data, never submitted). Includes field groups outside a `<form>`; search boxes are listed, not tested | C3, C8, C12, C18, C21, C23, C45 |
| 11 | Links on each key page | C25a, C39b, C42c |
| 12 | robots.txt and sitemaps | C42b |
| 13 | Lighthouse: home 3 runs, donate, contact, programs 1 run; mobile and desktop | C36a, C36b, C42d |
| 14 | Real-visitor speed (PageSpeed Insights) | C37a |
| 15 | Slow connection: home, donate (waits up to 90 s, then saves a screenshot) | C38a |
| 16 | Firefox and Edge: home, donate, contact, programs | C32a |
| 17 | First screen of each outside form, and of donation and form frames found on key pages (never clicks) | C1b, C8, C12, C18 |
| 18 | Event pages, and their calendar files | C16, C17 |
| 19 | Site search, 4 terms | C26a |
| 20 | Page types: one sample page per type, desktop and phone (`inventory`) | C25b, C30a, C39a, C42a, C46b |
| 21 | Software versions (`versions`) | C55a |

## When it finishes
1. **Read `collection-log.md`.**
2. **Tool errors:** rerun those rows once, for example `collect --out <audit folder> --rows 7,13`. If they fail again, leave the Tool error; phase 3 records it.
3. **Robot check on an outside form** (row 17 says "a person checks this form"):
   - Permission yes: tell the user, then run `firstscreen <url> --visible --name outside_<name> --out <audit folder>` once.
   - Permission no: leave it. Phase 3 makes it a person check.
4. **Page types:** read `data/inventory.json` and write under `## Page types` in `audit-state.md` how many pages and types were found and which pages were sampled.

**Done when** every row in the table has at least one line in `collection-log.md` (`ok`, `Tool error` or `skipped`), the Tool errors were retried once, and Phase is set to 3.
