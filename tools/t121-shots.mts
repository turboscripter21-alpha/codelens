// t121: 3D Bob everywhere + city guide + sandbox + cursors.
// node --import tsx tools/t121-shots.mts <baseUrl>
// @ts-expect-error -- playwright-core lives outside this project on the dev box
import { chromium } from "/tmp/pw-core/node_modules/playwright-core/index.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const BASE = process.argv[2] || "http://127.0.0.1:3019";
const OUT = "/workspace/codelens-app-shots/t121";
const REPO = process.env.REPO || "https://github.com/swaroop07p/AI-Avlokan-Web";
const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res: Any = { errors: [] as string[] };
const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript("window.__name = (f) => f; try { localStorage.setItem('codelens.keyAsked','1'); localStorage.setItem('codelens.introSeen','1'); sessionStorage.setItem('codelens.guest','1'); sessionStorage.setItem('codelens.accountAsked','1'); } catch {}");

async function page() {
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 220)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 220)));
  return { pg, errs };
}

// ---- landing + import ----
{
  const { pg, errs } = await page();
  await pg.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(1800);
  await pg.screenshot({ path: `${OUT}/landing-with-bob.png` });
  await pg.evaluate(() => { location.hash = "#your-repo"; });
  await pg.waitForTimeout(900);
  const plate = pg.locator("#your-repo, #import, .cl-form, [data-import]").first();
  if (await plate.count()) await plate.scrollIntoViewIfNeeded();
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: `${OUT}/import-with-bob.png` });
  res.landing = { errs, helper: await pg.evaluate(() => !!document.querySelector(".bob-help")) };
  await pg.close();
}

// ---- building page (no live import needed; Bob still greets) ----
{
  const { pg, errs } = await page();
  await pg.goto(BASE + "/building", { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(1600);
  await pg.screenshot({ path: `${OUT}/building-with-bob.png` });
  res.building = { errs, helper: await pg.evaluate(() => !!document.querySelector(".bob-help")) };
  await pg.close();
}

// ---- sandbox ----
{
  const { pg, errs } = await page();
  await pg.goto(BASE + "/sandbox", { waitUntil: "domcontentloaded" });
  await pg.waitForFunction(() => (window as Any).__bobSandboxReady, null, { timeout: 30000 });
  await pg.waitForTimeout(600);
  const sb = () => pg.evaluate(() => (window as Any).__bobSandbox);
  res.sandboxTris = await pg.evaluate(() => (window as Any).__bobSandbox.triangleCount());
  await pg.screenshot({ path: `${OUT}/sandbox-overview.png` });
  await pg.evaluate(() => (window as Any).__bobSandbox.play("wave"));
  await pg.waitForTimeout(450);
  await pg.screenshot({ path: `${OUT}/sandbox-wave.png` });
  await pg.evaluate(() => (window as Any).__bobSandbox.say("Can we fix it? Yes we can!"));
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: `${OUT}/sandbox-talk-with-bubble.png` });
  await pg.evaluate(() => (window as Any).__bobSandbox.play("point"));
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/sandbox-point.png` });
  await pg.evaluate(() => (window as Any).__bobSandbox.setNight(true));
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/sandbox-night.png` });
  await pg.evaluate(() => { (window as Any).__bobSandbox.setNight(false); (window as Any).__bobSandbox.setCorner(true); (window as Any).__bobSandbox.play("wave"); });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/sandbox-corner-preview.png` });
  await pg.evaluate(() => { (window as Any).__bobSandbox.setCorner(false); (window as Any).__bobSandbox.frameFace(); (window as Any).__bobSandbox.play("idle"); });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/sandbox-close-up-face.png` });
  res.sandbox = { errs, fps: await pg.evaluate(() => (window as Any).__bobSandbox.fps) };
  await pg.close();
}

// ---- workspace / city (real import) ----
try {
  const { pg, errs } = await page();
  await pg.addInitScript("try { localStorage.setItem('codelens.g.greeted','1'); } catch {}");
  await pg.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(400);
  await pg.fill(".cl-gh", REPO);
  await pg.click(".cl-form button[type=submit]");
  try { await pg.waitForURL(/workspace/, { timeout: 240000, waitUntil: "commit" }); }
  catch (e) { res.importStuck = (await pg.evaluate(() => document.body.innerText)).slice(0, 600); throw e; }
  await pg.waitForFunction(() => (window as Any).__workspaceReady, null, { timeout: 180000 });
  await pg.waitForFunction(() => (window as Any).__bobGuide && (window as Any).__bobGuide.ready, null, { timeout: 30000 });
  await pg.evaluate(() => {
    document.querySelector(".ws-intro [data-intro-close]")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    document.querySelector(".bob-tourbar")?.setAttribute("hidden", "");
    const w = document.querySelector(".bob-world") as Any; if (w) w.hidden = true;
    if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any)?.click();
  });
  await pg.waitForTimeout(800);
  // idle: frame Bob in the city
  await pg.evaluate(() => {
    const g = (window as Any).__bobGuide, c = (window as Any).__codelensCity;
    g.bob.play("idle");
    const p = g.bob.root.position;
    c.controls.target.set(p.x, p.y + 1.1, p.z);
    c.camera.position.set(p.x + 7, p.y + 4.2, p.z + 9);
    c.controls.update(); c.requestRender();
  });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `${OUT}/bob-idle-in-city.png` });
  res.cityIdle = { errs: [...errs], tris: await pg.evaluate(() => (window as Any).__bobGuide.bob.triangleCount()) };

  const tourSteps: [number, string][] = [[1, "tour-districts"], [2, "tour-tallest"], [3, "tour-entry"], [6, "tour-gateway"]];
  for (const [i, name] of tourSteps) {
    await pg.evaluate(async (step: number) => { const g = (window as Any).__bobGuide; await g.show(step); }, i);
    await pg.waitForFunction(() => !(window as Any).__bobGuide.walking, null, { timeout: 40000 });
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: `${OUT}/${name}.png` });
  }

  await pg.evaluate(() => { (window as Any).__bobGuide.endTour(false); const b = document.querySelector(".bob-tourbar") as Any; if (b) b.hidden = true; });
  const path = await pg.evaluate(() => {
    const P = (window as Any).__codelensPlan;
    return P.buildings.filter((b: Any) => !b.members).sort((a: Any, b: Any) => (b.score || 0) - (a.score || 0))[0].id;
  });
  await pg.evaluate(async (p: string) => { const g = (window as Any).__bobGuide; g.arm(); await g.explain(p); }, path);
  await pg.waitForFunction(() => !(window as Any).__bobGuide.walking, null, { timeout: 40000 });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${OUT}/bob-explaining-selected-building.png` });

  await pg.evaluate(() => (document.querySelector("[data-theme]") as Any)?.click());
  await pg.waitForTimeout(2200);
  await pg.screenshot({ path: `${OUT}/city-night.png` });
  await pg.evaluate(() => { if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any)?.click(); });

  // code tab: corner helper should appear
  await pg.click("#tab-code");
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: `${OUT}/workspace-code-with-bob.png` });
  res.city = { errs, helperOnCode: await pg.evaluate(() => { const e = document.querySelector(".bob-help") as Any; return !!e && !e.hidden; }) };
  await pg.close();
} catch (e) {
  res.cityError = String(e).slice(0, 400);
}

console.log(JSON.stringify(res, null, 2));
await br.close();
