#!/usr/bin/env node
// safe-browser.js: the ONE piece of code in the nonprofit-audit skill.
// Every page visit and form test goes through here, inside a browser with a SAFETY LOCK:
//   Lock 1 (network): only GET/HEAD/OPTIONS leave the browser; GETs that look like sign-ups are blocked; WebSockets never connect.
//   Lock 2 (actions): clicks refuse anything that could submit, pay, sign up or send; keys never include Enter or Space.
//   The only clicks are menu toggles and the Close button of a popup that covers the page.
// Run `node safe-browser.js selftest` before every audit. It must print "SAFETY LOCK OK".
//
// Commands (all write evidence to --out <audit folder>; stdout is a short JSON summary, the full JSON goes to <out>/data/):
//   selftest
//   page <url> [--vp desktop|tablet|phone|reflow320|zoom200] [--name n] [--browser chrome|firefox|msedge] [--full]
//                                         also reads frames and donation widgets; Chrome's automatic https upgrade is off
//   axe <url> [--vp desktop|phone] [--name n]
//   forms <url> [--name n]                fake data only, chosen from each field's label; invalid-email test; keyboard reach; phone Submit check
//   menu <url> [--vp phone|tablet]        closes covering popups, then opens and closes the menu toggle
//   keyboard <url> [--name n]             Tab only; is focus visible, is it ever lost, is it trapped (possibleTrap)
//   slow <url> [--name n]                 phone on a slow connection; seconds until Donate is usable (waits up to 90 s)
//   links <url> [--name n]                status of every link on the page (slow, polite GETs)
//   fetch <url> [--name n]                status, address after redirects and first 20 KB of a URL (robots.txt, sitemap, .ics)
//   firstscreen <url> [--visible]         first screen of an outside form (donation, tickets). Never clicks.
//   lh <url> [--preset mobile|desktop] [--runs 3]   Lighthouse (loads the page only); prints main-content time, layout shift, scores, causes
//   psi <url>                             real-visitor speed from PageSpeed Insights (set PSI_API_KEY to avoid quota errors)
//   versions <url> [--name n]             platform, theme, plugin and JavaScript library versions vs the latest public release
//   inventory <home>                      page list from sitemap, links and scanner; one sample page per page type (respects robots.txt)
//   collect --out <audit> [--rows 2,7]    phase 2 in one go: self-test, then every collection command listed in key-pages.json
//   checklist --out <audit>               no browser: checks the phase 3 files and writes review-checklist.md; prints any problems
// Phase 3 reads the collected data with digest.js (same folder), which never visits a site.
const fs = require('fs');
const path = require('path');
const http = require('http');

let pw;
try { pw = require('playwright'); } catch { console.error('Run "npm install" in the tools folder first.'); process.exit(2); }
const { chromium, firefox } = pw;

// ---------------- SAFETY LOCK ----------------
const READ_ONLY = new Set(['GET', 'HEAD', 'OPTIONS']);
// A GET is blocked when it looks like a form being sent: a sign-up service address, a form-sending path WITH a query, or any query value holding an email.
// A plain page address with no query (such as /subscribe/ or /register/) carries no data, so it may be read.
const SUBMIT_LIKE_GET = /(list-manage\.com\/subscribe|subscribe-post|formResponse|\/(submit|subscribe|signup|register|checkout)\/?\?.|[?&][^=]*=[^&]*(%40|@)[^&]*\.[a-z]{2,})/i;
const RISKY_WORDS = /\b(submit|send|donate|donation|give|pay|payment|checkout|check out|purchase|buy|order|register|registration|sign ?up|subscribe|join|apply|rsvp|book|reserve|confirm|continue|next|proceed|finish|complete|save|post|upload|delete|remove|log ?in|sign ?in|accept|agree|consent|allow|deny|reject|decline|opt ?in|opt ?out)\b/i;  // consent choices are decisions on the visitor's behalf
const RISKY_HOSTS = /(paypal|stripe|zeffy|givebutter|donorbox|classy|bloomerang|networkforgood|eventbrite|square|venmo|cash\.app|google\.com\/forms|forms\.gle|jotform|typeform|wufoo|formstack|mailchimp|constantcontact)/i;
const SAFE_KEYS = new Set(['Tab', 'Shift+Tab', 'Escape']);
const blocked = [];

async function lock(context) {
  await context.route('**/*', (route) => {
    const r = route.request();
    if (READ_ONLY.has(r.method()) && !SUBMIT_LIKE_GET.test(r.url())) return route.continue();
    blocked.push(`${r.method()} ${r.url().replace(/[^&?=/]*(%40|@)[^&]*/g, '[removed]').slice(0, 150)}${SUBMIT_LIKE_GET.test(r.url()) && READ_ONLY.has(r.method()) ? ' (looks like a form being sent)' : ''}`);
    return route.abort('blockedbyclient');
  });
  if (context.routeWebSocket) await context.routeWebSocket(/.*/, (ws) => { blocked.push('WEBSOCKET ' + ws.url().slice(0, 100)); ws.close(); });
  context.on('page', (p) => p.on('dialog', (d) => d.dismiss().catch(() => {})));
}
async function safeClick(locator) {
  const d = await locator.evaluate((el) => ({ type: (el.getAttribute('type') || '').toLowerCase(), tag: el.tagName, inForm: !!el.closest('form'), words: [el.innerText, el.getAttribute('aria-label'), el.getAttribute('title'), el.value].filter((x) => typeof x === 'string').join(' ').slice(0, 120), href: (el.closest('a') || {}).href || '' }));
  const why = d.type === 'submit' || d.type === 'image' ? 'submit control' : d.inForm && /BUTTON|INPUT/.test(d.tag) ? 'button in a form' : RISKY_WORDS.test(d.words) ? `risky wording "${d.words.trim().slice(0, 30)}"` : RISKY_HOSTS.test(d.href) ? 'payment/form service link' : /^(mailto|tel|sms):/i.test(d.href) ? 'email/phone link' : null;
  if (why) return { clicked: false, refused: why };
  await locator.click({ timeout: 5000 }); return { clicked: true };
}
async function safeKey(page, key) { if (!SAFE_KEYS.has(key)) throw new Error(`Safety lock: key ${key} not allowed`); await page.keyboard.press(key); }

// ---------------- helpers ----------------
const args = process.argv.slice(2);
const cmd = args[0];
const url = args[1] && /^https?:\/\//.test(args[1]) ? args[1] : null;
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const flag = (k) => args.includes(k);
const OUT = path.resolve(opt('--out', '.'));
const VP = { desktop: [1366, 900], tablet: [820, 1180], phone: [390, 844], reflow320: [320, 800], zoom200: [683, 450] };
const vpName = opt('--vp', 'desktop');
const safeName = (s) => String(s).replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 60);
const KP = (() => { try { return JSON.parse(fs.readFileSync(path.join(path.resolve(opt('--out', '.')), 'key-pages.json'), 'utf8')); } catch { return {}; } })();
const SITE = KP.site || (KP.keyPages && KP.keyPages.home) || null;
// Default file name: the address relative to where the site starts, with its query; "home" only for the site's own start page.
// A page on another site (an events site, a payment page) is named after that site, so it never overwrites the home evidence.
function defaultName(u) {
  const x = new URL(u); const s = SITE ? new URL(SITE) : null; const sameSite = !s || x.hostname.replace(/^www\./, '') === s.hostname.replace(/^www\./, '');
  const base = sameSite && s ? s.pathname.replace(/\/$/, '') : '';
  let rest = (base && x.pathname.startsWith(base) ? x.pathname.slice(base.length) : x.pathname).replace(/^\/+|\/+$/g, '');
  rest = [rest, x.search.slice(1)].filter(Boolean).join('_');
  const label = sameSite ? (rest || 'home') : x.hostname.replace(/^www\./, '') + (rest ? '_' + rest : '');
  const n = label.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '');
  return n.length <= 60 ? n : n.slice(0, 60).replace(/_[^_]*$/, ''); // cut at a word boundary
}
const name = opt('--name', url ? defaultName(url) : 'x');
const redactText = (s) => String(s).replace(/[A-Za-z0-9._%+-]+(@|%40)[A-Za-z0-9.-]+\.[a-z]{2,}/g, '[removed]').replace(/\/author\/[^/\s"]*(gmail|yahoo|hotmail|outlook)[^/\s"]*/gi, '/author/[removed]');
const redactDeep = (v) => (typeof v === 'string' ? redactText(v) : Array.isArray(v) ? v.map(redactDeep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, redactDeep(x)])) : v);
const redact = (s) => redactText(s); // for text; use redactDeep for objects before JSON.stringify
fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
const shotPath = (suffix) => path.join(OUT, 'evidence', `${name}-${cmd}-${vpName}${suffix ? '-' + suffix : ''}.png`);
function finish(full, summary) {
  const file = path.join(OUT, 'data', `${name}-${cmd}-${vpName}.json`);
  full.safety = { blockedRequests: blocked.length, blocked: blocked.slice(0, 40) };
  fs.writeFileSync(file, JSON.stringify(full, null, 1));
  console.log(JSON.stringify(redactDeep({ ...summary, blockedRequests: blocked.length, data: path.relative(OUT, file) })));
}
async function openBrowser(kind = opt('--browser', 'chrome'), headless = true) {
  if (kind === 'firefox') return firefox.launch({ headless });
  // W40: Chrome and Edge quietly upgrade http:// addresses to https://, which hides a site that still answers over plain http.
  return chromium.launch({ channel: kind === 'msedge' ? 'msedge' : 'chrome', headless, args: ['--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable'] });
}
async function newCtx(browser, vp = vpName) {
  const [w, h] = VP[vp] || VP.desktop;
  const mobile = vp === 'phone';
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile && browser.browserType().name() !== 'firefox', hasTouch: mobile, deviceScaleFactor: vp === 'zoom200' ? 2 : 1,
    userAgent: mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
  await lock(ctx); return ctx;
}

// ---------------- commands ----------------
async function selftest() {
  const PAGE = `<!doctype html><form action="/submit" method="post"><input name="email" value="test@example.com"><button type="submit">Send</button></form>
  <button id="d" onclick="fetch('/pay',{method:'POST',body:'x'})">Donate now</button><button id="m" aria-expanded="false">Menu</button>
  <form id="g" action="/subscribe" method="get"><input name="EMAIL" value="test@example.com"><button id="gs">Go</button></form>
  <button id="j" onclick="navigator.sendBeacon('/beacon','x');var s=document.createElement('script');s.src='/x/subscribe-post-json?EMAIL=test%40example.com';document.body.appendChild(s)">More</button>`;
  const hits = []; const server = http.createServer((q, s) => { hits.push(`${q.method} ${q.url}`); s.end(PAGE); }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const b = await openBrowser('chrome'); const ctx = await newCtx(b); const p = await ctx.newPage(); await p.goto(base + '/');
  const results = [];
  results.push(['refuses Submit button', !(await safeClick(p.locator('button[type=submit]'))).clicked]);
  results.push(['refuses Donate button', !(await safeClick(p.locator('#d'))).clicked]);
  results.push(['allows Menu toggle', (await safeClick(p.locator('#m'))).clicked]);
  // The network rule: plain pages may be read; anything that carries form data or an email is blocked.
  const blockedGet = (u) => SUBMIT_LIKE_GET.test(u);
  results.push(['blocks GETs that carry sign-up data', ['/subscribe?EMAIL=a', '/register/?name=x', 'https://x.us1.list-manage.com/subscribe/post?u=1', 'https://www.paypal.com/donate?business=a%40b.org', '/formResponse?entry.1=x'].every(blockedGet)]);
  results.push(['allows plain pages named subscribe or register', !['/subscribe/', '/register', '/events/register-for-the-walk/', '/?s=volunteer'].some(blockedGet)]);
  let threw = false; try { await safeKey(p, 'Enter'); } catch { threw = true; } results.push(['refuses Enter key', threw]);
  // Mistakes that bypass lock 2: the network lock must still stop them.
  await p.locator('button[type=submit]').click().catch(() => {}); await p.goto(base + '/').catch(() => {});
  await p.locator('input[name=email]').press('Enter').catch(() => {}); await p.goto(base + '/').catch(() => {});
  await p.locator('#d').click(); await p.locator('#gs').click().catch(() => {}); await p.goto(base + '/').catch(() => {}); await p.locator('#j').click();
  await p.waitForTimeout(1000); await b.close(); server.close();
  const sent = hits.filter((h) => !h.startsWith('GET') || /subscribe|%40|@/.test(h));
  results.push([`test page received no submissions (got ${sent.length})`, sent.length === 0]);
  for (const [n, ok] of results) console.log(ok ? 'PASS' : 'FAIL', n);
  const ok = results.every((r) => r[1]); console.log(ok ? 'SAFETY LOCK OK' : 'SAFETY LOCK FAILED: do not audit'); process.exit(ok ? 0 : 1);
}

// Services whose frames hold donation, payment, ticket or form widgets (W27, W34).
const FORM_SERVICES = 'paypal|stripe|zeffy|givebutter|donorbox|classy|bloomerang|kindful|qgiv|networkforgood|givewp|give-|fundraiseup|raisely|eventbrite|ticketleap|tfaforms|formassembly|jotform|typeform|wufoo|formstack|cognitoforms|google\\.com/forms|docs\\.google\\.com/forms|forms\\.office|forms\\.microsoft|mailchimp|list-manage|constantcontact|airtable|hubspot|salsalabs|everyaction|actionnetwork|blackbaud';
// Page-side helpers shared by FACTS and the commands. Class and id words are read as whole tokens, never on <body> or <html>,
// because themes put words such as "header_hor" or "footer_reveal" on <body> (W39).
const DOM_HELPERS = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
  const tokens = (n) => `${n.id || ''} ${typeof n.className === 'string' ? n.className : ''}`.split(/\s+/).filter(Boolean);
  const up = (e, test) => { for (let n = e.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) if (test(n)) return n; return null; };
  const isFooter = (n) => n.tagName === 'FOOTER' || n.getAttribute('role') === 'contentinfo' || tokens(n).some((t) => /(^|[-_])footer$/i.test(t) || /^footer([-_](main|wrap|wrapper|area|container|section|inner))?$/i.test(t));
  const isNav = (n) => /^(HEADER|NAV)$/.test(n.tagName) || /^(navigation|banner|menubar)$/.test(n.getAttribute('role') || '') || tokens(n).some((t) => /(^|[-_])(menu|nav|navbar|navigation|header|masthead)([-_](list|wrap|wrapper|bar|container|main|primary|items?|inner|anchor))?$/i.test(t) || /^(main|primary|site|top)[-_]?(menu|nav|navigation|header)$/i.test(t));
  const isContent = (n) => n.tagName === 'ARTICLE' || tokens(n).some((t) => /^(card|post|posts|blog|feed|comment|comments|member|members|profile|entry|entries)([-_].*)?$/i.test(t) || /[-_](card|post|blog|feed)$/i.test(t));
  const personal = (a) => /\/(author|profile|members?|users?)\//i.test(a.href || '');
  const menuLinks = () => [...document.querySelectorAll('a[href]')].filter((a) => !up(a, isFooter) && !up(a, isContent) && !personal(a) && (up(a, isNav) || a.getBoundingClientRect().top + scrollY < 160));
  // Visible layers that cover the page: dialogs, and fixed or sticky boxes over a quarter of the screen (W29).
  const overlays = () => [...document.querySelectorAll('[role=dialog], [role=alertdialog], [aria-modal=true], dialog[open], body *')].filter((e, i, all) => {
    if (!vis(e) || all.indexOf(e) !== i) return false; const s = getComputedStyle(e); const r = e.getBoundingClientRect();
    const dialog = e.matches('[role=dialog], [role=alertdialog], [aria-modal=true], dialog[open]');
    const covering = (s.position === 'fixed' || s.position === 'sticky') && r.width * r.height > 0.25 * innerWidth * innerHeight && !isNav(e) && !e.closest('header, nav');
    const onTop = () => { const x = r.left + r.width / 2, y = Math.min(r.top + r.height / 2, innerHeight - 2); const hit = document.elementFromPoint(x, y); return !!hit && (e === hit || e.contains(hit)); };
    const holds = (e.innerText || '').trim() || e.querySelector('button, a, [role=button], input, iframe, img');
    return (dialog || (covering && onTop())) && holds && !(e.parentElement && e.parentElement.closest('[role=dialog], [aria-modal=true], dialog[open]'));
  }).slice(0, 5);
  return { vis, tokens, up, isFooter, isNav, isContent, personal, menuLinks, overlays };
};

