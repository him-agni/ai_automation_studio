#!/usr/bin/env node
// safe-browser.js: the ONE piece of code in the nonprofit-audit skill.
// Every page visit and form test goes through here, inside a browser with a SAFETY LOCK:
//   Lock 1 (network): only GET/HEAD/OPTIONS leave the browser; GETs that look like sign-ups are blocked; WebSockets never connect.
//   Lock 2 (actions): clicks refuse anything that could submit, pay, sign up or send; keys never include Enter or Space.
// Run `node safe-browser.js selftest` before every audit. It must print "SAFETY LOCK OK".
//
// Commands (all write evidence to --out <audit folder>; stdout is a short JSON summary, the full JSON goes to <out>/data/):
//   selftest
//   page <url> [--vp desktop|tablet|phone|reflow320|zoom200] [--name n] [--browser chrome|firefox|msedge] [--full]
//   axe <url> [--vp desktop|phone] [--name n]
//   forms <url> [--name n]                fake data only; invalid-email test; keyboard reach; phone Submit check
//   menu <url> [--vp phone|tablet]        opens and closes the menu toggle (the only clicks allowed)
//   keyboard <url> [--name n]             Tab only; is focus visible, is it ever lost
//   slow <url> [--name n]                 phone on a slow connection; seconds until Donate is usable
//   links <url> [--name n]                status of every link on the page (slow, polite GETs)
//   fetch <url> [--name n]                status and first 20 KB of a URL (robots.txt, sitemap, .ics)
//   firstscreen <url> [--visible]         first screen of an outside form (donation, tickets). Never clicks.
//   lh <url> [--preset mobile|desktop] [--runs 3]   Lighthouse (loads the page only); prints main-content time, layout shift, scores, causes
//   psi <url>                             real-visitor speed from PageSpeed Insights (set PSI_API_KEY to avoid quota errors)
//   checklist --out <audit>               no browser: checks the phase 3 files and writes review-checklist.md; prints any problems
const fs = require('fs');
const path = require('path');
const http = require('http');

let pw;
try { pw = require('playwright'); } catch { console.error('Run "npm install" in the tools folder first.'); process.exit(2); }
const { chromium, firefox } = pw;

// ---------------- SAFETY LOCK ----------------
const READ_ONLY = new Set(['GET', 'HEAD', 'OPTIONS']);
const SUBMIT_LIKE_GET = /(list-manage\.com\/subscribe|subscribe-post|formResponse|\/(submit|subscribe|signup|register|checkout)(\?|\/|$)|[?&][^=]*=[^&]*(%40|@)[^&]*\.[a-z]{2,})/i;
const RISKY_WORDS = /\b(submit|send|donate|donation|give|pay|payment|checkout|check out|purchase|buy|order|register|registration|sign ?up|subscribe|join|apply|rsvp|book|reserve|confirm|continue|next|proceed|finish|complete|save|post|upload|delete|remove|log ?in|sign ?in|accept|agree|consent|allow|deny|reject|decline|opt ?in|opt ?out)\b/i;  // consent choices are decisions on the visitor's behalf
const RISKY_HOSTS = /(paypal|stripe|zeffy|givebutter|donorbox|classy|bloomerang|networkforgood|eventbrite|square|venmo|cash\.app|google\.com\/forms|forms\.gle|jotform|typeform|wufoo|formstack|mailchimp|constantcontact)/i;
const SAFE_KEYS = new Set(['Tab', 'Shift+Tab', 'Escape']);
const blocked = [];

