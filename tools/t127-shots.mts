// t127: no artery road, lights/trees stay on while panning, free camera after a building click.
// node --import tsx tools/t127-shots.mts <baseUrl>
// @ts-expect-error -- playwright-core lives outside this project on the dev box
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
const pwPath = [
  "/tmp/pw/node_modules/playwright-core/index.mjs",
  "/workspace/codelens-city-demo/node_modules/playwright-core/index.mjs",
].find((p) => existsSync(p)) || createRequire(import.meta.url).resolve("playwright-core");
const { chromium } = await import(pwPath);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const [BASE] = process.argv.slice(2);
if (!BASE) { console.error("usage: node --import tsx tools/t127-shots.mts <baseUrl>"); process.exit(1); }
const OUT = "/workspace/codelens-app-shots/t127";
const REPO = process.env.REPO || "https://github.com/swaroop07p/AI-Avlokan-Web";
const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res: Any = {};

const waitCity = async (pg: Any) => {
  await pg.waitForFunction(() => (window as Any).__workspaceReady && (window as Any).__codelensCity, null, { timeout: 180000 });
  await pg.waitForTimeout(400);
};

const lookAtSpine = async (pg: Any, { y = 85, back = 55, night = false } = {}) => {
  await pg.evaluate(({ y, back, night }: Any) => {
    const w = window as Any, c = w.__codelensCity, P = w.__codelensPlan;
    if (night && !c.night) c.setNight(true, false);
    if (!night && c.night) c.setNight(false, false);
    const btn = document.querySelector("[data-theme]") as HTMLButtonElement | null;
    if (btn && document.body.classList.contains("is-night") !== night) btn.click();
    const z = P.gateway.z, x = (P.XL[0] + P.XL[P.XL.length - 1]) / 2;
    c.controls.target.set(x, 0, z);
    c.camera.position.set(x + 4, y, z + back);
    c.controls.update();
    c.requestRender();
  }, { y, back, night });
  await pg.waitForTimeout(900);
};

const measurePan = async (pg: Any) => pg.evaluate(() => new Promise(r => {
  const c = (window as Any).__codelensCity;
  const t0 = performance.now();
  const start = c.controls.target.clone();
  const samples: number[] = [];
  let last = t0, n = 0;
  const step = (now: number) => {
    const k = (now - t0) / 1600;
    c.controls.target.x = start.x + Math.sin(k * Math.PI * 2) * 28;
    c.controls.target.z = start.z + Math.cos(k * Math.PI * 2) * 18 - 18;
    c.camera.position.x += Math.sin(k * Math.PI * 2) * 0.4;
    c.controls.update();
    c.requestRender();
    if (last) samples.push(now - last);
    last = now; n++;
    if (now - t0 < 1600) requestAnimationFrame(step);
    else {
      const js = c.perf?.() || {};
      const moving = samples.slice(2).sort((a, b) => a - b);
      r({
        frames: n,
        fps: Math.round(n / ((performance.now() - t0) / 1000)),
        frameMsMoving: js.frameMsMoving || null,
        cpuMoving: js.cpuMoving || null,
        midMs: moving.length ? +moving[Math.floor(moving.length / 2)].toFixed(2) : null,
        quality: js.quality, bigCity: js.bigCity, triangles: js.triangles, calls: js.calls,
      });
    }
  };
  requestAnimationFrame(step);
}));

const scenery = async (pg: Any) => pg.evaluate(() => {
  const c = (window as Any).__codelensCity;
  const names: Record<string, { vis: boolean; tris?: number }> = {};
  c.scene.traverse((o: Any) => {
    if (!o.isMesh && !o.isPoints) return;
    const k = o.name || o.type;
    if (/detail|lamp|tree|grass|flower|park|bench|fountain|static|Points/i.test(k) || k === 'detail' || k === 'static') {
      names[k] = { vis: o.visible, tris: o.geometry?.index ? o.geometry.index.count / 3 : o.geometry?.attributes?.position?.count };
    }
  });
  const detail = c.scene.children.find((o: Any) => o.name === 'detail') || c.scene.getObjectByName?.('detail');
  // groups are named in Baker.build(parent, name)
  let detailG = false, staticG = false, lampGlow = false, arteryLabel = !!document.querySelector('.glabel.artery');
  c.scene.traverse((o: Any) => {
    if (o.name === 'detail') detailG = o.visible;
    if (o.name === 'static') staticG = o.visible;
    if (o.isPoints && o.material?.blending && o.visible) lampGlow = true;
  });
  const labels = [...document.querySelectorAll('.glabel')].map((e: Any) => e.textContent);
  return { detailG, staticG, lampGlow, arteryLabel, labels: labels.filter((t: string) => /artery|common path/i.test(t)), names: Object.keys(names).slice(0, 20), bodyNight: document.body.classList.contains('is-night') };
});

