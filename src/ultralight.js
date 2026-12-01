// De ultralight (Bob 30-11): een lichte spinhengel met een klein molentje, één enkele haak en een worm. Je gooit met één hand
// uit, de worm zakt rustig naar de bodem, en je haalt hem langzaam binnen (▲ = een tikje omhoog). Midden op de rivier gebeurt
// weinig, maar bij structuur (de muren onder water, de takken) en tussen de waterplanten pakt er regelmatig een blackbass.
// Een beet is een paar tikken op de top: sla dan aan. De dril is licht: hij trekt slip, en een blackbass springt uit het water
// en schudt met zijn kop (dan kan hij loskomen). Bij de boot pak je hem met je duim in zijn bek en til je hem uit het water,
// je houdt hem even vast, en dan gaat hij weer terug. Model: "Largemouth Bass" van DigitalLife3D (CC BY-NC), een scan.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));

export async function maakUltralight({ scene, W, geluid, spetter, planten, laad }) {
  const g = await laad("vis/blackbass.glb");
  // het model: kop naar +z, midden in de oorsprong, lengte 1 (daarna op de echte lengte van de vis)
  const vis = new THREE.Group(), binnen = g.scene; vis.add(binnen); binnen.updateMatrixWorld(true);
  binnen.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.update(); }); const bb = new THREE.Box3().setFromObject(binnen, true);   // precies: met de botten (de gewone box van een skinned mesh klopt niet)
  const c = bb.getCenter(V()), L0 = Math.max(bb.max.z - bb.min.z, bb.max.x - bb.min.x);
  vis.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); vis.visible = false; scene.add(vis);
  const mixer = new THREE.AnimationMixer(binnen); const zwem = g.animations[0] ? mixer.clipAction(g.animations[0]) : null; zwem?.play();
  // het aas: een enkele haak met een worm erop (klein: alleen te zien in de lucht en vlak bij de boot)
  const aas = new THREE.Group();
  const haak = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0011, 6, 16, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: "#c8ccd0", metalness: 0.9, roughness: 0.3 })); haak.rotation.z = Math.PI * 0.8; aas.add(haak);
  const steel = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 0.03, 5), haak.material); steel.position.set(0.009, 0.014, 0); aas.add(steel);
  const worm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.006, 0.02, 0), V(0.012, 0.0, 0.004), V(0.004, -0.012, -0.003), V(-0.012, -0.01, 0.004), V(-0.02, 0.006, 0), V(-0.03, -0.004, 0.006)]), 24, 0.0035, 6, false),
    new THREE.MeshStandardMaterial({ color: "#8c4f48", roughness: 0.55 })); aas.add(worm); aas.visible = false; scene.add(aas);
  // structuur: de muren (lijnstukken), de takken (begin- en eindpunt) en de waterplanten
  const plantPt = planten?.punten ?? [];
  function structuur(x, z) {
    let d = Infinity;
    for (const m of W.muren ?? []) { const ax = m.a[0], az = m.a[1], dx = m.b[0] - ax, dz = m.b[1] - az, L = dx * dx + dz * dz || 1, t = klem(((x - ax) * dx + (z - az) * dz) / L, 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t) - (m.dik ?? 1) / 2); }
    for (const s of W.takLijnen?.() ?? []) for (const q of [s.a, s.b]) d = Math.min(d, Math.hypot(x - q[0], z - q[2]));
    for (const [px, pz] of plantPt) { const dd = Math.hypot(x - px, z - pz); if (dd < d) d = dd; }
    return Math.max(0, d);
  }
  const S = { fase: "klaar", t: 0, p: V(), v: V(), doel: V(), beetT: 0, vis: null, sprongen: 0, sprong: 0, lijn: 0, opVorig: false, gevangen: 0 };
  const zet = (f) => { S.fase = f; S.t = 0; };
  return {
    get fase() { return S.fase; },
    get bezig() { return S.fase === "dril" || S.fase === "landen"; },
    /** waar de vis (of het aas) nu is: voor de camera */
    plek() { return S.vis && vis.visible ? vis.position.clone() : S.p.clone(); },
    structuur,
    /** (voor de test) */ __S: S, __vis: vis,
    /** De hengel wordt weggelegd: alles terug. */
    stop() { aas.visible = false; vis.visible = false; zet("klaar"); },
    /**
     * Eén stap. c = { invoer, boot (Object3D), yaw, top: (op, bocht) => de top van de hengel (zet ook de handen), hand: (doel) => de vrije
     * hand naar doel (wereld), vangst: (v) => ..., stuur: {x, y} }. Geeft { top, lijn: [a, b, slap] | null, A, B }.
     */
    stap(dt, c) {
      const { invoer } = c, f = V(Math.sin(c.yaw), 0, Math.cos(c.yaw)), r = V(f.z, 0, -f.x); S.t += dt; mixer.update(dt * (S.vis ? 2.2 : 1));
      const opTik = invoer.op && !S.opVorig; S.opVorig = invoer.op;
      let top, lijn = null, A = null, B = null;
      const zak = (snel) => { const bodem = -(W.diepte(S.p.x, S.p.z) ?? 3) + 0.05; S.p.y = Math.max(bodem, S.p.y - snel * dt); return S.p.y <= bodem + 0.01; };
      if (S.fase === "klaar") {   // de worm hangt een stukje onder de top
        top = c.top(0.35, 0.03); aas.visible = true; aas.position.copy(top).add(V(0, -0.35, 0)); lijn = [top, aas.position.clone(), 0];
        A = "Werp"; B = "Hengel";
        if (invoer.Atik) { zet("werp"); const ver = tussen(11, 17) + (c.stuur?.y ?? 0) * 3; S.doel.copy(c.boot.position).addScaledVector(f, ver).addScaledVector(r, (c.stuur?.x ?? 0) * 5 + tussen(-1.5, 1.5)); S.doel.y = 0; geluid.speel("zwiep", { gain: 0.35, rate: 1.4 }); }
      } else if (S.fase === "werp") {   // met één hand: de top naar achteren en dan door naar voren; halverwege laat je de lijn gaan
        const k = S.t / 0.5, op = k < 0.45 ? 0.35 + k / 0.45 * 1.05 : 1.4 - (k - 0.45) / 0.55 * 1.15;
        top = c.top(op, 0.12 * Math.sin(Math.min(1, k) * Math.PI)); aas.position.copy(top).add(V(0, -0.3, 0)); lijn = [top, aas.position.clone(), 0];
        if (k >= 0.62) { zet("vlucht"); S.p.copy(top); const vl = 0.85, d = S.doel.clone().sub(S.p); S.v.set(d.x / vl, (d.y + 0.5 * 9.8 * vl * vl) / vl, d.z / vl); }
      } else if (S.fase === "vlucht") {   // de worm vliegt in een boog naar de plek
        top = c.top(0.3, 0.02); S.v.y -= 9.8 * dt; S.p.addScaledVector(S.v, dt); aas.position.copy(S.p); lijn = [top, S.p.clone(), 0.1];
        if (S.p.y <= 0) { S.p.y = 0; spetter?.(S.p.clone(), 5, 0.25); geluid.speel("plons-meerval", { gain: 0.12, rate: 2.6 }); zet("zakt"); }
      } else if (S.fase === "zakt" || S.fase === "ligt") {   // rustig laten zakken; A vasthouden = langzaam binnendraaien over de bodem; ▲ = een tikje
        top = c.top(0.28, 0.03); A = " ";
        if (opTik) { S.p.y += 0.35; geluid.speel("reel", { gain: 0.08, rate: 1.6 }); }
        if (S.fase === "zakt") { if (zak(0.22)) zet("ligt"); } else zak(0.5);
        if (invoer.A) { const naar = c.boot.position.clone().sub(S.p).setY(0), l = naar.length(); if (l > 0.01) S.p.addScaledVector(naar.normalize(), Math.min(l, 0.32 * dt)); geluid.zet("reel", 0.06, 1.7); } else geluid.zet("reel", 0);
        aas.position.copy(S.p); lijn = [top, S.p.clone(), 0.25];
        if (Math.hypot(S.p.x - c.boot.position.x, S.p.z - c.boot.position.z) < 2.2) { geluid.zet("reel", 0); zet("klaar"); }
        // een beet: midden op de rivier zelden, bij structuur en tussen de planten vaak
        const d = structuur(S.p.x, S.p.z), kans = 0.012 + 0.32 * Math.exp(-d / 1.8) * (S.fase === "ligt" ? 1 : 0.5);
        if (S.t > 1.2 && Math.random() < kans * dt) { zet("beet"); S.beetT = tussen(1.1, 1.8); }
      } else if (S.fase === "beet") {   // tik… tik: een paar tikjes op de top; sla nu aan
        const tik = Math.max(0, Math.sin(S.t * 13)) ** 6 * 0.18; top = c.top(0.28, 0.05 + tik); A = "Sla aan!"; aas.position.copy(S.p); lijn = [top, S.p.clone().add(V(Math.sin(S.t * 9) * 0.1, 0, 0)), 0.15];
        if (invoer.Atik) { const L = Math.random() < 0.7 ? tussen(0.26, 0.4) : tussen(0.4, 0.52); S.vis = { soort: "Blackbass", lengte: L, kracht: L * 2.2, uit: 0 }; S.sprongen = 0; S.lijn = Math.hypot(S.p.x - top.x, S.p.z - top.z); geluid.speel("zwiep", { gain: 0.3, rate: 1.8 }); zet("dril"); }
        else if (S.t > S.beetT) zet(Math.random() < 0.25 ? "klaar" : "ligt");   // gemist (en soms is de worm eraf)
      } else if (S.fase === "dril") {   // de dril: hij zwemt weg en trekt slip; A vasthouden = binnendraaien; en hij springt
        const v = S.vis, naar = c.boot.position.clone().sub(S.p).setY(0), afst = naar.length(); naar.normalize();
        const wil = V(Math.sin(S.t * 0.9 + v.lengte * 7), 0, Math.cos(S.t * 0.7)).multiplyScalar(v.kracht * (0.6 + 0.4 * Math.sin(S.t * 1.7)));   // hij wil alle kanten op
        const trekt = Math.max(0, -wil.dot(naar)); let binnen = invoer.A ? 0.75 : 0;
        if (invoer.A && trekt > 0.55) { binnen = -0.25; geluid.zet("slip", 0.18, 1.6); } else geluid.zet("slip", 0);   // te hard: de slip loopt
        geluid.zet("reel", invoer.A ? 0.08 : 0, 1.6);
        S.p.addScaledVector(wil, dt * 0.35).addScaledVector(naar, binnen * dt); const bodem = -(W.diepte(S.p.x, S.p.z) ?? 3); S.p.y = klem(S.p.y + Math.sin(S.t * 2) * dt * 0.4 + (binnen > 0 ? 0.25 : -0.1) * dt, bodem + 0.2, -0.15);
        if (!W.inWater(S.p.x, S.p.z)) S.p.addScaledVector(naar, 0.5 * dt);
        v.kracht = Math.max(0.25, v.kracht - dt * 0.045);
        // springen: tussen 3 en 12 m van de boot; hij schudt met zijn kop en kan loskomen
        if (!S.sprong && S.sprongen < 3 && afst > 3 && afst < 12 && Math.random() < dt * 0.22) { S.sprong = 0.001; S.sprongen++; spetter?.(S.p.clone().setY(0), 14, 0.5); geluid.speel("plons-meerval", { gain: 0.3, rate: 2.1 }); }
        let y = S.p.y; if (S.sprong) { S.sprong += dt; const k = S.sprong / 0.85; y = Math.sin(Math.min(1, k) * Math.PI) * (0.35 + v.lengte); if (k >= 1) { S.sprong = 0; spetter?.(S.p.clone().setY(0), 18, 0.6); geluid.speel("plons-meerval", { gain: 0.32, rate: 1.9 }); if (!S.nooitLos && Math.random() < 0.12) { zet("klaar"); S.vis = null; vis.visible = false; geluid.zet("reel", 0); geluid.zet("slip", 0); return { top: c.top(0.3, 0.02), lijn: null, A: null, B: null }; } } }
        vis.visible = !!S.sprong || afst < 3; vis.scale.setScalar(v.lengte / L0); vis.position.set(S.p.x, S.sprong ? y : Math.min(-0.12, S.p.y), S.p.z); vis.lookAt(S.p.clone().add(wil.clone().setY(S.sprong ? 0.8 - S.sprong * 2 : 0)));
        if (S.sprong) vis.rotateZ(Math.sin(S.t * 26) * 0.6);   // kopschudden
        const span = klem(0.25 + trekt * 0.6 + (invoer.A ? 0.15 : 0), 0, 1); top = c.top(0.45 + span * 0.4, 0.15 + span * 0.45); A = " ";
        aas.position.copy(vis.position); lijn = [top, vis.position.clone(), 0.02];
        if (afst < 1.4) { zet("landen"); geluid.zet("reel", 0); geluid.zet("slip", 0); }
      } else if (S.fase === "landen") {
        // aan de bek uit het water (Bobs foto's 30-11, ref/baars-vasthouden-*.jpg): een gewone bass hou je met je duim in zijn bek
        // aan de onderkaak; hij hangt schuin naar beneden en opzij. Een grote (vanaf 42 cm) hou je horizontaal voor je borst: de
        // ene hand aan zijn bek, de andere onder zijn buik. Daarna gaat hij terug het water in.
        vis.visible = S.t < 5.0;
        const v = S.vis, zij = c.boot.position.clone().addScaledVector(r, 0.75).addScaledVector(f, 0.35), groot = v.lengte >= 0.42, half = 0.5 * v.lengte;
        top = c.top(0.75, 0.3); const k = S.t, borst = c.borst ?? c.boot.position.clone().add(V(0, 0.9, 0));
        const kop = c.kop ?? borst.clone().add(V(0, 0.35, 0));   // naast de schouder en boven het scherm van de boot, zodat je hem ziet (zoals op Bobs foto)
        const bek = groot ? kop.clone().addScaledVector(r, 0.4).addScaledVector(f, 0.42).add(V(0, -0.3, 0)) : kop.clone().addScaledVector(r, 0.5).addScaledVector(f, 0.32).add(V(0, 0.02, 0));
        const staart = groot ? r.clone().negate() /* Bobs foto van een blackbass uit de Lot (ref/blackbass-lot.jpg): aan de duim hangt hij bijna recht naar beneden */ : r.clone().multiplyScalar(0.22).add(V(0, -0.96, 0)).addScaledVector(f, 0.1).normalize();   // richting van de bek naar de staart
        const plek = bek.clone().addScaledVector(staart, half);
        const kijk = (p) => { vis.lookAt(p.clone().addScaledVector(staart, -1)); if (!groot) vis.rotateZ(Math.PI / 2 * Math.sign(r.dot(V(1, 0, 0)) || 1) * 0.3); };   // de kop naar de hand
        // (lokaal 2-12, R29) vasthouden met de greep uit de greepbank: tot 42 cm hangend aan de duim in de bek, groter horizontaal met de andere hand
        // onder de buik (assets/grepen.json "vissen" Blackbass; c.houdVis = W.houdVis in main.js). Eerst schoof alleen de pols naar de bek en
        // hing de vis los naast de hand. Zonder greep: zoals eerst.
        let vast = false; if (k >= 0.8 && k < 4.4 && c.houdVis) { const p0 = vis.position.clone(), q0 = vis.quaternion.clone(); vis.scale.setScalar(v.lengte / L0);
          if ((vast = c.houdVis(vis, v.lengte)) && k < 1.6) { const u = Math.min(1, dt * 5); vis.position.lerpVectors(p0, vis.position.clone(), u); vis.quaternion.slerpQuaternions(q0, vis.quaternion.clone(), u); vis.updateMatrixWorld(true); }
          if (vast && k - dt < 0.8) { spetter?.(zij.clone().setY(0), 10, 0.4); geluid.speel("plons-meerval", { gain: 0.15, rate: 2.4 }); } }
        if (k < 0.8) { vis.position.lerp(zij.clone().setY(-0.04), Math.min(1, dt * 4)); vis.lookAt(zij.clone().addScaledVector(f, 1).setY(-0.04)); }   // naar het oppervlak naast de boot
        else if (vast) { /* de handen liggen op de vis (houdVis) */ }
        else if (k < 1.6) { vis.position.lerp(plek, Math.min(1, dt * 5)); kijk(vis.position); if (k - dt < 0.8) { spetter?.(zij.clone().setY(0), 10, 0.4); geluid.speel("plons-meerval", { gain: 0.15, rate: 2.4 }); } }
        else if (k < 4.4) { vis.position.copy(plek); kijk(plek); if (groot) c.hand2?.(plek.clone().add(V(0, -0.06, 0))); }   // even laten zien
        else { vis.position.lerp(zij.clone().setY(-0.3), Math.min(1, dt * 3)); if (k > 5.0) { spetter?.(zij.clone().setY(0), 12, 0.45); geluid.speel("plons-meerval", { gain: 0.2, rate: 2.2 }); vis.visible = false; S.gevangen++; c.vangst?.(v); S.vis = null; zet("klaar"); } }
        if (k > 0.5 && k < 4.6 && !vast) c.hand?.(k < 1.6 ? vis.localToWorld(V(0, 0, 0.5 * L0)) : bek);
        aas.position.copy(vis.localToWorld(V(0, 0, 0.5 * L0))); lijn = [top, aas.position.clone(), 0.05];
      }
      return { top, lijn, A, B };
    },
  };
}