async function lock(context) {
  await context.route('**/*', (route) => {
    const r = route.request();
    if (READ_ONLY.has(r.method()) && !SUBMIT_LIKE_GET.test(r.url())) return route.continue();
    blocked.push(`${r.method()} ${r.url().replace(/[^&?=/]*(%40|@)[^&]*/g, '[removed]').slice(0, 150)}`);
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
const name = opt('--name', url ? safeName(new URL(url).pathname === '/' ? 'home' : new URL(url).pathname) : 'x');
const redact = (s) => String(s).replace(/[A-Za-z0-9._%+-]+(@|%40)[A-Za-z0-9.-]+\.[a-z]{2,}/g, '[removed]').replace(/\/author\/[^/\s"]*(gmail|yahoo|hotmail|outlook)[^/\s"]*/gi, '/author/[removed]');
fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
const shotPath = (suffix) => path.join(OUT, 'evidence', `${name}-${cmd}-${vpName}${suffix ? '-' + suffix : ''}.png`);
function finish(full, summary) {
  const file = path.join(OUT, 'data', `${name}-${cmd}-${vpName}.json`);
  full.safety = { blockedRequests: blocked.length };
  fs.writeFileSync(file, JSON.stringify(full, null, 1));
  console.log(redact(JSON.stringify({ ...summary, blockedRequests: blocked.length, data: path.relative(OUT, file) })));
}
async function openBrowser(kind = opt('--browser', 'chrome'), headless = true) {
  if (kind === 'firefox') return firefox.launch({ headless });
  return chromium.launch({ channel: kind === 'msedge' ? 'msedge' : 'chrome', headless });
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

const FACTS = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const cw = document.documentElement.clientWidth; const text = document.body ? document.body.innerText : '';
  const notFooter = (a) => !a.closest('footer, [class*="footer"], [id*="footer"]');
  const menu = [...document.querySelectorAll('a[href]')].filter((a) => notFooter(a) && (a.closest('header, nav, [role=navigation], [class*="menu"], [class*="nav"], [class*="header"]') || a.getBoundingClientRect().top + scrollY < 220));
  const donate = [...document.querySelectorAll('a, button')].filter((a) => /\b(donate|give)\b/i.test(a.innerText || a.getAttribute('aria-label') || ''));
  const imgs = [...document.querySelectorAll('img')].filter((i) => vis(i) && i.getBoundingClientRect().width > 40);
  const ph = text.match(/(\[\s*(google form link|form link|link here|link|insert[^\]]*|tbd|placeholder|your [^\]]*)\s*\]|lorem ipsum|\bTBD\b|\bcoming soon\b)/i);
  return {
    title: document.title, metaDescription: (document.querySelector('meta[name="description"]') || {}).content || '', canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
    robotsMeta: (document.querySelector('meta[name="robots"]') || {}).content || '', lang: document.documentElement.lang,
    headings: [...document.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => `${h.tagName}: ${h.innerText.trim().slice(0, 70)}`).slice(0, 25),
    sidewaysScrollPx: document.documentElement.scrollWidth - cw,
    menuLinks: menu.filter(vis).map((a) => (a.innerText || a.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 40), menuLinksInCode: menu.length,
    homeLink: [...document.querySelectorAll('a[href]')].some((a) => { try { const u = new URL(a.href); return u.origin === location.origin && u.pathname === '/'; } catch { return false; } }),
    donate: { visible: donate.filter(vis).length, inFirstScreen: donate.filter((a) => vis(a) && a.getBoundingClientRect().top < innerHeight).length, inCode: donate.length, targets: [...new Set(donate.map((a) => a.getAttribute('href')).filter(Boolean))].slice(0, 5) },
    images: { count: imgs.length, noAlt: imgs.filter((i) => i.getAttribute('alt') === null).length, emptyAlt: imgs.filter((i) => i.getAttribute('alt') === '').length, fileNameAlt: imgs.map((i) => i.getAttribute('alt') || '').filter((a) => /(img_|dsc|screenshot|\.(jpe?g|png))/i.test(a)).slice(0, 5) },
    videos: [...document.querySelectorAll('video, iframe[src*="youtube"], iframe[src*="vimeo"]')].map((v) => ({ src: (v.currentSrc || v.src || '').slice(0, 80), captions: v.tagName === 'VIDEO' ? v.querySelectorAll('track').length : 'check on player' })),
    motion: { carousels: document.querySelectorAll('[class*="carousel"],[class*="slider"],[class*="swiper"],[class*="slick"]').length, pauseControls: [...document.querySelectorAll('button')].filter((b) => /pause|stop/i.test(b.innerText + (b.getAttribute('aria-label') || ''))).length },
    structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j['@graph'] || j).map((x) => x['@type']); } catch { return 'invalid'; } }).flat(),
    socialTags: [...document.querySelectorAll('meta[property^="og:"]')].map((m) => m.getAttribute('property')),
    forms: [...document.querySelectorAll('form')].map((f) => ({ fields: f.querySelectorAll('input:not([type=hidden]),select,textarea').length, method: f.method })),
    documents: [...document.querySelectorAll('a[href]')].filter((a) => /\.(pdf|docx?)(\?|$)/i.test(a.href)).map((a) => a.href).slice(0, 10),
    privacyLinks: [...new Set([...document.querySelectorAll('a[href]')].filter((a) => /privacy/i.test(a.innerText + a.href)).map((a) => a.href))],
    cookieBanner: [...document.querySelectorAll('div,section,aside')].filter((d) => vis(d) && /cookie/i.test(d.innerText || '') && (d.innerText || '').length < 800 && /(accept|reject|decline|manage)/i.test(d.innerText || '')).map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 160))[0] || null,
    contactShown: { emails: (text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g) || []).length, mailtoLinks: document.querySelectorAll('a[href^="mailto:"]').length, phones: (text.match(/\(?\b\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g) || []).length, telLinks: document.querySelectorAll('a[href^="tel:"]').length, poBoxOrStreet: (text.match(/P\.?\s?O\.?\s?Box\s+\d+|\d{1,5}\s+[A-Z][a-z]+\s(St|Street|Rd|Road|Ave|Avenue|Blvd|Dr|Drive|Way)\b/g) || []).length },
    placeholderText: ph ? text.substr(Math.max(0, ph.index - 40), 120).replace(/\s+/g, ' ') : null,
    urgentHelpWords: /\b(911|988|emergency|crisis|hotline|urgent)\b/i.test(text),
    platformClues: (() => { const h = document.documentElement.outerHTML; const gen = [...document.querySelectorAll('meta[name="generator"]')].map((m) => m.content).join(' ');
      // The site's own generator tag wins over guesses from page code (Wix pages contain words like "elementor").
      const fromGen = /wix/i.test(gen) ? 'Wix' : /squarespace/i.test(gen) ? 'Squarespace' : /elementor/i.test(gen) ? 'Elementor' : /webflow/i.test(gen) ? 'Webflow' : /drupal/i.test(gen) ? 'Drupal' : /joomla/i.test(gen) ? 'Joomla' : null;
      return { generator: [...document.querySelectorAll('meta[name="generator"]')].map((m) => m.content).slice(0, 3), builderFromGenerator: fromGen,
      plugins: [...new Set([...h.matchAll(/wp-content\/plugins\/([a-z0-9-]+)\//g)].map((m) => m[1]))].slice(0, 15), themes: [...new Set([...h.matchAll(/wp-content\/themes\/([a-z0-9-]+)\//g)].map((m) => m[1]))],
      builder: fromGen || (/thrive-visual-editor|tve_editor|tcb-/.test(h) ? 'Thrive Architect' : /elementor/.test(h) ? 'Elementor' : /et_pb_/.test(h) ? 'Divi' : /static\.wixstatic\.com/.test(h) ? 'Wix' : /squarespace/i.test(h) ? 'Squarespace' : /wp-block-/.test(h) ? 'WordPress block editor' : null) }; })(),
    links: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href))].slice(0, 300),
    text: text.slice(0, 12000),
  };
};

