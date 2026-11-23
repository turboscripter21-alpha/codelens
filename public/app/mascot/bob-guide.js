/* bob-guide.js: 3D Bob lives in the city scene (same renderer), walks the roads,
   runs the beginner tour, and explains a selected file. One character, paused with the city. */
import * as THREE from 'three';
import { createBob } from './bob3d.js';
import { introOf, localAnswer, findEntry, whereToStart } from '../insights.js';
import { MASCOT, FEATURES } from '../features.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduce() ? Math.min(ms, 50) : ms));
const NAME = MASCOT.name || 'Bob';
const SPEED = 16;
const PAD_Y = 0.25;

export function initBobGuide({ city, plan, host, files = [], byPath = {}, buildingOf }) {
  if (!city?.scene || !plan) return null;

  const bob = createBob({ scene: city.scene, reducedMotion: reduce(), castShadow: true });
  const home = homePos(city, plan);
  bob.root.position.set(home.x, home.y, home.z);
  bob.play('idle');

  const stage = host || $('[data-city]') || document.body;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
  const world = el('div', 'bob-world'); world.hidden = true; world.setAttribute('role', 'status');
  world.append(el('p', 'bob-world__who', NAME), el('p', 'bob-world__t'));
  stage.append(world);
  const bar = el('div', 'bob-tourbar'); bar.hidden = true; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', 'Guided tour');
  const barStep = el('p', 'bob-tourbar__step');
  const barBtns = el('div', ''); bar.append(barStep, barBtns);
  document.body.append(bar);

  const tmp = new THREE.Vector3();
  let following = false, followOff = new THREE.Vector3(16, 11, 20), focusPt = null;
  let path = [], dist = 0, walking = false, walkDone = null, faceYaw = 0;
  let tour = { on: false, i: 0, token: 0 };
  let typeT = 0, speakHide = 0, armed = false;
  let lastNeed = false;

  function homePos(city, plan) {
    const d = plan.districts?.find((x) => x.plaza) || plan.districts?.find((x) => x.kind !== 'park' && x.buildings?.length);
    if (d?.plaza) return { x: d.plaza.x, z: d.plaza.z, y: PAD_Y };
    if (d?.pad) return { x: (d.pad.x0 + d.pad.x1) / 2, z: d.pad.z1 + 2.2, y: PAD_Y };
    const gw = city.gateway?.(); if (gw) return { x: gw.x - 6, z: gw.z, y: PAD_Y };
    return { x: 0, z: 0, y: PAD_Y };
  }
  function yawOf(dx, dz) { return Math.atan2(dx, dz); }
  function curb(id) { return city.curbOf?.(id) || null; }

  function goTo(x, z) {
    const p = bob.root.position;
    const raw = city.routeTo?.(p.x, p.z, x, z) || [{ x: p.x, z: p.z, y: PAD_Y }, { x, z, y: PAD_Y }];
    path = [];
    for (const q of raw) {
      if (!path.length || Math.hypot(q.x - path[path.length - 1].x, q.z - path[path.length - 1].z) > 0.35) path.push({ x: q.x, z: q.z, y: q.y ?? PAD_Y });
    }
    dist = 0; walking = path.length > 1;
    if (reduce() || !walking) {
      bob.root.position.set(x, PAD_Y, z); walking = false; bob.play('idle'); return Promise.resolve();
    }
    bob.play('walk'); city.requestRender?.();
    return new Promise((res) => { walkDone = res; });
  }
  function face(x, z) {
    faceYaw = yawOf(x - bob.root.position.x, z - bob.root.position.z);
  }
  async function walkAndPoint(idOrPos, look) {
    const dest = typeof idOrPos === 'string' ? curb(idOrPos) : idOrPos;
    if (!dest) return;
    const at = look || (typeof idOrPos === 'string' ? plan.buildings.find((b) => b.id === idOrPos) : null);
    if (at && at.x != null && at.z != null) focusPt = { x: at.x, y: 3, z: at.z };
    else if (dest) focusPt = { x: dest.x, y: 2, z: dest.z };
    await goTo(dest.x, dest.z);
    if (at && at.x != null && at.z != null) face(at.x, at.z);
    else if (look) face(look.x, look.z);
    bob.play('point');
  }

  function placeWorld() {
    if (world.hidden) return;
    const cam = city.camera; if (!cam) return;
    bob.headWorldPosition(tmp).project(cam);
    const r = (city.renderer?.domElement || stage).getBoundingClientRect(), sr = stage.getBoundingClientRect();
    if (tmp.z > 1 || tmp.x < -1.4 || tmp.x > 1.4) { world.style.opacity = '0'; return; }
    const x = r.left - sr.left + (tmp.x * 0.5 + 0.5) * r.width;
    const y = r.top - sr.top + (-tmp.y * 0.5 + 0.5) * r.height;
    world.style.opacity = '1';
    world.style.left = x + 'px'; world.style.top = y + 'px';
  }
  function say(text, { linger = 0, title } = {}) {
    const msg = String(text || '');
    bob.say(msg);
    const node = world.querySelector('.bob-world__t');
    world.hidden = false; clearInterval(typeT); clearTimeout(speakHide);
    if (reduce()) node.textContent = msg;
    else { let n = 0; node.textContent = ''; typeT = setInterval(() => { n += 2; node.textContent = msg.slice(0, n); if (n >= msg.length) clearInterval(typeT); }, 18); }
    if (title) world.querySelector('.bob-world__who').textContent = title;
    else world.querySelector('.bob-world__who').textContent = NAME;
    if (linger) speakHide = setTimeout(() => { if (!tour.on) world.hidden = true; if (bob.animation === 'talk') bob.play('idle'); }, linger);
    city.requestRender?.();
  }

  function beginFollow() {
    followOff.set(16, 11, 20);
    following = true;
  }
  function endFollow() { following = false; }
  function followTick() {
    if (!following || !city.camera || !city.controls) return;
    const cam = city.camera, ctl = city.controls;
    const bx = bob.root.position.x, by = bob.root.position.y + 1.15, bz = bob.root.position.z;
    const want = focusPt
      ? tmp.set((bx + focusPt.x) * 0.5, Math.max(by, (focusPt.y || 1.2) * 0.4 + 1), (bz + focusPt.z) * 0.5)
      : tmp.set(bx, by, bz);
    ctl.target.lerp(want, reduce() ? 1 : 0.1);
    const dest = want.clone().add(followOff);
    cam.position.lerp(dest, reduce() ? 1 : 0.09);
    ctl.update?.();
  }

  function tick(dt) {
    if (walking && path.length > 1) {
      let acc = 0, seg = 0;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
        if (acc + L >= dist) { seg = i; break; }
        acc += L; seg = i;
      }
      const a = path[seg], b = path[Math.min(seg + 1, path.length - 1)];
      const L = Math.max(1e-4, Math.hypot(b.x - a.x, b.z - a.z));
      const u = Math.min(1, (dist - acc) / L);
      bob.root.position.set(a.x + (b.x - a.x) * u, PAD_Y, a.z + (b.z - a.z) * u);
      const yw = yawOf(b.x - a.x, b.z - a.z);
      bob.root.rotation.y = yw;
      dist += SPEED * dt;
      const total = path.reduce((s, p, i) => i ? s + Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0, 0);
      if (dist >= total) {
        const last = path[path.length - 1];
        bob.root.position.set(last.x, PAD_Y, last.z);
        walking = false; bob.play('idle'); walkDone?.(); walkDone = null;
      }
    } else {
      // ease yaw toward faceYaw when standing
      let d = faceYaw - bob.root.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      bob.root.rotation.y += d * Math.min(1, 8 * dt);
    }
    bob.update(dt);
    if (following) followTick();
    placeWorld();
    const need = walking || following || bob.needsTick() || !world.hidden || tour.on;
    lastNeed = need;
    return need;
  }
  const offTicker = city.addTicker?.(tick);

  /* ---------- tour ---------- */
  function tallest() { const id = city.tallest?.(); return id && plan.buildings.find((b) => b.id === id) || plan.buildings.filter((b) => !b.members).sort((a, b) => (b.score || 0) - (a.score || 0))[0]; }
  function bigDistrict() { return [...(plan.districts || [])].filter((d) => d.kind !== 'park' && d.buildings?.length).sort((a, b) => b.buildings.length - a.buildings.length)[0]; }
  function rootDistrict() {
    return (plan.districts || []).find((d) => d.kind !== 'park' && (!d.key || d.key === '/' || d.key === '(root)' || /root|centre|center|town/i.test(d.label || '')))
      || (plan.districts || []).find((d) => d.kind !== 'park' && (d.buildings || []).some((i) => { const b = plan.buildings[i] || plan.buildings.find((x) => x === i || x.id === i); return b && !String(b.id || b).includes('/'); }));
  }
  function rootBuilding() {
    const filesRoot = (plan.buildings || []).filter((b) => !b.members && !String(b.id).includes('/'));
    return filesRoot.sort((a, b) => (b.score || 0) - (a.score || 0))[0] || tallest();
  }
  function entryBuilding() {
    const by = byPath || {};
    const found = files.length ? findEntry(files, null) : null;
    if (found?.path) { const b = buildingOf?.(found.path) || plan.buildings.find((x) => x.id === found.path || (x.members || []).includes(found.path)); if (b) return b; }
    const names = /(^|\/)(index|main|app|server|cli|__main__|manage)\.[a-z]+$/i;
    return plan.buildings.find((b) => !b.members && names.test(b.id)) || tallest();
  }
  function startBuilding() {
    try {
      const entry = files.length ? findEntry(files, null) : null;
      const list = entry ? whereToStart(files, entry) : [];
      const p = list?.[0]?.path;
      if (p) return buildingOf?.(p) || plan.buildings.find((b) => b.id === p || (b.members || []).includes(p)) || entryBuilding();
    } catch { /* insights may want a richer file object */ }
    return entryBuilding();
  }

  const STEPS = [
    { title: 'Welcome to your code city', text: 'This whole city is built from your project. Nothing was run — CodeLens only read the files. Walk with me and I will show you how to read it.', go: async () => { city.setDistrict?.(null, false); city.fitView?.(); await wait(400); beginFollow(); await goTo(home.x, home.z); bob.play('wave'); } },
    { title: 'Districts are folders', text: 'Files in the same folder share a block, like a neighbourhood. The yellow frame is one folder. The signs on the ground tell you its name.', go: async () => { const d = bigDistrict(); if (d) { city.setDistrict?.(d.key, false); const p = d.pad; await walkAndPoint({ x: (p.x0 + p.x1) / 2, z: p.z1 + 2.2 }, { x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2 }); beginFollow(); } } },
    { title: 'The tallest file', text: 'Each building is one file. The taller it is, the more lines of code it has. This tower is the biggest file here.', go: async () => { city.setDistrict?.(null, false); const t = tallest(); if (t) { await walkAndPoint(t.id, t); beginFollow(); } } },
    { title: 'The entry point', text: 'This is a good place to start reading: the entry file, where the project begins. I will stand beside it so you can see the door.', go: async () => { const t = entryBuilding(); if (t) { await walkAndPoint(t.id, t); beginFollow(); } } },
    { title: 'Start here', text: 'Not sure where to begin? “Start here” marks a few files to read first, in order. This is the first one I would open.', go: async () => { const t = startBuilding(); if (t) { await walkAndPoint(t.id, t); beginFollow(); window.CodeLensStart || $('[data-start-open]')?.click?.(); } } },
    { title: 'City hall, the project root', text: 'Files that sit at the top of the project, with no folder around them, live here in the town centre. Think of it as city hall.', go: async () => { $('[data-start-close]')?.click?.(); const d = rootDistrict(); if (d) city.setDistrict?.(d.key, false); const t = rootBuilding(); if (t) { await walkAndPoint(t.id, t); beginFollow(); } } },
    { title: 'The gateway', text: 'The road out of town is the gateway — the way this project talks to the outside world. Traffic heads this way when a file is an exit or an app entry.', go: async () => { city.setDistrict?.(null, false); const g = city.gateway?.() || plan.gateway; if (g) { await walkAndPoint({ x: g.x, z: g.z }, { x: g.x + 4, z: g.z }); beginFollow(); } } },
    { title: 'Ask me about a file', text: 'Click any building and I will walk over and tell you what that file does, in plain words. You can also ask a question in the panel. Ready when you are!', go: async () => { const t = tallest(); if (t) { await walkAndPoint(t.id, t); beginFollow(); bob.play('talk'); } }, done: true },
  ];

  function renderBar() {
    const s = STEPS[tour.i], n = STEPS.length;
    barStep.textContent = `Step ${tour.i + 1} of ${n}`;
    barBtns.replaceChildren();
    const mk = (label, fn, cls) => { const b = el('button', cls || ''); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); return b; };
    if (tour.i > 0) barBtns.append(mk('Back', () => show(tour.i - 1), ''));
    barBtns.append(mk('Skip', () => endTour(false), ''));
    barBtns.append(mk(s.done ? 'Finish' : 'Next', () => s.done ? endTour(true) : show(tour.i + 1), 'is-go'));
    bar.hidden = false;
  }
  async function show(i) {
    tour.i = Math.max(0, Math.min(STEPS.length - 1, i));
    const s = STEPS[tour.i], my = ++tour.token;
    renderBar(); say(s.text); world.hidden = false;
    beginFollow();
    await s.go?.(); if (my !== tour.token || !tour.on) return;
    bob.play(s.done ? 'wave' : 'talk');
  }
  function startTour(i = 0) {
    tour.on = true; tour.token++; document.body.classList.add('lg-touring');
    document.body.classList.remove('lx-talk-open');
    try { localStorage.setItem('codelens.g.greeted', '1'); } catch { /* */ }
    beginFollow(); show(i);
  }
  function endTour(finished) {
    tour.on = false; tour.token++; bar.hidden = true; document.body.classList.remove('lg-touring');
    endFollow(); armed = true; city.setDistrict?.(null, false);
    say(finished ? "That's it — you are ready! Click a building and I will come and explain it. Or click me for tools." : 'No problem. Click a building and I will walk over, or start the tour again any time.', { linger: 5000 });
    bob.play(finished ? 'celebrate' : 'idle');
    setTimeout(() => { if (!tour.on && bob.animation === 'celebrate') bob.play('idle'); }, 1800);
    try { localStorage.setItem('codelens.g.tour', finished ? 'done' : 'skipped'); } catch { /* */ }
  }

  addEventListener('keydown', (e) => {
    if (!tour.on || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); endTour(false); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); STEPS[tour.i].done ? endTour(true) : show(tour.i + 1); }
    else if (e.key === 'ArrowLeft' && tour.i > 0) { e.preventDefault(); show(tour.i - 1); }
  });

  /* ---------- explain a selected file ---------- */
  async function explain(pathOrId, { question } = {}) {
    if (tour.on) return;
    const f = byPath[pathOrId] || byPath[buildingOf?.(pathOrId)?.id] || files.find((x) => x.path === pathOrId);
    const b = buildingOf?.(f?.path || pathOrId) || plan.buildings.find((x) => x.id === pathOrId || x.id === f?.path);
    if (b) { armed = true; beginFollow(); await walkAndPoint(b.id, b); endFollow(); }
    bob.play('think'); await wait(reduce() ? 40 : 350);
    let text;
    if (question && f) text = localAnswer(question, f, {});
    else if (f) text = introOf(f);
    else text = `This building is ${pathOrId}. I do not have more detail on it just now.`;
    // beginner rewrite: introOf is already plain
    say(text, { linger: Math.max(4000, text.length * 40) });
  }

  function onSelect(path) {
    if (!armed && !tour.on) { /* ignore the automatic first select, but arm after greet */ return; }
    if (tour.on) return;
    explain(path);
  }

  function greet() {
    beginFollow();
    city.fitView?.();
    setTimeout(() => {
      followOff.set(14, 10, 18); beginFollow();
      bob.play('wave');
      say(MASCOT.greeting || `Hey, I'm ${NAME}! Want a tour of your city?`, { linger: 0 });
      // offer buttons via tour bar style chip
      bar.hidden = false; barStep.textContent = NAME;
      barBtns.replaceChildren();
      const go = el('button', 'is-go'); go.type = 'button'; go.textContent = 'Yes, show me'; go.addEventListener('click', () => startTour(0));
      const no = el('button', ''); no.type = 'button'; no.textContent = 'Not now'; no.addEventListener('click', () => { bar.hidden = true; world.hidden = true; endFollow(); bob.play('idle'); armed = true; try { localStorage.setItem('codelens.g.greeted', '1'); } catch { /* */ } });
      barBtns.append(no, go);
    }, 500);
  }

  addEventListener('codelens:chat', (e) => {
    const d = e.detail || {}; if (!d.text || tour.on) return;
    bob.play('talk');
    say(d.text, { linger: Math.max(4000, String(d.text).length * 35) });
  });

  // first visit
  const q = new URLSearchParams(location.search);
  let greeted = false;
  try { greeted = localStorage.getItem('codelens.g.greeted') === '1' && !q.has('guide') && q.get('tour') == null; } catch { /* */ }
  if (q.get('tour') != null) setTimeout(() => startTour(Math.max(0, Math.min(STEPS.length - 1, (+q.get('tour') || 1) - 1))), 600);
  else if (!greeted) setTimeout(greet, 700);
  else armed = true;

  const api = {
    bob, startTour, endTour, show, explain, onSelect, goTo, greet,
    get touring() { return tour.on; },
    get step() { return tour.on ? tour.i : -1; },
    get walking() { return walking; },
    get ready() { return true; },
    frame(look) {
      const p = bob.root.position, cam = city.camera, ctl = city.controls;
      if (!cam || !ctl) return;
      const lx = look?.x ?? p.x, lz = look?.z ?? p.z, ly = look?.y ?? 2;
      const mx = (p.x + lx) / 2, mz = (p.z + lz) / 2;
      ctl.target.set(mx, 1.4, mz);
      cam.position.set(mx + 14, 10, mz + 16);
      ctl.update?.(); city.requestRender?.();
    },
    arm() { armed = true; },
    dispose() { offTicker?.(); bob.dispose(); world.remove(); bar.remove(); },
  };
  window.__bobGuide = api;
  return api;
}
