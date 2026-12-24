# Scoring: results, scores and the Tool rules

## Results
| Result | Use it when | Score |
|---|---|---|
| Pass | It met the good result in what was tested | 4 or 5 |
| Issue | A problem or a needed improvement | 1 to 4 (4 small, 3 clear problem, 2 major, 1 does not work) |
| Needs review | An AI draft or a tool flag not yet checked by a person | none |
| Not verified | Could not test safely or at all (say why) | none |
| Not applicable | The organization does not offer it (reason required). If it is advertised but cannot be used, that is an **Issue**. | none |
| Tool error | The tool failed; not a website problem | none |
| Out of scope | Only testable by submitting (reason required) | none |

## Row rules
- Pass and Issue need a score in range, plus Page address, Device and browser, Date and Evidence.
- Not applicable and Out of scope need a reason in Notes.
- Every other result has no score.
- Every row has a **Checked by**: `Tool`, `AI draft`, `Volunteer (pending)`, `Not automated`, or `Person review (initials, date)`.

## Severity and priority for findings
- **Severity from the score:**
  - 1 is Critical: stops an important task or may cause serious harm;
  - 2 is Major;
  - 3 is Moderate;
  - 4 is Minor.
- **Priority:**
  - Critical: Fix now;
  - Major: Fix next;
  - Moderate and Minor: Improve;
  - large or less urgent work: Plan.

## Tool rules (the Tool tests)
Use the worst page when several pages are tested. Put the measured facts in Notes. Device for simulated runs: "Desktop 1366px, Chrome (simulated)" and similar.