async function cmdPage() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  const errors = []; const requests = []; const status = {};
  p.on('pageerror', (e) => errors.push('page error: ' + String(e).slice(0, 150)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_BLOCKED_BY_CLIENT/.test(m.text())) errors.push(m.text().slice(0, 150)); });
  p.on('request', (r) => requests.push(r.url()));
  const t0 = Date.now(); let resp = null;
  try { resp = await p.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { errors.push('navigation: ' + e.message.slice(0, 100)); }
  await p.waitForTimeout(2000);
  const facts = await p.evaluate(FACTS).catch((e) => ({ error: e.message }));
  await p.screenshot({ path: shotPath('screen') }).catch(() => {});
  if (flag('--full') || vpName === 'desktop' || vpName === 'phone') await p.screenshot({ path: shotPath('full'), fullPage: true }).catch(() => {});
  const cookies = await ctx.cookies(); const host = new URL(url).hostname.replace(/^www\./, '');
  const emailLikeUrls = [...new Set([...requests, ...(facts.links || [])].filter((u) => { try { const x = new URL(u); const s = decodeURIComponent(x.pathname + x.search); return x.hostname.endsWith(host) && !u.startsWith('mailto:') && (/@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(s) || /(gmail|yahoo|hotmail|outlook|icloud)-?(com|net)/i.test(x.pathname)); } catch { return false; } }).map(redact))];
  const full = { url, finalUrl: p.url(), status: resp && resp.status(), headers: resp ? await resp.allHeaders() : {}, loadSeconds: (Date.now() - t0) / 1000, viewport: vpName, browser: opt('--browser', 'chrome'),
    errors: [...new Set(errors)].slice(0, 15), insecureRequests: [...new Set(requests.filter((u) => u.startsWith('http://')))].slice(0, 10), emailLikeUrls, cookies: cookies.map((c) => c.domain),
    ...facts, evidence: [path.basename(shotPath('screen')), path.basename(shotPath('full'))] };
  await b.close();
  const { text, links, ...rest } = full;
  finish(full, { ...rest, headers: undefined, text: (text || '').slice(0, 600), links: (links || []).length });
}

