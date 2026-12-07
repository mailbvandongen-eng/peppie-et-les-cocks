// De Pleurisbeesten (PLAN §15): vijf teckels, allemaal "Pleurisbeest", van zwart tot lichtbruin (modellen van Paul:
// assets/dieren/teckel-*.glb, "Dashshund Dog" van spooneystone, CC BY). Ze scharrelen over het gras, snuffelen, rennen
// elkaar na, schijten het terrein onder (de hoopjes blijven liggen tot iemand ze opruimt: W.drollen) en pakken
// regelmatig een kip: de kip ontsnapt fladderend, er stuift een wolk veren op, en het beest loopt nog een tijd rond met een
// bek vol veren. Loop je hard op ze af, dan rennen ze weg. Geluid: alleen echte opnames (kippen via kippen.geluid).
import * as THREE from "three";
import { V, tussen, kortsteHoek, afstandXZ } from "./wiskunde.js";

const KLEUREN = ["1-zwart", "2-donkerbruin", "3-bruin", "4-roodbruin", "5-lichtbruin"];
const LENGTE = [0.88, 0.8, 0.85, 0.76, 0.83];   // van neus tot staart; elk beest een eigen maat (Bob 5-12: waren zo groot als een kip; een echte teckel is ± 85 cm met staart)

