/* bob-page.js: Bob as a helper on every CodeLens page.
   - BOB_CURSOR: custom 32x32 glove / hard-hat cursors (text + Monaco stay text).
   - BOB_EVERYWHERE: a small 3D (or SVG fallback) Bob in the corner on non-city pages,
     with a greeting and page-specific tips. The city itself uses the in-scene guide
     (bob-guide.js) so this page never creates a second WebGL renderer beside the city. */
import { FEATURES, MASCOT } from '../features.js';

const NAME = MASCOT.name || 'Bob';
const $ = (s, r = document) => r.querySelector(s);
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function pageOf() {
  const p = (location.pathname || '').toLowerCase();
  if (/sandbox(?:\.html)?$/.test(p) || /\/sandbox$/.test(p)) return 'sandbox';
  if (/workspace(?:\.html)?$/.test(p)) return 'workspace';
  if (/building(?:\.html)?$/.test(p)) return 'building';
  return 'landing';
}

function injectCss() {
  if (document.querySelector('link[data-bob-page-css]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.bobPageCss = '1';
  l.href = new URL('./bob-page.css', import.meta.url).href;
  document.head.appendChild(l);
}

export function applyBobCursor() {
  if (!FEATURES.BOB_CURSOR) { document.documentElement.classList.remove('bob-cursor'); return; }
  injectCss();
  document.documentElement.classList.add('bob-cursor');
}

function canWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

function fallbackSVG() {
  return `<svg class="bob-help__svg" viewBox="0 0 140 170" role="img" aria-hidden="true">
    <ellipse cx="70" cy="163" rx="34" ry="5" fill="#000" opacity=".18"/>
    <path d="M50 150h17v10H44a4 4 0 0 1 0-1c0-5 2.5-9 6-9zM73 150h17c3.5 0 6 4 6 9v1H73z" fill="#7A4A26"/>
    <path d="M48 124h20v28H50zM72 124h20l-2 28H72z" fill="#2F5FB0"/>
    <path d="M40 84c8-6 52-6 60 0l3 44H37z" fill="#E4573D"/>
    <path d="M48 98h44v30H48z" fill="#2F5FB0"/>
    <path d="M52 98l-6-15M88 98l6-15" stroke="#2F5FB0" stroke-width="6" stroke-linecap="round"/>
    <rect x="44" y="118" width="52" height="8" rx="3" fill="#8A5A2B"/>
    <circle cx="70" cy="62" r="24" fill="#F5C49C"/>
    <ellipse cx="70" cy="44" rx="28" ry="10" fill="#F0B40E"/>
    <ellipse cx="70" cy="36" rx="16" ry="14" fill="#FFD54A"/>
    <ellipse cx="61" cy="60" rx="3.2" ry="4" fill="#2B2F36"/>
    <ellipse cx="79" cy="60" rx="3.2" ry="4" fill="#2B2F36"/>
    <path d="M62 72c5 5 11 5 16 0" fill="none" stroke="#8B3A3A" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

const TIPS = {
  landing: [
    `Hey, I'm ${NAME}! Paste a GitHub link or drop a zip and I'll help you read the city.`,
    'This page is just the tour of the idea. Your own project starts at “Your repo”.',
    'CodeLens never runs your code. It only reads the files and lays them out as buildings.',
    'Secrets like .env are skipped and shown as a vault — names only.',
  ],
  import: [
    'Paste a public GitHub URL, or drop a .zip or a folder. That is how your city is built.',
    'Only your project is used. There is no sample repo behind the scenes.',
    'A .env or other secret file becomes a vault. We never open it.',
  ],
  building: [
    'Hang tight — I am reading your files and laying out the streets.',
    'Taller buildings will mean more lines of code. Folders become blocks, like neighbourhoods.',
    'Nothing is run on this step. The same files always build the same city.',
  ],
  workspace: [
    `I'm ${NAME}. Click a building and I will walk over and explain the file.`,
    'The taller a building, the more lines of code it has. Districts are folders.',
    'Ask a question in the panel, or start my guided tour from my tools.',
  ],
  code: [
    'This is the real code, read only. I can tell you what the file is for.',
    'Click a line, then ask me to explain it. Add a free Gemini key for fuller answers.',
    'The City tab takes you back to the map. I will be waiting there.',
  ],
  sandbox: [
    'This is my practice stage. Try the animation buttons, or type something and hit Say it.',
    '“Size in the corner” shows how I look as the little guide in the city.',
  ],
};

function tipsFor(page) {
  if (page === 'landing') {
    const h = (location.hash || '').toLowerCase();
    if (h.includes('your-repo') || h.includes('import')) return TIPS.import;
  }
  if (page === 'workspace') {
    const code = document.getElementById('view-code') && !document.getElementById('view-code').hidden;
    return code ? TIPS.code : TIPS.workspace;
  }
  return TIPS[page] || TIPS.landing;
}

function el(tag, cls, text) {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e;
}

export function mountBobHelper({ page = pageOf(), forceOverlay = false } = {}) {
  if (!FEATURES.BOB_EVERYWHERE) return null;
  injectCss();
  if ($('.bob-help')) return window.__bobHelper || null;

  // Sandbox already has a full-size Bob: a second renderer is not allowed. Tips live in the panel.
  if (page === 'sandbox' && !forceOverlay) return { page, overlay: null };

  // Workspace city already has (or will have) an in-scene Bob. Use a lightweight SVG corner
  // so this page never opens a second WebGL context, and only show it on the Code tab.
  const useGL = canWebGL() && page !== 'workspace' && MASCOT.mode === '3d';

  const root = el('div', 'bob-help'); root.setAttribute('data-bob-help', page);
  const bubble = el('div', 'bob-help__bubble'); bubble.setAttribute('role', 'status');
  const x = el('button', 'bob-help__x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Hide this tip');
  const who = el('p', 'bob-help__who', NAME);
  const t = el('p', 'bob-help__t');
  const btns = el('div', 'bob-help__btns');
  bubble.append(x, who, t, btns);

  const btn = el('button', 'bob-help__btn'); btn.type = 'button';
  btn.setAttribute('aria-label', NAME + ': tips and help');
  const tag = el('span', 'bob-help__tag', NAME);
  let overlay = null, host = null;
  if (useGL) {
    host = el('span', 'bob-help__cv-wrap'); host.style.cssText = 'display:block;width:100%;height:100%';
    const cv = document.createElement('canvas'); cv.className = 'bob-help__cv'; cv.setAttribute('aria-hidden', 'true');
    host.append(cv); btn.append(host, tag);
  } else {
    btn.innerHTML = fallbackSVG(); btn.append(tag);
  }
  root.append(bubble, btn);
  document.body.append(root);
  if (page === 'workspace') {
    const syncTab = () => {
      const code = document.getElementById('view-code');
      const onCode = !!(code && !code.hidden);
      root.hidden = !onCode;
      if (!onCode) bubble.hidden = true;
    };
    syncTab();
    new MutationObserver(syncTab).observe(document.getElementById('view-code') || document.body, { attributes: true, attributeFilter: ['hidden'] });
    document.querySelectorAll('.ws-tabs [role="tab"]').forEach((t) => t.addEventListener('click', () => setTimeout(syncTab, 0)));
  }

  let i = 0, list = tipsFor(page);
  function paint(text, actions) {
    t.textContent = text; bubble.hidden = false;
    btns.replaceChildren();
    (actions || []).forEach(([label, fn, cls]) => {
      const b = el('button', cls || ''); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); btns.append(b);
    });
  }
  function next() { list = tipsFor(pageOf()); i = (i + 1) % list.length; paint(list[i], actions()); }
  function hide() { bubble.hidden = true; try { sessionStorage.setItem('codelens.bob.tip', '1'); } catch { /* private mode */ } }
  function actions() {
    const p = pageOf();
    const out = [['Next tip', next, 'is-ghost']];
    if (p === 'landing') out.unshift(['Take me to import', () => { location.hash = '#your-repo'; }, '']);
    if (p === 'workspace') {
      out.unshift(['Start the tour', () => { window.__bobGuide?.startTour?.(0); hide(); }, '']);
      const ask = $('[data-follow]') || $('[data-ask]');
      if (ask) out.push(['Ask a file', () => { ask.focus(); document.body.classList.add('lx-talk-open'); }, 'is-ghost']);
    }
    return out;
  }
  x.addEventListener('click', hide);
  btn.addEventListener('click', () => { if (bubble.hidden) { i = 0; list = tipsFor(pageOf()); paint(list[0], actions()); overlay?.play?.('wave'); setTimeout(() => overlay?.play?.('idle'), 2000); } else next(); });

  const first = (() => { try { return sessionStorage.getItem('codelens.bob.tip') !== '1'; } catch { return true; } })();
  if (first) paint(list[0], actions()); else bubble.hidden = true;

  if (useGL) {
    import('./bob3d.js').then(({ createBobOverlay }) => {
      overlay = createBobOverlay({ canvas: btn.querySelector('canvas'), reducedMotion: reduce() });
      overlay.play(first && !reduce() ? 'wave' : 'idle');
      if (first && !reduce()) setTimeout(() => overlay?.play?.('idle'), 2200);
      const syncNight = () => overlay.setNight(document.body.classList.contains('is-night'));
      syncNight();
      new MutationObserver(syncNight).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }).catch(() => { /* keep the SVG-less canvas; not fatal */ });
  }

  addEventListener('hashchange', () => { if (pageOf() === 'landing' && !bubble.hidden) { i = 0; list = tipsFor('landing'); paint(list[0], actions()); } });

  const helper = { page, root, overlay, say: (text) => paint(text, actions()), play: (n) => overlay?.play?.(n), dispose() { overlay?.dispose(); root.remove(); } };
  window.__bobHelper = helper;
  return helper;
}

export function initBobPage(opts) {
  applyBobCursor();
  return mountBobHelper(opts);
}

if (typeof document !== 'undefined') {
  const boot = () => { if (!window.__bobPageManual) initBobPage(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
