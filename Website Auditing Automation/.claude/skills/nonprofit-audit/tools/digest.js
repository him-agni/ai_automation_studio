// Phase 3 digest: prints the measured facts each Tool rule in references/scoring.md needs, one line per fact, from <audit folder>/data.
// Usage: node digest.js <audit folder>            all facts
//        node digest.js <audit folder> text home-page-desktop ...   the visible text of those captures (emails and phone numbers masked)
// Read-only: it never visits a site.
const fs = require('fs'), path = require('path');
const A = process.argv[2], D = path.join(A, 'data');
const red = (s) => String(s).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g, '[email]').replace(/\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/g, '[phone]');
const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(D, f + '.json'), 'utf8')); } catch { return null; } };
const files = fs.readdirSync(D).map((f) => f.replace(/\.json$/, ''));
if (process.argv[3] === 'text') { for (const f of process.argv.slice(4)) { const d = J(f); console.log(`== ${f} ${d && d.url}\n` + red((d && (d.text || '')) || '').replace(/\n\s*\n+/g, '\n')); } process.exit(0); }
const out = (k, v) => console.log(`${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const KEY = ['home', 'donate', 'volunteer', 'programs', 'events', 'contact', 'about', 'news'];
const pageFiles = files.filter((f) => /-page-/.test(f));
const kp = (() => { try { return JSON.parse(fs.readFileSync(path.join(A, 'key-pages.json'), 'utf8')); } catch { return {}; } })();
out('keyPages', kp.keyPages);
// C1a
for (const n of ['home', 'programs']) for (const v of ['desktop', 'phone']) { const d = J(`${n}-page-${v}`); if (d) out(`C1a ${n} ${v}`, d.donate); }
out('C1a key pages no visible donate', KEY.filter((n) => { const d = J(`${n}-page-desktop`); return d && d.donate && !d.donate.visible; }));
// C25a / links
const bad = []; for (const f of files.filter((f) => /-links-/.test(f))) { const d = J(f); for (const r of (d.results || [])) if (r.status !== 200) bad.push(`${f.split('-')[0]}: ${r.status} ${r.url}${r.error ? ' ' + r.error : ''}`); }
out('C25a non-200 links', [...new Set(bad)]);
// C25b
// Desktop captures only: phone menus sit behind a toggle, and C30b scores them.
const nav = []; for (const f of pageFiles.filter((f) => /^_|^sample_|^event_/.test(f) && /-desktop$/.test(f))) { const d = J(f); if (!d) continue; const ml = (d.menuLinks || []).length; if (d.status === 200 && (ml < 3 || !d.homeLink)) nav.push(`${f}: status ${d.status}, menuLinks ${ml}, homeLink ${d.homeLink}, ${d.url}`); if (d.status !== 200) nav.push(`${f}: status ${d.status} ${d.url}`); }
out('C25b weak nav pages (menu/sampled/event, desktop)', nav);
const noLink = new Set(); for (const f of pageFiles.filter((f) => /-desktop$/.test(f))) for (const x of (J(f) || {}).menuItemsNoLink || []) noLink.add(x); out('C25b menu items with no link', [...noLink]);
const ht = J('home-page-desktop'); if (ht) out('C25b home menu targets', ht.menuTargets);
const mp = J('missing_page-page-desktop'); if (mp) out('C25c', { status: mp.status, title: mp.title, links: mp.links, homeLink: mp.homeLink, menu: (mp.menuLinks || []).length, finalUrl: mp.finalUrl });
// C30a / C35a reflow
const side = []; for (const f of pageFiles) { const d = J(f); if (d && d.sidewaysScrollPx > 5) side.push(`${f}: ${d.sidewaysScrollPx}px`); } out('C30a/C35a sideways >5px', side);
for (const v of ['phone', 'tablet']) { const d = J(`home-menu-${v}`); if (d) { const { safety, ...rest } = d; out(`C30b menu ${v}`, rest); } }
// C32a
for (const n of ['home', 'donate', 'contact', 'programs']) { const c = J(`${n}-page-desktop`); for (const b of ['firefox', 'edge']) { const d = J(`${n}_${b}-page-desktop`); if (!d || !c) continue; const pe = (x) => (x.errors || []).filter((e) => /page error/.test(e)).length; out(`C32a ${n} ${b}`, `status ${d.status}/${c.status} menu ${(d.menuLinks || []).length}/${(c.menuLinks || []).length} donateVis ${d.donate && d.donate.visible}/${c.donate && c.donate.visible} pageErrors ${pe(d)}/${pe(c)}`); } }
// C33a / C35a contrast
for (const f of files.filter((f) => /-axe-/.test(f))) { const d = J(f); out(`C33a ${f}`, d.error ? 'ERROR ' + d.error : (d.violations || []).map((v) => `${v.impact}:${v.id}(${v.elements})`)); }
for (const f of files.filter((f) => /-keyboard-/.test(f))) { const d = J(f); out(`C34a ${f}`, { tabStops: d.tabStops, noVis: d.noVisibleFocusPercent, lost: d.focusLostInARow, repeated: d.repeatedSameElement, examples: d.repeatedExamples, reachedFooter: d.reachedFooter, possibleTrap: d.possibleTrap, layersClosedFirst: d.layersClosedFirst, err: d.error }); }
// C36
for (const f of files.filter((f) => /-lh-(mobile|desktop)$/.test(f))) { const d = J(f); out(`C36 ${f}`, d.error ? 'ERROR ' + d.error : { lcp: d.middle && d.middle.mainContentSeconds, cls: d.middle && d.middle.layoutShift, perf: d.middle && d.middle.performance, seo: d.middle && d.middle.seo, range: d.range, causes: [...new Set((d.all || [d.middle]).flatMap((x) => x.causes || []))], seoProblems: d.middle && d.middle.seoProblems }); }
const psi = J('home-psi-desktop'); if (psi) out('C37a', psi.error ? 'ERROR ' + psi.error.slice(0, 80) : psi);
for (const f of files.filter((f) => /-slow-/.test(f))) { const { safety, ...rest } = J(f) || {}; out(`C38a ${f}`, rest); }
// C39a
const SET = /Failed to fetch|NetworkError|Network Error|Network request failed|status of 429|could not save|Could not save|real-time|Chat SDK|WebSocket/i;
let aside = 0; const kept = {};
for (const f of pageFiles.filter((f) => !/_firefox|_edge|reflow|zoom|tablet|missing|^http_|^outside/.test(f))) { const d = J(f); for (const e of (d && d.errors) || []) { if (SET.test(e)) aside++; else (kept[e.slice(0, 140)] = kept[e.slice(0, 140)] || []).push(f); } }
out('C39a set aside', aside); for (const [e, fs_] of Object.entries(kept)) out('C39a kept', `${/page error/.test(e) ? 'PAGE ERROR ' : ''}${e.replace(/\n/g, ' ')} [${fs_.length} files e.g. ${fs_[0]}]`);
// C39b
const ph = [], docs = new Set(); for (const f of pageFiles) { const d = J(f); if (!d) continue; if (d.placeholderText) ph.push(`${f}: ${d.placeholderText}`); for (const x of d.documents || []) docs.add(typeof x === 'string' ? x : JSON.stringify(x)); }
out('C39b placeholder', ph); out('documents', [...docs]);
for (const f of files.filter((f) => /firstscreen/.test(f))) { const d = J(f); out(`firstscreen ${f}`, { url: d.url, rendered: d.rendered, robotCheck: d.robotCheck, status: d.status, amounts: d.amounts, frequency: d.frequency, text: red((d.text || '').replace(/\n+/g, ' / ').slice(0, 400)), error: d.error }); }
// C42a
const titles = {}, noDesc = [], long = [], noTitle = [];
for (const f of pageFiles.filter((f) => /-desktop$/.test(f) && !/_firefox|_edge|missing|^http_|^outside|^donate/.test(f))) { const d = J(f); if (!d || d.status !== 200) continue; if (!d.title) noTitle.push(f); else { (titles[d.title] = titles[d.title] || new Set()).add(d.url); if (d.title.length > 65) long.push(`${f} (${d.title.length})`); } if (!d.metaDescription) noDesc.push(f); }
out('C42a no title', noTitle); out('C42a no description', noDesc); out('C42a long titles', long); out('C42a duplicate titles', Object.entries(titles).filter(([, s]) => s.size > 1).map(([t, s]) => `${t} x${s.size}`));
// C42b
const rb = J('robots-fetch-desktop'); if (rb) out('C42b robots', `${rb.status} ${(rb.body || '').replace(/\n/g, ' | ').slice(0, 300)}`);
for (const f of files.filter((f) => /^sitemap_/.test(f))) { const d = J(f); out(`C42b ${f}`, `${d.status} ${d.url} ${(d.body || '').length} chars`); }
const canon = []; for (const n of KEY) { const d = J(`${n}-page-desktop`); if (d) canon.push(`${n}: canon ${d.canonical === d.finalUrl ? 'self' : d.canonical || 'NONE'}${d.robotsMeta ? ' robots ' + d.robotsMeta : ''}`); } out('C42b canonical', canon);
// C42c
const hm = J('home-page-desktop'); const homeLinks = new Set(((hm && hm.links) || []).map((l) => l.replace(/\/$/, '')));
out('C42c key status', KEY.map((n) => { const d = J(`${n}-page-desktop`); return d ? `${n} ${d.status}${homeLinks.has((kp.keyPages && kp.keyPages[n] || '').replace(/\/$/, '')) ? '' : ' (not linked from home)'}` : `${n} -`; }));
// C46
for (const f of files.filter((f) => /^http_.*-(page|fetch)-/.test(f))) { // W56: a fetch stands in when the browser could not load the http:// address
  const hh = J(f); if (hh) out(`C46a ${f}`, `${hh.url} -> ${hh.finalUrl} ${hh.status}${/^http:/.test(hh.finalUrl || '') ? ' STAYS ON HTTP' : ''}`); }
if (hm) { out('C46a hsts', Object.keys(hm.headers || {}).filter((h) => /strict-transport/i.test(h)).map((h) => hm.headers[h])); }
const ins = [], eml = []; for (const f of pageFiles) { const d = J(f); if (!d) continue; if ((d.insecureRequests || []).length) ins.push(`${f}: ${d.insecureRequests.slice(0, 3).join(' ')}`); if ((d.emailLikeUrls || []).length) eml.push(`${f}: ${d.emailLikeUrls.length}`); if ((d.frameFormsWithEmail || []).length) eml.push(`${f}: ${d.frameFormsWithEmail.join('; ')}`); }
out('C46a insecure', ins); out('C46b emailLikeUrls', eml); if (hm) out('C46b home cookies', (hm.cookies || []).length);
const ver = J('home-versions-desktop'); if (ver) out('C55a', { platform: ver.platform, updatesItself: ver.platformUpdatesItself, old: ver.old, current: ver.current, unknown: ver.unknown, cww: ver.comesWithWordPress });
// C56
if (hm) out('C56a home copyright', hm.content && hm.content.copyrightYear); const nw = J('news-page-desktop'); out('C56a news newest', nw ? nw.content && nw.content.newestDate : 'no news page');
out('C56b grades', KEY.map((n) => { const d = J(`${n}-page-desktop`); return d && d.content && d.content.reading ? `${n}: ${d.content.reading.grade} (${d.content.reading.words}w)` : `${n}: -`; }));
// AI draft facts
for (const n of KEY) { const d = J(`${n}-page-desktop`); if (!d) continue; out(`page ${n}`, { url: d.finalUrl, status: d.status, title: d.title, h: (d.headings || []).slice(0, 6), images: d.images, videos: (d.videos || []).length, motion: d.motion, structured: d.structuredData, social: (d.socialTags || []).length, privacy: d.privacyLinks, donateWidgets: d.donateWidgets, frameHosts: d.frameHosts, cookieBanner: d.cookieBanner, cookieChoices: d.cookieChoices, overlays: d.overlays, search: d.search, contact: d.contactShown, urgent: d.urgentHelp, lang: d.lang, forms: d.forms, loadSeconds: d.loadSeconds }); }
for (const f of files.filter((f) => /-forms-/.test(f))) { const d = J(f); out(`forms ${f}`, d.error ? 'ERROR ' + d.error : Object.assign((d.forms || []).filter((x) => x.kind !== 'search').map((x) => (x.lost ? x : { kind: x.kind, submit: x.submit, multiStep: x.multiStep, errorText: x.errorText, captchaBlockedByLock: x.captchaBlockedByLock, fields: (x.fields || []).map((y) => `${y.type}:${y.label || '(ph)' + y.placeholder}${y.required ? '*' : ''}`), buttons: x.buttons, captcha: x.captcha, privacyNear: x.privacyLinkNear, invalidMsgs: x.invalidEmail && x.invalidEmail.messages, browserInvalid: x.invalidEmail && x.invalidEmail.browserMarksInvalid, kept: x.otherAnswersKept, desk: x.desktop, phone: x.phone })), { layersClosedFirst: d.layersClosedFirst })); }
const inv = J('inventory'); if (inv) out('inventory', { pagesFound: inv.pagesFound, pageTypes: inv.pageTypes, skippedByRobots: inv.skippedByRobots, sampled: inv.sampled, err: inv.error });
