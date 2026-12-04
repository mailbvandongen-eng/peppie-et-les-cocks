// node tools/scorebord.cjs — (Bob 4-12) het scorebord: de bekerknop, het bord met de grootste vis per speler, eigen vangsten zonder verbinding,
// de stand van de server, en wat van de server komt wordt nooit als html gelezen.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  const r = await p.evaluate(async () => { const s = window.__spel, W = s.W; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true;
    const knop = document.querySelector("#scoreKnop"), bord = document.querySelector("#scorebord"), out = {};
    out.icoon = !!knop.querySelector("svg path"); const rk = knop.getBoundingClientRect(); out.maat = [Math.round(rk.width), Math.round(rk.height)];
    // zonder verbinding: je eigen vangst
    const echt = W.samen; W.samen = { verbonden: false, vangst() {}, spul() {} }; localStorage.removeItem("peppie-score");
    W.score.eigen("bob", { soort: "Meerval", lengte: 1.37 }); W.score.eigen("bob", { soort: "Brasem", lengte: 0.4 }); out.eigen = W.score.lijst.map((x) => `${x.naam}:${x.vis}:${x.m}`);
    // met verbinding: de stand van de server (met een poging tot html)
    W.samen = { verbonden: true, vangst() {}, spul() {} };
    W.score.vanServer({ dag: new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }), lijst: { paul: { vis: "<img src=x onerror=alert(1)>", m: 0.9 }, wim: { vis: "Blackbass", m: 2.1 } } }, "wim");
    knop.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); out.open = !bord.hidden; out.rijen = [...bord.querySelectorAll(".rij")].map((x) => x.textContent); out.html = !!bord.querySelector("img");
    out.nieuw = knop.classList.contains("nieuw");
    const rb = bord.getBoundingClientRect(); out.past = rb.right <= innerWidth && rb.bottom <= innerHeight;
    bord.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); out.dicht = bord.hidden; W.samen = echt; s.spel.geenBeeld = false; return out; });
  console.log(JSON.stringify(r));
  moet(r.icoon && r.maat[0] >= 44 && r.maat[1] >= 44, "bekerknop met icoon, minstens 44 px");
  moet(r.eigen.length === 1 && r.eigen[0] === "bob:Meerval:1.37", "zonder verbinding: je eigen grootste van vandaag");
  moet(r.open && r.rijen.length === 2 && r.rijen[0].includes("Wim") && r.rijen[0].includes("2,10 m") && r.rijen[1].includes("90 cm"), "het bord: de grootste bovenaan, lengtes in m en cm");
  moet(!r.html, "wat van de server komt, wordt geen html");
  moet(r.nieuw, "een nieuwe leider: de beker springt op");
  moet(r.past && r.dicht, "het bord past op een telefoon (liggend) en gaat dicht met een tik");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
