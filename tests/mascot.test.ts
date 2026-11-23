import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import * as THREE from "three";
import { createBob, BOB_ANIMS, countTriangles } from "../public/app/mascot/bob3d.js";

const read = (p: string) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("MASCOT.mode defaults to 3d and cursor / everywhere flags default on", () => {
  const s = read("public/app/features.js");
  assert.match(s, /mode:\s*'3d'/);
  assert.match(s, /BOB_EVERYWHERE:\s*true/);
  assert.match(s, /BOB_CURSOR:\s*true/);
  assert.match(s, /m === '2d' \|\| m === '3d'/);
  assert.match(s, /hasOwnProperty\.call\(FEATURES, k\)/);
});

test("createBob builds a low-poly character with the public API and under 5k triangles", () => {
  const scene = new THREE.Scene();
  const bob = createBob({ scene, reducedMotion: true });
  assert.equal(scene.getObjectByName("bob"), bob.root);
  const tris = bob.triangleCount();
  assert.ok(tris < 5000, "triangles " + tris);
  assert.ok(tris > 200, "too few triangles " + tris);
  assert.equal(countTriangles(bob.root), tris);
  for (const a of BOB_ANIMS) { bob.play(a); bob.update(0.016); }
  const dur = bob.say("Hello there");
  assert.ok(dur >= 1);
  bob.lookAt({ x: 1, y: 1, z: 1 });
  bob.update(0.1);
  assert.ok(bob.headWorldPosition().y > 0);
  bob.dispose();
  assert.equal(scene.getObjectByName("bob"), undefined);
});

test("sandbox page, rewrite and CSP include /sandbox", () => {
  const html = read("public/sandbox.html");
  assert.match(html, /Bob's sandbox/);
  assert.match(html, /importmap/);
  assert.match(html, /app\/mascot\/sandbox\.js/);
  assert.doesNotMatch(html, /\?sample|sampleFromPrototype|Try the sample|source=sample/);
  const cfg = read("next.config.ts");
  assert.match(cfg, /source: "\/sandbox"/);
  assert.match(cfg, /sandbox\.html/);
});

test("Bob cursors are 32x32 original assets and text/Monaco keep a text caret", () => {
  const dir = new URL("../public/app/mascot/", import.meta.url);
  for (const n of ["cursor-pointer.png", "cursor-hat.png", "cursor-pointer.svg", "cursor-hat.svg"]) {
    assert.ok(existsSync(new URL(n, dir)), n);
  }
  const png = (n: string) => {
    const buf = readFileSync(new URL(n, dir));
    assert.equal(buf[0], 0x89); assert.equal(buf[1], 0x50); // PNG magic
    const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
    assert.equal(w, 32, n + " width"); assert.equal(h, 32, n + " height");
  };
  png("cursor-pointer.png"); png("cursor-hat.png");
  const css = read("public/app/mascot/bob-page.css");
  assert.match(css, /cursor-pointer\.png"\) 3 1, auto/);
  assert.match(css, /cursor-hat\.png"\) 10 8, pointer/);
  assert.match(css, /monaco-editor/);
  assert.match(css, /cursor:\s*text\s*!important/);
  assert.match(css, /input\[type="text"\]/);
  const svg = read("public/app/mascot/cursor-pointer.svg") + read("public/app/mascot/cursor-hat.svg");
  });

test("pages load the shared Bob helper and do not use innerHTML for speech", () => {
  for (const f of ["public/index.html", "public/workspace.html", "public/building.html", "public/sandbox.html"]) {
    assert.match(read(f), /app\/mascot\/bob-page\.js/, f);
  }
  const guide = read("public/app/mascot/bob-guide.js");
  const page = read("public/app/mascot/bob-page.js");
  const sand = read("public/app/mascot/sandbox.js");
  for (const [n, s] of [["guide", guide], ["page", page], ["sandbox", sand]] as const) {
    assert.match(s, /textContent/, n);
    assert.doesNotMatch(s, /bubble.*innerHTML|world.*innerHTML|bob-help__t.*innerHTML/, n);
  }
});