async function cmdAxe() {
  const { AxeBuilder } = require('@axe-core/playwright');
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const v = r.violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, elements: x.nodes.length, sample: x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ').slice(0, 160) }));
  await b.close();
  finish({ url, violations: v }, { url, violations: v.map((x) => `${x.id} (${x.impact}, ${x.elements})`) });
}

async function cmdForms() {
  const out = [];
  for (const vp of ['desktop', 'phone']) {
    const b = await openBrowser(); const ctx = await newCtx(b, vp); const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
    const n = await p.locator('form').count();
    for (let i = 0; i < n; i++) {
      const f = p.locator('form').nth(i);
      const inv = await f.evaluate((form) => {
        const lab = (el) => { const l = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null; return ((l && l.innerText) || (el.closest('label') || {}).innerText || el.getAttribute('aria-label') || '').trim().slice(0, 100); };
        const near = (el) => { let n = el; for (let k = 0; k < 4 && n; k++) { n = n.parentElement; const t = n && (n.innerText || '').trim(); if (t && t.length < 250) return t.replace(/\s+/g, ' ').slice(0, 150); } return ''; };
        return { fields: [...form.querySelectorAll('input,select,textarea')].filter((e) => e.type !== 'hidden').map((e) => ({ type: e.type, name: e.name, label: lab(e), placeholder: e.placeholder || '', near: near(e), required: e.required || e.getAttribute('aria-required') === 'true' })),
          buttons: [...form.querySelectorAll('button,input[type=submit],a,[role=button]')].map((x) => (x.innerText || x.value || '').trim()).filter(Boolean).slice(0, 5), intro: (form.innerText || '').replace(/\s+/g, ' ').slice(0, 400), captcha: /recaptcha|turnstile|hcaptcha/i.test(form.innerHTML), privacyLinkNear: /privacy/i.test(form.innerHTML) };
      });
      if (!inv.fields.length) continue;
      const item = out.find((o) => o.index === i) || { index: i, ...inv }; if (!out.includes(item)) out.push(item);
      await f.scrollIntoViewIfNeeded().catch(() => {});
      if (vp === 'desktop') {
        await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-desktop.png`) }).catch(() => {});
        // Fake data only. Never payment, password or file fields. Never Submit, never Enter.
        const inputs = f.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=submit]),textarea');
        let email = null; const typed = [];
        for (let k = 0; k < await inputs.count(); k++) {
          const el = inputs.nth(k); if (!(await el.isVisible().catch(() => false))) continue;
          const m = await el.evaluate((e) => [e.type, e.name, e.placeholder, e.getAttribute('aria-label') || ''].join(' '));
          if (/(card|cvc|cvv|expir|iban|routing|account|ssn|password|pin\b)/i.test(m)) { typed.push('skipped sensitive field'); continue; }
          const val = /email/i.test(m) ? 'not-an-email' : /phone|tel/i.test(m) ? '555-0100' : /birth|dob|date/i.test(m) ? '01/01/2000' : /zip|postal/i.test(m) ? '00000' : 'Test Person';
          if (/email/i.test(m)) email = el; await el.fill(val, { timeout: 3000 }).catch(() => {}); typed.push(val);
        }
        const msgs = () => f.evaluate((form) => ({ messages: [...form.querySelectorAll('[role=alert],[aria-live],[class*="error"],[class*="invalid"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 4), browserMarksInvalid: [...form.querySelectorAll('input[type=email]')].some((e) => !e.validity.valid) }));
        if (email) { await email.focus(); await safeKey(p, 'Tab'); await p.waitForTimeout(800); item.invalidEmail = await msgs(); await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-invalid-email.png`) }).catch(() => {}); await email.fill('test@example.com'); await email.focus(); await safeKey(p, 'Tab'); await p.waitForTimeout(500); item.afterFix = await msgs(); }
        item.otherAnswersKept = (await inputs.evaluateAll((els) => els.map((e) => e.value))).filter((v) => v === 'Test Person' || v === '555-0100').length;
        await p.reload({ waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1000);
      }
      // Keyboard reach from the first field to a submit-like control (Tab only).
      const first = p.locator('form').nth(i).locator('input:not([type=hidden]),select,textarea').first();
      await first.focus().catch(() => {}); let reached = false; let stops = 0;
      for (; stops < inv.fields.length + 15; stops++) {
        const a = await p.evaluate((idx) => { const e = document.activeElement; return { inForm: !!e && e.closest('form') === document.forms[idx], submitLike: !!e && (e.type === 'submit' || /submit|send|sign ?up|subscribe|donate|apply|register|join/i.test(e.innerText || e.value || '')) }; }, i);
        if (a.submitLike && a.inForm) { reached = true; break; } if (!a.inForm && stops > 2) break; await safeKey(p, 'Tab');
      }
      const sub = p.locator('form').nth(i).locator('button,input[type=submit],a,[role=button]').filter({ hasText: /submit|send|sign ?up|subscribe|donate|apply|register|join/i }).first();
      await sub.scrollIntoViewIfNeeded().catch(() => {}); const box = await sub.boundingBox().catch(() => null);
      item[vp] = { keyboardReachesSubmit: reached, tabStops: stops, submitVisible: !!box, submitFitsScreen: !!box && box.x >= 0 && box.x + box.width <= VP[vp][0] + 2 };
      if (vp === 'phone') await p.screenshot({ path: path.join(OUT, 'evidence', `${name}-form${i}-phone.png`) }).catch(() => {});
    }
    await b.close();
  }
  finish({ url, forms: out }, { url, forms: out.map((f) => ({ index: f.index, fields: f.fields.length, labelled: f.fields.filter((x) => x.label).length, required: f.fields.filter((x) => x.required).length, invalidEmail: f.invalidEmail, kept: f.otherAnswersKept, desktop: f.desktop, phone: f.phone, buttons: f.buttons })) });
}

