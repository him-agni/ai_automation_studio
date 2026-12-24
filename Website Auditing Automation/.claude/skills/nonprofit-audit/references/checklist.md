# Checklist: the tests

**Who** says who sets the result (see SKILL.md, "Who decides"). **Collect with** names the `safe-browser.js` command or tool. This file is the one list of tests; `templates/test-log.csv` has one row for each.

## Donations

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C1a | Find the Donate button | Tool | `page` on home and one program page, `--vp desktop` and `--vp phone` | Start on the homepage. Then start on one program page. Look for a way to donate. | The Donate button or link is easy to see on both pages. |
| C1b | Find the Donate button | AI draft | `firstscreen` on the Donate target (add `--visible` if a robot check shows) | Follow the donate link. Read the organization and campaign names. | The page names the correct organization and campaign. |
| C2a | Gift choices | Volunteer | Donation steps after the first screen | Try the amounts, including a custom amount. Do not enter payment details. | The amount you choose stays the same on every step you can safely reach. |
| C2b | Gift choices | Volunteer | Donation steps after the first screen | Try one-time and repeat gifts, currency and fund choices, if offered. | Your choices stay correct. Any summary shown before payment matches them. |
| C3a | Donation form | Volunteer | Donor-details step | Read the labels, instructions and required-field marks. | You can tell what to enter and what is required. |
| C3b | Donation form | Volunteer | Donor-details step | Type fake, invalid details, then move to the next field. Fix them. Watch for messages. | Messages that appear before submission are clear. Your other answers stay in place. |
| C3c | Donation form | Volunteer | Keyboard and phone through the donation steps | Use only the keyboard, then a phone-sized screen. Go as far as the final step. | You can reach and use every field. The final button is visible. Do not click it. |

## Volunteering

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C7a | Volunteer information | AI draft | `page` on the volunteer page | Find the volunteer page. Look for duties, who can apply, and location. | A visitor can tell what the role involves and whether they can apply. |
| C7b | Volunteer information | AI draft | `page` on the volunteer page | Look for time commitment, availability and how to apply. | The time needed and the next step are clear. |
| C8a | Volunteer application form | AI draft | `forms` on the volunteer page | Read the labels, instructions, required-field marks and any extra questions that appear. | Questions make sense and required fields are clearly marked. |
| C8b | Volunteer application form | AI draft | `forms` (invalidEmail, kept) | Type a fake, invalid email and other fake details. Fix them. Watch for messages. | Messages that appear before submission are clear. Your other answers stay in place. |
| C8c | Volunteer application form | AI draft | `forms` (field types vs labels) | Check any upload or signature field. Do not choose a file if it would upload right away. | The field lets you do what its label asks. If you cannot tell safely, use Not verified. |
| C8d | Volunteer application form | AI draft | `forms` (desktop and phone: keyboard, Submit visible) | Use the keyboard and a phone-sized screen. Go as far as the final step. | Every field and the final button can be reached. Do not click it. |

## Getting help

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C11a | Find help | AI draft | `page` on home and programs (menu, next steps) | Act as a person who needs a service. Find how to ask for help. | The way to ask for help is easy to find. |
| C11b | Find help | AI draft | `page` on programs | Look for who can get help, service area, cost, availability and documents needed. | There is enough information to ask for the right help. |
| C12a | Help request form | AI draft | `forms` on help or program pages; none = Not applicable (record the missing path under C11a) | Read each question, especially personal or sensitive ones. | Questions are easy to understand and seem needed for the service. |
| C12b | Help request form | AI draft | as C12a | Check labels and required fields. Type fake, invalid details, then fix them. | Messages that appear before submission are clear. The form is usable. |
| C12c | Help request form | AI draft | as C12a | Use the keyboard and a phone-sized screen. Go as far as the final step. | Every field and the final button can be reached. Do not click it. |
| C13a | What happens next | AI draft | `page` on contact and programs | Look for response times and other ways to make contact. | Visitors can tell what to expect and how else to get in touch. |
| C13b | What happens next | AI draft | `page` text (urgentHelpWords) | Where it matters, look for what to do in an urgent situation. | People with urgent needs can see where to turn. |