const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript("window.__name = (f) => f; try { localStorage.setItem('codelens.keyAsked','1'); localStorage.setItem('codelens.g.greeted','1'); localStorage.setItem('codelens.introSeen','1'); sessionStorage.setItem('codelens.guest','1'); sessionStorage.setItem('codelens.accountAsked','1'); } catch {}");

{
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 240)));
  await pg.goto(BASE + "/");
  await pg.waitForTimeout(600);
  await pg.fill(".cl-gh", REPO);
  await pg.click(".cl-form button[type=submit]");
  try { await pg.waitForURL(/workspace/, { timeout: 240000, waitUntil: "commit" }); }
  catch (e) { console.log("import stuck:", (await pg.evaluate(() => document.body.innerText)).slice(0, 600)); throw e; }
  await waitCity(pg);
  res.importErrs = [...errs];
  await pg.close();
}

{
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 240)));
  await pg.goto(`${BASE}/workspace.html?layout=g`);
  await waitCity(pg);
  await pg.evaluate(() => { if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any).click(); });
  await pg.evaluate(() => (window as Any).__codelensCity?.fitView?.());
  await pg.waitForTimeout(2000);
  await pg.evaluate(() => (document.activeElement as Any)?.blur?.());
  await pg.mouse.move(5, 400);

  // 1. day, looking at the street that used to be the artery
  await lookAtSpine(pg, { y: 78, back: 48, night: false });
  await pg.screenshot({ path: `${OUT}/roads-day.png` });
  res.roadsDay = await scenery(pg);

  // 2. day zoomed out — trees and gardens in the wide view
  await pg.evaluate(() => { const c = (window as Any).__codelensCity; c.fitView(); });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${OUT}/day-zoomed-out.png` });
  res.dayZoomedOut = await scenery(pg);

  // 3. night zoomed out — street lights should glow
  await lookAtSpine(pg, { y: 160, back: 110, night: true });
  await pg.screenshot({ path: `${OUT}/night-zoomed-out.png` });
  res.nightZoomedOut = await scenery(pg);

  // 4. night zoomed in — lamps along the former artery street
  await lookAtSpine(pg, { y: 42, back: 28, night: true });
  await pg.screenshot({ path: `${OUT}/night-zoomed-in.png` });
  res.nightZoomedIn = await scenery(pg);

  // 5. night after / during pan — lights and trees must stay
  const panNight = await measurePan(pg);
  await pg.screenshot({ path: `${OUT}/night-after-pan.png` });
  res.nightAfterPan = { perf: panNight, scenery: await scenery(pg) };

  // 6. day after pan — trees and gardens stay
  await lookAtSpine(pg, { y: 90, back: 60, night: false });
  const panDay = await measurePan(pg);
  await pg.screenshot({ path: `${OUT}/day-after-pan.png` });
  res.dayAfterPan = { perf: panDay, scenery: await scenery(pg) };

  // 7. building selected, then panned away (free camera + Back to city)
  await pg.evaluate(() => { const c = (window as Any).__codelensCity; c.fitView(); c.setNight(false, false); });
  await pg.waitForTimeout(700);
  const pick = await pg.evaluate(() => {
    const w = window as Any, P = w.__codelensPlan, c = w.__codelensCity;
    const z = P.gateway.z;
    const cand = P.buildings.filter((b: Any) => !b.members && b.tier !== "vault")
      .map((b: Any) => ({ id: b.id, tier: b.tier, d: Math.abs(b.z - z) + Math.abs(b.x) * 0.15 }))
      .sort((a: Any, b: Any) => a.d - b.d);
    const b = cand.find((x: Any) => x.tier === "small") || cand[0];
    w.CodeLensWorkspace.select(b.id);
    c.saveView();
    c.flyTo(b.id, 55);
    return b;
  });
  await pg.waitForTimeout(900);
  await pg.evaluate(() => {
    const c = (window as Any).__codelensCity;
    c.stopFlight();
    c.controls.target.x += 36;
    c.controls.target.z += 22;
    c.camera.position.x += 40;
    c.camera.position.y += 18;
    c.controls.update();
    c.requestRender();
  });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `${OUT}/building-selected-then-panned-away.png` });
  res.buildingPan = await pg.evaluate((id: string) => {
    const w = window as Any;
    const back = document.querySelector(".lg-back") as HTMLElement | null;
    return {
      selected: w.__codelensCity.selected,
      id,
      talkOpen: document.body.classList.contains("lx-talk-open"),
      backVisible: !!back && !back.hidden && back.getBoundingClientRect().width > 0,
      backLabel: back?.textContent || "",
      flying: w.__codelensCity.flying,
      hasSavedView: w.__codelensCity.hasSavedView,
    };
  }, pick.id);

  res.errors = errs;
  await pg.close();
}

await ctx.close();
console.log(JSON.stringify(res, null, 1));
await br.close();
