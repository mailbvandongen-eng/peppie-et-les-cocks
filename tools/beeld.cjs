// node tools/beeld.cjs — (Bob 5-12) instelling Beeld zoals in Homo game: standaard Vanzelf; kiezen wordt bewaard; Vanzelf gaat een trap lager als het te traag loopt.
const { lanceer, serveer } = require("./omgeving.cjs");
const tik = (p, sel) => p.evaluate((sel) => document.querySelector(sel).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })), sel);   // de pagina tekent druk: geen wachten op "stabiel"
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  const open = async () => { await p.goto("http://spel.test/?snel&kamer=test-beeld", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 }); };
  await open();
  const a = await p.evaluate(() => { const B = window.__spel.beeld; return { keuze: B.keuze, nu: B.nu, knop: !!document.querySelector("#instelKnop svg") }; });
  moet(a.keuze === "auto" && a.nu === "hoog" && a.knop, `standaard Vanzelf (nu ${a.nu}) en een tandwielknop`);
  await tik(p, "#instelKnop"); const zicht = await p.evaluate(() => !document.querySelector("#instellingen").hidden);
  const knoppen = await p.$$eval("#beeldKeus button", (l) => l.map((k) => [k.textContent, k.classList.contains("aan"), k.getBoundingClientRect().height]));
  moet(zicht && knoppen.length === 4 && knoppen[0][1] && knoppen.every((k) => k[2] >= 44), "paneel open: Vanzelf, Laag, Gewoon, Hoog (≥ 44 px), Vanzelf gekozen");
  if (process.env.MOOI || process.env.BEELD) await p.screenshot({ path: "/root/wt/log/beeld-paneel.png" });
  await tik(p, '#beeldKeus button[data-k="laag"]');
  const l = await p.evaluate(() => ({ keuze: window.__spel.beeld.keuze, pr: window.__spel.renderer.getPixelRatio(), sch: window.__spel.renderer.shadowMap.enabled, uitleg: document.querySelector("#beeldUitleg").textContent }));
  moet(l.keuze === "laag" && /lagere stand/.test(l.uitleg), "Laag gekozen");
  await tik(p, "#instellingen"); moet(await p.evaluate(() => document.querySelector("#instellingen").hidden), "tik naast het paneel: dicht");
  await open(); const r = await p.evaluate(() => window.__spel.beeld.keuze); moet(r === "laag", "na herladen nog steeds Laag");
  const t = await p.evaluate(() => { const B = window.__spel.beeld; B.zet("auto"); const voor = B.nu; B.teTraag(); const na = B.nu; B.teTraag(); return { voor, na, daarna: B.nu, opslag: localStorage.getItem("peppie-beeld") }; });
  moet(t.voor === "hoog" && t.na === "gewoon" && t.daarna === "laag" && t.opslag === "auto", "Vanzelf: te traag → een trap lager (hoog → gewoon → laag)");
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.kiesSpeler("bob"); return window.__spel.start("vrij"); });
  await p.evaluate(() => { window.__spel.spel.geenBeeld = true; window.__spel.spel.vasteDt = 0.05; for (let i = 0; i < 20; i++) window.__spel.lus("test"); });
  moet(!fout, "spel loopt door met de nieuwe stand");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
