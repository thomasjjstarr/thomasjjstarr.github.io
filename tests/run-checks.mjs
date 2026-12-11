#!/usr/bin/env node
/*
  Math Arcade checks.

  Run from the tests folder:   npm install && npm test
  Or from the repo root:       node tests/run-checks.mjs   (after npm install in tests/)

  Loads each arcade page in jsdom (a simulated browser, no window opens) and
  checks safety rules, page loading, drill games, Laser Blaster, the Castle
  cut scenes, obstacles and hidden passages. It does not judge how pages look:
  play-test with the Playwright browser tool for that (see CLAUDE.md).

  Nothing here is published: _config.yml keeps tests/ off the live site.
*/
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, ResourceLoader, VirtualConsole } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'http://arcade.test/';
const TEST_FLAG = '?zl=starrlight7';

const ARCADE_PAGES = [
  'math-arcade.html', 'arcade-practice.html', 'arcade-challenge.html',
  'arcade-addition.html', 'arcade-subtraction.html', 'multiplication-facts.html',
  'arcade-division.html', 'arcade-blaster.html', 'arcade-rpg.html',
];
const ARCADE_SCRIPTS = ['arcade-art.js', 'arcade-fx.js', 'arcade-castle-story.js', 'arcade-castle-passages.js'];
const DRILL_GAMES = ['arcade-addition.html', 'arcade-subtraction.html', 'multiplication-facts.html', 'arcade-division.html'];

// Saved progress keys. Renaming one wipes students' progress.
const STORAGE_KEYS = ['ccaXP', 'ccaBadges', 'ccaCastle', 'ccaGamesPlayed', 'ccaHS_blaster',
  'ccaAddMastery', 'ccaSubMastery', 'ccaMastery', 'ccaDivMastery', 'mqcStorySeen', 'mqcPassages'];

