// node tools/portret.cjs — de vier Cocks naast elkaar, van voren en hun hoofden van dichtbij, in <tmp>/lot/portret.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  await serveer(p);
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  for (const [naam, hoogte, afst, kx0] of [["portret", 1.0, 4.2], ["kop0", 1.66, 0.6, -6], ["kop1", 1.66, 0.6, -5.1], ["kop2", 1.66, 0.6, -4.2], ["kop3", 1.66, 0.6, -3.3], ["romp3", 1.15, 1.3, -3.3], ["romp0", 1.15, 1.3, -6]]) {
    await p.evaluate(([hoogte, afst, kx0]) => { const s = window.__spel, d = s.W.domein, V = (x, y, z) => new s.THREE.Vector3(x, y, z); document.querySelector("#menu").hidden = true; s.spel.modus = "kijk";
      const rij = [s.peppie, s.dave, s.cocks, s.wim]; rij.forEach((w, i) => { const q = d.wereld(-6 + i * 0.9, 0, 9); w.g.position.set(q.x, s.W.hoogte(q.x, q.z), q.z); w.g.rotation.set(0, d.yaw, 0); w.m.zet("staan", 0.001, 0); w.m.mixer.update(1); w.g.visible = true; w.m.pet?.userData.pas?.(); });
      const kx = kx0 ?? -4.65, m = d.wereld(kx, 0, 9), c = d.wereld(kx, 0, 9 + afst), y = s.W.hoogte(m.x, m.z); s.camera.position.set(c.x, y + hoogte, c.z); s.camera.lookAt(m.x, y + hoogte, m.z); s.zon.target.position.copy(m); s.zon.position.copy(m).add(V(20, 40, 35)); }, [hoogte, afst, kx0]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `${LOT}/${naam}.png`, timeout: 120000 }); }
  await b.close(); })();
