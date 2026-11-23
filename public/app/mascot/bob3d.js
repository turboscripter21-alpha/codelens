/* bob3d.js — original low-poly "builder" guide, drawn from three.js primitives.
   Not official artwork or a licensed model. Cute, city-matching style:
   yellow hard hat, round face, plaid shirt (canvas texture), blue overalls, tool belt, boots.
   API: createBob({ scene, reducedMotion }), play(name), say(text), lookAt(point), update(dt), dispose().
   createBobOverlay({ canvas }) is a tiny standalone renderer for corner / sandbox previews. */
import * as THREE from 'three';

export const BOB_ANIMS = Object.freeze(['idle', 'wave', 'talk', 'point', 'walk', 'celebrate', 'think']);

export function countTriangles(root) {
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    n += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
  });
  return Math.round(n);
}

function plaidTexture() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([0xE4, 0x57, 0x3D, 255]), 1, 1);
    t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#C63B28'; ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = '#E4573D'; for (let i = 0; i < s; i += 8) ctx.fillRect(i, 0, 4, s);
  ctx.fillStyle = '#F27B5E'; for (let i = 0; i < s; i += 8) ctx.fillRect(0, i, 4, s);
  ctx.fillStyle = 'rgba(255,177,153,0.45)';
  for (let i = 0; i < s; i += 8) { ctx.fillRect(i, i, 4, 4); ctx.fillRect((i + 4) % s, (i + 4) % s, 4, 4); }
  ctx.fillStyle = '#8E2A1C';
  for (let i = 0; i < s; i += 8) { ctx.fillRect(i + 3, 0, 1, s); ctx.fillRect(0, i + 3, s, 1); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 4);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
}

function std(opts) {
  return new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.04, flatShading: true, ...opts });
}

function add(parent, geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx, sy, sz, name, cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  if (sx != null) m.scale.set(sx, sy ?? sx, sz ?? sx);
  if (name) m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m); return m;
}
function group(parent, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, name } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz);
  if (name) g.name = name; if (parent) parent.add(g); return g;
}

/**
 * @param {{ scene?: import('three').Scene, parent?: import('three').Object3D, reducedMotion?: boolean, scale?: number, castShadow?: boolean }} [opts]
 */