async function cmdMenu() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1500);
  const count = () => p.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => !a.closest('footer,[class*="footer"]') && (a.closest('header,nav,[role=navigation],[class*="menu"],[class*="nav"],[class*="header"]') || a.getBoundingClientRect().top < 220)).filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.top < innerHeight && getComputedStyle(a).visibility !== 'hidden'; }).length);
  const before = await count();
  // Prefer controls named as a menu; skip cookie, consent and language widgets.
  const t = p.locator('[aria-label*="menu" i]:visible, button:visible:has-text("Menu"), [class*="hamburger"]:visible, [class*="m-trigger"]:visible, [class*="menu-toggle"]:visible, [class*="nav-toggle"]:visible, [aria-controls]:visible, [aria-expanded]:visible')
    .filter({ hasNotText: /cookie|consent|accept|privacy|language/i }).first();
  const res = { before };
  if (await t.count()) {
    res.toggleName = await t.evaluate((e) => (e.getAttribute('aria-label') || e.innerText || '').trim());
    Object.assign(res, await safeClick(t)); await p.waitForTimeout(1000); res.afterOpen = await count();
    await p.screenshot({ path: shotPath('open') }).catch(() => {}); await safeKey(p, 'Escape'); await p.waitForTimeout(500); res.afterEscape = await count();
  } else res.toggle = 'none found';
  await b.close(); finish({ url, ...res }, { url, ...res });
}

