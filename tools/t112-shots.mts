// t112: layout g (the guide), day + night, menu, tour steps, a picked building; 1280x800 and 1920x1080, real imported repo.
// node --import tsx tools/t112-shots.mts <baseUrl> [probe]
// @ts-expect-error -- playwright-core lives outside this project on the dev box
import { chromium } from "/workspace/codelens-city-demo/node_modules/playwright-core/index.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const [BASE, MODE = "all"] = process.argv.slice(2);
const OUT = "/workspace/codelens-app-shots/t112";
const REPO = process.env.REPO || "https://github.com/swaroop07p/AI-Avlokan-Web";
const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res: Any = {};
const fpsOf = (pg: Any, orbit = false) => pg.evaluate((orb: boolean) => new Promise(r => { const c = (window as Any).__codelensCity; let n = 0; const t0 = performance.now(); const f = () => { n++; if (orb) c?.controls?.update?.(); if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }), orbit);
const sizes = MODE === "probe" ? [[1280, 800]] : [[1280, 800], [1920, 1080]];
// one context, one import (the GitHub API allows 60 calls an hour without a token); each size reuses the saved project
const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript("window.__name = (f) => f; try { localStorage.setItem('codelens.keyAsked','1'); sessionStorage.setItem('codelens.guest','1'); sessionStorage.setItem('codelens.accountAsked','1'); } catch {}");
{
  const pg = await ctx.newPage();
  await pg.goto(BASE + "/"); await pg.waitForTimeout(500);
  await pg.fill(".cl-gh", REPO); await pg.click(".cl-form button[type=submit]");
  try { await pg.waitForURL(/workspace/, { timeout: 240000, waitUntil: "commit" }); }
  catch (e) { console.log("import stuck:", (await pg.evaluate(() => document.body.innerText)).slice(0, 600)); throw e; }
  await pg.waitForFunction(() => (window as Any).__workspaceReady, null, { timeout: 180000 });
  await pg.close();
}
for (const [w, h] of sizes) {
  const pg = await ctx.newPage(); await pg.setViewportSize({ width: w, height: h });
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 200)));
  await pg.goto(BASE + "/workspace.html?layout=0"); await pg.waitForFunction(() => (window as Any).__workspaceReady, null, { timeout: 120000 });
  await pg.evaluate(() => document.querySelector(".ws-intro [data-intro-close]")?.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await pg.waitForTimeout(2500);
  const fpsBaseline = await fpsOf(pg);   // same machine, the current layout: g should match it
  // first visit to g: no intro pop-up, the guide greets and offers the tour
  await pg.evaluate(() => { localStorage.removeItem("codelens.g.greeted"); localStorage.removeItem("codelens.introSeen"); });
  await pg.goto(`${BASE}/workspace.html?layout=g`);
  await pg.waitForFunction(() => (window as Any).__workspaceReady && (window as Any).CodeLensLayout, null, { timeout: 120000 });
  await pg.evaluate(() => { if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any).click(); });
  await pg.waitForTimeout(3200);
  const sfx = w === 1280 ? "" : "-1920";
  const scrolled: string[] = [];
  const shot = async (n: string) => { const sx = await pg.evaluate(() => scrollX + "," + scrollY); if (sx !== "0,0") scrolled.push(n + "@" + sx); return pg.screenshot({ path: `${OUT}/${n}${sfx}.png` }); };
  const facts: Any = await pg.evaluate(() => {
    const vis = (s: string) => { const e = document.querySelector(s) as Any; return !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; };
    const P = (window as Any).__codelensPlan; const b0 = P.buildings[0], d0 = P.districts[0];
    return { introOpen: !!document.querySelector("dialog[data-intro][open]"), bubble: document.querySelector(".lg-bubble__t")?.textContent, bubbleVisible: vis(".lg-bubble"),
      talkVisible: vis(".ws-talk"), notice: vis(".lx-notice"), map: vis(".lg-map canvas"), legend: vis(".lg-legend"), tools: vis(".lg-toolsbtn"),
      stageShare: (() => { const b = document.querySelector(".ws-stage")!.getBoundingClientRect(); return +((b.width * b.height) / (innerWidth * innerHeight)).toFixed(2); })(),
      bKeys: Object.keys(b0), dKeys: Object.keys(d0), clouds: (window as Any).__codelensCity?.scene?.getObjectByName?.("clouds")?.count ?? null };
  });
  await shot("g-default-day");
  // pan + zoom still work
  const box = await pg.locator(".ws-cityhost").boundingBox();
  const cx = box.x + box.width * 0.5, cy = box.y + box.height * 0.5;
  const cam0 = await pg.evaluate(() => JSON.stringify((window as Any).__codelensCity.camState()));
  await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 120, cy + 20, { steps: 8 }); await pg.mouse.up();
  await pg.mouse.wheel(0, -300); await pg.waitForTimeout(700);
  await pg.mouse.move(cx, cy); await pg.mouse.down({ button: "right" }); await pg.mouse.move(cx - 60, cy - 30, { steps: 6 }); await pg.mouse.up({ button: "right" });
  const cam1 = await pg.evaluate(() => JSON.stringify((window as Any).__codelensCity.camState()));
  facts.camMoved = cam0 !== cam1; facts.fpsBaseline = fpsBaseline;
  facts.fpsIdle = await fpsOf(pg);
  await pg.evaluate(() => (window as Any).__codelensCity.fitView()); await pg.waitForTimeout(900);
  // greeting -> "Not now", then open the menu from the guide
  await pg.click(".lg-toolsbtn"); await pg.waitForTimeout(500);
  facts.menuItems = await pg.evaluate(() => [...document.querySelectorAll(".lg-item")].map(b => b.querySelector("b")!.textContent + (b.hasAttribute("aria-checked") ? "[" + b.getAttribute("aria-checked") + "]" : "")));
  await shot("g-menu-open-day");
  // keyboard: arrows move focus inside the menu, Esc closes it
  await pg.keyboard.press("ArrowDown"); facts.menuFocus = await pg.evaluate(() => document.activeElement?.querySelector?.("b")?.textContent);
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(300);
  facts.menuClosedByEsc = await pg.evaluate(() => (document.querySelector(".lg-menu") as Any).hidden);
  // toggles from the menu
  await pg.click(".lg-toolsbtn"); await pg.waitForTimeout(300); await pg.click('.lg-item[data-k="health"]'); await pg.waitForTimeout(400);
  facts.healthOn = await pg.evaluate(() => (window as Any).__codelensCity.colorBy);
  await pg.click('.lg-item[data-k="health"]'); await pg.waitForTimeout(300); await pg.keyboard.press("Escape"); await pg.waitForTimeout(300);
  // the guided tour
  // the guided tour: one shot per step (1..8), each after the camera has landed and the card has finished typing
  await pg.evaluate(() => (window as Any).CodeLensLayout.tour.start(0));
  const titles: string[] = [];
  for (let i = 1; i <= 8; i++) {
    if (i > 1) { if (i % 2) await pg.keyboard.press("ArrowRight"); else await pg.click(".lg-bb.is-go"); }
    await pg.waitForTimeout(3400);
    titles.push(await pg.evaluate(() => document.querySelector(".lg-bubble__step")?.textContent + " " + document.querySelector(".lg-bubble__h")?.textContent));
    await shot(`g-tour-step-${i}`);
    if (i === 6) facts.fpsTour = await fpsOf(pg);
  }
  facts.tourStepsTitles = titles;
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(600);
  facts.tourEnded = await pg.evaluate(() => (window as Any).CodeLensLayout.tour.step === -1 && !document.body.classList.contains("lg-touring"));
  // close the panel, then pick a building with a real click: the chat slides in
  await pg.evaluate(() => { (document.querySelector(".lg-talkx") as Any).click(); const c = (window as Any).__codelensCity; c.fitView(); });
  await pg.waitForTimeout(900);
  facts.talkClosed = await pg.evaluate(() => getComputedStyle(document.querySelector(".ws-talk")!).visibility === "hidden");
  const pt = await pg.evaluate(() => { const c = (window as Any).__codelensCity, P = (window as Any).__codelensPlan; const W = innerWidth, H = innerHeight;
    // a real file that sits left of where the chat slides in, so the highlight stays in view
    const ok = [...P.buildings].filter((x: Any) => !x.members && x.tier !== "vault").map((b: Any) => ({ b, p: c.screenPos(b.id) })).filter((o: Any) => o.p && o.p[0] > W * 0.25 && o.p[0] < W * 0.62 && o.p[1] > H * 0.22 && o.p[1] < H * 0.7);
    const pick = ok.find((o: Any) => o.b.tier === "tall" || o.b.tier === "medium") || ok.find((o: Any) => o.b.language !== "other") || ok[0] || { b: P.buildings[0] }; return { id: pick.b.id }; });
  await pg.evaluate((id: Any) => (window as Any).CodeLensWorkspace.select(id), pt.id);
  await pg.waitForTimeout(1200);
  facts.talkOpenOnSelect = await pg.evaluate(() => document.body.classList.contains("lx-talk-open"));
  await pg.evaluate(() => (document.activeElement as Any)?.blur?.()); await shot("g-building-selected");
  // night
  await pg.evaluate(() => { (document.querySelector(".lg-talkx") as Any).click(); (document.querySelector("[data-theme]") as Any).click(); }); await pg.waitForTimeout(2600);
  await pg.evaluate(() => (window as Any).__codelensCity.fitView()); await pg.waitForTimeout(900);
  await pg.evaluate(() => (document.activeElement as Any)?.blur?.()); await pg.mouse.move(5, 300); await shot("g-default-night");
  facts.fpsNight = await fpsOf(pg);
  await pg.click(".lg-toolsbtn"); await pg.waitForTimeout(1400); await shot("g-menu-open-night"); await pg.keyboard.press("Escape");
  await pg.evaluate(() => (document.querySelector("[data-theme]") as Any).click()); await pg.waitForTimeout(400);
  facts.pageScrolledAt = scrolled; res[w] = facts; res[`errors.${w}`] = errs; await pg.close();
}
// 1024 + reduced motion smoke check
{
  const pg = await ctx.newPage(); await pg.setViewportSize({ width: 1024, height: 700 }); await pg.emulateMedia({ reducedMotion: "reduce" }); const errs: string[] = [];
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 200)));
  await pg.goto(`${BASE}/workspace.html?layout=g`);
  await pg.waitForFunction(() => (window as Any).CodeLensLayout, null, { timeout: 120000 }); await pg.waitForTimeout(2500);
  await pg.evaluate(() => { document.querySelector(".lg-bubble .lg-x")?.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  await pg.click(".lg-toolsbtn"); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/g-1024-menu-reduced-motion.png` });
  res.r1024 = { overlap: await pg.evaluate(() => { const a = document.querySelector(".lg-dockl")!.getBoundingClientRect(), b = document.querySelector(".lg-guide")!.getBoundingClientRect(); return a.right > b.left && a.bottom > b.top; }) };
  res["errors.1024"] = errs; await pg.close();
}
await ctx.close();
console.log(JSON.stringify(res, null, 1));
await br.close();
