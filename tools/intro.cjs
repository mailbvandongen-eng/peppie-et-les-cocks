// node tools/intro.cjs — (Bob 7-12) de intro "Peppi en Kokki" speelt bij de eerste tik op het startscherm en opnieuw als je terug naar het startscherm gaat; zachtjes weg bij Spelen.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer({ args: ["--autoplay-policy=no-user-gesture-required"] }); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-intro", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const a = await p.evaluate(() => !!window.__spel.W.intro?.bron);
  await p.evaluate(() => document.querySelector("#menu").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  let speelt = false; for (let i = 0; i < 60 && !speelt; i++) { await p.waitForTimeout(500); speelt = await p.evaluate(() => !!window.__spel.W.intro?.bron); }
  const nog = await p.evaluate(() => { document.querySelector("#menu").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); return window.__spel.W.intro.gespeeld; });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const na = await p.evaluate(() => !!window.__spel.W.intro?.bron);
  // terug naar het startscherm: opnieuw (de ctx is dan al vrijgegeven)
  await p.evaluate(() => window.__spel.W.naarMenu());
  let weer = false; for (let i = 0; i < 40 && !weer; i++) { await p.waitForTimeout(500); weer = await p.evaluate(() => !!window.__spel.W.intro?.bron); }
  moet(weer, "terug naar het startscherm: de intro speelt opnieuw");
  // naar een andere app: het geluid stopt
  await p.evaluate(() => window.__spel.W.naarMenu()); for (let i = 0; i < 30 && !(await p.evaluate(() => !!window.__spel.W.intro.bron)); i++) await p.waitForTimeout(500);
  const was = await p.evaluate(() => !!window.__spel.W.intro.bron); const weg = await p.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); return { bron: !!window.__spel.W.intro.bron, ctx: window.__spel.geluid.ctx?.state }; }); weg.was = was;
  moet(!weg.bron && weg.was, "naar een andere app: de intro stopt meteen");
  moet(!a, "zonder aanraking nog geen intro");
  moet(speelt, "na de eerste tik op het startscherm speelt de intro");
  moet(nog, "een tweede tik start hem niet opnieuw");
  moet(!na, "bij Spelen gaat de intro weg");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