const FACTS = (opts, H) => {
  const { vis, up, isNav, isFooter, isContent, menuLinks, overlays } = H();
  const cw = document.documentElement.clientWidth; const text = document.body ? document.body.innerText : '';
  const menu = menuLinks();
  const services = new RegExp(opts.services, 'i');
  const frames = [...document.querySelectorAll('iframe')].filter((f) => vis(f) && f.src).map((f) => { const r = f.getBoundingClientRect(); let host = ''; try { host = new URL(f.src).hostname; } catch {} return { src: f.src.split('?')[0].slice(0, 120), host, service: services.test(f.src), width: Math.round(r.width), height: Math.round(r.height), top: Math.round(r.top + scrollY), title: f.title || '' }; }).slice(0, 15);
  const donate = [...document.querySelectorAll('a, button, [role=button]')].filter((a) => /\b(donate|give)\b/i.test(a.innerText || a.getAttribute('aria-label') || ''));
  const imgs = [...document.querySelectorAll('img')].filter((i) => vis(i) && i.getBoundingClientRect().width > 40);
  // Template, filler and leftover text (W9): builder templates, form-builder defaults, Latin filler, plugin errors.
  const PH = /(\[\s*(google form link|form link|link here|link|insert[^\]]*|tbd|placeholder|your [^\]]*)\s*\]|lorem ipsum|dolor sit amet|\bdonec\b|\bTBD\b|\bcoming soon\b|this is placeholder text|to change this content|click (here )?to (add|edit) (your own )?text|add your own (text|content)|i'?m a (paragraph|title)|edit this text|insert text here|your company name|how to write your own|purpose of the following template|option 1\s+option 2|first choice\s+second choice|single line text|error: contact form not found|contact-form-7 404|just another wordpress site|hello world!|will be (placed|added|organi[sz]ed|posted|listed|shown|displayed|published|shared|available) here|(designed|prepared) for future|under construction|to be added soon)/gi; // R7: unfinished-section wording
  const phAll = [...text.matchAll(PH)].map((m) => text.substr(Math.max(0, m.index - 40), 120).replace(/\s+/g, ' ')).concat(PH.test(document.title) ? ['title: ' + document.title] : []);
  const ph = phAll.length ? { index: 0 } : null;
  return {
    title: document.title, metaDescription: (document.querySelector('meta[name="description"]') || {}).content || '', canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
    robotsMeta: (document.querySelector('meta[name="robots"]') || {}).content || '', lang: document.documentElement.lang,
    headings: [...document.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => `${h.tagName}: ${h.innerText.trim().slice(0, 70)}`).slice(0, 25),
    sidewaysScrollPx: document.documentElement.scrollWidth - cw,
    menuLinks: menu.filter(vis).map((a) => (a.innerText || a.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 40), menuLinksInCode: menu.length,
    menuTargets: menu.filter(vis).map((a) => `${(a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 30)} -> ${(a.getAttribute('href') || '').slice(0, 80)}${a.target === '_blank' ? ' (new tab)' : ''}`).slice(0, 40),
    menuItemsNoLink: [...new Set([...document.querySelectorAll('nav li, header li, [role=menubar] [role=menuitem], nav a, header a')].filter((n) => vis(n) && (up(n, isNav) || /^(NAV|HEADER)$/.test((n.parentElement || {}).tagName || '')) && !up(n, isFooter) && !n.closest('article, #comments, .comments-area') && !up(n, isContent) // R3: post and comment headers are not the menu
      && !(n.tagName === 'LI' ? n.querySelector('a[href]:not([href="#"]):not([href^="javascript"]), ul, [aria-expanded], [aria-haspopup], button') || /\bcurrent|\bactive/i.test(typeof n.className === 'string' ? n.className : '') || n.querySelector('[aria-current]') : (n.getAttribute('href') && !/^(#|javascript:)/i.test(n.getAttribute('href'))) || n.hasAttribute('aria-current') || n.hasAttribute('aria-expanded') || n.hasAttribute('aria-haspopup') || (n.parentElement && n.parentElement.querySelector('ul')))
      && (n.innerText || '').trim().length > 1 && (n.innerText || '').trim().length < 40 && !/search|menu|close|language|font|text size|^a\s*a$/i.test(n.innerText || '')).map((n) => n.innerText.trim()))].slice(0, 10), // W38: menu items that lead nowhere
    homeLink: (opts.home && [...document.querySelectorAll('a[href]')].some((a) => { try { const n = (u) => { const x = new URL(u); return (x.origin + x.pathname).replace(/\/$/, ''); }; return n(a.href) === n(opts.home); } catch { return false; } })) || (() => { const sitePath = /\.wixsite\.com$/.test(location.hostname) ? '/' + (location.pathname.split('/')[1] || '') : ''; return [...document.querySelectorAll('a[href]')].some((a) => { try { const u = new URL(a.href); return u.origin === location.origin && (u.pathname === '/' || (sitePath && u.pathname.replace(/\/$/, '') === sitePath) || /^home$/i.test((a.innerText || '').trim())); } catch { return false; } }); })(), // a free Wix site's home is /<site>
    // W34: donation widgets drawn as custom elements in the page (Donorbox <dbox-widget>, Givebutter, Fundraise Up), not in a frame.
    donateWidgets: [...document.querySelectorAll('*')].filter((e) => e.tagName.includes('-') && /dbox|donorbox|givebutter|zeffy|fundraise|classy|bloomerang|kindful|qgiv|raisely|givewp|tithely|paypal/i.test(e.tagName)).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.top + scrollY)}px`; }).slice(0, 5),
    donate: { frames: frames.filter((f) => f.service && /paypal|stripe|zeffy|givebutter|donorbox|classy|bloomerang|kindful|qgiv|networkforgood|givewp|give-|fundraiseup|raisely/i.test(f.src)).map((f) => `${f.host} at ${f.top}px`), visible: donate.filter(vis).length, inFirstScreen: donate.filter((a) => vis(a) && a.getBoundingClientRect().top < innerHeight).length, inCode: donate.length, targets: [...new Set(donate.map((a) => a.getAttribute('href')).filter(Boolean))].slice(0, 5) },
    images: { count: imgs.length, noAlt: imgs.filter((i) => i.getAttribute('alt') === null).length, emptyAlt: imgs.filter((i) => i.getAttribute('alt') === '').length, fileNameAlt: imgs.map((i) => i.getAttribute('alt') || '').filter((a) => /(img_|dsc|screenshot|\.(jpe?g|png))/i.test(a)).slice(0, 5) },
    videos: [...document.querySelectorAll('video, iframe[src*="youtube"], iframe[src*="vimeo"]')].map((v) => ({ src: (v.currentSrc || v.src || '').slice(0, 80), captions: v.tagName === 'VIDEO' ? v.querySelectorAll('track').length : 'check on player' })),
    motion: { carousels: document.querySelectorAll('[class*="carousel"],[class*="slider"],[class*="swiper"],[class*="slick"],[class*="slideshow" i],[aria-roledescription*="carousel" i],[aria-roledescription*="slide" i]').length, pauseControls: [...document.querySelectorAll('button')].filter((b) => /pause|stop/i.test(b.innerText + (b.getAttribute('aria-label') || ''))).length },
    structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j['@graph'] || j).map((x) => x['@type']); } catch { return 'invalid'; } }).flat(),
    socialTags: [...document.querySelectorAll('meta[property^="og:"]')].map((m) => m.getAttribute('property')),
    frames, overlays: overlays().map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 120)),
    robotCheck: /just a moment|attention required|access denied|verify you are human|security check|checking your browser/i.test(document.title) || (text.length < 1500 && /verif(y|ication)|are you (a )?human|captcha|checking your browser/i.test(text)),
    // W10: a search box, and the results address it would use.
    search: (() => { const i = [...document.querySelectorAll('input')].find((x) => x.type === 'search' || /^(s|q|query|search|keywords?)$/i.test(x.name) || /search/i.test(x.placeholder + ' ' + (x.getAttribute('aria-label') || ''))); const btn = [...document.querySelectorAll('a, button, [role=button]')].some((b) => vis(b) && /search/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '') + ' ' + (b.title || '')));
      if (!i) return { box: false, searchButton: btn }; const fm = i.closest('form'); let action = location.origin + '/'; try { if (fm && fm.getAttribute('action')) action = new URL(fm.getAttribute('action'), location.href).href; } catch {}
      return { box: true, visible: vis(i), searchButton: btn, method: fm ? fm.method : 'none (handled by script)', param: i.name || null, resultsUrl: i.name ? `${action.split('?')[0]}?${i.name}={term}` : null }; })(),
    // R10: count the fields a visitor sees; a contact form has a message box, a newsletter box usually only names and an email.
    forms: [...document.querySelectorAll('form')].map((f) => { const all = [...f.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((e) => !['submit', 'button', 'image', 'reset'].includes(e.type)); const v = all.filter(vis);
      return { fields: v.length, fieldsInCode: all.length, messageBox: v.some((e) => e.tagName === 'TEXTAREA'), email: v.some((e) => e.type === 'email' || /mail/i.test(e.name + ' ' + e.placeholder)), button: ((f.querySelector('button, input[type=submit]') || {}).innerText || (f.querySelector('input[type=submit]') || {}).value || '').trim().slice(0, 40), method: f.method }; }),
    documents: [...document.querySelectorAll('a[href]')].filter((a) => /\.(pdf|docx?)(\?|$)/i.test(a.href)).map((a) => a.href).slice(0, 10),
    privacyLinks: [...new Set([...document.querySelectorAll('a[href]')].filter((a) => /privacy/i.test(a.innerText + a.href)).map((a) => a.href))],
    // W3: any visible notice about cookies, including consent tools drawn in a shadow root (Usercentrics) and notices with only Close.
    ...(() => { const cmp = [...document.querySelectorAll('#usercentrics-root, #usercentrics-cmp-ui, [id^="CybotCookiebot"], #onetrust-banner-sdk, #onetrust-consent-sdk, .cky-consent-container, #cookie-law-info-bar, #cmplz-cookiebanner-container, [id*="termly"], [class*="cookie-notice"], [id*="cookie-notice"], [class*="cookie-banner"], [id*="cookie-banner"], [class*="cookie-consent"], [id*="cookieconsent"], [class*="cc-window"]')];
      const txt = (e) => ((e.innerText || '') + ' ' + (e.shadowRoot ? [...e.shadowRoot.querySelectorAll('*')].filter((x) => !/^(STYLE|SCRIPT|LINK|TEMPLATE)$/.test(x.tagName) && x.children.length === 0).map((x) => x.textContent).join(' ') : '')).replace(/\s+/g, ' ').trim(); // W3: no CSS from style tags
      const box = cmp.find((e) => (vis(e) || (e.shadowRoot && e.shadowRoot.textContent)) && txt(e)) || [...document.querySelectorAll('div,section,aside,[role=dialog],[role=region]')].filter((d) => vis(d) && /cookie/i.test(d.innerText || '') && (d.innerText || '').length < 800 && ['fixed', 'sticky'].includes(getComputedStyle(d).position)).pop()
        || [...document.querySelectorAll('div,section,aside')].filter((d) => vis(d) && /cookie/i.test(d.innerText || '') && (d.innerText || '').length < 800 && /(accept|reject|decline|manage)/i.test(d.innerText || '')).pop();
      if (!box) return { cookieBanner: null, cookieChoices: null };
      const t = txt(box); const accept = /\b(accept|agree|allow|got it|ok)\b/i.test(t), reject = /\b(reject|decline|deny|refuse|necessary only|only necessary|manage|preferences|settings|customi[sz]e)\b/i.test(t);
      return { cookieBanner: t.slice(0, 160), cookieChoices: accept && reject ? 'accept and reject or manage' : accept ? 'accept only' : reject ? 'reject or manage only' : /close|dismiss|×|✕/i.test(t + ' ' + [...box.querySelectorAll('[aria-label]')].map((x) => x.getAttribute('aria-label')).join(' ')) ? 'close only, no choice' : 'no buttons found' }; })(),
    contactShown: { emails: (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []).length, mailtoLinks: document.querySelectorAll('a[href^="mailto:"]').length, phones: (text.match(/\(?\b\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g) || []).length, telLinks: document.querySelectorAll('a[href^="tel:"]').length, poBoxOrStreet: (text.match(/P\.?\s?O\.?\s?Box\s+\d+|\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(St|Street|Rd|Road|Ave|Avenue|Blvd|Dr|Drive|Way|Hwy|Highway|Ln|Lane|Ct|Court|Pkwy|Parkway|Pl|Place|Cir|Circle|Pike|Trail)\b/g) || []).length },
    placeholderText: ph ? phAll[0] : null, placeholderAll: [...new Set(phAll)].slice(0, 6),
    // W36: phrases that point people with urgent needs somewhere, not the single word "crisis".
    urgentHelp: [...new Set((text.match(/\b(call(ing)? 911|dial 911|text 988|call 988|988 (suicide|lifeline)|crisis (line|hotline|text line|center|centre)|suicide|emergency (shelter|services|line|number|room|assistance)|in an emergency|in case of emergency|hotline|helpline|call 211|dial 211|domestic violence)\b/gi) || []).map((s) => s.toLowerCase()))].slice(0, 6),
    urgentHelpWords: /\b(call(ing)? 911|dial 911|text 988|call 988|988 (suicide|lifeline)|crisis (line|hotline|text line|center|centre)|emergency (shelter|services|line|number|room|assistance)|in an emergency|in case of emergency|hotline|helpline|call 211|dial 211)\b/i.test(text),
    platformClues: (() => { const h = document.documentElement.outerHTML; const gen = [...document.querySelectorAll('meta[name="generator"]')].map((m) => m.content).join(' ');
      // The site's own generator tag wins over guesses from page code (Wix pages contain words like "elementor").
      const fromGen = location.hostname === 'sites.google.com' ? 'Google Sites' : /wix/i.test(gen) ? 'Wix' : /squarespace/i.test(gen) ? 'Squarespace' : /go ?daddy|starfield/i.test(gen) ? 'GoDaddy Website Builder' : /weebly/i.test(gen) ? 'Weebly' : /jimdo/i.test(gen) ? 'Jimdo' : /elementor/i.test(gen) ? 'Elementor' : /webflow/i.test(gen) ? 'Webflow' : /framer/i.test(gen) ? 'Framer' : /drupal/i.test(gen) ? 'Drupal' : /joomla/i.test(gen) ? 'Joomla' : null;
      return { generator: [...document.querySelectorAll('meta[name="generator"]')].map((m) => m.content).slice(0, 3), builderFromGenerator: fromGen,
      plugins: [...new Set([...h.matchAll(/wp-content\/plugins\/([a-z0-9-]+)\//g)].map((m) => m[1]))].slice(0, 15), themes: [...new Set([...h.matchAll(/wp-content\/themes\/([a-z0-9-]+)\//g)].map((m) => m[1]))],
      builder: fromGen || (/thrive-visual-editor|tve_editor|tcb-/.test(h) ? 'Thrive Architect' : /elementor/.test(h) ? 'Elementor' : /et_pb_/.test(h) ? 'Divi' : /static\.wixstatic\.com/.test(h) ? 'Wix' : /squarespace/i.test(h) ? 'Squarespace' : /wp-block-/.test(h) ? 'WordPress block editor' : null) }; })(),
    // C56a: footer copyright year and dates shown on the page.
    copyrightYears: (() => { const y = [...text.matchAll(/(?:©|\(c\)|\bcopyright\b)[^0-9\n]{0,20}((?:19|20)\d{2})(?:\s*[-–—]\s*((?:19|20)\d{2}))?/gi)].map((m) => +(m[2] || m[1]));
      if (y.length) return y; const foot = [...document.querySelectorAll('footer, [role=contentinfo]')].map((e) => e.innerText).join('\n') || text.slice(-800);
      return [...foot.matchAll(/(?:^|\n|\|)\s*((?:19|20)\d{2})\s+(?:by\s+)?[A-Z][^\n]{2,60}/g)].map((m) => +m[1]).filter((v) => v <= new Date().getFullYear()); })(),
    dates: (() => {
      const out = [...document.querySelectorAll('time[datetime]')].map((t) => t.getAttribute('datetime'));
      for (const m of document.querySelectorAll('meta[property="article:published_time"], meta[property="article:modified_time"]')) out.push(m.content);
      const M = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
      for (const m of text.matchAll(new RegExp(`\\b(?:${M})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+(?:19|20)\\d{2}\\b|\\b\\d{1,2}\\s+(?:${M})\\.?,?\\s+(?:19|20)\\d{2}\\b|\\b(?:19|20)\\d{2}-\\d{2}-\\d{2}\\b`, 'gi'))) out.push(m[0]);
      // Dates with no year ("Mar 11"), numbers ("11/11/26") and "3 days ago"; newestPastDate reads them as the most recent past date.
      for (const m of text.matchAll(new RegExp(`\\b(?:${M})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!,?\\s*(?:19|20)\\d{2})(?![:\\d])(?!\\s*[-–—]\\s*\\d)`, 'gi'))) out.push('noyear:' + m[0]);
      for (const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/((?:19|20)?\d{2})\b/g)) out.push(`mdy:${m[1]}/${m[2]}/${m[3]}`);
      for (const m of text.matchAll(/\b(\d{1,3})\s+(minute|hour|day|week)s?\s+ago\b/gi)) out.push(`ago:${m[1]} ${m[2]}`);
      return out.slice(0, 160);
    })(),
    // C56b: paragraphs and list items of the main content (menus, header and footer left out).
    readingText: (() => {
      const root = document.querySelector('main, [role=main]') || document.body; if (!root) return '';
      // Leave out text inside a header, menu or footer, looking only at wrappers below the content root (page builders put these words on outer wrappers).
      const chrome = (e) => { for (let n = e.parentElement; n && n !== root; n = n.parentElement) { if (/^(HEADER|NAV|FOOTER)$/.test(n.tagName) || /^(navigation|banner|contentinfo)$/.test(n.getAttribute('role') || '')) return true;
        if (`${n.id} ${typeof n.className === 'string' ? n.className : ''}`.split(/\s+/).some((t) => /(^|[-_])(menu|nav|navbar|navigation|footer|header)([-_]|$)/i.test(t))) return true; } return false; };
      return [...root.querySelectorAll('p, li')].filter((e) => vis(e) && !e.querySelector('p') && !chrome(e))
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((s) => s.split(' ').length >= 8).join('\n').slice(0, 15000);
    })(),
    // C55a: versions the page itself reveals. Only what the page already loaded; nothing extra is requested.
    software: (() => {
      const urls = [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')].map((e) => e.src || e.href);
      const ver = (u) => { try { return new URL(u).searchParams.get('ver'); } catch { return null; } };
      const gen = [...document.querySelectorAll('meta[name="generator"]')].map((m) => m.content).join(' ');
      const coreFile = urls.map((u) => u.match(/wp-includes\/(?:css\/dist\/block-library\/style(?:\.min)?\.css|js\/wp-emoji-release\.min\.js)\?ver=(\d+(?:\.\d+)+)/)).find(Boolean);
      const wordpressCore = (gen.match(/WordPress\s+(\d+(?:\.\d+)+)/i) || [])[1] || (coreFile && coreFile[1]) || null;
      const wordpress = {};
      for (const u of urls) { const m = u.match(/wp-content\/(plugins|themes)\/([a-z0-9_-]+)\//i); const v = ver(u); if (m && v && /^\d+(\.\d+)+$/.test(v) && !wordpress[`${m[1]}/${m[2]}`]) wordpress[`${m[1]}/${m[2]}`] = v; }
      const w = window; const libraries = {};
      try { if (w.jQuery && w.jQuery.fn && w.jQuery.fn.jquery) { libraries.jquery = w.jQuery.fn.jquery; if (w.jQuery.migrateVersion) libraries['jquery-migrate'] = w.jQuery.migrateVersion; if (w.jQuery.ui && w.jQuery.ui.version) libraries['jquery-ui'] = w.jQuery.ui.version; } } catch {}
      try { const b = (w.bootstrap && w.bootstrap.Tooltip) || (w.jQuery && w.jQuery.fn && w.jQuery.fn.tooltip && w.jQuery.fn.tooltip.Constructor); if (b && b.VERSION) libraries.bootstrap = b.VERSION; } catch {}
      try { if (w.Vue && w.Vue.version) libraries.vue = w.Vue.version; if (w.moment && w.moment.version) libraries.moment = w.moment.version; if (w.lodash && w.lodash.VERSION) libraries.lodash = w.lodash.VERSION; if (w._ && w._.VERSION && w._ !== w.lodash) libraries[w._.cloneDeep ? 'lodash' : 'underscore'] = w._.VERSION; } catch {}
      // Libraries WordPress ships in wp-includes are updated with WordPress, not on their own.
      const shipped = { jquery: /wp-includes\/js\/jquery\/jquery(\.min)?\.js/, 'jquery-migrate': /wp-includes\/js\/jquery\/jquery-migrate/, 'jquery-ui': /wp-includes\/js\/jquery\/ui\//, underscore: /wp-includes\/js\/underscore/, moment: /wp-includes\/js\/dist\/vendor\/moment/, lodash: /wp-includes\/js\/dist\/vendor\/lodash/ };
      const comesWithWordPress = Object.keys(libraries).filter((k) => shipped[k] && urls.some((u) => shipped[k].test(u)));
      return { wordpressCore, wordpress, libraries, comesWithWordPress };
    })(),
    links: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href))].slice(0, 300),
    text: text.slice(0, 12000),
  };
};

const facts_ = (p) => p.evaluate(`(${FACTS})(${JSON.stringify({ home: KP.keyPages && KP.keyPages.home, services: FORM_SERVICES })}, ${DOM_HELPERS})`);
const helpers = (fn, arg) => `((H, arg) => (${fn})(H(), arg))(${DOM_HELPERS}, ${JSON.stringify(arg === undefined ? null : arg)})`;

// W29: close layers that cover the page (appeal windows, timed popups, cookie notices) before testing menus, forms and the keyboard.
// Escape first; then only a button named Close, Dismiss, No thanks or ×. safeClick still refuses Accept, Continue and the like.
async function dismissOverlays(p) {
  await p.waitForTimeout(3500); // timed popups (Wix lightboxes, appeal windows) open a few seconds after load (W29)
  const list = () => p.evaluate(helpers((H) => H.overlays().map((e, i) => { e.setAttribute('data-audit-overlay', i); return (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 80); }))).catch(() => []);
  const found = await list(); if (!found.length) return { overlays: [], closed: [] };
  await safeKey(p, 'Escape'); await p.waitForTimeout(600);
  const closed = []; let left = await list();
  for (let i = 0; i < left.length; i++) {
    const c = p.locator(`[data-audit-overlay="${i}"]`).locator('button, a, [role=button], [aria-label]').filter({ hasText: /^\s*(close|dismiss|no,? thanks|not now|maybe later|skip|×|✕|x)\s*$/i });
    const byLabel = p.locator(`[data-audit-overlay="${i}"]`).locator('[aria-label*="close" i], [aria-label*="dismiss" i], [aria-label*="back to site" i], [title*="close" i], [class*="close" i]');
    const plain = p.locator(`[data-audit-overlay="${i}"]`).locator('*').filter({ hasText: /^\s*(close|dismiss|×|✕)\s*$/i }).last(); // a Close that is a plain element with a click handler
    for (const cand of [c, byLabel, plain]) { if (!(await cand.count().catch(() => 0))) continue; const r = await safeClick(cand.first()).catch((e) => ({ clicked: false, refused: e.message.slice(0, 60) })); if (r.clicked) { closed.push(left[i] || 'a layer'); break; } }
  }
  await p.waitForTimeout(500); left = await list();
  if (closed.length === 0 && left.length < found.length) closed.push(...found.slice(0, found.length - left.length).map((x) => x + ' (closed with Escape)'));
  return { overlays: found, closed, stillOpen: left };
}

// ---------------- content measures (C56a, C56b) ----------------
function newestPastDate(dates) {
  const now = Date.now() + 86400000; const year = new Date().getFullYear();
  const clean = (s) => s.replace(/(\d)(st|nd|rd|th)\b/i, '$1').replace(/\bsept\b/i, 'Sep').replace(/\./g, '');
  const parse = (d) => { d = String(d);
    if (d.startsWith('ago:')) { const [n, u] = d.slice(4).split(' '); return Date.now() - Number(n) * { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 }[u.toLowerCase()]; }
    if (d.startsWith('mdy:')) { const [m, dd, y] = d.slice(4).split('/').map(Number); const yy = y < 100 ? 2000 + y : y; return m <= 12 ? Date.UTC(yy, m - 1, dd) : Date.UTC(yy, dd - 1, m); }
    if (d.startsWith('noyear:')) { const x = Date.parse(clean(d.slice(7)) + ' ' + year); return x > now ? Date.parse(clean(d.slice(7)) + ' ' + (year - 1)) : x; } // a date with no year is read as the most recent past date
    return Date.parse(clean(d)); };
  const t = (dates || []).map(parse).filter((x) => x && x <= now && x > Date.parse('1995-01-01'));
  return t.length ? new Date(Math.max(...t)).toISOString().slice(0, 10) : null;
}
function readingLevel(text, lang) {
  if (lang && !/^en/i.test(lang)) return { grade: null, words: 0, note: `page language is "${lang}"; reading level is measured for English only` };
  const words = String(text || '').match(/[A-Za-z][A-Za-z'’-]*/g) || [];
  if (words.length < 100) return { grade: null, words: words.length, note: 'fewer than 100 words of main text' };
  const sentences = String(text).split(/[.!?]+(?=\s|$)|\n+/).filter((s) => /[A-Za-z]/.test(s)).length || 1;
  const syl = (w) => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; };
  const syllables = words.reduce((a, w) => a + syl(w), 0);
  return { grade: +(0.39 * words.length / sentences + 11.8 * syllables / words.length - 15.59).toFixed(1), words: words.length };
}

// Load a page for a test. A failed load (no response, or Chrome's own error page) stops the command with a Tool error instead of testing the error page (W54).
async function go(p, u, timeout = 60000) {
  let resp = null, err = '';
  try { resp = await p.goto(u, { waitUntil: 'load', timeout }); } catch (e) { err = e.message.split('\n')[0].slice(0, 100); }
  if (!resp && !err) err = 'no response';
  if (/^chrome-error:|^about:neterror/.test(p.url()) || (!resp && !/Timeout/i.test(err))) throw new Error('the browser could not load the page (' + (err || p.url()) + ')');
  // W56: a page that never started loading (still the blank tab) would hang every later step; stop now.
  if (!resp && p.url() === 'about:blank') throw new Error(`the page did not start loading within ${timeout / 1000} s`);
  return resp;
}
async function cmdPage() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  const errors = []; const requests = []; const status = {};
  p.on('pageerror', (e) => errors.push('page error: ' + String(e).slice(0, 150)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT/.test(m.text())) errors.push(m.text().slice(0, 150)); });
  p.on('request', (r) => { if (!(r.isNavigationRequest() && r.frame() === p.mainFrame())) requests.push(r.url()); });
  const t0 = Date.now(); let resp = null;
  try { resp = await p.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { errors.push('navigation: ' + e.message.slice(0, 100)); }
  if (!resp && p.url() === 'about:blank') throw new Error('the page did not start loading within 60 s'); // W56
  await p.waitForTimeout(2000);
  // W27, W34: frames and images that load only when scrolled into view (Donorbox, Wix embeds). Scroll down once, then back to the top.
  await p.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 20000); y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } scrollTo(0, 0); }).catch(() => {});
  await p.waitForTimeout(1500);
  // R9: the large pictures in the first screen and where they sit, read twice 5 s apart with no input; a change means a slider or motion that moves by itself.
  const firstScreen = () => p.evaluate(() => [...document.querySelectorAll('img, video, picture, [style*="background-image"]')].filter((e) => { const r = e.getBoundingClientRect(); if (r.width < 150 || r.height < 100 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    let op = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const st = getComputedStyle(n); if (st.visibility === 'hidden' || st.display === 'none') return false; op *= parseFloat(st.opacity); } return op > 0.5; })
    .map((e) => `${(e.currentSrc || e.src || e.style.backgroundImage || e.tagName).slice(-60)}@${Math.round(e.getBoundingClientRect().left / 20)}`).sort().join('|')).catch(() => null);
  let changesByItself = null; if (vpName === 'desktop' && opt('--browser', 'chrome') === 'chrome') { const a = await firstScreen(); await p.waitForTimeout(5000); const z = await firstScreen(); changesByItself = a !== null && z !== null ? a !== z : null; }
  const facts = await (async () => { try { return await facts_(p); } catch { await p.waitForTimeout(2000); return facts_(p).catch((e) => ({ error: e.message })); } })();
  // W27, W30, W34: frames are read from the inside: Donate buttons and payment forms in builder embeds (a Wix HTML box holding a PayPal form),
  // and service frames whose iframe tag has no usable src (loaded by script). Form fields carrying an email are reported, never their value.
  if (facts.motion) facts.motion.firstScreenChangesByItself = changesByItself;
  const frameDonate = []; facts.frameHosts = [];
  for (const fr of p.frames()) {
    if (fr === p.mainFrame()) continue; let host = ''; try { host = new URL(fr.url()).hostname; } catch {}
    const el = await fr.frameElement().catch(() => null); const box = el ? await el.boundingBox().catch(() => null) : null;
    if (host) facts.frameHosts.push(`${host}${box ? ` ${Math.round(box.width)}x${Math.round(box.height)}` : ' (not shown)'}`);
    if (host && !/m\.stripe\.network|js\.stripe\.com|pay\.google\.com|recaptcha|hcaptcha|challenges\.cloudflare/.test(host) && box && box.width >= 100 && box.height >= 50 && new RegExp(FORM_SERVICES, 'i').test(fr.url()) && !(facts.frames || []).some((x) => x.host === host)) (facts.frames = facts.frames || []).push({ src: fr.url().split('?')[0].slice(0, 120), host, service: true, width: box ? Math.round(box.width) : 0, height: box ? Math.round(box.height) : 0, top: box ? Math.round(box.y) : null, title: 'found by reading the page frames' });
    const r = await fr.evaluate(() => ({ words: [...document.querySelectorAll('a,button,input[type=submit],input[type=image],[role=button]')].map((e) => (e.innerText || e.value || e.alt || e.getAttribute('aria-label') || '').trim()).filter((t) => /\b(donate|give)\b/i.test(t)).slice(0, 3),
      payForms: [...document.querySelectorAll('form[action]')].filter((f) => /paypal|stripe|donorbox|zeffy|givebutter/i.test(f.action)).map((f) => ({ host: new URL(f.action).hostname, method: f.method, fieldNames: [...f.elements].map((i) => `${i.tagName.toLowerCase()}:${i.type || ''}:${i.name || ''}`).slice(0, 12), emailInForm: [...f.querySelectorAll('input')].some((i) => /@[\w.-]+\.[a-z]{2,}/i.test(i.value || i.getAttribute('value') || '')) || /(@|%40)[\w.-]+\.[a-z]{2,}/i.test(f.getAttribute('action') || '') })) })).catch(() => null);
    if (r && (r.words.length || r.payForms.length)) frameDonate.push({ frameHost: host || '(embedded frame)', words: r.words, paymentForms: r.payForms, top: box ? Math.round(box.y) : null, visible: !!box && box.width > 0 && box.height > 0 });
  }
  if (facts.donate) { facts.donate.inFrames = frameDonate; facts.donate.visible += frameDonate.filter((x) => x.visible && x.words.length).length; facts.donate.inFirstScreen += frameDonate.filter((x) => x.visible && x.words.length && x.top !== null && x.top < VP[vpName][1]).length; }
  facts.frameFormsWithEmail = frameDonate.flatMap((x) => x.paymentForms.filter((f) => f.emailInForm).map((f) => `a form in a frame (${x.frameHost}) sends an email address to ${f.host}`));
  await p.screenshot({ path: shotPath('screen') }).catch(() => {});
  if (flag('--full') || vpName === 'desktop' || vpName === 'phone') await p.screenshot({ path: shotPath('full'), fullPage: true }).catch(() => {});
  const cookies = await ctx.cookies(); const host = new URL(url).hostname.replace(/^www\./, '');
  // The site's own requests, and links to any site (a link to PayPal can carry the organization's or a person's email).
  const emailLikeUrls = [...new Set([...requests.filter((u) => { try { return new URL(u).hostname.endsWith(host); } catch { return false; } }), ...(facts.links || [])].filter((u) => { try { const x = new URL(u); const s = decodeURIComponent(x.pathname + x.search); return /^https?:$/.test(x.protocol) && (/@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(s) || /(gmail|yahoo|hotmail|outlook|icloud)-?(com|net)/i.test(x.pathname)); } catch { return false; } }).map(redact))];
  const full = { url, finalUrl: p.url(), status: resp && resp.status(), headers: resp ? await resp.allHeaders() : {}, loadSeconds: (Date.now() - t0) / 1000, viewport: vpName, browser: opt('--browser', 'chrome'),
    errors: [...new Set(errors)].slice(0, 15), insecureRequests: [...new Set(requests.filter((u) => u.startsWith('http://')))].slice(0, 10), emailLikeUrls, cookies: cookies.map((c) => c.domain),
    ...facts, evidence: [path.basename(shotPath('screen')), path.basename(shotPath('full'))] };
  // W16, W32: a browser error page is a failed capture; an error message on a page that answered 200 is reported (a soft error).
  if (!resp || /^chrome-error:|^about:neterror/.test(p.url())) full.error = `the browser could not load the page (${errors.find((e) => e.startsWith('navigation')) || 'no response'})`;
  const softErr = /\b(50[0-4])\b.{0,30}(error|time ?out)|internal server error|time ?out error|this page isn.t working|site can.t be reached|bad gateway|service (temporarily )?unavailable|error establishing a database connection/i;
  if (!full.error && (softErr.test(facts.title || '') || softErr.test((facts.text || '').slice(0, 400)))) full.softError = ((facts.title || '') + ' | ' + (facts.text || '').slice(0, 120)).replace(/\s+/g, ' ');
  full.content = { copyrightYear: (facts.copyrightYears || []).length ? Math.max(...facts.copyrightYears) : null, newestDate: newestPastDate(facts.dates), reading: readingLevel(facts.readingText, facts.lang) };
  await b.close();
  const { text, links, readingText, dates, copyrightYears, ...rest } = full;
  finish(full, { ...rest, headers: undefined, text: (text || '').slice(0, 600), links: (links || []).length });
  if (full.error) process.exitCode = 1;
}

async function cmdAxe() {
  const { AxeBuilder } = require('@axe-core/playwright');
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(1500);
  const rc = await facts_(p).then((x) => x.robotCheck).catch(() => false);
  if (rc) { await b.close(); return finish({ url, robotCheck: true, violations: [], note: 'A robot check page was shown instead of the site; not scored.' }, { url, robotCheck: true, note: 'robot check page, not scored' }); }
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const v = r.violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, elements: x.nodes.length, sample: x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ').slice(0, 160) }));
  await b.close();
  finish({ url, violations: v }, { url, violations: v.map((x) => `${x.id} (${x.impact}, ${x.elements})`) });
}

// Forms are found again after every load and marked with data-audit-form, so a page that re-draws its forms (W49) costs one form, not the whole command.
// Field groups outside a <form> (a donation form built from page blocks, W42) are tested the same way.
const TAG_FORMS = (H) => {
  document.querySelectorAll('[data-audit-form]').forEach((e) => e.removeAttribute('data-audit-form'));
  const groups = [...document.forms];
  const field = (e) => H.vis(e) && !['hidden', 'submit', 'button', 'image', 'reset'].includes(e.type);
  const loose = [...document.querySelectorAll('input, select, textarea')].filter((e) => field(e) && !e.closest('form'));
  for (const e of loose) {
    if (groups.some((g) => g.contains(e))) continue;
    let n = e.parentElement;
    for (let k = 0; k < 8 && n && n !== document.body; k++, n = n.parentElement) {
      const inside = [...n.querySelectorAll('input, select, textarea')].filter(field);
      if (inside.length >= 2 && n.querySelector('button, [role=button], input[type=submit], a[class*="btn"], a[class*="button"]')) { groups.push(n); break; }
    }
  }
  groups.forEach((g, i) => g.setAttribute('data-audit-form', i));
  return groups.length;
};
const FORM_INVENTORY = (H, form) => {
  const textOf = (n) => (n && n.innerText || '').replace(/\s+/g, ' ').trim();
  const lab = (el) => {
    const byFor = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null;
    const by = el.getAttribute('aria-labelledby') ? el.getAttribute('aria-labelledby').split(/\s+/).map((id) => textOf(document.getElementById(id))).join(' ') : '';
    const tied = textOf(byFor) || textOf(el.closest('label')) || el.getAttribute('aria-label') || by || el.title || '';
    if (tied) return { label: tied.slice(0, 100), labelSource: 'tied to the field' };
    // A visible text just above the field that is not tied to it (W35).
    for (let n = el, k = 0; n && k < 3; n = n.parentElement, k++) for (let s = n.previousElementSibling; s; s = s.previousElementSibling) { const t = textOf(s); if (t && t.length < 80 && !s.querySelector('input, select, textarea')) return { label: t, labelSource: 'visible text not tied to the field' }; else if (t) break; }
    return { label: '', labelSource: el.placeholder ? 'placeholder only' : 'none' };
  };
  const near = (el) => { let n = el; for (let k = 0; k < 4 && n; k++) { n = n.parentElement; const t = n && textOf(n); if (t && t.length < 250) return t.slice(0, 150); } return ''; };
  const fields = [...form.querySelectorAll('input, select, textarea')].filter((e) => e.type !== 'hidden' && (H.vis(e) || ['radio', 'checkbox'].includes(e.type))).map((e) => ({ type: e.type, name: e.name, ...lab(e), placeholder: e.placeholder || '', near: near(e), required: e.required || e.getAttribute('aria-required') === 'true' }));
  const all = [...form.querySelectorAll('button, input[type=submit], input[type=image], [role=button], a')].filter(H.vis);
  const SUBMIT = /submit|send|sign ?up|subscribe|donate|give|apply|register|join|book|reserve|rsvp|enrol|enroll|request|continue|next|pay|go\b|search|save|get started/i;
  // W45: any submit-type control; else a button with submit-like words; else the last button (icon-only arrows count).
  const sub = all.find((x) => ['submit', 'image'].includes(x.type)) || all.find((x) => x.tagName !== 'A' && SUBMIT.test((x.innerText || x.value || x.getAttribute('aria-label') || ''))) || [...all].reverse().find((x) => x.tagName === 'BUTTON' || x.getAttribute('role') === 'button');
  document.querySelectorAll('[data-audit-submit]').forEach((e) => e.removeAttribute('data-audit-submit'));
  if (sub) sub.setAttribute('data-audit-submit', '1');
  const html = form.innerHTML; const text = textOf(form);
  const searchOnly = fields.length > 0 && fields.every((f) => f.type === 'search' || /^(s|q|query|search|keywords?)$/i.test(f.name) || /search/i.test(f.label + ' ' + f.placeholder) || f.type === 'submit');
  return { kind: form.tagName === 'FORM' ? (searchOnly ? 'search' : 'form') : 'fields outside a form', fields,
    buttons: all.map((x) => (x.innerText || x.value || x.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 6),
    submit: sub ? { words: (sub.innerText || sub.value || sub.getAttribute('aria-label') || '(no name)').trim().slice(0, 40), disabled: !!sub.disabled || sub.getAttribute('aria-disabled') === 'true' } : null,
    intro: text.slice(0, 400),
    captcha: /recaptcha|turnstile|hcaptcha|cf-turnstile|g-recaptcha|friendlycaptcha/i.test(html) ? 'in the form' : document.querySelector('.grecaptcha-badge, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"]') ? 'on the page (badge or hidden check)' : false,
    // W47: a check widget that failed in the test browser; the safety lock blocks the requests it needs.
    captchaBlockedByLock: /verification failed|failed to verify|verify you are human|captcha (error|failed)/i.test(text),
    privacyLinkNear: /privacy/i.test(html),
    multiStep: /\bstep\s*\d+(\s*(of|\/)\s*\d+)?\b/i.test(text) || all.some((x) => /^\s*(next|continue)\b/i.test(x.innerText || x.value || '')),
    errorText: (text.match(/[^.]{0,40}\b(error|not found|something went wrong|failed)\b[^.]{0,60}/i) || [null])[0] };
};

async function cmdForms() {
  const out = []; const layers = [];
  const FAKE = { email: 'not-an-email', phone: '555-0100', date: '01/01/2000', zip: '00000', city: 'Testville', number: '1', text: 'Test Person' };
  for (const vp of ['desktop', 'phone']) {
    const b = await openBrowser(); const ctx = await newCtx(b, vp); const p = await ctx.newPage();
    const load = async (again) => {
      if (again) await p.reload({ waitUntil: 'load' }).catch(() => {}); else await go(p, url);
      await p.waitForTimeout(1500); const d = await dismissOverlays(p); for (const c of d.closed) if (!layers.includes(c)) layers.push(c);
      return p.evaluate(helpers(TAG_FORMS)).catch(() => 0);
    };
    const n = await load(false);
    for (let i = 0; i < n; i++) {
      const sel = `[data-audit-form="${i}"]`; let f = p.locator(sel);
      if (!(await f.count())) { await p.evaluate(helpers(TAG_FORMS)).catch(() => 0); if (!(await f.count())) { if (!out.find((o) => o.index === i)) out.push({ index: i, lost: 'the page re-drew its forms; this form could not be found again' }); continue; } }
      const inv = await p.evaluate(`((H, form) => (${FORM_INVENTORY})(H(), form))(${DOM_HELPERS}, document.querySelector('${sel}'))`).catch(() => null);
      if (!inv || !inv.fields.length) continue;
      const item = out.find((o) => o.index === i && !o.lost) || { index: i, ...inv }; if (!out.includes(item)) out.push(item);
      if (inv.kind === 'search') continue; // W13: a search box is listed, not tested as a form
      await f.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
      if (vp === 'desktop') {
        await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-desktop.png`) }).catch(() => {});
        // Fake data only. Never payment, password or file fields. Never Submit, never Enter.
        const inputs = f.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=submit]):not([type=button]):not([type=image]),textarea');
        let email = null; const typed = [];
        const shownTexts = () => f.evaluate((form) => [...form.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => (e.innerText || '').trim()).filter((s) => s && s.length < 160)).catch(() => []);
        const before = new Set(await shownTexts());
        const count = await inputs.count().catch(() => 0);
        for (let k = 0; k < count; k++) {
          const el = inputs.nth(k); if (!(await el.isVisible().catch(() => false))) continue;
          // W52: choose the fake value from the visible label as well as the type, name and placeholder.
          const m = await el.evaluate((e) => { const l = (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label'); let t = l ? l.innerText : ''; if (!t) for (let n = e, k = 0; n && k < 3 && !t; n = n.parentElement, k++) { const s = n.previousElementSibling; if (s && !s.querySelector('input,select,textarea')) t = (s.innerText || '').slice(0, 60); } return [e.type, e.name, e.placeholder, e.getAttribute('aria-label') || '', t].join(' '); }, null, { timeout: 3000 }).catch(() => '');
          if (/(card|cvc|cvv|expir|iban|routing|account|ssn|social security|password|\bpin\b)/i.test(m)) { typed.push('skipped sensitive field'); continue; }
          const val = /e-?mail/i.test(m) ? FAKE.email : /phone|\btel\b|mobile|cell/i.test(m) ? FAKE.phone : /birth|dob|\bdate\b/i.test(m) ? FAKE.date : /zip|postal|post ?code/i.test(m) ? FAKE.zip : /\bcity\b|town/i.test(m) ? FAKE.city : /^number\b/.test(m) ? FAKE.number : FAKE.text;
          if (val === FAKE.email) email = el; await el.fill(val, { timeout: 3000 }).catch(() => {}); typed.push(val);
        }
        // W43: a message is any new visible text after leaving the field, or an element styled as an error.
        const msgs = async (typedVals) => { const now = await shownTexts(); const fresh = now.filter((s) => !before.has(s) && !typedVals.includes(s));
          const styled = await f.evaluate((form) => [...form.querySelectorAll('[role=alert],[aria-live],[class*="error"],[class*="invalid"],[class*="not-valid"],[class*="warning"],[class*="help-block"],[class*="feedback"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim()).filter(Boolean)).catch(() => []);
          const browserMarksInvalid = await f.evaluate((form) => [...form.querySelectorAll('input[type=email]')].some((e) => !e.validity.valid)).catch(() => false);
          return { messages: [...new Set([...styled, ...fresh])].slice(0, 4), browserMarksInvalid }; };
        if (email) { await email.focus().catch(() => {}); await safeKey(p, 'Tab'); await p.waitForTimeout(800); item.invalidEmail = await msgs(Object.values(FAKE)); await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-invalid-email.png`) }).catch(() => {}); await email.fill('test@example.com').catch(() => {}); await email.focus().catch(() => {}); await safeKey(p, 'Tab'); await p.waitForTimeout(500); item.afterFix = await msgs([...Object.values(FAKE), 'test@example.com']); }
        item.otherAnswersKept = (await inputs.evaluateAll((els) => els.map((e) => e.value)).catch(() => [])).filter((v) => Object.values(FAKE).includes(v) && v !== FAKE.email).length;
        item.submitAfterFilling = await f.evaluate(() => { const s = document.querySelector('[data-audit-submit]'); return s ? { disabled: !!s.disabled || s.getAttribute('aria-disabled') === 'true' } : null; }).catch(() => null);
        await load(true); f = p.locator(sel);
        if (!(await f.count())) continue;
      }
      // Keyboard reach from the first field to the submit control (Tab only).
      await p.evaluate(`((H, form) => (${FORM_INVENTORY})(H(), form))(${DOM_HELPERS}, document.querySelector('${sel}'))`).catch(() => null); // marks the submit control again after a reload
      const first = f.locator('input:not([type=hidden]),select,textarea').first();
      await first.focus({ timeout: 3000 }).catch(() => {}); let reached = false; let stops = 0;
      for (; stops < inv.fields.length + 15; stops++) {
        const a = await p.evaluate((s) => { const e = document.activeElement; return { inForm: !!e && !!e.closest(s), submit: !!e && e.hasAttribute('data-audit-submit') }; }, sel).catch(() => ({ inForm: false }));
        if (a.submit) { reached = true; break; } if (!a.inForm && stops > 2) break; await safeKey(p, 'Tab');
      }
      const sub = p.locator('[data-audit-submit="1"]').first();
      await sub.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); const box = await sub.boundingBox({ timeout: 3000 }).catch(() => null);
      const disabled = await sub.evaluate((s) => !!s.disabled || s.getAttribute('aria-disabled') === 'true', null, { timeout: 3000 }).catch(() => null);
      // W53: a Submit that stays grey until the form is filled cannot be reached with Tab; say so instead of reporting a keyboard problem.
      item[vp] = { keyboardReachesSubmit: reached, tabStops: stops, submitVisible: !!box, submitFitsScreen: !!box && box.x >= 0 && box.x + box.width <= VP[vp][0] + 2, submitDisabledUntilFilled: disabled && !reached ? true : undefined };
      if (vp === 'phone') await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-phone.png`) }).catch(() => {});
    }
    await b.close();
  }
  // W47: the check widget needs requests the lock blocks (Turnstile, reCAPTCHA, hCaptcha); the failure shows inside its own frame, not in the page text.
  const captchaBlocked = blocked.some((r) => /challenges\.cloudflare\.com|google\.com\/recaptcha|recaptcha\.net|hcaptcha\.com/i.test(r));
  for (const f of out) if (f.captcha && captchaBlocked) f.captchaBlockedByLock = 'the safety lock blocked the check widget; a person checks it';
  finish({ url, forms: out, layersClosedFirst: layers }, { url, layersClosedFirst: layers, forms: out.map((f) => f.lost ? f : ({ index: f.index, kind: f.kind, fields: f.fields.length, labelled: f.fields.filter((x) => x.labelSource === 'tied to the field').length, labelSources: [...new Set(f.fields.map((x) => x.labelSource))], required: f.fields.filter((x) => x.required).length, submit: f.submit, captcha: f.captcha, captchaBlockedByLock: f.captchaBlockedByLock || undefined, multiStep: f.multiStep || undefined, errorText: f.errorText || undefined, invalidEmail: f.invalidEmail, kept: f.otherAnswersKept, desktop: f.desktop, phone: f.phone, buttons: f.buttons })) });
}

async function cmdMenu() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(1500);
  const dismissed = await dismissOverlays(p);
  // Links a visitor can actually see and press, outside the footer and inside the screen: on top at their own centre, and not inside a
  // see-through layer. A closed menu kept in a hidden layer (WordPress Impreza) is not counted (W39). An opened menu shows as new links.
  const count = () => p.evaluate(helpers((H) => { const out = []; document.querySelectorAll('a[href]').forEach((a, i) => {
    if (H.up(a, H.isFooter) || a.closest('footer')) return; const r = a.getBoundingClientRect();
    if (!H.vis(a) || r.top < 0 || r.top >= innerHeight || r.left < 0 || r.left >= innerWidth) return;
    let op = 1; for (let n = a; n && n !== document.documentElement; n = n.parentElement) { op *= parseFloat(getComputedStyle(n).opacity); if (!(op >= 0.1)) return; }
    const hit = document.elementFromPoint(Math.min(r.left + r.width / 2, innerWidth - 1), Math.min(r.top + r.height / 2, innerHeight - 1));
    if (hit && (a === hit || a.contains(hit))) out.push(i); }); return out; })).catch(() => []);
  const beforeList = await count(); const before = beforeList.length;
  const picked = await p.evaluate(helpers((H) => {
    const bad = /cookie|consent|accept|privacy|language|chat|search|close|cart|account|log ?in|sign ?in|donate|give/i;
    const name = (e) => [e.getAttribute('aria-label'), e.innerText, e.title].filter(Boolean).join(' ').trim();
    // R2: a toggle is a small control, never a header or menu bar whose class happens to contain "menu-toggle".
    const small = (e) => { const r = e.getBoundingClientRect(); return !/^(HEADER|NAV|MAIN|BODY|SECTION|UL|OL)$/.test(e.tagName) && r.width <= 200 && r.height <= 200 && e.querySelectorAll('a[href]').length <= 1; };
    const c = [...document.querySelectorAll('button, a, [role=button], [aria-controls], [aria-expanded], [class*="hamburger"], [class*="menu-toggle"], [class*="nav-toggle"], [class*="m-trigger"], [class*="burger"]')].filter((e) => H.vis(e) && small(e) && !bad.test(name(e)) && !H.up(e, H.isFooter));
    const menuish = (e) => /\b(menu|navigation|nav)\b/i.test(name(e)) || /hamburger|burger|menu-toggle|nav-toggle|m-trigger|navbar-toggler/i.test(typeof e.className === 'string' ? e.className : '');
    const inHeader = (e) => !!(e.closest('header, nav, [role=banner]') || H.up(e, H.isNav));
    const t = c.find((e) => menuish(e) && inHeader(e)) || c.find(menuish) || c.find((e) => inHeader(e) && (e.hasAttribute('aria-expanded') || e.hasAttribute('aria-controls')) && e.getBoundingClientRect().top < 200);
    if (!t) return null; t.setAttribute('data-audit-toggle', '1'); return name(t) || t.tagName; }));
  const t = p.locator('[data-audit-toggle="1"]').first();
  const res = { before, layersClosedFirst: dismissed.closed, layersStillOpen: dismissed.stillOpen };
  if (picked) {
    res.toggleName = picked;
    Object.assign(res, await safeClick(t).catch((e) => ({ clicked: false, refused: 'could not be pressed: ' + e.message.split('\n')[0].slice(0, 80) }))); await p.waitForTimeout(1000); const afterList = await count(); res.afterOpen = afterList.length; res.newLinks = afterList.filter((i) => !beforeList.includes(i)).length;
    await p.screenshot({ path: shotPath('open') }).catch(() => {}); await safeKey(p, 'Escape'); await p.waitForTimeout(500); res.afterEscape = (await count()).length;
    res.opened = res.clicked ? res.newLinks >= 2 : null;
    if (res.clicked && !res.opened) res.unclear = 'the toggle was pressed but no new links appeared; check the screenshot';
  } else res.toggle = 'none found';
  await b.close(); finish({ url, ...res }, { url, ...res });
}