| Test | Evidence | Rule |
|---|---|---|
| C1a | `page` home + program page, desktop and phone: `donate` | Desktop and phone both show Donate in the first screen: Pass 5. Phone only in the menu or lower: Pass 4. Not in the desktop first screen, or not reachable on phone: Issue 3. No visible Donate on a page: Issue 2. Donate buttons inside frames (a PayPal box) count; they are in `donate.inFrames`. Donation forms drawn as page widgets (Donorbox `dbox-widget`) are listed in `donateWidgets` with their position. Also list other key pages with no Donate link. |
| C25a | `links` on key pages + scanner broken links | 0 broken: Pass 5 (Pass 4 if some links could not be verified because the site blocks robots). 1 to 3 broken: Issue 3. More than 3: Issue 2. A 401, 403, 405, 429, 503 or 999 status, and any 4xx from a social network (Facebook, Instagram, LinkedIn, X/Twitter, YouTube, TikTok), counts as "could not verify", not broken; those networks refuse automated checks (`links` already sorts them into `couldNotVerify`). A link whose address is not http, https, mailto, tel or a page anchor (for example "ttps://") is broken; `links` lists it as `bad address`. |
| C25b | `page` on every menu destination and sampled page, desktop captures only (phone menus sit behind a toggle; C30b scores them) | Any page (status 200) with fewer than 3 menu links or no home link: Issue 2, naming the pages. A menu item in `menuItemsNoLink`, or one whose `menuTargets` entry points to the wrong page: Issue 3. Otherwise Pass 5. |
| C25c | `page` on the missing address | Status 404, a home link and at least 3 links: Pass 5. Status 404 with a home link but fewer than 3 links (no menu): Pass 4. Blank title: at most 4. Not a 404 status: Issue 3. No way back: Issue 2. |
| C30a | `page` desktop, tablet, phone (key pages) and desktop, phone (sampled pages): `sidewaysScrollPx` | Over 5 px counts. None: Pass 5. Tablet or desktop only: Issue 4. On phone: Issue 3. |
| C30b | `menu` phone and tablet | When `before` already shows 3 or more menu links (common on tablets), no toggle is needed for that width. Toggle opens (`opened` true: at least 2 new links a visitor can see and press) and has a name: Pass 5. When `unclear` is set, judge from the `-open` screenshot and say so. No name: Pass 4. Menu does not close with Escape: Pass 4 with a volunteer check. No toggle and fewer than 3 visible menu links, or the toggle shows nothing: Issue 2. |
| C32a | `page --browser firefox / msedge` vs Chrome | Same status, menu and Donate visible, no page errors: Pass 4 (journeys not repeated). Any difference: Issue 3. |
| C33a | `axe` | A critical violation: Issue 2. A serious one: Issue 3. Only moderate or minor: Pass 4. None: Pass 5. Always add "This does not prove full accessibility." |
| C34a | `keyboard` | `noVisibleFocusPercent` over 30: Issue 3; 6 to 30: Pass 4; 5 or less: Pass 5. `focusLostInARow` of 5 or more: Issue 3 at most. `possibleTrap` true (focus stayed on a few elements and never reached the footer): Issue 2, naming `repeatedExamples`. `repeatedSameElement` without `possibleTrap` is not a trap: focus moved on (video players and consent tools repeat while Tab moves through their own controls). |
| C35a | `axe` color-contrast + `page --vp reflow320 / zoom200` | Contrast failures: up to 3 elements Pass 4, more Issue 3. Sideways scroll over 5 px at 320 px or at 200% zoom: Issue 3. Nothing found: Pass 5. |
| C36a / C36b | `lh` mobile / desktop: `middle` | Main content 2.5 s or less and layout shift 0.1 or less: Pass 5. Up to 4 s and up to 0.25: Issue 4. Up to 6 s: Issue 3. Slower: Issue 2. Give the middle result and range for the homepage; name the main causes. |
| C37a | `psi` | Error: Tool error, and add a Volunteer check (pagespeed.web.dev). No data: Not verified. At the 75th percentile, main content within 2.5 s, layout shift within 0.1 and response within 200 ms: Pass 5. Otherwise Issue 3. |
| C38a | `slow` | Donate usable in 5 s or less with shift 0.1 or less: Pass 5. 10 s or less with shift 0.25 or less: Pass 4. 20 s or less: Issue 3. Slower or never: Issue 2. No Donate button on the site: Not verified (C1a scores the missing button); give the layout shift. When the Donate page result has `robotCheckFrames` (the donation form shows a robot check, so it cannot be timed), score on the home result and say why. `slow` waits up to 90 s and saves a `-slow` screenshot of what was on screen at the end. |
| C39a | `page` `errors` on key and sampled pages | First set aside errors the safety lock causes: "Failed to fetch", "NetworkError", "Network Error", "Network request failed", "status of 429", consent tools that "could not save", and chat or live-update widgets that cannot connect ("real-time", "Chat SDK", "WebSocket"). Any remaining "page error" (the site's own script failing): Issue 3. Only console messages from outside services: Pass 4. None: Pass 5. Say how many errors were set aside. |
| C39b | `links`, documents, `placeholderText` | Placeholder text on any page, or a broken outside form or document: Issue 3. Only "could not verify": Pass 4. Otherwise Pass 5. |
| C42a | `page` `title`, `metaDescription` on key and sampled pages | A page with no title: Issue 2. Missing descriptions or duplicate titles on key or sampled pages: Issue 3. Titles over 65 characters: Pass 4. Otherwise Pass 5. |
| C42b | `fetch` robots and sitemap, scanner, `canonical` | robots.txt blocks the whole site, or a key page is noindex: Issue 2. No sitemap, sitemap URLs returning errors, noindexed URLs in the sitemap, or a canonical pointing elsewhere: Issue 3. Key pages without a canonical: Pass 4. Otherwise Pass 5. |
| C42c | `page` status + `links` | A key page not loading: Issue 2. A key page not linked from home, or broken links: Issue 3. Otherwise Pass 5. |
| C42d | `lh` `seoProblems` | None: Pass 5. 1 or 2 problems with SEO 90 or more: Issue 4. Otherwise Issue 3. Add "A high score alone is not enough." |
| C46a | `page` https, `insecureRequests`, headers, `page http://` on every key page | Each http address has two results: `-page-` (a browser, which asks for https) and `-fetch-` (a plain request, as search engines and old links make). `http_scan_*` are addresses the scanner said do not redirect. Not https, or any key page whose http address does not redirect in the browser: Issue 2, naming the pages. Moved to https in the browser but `STAYS ON HTTP` for a plain request: Issue 4, naming the pages (the server moves only browsers that ask; this settles the scanner's security/http-to-https). Insecure resources: Issue 3. No strict-transport-security header: Pass 4. Otherwise Pass 5. Add "This is not a security review." |
| C46b | `page` `emailLikeUrls` and `frameFormsWithEmail` on key and sampled pages + scanner URL list | Any address on the site, or a link or framed payment form, with an email-like string or a secret-like value: Issue 2; write it as `[removed]` and add "Organization review needed". Otherwise Pass 5. Note the cookie count. |
| C55a | `versions` on home | `platformUpdatesItself` true (Wix, Squarespace, Google Sites, GoDaddy Website Builder, Weebly, Jimdo, Framer, Webflow): Not applicable, reason "the platform updates itself". Anything in `old`: Issue 4, naming each item with its version and the latest version. Nothing old and at least one item in `current`: Pass 5. Nothing old or current: Not verified. In Notes, also name the `unknown` items and say that the `comesWithWordPress` libraries are updated with WordPress. Always add "This is not a security review." If C39a found an error coming from one of these files, mention it here but score it only in C39a. |
| C56a | `page` `content` on home (copyrightYear) and news (newestDate) | Copyright year older than last year, or the newest date on the news page more than 6 months before the audit date: Issue 4, giving the year or date. No news page: judge on the copyright year alone and say so. Neither found: Not verified. Otherwise Pass 5. |
| C56b | `page` `content.reading` on the key pages (desktop) | Use the highest grade among pages that have one. 9 or lower: Pass 5. Above 9, up to 12: Pass 4. Above 12: Issue 3, naming the pages. No page has a grade (under 100 words of main text, or not in English): Not verified. Add "Reading level is an estimate (Flesch-Kincaid grade)." |
