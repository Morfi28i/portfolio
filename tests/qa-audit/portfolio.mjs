// Full QA audit of the portfolio (static one-page site, EN / AR / ES). Read-only: no source edits.
//   node tests/qa-audit/portfolio.mjs [baseURL]      default http://localhost:5318
import { suite, overflow, smallTargets, axe, hasAxe, VIEWPORTS } from './lib.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = (process.argv[2] || 'http://localhost:5318').replace(/\/$/, '');
const S = suite('portfolio', join(HERE, 'results-portfolio'));
const setLang = l => localStorage.setItem('morfi-lang', l);
// never let the contact form open WhatsApp for real: record the URL instead
const trapOpen = () => { window.__opened = []; window.open = u => { window.__opened.push(u); return { opener: 1 }; }; };
const go = async (p, wait = 1200) => { await p.goto(BASE + '/'); await p.waitForLoadState('load'); await p.waitForTimeout(wait); };
const revealAll = p => p.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in', 'visible', 'is-in')));

await S.start();
console.log('QA — portfolio @ ' + BASE);

// ─── 1 static: translations complete ───
{
  const src = readFileSync(join(HERE, '../../i18n.js'), 'utf8');
  const keysOf = name => { const m = src.match(new RegExp(`\\n  ${name}: \\{([\\s\\S]*?)\\n  \\}`)); return new Set(m ? [...m[1].matchAll(/"([a-zA-Z0-9_.-]+)"\s*:/g)].map(x => x[1]) : []); };
  const en = keysOf('en'), ar = keysOf('ar'), es = keysOf('es');
  const html = readFileSync(join(HERE, '../../index.html'), 'utf8');
  const used = new Set([...html.matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)].map(m => m[1]));
  const miss = l => [...used].filter(k => !l.has(k));
  S.rec('10-i18n', `every data-i18n key exists in EN/AR/ES (${used.size} keys used)`, miss(en).length + miss(ar).length + miss(es).length ? 'fail' : 'ok', { en: miss(en), ar: miss(ar), es: miss(es) });
  const only = [...en].filter(k => !ar.has(k) || !es.has(k));
  S.rec('10-i18n', 'the three dictionaries have the same keys', only.length ? 'warn' : 'ok', only.slice(0, 10));
}

// ─── 2 functional: load, languages, links ───
for (const l of ['en', 'ar', 'es']) {
  const p = await S.page({ init: setLang, arg: l }); await go(p);
  const st = await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, h1: document.querySelectorAll('h1').length, title: document.title }));
  S.rec('2-functional', `loads in ${l.toUpperCase()} without JS errors`, p.errors.length ? 'fail' : 'ok', p.errors.slice(0, 4));
  S.rec('10-i18n', `${l}: lang/dir attributes`, st.lang.startsWith(l) && st.dir === (l === 'ar' ? 'rtl' : 'ltr') ? 'ok' : 'fail', st);
  if (st.h1 !== 1) S.rec('13-seo', `${l}: exactly one <h1>`, 'fail', `found ${st.h1}`);
  await revealAll(p); await p.waitForTimeout(500);
  const left = await p.evaluate(l => [...document.querySelectorAll('[data-i18n]')].filter(e => e.offsetParent && /^[a-z]+(\.[a-zA-Z0-9]+)+$/.test(e.textContent.trim())).map(e => e.textContent.trim()).slice(0, 5), l);
  S.rec('10-i18n', `${l}: no raw i18n keys shown on the page`, left.length ? 'fail' : 'ok', left);
  await p.context().close();
}
{
  // switching language keeps the scroll position and persists after reload (init only seeds the first visit)
  const p = await S.page({ init: () => { if (!sessionStorage.getItem('qa')) { sessionStorage.setItem('qa', 1); localStorage.setItem('morfi-lang', 'en'); } } }); await go(p);
  await p.evaluate(() => document.getElementById('web')?.scrollIntoView()); await p.waitForTimeout(500);
  const y0 = await p.evaluate(() => scrollY);
  await p.click('.hud[data-lang=ar]').catch(() => p.click('[data-lang=ar]')); await p.waitForTimeout(800);
  const y1 = await p.evaluate(() => scrollY);
  await p.reload(); await p.waitForTimeout(1200);
  const after = await p.evaluate(() => document.documentElement.lang);
  S.rec('10-i18n', 'language choice survives a reload', after.startsWith('ar') ? 'ok' : 'fail', after);
  S.rec('2-functional', 'switching language does not jump the page', Math.abs(y1 - y0) < 200 ? 'ok' : 'warn', { before: y0, after: y1 });
  // theme toggle persists
  const t0 = await p.evaluate(() => document.documentElement.dataset.theme); await p.click('#themeBtn'); await p.waitForTimeout(400);
  const t1 = await p.evaluate(() => document.documentElement.dataset.theme); await p.reload(); await p.waitForTimeout(1000);
  const t2 = await p.evaluate(() => document.documentElement.dataset.theme);
  S.rec('7-ui', 'theme toggle switches and persists', t0 !== t1 && t1 === t2 ? 'ok' : 'fail', { t0, t1, t2 });
  // nav anchors
  const anchors = await p.$$eval('a[href^="#"]', as => [...new Set(as.map(a => a.getAttribute('href')))].filter(h => h.length > 1));
  const dead = await p.evaluate(a => a.filter(h => !document.querySelector(h)), anchors);
  S.rec('2-functional', `in-page links point at real sections (${anchors.length})`, dead.length ? 'fail' : 'ok', dead);
  await p.context().close();
}

