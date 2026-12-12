import fs from 'node:fs';
// Shared harness for the QA audit suites: browser, page factory with error capture,
// axe-core, layout probes and a findings recorder. No source code is touched.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const PW = process.env.PW || join(homedir(), '.cache/khaam-motion/toolkit/node_modules/playwright/index.mjs');
export const { chromium } = await import(PW);
// axe-core + lighthouse live in a throwaway folder (QA_TOOLS); the suite still runs without them.
export const QA_TOOLS = process.env.QA_TOOLS || '/private/tmp/claude-501/s/981049826139/scratchpad/qa-tools';
export const AXE = join(QA_TOOLS, 'node_modules/axe-core/axe.min.js');
export const hasAxe = existsSync(AXE);

export function suite(name, outDir) {
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const checks = [];
  let browser;
  const S = {
    outDir,
    async start() { browser = await chromium.launch(); return browser; },
    get browser() { return browser; },
    /** a page that records console errors, page errors and failed requests */
    async page({ viewport = { width: 1280, height: 800 }, scheme = 'dark', sw = 'block', init, arg, reduced = false, ctx: ctxOpts = {} } = {}) {
      const ctx = await browser.newContext({ viewport, colorScheme: scheme, serviceWorkers: sw, reducedMotion: reduced ? 'reduce' : 'no-preference', ...ctxOpts });
      if (init) await ctx.addInitScript(init, arg);
      const p = await ctx.newPage();
      p.errors = []; p.failed = [];
      p.on('pageerror', e => p.errors.push('pageerror: ' + e.message));
      p.net = [];
      p.on('console', m => { if (m.type() !== 'error') return; if (/Failed to load resource/.test(m.text())) p.net.push(m.text()); else p.errors.push('console: ' + m.text()); });
      p.on('requestfailed', r => { const u = r.url(); if (!/favicon|fonts\.g|jsdelivr/.test(u)) p.failed.push(u + ' ' + (r.failure()?.errorText || '')); });
      p.on('dialog', d => { p.errors.push('dialog: ' + d.message()); d.dismiss().catch(() => {}); });
      return p;
    },
    /** record one check: status ok | fail | warn | unverified | na */
    rec(phase, title, status, evidence = '', extra = {}) {
      checks.push({ phase, title, status, evidence: typeof evidence === 'string' ? evidence : JSON.stringify(evidence), ...extra });
      const mark = { ok: '✓', fail: '✗', warn: '!', unverified: '?', na: '-' }[status] || '·';
      console.log(`  ${mark} [${phase}] ${title}${status !== 'ok' && evidence ? ' — ' + String(typeof evidence === 'string' ? evidence : JSON.stringify(evidence)).slice(0, 220) : ''}`);
    },
    async shot(p, name) { const f = join(outDir, 'screenshots', name + '.png'); await p.screenshot({ path: f }); return f; },
    async end() {
      await browser?.close();
      writeFileSync(join(outDir, 'results.json'), JSON.stringify(checks, null, 2));
      const c = s => checks.filter(x => x.status === s).length;
      console.log(`\n${checks.length} checks: ${c('ok')} ok, ${c('fail')} fail, ${c('warn')} warn, ${c('unverified')} unverified, ${c('na')} n/a → ${join(outDir, 'results.json')}`);
      return checks;
    },
  };
  return S;
}

/** horizontal overflow + the widest offenders */
export const overflow = p => p.evaluate(() => {
  const W = document.documentElement.clientWidth, raw = document.documentElement.scrollWidth - W;
  // content wider than the screen only matters if the visitor can actually scroll sideways (overflow-x: clip/hidden stops it)
  const x0 = scrollX, y0 = scrollY; scrollTo(document.dir === 'rtl' ? -raw : raw, y0); const canScroll = Math.abs(scrollX - x0) > 0; scrollTo(x0, y0);
  const over = canScroll ? raw : 0;
  const bad = over > 1 ? [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed'; })
    .slice(0, 5).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')) : [];
  return { over, raw, bad };
});

/** visible interactive elements under min×min px */
export const smallTargets = (p, min = 44) => p.evaluate(min => {
  const out = [];
  document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary, label.ctl-tog').forEach(e => {
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    if (!r.width || cs.visibility === 'hidden' || e.closest('[hidden],[aria-hidden=true]')) return;
    if (e.matches('a') && getComputedStyle(e).display === 'inline' && (e.closest('p, li, .prose') || (e.parentElement.textContent.trim().length > e.textContent.trim().length + 3))) return; // inline text links are exempt (WCAG 2.5.8)
    // an absolutely positioned ::after with negative inset is an invisible tap ring: count the area it adds
    const af = getComputedStyle(e, '::after'); let w = r.width, h = r.height;
    if (af.content !== 'none' && af.position === 'absolute') { const t = -parseFloat(af.top) || 0, l = -parseFloat(af.left) || 0; if (t > 0) h += 2 * t; if (l > 0) w += 2 * l; }
    const lab = e.matches('input') && e.closest('label'); // the whole label is the target of its checkbox
    if (lab) { const lr = lab.getBoundingClientRect(); if (lr.width >= min && lr.height >= min) return; }
    if (w < min || h < min) out.push((e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ` ${Math.round(r.width)}×${Math.round(r.height)}`);
  });
  return out;
}, min);

export async function axe(p, { tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } = {}) {
  if (!hasAxe) return null;
  // evaluate, not a <script> tag: the page's Content-Security-Policy (rightly) blocks injected inline scripts
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(fs.readFileSync(AXE, 'utf8'));
  return p.evaluate(async tags => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 4).map(n => n.target.join(' ')) }));
  }, tags);
}

export const VIEWPORTS = [[320, 640], [375, 812], [414, 896], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1080], [812, 375]];
