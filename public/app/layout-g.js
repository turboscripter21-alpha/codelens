/* layout-g.js: the "guide" layout (?layout=g, or LAYOUT.default = 'g' in features.js).
   Sketch from Maverick: header on top, the city fills the rest, a thin import strip at the top,
   minimap + legend bottom-left, a builder guide bottom-right. Clicking the guide opens a
   2-column tools menu above him; he also runs a step-by-step guided tour (speech bubble,
   camera moves, a spotlight ring with a dimmed backdrop). The file chat only slides in when a
   building is picked. Every button only clicks the workspace's own controls.
   Perf: no full-screen blur, blur only on small panels, animations use transform/opacity only.
   All text is set with textContent (repo names are untrusted). */
import { MASCOT } from './features.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

const ICON_G = {
  guide: '<path d="M4 15.5V5.2a1 1 0 0 1 1.5-.86l9.3 5.3a1 1 0 0 1 0 1.72l-9.3 5.3A1 1 0 0 1 4 15.5z" fill="currentColor"/>',
  sidebar: '<rect x="2.5" y="3.5" width="15" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 3.8v12.4" stroke="currentColor" stroke-width="1.8"/>',
  close: '<path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

/* Our own builder, drawn in code: yellow hard hat, checked shirt, blue overalls, tool belt, waving. */
function builderSVG() {
  return `<svg class="lg-bob" viewBox="0 0 140 170" role="img" aria-hidden="true">
  <defs>
    <pattern id="lg-check" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#E4573D"/><rect width="4" height="8" fill="#F27B5E"/><rect width="8" height="4" fill="#F27B5E" opacity=".75"/><rect width="4" height="4" fill="#FFB199" opacity=".7"/></pattern>
    <linearGradient id="lg-hat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE15A"/><stop offset="1" stop-color="#F6B90E"/></linearGradient>
    <linearGradient id="lg-denim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4F86D9"/><stop offset="1" stop-color="#2F5FB0"/></linearGradient>
  </defs>
  <ellipse cx="70" cy="163" rx="34" ry="5" fill="#000" opacity=".18"/>
  <!-- boots + legs -->
  <path d="M50 150h17v10H44a4 4 0 0 1 0-1c0-5 2.5-9 6-9zM73 150h17c3.5 0 6 4 6 9v1H73z" fill="#7A4A26"/>
  <path d="M48 124h20v28H50zM72 124h20l-2 28H72z" fill="url(#lg-denim)"/>
  <!-- arm down (left) -->
  <path d="M38 90c-6 6-9 18-8 30" stroke="url(#lg-check)" stroke-width="12" stroke-linecap="round" fill="none"/>
  <circle cx="30.5" cy="122" r="6.5" fill="#F5C49C"/>
  <!-- body: shirt, overalls bib, straps -->
  <path d="M40 84c8-6 52-6 60 0l3 44H37z" fill="url(#lg-check)"/>
  <path d="M48 98h44v30H48z" fill="url(#lg-denim)"/>
  <path d="M52 98l-6-15M88 98l6-15" stroke="#2F5FB0" stroke-width="6" stroke-linecap="round"/>
  <circle cx="52" cy="101" r="2.6" fill="#FFD43B"/><circle cx="88" cy="101" r="2.6" fill="#FFD43B"/>
  <rect x="61" y="104" width="18" height="11" rx="2" fill="#3C6FC4" stroke="#295399" stroke-width="1.2"/>
  <path d="M64 104v-4h3v4" fill="#E9EEF5"/><!-- pencil in the pocket -->
  <!-- tool belt -->
  <rect x="44" y="118" width="52" height="8" rx="3" fill="#8A5A2B"/><rect x="66" y="117" width="9" height="10" rx="2" fill="#D9B44A" stroke="#8A6A1F" stroke-width="1.2"/>
  <path d="M50 126h9l-1 11h-7z" fill="#A56C34"/><path d="M83 126h9l-1 9h-7z" fill="#A56C34"/>
  <g class="lg-bob__hammer"><rect x="85.5" y="128" width="3.4" height="17" rx="1.2" fill="#C98A4B"/><rect x="80.5" y="142" width="13" height="6" rx="1.5" fill="#6E7682"/></g>
  <path d="M53 135l-2 10" stroke="#9BA3AF" stroke-width="3" stroke-linecap="round"/><circle cx="50.6" cy="146.5" r="3" fill="none" stroke="#9BA3AF" stroke-width="2.4"/>
  <!-- waving arm (right) -->
  <g class="lg-bob__arm">
    <path d="M100 88c8-4 14-14 16-26" stroke="url(#lg-check)" stroke-width="12" stroke-linecap="round" fill="none"/>
    <g transform="translate(117 55)"><circle r="7.5" fill="#F5C49C"/><path d="M-6-3l-3-7M-2-6l-1-8M2-6l1-8M5.5-3l3-6" stroke="#F5C49C" stroke-width="3.4" stroke-linecap="round"/></g>
  </g>
  <!-- neck + head -->
  <rect x="62" y="74" width="16" height="10" rx="4" fill="#E9B386"/>
  <circle cx="44" cy="55" r="6" fill="#F0BA8E"/><circle cx="96" cy="55" r="6" fill="#F0BA8E"/>
  <ellipse cx="70" cy="53" rx="25" ry="26" fill="#F5C49C"/>
  <path d="M46 48c2-6 4-8 6-9M94 48c-2-6-4-8-6-9" stroke="#7A4A26" stroke-width="4" stroke-linecap="round" fill="none"/>
  <g class="lg-bob__eyes"><ellipse cx="61" cy="53" rx="3.4" ry="4.2" fill="#2B2F36"/><ellipse cx="79" cy="53" rx="3.4" ry="4.2" fill="#2B2F36"/><circle cx="62.2" cy="51.4" r="1.2" fill="#fff"/><circle cx="80.2" cy="51.4" r="1.2" fill="#fff"/></g>
  <path d="M56 45.5q5-3 9 0M75 45.5q5-3 9 0" stroke="#7A4A26" stroke-width="2.4" stroke-linecap="round" fill="none"/>
  <ellipse cx="70" cy="60" rx="4.6" ry="3.6" fill="#EBA57C"/>
  <circle cx="54.5" cy="63" r="4.4" fill="#F59A8B" opacity=".55"/><circle cx="85.5" cy="63" r="4.4" fill="#F59A8B" opacity=".55"/>
  <path d="M60 66q10 9 20 0" stroke="#7A3B2B" stroke-width="2.6" stroke-linecap="round" fill="#fff"/>
  <!-- hard hat -->
  <path d="M43 40c0-17 12-27 27-27s27 10 27 27z" fill="url(#lg-hat)"/>
  <path d="M66 14h8l1 26h-10z" fill="#FFE98A" opacity=".85"/>
  <rect x="37" y="37" width="66" height="7.5" rx="3.7" fill="#F2B10C"/>
  <path d="M50 26c3-6 7-9 12-10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6" fill="none"/>
</svg>`;
}

export function initG({ ACTIONS, svg, stage, main, talk, tree, minimap, body, q, ls }) {
  const L = 'g', city = () => window.__codelensCity, W = () => window.CodeLensWorkspace, P = window.__codelensPlan;
  const icon = k => ICON_G[k] ? '<svg viewBox="0 0 20 20" aria-hidden="true">' + ICON_G[k] + '</svg>' : svg(k);
  const name = MASCOT.name || 'Bob';
  const use3d = MASCOT.mode === '3d';
  if (use3d) body.classList.add('bob-3d');
  const ui = el('div', 'lg-ui');

  /* ---------- the view tabs: a small pill top-right (Code tab opens the file) ---------- */
  const tabs = $('.ws-tabs'); if (tabs) tabs.classList.add('lg-panel', 'lg-tabs');

  /* ---------- bottom-left: minimap + legend ---------- */
  const dock = el('div', 'lg-dockl');
  const map = el('section', 'lg-panel lg-map'); map.setAttribute('aria-label', 'Map of the city');
  const mh = el('p', 'lg-cap'); mh.append(el('b', null, 'Map'), el('span', null, 'click to jump'));
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 220; cv.setAttribute('aria-label', 'Minimap: click a spot to fly there'); cv.tabIndex = 0;
  map.append(cv, mh);
  if (P) minimap(cv, P);
  cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); city()?.fitView?.(); } });

  const leg = el('section', 'lg-panel lg-legend'); leg.setAttribute('aria-label', 'What the colours mean');
  leg.append(el('p', 'lg-legend__h', 'How to read it'));
  const rows = el('ul', 'lg-legend__rows');
  [['tall', 'Taller = more lines of code'], ['sel', 'Yellow = the file you picked'], ['uses', 'Orange line = files it uses'], ['by', 'Blue line = files that use it'], ['grey', 'Grey = not code (images, data)']]
    .forEach(([k, t]) => { const li = el('li'); const i = el('i', 'lx-k lx-k--' + k); i.setAttribute('aria-hidden', 'true'); li.append(i, document.createTextNode(t)); rows.append(li); });
  leg.append(rows);
  const cl = $('[data-colorlegend]'); if (cl) leg.append(cl);   // health / language colours join when switched on
  const keys = el('p', 'lg-legend__keys'); [['Drag', 'turn'], ['Scroll', 'zoom'], ['Right-drag', 'move']].forEach(([k, t]) => { const s = el('span'); s.append(el('kbd', null, k), document.createTextNode(' ' + t)); keys.append(s); });
  leg.append(keys);
  dock.append(map, leg);

  /* ---------- bottom-right: the guide, his bubble and the tools menu ---------- */
  const guide = el('div', 'lg-guide');
  const bubble = el('div', 'lg-bubble'); bubble.setAttribute('role', 'status');
  const bx = el('button', 'lg-x'); bx.type = 'button'; bx.innerHTML = icon('close'); bx.setAttribute('aria-label', 'Hide the speech bubble');
  const bStep = el('p', 'lg-bubble__step'), bTitle = el('p', 'lg-bubble__h'), bText = el('p', 'lg-bubble__t'), bLive = el('p', 'cl-sr');
  bText.setAttribute('aria-hidden', 'true'); bLive.setAttribute('aria-live', 'polite');
  const bDots = el('ol', 'lg-dots'); bDots.setAttribute('aria-hidden', 'true');
  const bBtns = el('div', 'lg-bubble__btns');
  bubble.append(bx, bStep, bTitle, bText, bLive, bDots, bBtns);

  const bob = el('button', 'lg-bobbtn'); bob.type = 'button';
  bob.setAttribute('aria-haspopup', 'true'); bob.setAttribute('aria-expanded', 'false'); bob.setAttribute('aria-controls', 'lg-menu');
  bob.setAttribute('aria-label', name + ': open the tools menu and the guided tour');
  if (MASCOT.art && MASCOT.art !== 'builder') { const img = el('img', 'lg-bob'); img.src = MASCOT.art; img.alt = ''; bob.append(img); } else bob.innerHTML = builderSVG();
  const tag = el('span', 'lg-bobtag', name); bob.append(tag);

  /* tools menu: 2 columns of labelled icon buttons with one-line hints */
  const menu = el('div', 'lg-panel lg-menu'); menu.id = 'lg-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', name + "'s tools"); menu.hidden = true;
  const mhd = el('div', 'lg-menu__hd'); mhd.append(el('p', 'lg-menu__h', name + "'s toolbox"), el('p', 'lg-menu__sub', 'Pick anything. Toggles switch on and off.'));
  const grid = el('div', 'lg-menu__grid');
  const items = [];
  const ITEMS = [
    { key: 'guide', label: 'Start the guided tour', hint: name + ' shows you around, step by step', run: () => (use3d && window.__bobGuide ? window.__bobGuide.startTour(0) : startTour(0)), primary: true },
    { key: 'start', ...ACTIONS.start, primary: false },
    { key: 'tour', ...ACTIONS.tour },
    { key: 'ask', label: 'Ask a file', hint: 'Pick a building, then ask it anything', run: () => { openTalk(); const i = $('[data-follow]'); if (i) setTimeout(() => i.focus(), 280); } },
    { key: 'search', ...ACTIONS.search },
    { key: 'health', ...ACTIONS.health },
    { key: 'night', ...ACTIONS.night },
    { key: 'labels', ...ACTIONS.labels },
    { key: 'sidebar', label: 'Files sidebar', hint: 'Show or hide the list of files', toggle: () => body.classList.contains('lx-files'), run: () => body.classList.toggle('lx-files') },
  ];
  for (const a of ITEMS) {
    if (!a.run || a.ok === false) continue;
    const b = el('button', 'lg-item' + (a.primary ? ' is-primary' : '') + (a.toggle ? ' is-toggle' : '')); b.type = 'button'; b.setAttribute('role', a.toggle ? 'menuitemcheckbox' : 'menuitem');
    b.dataset.k = a.key;
    b.innerHTML = '<span class="lg-item__i">' + icon(a.key === 'sidebar' ? 'sidebar' : a.key) + '</span><span class="lg-item__t"><b></b><small></small></span>' + (a.toggle ? '<span class="lg-switch" aria-hidden="true"><i></i></span>' : '');
    b.querySelector('b').textContent = a.label; b.querySelector('small').textContent = a.hint;
    b.addEventListener('click', () => { const keep = !!a.toggle; if (!keep) closeMenu(false); a.run(); setTimeout(sync, 60); });
    grid.append(b); items.push([b, a]);
  }
  menu.append(mhd, grid);
  function sync() { for (const [b, a] of items) if (a.toggle) b.setAttribute('aria-checked', String(!!a.toggle())); }

  guide.append(menu, bubble, bob);
  ui.append(dock, guide);
  stage.append(ui);

  /* the spotlight lives on the page so it can ring the chat panel too */
  // nothing in g should scroll the document (a focus or ring at the edge used to shift the whole page left)
  addEventListener('scroll', () => { if ((scrollX || scrollY) && body.classList.contains('lay-g')) scrollTo(0, 0); }, { passive: true });
  const spot = el('div', 'lg-spot'); spot.setAttribute('aria-hidden', 'true'); spot.hidden = true; ui.append(spot);

  /* ---------- the file chat: only when a building is picked; slides in, closable ---------- */
  const tx = el('button', 'lg-x lg-talkx'); tx.type = 'button'; tx.innerHTML = icon('close'); tx.setAttribute('aria-label', 'Close the file panel');
  talk.prepend(tx);
  function openTalk() { body.classList.add('lx-talk-open'); talk.inert = false; }
  function closeTalk() { body.classList.remove('lx-talk-open'); talk.inert = true; }
  tx.addEventListener('click', closeTalk);
  talk.inert = true;
  // workspace.select() already ran for the first file; from now on every pick opens the panel
  const c0 = city();
  if (c0 && !c0.__lgWrapped) { const orig = c0.select.bind(c0); c0.select = id => { orig(id); if (id != null && ready) openTalk(); }; c0.__lgWrapped = true; }
  let ready = false; setTimeout(() => { ready = true; }, 0);

  /* ---------- menu open / close + keyboard ---------- */
  function openMenu() { if (tour.on) return; sync(); menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); bob.setAttribute('aria-expanded', 'true'); body.classList.add('lg-menu-on'); hideBubble(); setTimeout(() => grid.querySelector('.lg-item')?.focus({ preventScroll: true }), 30); }
  function closeMenu(focusBob = true) { menu.classList.remove('is-open'); bob.setAttribute('aria-expanded', 'false'); body.classList.remove('lg-menu-on'); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, reduce() ? 0 : 180); if (focusBob) bob.focus({ preventScroll: true }); }
  bob.addEventListener('click', () => { if (tour.on) return; menu.hidden || !menu.classList.contains('is-open') ? openMenu() : closeMenu(); });
  menu.addEventListener('keydown', e => {
    const list = [...grid.querySelectorAll('.lg-item')], i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key];
    if (step && i >= 0) { e.preventDefault(); let j = i === 0 && step === 2 ? 1 : i + step; if (i === 0 && step === 1) j = 1; j = Math.max(0, Math.min(list.length - 1, j)); list[j].focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !guide.contains(e.target)) closeMenu(false); }, true);

  /* ---------- speech bubble with a typewriter ---------- */
  let typeT = 0;
  function say({ step = '', title = '', text = '', buttons = [], dots = null, wide = false }) {
    clearInterval(typeT);
    bubble.classList.toggle('is-wide', wide);
    bStep.textContent = step; bStep.hidden = !step; bTitle.textContent = title; bTitle.hidden = !title;
    bLive.textContent = (title ? title + '. ' : '') + text;
    bDots.replaceChildren(); bDots.hidden = !dots;
    if (dots) for (let i = 0; i < dots[1]; i++) { const d = el('li'); if (i === dots[0]) d.className = 'is-on'; else if (i < dots[0]) d.className = 'is-done'; bDots.append(d); }
    bBtns.replaceChildren(...buttons.map(([label, fn, cls, kbd]) => { const b = el('button', 'lg-bb ' + (cls || '')); b.type = 'button'; b.textContent = label; if (kbd) b.setAttribute('aria-keyshortcuts', kbd); b.addEventListener('click', fn); return b; }));
    bubble.hidden = false; bubble.classList.remove('is-in'); void bubble.offsetWidth; bubble.classList.add('is-in');
    bob.classList.remove('is-hop'); void bob.offsetWidth; bob.classList.add('is-hop');
    if (reduce()) { bText.textContent = text; return; }
    let n = 0; bText.textContent = ''; bText.dataset.full = text;
    typeT = setInterval(() => { n += 2; bText.textContent = text.slice(0, n); if (n >= text.length) clearInterval(typeT); }, 16);
  }
  bText.addEventListener('click', () => { clearInterval(typeT); bText.textContent = bText.dataset.full || bText.textContent; });
  function hideBubble() { clearInterval(typeT); bubble.hidden = true; }
  bx.addEventListener('click', () => { if (tour.on) endTour(); else { hideBubble(); ls.set('codelens.g.greeted', '1'); } });

  function greet() {
    say({ title: '', text: MASCOT.greeting || `Hey, I'm ${name}! Want a tour?`, buttons: [['Yes, show me', () => startTour(0), 'is-go'], ['Not now', () => { ls.set('codelens.g.greeted', '1'); say({ text: MASCOT.idle || 'Click me for tools and the guided tour.', buttons: [] }); setTimeout(() => { if (!tour.on && bubble.querySelector('.lg-bb') == null) hideBubble(); }, 4200); }, 'is-ghost']] });
  }

  /* ---------- the guided tour ---------- */
  const tour = { on: false, i: 0 };
  const bs = P ? P.buildings.filter(b => !b.members) : [];
  const tallest = () => { const id = city()?.tallest?.(); return id != null ? { id } : bs[0]; };
  const bigDistrict = () => P ? [...P.districts].filter(d => d.kind !== 'park' && d.buildings?.length).sort((a, b) => b.buildings.length - a.buildings.length)[0] : null;
  const cityRect = () => $('.ws-cityhost').getBoundingClientRect();
  const around = id => { const r = city()?.screenRect?.(id); if (!r) return null; const g = 10; return { left: r.left - g, top: r.top - g, width: r.width + g * 2, height: r.height + g * 2 }; };
  const STEPS = [
    { title: 'Welcome to your code city', text: 'This whole city is built from your project. Nothing was run, CodeLens only read the files. Let me show you how to read it.', go: () => { city()?.setDistrict?.(null, false); city()?.fitView?.(); }, target: null },
    { title: 'Every building is a file', text: 'Each building is one file. The taller it is, the more lines of code it has. This tower is the biggest file here.', go: async () => { const t = tallest(); if (t) { city()?.flyTo?.(t.id, 260); await wait(reduce() ? 50 : 760); } }, target: () => { const t = tallest(); return t ? around(t.id) : null; } },
    { title: 'Districts are folders', text: 'Files in the same folder share a block, like a neighbourhood. The yellow frame shows one folder. The signs on the ground tell you its name.', go: async () => { const d = bigDistrict(); if (d) { city()?.setDistrict?.(d.key, true); await wait(reduce() ? 50 : 760); } }, target: () => $('.cc-labels .is-on') },
    { title: 'Roads, lines and colours', text: 'Roads connect the blocks. When you pick a building, orange lines go to files it uses and blue lines come from files that use it. The key explains every colour, and the little map shows where you are: click it to jump.', go: async () => { city()?.setDistrict?.(null, false); city()?.fitView?.(); await wait(reduce() ? 50 : 500); }, target: () => dock },
    { title: 'Click a building', text: 'Click any building and this panel slides in. It tells you what the file does, what it uses and who uses it. Close it with the ×.', go: async () => { const t = tallest(); if (t) { W()?.select?.(t.id); openTalk(); await wait(320); } }, target: () => talk },
    { title: 'Double-click to open it', text: 'Double-click a building to open its real code, read only, with the building beside it. In there you can chat with the file and ask it questions.', go: async () => { closeTalk(); const t = tallest(); if (t) { city()?.flyTo?.(t.id, 230); await wait(reduce() ? 50 : 760); } }, target: () => { const t = tallest(); return t ? around(t.id) : null; } },
    { title: 'Start here', text: "Not sure where to begin? 'Start here' puts numbers on the 5 files to read first, in order. Click one to fly to it.", go: async () => { if (ACTIONS.start.ok !== false) { if (!window.CodeLensStart || !$('[data-startpanel]') || $('[data-startpanel]').hidden) ACTIONS.start.run(); await wait(260); } }, target: () => { const p = $('[data-startpanel]'); return p && !p.hidden ? p : null; }, leave: () => { const p = $('[data-startpanel]'); if (p && !p.hidden) $('[data-start-close]')?.click(); } },
    { title: 'The Summary tour', text: "Want the big picture? The Summary tour builds a mini city one file at a time, starting from the main file, and explains each step. It's in my toolbox.", go: async () => { city()?.fitView?.(); }, target: () => bob, done: true },
  ];
  function place(t) {
    if (!t) { spot.hidden = true; body.classList.remove('lg-dim'); return; }
    const r = t.getBoundingClientRect ? t.getBoundingClientRect() : t, pad = t.round ? 0 : 8;
    const host = cityRect();
    let x0 = Math.max(host.left - 4, r.left - pad), y0 = Math.max(0, r.top - pad), x1 = Math.min(innerWidth, r.left + r.width + pad), y1 = Math.min(innerHeight, r.top + r.height + pad);
    if (x1 - x0 < 20 || y1 - y0 < 20) { spot.hidden = true; return; }
    spot.hidden = false; body.classList.add('lg-dim');
    spot.classList.toggle('is-round', !!t.round);
    spot.style.transform = `translate(${x0}px, ${y0}px)`; spot.style.width = (x1 - x0) + 'px'; spot.style.height = (y1 - y0) + 'px';
  }
  let token = 0;
  async function show(i) {
    const prev = STEPS[tour.i]; if (prev && prev !== STEPS[i]) prev.leave?.();
    tour.i = i; const s = STEPS[i], my = ++token;
    const btns = [];
    if (i > 0) btns.push(['Back', () => show(i - 1), 'is-ghost', 'ArrowLeft']);
    btns.push(['Skip tour', endTour, 'is-ghost is-skip', 'Escape']);
    btns.push([s.done ? 'Finish' : 'Next', () => s.done ? endTour(true) : show(i + 1), 'is-go', 'ArrowRight']);
    say({ step: `Step ${i + 1} of ${STEPS.length}`, title: s.title, text: s.text, buttons: btns, dots: [i, STEPS.length], wide: true });
    spot.hidden = true;
    await s.go?.(); if (my !== token || !tour.on) return;
    place(s.target ? s.target() : null);
    bubble.querySelector('.is-go')?.focus({ preventScroll: true });
  }
  function startTour(i = 0) { if (!menu.hidden) closeMenu(false); tour.on = true; body.classList.add('lg-touring'); ls.set('codelens.g.greeted', '1'); show(i); }
  function endTour(finished) {
    STEPS[tour.i]?.leave?.(); tour.on = false; token++; body.classList.remove('lg-touring', 'lg-dim'); spot.hidden = true; ls.set('codelens.g.tour', finished ? 'done' : 'skipped');
    say({ text: finished ? "That's it, you're ready! Click me any time for tools." : 'No problem. Click me any time to start the tour or open my tools.', buttons: [] });
    setTimeout(() => { if (!tour.on && !bubble.querySelector('.lg-bb')) hideBubble(); }, 4200);
    bob.focus({ preventScroll: true });
  }
  addEventListener('keydown', e => {
    if (!tour.on || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); endTour(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); STEPS[tour.i].done ? endTour(true) : show(tour.i + 1); }
    else if (e.key === 'ArrowLeft' && tour.i > 0) { e.preventDefault(); show(tour.i - 1); }
  });
  // keep the ring on its target while the camera moves or the window resizes (cheap: one rect read per frame, only during the tour)
  (function follow() { if (tour.on && !spot.hidden) { const s = STEPS[tour.i]; const t = s.target?.(); if (t) place(t); } requestAnimationFrame(follow); })();

  /* ---------- first visit: the guide replaces the old intro pop-up and offers the tour ---------- */
  const intro = $('[data-intro]');
  if (intro?.open) { intro.close(); }
  const first = ls.get('codelens.g.greeted') !== '1' || q.has('guide');
  if (use3d) { bubble.hidden = true; }
  else if (q.get('tour') != null) setTimeout(() => startTour(Math.max(0, Math.min(STEPS.length - 1, (+q.get('tour') || 1) - 1))), 400);
  else if (first) setTimeout(() => { if (!document.querySelector('dialog[open]')) greet(); else { const iv = setInterval(() => { if (!document.querySelector('dialog[open]')) { clearInterval(iv); greet(); } }, 500); } }, 500);
  else bubble.hidden = true;

  sync();
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
  const cb = $('[data-colorby]'), lb = $('[data-labels]'); [cb, lb].forEach(b => b && new MutationObserver(sync).observe(b, { childList: true, characterData: true, subtree: true }));
  setTimeout(() => { const c = city(); if (c) { c.resize?.(); c.fitView?.(); } }, 120);
  return { layout: L, sync, tour: { start: startTour, end: endTour, show, get step() { return tour.on ? tour.i : -1; } }, menu: { open: openMenu, close: closeMenu } };
}