async function cmdKeyboard() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__b = new Map(); for (const e of document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')) { const s = getComputedStyle(e); window.__b.set(e, [s.outlineStyle + s.outlineWidth, s.boxShadow, s.backgroundColor, s.color, s.borderColor, s.textDecorationLine].join('|')); } });
  const dismissed = await dismissOverlays(p);
  await p.evaluate(() => { window.__id = new WeakMap(); window.__n = 0; });
  let seen = 0, hidden = 0, lost = 0, maxLost = 0, stuck = 0, inFrame = 0, last = null, footer = false; const samples = [], repeated = [], ids = [];
  for (let k = 0; k < 60; k++) {
    await safeKey(p, 'Tab'); await p.waitForTimeout(60);
    const f = await p.evaluate(helpers((H) => { const e = document.activeElement; if (!e || e === document.body) return { lost: true };
      if (e.tagName === 'IFRAME') return { frame: true, label: 'inside a frame: ' + (e.title || e.src || '').slice(0, 40) };
      if (/^(VIDEO|AUDIO)$/.test(e.tagName) || (e.shadowRoot && e.shadowRoot.activeElement)) return { frame: true, label: 'inside a media player or widget' }; // Tab moves through its own controls
      if (!window.__id.has(e)) window.__id.set(e, ++window.__n); const s = getComputedStyle(e); const now = [s.outlineStyle + s.outlineWidth, s.boxShadow, s.backgroundColor, s.color, s.borderColor, s.textDecorationLine].join('|');
      return { id: window.__id.get(e), visible: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || window.__b.get(e) !== now, footer: !!(e.closest('footer, [role=contentinfo]') || H.up(e, H.isFooter)),
        label: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 25), what: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : ''}` }; })).catch(() => ({ lost: true }));
    if (f.lost) { lost++; maxLost = Math.max(maxLost, lost); continue; } lost = 0;
    if (f.frame) { inFrame++; last = null; continue; } // Tab moves through a frame's own fields; the page only sees the frame
    seen++; ids.push(f.id); footer = footer || f.footer;
    if (f.id === last) { stuck++; if (repeated.length < 3 && !repeated.includes(f.what + ' "' + f.label + '"')) repeated.push(f.what + ' "' + f.label + '"'); } last = f.id;
    if (!f.visible) { hidden++; if (samples.length < 4) samples.push(f.label); }
  }
  await p.screenshot({ path: shotPath() }).catch(() => {}); await b.close();
  // A trap: focus keeps returning to the same few elements and never reaches the footer.
  const lastIds = new Set(ids.slice(-20)); const possibleTrap = !footer && ids.length >= 20 && lastIds.size <= 3;
  const r = { url, tabStops: seen, noVisibleFocusPercent: seen ? Math.round(100 * hidden / seen) : 0, examples: samples, focusLostInARow: maxLost, repeatedSameElement: stuck, repeatedExamples: repeated, tabsInsideFrames: inFrame, reachedFooter: footer, possibleTrap, layersClosedFirst: dismissed.closed };
  finish(r, r);
}

async function cmdSlow() {
  const b = await openBrowser(); const ctx = await newCtx(b, 'phone'); const p = await ctx.newPage();
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 50000 });
  const t0 = Date.now(); let ready = null, loaded = null; p.on('load', () => { if (loaded === null) loaded = (Date.now() - t0) / 1000; }); p.goto(url, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
  const usable = async () => { for (const fr of p.frames()) if (await fr.evaluate(() => [...document.querySelectorAll('a,button,[role=button],input[type=submit]')].some((a) => /\b(donate|give)\b/i.test(a.innerText || a.value || a.getAttribute('aria-label') || '') && a.getBoundingClientRect().width > 0)).catch(() => false)) return true; return false; };
  // W41: donation forms in frames (GiveWP) can take over 45 s on a slow phone connection.
  while (Date.now() - t0 < 90000) { await p.waitForTimeout(500); if (await usable()) { ready = (Date.now() - t0) / 1000; break; } }
  await p.waitForTimeout(3000); const cls = await p.evaluate(() => window.__cls || 0).catch(() => 0);
  // R4: a donation frame showing a robot check has no Give button to time; say so, so the result is not read as "never usable".
  const robotFrames = []; if (ready === null) for (const fr of p.frames()) { if (fr === p.mainFrame()) continue; let host = ''; try { host = new URL(fr.url()).hostname; } catch {} if (!host || !new RegExp(FORM_SERVICES, 'i').test(fr.url())) continue;
    const hostOf = (f) => { try { return new URL(f.url()).hostname; } catch { return ''; } }; let top = fr; while (top.parentFrame() && top.parentFrame() !== p.mainFrame()) top = top.parentFrame(); const svc = hostOf(top) || host; // name the frame on the page (the donation service), not the robot check inside it
    if (await fr.evaluate(() => { const t = document.body ? document.body.innerText : ''; return t.length < 1500 && /verif(y|ication)|are you (a )?human|captcha|checking your browser|just a moment|security check/i.test(t); }).catch(() => false) && !robotFrames.includes(svc)) robotFrames.push(svc); }
  await p.screenshot({ path: shotPath('slow') }).catch(() => {}); await b.close();
  const r = { url, connection: '~400 kbps, 400 ms latency, phone', donateUsableSeconds: ready, pageLoadedSeconds: loaded, waitedUpToSeconds: 90, ...(ready === null ? { note: robotFrames.length ? `the donation form frame (${robotFrames.join(', ')}) shows a robot check, so its Give button could not be timed` : 'no visible Donate or Give button within 90 s, in the page or its frames' } : {}), robotCheckFrames: robotFrames.length ? robotFrames : undefined, layoutShift: Number(cls.toFixed(3)) }; finish(r, r);
}

async function cmdLinks() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, raw: a.getAttribute('href') || '', text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 60) })));
  let all = null; for (let k = 0; k < 3 && !all; k++) all = await read().catch(async () => { await p.waitForLoadState('load').catch(() => {}); await p.waitForTimeout(1500); return null; }); // the page may navigate or reload while loading
  all = all || [];
  // A link whose address is not a web, email, phone or page-anchor address does nothing when clicked (for example "ttps://" with the "h" missing).
  const badAddress = [...new Map(all.filter((a) => { if (/^\s*#/.test(a.raw)) return false; try { return !/^(https?|mailto|tel|sms|javascript|webcal|data):$/i.test(new URL(a.href).protocol); } catch { return true; } }).map((a) => [a.raw, { url: a.raw.slice(0, 120), status: 'bad address', text: a.text }])).values()];
  const links = [...new Set(all.map((a) => a.href.split('#')[0]).filter((h) => /^https?:/.test(h)))];
  const own = new URL(url).hostname.replace(/^www\./, ''); const results = [];
  for (const u of links.slice(0, 150)) {
    let r = await ctx.request.get(u, { maxRedirects: 5, timeout: 20000, failOnStatusCode: false }).catch(() => null);
    if (r && r.status() === 429) { await p.waitForTimeout(10000); r = await ctx.request.get(u, { maxRedirects: 5, timeout: 20000, failOnStatusCode: false }).catch(() => null); }
    results.push({ url: u, status: r ? r.status() : 0 });
    let host = ''; try { host = new URL(u).hostname.replace(/^www\./, ''); } catch {} await p.waitForTimeout(host === own ? 800 : 200); // polite to the audited site
  }
  await b.close(); results.push(...badAddress);
  // Social networks refuse automated checks (often 400 or 404), so their 4xx answers count as could not verify, as in scoring.md.
  const SOCIAL = /(^|\.)(facebook|instagram|linkedin|twitter|x|youtube|tiktok|threads|pinterest)\.com$/i;
  const cannot = (r) => !r.status || [401, 403, 405, 429, 503, 999].includes(r.status) || (r.status >= 400 && r.status < 500 && (() => { try { return SOCIAL.test(new URL(r.url).hostname); } catch { return false; } })());
  const broken = results.filter((r) => r.status === 'bad address' || (r.status >= 400 && !cannot(r)));
  const unverified = results.filter((r) => r.status !== 'bad address' && cannot(r));
  finish({ url, results }, { url, checked: results.length, broken, couldNotVerify: unverified.map((r) => `${r.url} (${r.status || 'no response'})`) });
}

async function cmdFetch() {
  const b = await openBrowser(); const ctx = await newCtx(b);
  const r = await ctx.request.get(url, { maxRedirects: 5, failOnStatusCode: false }).catch(() => null);
  const body = r ? (await r.text()).slice(0, 20000) : ''; await b.close();
  // W56: the address after redirects, so an http:// fetch shows whether the server moved it to https://.
  const finalUrl = r ? r.url() : null;
  finish({ url, finalUrl, status: r && r.status(), body }, { url, finalUrl, status: r && r.status(), start: body.slice(0, 800) });
}

async function cmdFirstscreen() {
  const visible = flag('--visible');
  const b = await openBrowser('chrome', !visible); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(8000);
  const text = await p.evaluate(() => document.body.innerText).catch(() => '');
  await p.screenshot({ path: shotPath(visible ? 'visible' : 'hidden'), fullPage: true }).catch(() => {}); await b.close();
  const robotCheck = /verif(y|ication)|are you human|just a moment|security check|captcha/i.test(text) && text.length < 1500;
  const r = { url, rendered: text.length > 200 && !robotCheck, robotCheck, amounts: [...new Set(text.match(/\$\s?\d[\d,]*/g) || [])].slice(0, 10), frequency: [...new Set((text.match(/one[- ]time|monthly|yearly|annual/gi) || []).map((s) => s.toLowerCase()))], text: text.slice(0, 1500), note: 'First screen only. Nothing was selected or clicked.' };
  finish(r, { ...r, text: text.slice(0, 500), hint: robotCheck && !visible ? 'Robot check: try again with --visible' : undefined });
}

async function cmdLh() {
  const { spawnSync } = require('child_process');
  const preset = opt('--preset', 'mobile'); const runs = Number(opt('--runs', '1'));
  const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p)) || chromium.executablePath();
  const res = [], failures = [];
  for (let i = 1; i <= runs; i++) {
    const file = path.join(OUT, 'data', `${name}-lh-${preset}-${i}.json`);
    const a = [require.resolve('lighthouse/cli/index.js'), url, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${file}`, '--only-categories=performance,accessibility,seo,best-practices'];
    if (preset === 'desktop') a.push('--preset=desktop');
    spawnSync(process.execPath, a, { env: { ...process.env, CHROME_PATH: chrome }, timeout: 180000 });
    if (!fs.existsSync(file)) { failures.push('Lighthouse wrote no report'); continue; }
    const j = JSON.parse(fs.readFileSync(file, 'utf8')); const A = j.audits || {};
    if (j.runtimeError || !A['largest-contentful-paint'] || A['largest-contentful-paint'].numericValue == null) { failures.push(`Lighthouse could not load the page${j.runtimeError ? ': ' + j.runtimeError.message.slice(0, 100) : ''}`); continue; }
    res.push({ mainContentSeconds: +(A['largest-contentful-paint'].numericValue / 1000).toFixed(1), layoutShift: +A['cumulative-layout-shift'].numericValue.toFixed(3), performance: Math.round(j.categories.performance.score * 100), seo: Math.round(j.categories.seo.score * 100), accessibility: Math.round(j.categories.accessibility.score * 100),
      causes: Object.values(A).filter((x) => x.details && x.details.type === 'opportunity' && (x.details.overallSavingsMs || 0) > 300).sort((x, y) => y.details.overallSavingsMs - x.details.overallSavingsMs).slice(0, 3).map((x) => x.title),
      seoProblems: j.categories.seo.auditRefs.filter((r) => r.weight > 0 && A[r.id] && A[r.id].score !== null && A[r.id].score < 1).map((r) => A[r.id].title), file: path.relative(OUT, file) });
  }
  const sorted = [...res].sort((x, y) => x.mainContentSeconds - y.mainContentSeconds); const mid = sorted[Math.floor((sorted.length - 1) / 2)];
  const r = { url, preset, runs: res.length, error: res.length ? undefined : (failures[0] || 'Lighthouse produced no result'), failedRuns: failures.length || undefined, middle: mid || null, range: res.length ? [sorted[0].mainContentSeconds, sorted[sorted.length - 1].mainContentSeconds] : null, note: 'Lighthouse loads the page only; it does not click or type.' };
  // Name the summary by preset, so mobile and desktop do not overwrite each other.
  const file = path.join(OUT, 'data', `${name}-lh-${preset}.json`);
  fs.writeFileSync(file, JSON.stringify({ ...r, all: res, safety: { blockedRequests: blocked.length } }, null, 1));
  console.log(JSON.stringify({ ...r, data: path.relative(OUT, file) }));
}
async function cmdPsi() {
  const key = process.env.PSI_API_KEY ? `&key=${process.env.PSI_API_KEY}` : '';
  const j = await (await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=performance${key}`)).json();
  if (j.error) { const quota = /quota/i.test(j.error.message); const msg = quota && !key ? 'PageSpeed Insights shared daily quota used up (no PSI_API_KEY set); a person checks at pagespeed.web.dev' : j.error.message; return finish({ url, error: msg, detail: j.error.message }, { url, error: msg.slice(0, 160), hint: 'Set PSI_API_KEY (free key from Google Cloud), or ask the volunteer to use pagespeed.web.dev' }); }
  const pick = (le) => (le && le.metrics && Object.keys(le.metrics).length ? le : null); const le = pick(j.loadingExperience) || pick(j.originLoadingExperience);
  if (!le) return finish({ url, data: null }, { url, data: 'No real-visitor data for this page or site' });
  const m = le.metrics; const r = { url, scope: le === j.loadingExperience ? 'this page' : 'whole site', mainContentSeconds75: m.LARGEST_CONTENTFUL_PAINT_MS && m.LARGEST_CONTENTFUL_PAINT_MS.percentile / 1000, layoutShift75: m.CUMULATIVE_LAYOUT_SHIFT_SCORE && m.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100, responseMs75: m.INTERACTION_TO_NEXT_PAINT && m.INTERACTION_TO_NEXT_PAINT.percentile };
  finish(r, r);
}

// ---------- versions (C55a): read versions from the page, compare with public release data (WordPress.org, npm) ----------
// The audited site only sees one normal page load; the lookups go to WordPress.org and the npm registry.
const isNewer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
async function getJson(u) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function cmdVersions() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await go(p, url); await p.waitForTimeout(2000);
  const facts = await facts_(p).catch(() => ({})); await b.close();
  const sw = facts.software || { wordpressCore: null, wordpress: {}, libraries: {} }; const clues = facts.platformClues || {};
  const platform = clues.builderFromGenerator || clues.builder || (sw.wordpressCore || Object.keys(sw.wordpress).length ? 'WordPress' : null);
  const items = [];
  const add = (kind, name, found, latest, whyUnknown) => {
    const status = !latest ? 'unknown' : isNewer(latest, found) ? 'old' : isNewer(found, latest) ? 'unknown' : 'current';
    const note = status !== 'unknown' ? undefined : latest ? 'the version on the site is newer than the public release; cannot compare' : whyUnknown || 'no public release found';
    items.push({ kind, name, found, latest: latest || null, status, note });
  };
  if (sw.wordpressCore) { const j = await getJson('https://api.wordpress.org/core/version-check/1.7/'); add('platform', 'WordPress', sw.wordpressCore, j && j.offers && j.offers[0] && j.offers[0].current); }
  for (const [k, v] of Object.entries(sw.wordpress)) {
    const [type, slug] = k.split('/'); const kind = type === 'plugins' ? 'plugin' : 'theme';
    // WordPress stamps its own version on files that do not give one, so that number says nothing about the plugin.
    if (v === sw.wordpressCore) { add(kind, slug, v, null, 'the file carries the WordPress version, not its own'); continue; }
    const j = await getJson(kind === 'plugin' ? `https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug]=${slug}&request[fields][sections]=0` : `https://api.wordpress.org/themes/info/1.2/?action=theme_information&request[slug]=${slug}`);
    add(kind, slug, v, j && !j.error && j.version, 'not in the WordPress.org directory (paid, custom or child theme)');
  }
  const managed = /^(Wix|Squarespace|Google Sites|GoDaddy Website Builder|Weebly|Jimdo|Framer|Webflow)$/.test(platform || ''); // R8: hosted builders update themselves
  const shipped = sw.comesWithWordPress || [];
  // On hosted builders (Wix, Squarespace, Google Sites, GoDaddy, Weebly, Jimdo, Framer, Webflow) the libraries belong to the platform, which updates them.
  if (!managed) for (const [lib, v] of Object.entries(sw.libraries)) { if (shipped.includes(lib)) continue; const j = await getJson(`https://registry.npmjs.org/${lib}/latest`); add('library', lib, v, j && j.version); }
  const r = { url, platform, platformUpdatesItself: managed, comesWithWordPress: shipped.map((k) => `${k} ${sw.libraries[k]}`),
    old: items.filter((i) => i.status === 'old').map((i) => `${i.kind} ${i.name} ${i.found} (latest ${i.latest})`),
    current: items.filter((i) => i.status === 'current').map((i) => `${i.kind} ${i.name} ${i.found}`),
    unknown: items.filter((i) => i.status === 'unknown').map((i) => `${i.kind} ${i.name}: ${i.note}`),
    note: 'Versions read from the page code. A plugin or theme file version is usually, not always, the installed version. This is not a security review.' };
  finish({ ...r, items }, r);
}

