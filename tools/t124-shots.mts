// t124: Bob removed. Tools button, menu, tour, selected building. 1280x800, real imported repo.
// node --import tsx tools/t124-shots.mts <baseUrl>
// @ts-expect-error -- playwright-core lives outside this project on the dev box
import { chromium } from "/workspace/codelens-city-demo/node_modules/playwright-core/index.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const [BASE] = process.argv.slice(2);
if (!BASE) { console.error("usage: node --import tsx tools/t124-shots.mts <baseUrl>"); process.exit(1); }
const OUT = "/workspace/codelens-app-shots/t124";
const REPO = process.env.REPO || "https://github.com/swaroop07p/AI-Avlokan-Web";
const br = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const res: Any = {};
const fpsOf = (pg: Any, orbit = false) => pg.evaluate((orb: boolean) => new Promise(r => {
  const c = (window as Any).__codelensCity; let n = 0; const t0 = performance.now();
  const f = () => { n++; if (orb) c?.controls?.update?.(); if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); };
  requestAnimationFrame(f);
}), orbit);

const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript("window.__name = (f) => f; try { localStorage.setItem('codelens.keyAsked','1'); localStorage.setItem('codelens.g.greeted','1'); localStorage.setItem('codelens.introSeen','1'); sessionStorage.setItem('codelens.guest','1'); sessionStorage.setItem('codelens.accountAsked','1'); } catch {}");

{
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 240)));
  await pg.goto(BASE + "/");
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${OUT}/landing.png` });
  res.landing = { errs: [...errs], title: await pg.title(), hasBob: await pg.evaluate(() => !!document.querySelector("[class*='bob' i], [id*='bob' i], .lg-toolsbtn") === false ? false : !!(document.querySelector("[class*='bob' i], [id*='bob' i]"))) };
  await pg.fill(".cl-gh", REPO);
  await pg.click(".cl-form button[type=submit]");
  try { await pg.waitForURL(/workspace/, { timeout: 240000, waitUntil: "commit" }); }
  catch (e) { console.log("import stuck:", (await pg.evaluate(() => document.body.innerText)).slice(0, 600)); throw e; }
  await pg.waitForFunction(() => (window as Any).__workspaceReady, null, { timeout: 180000 });
  res.importErrs = errs;
  await pg.close();
}

{
  const pg = await ctx.newPage();
  const errs: string[] = [];
  pg.on("console", (m: Any) => { if (m.type() === "error") errs.push(m.text().slice(0, 240)); });
  pg.on("pageerror", (e: Error) => errs.push("pageerror: " + e.message.slice(0, 240)));
  await pg.goto(`${BASE}/workspace.html?layout=g`);
  await pg.waitForFunction(() => (window as Any).__workspaceReady && (window as Any).CodeLensLayout, null, { timeout: 120000 });
  await pg.evaluate(() => { if (document.body.classList.contains("is-night")) (document.querySelector("[data-theme]") as Any).click(); });
  await pg.evaluate(() => (window as Any).__codelensCity?.fitView?.());
  await pg.waitForTimeout(2800);
  await pg.evaluate(() => (document.activeElement as Any)?.blur?.());
  await pg.mouse.move(5, 400);
  await pg.screenshot({ path: `${OUT}/city-default-day.png` });
  const fpsIdle = await fpsOf(pg);
  const fpsOrbit = await fpsOf(pg, true);
  const ui = await pg.evaluate(() => {
    const vis = (s: string) => { const e = document.querySelector(s) as HTMLElement | null; if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
    return {
      tools: vis(".lg-toolsbtn"),
      toolsLabel: (document.querySelector(".lg-toolsbtn") as HTMLElement | null)?.innerText || "",
      menuOpen: !!(document.querySelector(".lg-menu") && !(document.querySelector(".lg-menu") as HTMLElement).hidden && document.querySelector(".lg-menu")!.classList.contains("is-open")),
      map: vis(".lg-map canvas"),
      legend: vis(".lg-legend"),
      talkOpen: document.body.classList.contains("lx-talk-open"),
      bobNodes: [...document.querySelectorAll("[class*='bob' i], [id*='bob' i]")].map(e => (e as HTMLElement).className || e.id),
      cursor: getComputedStyle(document.body).cursor,
    };
  });
  res.city = { fpsIdle, fpsOrbit, ui };

  await pg.click(".lg-toolsbtn");
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `${OUT}/tools-menu-open.png` });
  res.menu = await pg.evaluate(() => {
    const menu = document.querySelector(".lg-menu") as HTMLElement | null;
    const items = [...(menu?.querySelectorAll(".lg-item") || [])].map(b => (b.querySelector("b") as HTMLElement | null)?.textContent);
    return { hidden: !!menu?.hidden, open: menu?.classList.contains("is-open"), title: menu?.querySelector(".lg-menu__h")?.textContent, items };
  });

  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(300);
  await pg.evaluate(() => (window as Any).CodeLensLayout.tour.start(1));
  await pg.waitForTimeout(3600);
  await pg.screenshot({ path: `${OUT}/tour-step.png` });
  res.tour = await pg.evaluate(() => ({
    step: (window as Any).CodeLensLayout.tour.step,
    touring: document.body.classList.contains("lg-touring"),
    title: document.querySelector(".lg-bubble__h")?.textContent,
    label: document.querySelector(".lg-bubble__step")?.textContent,
  }));

  await pg.keyboard.press("Escape");
  await pg.waitForTimeout(600);
  await pg.evaluate(() => { (document.querySelector(".lg-talkx") as Any)?.click(); const c = (window as Any).__codelensCity; c.fitView(); });
  await pg.waitForTimeout(900);
  const pt = await pg.evaluate(() => {
    const c = (window as Any).__codelensCity, P = (window as Any).__codelensPlan; const W = innerWidth, H = innerHeight;
    const ok = [...P.buildings].filter((x: Any) => !x.members && x.tier !== "vault").map((b: Any) => ({ b, p: c.screenPos(b.id) })).filter((o: Any) => o.p && o.p[0] > W * 0.25 && o.p[0] < W * 0.62 && o.p[1] > H * 0.22 && o.p[1] < H * 0.7);
    const pick = ok.find((o: Any) => o.b.tier === "tall" || o.b.tier === "medium") || ok.find((o: Any) => o.b.language !== "other") || ok[0] || { b: P.buildings[0] };
    return { id: pick.b.id };
  });
  await pg.evaluate((id: Any) => (window as Any).CodeLensWorkspace.select(id), pt.id);
  await pg.waitForTimeout(1200);
  await pg.evaluate(() => (document.activeElement as Any)?.blur?.());
  await pg.screenshot({ path: `${OUT}/building-selected.png` });
  res.selected = await pg.evaluate(() => ({
    talkOpen: document.body.classList.contains("lx-talk-open"),
    path: (document.querySelector(".ws-who [data-path]") as HTMLElement | null)?.textContent || "",
  }));
  res.errors = errs;
  await pg.close();
}

await ctx.close();
console.log(JSON.stringify(res, null, 1));
await br.close();