async function cmdKeyboard() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' }).catch(() => {}); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__b = new Map(); for (const e of document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')) { const s = getComputedStyle(e); window.__b.set(e, [s.outlineStyle + s.outlineWidth, s.boxShadow, s.backgroundColor, s.color, s.borderColor, s.textDecorationLine].join('|')); } });
  let seen = 0, hidden = 0, lost = 0, maxLost = 0, stuck = 0, last = null; const samples = [];
  for (let k = 0; k < 60; k++) {
    await safeKey(p, 'Tab'); await p.waitForTimeout(60);
    const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return { lost: true }; const s = getComputedStyle(e); const now = [s.outlineStyle + s.outlineWidth, s.boxShadow, s.backgroundColor, s.color, s.borderColor, s.textDecorationLine].join('|'); return { key: e.tagName + (e.getAttribute('href') || '') + Math.round(e.getBoundingClientRect().top), visible: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || window.__b.get(e) !== now, label: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 25) }; });
    if (f.lost) { lost++; maxLost = Math.max(maxLost, lost); continue; } lost = 0; seen++;
    if (f.key === last) stuck++; last = f.key; if (!f.visible) { hidden++; if (samples.length < 4) samples.push(f.label); }
  }
  await p.screenshot({ path: shotPath() }).catch(() => {}); await b.close();
  const r = { url, tabStops: seen, noVisibleFocusPercent: seen ? Math.round(100 * hidden / seen) : 0, examples: samples, focusLostInARow: maxLost, repeatedSameElement: stuck };
  finish(r, r);
}

async function cmdSlow() {
  const b = await openBrowser(); const ctx = await newCtx(b, 'phone'); const p = await ctx.newPage();
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 50000 });
  const t0 = Date.now(); let ready = null; p.goto(url, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
  while (Date.now() - t0 < 45000) { await p.waitForTimeout(500); if (await p.evaluate(() => [...document.querySelectorAll('a,button')].some((a) => /\b(donate|give)\b/i.test(a.innerText || '') && a.getBoundingClientRect().width > 0)).catch(() => false)) { ready = (Date.now() - t0) / 1000; break; } }
  await p.waitForTimeout(3000); const cls = await p.evaluate(() => window.__cls || 0).catch(() => 0); await b.close();
  const r = { url, connection: '~400 kbps, 400 ms latency, phone', donateUsableSeconds: ready, layoutShift: Number(cls.toFixed(3)) }; finish(r, r);
}

async function cmdLinks() {
  const b = await openBrowser(); const ctx = await newCtx(b); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' }).catch(() => {});
  const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href.split('#')[0]).filter((h) => /^https?:/.test(h)))]);
  const results = [];
  for (const u of links.slice(0, 150)) {
    const r = await ctx.request.get(u, { maxRedirects: 5, timeout: 20000, failOnStatusCode: false }).catch(() => null);
    results.push({ url: u, status: r ? r.status() : 0 }); await p.waitForTimeout(200);
  }
  await b.close();
  const broken = results.filter((r) => r.status >= 400 && ![401, 403, 405, 429, 503, 999].includes(r.status));
  const unverified = results.filter((r) => !r.status || [401, 403, 405, 429, 503, 999].includes(r.status));
  finish({ url, results }, { url, checked: results.length, broken, couldNotVerify: unverified.map((r) => `${r.url} (${r.status || 'no response'})`) });
}

async function cmdFetch() {
  const b = await openBrowser(); const ctx = await newCtx(b);
  const r = await ctx.request.get(url, { maxRedirects: 5, failOnStatusCode: false }).catch(() => null);
  const body = r ? (await r.text()).slice(0, 20000) : ''; await b.close();
  finish({ url, status: r && r.status(), body }, { url, status: r && r.status(), start: body.slice(0, 800) });
}