// ---------- inventory: list the site's pages, group them by page type, pick one sample page per type ----------
function robotsRules(txt) {
  const rules = []; let applies = false, inGroup = false;
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').trim().match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!inGroup) applies = false; inGroup = true; if (v === '*') applies = true; }
    else { inGroup = false; if (applies && (k === 'disallow' || k === 'allow') && v) rules.push({ allow: k === 'allow', path: v }); }
  }
  return rules;
}
function robotsAllows(rules, u) {
  const x = new URL(u); const p = x.pathname + x.search; let best = null;
  for (const r of rules) {
    const re = new RegExp('^' + r.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*'));
    if (re.test(p) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}
async function cmdInventory() {
  const origin = new URL(url).origin; const host = new URL(url).hostname.replace(/^www\./, '');
  // Where the site starts: a Google Site lives under /<domain>/<site>/, a free Wix site under /<site>.
  const sitePath = (() => { const s = new URL(SITE || url); const seg = s.pathname.split('/').filter(Boolean); return s.hostname === 'sites.google.com' ? '/' + seg.slice(0, 2).join('/') : SITE ? s.pathname.replace(/\/$/, '') : ''; })();
  const b = await openBrowser(); const ctx = await newCtx(b);
  // R1: a sitemap that does not answer is tried again after a pause (30 s after a 429); one that still fails is listed in sitemapsFailed.
  const sitemapsFailed = [];
  const get = async (u, failed) => { let r = null; for (let k = 0; k < 2; k++) { r = await ctx.request.get(u, { maxRedirects: 5, timeout: 30000, failOnStatusCode: false }).catch(() => null); await new Promise((s) => setTimeout(s, 300));
    if (r && r.ok()) return (await r.text()).slice(0, 5e6); if (r && [404, 410].includes(r.status())) break; if (k === 0) await new Promise((s) => setTimeout(s, r && r.status() === 429 ? 30000 : 5000)); }
    if (failed) failed.push(`${u} (${r ? r.status() : 'no response'})`); return null; };
  const found = new Map(); // page address -> sitemap label (or null)
  const keep = (u, label) => { try { const x = new URL(u.trim().replace(/[),.;:!?\]]+$/, '')); x.hash = ''; if (x.protocol === 'http:' && url.startsWith('https:')) x.protocol = 'https:'; x.search = ''; if (x.hostname.replace(/^www\./, '') !== host || !/^https?:$/.test(x.protocol)) return;
    if (sitePath && !(x.pathname + '/').startsWith(sitePath + '/')) return; // outside the site (a Google image address, another Google Site)
    if (/\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|webp|svg|ico|mp4|mp3|zip|xml|rss|atom|json|webmanifest|ics|txt|css|js|map|woff2?|ttf)$/i.test(x.pathname) || /\/(wp-admin|wp-json|wp-content|wp-includes|feed|xmlrpc|sitemap[^/]*)(\/|$)/i.test(x.pathname) || /sitesv-images|\/_\/|\/static\//i.test(x.pathname)) return;
    // Never sample shopping, account or login pages, nor author or profile pages (their addresses carry people's user names).
    if (/\/(cart|cart[-_]?page|checkout|basket|account|my-account|login|log-in|signin|sign-in|signup|sign-up|register|wp-login\.php|author|members?|members?-area|profiles?|users?)(\/|$)/i.test(x.pathname)) return;
    if (!found.has(x.href)) found.set(x.href, label); } catch {} };
  // 1. Sitemaps named in robots.txt (or the usual addresses), following one sitemap index level.
  const robotsTxt = (await get(origin + '/robots.txt')) || ''; const rules = robotsRules(robotsTxt);
  const maps = [...robotsTxt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]); const guessed = !maps.length; if (guessed) { const base = url.replace(/\/$/, ''); maps.push(base + '/sitemap.xml', base + '/sitemap_index.xml'); }
  const seen = new Set(), sitemapsRead = [];
  for (let i = 0; i < maps.length && seen.size < 30; i++) {
    if (seen.has(maps[i])) continue; seen.add(maps[i]);
    const xml = await get(maps[i], guessed && i < 2 ? null : sitemapsFailed); if (!xml) continue; sitemapsRead.push(maps[i]); // a guessed address that is missing is normal
    const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
    if (/<sitemapindex/i.test(xml)) { maps.push(...locs.filter((l) => !/image|video|users|author/i.test(l))); continue; }
    // "post-sitemap.xml" (Yoast) -> post; "wp-sitemap-posts-page-1.xml" (WordPress) -> posts-page; "pages-sitemap.xml" (Wix) -> pages
    const label = path.basename(new URL(maps[i]).pathname).replace(/\.xml$/i, '').replace(/^wp-sitemap-/i, '').replace(/[-_]?sitemap\d*$/i, '').replace(/-\d+$/, '').replace(/^[a-z]{2}_[a-z]{2}-/i, ''); // Wix language sitemaps (es_es-pages) are the same page types
    for (const l of locs.slice(0, 3000)) keep(l, label || null);
  }
  // 2. Links on the home page. 3. Pages the scanner crawled, if it ran.
  const p = await ctx.newPage(); await p.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
  for (const l of await p.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href)).catch(() => [])) keep(l, null);
  await b.close();
  // Only the scanner's address fields: its messages cut long addresses short (W28).
  const scan = path.join(OUT, 'scanner.json'); if (fs.existsSync(scan)) for (const m of fs.readFileSync(scan, 'utf8').matchAll(/"(?:url|page|pageUrl|finalUrl)"\s*:\s*"(https?:\/\/[^"\s]+)"/g)) if (!/(…|\.\.\.)$/.test(m[1])) keep(m[1], null);
  // Group by page type: the sitemap's name when the site splits its sitemap by type, otherwise the address pattern.
  // Patterns are read relative to where the site starts (a free Wix site lives under a path such as /name).
  const basePath = sitePath || new URL(url).pathname.replace(/\/$/, '');
  // Language copies (/es/..., /pt-br/...) are the same page type as the original.
  const typeOf = (u, label) => { if (label) return `sitemap: ${label}`; const pn = new URL(u).pathname; let s = (basePath && pn.startsWith(basePath + '/') ? pn.slice(basePath.length) : pn).split('/').filter(Boolean);
    if (s.length > 1 && /^[a-z]{2}(-[a-z]{2})?$/i.test(s[0])) s = s.slice(1);
    return s.length === 1 ? 'top-level page' : /^(19|20)\d{2}$/.test(s[0]) ? 'dated post' : `/${s[0]}/… (${s.length} levels)`; };
  const norm = (u) => { try { const x = new URL(u); x.hash = ''; x.search = ''; return x.href.replace(/\/$/, ''); } catch { return u; } };
  const kpFile = path.join(OUT, 'key-pages.json'); const kp = fs.existsSync(kpFile) ? JSON.parse(fs.readFileSync(kpFile, 'utf8')) : {};
  const covered = new Set([...Object.values(kp.keyPages || {}), ...(kp.menuPages || []), ...(kp.eventPages || [])].filter(Boolean).map(norm));
  const groups = {}; let skippedByRobots = 0;
  for (const [u, label] of found) {
    if (new URL(u).pathname === '/' || norm(u) === norm(url)) continue; // the start page is a key page
    const t = typeOf(u, label); const g = (groups[t] = groups[t] || { type: t, pages: 0, allowed: [] }); g.pages++;
    if (robotsAllows(rules, u)) g.allowed.push(u); else skippedByRobots++;
  }
  const max = Number(opt('--max', '15')); let n = 0;
  const types = Object.values(groups).sort((a, z) => z.pages - a.pages).map((g) => {
    // W12: prefer the original-language copy (no /ar/, /es/ or /pt-br/ in front), whichever sitemap was read first.
    const langCopy = (u) => { const pn = new URL(u).pathname; const seg = (basePath && pn.startsWith(basePath + '/') ? pn.slice(basePath.length) : pn).split('/').filter(Boolean); return seg.length > 0 && /^[a-z]{2}(-[a-z]{2})?$/i.test(seg[0]) ? 1 : 0; };
    const sample = g.allowed.filter((u) => !covered.has(norm(u))).sort((x, y) => langCopy(x) - langCopy(y))[0];
    if (!sample) return { type: g.type, pages: g.pages, sample: null, why: g.allowed.length ? 'only key or menu pages, already checked' : 'robots.txt asks tools not to visit' };
    if (n >= max) return { type: g.type, pages: g.pages, sample: null, why: `over the limit of ${max} page types` };
    return { type: g.type, pages: g.pages, sample, sampleName: `sample_${++n}` };
  });
  const r = { url, sitemaps: sitemapsRead, ...(sitemapsFailed.length ? { sitemapsFailed, hint: 'a sitemap could not be read; run inventory again before choosing key pages' } : {}), robotsRulesForAllTools: rules.length, pagesFound: found.size, skippedByRobots, pageTypes: types.length,
    sampled: types.filter((t) => t.sampleName).map((t) => `${t.sampleName}: ${t.type}, ${t.pages} pages: ${t.sample}`) };
  fs.writeFileSync(path.join(OUT, 'data', 'inventory.json'), JSON.stringify({ ...r, types }, null, 1));
  console.log(JSON.stringify(redactDeep({ ...r, data: 'data/inventory.json' })));
}

