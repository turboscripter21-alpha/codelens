import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { motionQuality } from "../public/app/city/motionQuality.js";

test("trees, gardens, lamps and vehicles stay visible at every quality level", () => {
  for (const level of [0, 1, 2, 3, 99, -1]) {
    const q = motionQuality(level);
    assert.equal(q.detailVisible, true, `detail hidden at level ${level}`);
    assert.equal(q.lampsVisible, true, `lamps hidden at level ${level}`);
    assert.equal(q.vehiclesVisible, true, `vehicles hidden at level ${level}`);
    assert.equal(q.trafficVisible, true, `traffic hidden at level ${level}`);
  }
});

test("higher levels only freeze traffic, lower the pixel ratio, or use low-detail buildings", () => {
  assert.deepEqual(motionQuality(0), {
    trafficFrozen: false, trafficVisible: true, vehiclesVisible: true,
    detailVisible: true, lampsVisible: true, lowPixelRatio: false, lowDetailBuildings: false,
  });
  assert.equal(motionQuality(1).trafficFrozen, true);
  assert.equal(motionQuality(1).lowPixelRatio, false);
  assert.equal(motionQuality(2).lowPixelRatio, true);
  assert.equal(motionQuality(2).lowDetailBuildings, false);
  assert.equal(motionQuality(3).lowDetailBuildings, true);
  assert.equal(motionQuality(3).trafficFrozen, true);
});

test("the engine applies motionQuality and cancels a camera flight on pointer or wheel", () => {
  const src = readFileSync(new URL("../public/app/city/engine.js", import.meta.url), "utf8");
  assert.match(src, /import \{ motionQuality \}/);
  assert.match(src, /detailG\.visible = q\.detailVisible/);
  assert.match(src, /vGroup\.visible = FEATURES\.traffic && q\.vehiclesVisible/);
  assert.match(src, /stopFlight\(\)/);
  assert.match(src, /pointerdown[\s\S]*stopFlight/);
  assert.match(src, /wheel[\s\S]*stopFlight/);
  assert.match(src, /controls\.addEventListener\('start', \(\) => \{ stopFlight\(\)/);
});