async function cmdFirstscreen() {
  const visible = flag('--visible');
  const b = await openBrowser('chrome', !visible); const ctx = await newCtx(b); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {}); await p.waitForTimeout(8000);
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
  const res = [];
  for (let i = 1; i <= runs; i++) {
    const file = path.join(OUT, 'data', `${name}-lh-${preset}-${i}.json`);
    const a = [require.resolve('lighthouse/cli/index.js'), url, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${file}`, '--only-categories=performance,accessibility,seo,best-practices'];
    if (preset === 'desktop') a.push('--preset=desktop');
    spawnSync(process.execPath, a, { env: { ...process.env, CHROME_PATH: chrome }, timeout: 180000 });
    if (!fs.existsSync(file)) continue;
    const j = JSON.parse(fs.readFileSync(file, 'utf8')); const A = j.audits;
    res.push({ mainContentSeconds: +(A['largest-contentful-paint'].numericValue / 1000).toFixed(1), layoutShift: +A['cumulative-layout-shift'].numericValue.toFixed(3), performance: Math.round(j.categories.performance.score * 100), seo: Math.round(j.categories.seo.score * 100), accessibility: Math.round(j.categories.accessibility.score * 100),
      causes: Object.values(A).filter((x) => x.details && x.details.type === 'opportunity' && (x.details.overallSavingsMs || 0) > 300).sort((x, y) => y.details.overallSavingsMs - x.details.overallSavingsMs).slice(0, 3).map((x) => x.title),
      seoProblems: j.categories.seo.auditRefs.filter((r) => r.weight > 0 && A[r.id] && A[r.id].score !== null && A[r.id].score < 1).map((r) => A[r.id].title), file: path.relative(OUT, file) });
  }
  const sorted = [...res].sort((x, y) => x.mainContentSeconds - y.mainContentSeconds); const mid = sorted[Math.floor((sorted.length - 1) / 2)];
  const r = { url, preset, runs: res.length, middle: mid || null, range: res.length ? [sorted[0].mainContentSeconds, sorted[sorted.length - 1].mainContentSeconds] : null, note: 'Lighthouse loads the page only; it does not click or type.' };
  // Name the summary by preset, so mobile and desktop do not overwrite each other.
  const file = path.join(OUT, 'data', `${name}-lh-${preset}.json`);
  fs.writeFileSync(file, JSON.stringify({ ...r, all: res, safety: { blockedRequests: blocked.length } }, null, 1));
  console.log(JSON.stringify({ ...r, data: path.relative(OUT, file) }));
}
async function cmdPsi() {
  const key = process.env.PSI_API_KEY ? `&key=${process.env.PSI_API_KEY}` : '';
  const j = await (await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile&category=performance${key}`)).json();
  if (j.error) return finish({ url, error: j.error.message }, { url, error: j.error.message.slice(0, 160), hint: 'Set PSI_API_KEY, or ask the volunteer to use pagespeed.web.dev' });
  const pick = (le) => (le && le.metrics && Object.keys(le.metrics).length ? le : null); const le = pick(j.loadingExperience) || pick(j.originLoadingExperience);
  if (!le) return finish({ url, data: null }, { url, data: 'No real-visitor data for this page or site' });
  const m = le.metrics; const r = { url, scope: le === j.loadingExperience ? 'this page' : 'whole site', mainContentSeconds75: m.LARGEST_CONTENTFUL_PAINT_MS && m.LARGEST_CONTENTFUL_PAINT_MS.percentile / 1000, layoutShift75: m.CUMULATIVE_LAYOUT_SHIFT_SCORE && m.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100, responseMs75: m.INTERACTION_TO_NEXT_PAINT && m.INTERACTION_TO_NEXT_PAINT.percentile };
  finish(r, r);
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
  if (log.length !== 85) problems.push(`test-log.csv has ${log.length} rows, expected 85`);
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

const COMMANDS = { lh: cmdLh, psi: cmdPsi, selftest, page: cmdPage, axe: cmdAxe, forms: cmdForms, menu: cmdMenu, keyboard: cmdKeyboard, slow: cmdSlow, links: cmdLinks, fetch: cmdFetch, firstscreen: cmdFirstscreen, checklist: cmdChecklist };
if (!COMMANDS[cmd] || (!['selftest', 'checklist'].includes(cmd) && !url)) { console.error(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 23).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
COMMANDS[cmd]().catch((e) => { console.error('ERROR ' + e.message.slice(0, 200)); process.exit(1); });
