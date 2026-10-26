// t104: the six ?layout=a..f variants, day at 1280x800 and 1920x1080, night at 1280x800, with a real imported repo.
// node --import tsx tools/t104-shots.mts <baseUrl> [letters]
// @ts-expect-error -- playwright-core lives outside this project on the dev box
import { chromium } from "/workspace/codelens-city-demo/node_modules/playwright-core/index.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const [BASE, LETTERS = "abcdef"] = process.argv.slice(2);
const OUT = "/workspace/codelens-app-shots/t104";
const REPO = process.env.REPO || "https://github.com/swaroop07p/AI-Avlokan-Web";
const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res: Any = {};
for (const [w, h] of [[1280, 800], [1920, 1080]]) {
  const ctx = await br.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 200)));
  await pg.addInitScript("window.__name = (f) => f; try { localStorage.setItem('codelens.introSeen','1'); localStorage.setItem('codelens.keyAsked','1'); sessionStorage.setItem('codelens.guest','1'); sessionStorage.setItem('codelens.accountAsked','1'); } catch {}");
  await pg.goto(BASE + "/"); await pg.waitForTimeout(500);
  await pg.fill(".cl-gh", REPO); await pg.click(".cl-form button[type=submit]");
  await pg.waitForURL(/workspace/, { timeout: 240000, waitUntil: "commit" });
  await pg.waitForFunction(() => (window as Any).__workspaceReady, null, { timeout: 180000 });
  for (const L of LETTERS) {
    // "0" = the current layout without ?layout, as a baseline
    await pg.goto(L === "0" ? `${BASE}/workspace.html` : `${BASE}/workspace.html?layout=${L}&guide=1`);
    await pg.waitForFunction((l: string) => (window as Any).__workspaceReady && (l === "0" || (window as Any).CodeLensLayout), L, { timeout: 120000 });
    await pg.evaluate(() => { document.querySelector(".ws-intro [data-intro-close]")?.dispatchEvent(new MouseEvent("click", { bubbles: true })); if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any).click(); });
    await pg.waitForTimeout(2600);
    await pg.screenshot({ path: `${OUT}/${L === "0" ? "baseline" : L}-${w}-day.png` });
    if (w === 1280) {
      // controls: drag rotates, wheel zooms; the labelled buttons toggle the real settings
      const box = await pg.locator(".ws-cityhost").boundingBox();
      // a spot of open city (avoid the floating cards): 45% across, 55% down
      const cx = box.x + box.width * 0.45, cy = box.y + box.height * 0.55;
      const cam0 = await pg.evaluate(() => JSON.stringify((window as Any).__codelensCity.camState()));
      await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 120, cy + 20, { steps: 8 }); await pg.mouse.up();
      await pg.mouse.wheel(0, -300); await pg.waitForTimeout(700);
      const cam1 = await pg.evaluate(() => JSON.stringify((window as Any).__codelensCity.camState()));
      const health = pg.locator(".lx-btn--health").first();
      let healthOk = null;
      if (await health.count()) { await health.click(); await pg.waitForTimeout(400); healthOk = await pg.evaluate(() => (window as Any).__codelensCity.colorBy); await health.click(); await pg.waitForTimeout(300); }
      // frame rate over 2 s with the camera orbiting (headless swiftshader: compare relatively)
      const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
      const facts = await pg.evaluate(() => {
        const r = (s: string) => { const e = document.querySelector(s) as Any; if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
        return { stage: r(".ws-stage"), stageShare: (() => { const b = document.querySelector(".ws-stage")!.getBoundingClientRect(); return +((b.width * b.height) / (innerWidth * innerHeight)).toFixed(2); })(),
          buttons: [...document.querySelectorAll(".lx-btn b")].map(b => b.textContent), primary: document.querySelector(".lx-btn.is-primary b")?.textContent, guide: !!document.querySelector(".lx-guide:not([hidden])"), notice: !!document.querySelector(".lx-notice") };
      });
      await pg.evaluate(() => (document.querySelector("[data-theme]") as Any).click()); await pg.waitForTimeout(2600);
      await pg.evaluate(() => { const c = (window as Any).__codelensCity; c.fitView?.(); });
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: `${OUT}/${L === "0" ? "baseline" : L}-${w}-night.png` });
      await pg.evaluate(() => (document.querySelector("[data-theme]") as Any).click()); await pg.waitForTimeout(600);
      res[L] = { ...facts, camMoved: cam0 !== cam1, healthOk, fps };
    }
  }
  res[`errors.${w}`] = errs; await ctx.close();
}
console.log(JSON.stringify(res, null, 1));
await br.close();
