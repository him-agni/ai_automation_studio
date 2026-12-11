# Safety and privacy

The audit tests a live website that real people depend on. It must never send anything: no donation, application, registration, sign-up or message. The **safety lock** in `tools/safe-browser.js` enforces this in code; these rules cover everything else.

## What the safety lock does
- **Network:** only GET, HEAD and OPTIONS requests leave the browser. A GET that carries sign-up data (Mailchimp `subscribe-post`, Google Forms `formResponse`, `/subscribe?...`, `/register?...`, `/checkout?...`, or any address carrying an email) is blocked; a plain page address with no query, such as `/subscribe/`, may be read. Every blocked request is listed in the command's data under `safety.blocked`. Live connections (WebSockets) never connect. The page's own background requests (analytics, chat widgets, calendar filters) are blocked too, so some interactive features will not work. That is expected; record those tests as Volunteer.
- **Actions:** the only clicks are menu toggles and the Close, Dismiss, No thanks or × button of a popup that covers the page (after Escape fails). Anything that could submit, pay, sign up or send is refused, as are links to payment or form services and email or phone links. The only keys are Tab, Shift+Tab and Escape; Enter and Space are never pressed.
- **Forms:** `forms` types fake values into text fields, chosen from each field's label, type and name (Test Person, not-an-email then test@example.com, 555-0100, 01/01/2000, 00000 for ZIP, Testville for city). It skips card, bank, password and file fields, then reloads the page.
- **Proof:** `selftest` attempts 7 kinds of submission on a local test page; the test page must receive none.

## Rules for you
1. Run `selftest` at the start of each session. If it does not print `SAFETY LOCK OK`, stop and tell the user. Do not audit. (`collect` runs it too and collects nothing if it fails.)
2. All page visits go through `safe-browser.js`. Lighthouse (`lh`) and squirrelscan only load pages, so they are allowed.
3. Do not use Claude in Chrome, the built-in browser, computer use, or WebFetch/curl on the audited site. WebFetch is allowed only for official help documentation in phase 6.
4. Keep link checks small and slow (the tool already pauses between requests). Run squirrelscan with `--offline` and its default passive probing. Never run its `--probe aggressive` or `--pentest` options, even if its output suggests them.
5. **Robot checks:** a robot check is the site asking automated visitors to stay out. Only when the organization gave permission may you retry once with `firstscreen --visible`; that opens a Chrome window on the user's screen, still locked. Tell the user before you do. Without permission, or if it still fails, make the test a Volunteer check.
6. Stop and ask the user when:
   - the site needs a login;
   - a page warns about data loss;
   - the site asks you to agree to terms;
   - you are unsure whether an action could send something.

## Known limits
The lock makes some things impossible to test. Record them as person checks; do not work around the lock.
- **Robot checks and widgets that do not draw:** a Cloudflare or Zeffy robot check, or a donation widget that does not render as a full page (Donorbox opened on its own), leaves the donation steps to a person. `page` sets `robotCheck` and `axe` skips such pages.
- **Donation widgets drawn in the page** (Donorbox `dbox-widget`): `page` lists them in `donateWidgets`, but `forms` cannot read fields inside them, so their steps are a person check.
- **Check widgets (Turnstile, reCAPTCHA, hCaptcha):** they need requests the lock blocks, so they may show "Verification failed" in screenshots that a real visitor would not see. `forms` sets `captchaBlockedByLock`; a person checks those forms.
- **Results loaded by script:** site search and filters that fetch results with a blocked request show a spinner. `safety.blocked` shows what was stopped.
- **Real-visitor speed (C37a):** PageSpeed Insights without an API key shares a daily quota and usually fails; the Tool error comes with a volunteer check at pagespeed.web.dev.

## Practice audits (no permission)
Most audits are on nonprofit sites found online, done without the organization's permission. Phase 1 records `Permission: no (practice audit)`.
- Visit only public pages, as a normal visitor would. The safety lock works the same way with or without permission: nothing is ever submitted.
- No visible-browser retry for robot checks (rule 5).
- The page-type sample skips pages that the site's robots.txt asks tools not to visit, and never opens shopping, account, login or author pages.
- The report stays in the audit folder. Do not send or publish it; whether to share it with the organization is the user's decision.

## Privacy in everything you write
- Never copy people's names, email addresses, phone numbers, user names or form entries into the test log, findings, review checklist or report. Write `[removed]`, including inside web addresses (for example `/author/[removed]/`).
- Volunteers sign with initials only.
- The organization's own public contact details may be described ("an email address is shown") but not copied.
- For privacy, consent or child-data concerns, describe what you saw and write "Organization review needed". Never say a site is compliant, non-compliant or breaking a law.
- Screenshots in `evidence/` can show personal data. Keep the audit folder on this computer, and share only the report.