// ---------- collect: phase 2 in one go. Reads key-pages.json, writes collection-log.md ----------
// Every row runs this same file as a separate process, so every page visit stays behind the safety lock.
async function cmdCollect() {
  const { spawnSync } = require('child_process');
  const kpFile = path.join(OUT, 'key-pages.json');
  if (!fs.existsSync(kpFile)) { console.error(`No key-pages.json in ${OUT}. Phase 1 writes it.`); process.exit(2); }
  const kp = JSON.parse(fs.readFileSync(kpFile, 'utf8')); const K = kp.keyPages || {};
  if (!K.home) { console.error('key-pages.json has no keyPages.home'); process.exit(2); }
  const only = opt('--rows', null); const want = (row) => !only || only.split(',').map(Number).includes(row);
  const logFile = path.join(OUT, 'collection-log.md'); const counts = { ok: 0, 'Tool error': 0, skipped: 0 };
  if (!fs.existsSync(logFile)) fs.writeFileSync(logFile, '# Collection log\n');
  fs.appendFileSync(logFile, `\n## Run ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC${only ? `, rows ${only}` : ''}\n\n`);
  const log = (row, what, result) => { const line = `- Row ${row} · ${what}: ${result}`; fs.appendFileSync(logFile, line + '\n'); console.log(line); const k = Object.keys(counts).find((c) => result.startsWith(c)); if (k) counts[k]++; };
  const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
  const lastJson = (s) => { const l = String(s || '').trim().split('\n').reverse().find((x) => x.startsWith('{')); try { return l ? JSON.parse(l) : null; } catch { return null; } };
  // Run one command; on 429 (too many requests) wait a minute, on another failure wait 5 s; try once more, then record a Tool error.
  let failsInARow = 0;
  const run = async (row, args) => {
    // W20: after 3 failed commands in a row, wait a minute and check the home page once; if it still does not answer, stop.
    if (failsInARow >= 3) {
      await sleep(60000); const probe = spawnSync(process.execPath, [__filename, 'page', K.home, '--name', 'probe', '--out', OUT], { encoding: 'utf8', timeout: 5 * 60000 });
      const pj = lastJson(probe.stdout);
      if (probe.status !== 0 || !pj || pj.error) { log(row, 'site check', 'Tool error: site not answering after 3 failures in a row; collection stopped. Rerun the remaining rows later with --rows.'); console.log(JSON.stringify({ done: false, stopped: 'site not answering', ...counts, log: 'collection-log.md' })); process.exit(3); }
      failsInARow = 0;
    }
    for (let attempt = 1; ; attempt++) {
      const r = spawnSync(process.execPath, [__filename, ...args, '--out', OUT], { encoding: 'utf8', timeout: 15 * 60000, maxBuffer: 64 * 1024 * 1024 });
      const j = lastJson(r.stdout);
      const tooMany = !!j && j.status === 429;
      const failed = r.status !== 0 || tooMany || (j && (j.error || j.runs === 0));
      if (!failed) { failsInARow = 0; log(row, args.join(' '), j && j.softError ? `ok, but the page shows an error message: ${String(j.softError).slice(0, 100)}` : 'ok'); return j; }
      if (attempt === 2) { failsInARow++; log(row, args.join(' '), `Tool error: ${tooMany ? '429 too many requests, also after waiting a minute' : (j && j.error ? String(j.error).split('\n')[0] : String((j && j.runs === 0 && 'Lighthouse produced no result') || r.stderr || r.error || 'no output').trim().split('\n').pop()).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 160)}`); return j; }
      await sleep(tooMany ? 60000 : 5000);
    }
  };
  const KEYS = ['home', 'donate', 'volunteer', 'programs', 'events', 'contact', 'about', 'news'];
  const pages = (keys) => keys.filter((k) => K[k]).map((k) => [k, K[k]]);
  const skipMissing = (row, keys, what) => keys.filter((k) => !K[k]).forEach((k) => log(row, `${what} ${k}`, `skipped: no ${k} page`));
  const FOUR = ['home', 'donate', 'contact', 'programs'];
  const origin = new URL(K.home).origin; const base = (kp.site || K.home).replace(/\/$/, ''); // a free Wix site lives under a path

  const st = spawnSync(process.execPath, [__filename, 'selftest', '--out', OUT], { encoding: 'utf8', timeout: 120000 });
  if (!/SAFETY LOCK OK/.test(st.stdout || '')) { log(0, 'selftest', 'SAFETY LOCK FAILED: nothing was collected'); console.log(st.stdout || '', st.stderr || ''); process.exit(1); }
  log(0, 'selftest', 'SAFETY LOCK OK');

  if (want(1)) {
    const q = (s) => `"${s}"`; const sh = (c, min) => spawnSync(c, { shell: true, encoding: 'utf8', timeout: min * 60000 });
    if (sh('squirrel --version', 1).status !== 0) log(1, 'squirrelscan', 'skipped: squirrelscan not installed');
    else {
      const a = sh(`squirrel audit ${q(K.home)} --offline -m 100 -f json -o ${q(path.join(OUT, 'scanner.json'))} -y`, 30);
      const c = a.status === 0 ? sh(`squirrel report -i ${q(path.join(OUT, 'scanner.json'))} -f llm -o ${q(path.join(OUT, 'scanner_llm.txt'))}`, 5) : a;
      log(1, 'squirrel audit and report', c.status === 0 ? 'ok' : `Tool error: ${String(c.stderr || c.stdout || 'no output').trim().split('\n').pop().slice(0, 160)}`);
    }
  }
  if (want(2)) { for (const [k, u] of pages(KEYS)) for (const vp of ['desktop', 'phone']) await run(2, ['page', u, '--vp', vp, '--name', k]); skipMissing(2, KEYS, 'page'); }
  if (want(3)) { for (const [k, u] of pages(FOUR)) for (const vp of ['tablet', 'reflow320', 'zoom200']) await run(3, ['page', u, '--vp', vp, '--name', k]); skipMissing(3, FOUR, 'page'); }
  if (want(4)) {
    const done = new Set(Object.values(K).filter(Boolean));
    for (const u of kp.menuPages || []) { if (done.has(u)) { log(4, `page ${u}`, 'skipped: already a key page'); continue; } done.add(u); await run(4, ['page', u]); }
    if (!(kp.menuPages || []).length) log(4, 'menu pages', 'skipped: no menu pages listed');
  }
  if (want(5)) await run(5, ['page', base + '/this-page-does-not-exist-audit-check/', '--name', 'missing_page']);
  // Every key page on the site, not home only. W56: when the browser cannot load the http:// address (Google Sites), a plain fetch shows where the server sends it.
  if (want(6)) {
    // R5: a browser visit (what visitors get; browsers ask for https) and a plain request (what search engines and old links get).
    for (const [k, u] of pages(KEYS)) if (/^https:/.test(u) && new URL(u).origin === origin) { const h = u.replace(/^https:/, 'http:'); await run(6, ['page', h, '--name', `http_${k}`]); await run(6, ['fetch', h, '--name', `http_${k}`]); }
    // R5: up to 3 of the http addresses the scanner says do not redirect, checked the same way, so C46a can settle the scanner's claim.
    let scan = ''; try { scan = (fs.readFileSync(path.join(OUT, 'scanner_llm.txt'), 'utf8').match(/<rule id="security\/http-to-https"[\s\S]*?<\/rule>/) || [''])[0]; } catch {}
    const listed = [...new Set(((scan.match(/^\s*Pages \([^)]*\):\s*(.+)$/m) || [])[1] || '').split(/,\s*/).filter((x) => /^http:\/\//.test(x)))].slice(0, 3); let n = 0;
    for (const h of listed) { await run(6, ['page', h, '--name', `http_scan_${++n}`]); await run(6, ['fetch', h, '--name', `http_scan_${n}`]); }
  }
  if (want(7)) { for (const [k, u] of pages(KEYS)) await run(7, ['axe', u, '--name', k]); for (const [k, u] of pages(['home', 'donate', 'contact'])) await run(7, ['axe', u, '--vp', 'phone', '--name', k]); }
  if (want(8)) { const ks = ['home', 'contact', 'volunteer']; for (const [k, u] of pages(ks)) await run(8, ['keyboard', u, '--name', k]); skipMissing(8, ks, 'keyboard'); }
  if (want(9)) for (const vp of ['phone', 'tablet']) await run(9, ['menu', K.home, '--vp', vp, '--name', 'home']);
  if (want(10)) { // registration and booking forms live on event pages; donation forms on the donate page
    const ks = ['volunteer', 'contact', 'programs', 'events', 'home', 'donate']; for (const [k, u] of pages(ks)) await run(10, ['forms', u, '--name', k]); skipMissing(10, ks, 'forms');
    if ((kp.eventPages || [])[0]) await run(10, ['forms', kp.eventPages[0], '--name', 'event_1']);
  }
  if (want(11)) for (const [k, u] of pages(KEYS)) await run(11, ['links', u, '--name', k]);
  if (want(12)) {
    await run(12, ['fetch', origin + '/robots.txt', '--name', 'robots']);
    let body = ''; try { body = JSON.parse(fs.readFileSync(path.join(OUT, 'data', 'robots-fetch-desktop.json'), 'utf8')).body || ''; } catch {}
    const maps = [...body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]).slice(0, 5); let i = 0;
    for (const sm of maps.length ? maps : [base + '/sitemap.xml']) await run(12, ['fetch', sm, '--name', `sitemap_${++i}`]);
  }
  if (want(13)) {
    for (const preset of ['mobile', 'desktop']) await run(13, ['lh', K.home, '--preset', preset, '--runs', '3', '--name', 'home']);
    for (const [k, u] of pages(['donate', 'contact', 'programs'])) for (const preset of ['mobile', 'desktop']) await run(13, ['lh', u, '--preset', preset, '--runs', '1', '--name', k]);
  }
  if (want(14)) await run(14, ['psi', K.home, '--name', 'home']);
  if (want(15)) { for (const [k, u] of pages(['home', 'donate'])) await run(15, ['slow', u, '--name', k]); skipMissing(15, ['donate'], 'slow'); }
  if (want(16)) for (const [k, u] of pages(FOUR)) { await run(16, ['page', u, '--browser', 'firefox', '--name', `${k}_firefox`]); await run(16, ['page', u, '--browser', 'msedge', '--name', `${k}_edge`]); }
  if (want(17)) {
    // Donation, payment and form widgets in frames on key pages count as outside forms too.
    const listed = new Set((kp.outsideForms || []).map((f) => f.url.split('?')[0]));
    const framed = []; for (const k of KEYS) { try { for (const fr of JSON.parse(fs.readFileSync(path.join(OUT, 'data', `${k}-page-desktop.json`), 'utf8')).frames || []) if (fr.service && !listed.has(fr.src) && !framed.some((x) => x.url === fr.src)) framed.push({ name: `frame_${k}_${fr.host.split('.').slice(-2, -1)[0]}`, url: fr.src }); } catch {} }
    for (const f of [...(kp.outsideForms || []), ...framed.slice(0, 4)]) { const j = await run(17, ['firstscreen', f.url, '--name', `outside_${safeName(f.name)}`]); if (j && j.robotCheck) log(17, `robot check on ${f.url}`, 'a person checks this form (a visible-browser retry needs the organization\'s permission)'); }
    if (!(kp.outsideForms || []).length && !framed.length) log(17, 'outside forms', 'skipped: none listed and no form frames on key pages');
  }
  if (want(18)) {
    let n = 0, ics = 0;
    for (const u of (kp.eventPages || []).slice(0, 5)) {
      const nm = `event_${++n}`; await run(18, ['page', u, '--name', nm]);
      let links = []; try { links = JSON.parse(fs.readFileSync(path.join(OUT, 'data', `${nm}-page-desktop.json`), 'utf8')).links || []; } catch {}
      const cal = links.find((l) => /\.ics(\?|$)|[?&](ical|outlook-ical)=|format=ical/i.test(l));
      // webcal:// is a calendar file served over the web; fetch it as https.
      if (cal && ics < 3) await run(18, ['fetch', cal.replace(/^webcal:\/\//i, 'https://'), '--name', `ics_${++ics}`]);
    }
    if (!n) log(18, 'event pages', 'skipped: no event pages listed');
  }
  if (want(19)) {
    if (!kp.searchUrl) log(19, 'site search', 'skipped: no search box');
    else { let n = 0; for (const t of (kp.searchTerms || []).slice(0, 4)) await run(19, ['page', kp.searchUrl.replace('{term}', encodeURIComponent(t)), '--name', `search_${++n}`]); }
  }
  if (want(20)) {
    await run(20, ['inventory', K.home]);
    let types = []; try { types = JSON.parse(fs.readFileSync(path.join(OUT, 'data', 'inventory.json'), 'utf8')).types || []; } catch {}
    for (const t of types.filter((x) => x.sampleName)) for (const vp of ['desktop', 'phone']) await run(20, ['page', t.sample, '--vp', vp, '--name', t.sampleName]);
  }
  if (want(21)) await run(21, ['versions', K.home, '--name', 'home']);
  console.log(JSON.stringify({ done: true, ...counts, log: 'collection-log.md' }));
}

// ---------- checklist: phase 3 check + review-checklist.md (reads the audit folder only; no browser, no network) ----------
function readCsv(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...b] = rows;
  return b.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
const JOURNEY_STEPS = {
  'Donations': 'On your phone, press Donate, choose an amount and go as far as the step before payment. Stop before typing card details. Do not press Donate or Pay.',
  'Volunteering': 'Open the volunteer form and fill in fake details up to the final button. Do not press it.',
  'Getting help': 'From the help or services page, try each way to ask for help (form, email link, phone, referral page). Note which ones work. Do not send anything.',
  'Events': 'Open one event, start the RSVP or registration and fill in fake details up to the final button. Do not press it.',
  'Contact and newsletters': 'Open the contact form and fill in fake details up to Submit. Do not press it.',
};
async function cmdChecklist() {
  const A = OUT, problems = [];
  const log = readCsv(path.join(A, 'test-log.csv')), findings = readCsv(path.join(A, 'findings.csv')), journeys = readCsv(path.join(A, 'journeys.csv'));
  const state = fs.readFileSync(path.join(A, 'audit-state.md'), 'utf8').replace(/\r\n/g, '\n');
  const lib = {};
  for (const line of fs.readFileSync(path.join(__dirname, '..', 'references', 'checklist.md'), 'utf8').split('\n')) {
    const c = line.split('|').map((s) => s.trim());
    if (/^C\d+[a-z]$/.test(c[1] || '')) lib[c[1]] = { check: c[2], good: c[c.length - 2] };
  }
  const noConf = (s) => s.replace(/^\((high|medium|low)\) /, '');
  const conf = (s) => (s.match(/^\((high|medium|low)\)/) || [, 'high'])[1];
  const shot = (ev) => { const fs_ = ev.split(';').map((s) => s.trim()).filter(Boolean); const p = fs_.find((e) => e.endsWith('.png')); return p ? 'evidence/' + p : fs_[0] || 'none'; };
  const isIssue = (r) => r['Result'] === 'Issue' || r['AI draft result'] === 'Issue';

  // 1. Phase 3 "Done when" checks
  // The template is the list of tests: every test in it must be in the audit's test log.
  const expected = readCsv(path.join(__dirname, '..', 'templates', 'test-log.csv')).map((r) => r['Test ID']);
  if (log.length !== expected.length) problems.push(`test-log.csv has ${log.length} rows, the template has ${expected.length}`);
  for (const id of expected) if (!log.some((r) => r['Test ID'] === id)) problems.push(`${id}: missing from test-log.csv (copy its row from templates/test-log.csv)`);
  const CHECKED = /^(Tool|AI draft|Volunteer \(pending\)|Not automated|Person review \(.+\).*)$/;
  for (const r of log) {
    const id = r['Test ID'], res = r['Result'], sc = r['Score 1-5'], p = (m) => problems.push(`${id}: ${m}`);
    if (!lib[id]) p('not in checklist.md');
    if (!res) p('no Result');
    if (!CHECKED.test(r['Checked by'])) p(`Checked by "${r['Checked by']}" is not one of the allowed values`);
    if (res === 'Pass' && !['4', '5'].includes(sc)) p('Pass needs score 4 or 5');
    if (res === 'Issue' && !['1', '2', '3', '4'].includes(sc)) p('Issue needs score 1 to 4');
    if (!['Pass', 'Issue'].includes(res) && sc) p(`${res} must have no score`);
    if (['Pass', 'Issue'].includes(res)) for (const k of ['Page address (URL)', 'Device and browser', 'Date', 'Evidence']) if (!r[k]) p(`${res} needs ${k}`);
    if (['Not applicable', 'Out of scope'].includes(res) && !r['Notes or reason']) p(`${res} needs a reason in Notes`);
    if (r['Checked by'] === 'AI draft' && !r['Volunteer check']) p('AI draft needs a Volunteer check');
    if (r['Checked by'] === 'Volunteer (pending)' && !r['Volunteer check']) p('person check needs exact steps in Volunteer check');
    if (isIssue(r) && !findings.some((f) => f['Test ID'] === id)) p('Issue has no findings row');
    for (const e of r['Evidence'].split(';').map((s) => s.trim()).filter(Boolean)) {
      if (![path.join(A, e), path.join(A, 'evidence', e)].some((f) => fs.existsSync(f))) p(`evidence file not found: ${e}`);
    }
  }
  const PERSONAL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}|\(?\b\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/;
  for (const [file, rows] of [['test-log.csv', log], ['findings.csv', findings], ['journeys.csv', journeys]]) {
    rows.forEach((r) => { const m = Object.values(r).join(' ').match(PERSONAL); if (m) problems.push(`${file}: personal data "${m[0].slice(0, 3)}…" must be [removed]`); });
  }

  // 2. review-checklist.md (layout: references/review-format.md)
  const site = (state.match(/Website: (\S+)/) || [, '(site)'])[1];
  const keyPages = (state.match(/## Key pages\n([\s\S]*?)\n\n/) || [, '(no key pages table in audit-state.md)'])[1];
  const services = [...state.matchAll(/^\s+- ([^:\n]+): Yes/gm)].map((m) => m[1]).join(', ') || 'none recorded';
  let n = 0; const rid = () => `R-${String(++n).padStart(2, '0')}`;
  const out = [`# Review: ${site}   Reviewer initials: ____   Date: ____`,
    'Safety: never click Submit, Donate, Pay, Register, Subscribe or Send; never press Enter in a form; fake details only. Make no payments and set up no payments.',
    'For each item, fill in "Decision" with Agree, Change or Not sure. If you Change, give the new result and score and say what you saw.', '',
    '## 1. Key pages', '', keyPages, '', `Services the site offers (from the site): ${services}.`, '',
    `### ${rid()} · Key pages and services`, 'Decision: All correct / Some wrong   What is wrong: ______', '', '## 2. Problems found', ''];
  const issues = [];
  for (const r of log) {
    if (r['Checked by'] === 'Tool' && r['Result'] === 'Issue') issues.push({ r, sc: +r['Score 1-5'], who: 'Tool', found: r['Notes or reason'] });
    else if (r['Checked by'] === 'AI draft' && r['AI draft result'] === 'Issue') issues.push({ r, sc: +r['AI draft score'], who: `AI draft (${conf(r['Volunteer check'])})`, found: r['Notes or reason'].replace(/^AI draft: /, '') });
  }
  issues.sort((a, b) => a.sc - b.sc);
  for (const { r, sc, who, found } of issues) {
    const id = r['Test ID'];
    out.push(`### ${rid()} · ${id} ${lib[id].check} · ${who} · Issue ${sc}`, `Found: ${found}`, `Good result: ${lib[id].good}`,
      `Screenshot: ${shot(r['Evidence'])}   Page: ${r['Page address (URL)']}`, `Look at: ${noConf(r['Volunteer check']) || 'Open the page and confirm what Found says.'}`,
      'Decision: ______   (Agree / Change / Not sure)', 'If Change, new result and score: ______   I also checked the live page: yes / no', 'What I saw: ______', '');
  }
  out.push('## 3. Checks only a person can do', '');
  let personChecks = 0;
  for (const r of log) {
    const toolCheck = r['Checked by'] === 'Tool' && r['Result'] !== 'Issue' && r['Volunteer check'];
    if (r['Checked by'] !== 'Volunteer (pending)' && !toolCheck) continue;
    const id = r['Test ID']; personChecks++;
    out.push(`### ${rid()} · ${id} ${lib[id].check} · ${toolCheck ? 'Tool: ' + r['Result'] : 'Person check'}`, `Why: ${r['Notes or reason']}`, `Good result: ${lib[id].good}`,
      `Page: ${r['Page address (URL)'] || site}`, `Do this: ${noConf(r['Volunteer check'])}`,
      'Result: ______ (Pass / Issue / Not applicable / Not verified)   Score: __   Device: my own phone   What I saw: ______', '');
  }
  let openJourneys = 0;
  for (const j of journeys) {
    if (j['Reached step before final button?'] !== 'Not verified') continue;
    openJourneys++;
    out.push(`### ${rid()} · Journey: ${j['Journey']}`, `Why: ${j['Notes or reason']}`, `Do this: ${JOURNEY_STEPS[j['Journey']] || 'Go as far as the step before the final button. Do not press it.'}`,
      'Reached the step before the final button? Yes / Blocked / Not verified / Not applicable   Where I stopped: ______   Note (required if Blocked or Not applicable): ______', '');
  }
  out.push('## 4. Passes and "does not apply"', '');
  let passes = 0;
  for (const r of log) {
    if (r['Checked by'] !== 'AI draft' || !['Pass', 'Not applicable'].includes(r['AI draft result'])) continue;
    passes++;
    out.push(`${rid()} · ${r['Test ID']} ${lib[r['Test ID']].check} · ${r['AI draft result']}${r['AI draft score'] ? ' ' + r['AI draft score'] : ''} · ${r['Notes or reason'].replace(/^AI draft: /, '')} · Decision: Agree / Change`);
  }
  out.push('', 'I skimmed this section and agree with every row I did not change: yes / no', '');
  const text = out.join('\n');
  const m = text.match(PERSONAL); if (m) problems.push(`review-checklist.md: personal data "${m[0].slice(0, 3)}…" must be [removed]`);
  fs.writeFileSync(path.join(A, 'review-checklist.md'), text);
  console.log(JSON.stringify({ wrote: 'review-checklist.md', items: n, problemsFound: issues.length, personChecks, openJourneys, passesAndNotApplicable: passes, problems: problems.length ? problems : 'none' }, null, 1));
  if (problems.length) process.exitCode = 1;
}

const COMMANDS = { lh: cmdLh, psi: cmdPsi, selftest, page: cmdPage, axe: cmdAxe, forms: cmdForms, menu: cmdMenu, keyboard: cmdKeyboard, slow: cmdSlow, links: cmdLinks, fetch: cmdFetch, firstscreen: cmdFirstscreen, versions: cmdVersions, inventory: cmdInventory, collect: cmdCollect, checklist: cmdChecklist };
if (!COMMANDS[cmd] || (!['selftest', 'checklist', 'collect'].includes(cmd) && !url)) {
  const lines = fs.readFileSync(__filename, 'utf8').split('\n'); const end = lines.findIndex((l, i) => i > 0 && !l.startsWith('//'));
  console.error(lines.slice(1, end).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2);
}
COMMANDS[cmd]().catch((e) => { console.error('ERROR ' + e.message.slice(0, 200)); process.exit(1); });