## Events

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C15a | Calendar and event list | AI draft | `page` on the events page (first view) | Open the events page as a new visitor would. Check the first view. | Upcoming events show. If there are none, the page says what to do next. |
| C15b | Calendar and event list | Volunteer | Calendar views need live requests the safety lock blocks | Try list, grid or month views and move between months, if offered. | The views work and show the same events. |
| C15c | Calendar and event list | Volunteer | Calendar search and filters need live requests | Try search, filters, event links and a search with no results. | Controls work. An empty result is easy to understand and undo. |
| C16a | Event information | AI draft | `page` on up to 5 event pages (links from the events page or the sitemap) | Compare the list with each event page: date, time, time zone and place or online link details. | The information is complete and matches. |
| C16b | Event information | AI draft | as C16a | Check price, deadline, and any cancelled or sold-out notice. | Visitors can see the cost, deadline and current status. |
| C16c | Event information | AI draft | `page` on news vs the event pages | Compare recent news or social posts about events with the calendar. | Announced events are also in the calendar. |
| C17a | Add to calendar | AI draft | event pages: add-to-calendar links; `fetch` any .ics | If offered, open the calendar link or file. Check the preview. | Date, time, time zone, place and event link are correct. |
| C18a | Registration or ticket form | AI draft | `forms` on event pages, or `firstscreen` on outside ticket links | Open the form. Check fields, ticket types, quantities, prices and any limits shown. | Choices and prices are clear and stay correct. |
| C18b | Registration or ticket form | AI draft | as C18a | Type fake, invalid details, then fix them. Use the keyboard and a phone-sized screen. Go as far as the final step. | The form is usable. The final button is visible. Do not click it. |

## Contact and newsletters

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C20a | Ways to make contact | AI draft | `page` on contact and the footer (contactShown) | Find the email, phone and address. Check where email and phone links point. Do not send or call. | Contact details are easy to find and the links point to the right place. |
| C20b | Ways to make contact | AI draft | `page` on contact | Look for contact topics and expected response time. | Visitors know which option to use and what to expect. |
| C21a | Contact form | AI draft | `forms` on the contact page | Check labels, required fields and topic choices. Type fake, invalid details, then fix them. | Messages that appear before submission are clear. Your other answers stay in place. |
| C21b | Contact form | AI draft | `forms` (keyboard, phone) | Use the keyboard and a phone-sized screen. Go as far as the final step. | Every field and the final button can be reached. Do not click it. |
| C23a | Newsletter signup form | AI draft | `forms` on home or footer newsletter | Find the signup form. Check labels, what you will receive and any consent wording. | The visitor can tell what they are signing up for. |
| C23b | Newsletter signup form | AI draft | as C23a | Type a fake, invalid email, then fix it. Stop before Subscribe. | The form is usable. Messages that appear before submission are clear. |

## Navigation and search

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C24a | Find main tasks | AI draft | `page` on home (menuLinks) | Try to find how to donate, volunteer, get help, see events and make contact, as they apply. | Labels are clear. You do not need to know how the organization is set up. |
| C25a | Menus and links | Tool | `links` on every key page + squirrelscan broken links | Run a link checker on chosen pages. Open each flagged link on the real page. | Links and buttons go to the correct pages. |
| C25b | Menus and links | Tool | `page` on every menu destination and every sampled page (menuLinks, homeLink) | Open every menu level. Check different page types, such as events and blog posts. | Menus work. Each page offers a clear way to continue or go home. |
| C25c | Menus and links | Tool | `page` on <site>/this-page-does-not-exist-audit-check/ | Visit a web address that does not exist on the site. | The error page helps visitors find their way back. |
| C26a | Site search | AI draft | `page` on home (search box?) and <site>/?s=<term> for a program name, a common word, a misspelling, nonsense | If there is a search box, try a program name, a common word, a spelling mistake and nonsense text. | Results are useful, or the page helps the visitor try again. |

## Mission, content and trust

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C27a | Clear purpose | AI draft | `page` on home, programs, about | Read the homepage and chosen program pages. Find the mission, audience and location. | A new visitor can explain what the organization does, for whom and where. |
| C27b | Clear purpose | AI draft | `page` on programs | Look for who can join, cost and what to do next. | Visitors can choose a next step. |
| C28a | Correct, useful content | AI draft | `page` text on news, events, about, contact: compare names, dates, places | Compare names, dates, addresses and program details across pages. | Important details are current and do not conflict. |
| C28b | Correct, useful content | AI draft | `page` documents + `fetch` each; language options | Open key documents. Check the language and any offered translations. | Documents open. Wording is plain. Main tasks still work in translated pages. |
| C29a | Trust and proof | AI draft | `page` on about, team, donate | Look for organization identity, contact details, leaders and relevant reports. | Details are easy to find and match each other. |
| C29b | Trust and proof | AI draft | `page` on donate and home (claims) | Check whether major claims have a source or other support. | Important claims have support. |
| C56a | Content is current | Tool | `page` content.copyrightYear on home, content.newestDate on news | Check the footer copyright year and the date of the newest news post. | The copyright year is this year or last year, and the newest news post is under 6 months old. |
| C56b | Easy to read | Tool | `page` content.reading on key pages | Measure the reading level of the main text on key pages. | Main text reads at grade 9 or lower. This is an estimate, for English text only. |