// ─── 3 forms: contact → WhatsApp ───
{
  const p = await S.page({ init: () => { localStorage.setItem('morfi-lang', 'ar'); window.__opened = []; window.open = u => { window.__opened.push(u); return { opener: 1 }; }; } });
  await go(p); await p.evaluate(() => document.getElementById('contactForm').scrollIntoView()); await p.waitForTimeout(600);
  await p.click('#contactForm [type=submit], #contactForm button:not([type=button])'); await p.waitForTimeout(300);
  const inv = await p.evaluate(() => ({ invalid: [...document.querySelectorAll('#contactForm .invalid')].map(e => e.name || e.id), focus: document.activeElement?.name || document.activeElement?.id, opened: window.__opened.length }));
  S.rec('3-forms', 'empty submit: flags name, service and message, focuses the first, sends nothing', inv.invalid.length >= 3 && !inv.opened && inv.focus ? 'ok' : 'fail', inv);
  const msg = await p.evaluate(() => [...document.querySelectorAll('#contactForm .invalid')].map(e => (e.getAttribute('aria-invalid') || e.querySelector('input[aria-invalid=true]')?.getAttribute('aria-invalid') || '-') + ' / described:' + !!e.getAttribute('aria-describedby')));
  S.rec('9-a11y', 'invalid fields are announced (aria-invalid + message)', msg.every(m => m.startsWith('true') || m.includes('described:true')) ? 'ok' : 'warn', msg);
  await p.fill('#contactForm [name=name]', '   '); await p.fill('#contactForm [name=message]', '   ');
  await p.click('#contactForm [type=submit], #contactForm button:not([type=button])'); await p.waitForTimeout(300);
  S.rec('3-forms', 'whitespace-only name/message are rejected', !(await p.evaluate(() => window.__opened.length)) ? 'ok' : 'fail');
  const name = 'مورفي 🎬 <b>"&amp;\'</b>', long = 'رسالة طويلة جدًا '.repeat(700);
  await p.fill('#contactForm [name=name]', name); await p.fill('#contactForm [name=message]', long);
  await p.check('#contactForm input[name=service] >> nth=0', { force: true });
  await p.click('#contactForm [type=submit], #contactForm button:not([type=button])'); await p.click('#contactForm [type=submit], #contactForm button:not([type=button])').catch(() => {}); await p.waitForTimeout(1800);
  const opened = await p.evaluate(() => window.__opened);
  const text = opened[0] ? decodeURIComponent(new URL(opened[0]).searchParams.get('text') || '') : '';
  S.rec('3-forms', 'valid submit opens one WhatsApp link (double click = one)', opened.length === 1 ? 'ok' : 'fail', `${opened.length} opened`);
  S.rec('14-data', 'Arabic, emoji and symbols reach the message unchanged', text.includes(name) ? 'ok' : 'fail', text.slice(0, 120));
  S.rec('3-forms', 'a very long message still gives a usable WhatsApp link', (opened[0] || '').length < 8000 ? 'ok' : 'warn', `link is ${(opened[0] || '').length} characters (wa.me / some phones cut links around 4–8k)`);
  await p.context().close();
}