export function createBob({ scene, parent, reducedMotion = false, scale = 1, castShadow = true } = {}) {
  const geos = new Set(), mats = {};
  const track = (g) => { geos.add(g); return g; };
  const box = (w, h, d) => track(new THREE.BoxGeometry(w, h, d));
  const sph = (r, ws = 8, hs = 6) => track(new THREE.SphereGeometry(r, ws, hs));
  const cyl = (rt, rb, h, seg = 8) => track(new THREE.CylinderGeometry(rt, rb, h, seg));

  mats.skin = std({ color: 0xF5C49C, flatShading: false, roughness: 0.72 });
  mats.blush = std({ color: 0xF4A3A0, flatShading: false, roughness: 0.8, transparent: true, opacity: 0.65 });
  mats.eye = std({ color: 0xFFF8F0, flatShading: false, roughness: 0.35 });
  mats.iris = std({ color: 0x2B2F36, flatShading: false, roughness: 0.28 });
  mats.shine = std({ color: 0xffffff, flatShading: false, roughness: 0.2 });
  mats.brow = std({ color: 0x4A3020 });
  mats.lip = std({ color: 0x8B3A3A, flatShading: false, roughness: 0.6 });
  mats.cavity = std({ color: 0x4A1E22, roughness: 0.9 });
  mats.hat = std({ color: 0xFFD54A, roughness: 0.45 });
  mats.hatDeep = std({ color: 0xF0B40E, roughness: 0.48 });
  mats.hatBand = std({ color: 0xD9A00C, roughness: 0.5 });
  mats.hair = std({ color: 0x5A3A22, roughness: 0.7 });
  mats.shirt = std({ map: plaidTexture(), color: 0xffffff, roughness: 0.7 });
  mats.denim = std({ color: 0x3E73C7, roughness: 0.62 });
  mats.denimDeep = std({ color: 0x2F5FB0, roughness: 0.62 });
  mats.belt = std({ color: 0x8A5A2B, roughness: 0.7 });
  mats.buckle = std({ color: 0xD9B44A, roughness: 0.35, metalness: 0.55 });
  mats.boot = std({ color: 0x7A4A26, roughness: 0.75 });
  mats.sole = std({ color: 0x3D2414, roughness: 0.9 });
  mats.wood = std({ color: 0xC98A4B, roughness: 0.7 });
  mats.steel = std({ color: 0x8A93A0, roughness: 0.35, metalness: 0.7 });
  mats.steelDeep = std({ color: 0x6E7682, roughness: 0.35, metalness: 0.7 });
  mats.pencil = std({ color: 0xFFD43B, roughness: 0.5 });
  mats.shadow = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });

  const root = new THREE.Group(); root.name = 'bob';
  if (scale !== 1) root.scale.setScalar(scale);
  const body = group(root, { name: 'bobBody' });
  const blob = add(root, track(new THREE.CircleGeometry(0.32, 16)), mats.shadow, { y: 0.003, rx: -Math.PI / 2, name: 'blobShadow', cast: false });

  const hips = group(body, { y: 0.70, name: 'hips' });
  const spine = group(hips, { y: 0.04, name: 'spine' });
  const chest = group(spine, { y: 0.16, name: 'chest' });

  // shirt + overalls
  add(chest, box(0.42, 0.28, 0.26), mats.shirt, { y: 0.06, name: 'shirt' });
  add(hips, box(0.40, 0.22, 0.25), mats.denim, { y: 0.02, name: 'overalls' });
  add(chest, box(0.22, 0.20, 0.05), mats.denim, { y: 0.04, z: 0.12, name: 'bib' });
  add(chest, box(0.12, 0.08, 0.03), mats.denimDeep, { y: -0.01, z: 0.15, name: 'pocket' });
  add(chest, box(0.012, 0.09, 0.012), mats.pencil, { x: 0.03, y: 0.03, z: 0.16 });
  // straps
  add(chest, box(0.045, 0.28, 0.03), mats.denimDeep, { x: -0.09, y: 0.12, z: 0.10, rx: -0.15 });
  add(chest, box(0.045, 0.28, 0.03), mats.denimDeep, { x: 0.09, y: 0.12, z: 0.10, rx: -0.15 });
  add(chest, sph(0.025, 6, 5), mats.buckle, { x: -0.09, y: 0.01, z: 0.15 });
  add(chest, sph(0.025, 6, 5), mats.buckle, { x: 0.09, y: 0.01, z: 0.15 });
  // belt
  add(hips, box(0.44, 0.07, 0.28), mats.belt, { y: -0.08, name: 'belt' });
  add(hips, box(0.08, 0.09, 0.06), mats.buckle, { y: -0.08, z: 0.14 });
  // hammer (right hip)
  const hammer = group(hips, { x: 0.24, y: -0.14, z: 0.04, name: 'hammer' });
  add(hammer, cyl(0.018, 0.018, 0.22, 6), mats.wood, { ry: 0, rz: 0.15 });
  add(hammer, box(0.10, 0.05, 0.04), mats.steelDeep, { y: -0.11, rz: 0.15 });
  // spanner (left hip)
  const spanner = group(hips, { x: -0.24, y: -0.14, z: 0.02, name: 'spanner' });
  add(spanner, cyl(0.012, 0.012, 0.16, 6), mats.steel, { rz: -0.2 });
  add(spanner, track(new THREE.TorusGeometry(0.035, 0.01, 6, 8)), mats.steel, { y: -0.09, rz: -0.2 });

  function makeLeg(side) {
    const thigh = group(hips, { x: side * 0.10, y: -0.02, name: side > 0 ? 'thighR' : 'thighL' });
    add(thigh, cyl(0.075, 0.07, 0.30, 8), mats.denim, { y: -0.16 });
    const shin = group(thigh, { y: -0.30, name: side > 0 ? 'shinR' : 'shinL' });
    add(shin, cyl(0.068, 0.06, 0.26, 8), mats.denimDeep, { y: -0.13 });
    const foot = group(shin, { y: -0.28, name: side > 0 ? 'footR' : 'footL' });
    add(foot, box(0.11, 0.08, 0.18), mats.boot, { y: -0.02, z: 0.04 });
    add(foot, box(0.12, 0.03, 0.20), mats.sole, { y: -0.065, z: 0.04 });
    return { thigh, shin, foot };
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  function makeArm(side) {
    const shoulder = group(chest, { x: side * 0.23, y: 0.14, name: side > 0 ? 'shoulderR' : 'shoulderL' });
    add(shoulder, sph(0.07, 8, 6), mats.shirt);
    add(shoulder, cyl(0.055, 0.05, 0.26, 8), mats.shirt, { y: -0.13 });
    const elbow = group(shoulder, { y: -0.26, name: side > 0 ? 'elbowR' : 'elbowL' });
    add(elbow, cyl(0.048, 0.042, 0.22, 8), mats.shirt, { y: -0.11 });
    const wrist = group(elbow, { y: -0.23, name: side > 0 ? 'wristR' : 'wristL' });
    const hand = group(wrist, { y: -0.02, name: side > 0 ? 'handR' : 'handL' });
    add(hand, box(0.07, 0.08, 0.09), mats.skin, { y: -0.04 });
    const thumb = add(hand, box(0.025, 0.05, 0.025), mats.skin, { x: side * 0.045, y: -0.01, z: 0.02, name: side > 0 ? 'thumbR' : 'thumbL' });
    return { shoulder, elbow, wrist, hand, thumb };
  }
  const armL = makeArm(-1), armR = makeArm(1);

  const neck = group(chest, { y: 0.26, name: 'neck' });
  add(neck, cyl(0.07, 0.08, 0.08, 8), mats.skin, { y: 0.03 });
  const head = group(neck, { y: 0.30, name: 'head' });
  add(head, sph(0.22, 12, 10), mats.skin, { name: 'skull' });
  add(head, sph(0.08, 8, 6), mats.hair, { x: -0.16, y: 0.02, z: -0.06, sx: 1, sy: 0.8, sz: 0.9 });
  add(head, sph(0.08, 8, 6), mats.hair, { x: 0.16, y: 0.02, z: -0.06, sx: 1, sy: 0.8, sz: 0.9 });
  add(head, sph(0.12, 8, 6), mats.hair, { y: 0.04, z: -0.16, sy: 0.7 });
  add(head, sph(0.05, 6, 5), mats.blush, { x: -0.13, y: -0.04, z: 0.16 });
  add(head, sph(0.05, 6, 5), mats.blush, { x: 0.13, y: -0.04, z: 0.16 });
  add(head, box(0.06, 0.015, 0.015), mats.brow, { x: -0.07, y: 0.08, z: 0.18, rz: 0.1 });
  add(head, box(0.06, 0.015, 0.015), mats.brow, { x: 0.07, y: 0.08, z: 0.18, rz: -0.1 });

  function makeEye(side) {
    const g = group(head, { x: side * 0.07, y: 0.02, z: 0.175, name: side > 0 ? 'eyeR' : 'eyeL' });
    add(g, sph(0.045, 8, 6), mats.eye);
    add(g, sph(0.025, 6, 5), mats.iris, { z: 0.028 });
    add(g, sph(0.01, 5, 4), mats.shine, { x: 0.01, y: 0.015, z: 0.045 });
    const lid = add(g, sph(0.05, 8, 6), mats.skin, { name: side > 0 ? 'lidR' : 'lidL', sy: 0.12 });
    return { g, lid };
  }
  const eyeL = makeEye(-1), eyeR = makeEye(1);

  const mouth = group(head, { y: -0.08, z: 0.19, name: 'mouth' });
  const lip = add(mouth, sph(0.055, 8, 6), mats.lip, { sy: 0.28, sz: 0.4, name: 'lip' });
  const cavity = add(mouth, sph(0.04, 6, 5), mats.cavity, { y: -0.01, z: -0.01, sy: 0.01, name: 'cavity' });

  const hat = group(head, { y: 0.14, z: -0.02, rx: -0.08, name: 'hat' });
  add(hat, cyl(0.34, 0.34, 0.035, 16), mats.hatDeep, { y: 0.0, name: 'brim' });
  add(hat, cyl(0.20, 0.22, 0.14, 12), mats.hat, { y: 0.09, name: 'crown' });
  add(hat, sph(0.20, 12, 8), mats.hat, { y: 0.15, sy: 0.7 });
  add(hat, cyl(0.21, 0.21, 0.03, 12), mats.hatBand, { y: 0.03 });

  const joints = {
    root, body, hips, spine, chest, head, hat, mouth, lip, cavity,
    shoulderL: armL.shoulder, elbowL: armL.elbow, wristL: armL.wrist, handL: armL.hand, thumbL: armL.thumb,
    shoulderR: armR.shoulder, elbowR: armR.elbow, wristR: armR.wrist, handR: armR.hand, thumbR: armR.thumb,
    thighL: legL.thigh, shinL: legL.shin, footL: legL.foot,
    thighR: legR.thigh, shinR: legR.shin, footR: legR.foot,
    lidL: eyeL.lid, lidR: eyeR.lid,
  };
  Object.values(joints).forEach((o) => { if (o && o.isMesh) o.castShadow = !!castShadow; });
  body.traverse((o) => { if (o.isMesh) o.castShadow = !!castShadow; });

  if (parent) parent.add(root);
  else if (scene) scene.add(root);

  const rest = {};
  for (const [k, o] of Object.entries(joints)) rest[k] = { p: o.position.clone(), q: o.quaternion.clone(), e: o.rotation.clone(), s: o.scale.clone() };

  let anim = 'idle', t = 0, reduced = !!reducedMotion, look = null;
  let speech = '', speakUntil = 0, blinkT = 3 + Math.random() * 2, blinking = 0;
  const targetE = {}, targetY = { body: 0 };
  const poseNames = ['hips', 'spine', 'chest', 'head', 'shoulderL', 'elbowL', 'wristL', 'shoulderR', 'elbowR', 'wristR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'thumbL', 'thumbR', 'hat'];
  for (const n of poseNames) targetE[n] = new THREE.Euler(0, 0, 0);
  let mouthOpen = 0, lidClose = 0;

  function resetPose() {
    for (const n of poseNames) targetE[n].set(0, 0, 0);
    targetY.body = 0; mouthOpen = 0;
  }
  function pose(n, x, y, z) { targetE[n].set(x, y, z); }

  function applyAnim(time) {
    resetPose();
    const idleWave = Math.sin(time * 2.2);
    if (anim === 'idle' || reduced) {
      if (!reduced) {
        targetY.body = idleWave * 0.012;
        pose('spine', idleWave * 0.03, 0, 0);
        pose('shoulderL', 0, 0, 0.08 + idleWave * 0.03);
        pose('shoulderR', 0, 0, -0.08 - idleWave * 0.03);
        pose('hips', 0, idleWave * 0.02, 0);
      }
    }
    if (anim === 'wave') {
      targetY.body = idleWave * 0.01;
      pose('shoulderR', 0.15, -0.35, -2.35);
      pose('elbowR', -0.1, 0, Math.sin(time * 10) * 0.85);
      pose('wristR', 0, 0, Math.sin(time * 10) * 0.2);
      pose('head', 0, Math.sin(time * 3) * 0.12, 0.05);
      pose('shoulderL', 0, 0, 0.12);
    } else if (anim === 'talk') {
      mouthOpen = 0.25 + Math.abs(Math.sin(time * 11)) * 0.75;
      pose('head', Math.sin(time * 4.2) * 0.14, Math.sin(time * 2.1) * 0.08, 0);
      pose('spine', 0.04, 0, 0);
      pose('shoulderL', 0, 0, 0.12);
      pose('shoulderR', 0, 0, -0.12);
    } else if (anim === 'point') {
      pose('shoulderR', 1.45, 0.35, -0.85);
      pose('elbowR', 0.05, 0, 0);
      pose('wristR', 0.2, 0, 0);
      pose('head', 0.08, -0.35, 0);
      pose('spine', 0, -0.2, 0);
      pose('shoulderL', 0, 0, 0.18);
    } else if (anim === 'walk') {
      const sw = Math.sin(time * 8);
      pose('thighL', sw * 0.55, 0, 0);
      pose('thighR', -sw * 0.55, 0, 0);
      pose('shinL', Math.max(0, -sw) * 0.55, 0, 0);
      pose('shinR', Math.max(0, sw) * 0.55, 0, 0);
      pose('shoulderL', -sw * 0.45, 0, 0.08);
      pose('shoulderR', sw * 0.45, 0, -0.08);
      pose('elbowL', -0.4, 0, 0);
      pose('elbowR', -0.4, 0, 0);
      targetY.body = Math.abs(Math.sin(time * 8)) * 0.03;
      pose('hips', 0, sw * 0.06, 0);
    } else if (anim === 'celebrate') {
      const u = time % 1.15, jump = u < 0.55 ? Math.sin((u / 0.55) * Math.PI) * 0.28 : 0;
      targetY.body = jump;
      pose('shoulderR', 0.4, 0, -2.3);
      pose('elbowR', 0, 0, -0.2);
      pose('thumbR', 0, 0, -1.2);
      pose('shoulderL', 0.2, 0, 2.1);
      pose('head', -0.1, 0, Math.sin(time * 6) * 0.1);
      mouthOpen = 0.5;
    } else if (anim === 'think') {
      pose('shoulderR', 0.95, 0.6, -0.9);
      pose('elbowR', -1.85, 0, 0.2);
      pose('wristR', 0.4, 0.6, 0);
      pose('head', 0.12, -0.25, 0.18);
      pose('shoulderL', 0.2, 0, 0.85);
      pose('elbowL', -1.3, 0, 0);
      mouthOpen = 0.08;
    }
    if (reduced && anim !== 'idle') {
      // hold a readable mid-pose, no looping motion
      if (anim === 'wave') { pose('shoulderR', 0.2, 0.3, -2.5); pose('elbowR', 0, 0, -0.5); }
      if (anim === 'walk') { pose('thighL', 0.4, 0, 0); pose('thighR', -0.25, 0, 0); }
      if (anim === 'celebrate') { targetY.body = 0.12; pose('shoulderR', 0.4, 0, -2.2); pose('shoulderL', 0.2, 0, 2.0); }
      mouthOpen = anim === 'talk' ? 0.4 : mouthOpen;
    }
  }

  const _head = new THREE.Vector3();
  const api = {
    root, body, joints,
    get animation() { return anim; },
    get speech() { return speech; },
    triangleCount: () => countTriangles(root),
    play(name) {
      if (!BOB_ANIMS.includes(name)) name = 'idle';
      anim = name; t = 0;
      if (name !== 'talk') { speakUntil = 0; }
      return api;
    },
    say(text) {
      speech = String(text || '');
      const dur = Math.max(1.2, Math.min(8, 0.8 + speech.length * 0.045));
      api.play('talk'); speakUntil = t + dur; // t is reset by play to 0, so until = dur; we'll use clock
      speakClock = dur;
      return dur;
    },
    lookAt(point) {
      look = point ? new THREE.Vector3(point.x, point.y, point.z) : null;
      return api;
    },
    headWorldPosition(out = _head) {
      joints.head.getWorldPosition(out); out.y += 0.32; return out;
    },
    setReducedMotion(v) { reduced = !!v; },
    setBlobShadow(v) { blob.visible = v !== false; },
    setCastShadow(v) { body.traverse((o) => { if (o.isMesh) o.castShadow = !!v; }); },
    update(dt) {
      if (dt > 0.05) dt = 0.05;
      if (!reduced) t += dt; else t = 0.25;
      if (speakClock > 0) { speakClock -= dt; if (speakClock <= 0 && anim === 'talk') api.play('idle'); }
      applyAnim(t);

      // blink
      if (!reduced) {
        blinkT -= dt;
        if (blinkT <= 0 && blinking <= 0) { blinking = 0.14; blinkT = 3 + Math.random() * 3; }
        if (blinking > 0) { blinking -= dt; lidClose = blinking > 0.07 ? (0.14 - blinking) / 0.07 : blinking / 0.07; }
        else lidClose = 0;
      } else lidClose = 0;

      const k = 1 - Math.exp(-(reduced ? 40 : 8) * dt);
      const km = 1 - Math.exp(-16 * dt);
      for (const n of poseNames) {
        const o = joints[n], e = targetE[n], r = rest[n];
        o.rotation.x = r.e.x + (o.rotation.x - r.e.x) * (1 - k) + e.x * k;
        o.rotation.y = r.e.y + (o.rotation.y - r.e.y) * (1 - k) + e.y * k;
        o.rotation.z = r.e.z + (o.rotation.z - r.e.z) * (1 - k) + e.z * k;
      }
      body.position.y += (targetY.body - body.position.y) * k;
      blob.position.y = 0.003 - body.position.y;
      const ls = 0.04 + lidClose * 0.96;
      joints.lidL.scale.y = ls; joints.lidR.scale.y = ls;
      joints.lidL.position.y = 0.025 * (1 - lidClose);
      joints.lidR.position.y = 0.025 * (1 - lidClose);
      lip.scale.y = 0.28 + mouthOpen * 0.7;
      cavity.scale.y = 0.05 + mouthOpen * 0.9;
      cavity.position.y = -0.01 - mouthOpen * 0.02;

      if (look) {
        const hp = joints.head.getWorldPosition(new THREE.Vector3());
        const dx = look.x - hp.x, dz = look.z - hp.z, dy = look.y - hp.y;
        const yaw = Math.atan2(dx, dz) - root.rotation.y;
        const pitch = -Math.atan2(dy, Math.hypot(dx, dz));
        const cy = Math.max(-0.7, Math.min(0.7, yaw)), cx = Math.max(-0.5, Math.min(0.5, pitch));
        joints.head.rotation.y += (rest.head.e.y + cy - joints.head.rotation.y) * 0.2;
        joints.head.rotation.x += (rest.head.e.x + cx - joints.head.rotation.x) * 0.2;
      }
    },
    needsTick() {
      if (reduced) return false;
      return anim !== 'idle' || speakClock > 0 || blinking > 0;
    },
    dispose() {
      root.removeFromParent();
      geos.forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    },
  };
  let speakClock = 0;
  api.play('idle');
  return api;
}

/* Tiny standalone renderer for corner widgets and the sandbox preview. One per page. */
/**
 * @param {{ canvas?: HTMLCanvasElement, mount?: HTMLElement, size?: number|[number,number], height?: number, pixelRatio?: number, reducedMotion?: boolean, alpha?: boolean }} [opts]
 */
export function createBobOverlay({ canvas, mount, size = 180, height, pixelRatio, reducedMotion, alpha = true } = {}) {
  const cv = canvas || document.createElement('canvas');
  if (mount && !canvas) mount.appendChild(cv);
  const w0 = (typeof size === 'number' ? size : size[0]) || 180;
  const h0 = height || (typeof size === 'number' ? Math.round(size * 1.22) : size[1]) || 220;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha, antialias: true, powerPreference: 'low-power' });
  const pr = pixelRatio ?? Math.min((typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), 1.25);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, alpha ? 0 : 1);
  renderer.shadowMap.enabled = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, w0 / h0, 0.1, 20);
  camera.position.set(0.55, 1.15, 3.15); camera.lookAt(0, 0.9, 0);
  const hemi = new THREE.HemisphereLight(0xb8d8ff, 0xe8d5b0, 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.6); sun.position.set(2.2, 4, 3); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe0c0, 0.35); fill.position.set(-2, 1, 2); scene.add(fill);
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: !!reducedMotion, addEventListener() {} };
  let reduced = reducedMotion ?? !!mq.matches;
  const bob = createBob({ scene, reducedMotion: reduced, castShadow: false });
  bob.setBlobShadow(true);
  let w = w0, h = h0, running = false, raf = 0, last = 0, visible = true, night = false;
  function resize() {
    const cw = cv.clientWidth || w0, ch = cv.clientHeight || h0;
    if (cw < 2 || ch < 2) return;
    w = cw; h = ch; renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix();
  }
  function frame(now) {
    raf = 0; if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    bob.update(dt); renderer.render(scene, camera);
    if (running && (bob.needsTick() || !reduced)) raf = requestAnimationFrame(frame);
  }
  function resume() {
    if (running || !visible) return;
    running = true; last = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
  }
  function pause() {
    running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function onVis() {
    const hide = typeof document !== 'undefined' && document.hidden;
    if (hide) pause(); else if (visible) resume();
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  let io = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((ents) => { visible = !!ents[0]?.isIntersecting; if (visible) resume(); else pause(); }, { threshold: 0.01 });
    io.observe(cv);
  }
  if (mq.addEventListener) mq.addEventListener('change', (e) => { reduced = e.matches; bob.setReducedMotion(reduced); });
  resize(); resume();
  // render one still frame immediately (useful for first paint / tests)
  bob.update(0); renderer.render(scene, camera);

  return {
    ...pick(bob),
    bob, scene, camera, renderer, canvas: cv,
    resize, pause, resume,
    setNight(on) {
      night = !!on;
      hemi.color.set(night ? 0x1a2744 : 0xb8d8ff); hemi.groundColor.set(night ? 0x0d1218 : 0xe8d5b0);
      hemi.intensity = night ? 0.5 : 1.15; sun.color.set(night ? 0xc5d4f0 : 0xfff2d8); sun.intensity = night ? 0.7 : 1.6;
      fill.color.set(night ? 0x88a0ff : 0xffe0c0); fill.intensity = night ? 0.2 : 0.35;
      if (!running) { bob.update(0); renderer.render(scene, camera); }
    },
    get night() { return night; },
    dispose() {
      pause(); io?.disconnect();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      bob.dispose(); renderer.dispose();
    },
  };
}

function pick(bob) {
  return {
    root: bob.root, play: (...a) => bob.play(...a), say: (...a) => bob.say(...a), lookAt: (...a) => bob.lookAt(...a),
    headWorldPosition: (...a) => bob.headWorldPosition(...a), update: (...a) => bob.update(...a),
    triangleCount: () => bob.triangleCount(), setReducedMotion: (...a) => bob.setReducedMotion(...a),
    get animation() { return bob.animation; }, get speech() { return bob.speech; }, needsTick: () => bob.needsTick(),
  };
}
