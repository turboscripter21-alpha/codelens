/* layouts.js (FEATURES.layouts): six switchable workspace layouts to compare, ?layout=a..f.
   Local experiment only. Every variant keeps the same features; it only moves them and adds
   beginner help on top: big labelled learning buttons with one-line hints, a 1-2-3 "how to
   explore" guide, a friendly legend and a compact, dismissible import notice.
   The buttons only click the workspace's own controls, so nothing is duplicated.
   All text is set with textContent. */
import { FEATURES, LAYOUT } from './features.js';
import { initG } from './layout-g.js';
const $ = (s, r = document) => r.querySelector(s);
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

export const LAYOUTS = {
  a: 'Immersive: full-bleed city, floating glass toolbar and side cards',
  b: 'Activity bar: VS Code-style labelled icon rail, panels beside the city',
  c: 'Bottom dock: city first, big dock of actions, chat in a pull-up drawer',
  d: 'Split: city left, tabbed Explore / Ask / Files panel right',
  e: 'Game HUD: quest card, minimap, round action buttons over the city',
  f: 'Dashboard: big top tabs, city with a right inspector and Learn card',
  g: 'Guide: full city, minimap + legend bottom-left, a builder guide bottom-right with a tools menu and a guided tour',
};

const ICON = {
  start: '<path d="M5 17V3m0 1h9l-2 3 2 3H5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  tour: '<circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.3 6.8v6.4l5-3.2z" fill="currentColor"/>',
  ask: '<path d="M3.5 4.5h13v8.5h-7l-3.5 3v-3H3.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  search: '<circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  health: '<path d="M10 16.5s-6.5-3.9-6.5-8.4A3.4 3.4 0 0 1 10 6.3a3.4 3.4 0 0 1 6.5 1.8c0 4.5-6.5 8.4-6.5 8.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  labels: '<path d="M3.5 6.5h8l3 3.5-3 3.5h-8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  night: '<path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  files: '<path d="M3.5 5.5h5l1.5 1.5h6.5v8.5h-13z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  help: '<circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.8 8a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.5v.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1" fill="currentColor"/>',
};
const svg = k => '<svg viewBox="0 0 20 20" aria-hidden="true">' + ICON[k] + '</svg>';