// ─── 5 security: external links ───
{
  const p = await S.page(); await go(p);
  const bad = await p.$$eval('a[target=_blank]', as => as.filter(a => !/noopener|noreferrer/.test(a.rel)).map(a => a.href));
  S.rec('5-security', 'every target=_blank link has rel=noopener', bad.length ? 'warn' : 'ok', bad);
  const links = await p.$$eval('a[href]', as => [...new Set(as.map(a => a.href))]);
  const imgs = await p.$$eval('img[src], source[srcset], video[src], link[rel*=icon]', es => [...new Set(es.map(e => e.currentSrc || e.src || e.href || e.srcset))].filter(Boolean));
  const broken = [];
  for (const u of [...imgs, ...links.filter(h => h.startsWith(BASE) && !h.includes('#'))]) { const r = await p.request.get(u).catch(e => ({ status: () => e.message })); if (r.status() !== 200) broken.push(`${u} → ${r.status()}`); }
  S.rec('13-seo', `images, icons and local files all load (${imgs.length})`, broken.length ? 'fail' : 'ok', broken);
  const ext = links.filter(h => /^https?:/.test(h) && !h.startsWith(BASE)); const extBad = [];
  for (const u of ext) { const r = await p.request.get(u, { timeout: 15000 }).catch(e => ({ status: () => 'ERR ' + e.message.slice(0, 50) })); const s = r.status(); if (typeof s === 'string' || s >= 400) extBad.push(`${u} → ${s}`); }
  S.rec('13-seo', `external links reachable (${ext.length})`, extBad.length ? 'warn' : 'ok', extBad);
  const meta = await p.evaluate(() => ({ title: document.title, desc: document.querySelector('meta[name=description]')?.content?.length, canon: document.querySelector('link[rel=canonical]')?.href || null, og: document.querySelector('meta[property="og:image"]')?.content, ogUrl: document.querySelector('meta[property="og:url"]')?.content || null, tw: document.querySelector('meta[name="twitter:card"]')?.content || null, ld: !!document.querySelector('script[type="application/ld+json"]') }));
  S.rec('13-seo', 'share/SEO tags: title, description, canonical, og:url, og:image, twitter card, JSON-LD', meta.canon && meta.ogUrl && meta.tw && meta.og ? 'ok' : 'warn', meta);
  await p.context().close();
}

// ─── 8 responsive ───
{
  const bad = [], tiny = {};
  for (const l of ['en', 'ar']) for (const [w, h] of VIEWPORTS) {
    const p = await S.page({ viewport: { width: w, height: h }, init: setLang, arg: l }); await go(p, 900); await revealAll(p); await p.waitForTimeout(300);
    const o = await overflow(p); if (o.over > 1) bad.push(`${l} ${w}×${h}: +${o.over}px ${o.bad.join(', ')}`);
    if (w === 375) { tiny[l] = (await smallTargets(p, 24)).slice(0, 8); tiny[l + '44'] = (await smallTargets(p, 44)).length; }
    if ([320, 375, 1440].includes(w)) await S.shot(p, `${l}-${w}`);
    await p.context().close();
  }
  S.rec('8-responsive', `no horizontal scroll: 2 languages × ${VIEWPORTS.length} viewports`, bad.length ? 'fail' : 'ok', bad.slice(0, 8));
  S.rec('8-responsive', 'no tap target under 24×24 px on a 375 px phone', (tiny.en.length + tiny.ar.length) ? 'warn' : 'ok', tiny);
  { // a real phone (touch pointer): 44px best practice; inline links inside a sentence are exempt
    const ph = await S.page({ viewport: { width: 375, height: 812 }, init: setLang, arg: 'en', ctx: { isMobile: true, hasTouch: true } }); await go(ph);
    const l44 = (await smallTargets(ph, 44));
    const inl = await ph.evaluate(() => [...document.querySelectorAll('.dev-credit a')].length);
    S.rec('8-responsive', 'tap targets at least 44×44 px on a touch phone (best practice)', l44.length > inl ? 'warn' : 'ok', { under44: l44, inlineCreditLinks: inl });
    await ph.context().close();
  }
  const z = await S.page({ viewport: { width: 640, height: 400 }, init: setLang, arg: 'ar' }); await go(z); const zo = await overflow(z);
  S.rec('8-responsive', '200% zoom (640 css px) has no horizontal scroll', zo.over > 1 ? 'fail' : 'ok', zo); await z.context().close();
  S.rec('8-responsive', 'Firefox + WebKit (Safari)', 'unverified', 'only Chromium installed — needs `npx playwright install firefox webkit`');
}