## Phones and browsers

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C30a | Different screen sizes | Tool | `page` on key pages at desktop, tablet, phone, and sampled pages at desktop and phone (sidewaysScrollPx) | Check chosen pages at phone, tablet and computer widths. | Nothing is cut off. No unwanted sideways scrolling. |
| C30b | Different screen sizes | Tool | `menu` at phone and tablet | Use menus, forms, calendars and pop-ups at each width. Do not submit. | Controls open, close and can be used. |
| C31a | Real phone | Volunteer | Real phone: touch, keyboard covering fields, fixed bars | On a real phone, use touch. Open the keyboard on forms. Check banners and fixed bars. | Fields, messages and buttons can be reached and are not covered. |
| C32a | Other browsers | Tool | `page` with `--browser firefox` and `--browser msedge` on 4 key pages | Repeat the main tasks, up to the final step, in the browsers listed in Intake. | Tasks work the same way. Record whether each device was real or simulated. |

## Accessibility

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C33a | Automatic accessibility scan | Tool | `axe` on key pages (desktop) and home, donate, contact (phone) | Use axe or Lighthouse on chosen pages, open menus and errors you can show without submitting. Confirm each result. | No confirmed problems are found in the states tested. This does not prove full accessibility. |
| C34a | Keyboard and screen reader | Tool | `keyboard` on home, contact, volunteer | Do the main tasks with only a keyboard, up to the final step. | You can see where you are, use every control and never get stuck. |
| C34b | Keyboard and screen reader | Screen reader | NVDA or VoiceOver by an experienced reviewer; otherwise Not verified | Repeat with NVDA or VoiceOver. Ask an experienced reviewer if needed. | Names, labels, errors and changes are announced in a useful way. |
| C35a | Easy to see and understand | Tool | `axe` color-contrast + `page --vp reflow320` + `page --vp zoom200` | Check text contrast. Zoom to 200%. Check reflow at a width of 320 CSS pixels (400% zoom on a 1280-pixel screen). | Text can be read. Content and tasks are still usable. |
| C35b | Easy to see and understand | AI draft | `page` images, videos, motion (`firstScreenChangesByItself` true: the first screen changed within 5 s with no input, such as a slider) | Check image descriptions, video captions and ways to pause moving content. | Important information has a text option. Motion can be controlled. |
| C35c | Easy to see and understand | AI draft | `page` documents; none = Not applicable | Open important documents and check headings, reading order and selectable text. | Key documents can be read with accessibility tools. |

## Speed and loading

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C36a | Page loading tests | Tool | Lighthouse mobile: home x3, donate, contact, programs x1 | Run mobile tests on chosen pages, preferably three times. Record the middle result and range. | Results meet the targets written in Intake. Note the main causes of delay. |
| C36b | Page loading tests | Tool | Lighthouse desktop, same pages | Run desktop tests the same way. | Results meet the targets written in Intake. Note the main causes of delay. |
| C37a | Real-visitor speed data | Tool | PageSpeed Insights API (needs a free key); if it fails, Volunteer uses pagespeed.web.dev | Check real-visitor data in PageSpeed Insights. Record whether it is for one page or the whole site. | At the 75th percentile: main content within 2.5 seconds, response within 200 milliseconds, layout shift 0.1 or less. No data means Not verified. |
| C38a | Slow connection | Tool | `slow` on home and donate | Slow the connection in browser tools. Try main tasks up to the final step. | Content and controls become usable without long stalls or jumps. |

## Technical health

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C39a | Errors and resources | Tool | `page` errors on key pages and sampled pages | Open chosen pages fresh and check browser errors before running other tests. | No errors affect a visitor's task. |
| C39b | Errors and resources | Tool | `links` outside links + documents + `page` placeholderText | Open documents, embedded tools, maps and links to outside forms. | They load and lead to the correct place. |

