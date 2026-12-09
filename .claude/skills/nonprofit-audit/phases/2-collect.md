# Phase 2: Collect evidence

Run each command below from the skill's `tools/` folder with `--out <audit folder>`. Each one prints a short JSON summary and saves screenshots to `evidence/` and full data to `data/`. Read the short summary; open the full data file only when a test needs a detail.

If a page answers **429 (too many requests)**, the site is asking you to slow down: wait about a minute, then run that one command again.

After every command, add a line to the **Collection log** in `audit-state.md`: the command, then `ok`, or the error message. A failure is recorded, not retried endlessly: try once more, then record `Tool error`.

| # | Collect | Command(s) | Feeds tests |
|---|---|---|---|
| 1 | Scanner crawl | `squirrel audit <home> --offline -m 100 -f json -o <audit>/scanner.json -y`, then `squirrel report -i <audit>/scanner.json -f llm -o <audit>/scanner_llm.txt` | C25a, C42b, C46b |
| 2 | Each key page, desktop and phone | `page <url> --vp desktop` and `page <url> --vp phone` | most tests |
| 3 | Tablet and reflow | `page <url> --vp tablet`, `--vp reflow320`, `--vp zoom200` for home, donate, contact, programs | C30a, C35a |
| 4 | Every menu destination | `page <url>` for each page on the menu-page list | C25b |
| 5 | Missing page | `page <site>/this-page-does-not-exist-audit-check/` | C25c |
| 6 | Insecure address | `page http://<host>/` (check it ends on https) | C46a |
| 7 | Accessibility scan | `axe <url>` for each key page; `axe <url> --vp phone` for home, donate, contact | C33a, C35a |
| 8 | Keyboard | `keyboard <url>` for home, contact, volunteer | C34a |
| 9 | Phone and tablet menu | `menu <home> --vp phone`, `menu <home> --vp tablet` | C30b |
| 10 | Forms | `forms <url>` for volunteer, contact, programs/help, events and home | C8, C12, C18, C21, C23, C45 |
| 11 | Links | `links <url>` for each key page | C25a, C39b, C42c |
| 12 | Robots and sitemap | `fetch <site>/robots.txt`; `fetch` each sitemap it names (or `/sitemap.xml`) | C42b |
| 13 | Speed | `lh <home> --preset mobile --runs 3`, `lh <home> --preset desktop --runs 3`, then `--runs 1` for donate, contact and programs in both presets | C36a, C36b, C42d |
| 14 | Real visitors | `psi <home>` | C37a |
| 15 | Slow connection | `slow <home>`, `slow <donate>` | C38a |
| 16 | Other browsers | `page <url> --browser firefox --name <page>_firefox` and `--browser msedge --name <page>_edge` for home, donate, contact, programs (the `--name` keeps them from overwriting the Chrome files) | C32a |
| 17 | Outside forms | `firstscreen <url> --name <what>` for every form that lives on another site: donation, tickets, volunteer application, help referral (look for links to Microsoft Forms, Google Forms, Jotform, Zeffy, Eventbrite in the key pages' `links`). See safety.md before using `--visible`. | C1b, C8, C12, C18 |
| 18 | Event pages | `page` on up to 5 pages for single events, the ones a visitor opens from the events list (not sponsor or thank-you pages); `fetch` any `.ics` link | C16, C17 |
| 19 | Site search | Only if a search box exists. Find its results address in the box's form or link (WordPress uses `<site>/?s=<term>`; other builders differ), then `page <results address with term> --name search_<n>` for a program name, a common word, a misspelling and nonsense text. No search box: skip and record it for C26a. | C26a |

Skip a row only when its page does not exist (for example, no events page). Write "skipped: no events page" in the log.

**Done when** every row has an entry in the Collection log: `ok`, `Tool error: <message>` or `skipped: <reason>`. Then set Phase to 3.