// ─── 9 accessibility ───
{
  if (!hasAxe) S.rec('9-a11y', 'axe-core', 'unverified', 'not installed');
  else for (const [l, scheme] of [['en', 'dark'], ['ar', 'dark'], ['en', 'light']]) {
    const p = await S.page({ scheme, init: ([l, s]) => { localStorage.setItem('morfi-lang', l); localStorage.setItem('morfi-theme', s); }, arg: [l, scheme] });
    await go(p, 1500); await revealAll(p); await p.waitForTimeout(800);
    const v = await axe(p);
    S.rec('9-a11y', `axe-core WCAG 2.2 AA (${l}, ${scheme})`, v.some(x => ['critical', 'serious'].includes(x.impact)) ? 'fail' : v.length ? 'warn' : 'ok', v.map(x => `${x.id} (${x.impact}, ${x.n}) e.g. ${x.targets[0]}`));
    await p.context().close();
  }
  const p = await S.page({ init: setLang, arg: 'en' }); await go(p);
  const noRing = []; let trap = 0, last = '';
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press('Tab');
    const f = await p.evaluate(async () => { const e = document.activeElement; if (!e || e === document.body) return null;
      const ring = x => { if (!x) return false; const cs = getComputedStyle(x); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; };
      // a focus style that is not an outline (e.g. an animated underline) still counts if focusing changes the look
      const look = x => { const cs = getComputedStyle(x); return [cs.backgroundSize, cs.backgroundImage, cs.borderBottomColor, cs.borderColor, cs.color].join('|'); };
      const settle = () => new Promise(r => setTimeout(r, 450)); // let focus transitions finish
      await settle(); const focused = look(e); e.blur(); await settle(); const blurred = look(e); e.focus(); const changed = focused !== blurred;
      const r = e.getBoundingClientRect(); const hidden = r.width < 4 || r.height < 4 || getComputedStyle(e).opacity === '0';
      const vis = ring(e) || changed || (hidden && (ring(e.nextElementSibling) || ring(e.closest('label'))));
      window.__k = (window.__k || 0) + 1; if (!e.dataset.qaId) e.dataset.qaId = window.__k;
      return { id: e.dataset.qaId, el: e.tagName.toLowerCase() + (e.name ? '[name=' + e.name + ']' : '') + (e.id ? '#' + e.id : ''), vis }; });
    if (f && !f.vis) noRing.push(f.el); if (f && f.id === last) trap++; last = f?.id || '';
  }
  S.rec('9-a11y', 'every Tab stop shows a focus ring (60 stops)', noRing.length ? 'fail' : 'ok', [...new Set(noRing)].slice(0, 10));
  S.rec('9-a11y', 'no keyboard trap', trap > 5 ? 'fail' : 'ok', `${trap} repeated stops`);
  await p.context().close();
  const rm = await S.page({ reduced: true, init: setLang, arg: 'en' }); await go(rm, 1500);
  const anim = await rm.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).map(a => a.animationName || String(a.effect?.target?.className)).slice(0, 8));
  S.rec('9-a11y', 'prefers-reduced-motion: no endless animations', anim.length ? 'warn' : 'ok', anim);
  await rm.context().close();
}

// ─── 11 performance ───
{
  const p = await S.page({ init: setLang, arg: 'en' });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now(); await p.goto(BASE + '/'); await p.waitForSelector('h1'); const tH = Date.now() - t0; await p.waitForLoadState('load'); const tL = Date.now() - t0;
  const kb = await p.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0) / 1024));
  S.rec('11-performance', 'slow 4G + 4× CPU: page usable', tL < 8000 ? 'ok' : 'warn', { h1Ms: tH, loadMs: tL, kB: kb });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const big = await p.$$eval('img', is => is.filter(i => i.naturalWidth > 2 * (i.clientWidth || 1) * devicePixelRatio && i.naturalWidth > 800).map(i => `${i.src.split('/').pop()} ${i.naturalWidth}px shown at ${i.clientWidth}px`));
  S.rec('11-performance', 'images are not far larger than they are shown', big.length ? 'warn' : 'ok', big.slice(0, 6));
  // CPU while idle (canvas/rAF loops)
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
  const m0 = await cdp.send('Performance.enable').then(() => cdp.send('Performance.getMetrics'));
  await p.waitForTimeout(5000); const m1 = await cdp.send('Performance.getMetrics');
  const get = (m, n) => m.metrics.find(x => x.name === n)?.value || 0;
  const busy = (get(m1, 'TaskDuration') - get(m0, 'TaskDuration')) / 5;
  S.rec('11-performance', 'idle page CPU (battery on phones)', busy < 0.15 ? 'ok' : 'warn', `${Math.round(busy * 100)}% of one core while nobody touches the page`);
  await p.context().close();
}

const checks = await S.end();
process.exitCode = checks.some(c => c.status === 'fail') ? 1 : 0;
