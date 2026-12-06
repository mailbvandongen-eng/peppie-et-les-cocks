// node tools/stoelweg.cjs — (Bob 6-12 "ik heb alle stoelen weggehaald, maar Bob en Wim zitten nog in de steigertalk: ze zweven") bij de steigertalk:
// schop of haal je iemands stoel weg, dan valt hij eraf op de steiger en blijft staan (niet zweven); zet je de stoel terug, dan gaat hij weer zitten.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("PAGINAFOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-stoelweg", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W, out = {}; s.kiesSpeler("dave"); document.querySelector("#menu").hidden = true; await s.start("vrij");
    s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; await s.start("talk");
    const T = W.talk, wim = T.wie.find((w) => w.m?.naam === "wim"), i = T.wie.indexOf(wim);
    const st = (w) => ({ zit: !!w.zit, staat: !!w.staat, valt: !!w.valt, hoogte: +(w.g.position.y - W.vloer(w.g.position.x, w.g.position.z)).toFixed(2) });
    for (let k = 0; k < 5; k++) s.lus("test"); out.voor = st(wim);
    // Wims stoel 1,5 m opzij (een schop)
    const d = T.stoelen.find((x) => Math.hypot(x.body.position.x - wim.g.position.x, x.body.position.z - wim.g.position.z) < 0.8); out.stoelGevonden = !!d;
    const p0 = d.body.position.clone(); d.body.position.x += 1.5; d.body.velocity?.set?.(0, 0, 0);
    for (let k = 0; k < 60; k++) s.lus("test"); out.na = st(wim);
    // terug
    d.body.position.copy(p0); d.body.quaternion.set(0, 0, 0, 1); for (let k = 0; k < 10; k++) { d.body.position.copy(p0); s.lus("test"); } out.terug = st(wim);
    s.spel.geenBeeld = false; s.spel.vasteDt = null; return out; });
  console.log(JSON.stringify(r));
  moet(r.voor.zit, "Wim zit op zijn stoel");
  moet(r.stoelGevonden && !r.na.zit && r.na.staat && r.na.hoogte < 0.15, `stoel weg: Wim valt eraf en staat op de steiger (hoogte ${r.na.hoogte} m, niet zweven)`);
  moet(r.terug.zit, "stoel terug: Wim gaat weer zitten");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