// ── tiny test runner ──
let pass = 0, fail = 0;
const failures = [];
let group = '';
function section(name) { group = name; console.log('\n' + name); }
function check(name, ok, detail) {
  if (ok) { pass++; console.log('  ✓ ' + name); }
  else { fail++; failures.push(group + ': ' + name + (detail ? ' (' + detail + ')' : '')); console.log('  ✗ ' + name + (detail ? '  -> ' + detail : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const read = f => readFileSync(join(ROOT, f), 'utf8');

// ── 1. Static safety rules (read the files, no browser) ──
section('Safety rules in the arcade files');
const files = [...ARCADE_PAGES, ...ARCADE_SCRIPTS];
const src = Object.fromEntries(files.map(f => [f, read(f)]));
const visible = s => s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');

for (const f of files) {
  const s = src[f];
  if (f.endsWith('.html')) {
    const scriptSrcs = [...s.matchAll(/<script[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
    const outside = scriptSrcs.filter(u => /^(https?:)?\/\//i.test(u));
    check(f + ': scripts load only from this site', outside.length === 0, outside.join(', '));
    const missing = scriptSrcs.filter(u => !/^(https?:)?\/\//i.test(u) && !existsSync(join(ROOT, u.split(/[?#]/)[0])));
    check(f + ': every local script file exists', missing.length === 0, missing.join(', '));
    const links = [...s.matchAll(/<link[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)]
      .filter(m => !/rel\s*=\s*["']canonical["']/i.test(m[0])).map(m => m[1]).filter(u => /^(https?:)?\/\//i.test(u));
    check(f + ': no outside stylesheets, fonts or preloads', links.length === 0, links.join(', '));
    const frames = s.match(/<(iframe|embed|object)\b/gi) || [];
    check(f + ': no iframes or embeds', frames.length === 0, frames.join(', '));
    const forms = s.match(/<form\b[^>]*\baction\s*=/gi) || [];
    check(f + ': no forms that send data', forms.length === 0);
  }
  const net = s.match(/\b(fetch\s*\(|XMLHttpRequest|sendBeacon|new\s+WebSocket|EventSource|document\.cookie|indexedDB|geolocation|getUserMedia)/g) || [];
  check(f + ': no network calls, cookies or device access', net.length === 0, [...new Set(net)].join(', '));
  const trackers = s.match(/gtag\(|google-analytics|googletagmanager|dataLayer|fbq\(|hotjar|clarity\.ms|mixpanel|amplitude|posthog|plausible|matomo|sentry|adsbygoogle|doubleclick/gi) || [];
  check(f + ': no analytics, trackers or ads', trackers.length === 0, [...new Set(trackers)].join(', '));
  const brand = visible(s).match(/city\s*church|\bCCA\b/gi) || [];
  const brandInJs = f.endsWith('.js') ? (s.match(/city\s*church|['"`][^'"`]*\bCCA\b[^'"`]*['"`]/gi) || []) : [];
  check(f + ': no City Church or CCA branding', brand.length + brandInJs.length === 0, [...brand, ...brandInJs].join(', '));
  const marks = s.match(/\b(nintendo|mario|luigi|bowser|koopa|goomba|yoshi|zelda|hyrule|triforce|pok[eé]mon|pikachu|kirby|princess|mushroom kingdom|warp pipe)\b/gi) || [];
  check(f + ': no Nintendo names or lines', marks.length === 0, [...new Set(marks)].join(', '));
  check(f + ': old easy test link (?passages=show) is gone', !/passages=show/.test(s));
}
const studentPages = ARCADE_PAGES.filter(f => f !== 'arcade-rpg.html');
check('test link value is not shown on student pages', studentPages.every(f => !visible(src[f]).includes('starrlight7')));
const allSrc = Object.values(src).join('\n');
for (const k of STORAGE_KEYS) check('saved progress key still used: ' + k, allSrc.includes(k));

// ── 1b. Whole site: nothing loads fonts or scripts from another site ──
section('Whole site loads fonts and scripts only from itself');
{
  const pages = readdirSync(ROOT).filter(f => f.endsWith('.html'));
  const outside = u => /^(https?:)?\/\//i.test(u);
  for (const f of pages) {
    const s = read(f);
    const scripts = [...s.matchAll(/<script[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]).filter(outside);
    const sheets = [...s.matchAll(/<link[^>]*>/gi)].map(m => m[0])
      .filter(t => /rel\s*=\s*["'][^"']*(stylesheet|preload|preconnect|dns-prefetch|modulepreload)/i.test(t))
      .map(t => (t.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1] || '').filter(outside);
    const cssUrls = [...s.matchAll(/(@import\s+(?:url\()?|url\()\s*["']?([^"')\s;]+)/gi)].map(m => m[2]).filter(outside);
    const fontHosts = s.match(/fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.bunny\.net|fast\.fonts\.net|use\.fontawesome\.com/gi) || [];
    check(f + ': no outside scripts, stylesheets or fonts', scripts.length + sheets.length + cssUrls.length + fontHosts.length === 0,
      [...scripts, ...sheets, ...cssUrls, ...new Set(fontHosts)].join(', '));
    const localSheets = [...s.matchAll(/<link[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi)].map(m => (m[0].match(/href\s*=\s*["']([^"']+)["']/i) || [])[1]).filter(u => u && !outside(u));
    const missing = localSheets.filter(u => !existsSync(join(ROOT, u.split(/[?#]/)[0])));
    check(f + ': its stylesheets exist', missing.length === 0, missing.join(', '));
  }
  for (const css of readdirSync(join(ROOT, 'fonts')).filter(f => f.endsWith('.css'))) {
    const s = read('fonts/' + css);
    const urls = [...s.matchAll(/url\(\s*["']?([^"')]+)/g)].map(m => m[1]);
    check(`fonts/${css}: every font file is on this site`, urls.length > 0 && urls.every(u => !outside(u) && existsSync(join(ROOT, 'fonts', u))),
      urls.filter(u => outside(u) || !existsSync(join(ROOT, 'fonts', u))).join(', '));
  }
  // every font family the pages ask for is declared in our font files
  const declared = new Set();
  for (const css of readdirSync(join(ROOT, 'fonts')).filter(f => f.endsWith('.css')))
    for (const m of read('fonts/' + css).matchAll(/font-family:\s*'([^']+)'/g)) declared.add(m[1]);
  const wanted = new Set();
  for (const f of [...pages, ...ARCADE_SCRIPTS])
    for (const m of read(f).matchAll(/'(Press Start 2P|Outfit|Cormorant Garamond)'/g)) wanted.add(m[1]);
  check('every web font the pages use is self-hosted', [...wanted].every(w => declared.has(w)), [...wanted].filter(w => !declared.has(w)).join(', '));
}

// ── browser helpers ──
class LocalOnly extends ResourceLoader {
  fetch(url, opts) {
    if (url.startsWith(BASE)) {
      const p = decodeURIComponent(new URL(url).pathname).replace(/^\//, '');
      try { return Promise.resolve(readFileSync(join(ROOT, p))); } catch { return Promise.resolve(Buffer.from('')); }
    }
    return Promise.resolve(Buffer.from('')); // outside resources (fonts) are skipped
  }
}

function stubCanvas(win) {
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return s => ({ width: String(s).length * 8 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' || k === 'createConicGradient') return () => ({ addColorStop() {} });
      if (k === 'getImageData' || k === 'createImageData') return (a, b, w = 1, h = 1) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h });
      if (k === 'getLineDash') return () => [];
      if (k === 'isPointInPath') return () => false;
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  win.HTMLCanvasElement.prototype.getContext = function () { if (!ctx.canvas) ctx.canvas = this; return ctx; };
  win.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
  class FakeAudio {
    constructor() { this.currentTime = 0; this.destination = {}; this.state = 'running'; }
    createOscillator() { return { type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, start() {}, stop() {}, disconnect() {} }; }
    createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
    createBiquadFilter() { return { frequency: { value: 0, setValueAtTime() {} }, Q: { value: 0 }, connect() {} }; }
    createBuffer() { return { getChannelData: () => new Float32Array(10) }; }
    createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
    resume() { return Promise.resolve(); }
  }
  win.AudioContext = win.webkitAudioContext = FakeAudio;
  win.matchMedia = q => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  win.scrollTo = () => {};
  win.confirm = () => true;
  win.alert = () => {};
  if (!win.Element.prototype.scrollIntoView) win.Element.prototype.scrollIntoView = () => {};
}

async function openPage(file, { query = '', storage = {}, width = 390, height = 844 } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Not implemented|Could not load (link|img)/i.test(e.message)) errors.push(e.message); });
  vc.on('error', (...a) => errors.push(a.map(String).join(' ')));
  const html = read(file);
  const dom = new JSDOM(html, {
    url: BASE + file + query,
    runScripts: 'dangerously',
    resources: new LocalOnly(),
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(win) {
      stubCanvas(win);
      Object.defineProperty(win, 'innerWidth', { value: width, configurable: true });
      Object.defineProperty(win, 'innerHeight', { value: height, configurable: true });
      for (const [k, v] of Object.entries(storage)) win.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      win.addEventListener('error', e => errors.push((e.error && e.error.message) || e.message));
      win.addEventListener('unhandledrejection', e => errors.push('promise: ' + (e.reason && e.reason.message || e.reason)));
    },
  });
  const win = dom.window;
  await new Promise(r => { if (win.document.readyState === 'complete') r(); else win.addEventListener('load', r); });
  await sleep(150);
  return { dom, win, doc: win.document, errors, $: s => win.document.querySelector(s), ev: code => win.eval(code) };
}
const active = (p, id) => !!p.$('#' + id) && p.$('#' + id).classList.contains('active');
const click = (p, sel) => { const e = typeof sel === 'string' ? p.$(sel) : sel; if (!e) throw new Error('missing ' + sel); e.dispatchEvent(new p.win.MouseEvent('click', { bubbles: true })); };

// ── 2. Every page loads ──
section('Pages load without script errors (phone size and Chromebook size)');
for (const f of ARCADE_PAGES) {
  for (const [w, h] of [[390, 844], [1366, 768]]) {
    const p = await openPage(f, { width: w, height: h });
    await sleep(300);
    check(`${f} at ${w}x${h}`, p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
    p.win.close();
  }
}

// ── 3. Menus link to real pages ──
section('Menus link to pages that exist');
for (const f of ['math-arcade.html', 'arcade-practice.html', 'arcade-challenge.html']) {
  const hrefs = [...src[f].matchAll(/href\s*=\s*["']([^"'#?]+\.html)/gi)].map(m => m[1]).filter(u => !/^(https?:)?\/\//.test(u));
  const missing = hrefs.filter(u => !existsSync(join(ROOT, u)));
  check(f + ' links (' + hrefs.length + ')', hrefs.length > 0 && missing.length === 0, missing.join(', '));
}
{
  const p = await openPage('arcade-practice.html');
  const games = [...p.doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  check('Practice menu lists all four drill games', DRILL_GAMES.every(g => games.includes(g)), games.join(', '));
  p.win.close();
  const c = await openPage('arcade-challenge.html');
  const ch = [...c.doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  check('Challenge menu lists Laser Blaster and Castle', ch.includes('arcade-blaster.html') && ch.includes('arcade-rpg.html'), ch.join(', '));
  c.win.close();
}

// ── 4. Drill games play a round ──
section('Drill games play a round');
for (const f of DRILL_GAMES) {
  const p = await openPage(f);
  try {
    check(f + ': start button waits for a pick', p.$('#start-btn').disabled === true);
    p.ev('toggleFact(FACTS[2])');
    check(f + ': picking a number enables start', p.$('#start-btn').disabled === false);
    click(p, '.mode-card[data-mode="practice20"]');
    click(p, '#start-btn');
    check(f + ': quiz screen opens', active(p, 'screen-quiz'));
    const fb = [];
    for (let i = 0; i < 3; i++) {
      p.ev('answer=String(qans)');
      click(p, '.np.ent');
      fb.push(p.$('#feedback').className);
      await sleep(400);
    }
    check(f + ': right answers score points', Number(p.$('#hud-score').textContent) > 0 && fb.every(c => /\bok\b/.test(c)), fb.join(' / '));
    p.ev('answer=String(qans+1)');
    click(p, '.np.ent');
    check(f + ': a wrong answer shows the right one', /\bno\b/.test(p.$('#feedback').className) && /✗/.test(p.$('#feedback').textContent));
    await sleep(800);
    p.ev('endQuiz()');
    await sleep(100);
    check(f + ': results screen shows', active(p, 'screen-results'));
    const xp = JSON.parse(p.win.localStorage.getItem('ccaXP') || '{}');
    check(f + ': XP saved on this device only', (xp.xp || 0) > 0);
    check(f + ': no script errors while playing', p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
  } catch (e) { check(f + ': round played', false, e.message); }
  p.win.close();
}

// ── 5. Laser Blaster ──
section('Laser Blaster');
{
  const p = await openPage('arcade-blaster.html');
  try {
    click(p, '.op-card[data-op="add"]');
    click(p, '#screen-home .btn-start');
    await sleep(1200);
    check('game screen opens after LAUNCH', active(p, 'screen-game'));
    check('no script errors while the game runs', p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
  } catch (e) { check('Blaster launches', false, e.message); }
  p.win.close();
}

// ── 6. Castle: cut scenes ──
section('Math Quest: Castle cut scenes');
{
  const p = await openPage('arcade-rpg.html');
  try {
    check('title screen shows first', active(p, 'screen-home'));
    click(p, '#start-btn');
    await sleep(100);
    const ov = p.$('#cs-overlay');
    check('opening scene plays on first ENTER', !!ov && /PENCIL/.test(p.$('#cs-title').textContent));
    // step through every panel by tapping
    let fakeNow = Date.now(); p.win.Date.now = () => fakeNow;
    const panels = p.doc.querySelectorAll('#cs-dots span').length;
    let taps = 0, emptyText = 0;
    while (p.$('#cs-overlay') && taps < 200) {
      fakeNow += 400; click(p, '#cs-overlay'); taps++;
      if (p.$('#cs-overlay') && !p.$('#cs-say').textContent.trim()) emptyText++;
      fakeNow += 400; if (p.$('#cs-overlay')) { click(p, '#cs-overlay'); taps++; }
    }
    check(`opening: all ${panels} panels advance by tapping`, !p.$('#cs-overlay') && panels >= 5, taps + ' taps');
    check('opening: every panel has words', emptyText === 0, emptyText + ' empty');
    check('after the opening, the castle map shows', active(p, 'screen-explore'));
    check('opening is remembered as seen', !!JSON.parse(p.win.localStorage.getItem('mqcStorySeen') || '{}').opening);

    // every other scene plays and SKIP closes it
    const ids = [...src['arcade-castle-story.js'].matchAll(/^\s{2}([a-zA-Z]+):\{title:'([^']+)'/gm)];
    for (const [, id, title] of ids) {
      let finished = false;
      p.ev('exploring=true');
      p.win.mqcPlayScene(id, () => { finished = true; });
      const shown = !!p.$('#cs-overlay') && p.$('#cs-title').textContent === title;
      click(p, '#cs-skip');
      check(`scene "${title}" plays and SKIP closes it`, shown && finished && !p.$('#cs-overlay'));
    }
    check('no script errors during scenes', p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
  } catch (e) { check('cut scenes', false, e.message); }
  p.win.close();

  const again = await openPage('arcade-rpg.html', { storage: { mqcStorySeen: { opening: true } } });
  click(again, '#start-btn');
  await sleep(100);
  check('opening does not replay once seen', !again.$('#cs-overlay') && active(again, 'screen-explore'));
  again.win.close();
}

// ── 7. Castle: obstacles ──
section('Math Quest: Castle obstacles');
{
  const p = await openPage('arcade-rpg.html', { storage: { mqcStorySeen: { opening: true } } });
  try {
    check('JUMP button is on the D-pad', !!p.$('.dpad-jump'));
    check('spikes in the castle and thorns in the courtyard', p.ev(`ZONES.castle.grid.some(r=>r.includes('^')) && ZONES.courtyard.grid.some(r=>r.includes('x'))`));
    check('rolling boulders and logs exist', p.ev(`(ZONES.castle.movers||[]).length>0 && (ZONES.courtyard.movers||[]).length>0`));
    click(p, '#start-btn');
    await sleep(1600); // let the safe moment after entering pass
    // find a spike with floor on both sides (across or up and down), away from rolling boulders
    const spot = p.ev(`(()=>{const busy=r=>(zone.movers||[]).some(m=>m.row===r);
      for(let r=1;r<ROWS-1;r++)for(let c=1;c<COLS-1;c++){if(tileAt(r,c)!=='^')continue;
        if(canStand(r,c-1,false)&&canStand(r,c+1,false)&&!busy(r))return [r,c,0,1];
        if(canStand(r+1,c,false)&&canStand(r-1,c,false)&&!busy(r+1)&&!busy(r-1))return [r,c,-1,0];}
      return null;})()`);
    check('found a spike to test on', !!spot);
    if (spot) {
      const [r, c, dy, dx] = spot;
      const sr = r - dy, sc = c - dx; // start tile, one step before the spike
      p.ev(`save.py=${sr};save.px=${sc};save.hp=1;saveSave(save);invulnUntil=0;jumpUntil=0;exploring=true;`);
      p.ev(`tryMove(${dx},${dy})`);
      check('walking into spikes keeps you in place', p.ev('save.px') === sc && p.ev('save.py') === sr);
      check('spikes never drop HP below 1', p.ev('save.hp') === 1);
      const xpBefore = JSON.parse(p.win.localStorage.getItem('ccaXP') || '{"xp":0}').xp || 0;
      p.ev(`heroDir={dx:${dx},dy:${dy}};invulnUntil=0;jumpUntil=0;heroJump()`);
      check('JUMP hops over the spikes', p.ev('save.px') === c + dx && p.ev('save.py') === r + dy);
      await sleep(500);
      const xpAfter = JSON.parse(p.win.localStorage.getItem('ccaXP') || '{"xp":0}').xp || 0;
      check('first jump over a spike gives XP', xpAfter > xpBefore, xpBefore + ' -> ' + xpAfter);
    }
    check('no script errors with obstacles', p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
  } catch (e) { check('obstacles', false, e.message); }
  p.win.close();
}

// ── 8. Castle: hidden passages ──
section('Math Quest: Castle hidden passages');
{
  const p = await openPage('arcade-rpg.html', { storage: { mqcStorySeen: { opening: true } } });
  try {
    check('students see no test panel', !p.$('#mqp-test') && p.win.mqpPassages && p.win.mqpPassages.TEST === false);
    click(p, '#start-btn');
    await sleep(200);
    const W = p.win.mqpPassages.WALL;
    p.ev(`save.zone='castle';setZone('castle');save.py=${W.r};save.px=${W.c - W.dx};saveSave(save);exploring=true;jumpUntil=0;`);
    for (let i = 0; i < W.bumps; i++) { p.ev(`tryMove(${W.dx},${W.dy})`); await sleep(30); }
    await sleep(1000);
    check('bumping the hollow wall 3 times opens Echo Vault', active(p, 'screen-passage') && /VAULT/.test(p.$('#screen-passage').textContent));
    click(p, '#screen-passage .mqp-btn');
    check('Echo Vault deals 12 cards', p.doc.querySelectorAll('.mqp-card').length === 12);
    check('found passage is remembered on this device', !!(p.win.mqpPassages.state().found || {}).vault);
    check('no script errors in the passage', p.errors.length === 0, p.errors.slice(0, 3).join(' | '));
  } catch (e) { check('student passage', false, e.message); }
  p.win.close();

  const t = await openPage('arcade-rpg.html', { query: TEST_FLAG, storage: { mqcStorySeen: { opening: true } } });
  try {
    check('test link shows the PASSAGES panel', !!t.$('#mqp-test') && t.win.mqpPassages.TEST === true);
    for (const [a, name, item] of [['vault', 'ECHO VAULT', '.mqp-card'], ['hollow', 'FIREFLY', null], ['river', 'UNDER-RIVER', null]]) {
      click(t, `#mqp-test button[data-a="${a}"]`);
      await sleep(100);
      const opened = active(t, 'screen-passage') && t.$('#screen-passage').textContent.includes(name);
      click(t, '#screen-passage .mqp-btn');
      await sleep(300);
      const started = item ? t.doc.querySelectorAll(item).length > 0 : t.$('#screen-passage').textContent.length > 0;
      check(`test panel opens and starts ${name}`, opened && started);
    }
    check('no script errors in test mode', t.errors.length === 0, t.errors.slice(0, 3).join(' | '));
  } catch (e) { check('test mode', false, e.message); }
  t.win.close();
}

// ── summary ──
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('\nFailed:'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
process.exit(0);
