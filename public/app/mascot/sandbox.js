/* sandbox.js: a standalone practice stage for the 3D Bob module. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createBob, BOB_ANIMS, countTriangles } from './bob3d.js';
import { FEATURES } from '../features.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = $('[data-canvas]'), stage = $('[data-stage]');
const bubble = $('[data-bubble]'), bubbleText = $('[data-bubble-text]');
const fpsEl = $('[data-fps]'), trisEl = $('[data-tris]');
const anims = $('[data-anims]');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
camera.position.set(2.4, 2.0, 4.6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.target.set(0, 0.9, 0); controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 1.2; controls.maxDistance = 12;

const hemi = new THREE.HemisphereLight(0xb8d8ff, 0xe8d5b0, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.0); sun.position.set(4, 8, 5); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 24;
sun.shadow.camera.left = sun.shadow.camera.bottom = -4; sun.shadow.camera.right = sun.shadow.camera.top = 4;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffe0c0, 0.3); fill.position.set(-3, 2, 2); scene.add(fill);
const moon = new THREE.DirectionalLight(0xc5d4f0, 0); moon.position.set(-3, 6, -2); scene.add(moon);

const ground = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshStandardMaterial({ color: 0xd5ddd0, roughness: 0.9, metalness: 0 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const ring = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.5, 48), new THREE.MeshBasicMaterial({ color: 0xb7c4b0, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe27a, fog: false }));
sunBall.position.set(3.2, 3.6, -2.4); scene.add(sunBall);
const moonBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8eef8, fog: false }));
moonBall.position.set(-3.0, 3.4, -2.2); moonBall.visible = false; scene.add(moonBall);

const bob = createBob({ scene, reducedMotion: reduce(), castShadow: true });
bob.root.position.set(0, 0, 0);
bob.play('idle');

let night = false, corner = false, running = true, raf = 0, last = performance.now();
let frames = 0, fpsT = performance.now(), fps = 0, typeTimer = 0;
const tmp = new THREE.Vector3();

function resize() {
  const w = (corner ? canvas.clientWidth : stage.clientWidth) || 1, h = (corner ? canvas.clientHeight : stage.clientHeight) || 1;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function setNight(on) {
  night = !!on; document.body.classList.toggle('is-night', night);
  $('[data-night]').setAttribute('aria-pressed', String(night));
  scene.background = new THREE.Color(night ? 0x0b1220 : 0xc8e0f5);
  if (corner) renderer.setClearColor(0x000000, 0); else renderer.setClearColor(night ? 0x0b1220 : 0xc8e0f5, 1);
  hemi.color.set(night ? 0x1a2744 : 0xb8d8ff); hemi.groundColor.set(night ? 0x0d1218 : 0xe8d5b0);
  hemi.intensity = night ? 0.45 : 1.2; sun.intensity = night ? 0.15 : 2.0; moon.intensity = night ? 0.9 : 0;
  fill.intensity = night ? 0.15 : 0.3; ground.material.color.set(night ? 0x2a3140 : 0xd5ddd0);
  ring.material.color.set(night ? 0x3a4558 : 0xb7c4b0);
  sunBall.visible = !night; moonBall.visible = night;
}
function setCorner(on) {
  corner = !!on; document.body.classList.toggle('is-corner', corner);
  $('[data-corner]').setAttribute('aria-pressed', String(corner));
  if (corner) {
    renderer.setClearColor(0x000000, 0); scene.background = null; ground.visible = false; ring.visible = false;
    sunBall.visible = false; moonBall.visible = false;
    camera.position.set(0.55, 1.2, 3.2); controls.target.set(0, 0.9, 0); controls.update();
  } else {
    ground.visible = true; ring.visible = true; setNight(night);
    camera.position.set(2.4, 2.0, 4.6); controls.target.set(0, 0.9, 0); controls.update();
  }
  resize();
}
function placeBubble() {
  if (bubble.hidden) return;
  bob.headWorldPosition(tmp).project(camera);
  const r = canvas.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  if (tmp.z > 1 || tmp.z < -1) { bubble.style.opacity = '0'; return; }
  const x = r.left - sr.left + (tmp.x * 0.5 + 0.5) * r.width;
  const y = r.top - sr.top + (-tmp.y * 0.5 + 0.5) * r.height;
  bubble.style.opacity = '1';
  bubble.style.left = x + 'px'; bubble.style.top = y + 'px'; bubble.style.transform = 'translate(-50%, -110%)';
}
function say(text) {
  const msg = String(text || '').trim(); if (!msg) return;
  bob.say(msg);
  clearTimeout(typeTimer); bubble.hidden = false; bubbleText.textContent = '';
  let n = 0;
  const tick = () => {
    n = reduce() ? msg.length : Math.min(msg.length, n + 1);
    bubbleText.textContent = msg.slice(0, n);
    if (n < msg.length) typeTimer = setTimeout(tick, 28);
  };
  tick();
  const dur = Math.max(1800, Math.min(9000, 900 + msg.length * 45));
  clearTimeout(say.hideT); say.hideT = setTimeout(() => { if (!bubble.hidden) bubble.hidden = true; if (bob.animation === 'talk') bob.play('idle'); syncBtns(); }, dur);
  syncBtns();
}
function play(name) { clearTimeout(typeTimer); bubble.hidden = true; bob.play(name); syncBtns(); }
function syncBtns() {
  anims.querySelectorAll('[data-anim]').forEach((b) => b.classList.toggle('is-on', b.dataset.anim === bob.animation));
}
function loop(now) {
  raf = requestAnimationFrame(loop);
  if (!running || document.hidden) { last = now; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  bob.update(dt); controls.update(); placeBubble(); renderer.render(scene, camera);
  frames++; if (now - fpsT > 500) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; fpsEl.textContent = fps + ' fps'; }
}

BOB_ANIMS.forEach((name) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sb-btn'; b.dataset.anim = name;
  b.textContent = name[0].toUpperCase() + name.slice(1); b.addEventListener('click', () => play(name)); anims.append(b);
});
$('[data-say-form]').addEventListener('submit', (e) => { e.preventDefault(); say($('[data-say-input]').value || 'Can we fix it? Yes we can!'); });
$('[data-night]').addEventListener('click', () => setNight(!night));
$('[data-corner]').addEventListener('click', () => setCorner(!corner));
$('[data-reset]').addEventListener('click', () => { if (corner) setCorner(true); else { camera.position.set(2.4, 2.0, 4.6); controls.target.set(0, 0.9, 0); controls.update(); } });
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => bob.setReducedMotion(e.matches));

setNight(false); resize();
trisEl.textContent = String(bob.triangleCount());
syncBtns();
raf = requestAnimationFrame(loop);

window.__bobSandbox = {
  play, say, setNight, setCorner,
  frameFace() { camera.position.set(0.28, 1.45, 1.15); controls.target.set(0, 1.32, 0); controls.update(); },
  frameBody() { camera.position.set(2.4, 2.0, 4.6); controls.target.set(0, 0.9, 0); controls.update(); },
  bob, camera, controls, renderer, scene,
  triangleCount: () => bob.triangleCount(),
  get fps() { return fps; },
  ready: true,
};
window.__bobSandboxReady = true;
if (!FEATURES.BOB_EVERYWHERE) { /* sandbox still works without the page helper */ }