## Search and AI visibility

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C42a | Search basics | Tool | `page` title, metaDescription on key pages and sampled pages | Check page titles and descriptions. | Important pages have clear, suitable titles and descriptions. |
| C42b | Search basics | Tool | `fetch` robots.txt and sitemap; squirrelscan sitemap-4xx, noindex; `page` canonical | Check preferred-page (canonical) tags, robots rules and the sitemap. | They do not block or confuse pages meant for the public. |
| C42c | Search basics | Tool | `page` status of key pages + `links` broken | Check page status codes and links between pages. | Important pages load and are linked from the site. |
| C42d | Search basics | Tool | Lighthouse SEO audits | Run Lighthouse SEO. Check each reported problem. | No confirmed problems remain. A high score alone is not enough. |
| C43a | Accurate search information | AI draft | `page` structuredData, socialTags vs visible text | Compare descriptions and hidden structured data with what visitors can see. | Information is accurate and useful. Structured data matches visible organization, service and event details. |
| C44a | Search indexing | Private | Search Console access | With access, check important pages in Google Search Console. | Expected pages are indexed, or the reason is recorded. AI search inclusion is never guaranteed. |

## Privacy and security

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C45a | Data, consent and privacy | AI draft | `forms` fields (sensitive data) | List what each form asks for. Pay extra attention to sensitive data. | The form asks only for information that seems needed. |
| C45b | Data, consent and privacy | AI draft | `page` privacyLinks + `forms` privacyLinkNear | Look for a privacy explanation near forms and on the site. | It is easy to find and explains how information is used. |
| C45c | Data, consent and privacy | AI draft | `forms` consent fields + `page` cookieBanner | Read consent choices, such as photo or publicity consent. Try cookie choices if offered. Do not submit forms. | Optional consent is clearly optional and separate. Cookie choices behave as described. |
| C45d | Data, consent and privacy | AI draft | `forms` child-related fields | Check whether forms collect information about children. | The need, parent or guardian wording and publicity choices are clear. Flag concerns for the organization to review. This is not a legal decision. |
| C46a | Visible security behavior | Tool | `page` (https, insecureRequests, headers) + `page http://<site>/` redirect | Check for a secure connection (HTTPS) and mixed secure and insecure content. Only browse. Do not try to break in. | Pages use a secure connection without insecure content. |
| C46b | Visible security behavior | Tool | `page` emailLikeUrls on key pages and sampled pages + squirrelscan URL list | Check cookies, web addresses and network requests during normal browsing. | You see no unnecessary sharing of personal data and no exposed secrets. |
| C47a | Private security controls | Private | Account access | With access, review user permissions and account protection. | Only the right people have access, with suitable protection. |
| C47b | Private security controls | Private | Data handling records | Review who receives data, how long it is kept, how it is deleted and how software is updated. | There is evidence of clear controls. This is not a legal or security certificate. |

## Analytics and reporting

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C48a | What the site counts | Private | Analytics access | With access, read how donations, applications, help requests, registrations and messages are counted. | Completed actions are counted separately from clicks or form starts. This checks the setup only, not live tracking. |
| C50a | Useful, private reports | Private | Reports with staff | With access, review existing reports with a staff member. | Staff can understand the results. |
| C50b | Useful, private reports | Private | Tracking settings | With access, review existing tracking settings and records for personal details. Send no test data. | No unneeded names, emails or case details are sent to analytics. |

## Ownership and upkeep

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C51a | Accounts and upkeep | Private | Account ownership | Confirm who owns the website, editor, domain and key accounts. | The organization controls its essential accounts. |
| C51b | Accounts and upkeep | Private | Care plan | Check users, updates, renewals and who is responsible. | There is a workable care plan. |
| C52a | Backups and alerts | Private | Backups and alerts | With permission, review monitoring and backup or restore records. Do not restore over the live site. | There is evidence the site can be recovered, and a named person responds. A backup file alone is not proof. |
| C53a | Handover and future changes | Private | Handover | Check content owners, instructions, repeat costs and platform limits. | Staff or volunteers can keep the site up to date. |
| C53b | Handover and future changes | Private | Change planning | Check how larger changes are planned and undone. | Large changes list what they depend on and how to go back. |
| C55a | Software up to date | Tool | `versions` on home | Find the versions of the platform, theme, plugins and script libraries the pages load, and compare them with the latest releases. | The site runs current versions. This is not a security review. |

## Visual review

| ID | Check | Who | Collect with | Do this | Good result |
|---|---|---|---|---|---|
| C54a | Clear visual problems | AI draft | Desktop and phone screenshots of key pages | Compare chosen pages on computer and phone: text, color, spacing, images, order and consistency. | No visual problem makes content or actions hard to use. Describe the effect, not your personal taste. |
