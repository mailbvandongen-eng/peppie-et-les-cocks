// node tools/karakterbeeld.cjs — (Bob 5-12) schermafbeeldingen van het startscherm en het paneel Kies karakter op iPhone-formaat:
// liggend (844×390) en staand (390×844), licht en donker. In <tmp>/lot/karakter/start-<stand>-<thema>.png en paneel-<stand>-<thema>.png.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("karakter");
(async () => { const b = await lanceer();
  for (const [stand, w, h] of [["liggend", 844, 390], ["staand", 390, 844]]) for (const thema of ["donker", "licht"]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: thema === "licht" ? "light" : "dark", hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); await serveer(p); p.on("pageerror", (e) => console.log("FOUT", e.message));
    await p.addInitScript(() => { try { localStorage.setItem("peppie-speler", "jan"); } catch {} });
    await p.goto("http://spel.test/?snel&kamer=test-karakterbeeld", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
    await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; })))));
    await p.evaluate(() => { const s = window.__spel; s.spel.tekenNu = true; }); await p.waitForTimeout(3000);
    await p.screenshot({ path: `${UIT}/start-${stand}-${thema}.png`, timeout: 300000 });
    await p.evaluate(() => document.querySelector("#kiesKarakter").click()); await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; })))));
    await p.waitForTimeout(800); await p.screenshot({ path: `${UIT}/paneel-${stand}-${thema}.png`, timeout: 300000 });
    console.log(stand, thema, "klaar"); await ctx.close(); }
  await b.close(); })();