export function initLayouts() {
  if (FEATURES.layouts === false) return null;
  const q = new URLSearchParams(location.search), L = (q.get('layout') || LAYOUT.default || '').toLowerCase();
  if (!LAYOUTS[L]) return null;
  const body = document.body, cls = 'lay-' + L;
  body.classList.add('lay', cls);
  // focus (file) mode keeps its own layout: the variant steps aside while it is open
  new MutationObserver(() => { const f = body.classList.contains('is-focus'); body.classList.toggle('lay', !f); body.classList.toggle(cls, !f); })
    .observe(body, { attributes: true, attributeFilter: ['class'] });

  const city = () => window.__codelensCity;
  const OVERLAY = L !== 'd';   // the file list opens from the Files button (D has its own Files tab)
  const click = s => { const b = $(s); if (b) b.click(); };
  const talkOpen = () => body.classList.add('lx-talk-open');
  const ACTIONS = {
    start: { label: 'Start here', hint: 'The 5 files to read first', run: () => click('[data-start-open]'), primary: true, ok: FEATURES.whereToStart !== false },
    tour: { label: 'Summary tour', hint: 'Watch the project build up, step by step', run: () => click('[data-summary-open]'), ok: FEATURES.summary !== false },
    ask: { label: 'Ask a file', hint: 'Pick a building, then ask it anything', run: () => { talkOpen(); setPanel('ask'); const i = $('[data-follow]'); if (i) setTimeout(() => i.focus(), 60); } },
    search: { label: 'Find a file', hint: 'Search names and functions (Ctrl K)', run: () => click('[data-search-open]'), ok: FEATURES.search !== false },
    health: { label: 'Code health colours', hint: 'Green = simple, red = complex', toggle: () => city()?.colorBy === 'health', run: () => { const b = $('[data-colorby]'); if (!b) return; const want = city()?.colorBy === 'health' ? 'none' : 'health'; for (let i = 0; i < 6 && city()?.colorBy !== want; i++) b.click(); }, ok: FEATURES.colorCoding !== false && FEATURES.healthColors !== false },
    labels: { label: 'Folder names', hint: 'Show the name of each district', toggle: () => !!city()?.labels, run: () => click('[data-labels]'), ok: FEATURES.folderLabels !== false },
    night: { label: 'Night mode', hint: 'Lit windows and street lamps', toggle: () => body.classList.contains('is-night'), run: () => click('[data-theme]'), ok: FEATURES.dayNight !== false },
    // the file list starts closed and opens from the Files button (a, c, e float it as a card; b, f as a column)
    files: OVERLAY ? { label: 'Files', hint: 'Show or hide the file list', toggle: () => body.classList.contains('lx-files'), run: () => body.classList.toggle('lx-files') }
      : { label: 'Files', hint: 'Show or hide the file list', toggle: () => !body.classList.contains('tree-off'), run: () => window.CodeLensSidebar?.toggle() },
    help: { label: 'What am I looking at?', hint: 'Buildings, roads and colours explained', run: () => click('[data-intro-open]') },
  };
  const btns = [];
  function button(key, variant) {
    const a = ACTIONS[key]; if (!a || a.ok === false) return null;
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'lx-btn lx-btn--' + key + (a.primary ? ' is-primary' : '') + (variant ? ' ' + variant : '');
    b.innerHTML = svg(key) + '<span class="lx-btn__t"><b></b><small></small></span>';
    b.querySelector('b').textContent = a.label; b.querySelector('small').textContent = a.hint; b.title = a.label + ': ' + a.hint;
    if (a.toggle) b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { a.run(); setTimeout(sync, 50); });
    btns.push([b, a]); return b;
  }
  function sync() { for (const [b, a] of btns) if (a.toggle) b.setAttribute('aria-pressed', String(!!a.toggle())); }
  const group = (keys, c, v) => { const d = document.createElement('div'); d.className = c; keys.forEach(k => { const b = button(k, v); if (b) d.append(b); }); return d; };

  function guide(cls2) {
    const g = document.createElement('section'); g.className = 'lx-guide ' + (cls2 || ''); g.setAttribute('aria-label', 'How to explore');
    const h = document.createElement('p'); h.className = 'lx-guide__h'; h.textContent = 'How to explore, in 3 steps';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'lx-x'; x.setAttribute('aria-label', 'Hide the guide'); x.textContent = '×';
    x.addEventListener('click', () => { g.hidden = true; ls.set('codelens.guide.' + L, 'done'); });
    const ol = document.createElement('ol');
    [['Press “Start here”', 'numbers appear on the files to read first'], ['Click a building', 'it tells you what that file does'], ['Double-click it', 'read its code and ask it questions']]
      .forEach(([t, s]) => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = t; const sp = document.createElement('span'); sp.textContent = s; li.append(b, sp); ol.append(li); });
    g.append(h, x, ol);
    if (ls.get('codelens.guide.' + L) === 'done' && !q.has('guide')) g.hidden = true;
    return g;
  }
  function legend(cls2) {
    const d = document.createElement('div'); d.className = 'lx-legend ' + (cls2 || '');
    const cl = $('[data-colorlegend]'); let moved = false;
    [['tall', 'Taller building = more code'], ['sel', 'Yellow = the file you picked'], ['uses', 'Orange line = files it uses'], ['by', 'Blue line = files that use it'], ['grey', 'Grey = not code (images, data)']]
      .forEach(([k, t]) => { const s = document.createElement('span'); const i = document.createElement('i'); i.className = 'lx-k lx-k--' + k; s.append(i, document.createTextNode(t)); d.append(s); });
    if (cl && !cl.closest('.lx-legend')) { d.append(cl); moved = true; }
    const m = document.createElement('small'); m.className = 'lx-legend__move'; m.textContent = 'Drag to turn · scroll to zoom · right-drag to move'; d.append(m);   // the colour key (health / language) joins the friendly legend
    return d;
  }
  // the import message becomes a compact, dismissible one-line notice (full text in its tooltip)
  const imp = $('[data-import]');
  if (imp) {
    imp.classList.add('lx-notice');
    const fix = () => { if (imp.querySelector('.lx-x')) return; imp.title = imp.textContent; const t = document.createElement('span'); t.className = 'lx-notice__t'; t.append(...imp.childNodes); imp.append(t); const x = document.createElement('button'); x.type = 'button'; x.className = 'lx-x'; x.setAttribute('aria-label', 'Dismiss notice'); x.textContent = '×'; x.addEventListener('click', () => { imp.hidden = true; imp.classList.add('is-dismissed'); }); imp.append(x); };
    fix(); new MutationObserver(fix).observe(imp, { childList: true });
  }

  const stage = $('.ws-stage'), main = $('.ws-main'), talk = $('.ws-talk'), tree = $('.ws-tree'), ws = $('.ws');
  if (L === 'g') return initG({ ACTIONS, svg, stage, main, talk, tree, minimap, body, q, ls });
  let setPanel = () => {};
  const mk = (tag, c) => { const e = document.createElement(tag); e.className = c; return e; };

  if (L === 'a') {
    const bar = group(['start', 'tour', 'ask', 'search', 'health', 'labels', 'night'], 'lx-bar lx-glass');
    const top = mk('div', 'lx-top'); top.append($('.ws-tabs'), bar); main.append(top);
    stage.append(guide('lx-glass lx-float-bl'), legend('lx-glass lx-float-br'));
    const fb = group(['files'], 'lx-fab lx-float-tl'); stage.append(fb);
  } else if (L === 'b') {
    const rail = mk('nav', 'lx-rail'); rail.setAttribute('aria-label', 'Learn');
    rail.append(group(['start', 'tour', 'ask', 'search'], 'lx-rail__grp'), group(['health', 'labels', 'night', 'files', 'help'], 'lx-rail__grp lx-rail__grp--end'));
    ws.prepend(rail);
    const g = guide('lx-strip'); main.insertBefore(g, $('.ws-view'));
    const sb = mk('footer', 'lx-status'); sb.append(legend('lx-legend--inline')); body.append(sb);
  } else if (L === 'c') {
    const dock = mk('div', 'lx-dock lx-glass');
    dock.append(group(['start'], 'lx-dock__main'), group(['tour', 'ask', 'search', 'health', 'labels', 'night', 'files'], 'lx-dock__rest'));
    stage.append(dock, guide('lx-glass lx-float-tl lx-guide--coach'), legend('lx-glass lx-float-tr lx-legend--col'));
    const handle = mk('button', 'lx-drawer-handle'); handle.type = 'button'; handle.innerHTML = svg('ask') + '<span>Talk to the file</span><i aria-hidden="true">▲</i>';
    handle.addEventListener('click', () => body.classList.toggle('lx-talk-open')); talk.prepend(handle);
  } else if (L === 'd') {
    const side = mk('aside', 'lx-side'), tabs = mk('div', 'lx-tabs'); tabs.setAttribute('role', 'tablist');
    const panes = {};
    const pane = (k, label, icon, el) => {
      const t = document.createElement('button'); t.type = 'button'; t.setAttribute('role', 'tab'); t.dataset.k = k; t.innerHTML = svg(icon) + '<span></span>'; t.querySelector('span').textContent = label;
      t.addEventListener('click', () => setPanel(k)); tabs.append(t);
      const p = mk('div', 'lx-pane lx-pane--' + k); p.append(el); panes[k] = [t, p];
    };
    const explore = mk('div', 'lx-explore');
    const h = mk('p', 'lx-explore__h'); h.textContent = 'New here? Start with the yellow button.';
    explore.append(h, group(['start'], 'lx-cards lx-cards--hero'), group(['tour', 'ask', 'search', 'help'], 'lx-cards'), guide('lx-guide--flat'), group(['health', 'labels', 'night'], 'lx-toggles'), legend('lx-legend--col'));
    pane('explore', 'Explore', 'start', explore); pane('ask', 'Ask the file', 'ask', talk); pane('files', 'Files', 'files', tree);
    side.append(tabs, ...Object.values(panes).map(x => x[1])); ws.append(side);
    setPanel = k => { for (const [kk, [t, p]] of Object.entries(panes)) { t.setAttribute('aria-selected', String(kk === k)); p.hidden = kk !== k; } };
    setPanel('explore');
    // picking a building opens the Ask tab, so a beginner sees the file talk right away
    const pth = $('[data-path]'); if (pth) new MutationObserver(() => setPanel('ask')).observe(pth, { childList: true, characterData: true, subtree: true });
  } else if (L === 'e') {
    const quest = guide('lx-hud lx-quest'); quest.querySelector('.lx-guide__h').textContent = 'Your mission: learn this codebase';
    const acts = mk('div', 'lx-wheel'); acts.append(group(['start'], 'lx-wheel__main', 'lx-round'), group(['tour', 'ask', 'search', 'health', 'night'], 'lx-wheel__rest', 'lx-round'));
    const mm = mk('div', 'lx-hud lx-minimap'); const c = document.createElement('canvas'); c.width = 360; c.height = 260; const cap = mk('p', 'lx-minimap__cap'); cap.textContent = 'Map · click to jump'; mm.append(c, cap);
    const stats = mk('div', 'lx-hud lx-stats'); const P = window.__codelensPlan;
    if (P) [['Files', P.stats.files], ['Districts', P.stats.districts], ['Buildings', P.stats.buildings]].forEach(([k, v]) => { const s = document.createElement('span'); const b = document.createElement('b'); b.textContent = String(v); s.append(b, document.createTextNode(k)); stats.append(s); });
    stage.append(quest, acts, mm, stats, legend('lx-hud lx-legend--hud'));
    const fb = group(['files', 'labels', 'help'], 'lx-hudbtns', 'lx-round lx-round--sm'); stage.append(fb);
    if (P) minimap(c, P);
  } else if (L === 'f') {
    const top = mk('nav', 'lx-dtabs'); top.setAttribute('aria-label', 'Sections');
    const viewTabs = $('.ws-tabs'); top.append(viewTabs, group(['start', 'tour', 'search'], 'lx-dtabs__learn', 'lx-pill'));
    main.prepend(top);
    const card = mk('section', 'lx-learncard'); const h = mk('p', 'lx-learncard__h'); h.textContent = 'Learn this project';
    card.append(h, guide('lx-guide--flat'), group(['ask', 'help'], 'lx-cards'), group(['health', 'labels', 'night', 'files'], 'lx-toggles'));
    talk.prepend(card); stage.append(legend('lx-glass lx-float-bl lx-legend--row'));
  }
  sync();
  // the stage changed size and shape: refit the whole city into it once
  setTimeout(() => { const c = city(); if (c) { c.resize?.(); c.fitView?.(); } }, 120);
  const obs = new MutationObserver(sync); obs.observe(body, { attributes: true, attributeFilter: ['class'] });
  const cb = $('[data-colorby]'), lb = $('[data-labels]'); [cb, lb].forEach(b => b && new MutationObserver(sync).observe(b, { childList: true, characterData: true, subtree: true }));
  // a layout change resizes the stage; the city's ResizeObserver picks it up
  return { layout: L, sync };
}

