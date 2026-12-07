// node tools/traplopen.cjs — (Bob 3-12, na PR #92) de zwembadtrap: je loopt de treden af het water in, voorbij de onderste trede zwem je,
// zwem je terug tegen de trap dan sta je weer op een trede en loop je eruit; de RVS-leuning is hard.
const { lanceer, serveer } = require("./omgeving.cjs");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-trap", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const r = await p.evaluate(() => { const s = window.__spel, W = s.W, Z = W.zwem, ZB = Z.__ZB, t = ZB.trap, out = { ys: [], modi: [] };
    const midZ = ZB.z + 0.8, start = Z.__wer(t.x0 - 0.6, 0, midZ), d = Z.__wer(1, 0, 0).sub(Z.__wer(0, 0, 0)).normalize();
    s.loop.pos.set(start.x, W.vloer(start.x, start.z), start.z); s.cam.yaw = Math.atan2(-d.x, -d.z); s.cam.sleep = 99; s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; s.invoer.y = 1;
    for (let i = 0; i < 160 && s.spel.modus === "vrij"; i++) { s.lus("test"); s.cam.yaw = Math.atan2(-d.x, -d.z); if (i % 8 === 0) { out.ys.push(+s.loop.pos.y.toFixed(2)); out.modi.push(Z.__lok(s.loop.pos).x.toFixed(2)); } }
    out.na = s.spel.modus; out.diepsteTrede = Math.min(...out.ys);
    // terugzwemmen naar de trap
    s.invoer.y = 1; for (let i = 0; i < 40; i++) { s.cam.yaw = Math.atan2(d.x, d.z); s.lus("test"); }   // eerst omdraaien
    for (let i = 0; i < 300 && s.spel.modus === "zwem"; i++) { s.cam.yaw = Math.atan2(d.x, d.z); s.lus("test"); }
    out.terug = s.spel.modus; out.opTrap = Z.opTrap(s.loop.pos); { const l = Z.__lok(s.loop.pos); out.waar = [+l.x.toFixed(2), +l.z.toFixed(2), +s.loop.pos.y.toFixed(2)]; out.trapMaat = [t.x0, t.x1, ZB.z, ZB.d]; } out.yTerug = +(s.loop.pos.y - W.vloer(s.loop.pos.x, s.loop.pos.z)).toFixed(2);
    for (let i = 0; i < 60; i++) { s.cam.yaw = Math.atan2(d.x, d.z); s.lus("test"); } out.eruit = Z.__lok(s.loop.pos).x < t.x0 - 0.1 && s.spel.modus === "vrij";
    s.invoer.y = 0;   /* geenBeeld blijft aan: tussen evaluates tekent de pagina anders bij het zwembad ± 155 s per beeld */
    const lg = s.scene.getObjectByName("zwembadleuning"), lp = new s.THREE.Box3().setFromObject(lg).getCenter(new s.THREE.Vector3()); out.leuningHard = !!lg.userData && W.blokken.some((k) => lp.x > k.x0 - 0.3 && lp.x < k.x1 + 0.3 && lp.z > k.z0 - 0.3 && lp.z < k.z1 + 0.3);
    return out; });
  console.log(JSON.stringify(r));
  // een stoel in het bad: drijft op het water (er ligt geen onzichtbare tegelvloer meer over het bad)
  const st = await p.evaluate(() => { const s = window.__spel, W = s.W, Z = W.zwem, ZB = Z.__ZB, d = W.fys.dingen.find((x) => x.drijft), q = Z.__wer(ZB.x + 1, 0, ZB.z);
    d.body.position.set(q.x, Z.peil + 1, q.z); d.body.velocity.set(0, 0, 0); d.body.wakeUp(); s.spel.vasteDt = 0.05; s.spel.geenBeeld = true; for (let i = 0; i < 120; i++) s.lus("test");
    return { soort: d.soort, y: +(d.body.position.y - Z.peil).toFixed(2) }; });
  console.log("stoel", JSON.stringify(st)); moet(st.y > -0.5 && st.y < 0.5, "een stoel in het bad drijft (zakt niet naar de bodem, ligt niet op tegelhoogte)");
  moet(r.diepsteTrede < r.ys[0] - 0.5, "je loopt de treden af (meer dan een halve meter omlaag)");
  moet(r.na === "zwem", "voorbij de onderste trede: zwemmen");
  moet(r.terug === "vrij" && r.opTrap && Math.abs(r.yTerug) < 0.05, "terug tegen de trap: je staat op een trede");
  moet(r.eruit, "en je loopt de trap op, het bad uit");
  moet(r.leuningHard, "de leuning is hard");
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