export async function maakTeckels({ scene, kippen, grond, mag, plek, laad, fx, vloer = grond }) {   // vloer: de vloer op één punt (voor hoopjes); grond telt de randen onder de pootjes mee (lokaal 1-12)
  const modellen = await Promise.all(KLEUREN.map((k) => laad(`dieren/teckel-${k}.glb`)));
  const [drolM, veerB, veerL] = await Promise.all(["meubels/drol.glb", "meubels/veer-bruin.glb", "meubels/veer-licht.glb"].map((p) => laad(p)));
  const { SkeletonUtils } = await import("../lib/three-addons.js");
  const drollen = [], lijst = [];
  modellen.forEach((g, i) => {
    const o = SkeletonUtils.clone(g.scene), groep = new THREE.Group(); groep.rotation.order = "YXZ"; /* x = kantelen in zijn eigen looprichting (lokaal 1-12) */ groep.add(o); scene.add(groep);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    const mixer = new THREE.AnimationMixer(o), acties = {}; for (const c of g.animations) acties[c.name] = mixer.clipAction(c);
    acties.staan?.play(); mixer.update(0.01);
    // op maat: de lengte van neus tot staart
    // (de maat meten aan de botten: de box van een skinned mesh klopt niet met wat je ziet)
    const maat = () => { groep.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse((x) => { if (x.isBone) b.expandByPoint(x.getWorldPosition(V())); }); return b; };
    let b = maat(), m = b.getSize(V()); const k = LENGTE[i] / Math.max(m.x, m.z, 1e-3); o.scale.multiplyScalar(k);
    b = maat(); o.position.y -= b.min.y;   // pootjes óp de grond (stond 2 cm erboven: ze zweefden, lokaal 30-11)
    let kop = null; o.traverse((x) => { if (!kop && x.isBone && /^Head/.test(x.name)) kop = x; });
    // de veren in de bek: een plukje echte veren aan de kop (alleen zichtbaar na een kip)
    const pluk = new THREE.Group(); for (let v = 0; v < 6; v++) { const veer = (v % 2 ? veerL : veerB).scene.clone(true); veer.rotation.set(tussen(-1.2, 1.2), tussen(0, 6.3), Math.PI / 2 + tussen(-0.6, 0.6)); veer.position.set(tussen(-0.02, 0.02), tussen(-0.01, 0.02), tussen(-0.01, 0.02)); pluk.add(veer); }
    pluk.visible = false; scene.add(pluk);
    const p = plek(); groep.position.set(p.x, grond(p.x, p.z), p.z); groep.rotation.y = Math.random() * 6.28;
    lijst.push({ naam: "Pleurisbeest", groep, o, mixer, acties, nu: "staan", kop, pluk, doel: plek(), wacht: tussen(0, 4), poep: tussen(15, 45), jacht: null, veren: 0, v: 0, rent: 0 });
  });
  const zet = (t, n, snel = 1) => { const a = t.acties[n]; if (!a) return; a.timeScale = snel; if (t.nu === n) return; a.reset().play(); t.acties[t.nu]?.crossFadeTo(a, 0.2, false); t.nu = n; };
  function poep(t) { const d = drolM.scene.clone(true); d.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const q = t.groep.position, ach = V(-Math.sin(t.groep.rotation.y), 0, -Math.cos(t.groep.rotation.y)).multiplyScalar(0.42); d.position.set(q.x + ach.x, vloer(q.x + ach.x, q.z + ach.z), q.z + ach.z); d.rotation.y = Math.random() * 6.3; scene.add(d); drollen.push(d); }

  return {
    lijst, drollen,
    /** Een hoopje op (x, z) van een ander dier (een kip: maat ± 0,4). Nicole ruimt het net zo op. (lokaal 30-11) */
    drolOp(x, z, maat = 1) { const d = drolM.scene.clone(true); d.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); d.scale.setScalar(maat); d.position.set(x, vloer(x, z), z); d.rotation.y = Math.random() * 6.3; scene.add(d); drollen.push(d); return d; },
    /** (voor de test) laat hem nu een hoopje doen */
    __poep: (t) => poep(t),
    /** Ruim een hoopje op (Nicole, of jij). */
    ruimOp(d) { const i = drollen.indexOf(d); if (i >= 0) { drollen.splice(i, 1); d.removeFromParent(); } },
    /** dt; speler = { x, z, v } of null. */
    stap(dt, speler) {
      for (const t of lijst) {
        const p = t.groep.position;
        // een kip op het oog: als hij er een ziet binnen 6 m, gaat hij erachteraan (niet te vaak)
        if (!t.jacht && t.veren <= 0 && Math.random() < dt / 40) { let best = null, bd = 6; for (const k of kippen.lijst) { if (k.vlucht || k.nat || !k.g.visible) continue;   /* niet de kip die in het water ligt of net gepakt is (lokaal 4-12) */ const d = afstandXZ(k.g.position, p); if (d < bd) { bd = d; best = k; } } if (best) t.jacht = { kip: best, t: 0 }; }
        // wegrennen als je hard op hem afkomt (niet als hij je net dreigend omsingelt: src/kuitbijter.js, t.dreigt)
        if (speler && !t.dreigt) { const sx = p.x - speler.x, sz = p.z - speler.z, sl = Math.hypot(sx, sz); if (sl < (speler.v > 2.5 ? 3 : 0.9) && sl > 0.01) { t.doel = { x: p.x + (sx / sl) * 4, z: p.z + (sz / sl) * 4 }; t.rent = 1.5; t.wacht = 0; t.jacht = null; } }
        let doel = t.doel, snel = 0.7;
        if (t.jacht) { const k = t.jacht.kip.g.position; doel = { x: k.x, z: k.z }; snel = 3.2; t.jacht.t += dt;
          if (afstandXZ(k, p) < 0.35) {   // gepakt: de kip ontsnapt, maar laat een bos veren achter
            const r = V(k.x - p.x, 0, k.z - p.z).normalize(); kippen.trap(p, r, 0.8, 0.7);
            for (let i = 0; i < 18; i++) fx?.deeltje(V(k.x, 0.25, k.z), { leven: tussen(1.2, 2.6), kleur: i % 3 ? "#f1ece2" : "#a0683a", r0: 0.04, r1: 0.07, v: V(tussen(-1.2, 1.2), tussen(0.6, 2.2), tussen(-1.2, 1.2)), g: 1.2, a: 1 });
            t.veren = tussen(18, 35); t.jacht = null; t.rent = 2; t.doel = plek(); }
          else if (t.jacht.t > 7 || t.jacht.kip.vlucht || t.jacht.kip.nat) t.jacht = null; }
        else if (t.rent > 0) { t.rent -= dt; snel = 3; }
        const dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz);
        // (lokaal nr. 77) aangekomen = niet meer rennen: eerst rende hij na het aankomen nog tot 2,5 s door (rent > 0), schoot elk beeld over zijn doel heen
        // en draaide zich om: trillen en schudden bij de pellets
        if (!t.jacht && l < 0.25) t.rent = 0;
        if (!t.jacht && t.rent <= 0 && (l < 0.25 || t.wacht > 0)) {
          // stilstaan: snuffelen, rondkijken, of een hoopje doen
          t.v = 0; if (t.wacht > 0) t.wacht -= dt; else { t.wacht = tussen(2, 7); t.snuf = t.eet ? 0 : Math.random(); }   // bij zijn pellet: eten (t.eet uit src/spullen.js, nr. 77)
          if ((t.poep -= dt) <= 0 && t.wacht > 1.5) { t.poep = tussen(30, 75);   /* (Bob 5-12) vaker: Nicole moet wat te doen hebben */ t.poepT = 1.8; }
          if (t.poepT > 0) { t.poepT -= dt; zet(t, "staan", 0.5); if (t.poepT <= 0) poep(t); }
          else zet(t, t.snuf < 0.45 ? "eten" : t.snuf < 0.75 ? "staan-rondkijken" : "staan");
          if (t.wacht <= 0) t.doel = Math.random() < 0.6 ? { x: p.x + tussen(-4, 4), z: p.z + tussen(-4, 4) } : plek();
        } else {
          snel *= t.tempo ?? 1;   // de aard van deze teckel (assets/gedrag.json, lokaal 30-11)
          const s = Math.min(snel * dt, l) / (l || 1), nx = p.x + dx * s, nz = p.z + dz * s;   // niet verder dan zijn doel (nr. 77)
          if (mag(nx, nz)) { p.x = nx; p.z = nz; t.v = snel; } else { t.doel = plek(); t.jacht = null; t.v = 0; }
          let d = kortsteHoek(Math.atan2(dx, dz) - t.groep.rotation.y); t.groep.rotation.y += d * Math.min(1, dt * 7);
          zet(t, snel > 2 ? "rennen" : "lopen", snel > 2 ? 1.1 : 1.2);
        }
        // de pootjes voor en achter (tot ± 27 cm, ook rennend) op de vloer: op de helling of met de voorpoten op een rand kantelt hij mee (lokaal 1-12; eerst stond hij met zijn
        // midden op de vloer en zakten de voorpoten tot 18 cm in de wal of de tegelrand)
        { const f = V(Math.sin(t.groep.rotation.y), 0, Math.cos(t.groep.rotation.y)), hv = vloer(p.x + f.x * 0.27, p.z + f.z * 0.27), ha = vloer(p.x - f.x * 0.27, p.z - f.z * 0.27);
          if (Math.abs(hv - ha) < 0.32) { p.y = (hv + ha) / 2; t.groep.rotation.x = Math.max(-0.6, Math.min(0.6, -Math.atan2(hv - ha, 0.54))); } else { p.y = grond(p.x, p.z); t.groep.rotation.x = 0; } }
        t.mixer.update(dt);
        // de veren in de bek
        if (t.veren > 0) { t.veren -= dt; t.pluk.visible = true; t.kop?.updateWorldMatrix(true, false); const q = t.kop ? t.kop.getWorldPosition(V()) : p.clone().add(V(0, 0.3, 0)); const f = V(Math.sin(t.groep.rotation.y), 0, Math.cos(t.groep.rotation.y));
          t.pluk.position.copy(q).addScaledVector(f, 0.08).add(V(0, -0.03, 0)); t.pluk.rotation.y = t.groep.rotation.y; if (Math.random() < dt * 0.6) fx?.deeltje(t.pluk.position.clone(), { leven: 1.6, kleur: "#f1ece2", r0: 0.03, r1: 0.05, v: V(tussen(-0.3, 0.3), 0.3, tussen(-0.3, 0.3)), g: 0.8, a: 1 }); }
        else t.pluk.visible = false;
      }
    },
  };
}