export function minimap(c, P) {
  const g = c.getContext('2d'), B = P.bounds, pad = 10;
  const sx = (c.width - pad * 2) / (B.x1 - B.x0), sz = (c.height - pad * 2) / (B.z1 - B.z0), s = Math.min(sx, sz);
  const ox = pad + ((c.width - pad * 2) - (B.x1 - B.x0) * s) / 2, oz = pad + ((c.height - pad * 2) - (B.z1 - B.z0) * s) / 2;
  const X = x => ox + (x - B.x0) * s, Z = z => oz + (z - B.z0) * s;
  function draw() {
    const night = document.body.classList.contains('is-night');
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = night ? '#2a3140' : '#9aa3ad'; g.fillRect(X(B.x0), Z(B.z0), (B.x1 - B.x0) * s, (B.z1 - B.z0) * s);
    for (const d of P.districts) { const p = d.pad; g.fillStyle = d.kind === 'park' ? (night ? '#2f5a2c' : '#8fc46a') : (night ? '#4a5466' : '#d9dde2'); g.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * s, (p.z1 - p.z0) * s); }
    g.fillStyle = night ? '#ffd76a' : '#3d4654';
    for (const b of P.buildings) g.fillRect(X(b.x) - 1.5, Z(b.z) - 1.5, 3, 3);
    const cs = window.__codelensCity?.camState?.();
    if (cs) { const t = cs.target, r = Math.max(10, Math.min(60, cs.dist * s * 0.35)); g.strokeStyle = '#FFC21A'; g.lineWidth = 3; g.strokeRect(X(t[0]) - r, Z(t[2]) - r * 0.7, r * 2, r * 1.4); }
  }
  draw(); let last = '';
  setInterval(() => { const cs = window.__codelensCity?.camState?.(); const k = cs ? cs.target.map(v => v.toFixed(0)).join() + cs.dist.toFixed(0) + document.body.className : ''; if (k !== last) { last = k; draw(); } }, 300);
  c.addEventListener('click', e => {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * c.width / r.width, z = (e.clientY - r.top) * c.height / r.height;
    let best = null, bd = Infinity; for (const b of P.buildings) { const d = (X(b.x) - x) ** 2 + (Z(b.z) - z) ** 2; if (d < bd) { bd = d; best = b; } }
    if (best) window.__codelensCity?.flyTo?.(best.id, 140);
  });
}
