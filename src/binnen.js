// De duiventil van binnen (Bob 1-12, zijn video's van de kamer en de rondgang van april 2023, tools/binnen/kamers.md): wanden van
// brede gewitte planken, beige tegels, een plafondventilator met lange donkere houten bladen, een bruine leren bank, een fauteuil met
// koeienhuid in ruiten en een rode, een schemerlamp met een crème franjekap, een rood Perzisch kleed, de tv op een kastje, een houten
// bankje voor twee, hengels tegen de wand, Klimts "De kus" en oude prenten, een paars gordijn bij de deur.
// (Bob 5-12) De voordeur zit in het lage deel naast de toren; daar is de entree, door een doorgang één kamer met de toren. Binnenkomen: direct
// rechts de schemerlamp, links de tv, rechts het houten bankje; recht voor je de trap (die links omhoog gaat) en rechts daarvan de glazen deur
// naar het gangetje. De muren, de trap, de deuren en de vloeren staan in src/domein.js.
// Modellen (Sketchfab, CC BY 4.0; zie assets/bronnen.json): "Ceiling Fan" (lucaboechat), "Vintage Living Room Furniture Pack"
// (RenendStudio), "Fancy Persian Carpet" (zzzhya), "1800s Simple Wooden Benches" (Mad_Lobster_Workshop), "Flat Screen Television"
// (hippostance). Schilderijen: Wikimedia Commons, publiek domein.
import * as THREE from "three";
import { V, kortsteHoek, afstandXZ } from "./wiskunde.js";


export async function maakBinnen({ scene, dom, W, laad, geluid, camera = null, wim = () => null, speler = () => null }) {
  const T = dom.torenBinnen, kamer = T.groep, y0 = T.y0, bi = T.bi;
  const [bankG, fauteuilG, lampG, kastG, bankjeG, fanG, kleedG, tvG, hengelG] = await Promise.all(["bank", "fauteuil", "schemerlamp", "kastje", "bankje", "ventilator", "kleed", "tv"].map((n) => laad(`binnen/${n}.glb`)).concat([laad("hengels/hengel.glb")]));
  const GAM = Object.fromEntries(await Promise.all(["bank-zwart", "kachel", "kuipstoel", "eettafel", "pedaalemmer", "radiator", "afzuigkap"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // gîte A (Bob 2-12)
  const GBM = Object.fromEntries(await Promise.all(["kapstok", "spiegel"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // het gangetje achter de duiventil
  const schaduw = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  /** Een model op maat (b: de grootste maat in het vlak, h: de hoogte) met de onderkant op y en het midden op (x, z), in de kamer. */
  const plaats = (bron, { b = null, h = null, x = 0, y = y0, z = 0, yaw = 0, kloon = false, ouder = kamer }) => {
    const binnen = kloon ? bron.clone(true) : bron, buiten = new THREE.Group(); buiten.add(binnen); binnen.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(binnen); const m = bb.getSize(V(0, 0, 0)), s = h ? h / m.y : b / Math.max(m.x, m.z); binnen.scale.multiplyScalar(s); binnen.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(binnen); const c = bb.getCenter(V(0, 0, 0)); binnen.position.sub(V(c.x, bb.min.y, c.z));
    buiten.position.set(x, y, z); buiten.rotation.y = yaw; ouder.add(schaduw(buiten)); return buiten; };
  const kleed = (kleur, n = 128, teken) => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.fillStyle = kleur; x.fillRect(0, 0, n, n); teken?.(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  /** Een meubel is hard (Bob 5-12: niet door meubels lopen): een rechthoek in de assen van de toren (die staat zonder draaiing in het domein). */
  const hard = (x0, z0, x1, z1) => dom.blokken.push([kamer.position.x + x0, kamer.position.z + z0, kamer.position.x + x1, kamer.position.z + z1, 0.05]);
  const E = T.ENTREE, D_ = T.DEUR;   // de entree (x0 = de buitenkant van de westmuur van de toren) en de voordeur

  // ---------- de entree (Bob 5-12): direct rechts de schemerlamp, links de tv, rechts het houten bankje ----------
  const lamp = plaats(lampG.scene, { h: 1.62, x: E.x1 - 0.35, z: E.z1 - 0.35 });   // in de hoek rechts naast de deur
  { // franjes onder de kap (Bobs video: een crème kap met een rand van bolletjes)
    const bb = new THREE.Box3().setFromObject(lamp), top = bb.max.y, k = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#d9c28f", roughness: 0.8 }); let r = 0.2;
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.004), m); f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.y = -a; k.add(f); }
    k.position.set(lamp.position.x, top - 0.27, lamp.position.z); kamer.add(k);
    const licht = new THREE.PointLight("#ffd39a", 2.2, 5, 1.5); licht.position.set(lamp.position.x, top - 0.15, lamp.position.z); kamer.add(licht); }
  hard(E.x1 - 0.6, E.z1 - 0.6, E.x1, E.z1 - 0.1);
  const kast = plaats(kastG.scene, { b: 0.75, x: E.x0 + 0.23, z: 0.7, yaw: Math.PI / 2, kloon: true });   // het kastje met de tv tegen de toren (de planken), links als je binnenkomt
  const tv = plaats(tvG.scene, { b: 0.8, x: E.x0 + 0.24, y: new THREE.Box3().setFromObject(kast).max.y - kamer.position.y, z: 0.7, yaw: Math.PI });
  hard(E.x0, 0.32, E.x0 + 0.45, 1.08);
  const bankje = plaats(bankjeG.scene, { b: 1.15, x: E.x1 - 0.22, z: 0.4, yaw: -Math.PI / 2 });   // het houten bankje voor twee tegen de westmuur, rechts
  hard(E.x1 - 0.45, -0.18, E.x1, 0.98);
  { const g = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.08), new THREE.MeshStandardMaterial({ color: "#6a2c6e", roughness: 0.95 })); g.position.set(D_.x + D_.b / 2 + 0.13, y0 + 1.15, E.z1 - 0.05); kamer.add(g);   // een paars gordijn bij de deur, opzij geschoven
    const roe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, D_.b + 0.5, 8), new THREE.MeshStandardMaterial({ color: "#2b2622", metalness: 0.6, roughness: 0.4 })); roe.rotation.z = Math.PI / 2; roe.position.set(D_.x + 0.1, y0 + 2.32, E.z1 - 0.06); kamer.add(roe); }

  // ---------- de kamer in de toren ----------
  plaats(bankG.scene, { b: 2.05, x: -bi + 0.48, z: 0.35, yaw: Math.PI / 2 });   // de bruine leren bank langs de oostmuur
  hard(-bi, -0.68, -bi + 0.95, 1.38);
  { // een gebloemde plaid over de rugleuning (rood-roze bloemen, zoals op de video)
    const t = kleed("#3d5a3a", 128, (x, n) => { for (let i = 0; i < 60; i++) { x.fillStyle = ["#c8455a", "#e88a9a", "#d9b36c", "#8d2f3c"][i % 4]; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 4 + Math.random() * 7, 0, 6.3); x.fill(); } }); t.repeat.set(2, 1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); p.position.set(-bi + 0.17, y0 + 0.8, 0.35); p.rotation.set(0, Math.PI / 2, -0.2); kamer.add(p); }
  { // de fauteuil met koeienhuid in ruiten (bruin, beige, wit), onder de trap (video's)
    const f = plaats(fauteuilG.scene, { b: 0.9, x: 0.2, z: -0.55, yaw: -0.25, kloon: true });
    const t = kleed("#efe9df", 128, (x, n) => { const s = n / 4; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { x.fillStyle = ["#5a3a24", "#b88d62", "#efe9df", "#7d5236"][(i + j * 2 + 8) % 4]; x.beginPath(); x.moveTo(i * s + s / 2, j * s); x.lineTo(i * s + s, j * s + s / 2); x.lineTo(i * s + s / 2, j * s + s); x.lineTo(i * s, j * s + s / 2); x.fill(); } }); t.repeat.set(3, 3);
    f.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); }); }
  hard(-0.22, -0.97, 0.62, -0.13);
  { const r = plaats(fauteuilG.scene, { b: 0.85, x: 0.85, z: 0.8, yaw: -Math.PI / 2 - 0.5, kloon: true });   // de rode fauteuil, met zicht op de bank
    r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color("#c0392b"); } }); }
  hard(0.45, 0.4, 1.25, 1.2);
  plaats(kleedG.scene, { b: 2.5, x: -0.35, z: 0.3, yaw: Math.PI / 2 });   // het rode Perzische kleed
  // hengels tegen de westmuur, naast de doorgang
  for (const [z, schuin] of [[0.95, 0.16], [1.1, 0.11], [1.25, 0.19]]) { const g = new THREE.Group(); g.position.set(bi - 0.37, y0, z); g.rotation.y = Math.PI / 2; const h = hengelG.scene.clone(true); h.scale.setScalar(2.4 / 3.3); h.rotation.x = -Math.PI / 2 + schuin; h.position.z = -2.4 * Math.sin(schuin); g.add(h); kamer.add(schaduw(g)); }   // het model ligt langs z, de voet op 0: rechtop, met de top tegen de muur
  // ---------- aan de muren: Klimt, oude prenten ----------
  const schilderij = (n, b, h, x, y, z, ry, lijst = "#b08d3c", ouder = kamer) => { const t = new THREE.TextureLoader().load(`assets/binnen/kunst-${n}.jpg?v=${window.VERSIE ?? ""}`); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(b + 0.08, h + 0.08, 0.03), new THREE.MeshStandardMaterial({ color: lijst, metalness: 0.6, roughness: 0.4 })));
    const doek = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); doek.position.z = 0.017; g.add(doek); g.position.set(x, y, z); g.rotation.y = ry; ouder.add(g); };
  schilderij("kus", 0.72, 0.72, -0.3, y0 + 1.7, T.TRAP.z1 + 0.02, 0);   // (Bob 4-12) op de planken onder de trap, zoals op de video
  schilderij("millet", 0.5, 0.37, -bi + 0.03, y0 + 1.75, -0.05, Math.PI / 2, "#6b4a2e"); schilderij("jongkind", 0.5, 0.37, -bi + 0.03, y0 + 1.75, 0.85, Math.PI / 2, "#6b4a2e");
  schilderij("reiger", 0.42, 0.24, -1.4, y0 + 1.6, bi - 0.03, Math.PI, "#3a2a1c");
  schilderij("jongkind", 0.7, 0.52, E.x1 - 0.02, y0 + 1.65, 0.4, -Math.PI / 2);   // een schilderij in een gouden lijst boven het bankje (video duiventil-kamer)

  // ---------- de plafondventilator: lange donkere houten bladen aan een stang, en zijn lamp ----------
  const fan = plaats(fanG.scene, { b: 1.35, x: -0.3, y: 2.92, z: 0.05 });
  kamer.updateMatrixWorld(true);   // eerst echt ophangen, dan meten (anders zaten de bladen voor de grap 3 m te laag)
  let bladen = null; { let best = 0; fan.traverse((o) => { if (!o.isMesh) return; const s = new THREE.Box3().setFromObject(o).getSize(V(0, 0, 0)); if (s.x * s.z > best) { best = s.x * s.z; bladen = o; } }); }
  const draai = new THREE.Group(); if (bladen) { const c = new THREE.Box3().setFromObject(bladen).getCenter(V(0, 0, 0)); kamer.worldToLocal(c); draai.position.copy(c); kamer.add(draai); draai.attach(bladen); }
  const top = new THREE.Box3().setFromObject(fan).max.y - kamer.position.y, stang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, T.HV - 0.1 - top, 8), new THREE.MeshStandardMaterial({ color: "#3b2f27", metalness: 0.6, roughness: 0.4 }));
  stang.position.set(-0.3, (top + T.HV - 0.1) / 2, 0.05); kamer.add(stang);
  const fanLicht = new THREE.PointLight("#ffe2b0", 3, 7, 1.4); fanLicht.position.set(-0.3, 2.7, 0.05); kamer.add(fanLicht);
  const F = { toeren: 6.5, aan: true };

  // ---------- het gangetje achter de duiventil (Bob 5-12; video duiventil-beneden 8-10 s, rondgang 53-60 s): tegenover de ramen de spiegel met een
  // wit plankje en haakjes eronder en een smeedijzeren kandelaar met een roze kaars; in de inham achter de trap de smeedijzeren kapstok ----------
  { const D = dom.groep, DT = dom.duiventil, y = DT.y, G = DT.gang, P = (bron, o) => plaats(bron, { ...o, y: o.y ?? y, ouder: D });
    const kleur = (o, k) => o.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color(k); c.material.map = null; } });
    const z = G.z1 - 0.02, xs = 6.05;
    P(GBM.spiegel.scene, { h: 0.8, x: xs, y: y + 1.3, z, yaw: Math.PI }); const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: "#f3f0e8" })); pl.position.set(xs, y + 1.18, z - 0.08); D.add(pl);
    kleur(P(GBM.kapstok.scene, { b: 0.8, x: xs, y: y + 1.0, z: z - 0.03, yaw: Math.PI, kloon: true }), "#f3f0e8");
    const kaars = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), new THREE.MeshStandardMaterial({ color: "#e88fb2" })); kaars.position.set(xs - 0.62, y + 1.95, z - 0.07); D.add(kaars);
    const houder = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: "#1f1d1b" })); houder.position.set(xs - 0.62, y + 1.84, z - 0.05); houder.rotation.set(0, 0, Math.PI); D.add(houder);
    const k = P(GBM.kapstok.scene, { b: 0.9, x: G.x0 + 0.04, y: y + 1.7, z: (G.z0 + G.z1) / 2, yaw: Math.PI / 2, kloon: true }); kleur(k, "#1f1d1b");
    const lat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.95), new THREE.MeshStandardMaterial({ color: "#1f1d1b", roughness: 0.6 })); lat.position.set(G.x0 + 0.02, y + 1.72, (G.z0 + G.z1) / 2); D.add(lat); }

  // ---------- (Bob 6-12, stap 2) de keuken, de keukentafel en de slaapkamer erachter: src/keuken.js ----------
  const keuken = await (await import("./keuken.js")).maakKeuken({ dom, laad, plaats, schilderij });
  // de afstandsbediening van de tv op het kastje (Bob 5-12)
  { const ab = await laad("binnen/afstandsbediening.glb"); keuken.meubels.afstandsbediening = plaats(ab.scene, { b: 0.213, x: E.x0 + 0.3, y: new THREE.Box3().setFromObject(kast).max.y - kamer.position.y, z: 1.0, yaw: 0.35 }); }

  // ---------- gîte A: het gastenhuis (Bob 2-12, de rondgang van april 2023, 1-20; de muren in src/domein.js, GA) ----------
  { const D = dom.groep, G = dom.giteA, yv = G.yv, H = G.H, P = (bron, o) => plaats(bron, { ...o, y: o.y ?? yv, ouder: D });
    const M = (k, o = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.6, ...o });
    const box = (x, y, z, b, h, d, m, ouder = D) => { const q = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; ouder.add(q); return q; };
    const doek = (teken, w = 256, h = 256, rep = [1, 1]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; teken(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t; };
    // de woonkamer: de zwarte leren bank met een kleurig kussen, de tv op een lage kast van licht hout met mintgroene laden, een glazen salontafel, een geel kleed
    P(GAM["bank-zwart"].scene, { b: 2.2, x: 29.4, z: 0.6, yaw: Math.PI / 2 });
    { const hout = M("#d8c3a0", { roughness: 0.7 }), mint = M("#a6d8c4"); box(32.45, yv + 0.25, 0.6, 0.42, 0.5, 1.8, hout); for (const z of [0.15, 1.05]) box(32.23, yv + 0.2, z, 0.02, 0.3, 0.84, mint); box(32.45, yv + 0.51, 0.6, 0.44, 0.03, 1.82, hout);
      const tv = plaats(tvG.scene, { b: 1.1, x: 32.45, y: yv + 0.53, z: 0.6, yaw: Math.PI, kloon: true, ouder: D }); }   /* (Bob 18-12) het scherm naar de bank (stond met de zijkant naar de kamer) */
    { const kleed = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), M("#e2b437", { roughness: 0.95 })); kleed.rotation.x = -Math.PI / 2; kleed.position.set(31.0, yv + 0.006, 0.6); kleed.receiveShadow = true; D.add(kleed);
      const glas = M("#cfe3e6", { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45 }), stang = M("#a9adb0", { metalness: 0.8, roughness: 0.3 }); box(31.0, yv + 0.4, 0.6, 0.55, 0.02, 1.1, glas); box(31.0, yv + 0.12, 0.6, 0.5, 0.02, 1.05, stang); for (const [dx, dz] of [[-0.25, -0.52], [0.25, -0.52], [-0.25, 0.52], [0.25, 0.52]]) box(31.0 + dx, yv + 0.2, 0.6 + dz, 0.025, 0.4, 0.025, stang); }
    P(GAM.radiator.scene, { b: 0.9, x: 31.0, y: yv + 0.12, z: 2.13, yaw: Math.PI });
    // een ingelijste zwart-wit foto naast de doorgang
    schilderij("jongkind-zw", 0.55, 0.42, 27.27, yv + 1.6, -0.55, Math.PI / 2, "#1d1d1d", D);
    // de eethoek: tafel van licht hout, oranje kuipstoelen, een open kast met groen servies, een hanglamp
    { const t = P(GAM.eettafel.scene, { b: 1.6, x: 25.0, z: 0.9 }); t.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color.multiplyScalar(1.25); } });   /* licht hout */
      const oranje = (o) => { let kuip = null, maxV = 0; o.traverse((c) => { if (!c.isMesh) return; const z = new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3()), v = z.x * z.y * z.z; if (v > maxV) { maxV = v; kuip = c; } }); if (kuip) { kuip.material = kuip.material.clone(); kuip.material.color = new THREE.Color("#ff7a3d"); } };   // de grootste mesh is de kuip (één materiaal met één textuur voor alles); de houten poten blijven
      for (const [x, z, ry] of [[24.45, 0.25, 0], [25.55, 0.25, 0], [24.45, 1.55, Math.PI], [25.55, 1.55, Math.PI]]) oranje(P(GAM.kuipstoel.scene, { h: 0.82, x, z, yaw: ry, kloon: true }));
      const lamp = new THREE.Group(); { const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 6), M("#222")); sn.position.y = -0.45; lamp.add(sn); }
      const kap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 24, 1, true), M("#2c2c2c", { side: THREE.DoubleSide })); kap.position.y = -0.95; lamp.add(kap); lamp.position.set(25.0, yv + H, 0.9); D.add(lamp);
      const kast = M("#d8c3a0", { roughness: 0.7 }), groen = M("#4f8a5b", { roughness: 0.3 }); box(22.2, yv + 0.9, 0.9, 0.36, 1.8, 0.02, kast).position.z = 0.4; box(22.2, yv + 0.9, 1.4, 0.36, 1.8, 0.02, kast);
      for (const hh of [0.02, 0.45, 0.9, 1.35, 1.78]) box(22.2, yv + hh, 0.9, 0.36, 0.03, 1.0, kast);
      for (const hh of [0.47, 0.92, 1.37]) for (let i = 0; i < 4; i++) { const b_ = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.06 + (i % 2) * 0.05, 16), groen); b_.position.set(22.2, yv + hh + 0.05, 0.55 + i * 0.23); D.add(b_); } }
    // de keukenhoek: de zwarte houtkachel in een nis van wit gestucte baksteen met rode streepjes, een houten balk erboven, rode tegels, een rode pedaalemmer;
    // ernaast het aanrecht met blauwe Portugese tegels, een inductieplaat, een oven en een rvs afzuigkap
    { const steen = M("#ffffff", { roughness: 0.95, map: doek((x, w, h) => { x.fillStyle = "#f1ece2"; x.fillRect(0, 0, w, h); x.fillStyle = "#b5523a"; for (let j = 0; j < 8; j++) for (let i = 0; i < 2; i++) { const xx = i * 128 + (j % 2) * 64 + ((i * 7 + j * 13) % 15); x.fillRect(xx, j * 32 + 12, 70 + ((i + j) % 3) * 10, 7); } }, 256, 256, [1, 1.5]) });   // rode streepjes: de voegen van gewitte baksteen
      const nx0 = 22.0, nx1 = 23.65, nz = -3.6, diep = 0.75; box((nx0 + nx1) / 2, yv + 1.2, nz + 0.005, nx1 - nx0, 2.4, 0.01, steen); for (const x of [nx0 + 0.05, nx1]) box(x, yv + 1.2, nz + diep / 2, 0.1, 2.4, diep, steen);
      box((nx0 + nx1) / 2, yv + 1.55, nz + diep - 0.05, nx1 - nx0 + 0.1, 0.2, 0.24, M("#8a5a3a", { roughness: 0.9 }));
      box((nx0 + nx1) / 2, yv + 0.03, nz + diep / 2, nx1 - nx0 - 0.15, 0.06, diep, M("#9b3a2a", { roughness: 0.8 }));
      P(GAM.kachel.scene, { h: 0.9, x: 23.0, y: yv + 0.06, z: -3.2 });
      const pijp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, H - 0.95, 16), M("#2a2a2a", { metalness: 0.5, roughness: 0.5 })); pijp.position.set(23.0, yv + 0.95 + (H - 0.95) / 2, -3.3); D.add(pijp);
      P(GAM.pedaalemmer.scene, { h: 0.5, x: 22.38, y: yv + 0.06, z: -3.3 }).traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#c8221d"); c.material.map = null; } });
      const wit = M("#f2f2ef", { roughness: 0.4 }), blad = M("#3b3b3b", { roughness: 0.5 }); box(24.85, yv + 0.44, -3.28, 2.3, 0.88, 0.6, wit); box(24.85, yv + 0.9, -3.27, 2.34, 0.04, 0.64, blad);
      box(24.4, yv + 0.45, -2.975, 0.58, 0.56, 0.02, M("#141414", { roughness: 0.2, metalness: 0.4 })); box(24.4, yv + 0.925, -3.25, 0.58, 0.01, 0.5, M("#0d0d0d", { roughness: 0.1 }));
      const port = M("#ffffff", { roughness: 0.3, map: doek((x, w) => { const s_ = w / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.save(); x.translate(i * s_, j * s_); x.fillStyle = "#f4f1e8"; x.fillRect(0, 0, s_, s_); x.strokeStyle = "#2a5d9a"; x.fillStyle = "#2a5d9a"; x.lineWidth = 3;
        x.beginPath(); x.arc(s_ / 2, s_ / 2, s_ * 0.28, 0, 6.3); x.stroke(); for (let k = 0; k < 4; k++) { x.beginPath(); x.arc((k % 2) * s_, (k >> 1) * s_, s_ * 0.22, 0, 6.3); x.fill(); } x.beginPath(); x.arc(s_ / 2, s_ / 2, s_ * 0.1, 0, 6.3); x.fillStyle = "#e0a93a"; x.fill(); x.strokeStyle = "#cfd6dd"; x.lineWidth = 1; x.strokeRect(0, 0, s_, s_); x.restore(); } }, 256, 256, [4, 1.1]) });
      box(24.85, yv + 1.24, -3.59, 2.3, 0.64, 0.01, port);
      P(GAM.afzuigkap.scene, { b: 0.6, x: 24.4, y: yv + 1.6, z: -3.33 }); }
  }

  // ---------- de grap (Bob 1-12): Wim loopt binnen met zijn hengel rechtop en breekt de top op de draaiende ventilator ----------
  // Ben je even binnen (5 s), dan komt Wim door de deur, de hengel omhoog in zijn rechterhand; waar de hengel door het vlak van de
  // bladen gaat, breekt hij af: een knap, het topje vliegt weg en ligt op de vloer. Wim schrikt, kijkt boos omhoog en loopt weer naar buiten.
  const ROEDE = 2.6, roede = new THREE.Group(), stok = hengelG.scene.clone(true); stok.rotation.x = -Math.PI / 2; stok.scale.setScalar(ROEDE / 3.3); roede.add(schaduw(stok)); roede.visible = false; scene.add(roede);
  const topMat = new THREE.MeshStandardMaterial({ color: "#1b1c1e", roughness: 0.4 }), stukken = [];
  const G = { fase: null, t: 0, binnenT: 0, rust: 8, w: null };
  const wereldIn = (x, z) => kamer.localToWorld(V(x, y0, z)), DEUR = T.DEUR;
  // (Bob 5-12) de route van Wim: door de voordeur in het lage deel de entree in, en door de doorgang in de westmuur de kamer in
  const route = () => [wereldIn(DEUR.x, bi - 0.3), wereldIn(DEUR.x, (T.DOORGANG.z0 + T.DOORGANG.z1) / 2), wereldIn(bi - 0.6, (T.DOORGANG.z0 + T.DOORGANG.z1) / 2)];
  const loopNaar = (w, doel, dt, v = 1.1) => { const p = w.g.position, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.08) return true; const s_ = Math.min(l, v * dt); p.x += (dx / l) * s_; p.z += (dz / l) * s_; let d = kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 8); return false; };
  const zetY = (w) => { const l = kamer.worldToLocal(w.g.position.clone()); w.g.position.y = Math.abs(l.x) < bi + 0.2 && Math.abs(l.z) < bi + 0.35 ? kamer.localToWorld(V(0, y0, 0)).y : W.vloer(w.g.position.x, w.g.position.z); };
  function houdRoede(w, op = 1) { w.g.updateMatrixWorld(true); const hand = w.m.plek("DEF-handR", V()), f = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), dir = V(0, 1, 0).multiplyScalar(op).addScaledVector(f, 0.28).normalize();
    roede.position.copy(hand); roede.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return { hand, dir }; }
  function stapGrap(dt) {
    const sp = speler(); if (!sp?.g) return; const ls = kamer.worldToLocal(sp.g.position.clone()), binnen = Math.abs(ls.x) < bi && Math.abs(ls.z) < bi && ls.y < T.HV - 0.5;
    if (!G.fase) { G.rust -= dt; G.binnenT = binnen ? G.binnenT + dt : 0; if (G.binnenT < 5 || G.rust > 0 || !F.aan) return;
      const w = wim(); if (!w || w === sp || w.extern || w.weg || !w.g.visible || w.helpt) { G.rust = 20; return; }
      G.w = w; w.helpt = true; w.volgt = false; w.zit = false; w.g.position.copy(wereldIn(DEUR.x, bi + 1.6)); w.g.rotation.set(0, Math.atan2(-Math.sin(dom.yaw + Math.PI), 1) * 0 + dom.yaw + Math.PI, 0); w.m.zet("lopen", 1, 0);
      roede.visible = true; roede.scale.set(1, 1, 1); G.fase = "in"; G.t = 0; G.doel = wereldIn(-0.3 + 0.25, 0.05 + 0.75); G.i = 0; return; }
    const w = G.w; G.t += dt; zetY(w);
    if (G.fase === "in") { const R = route(); if (G.i < R.length) { if (loopNaar(w, R[G.i], dt)) G.i++; } else loopNaar(w, G.doel, dt, 0.9);
      const { hand, dir } = houdRoede(w); const c = draai.getWorldPosition(V()); if (dir.y > 0.05) { const t = (c.y - hand.y) / dir.y, P = hand.clone().addScaledVector(dir, t); const af = afstandXZ(P, c); if (!G.dbg || af < G.dbg.af) G.dbg = { af: +af.toFixed(2), t: +t.toFixed(2), handY: +(hand.y - c.y).toFixed(2), w: kamer.worldToLocal(w.g.position.clone()).toArray().map((v) => +v.toFixed(2)) };
        if (t > 0 && t < ROEDE && afstandXZ(P, c) < 0.67) {   // de bladen raken de hengel: knap
          geluid.speel("knap", { gain: 1 }); geluid.speel("klap", { gain: 0.7, rate: 1.7 }); roede.scale.y = t / ROEDE;
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, ROEDE - t, 6), topMat); st.position.copy(P).addScaledVector(dir, (ROEDE - t) / 2); st.quaternion.copy(roede.quaternion); scene.add(st);
          const raak = V(P.z - c.z, 0, -(P.x - c.x)).normalize(); stukken.push({ m: st, v: raak.multiplyScalar(4.5).add(V(0, 1.2, 0)), w: V(Math.random() * 9, Math.random() * 4, Math.random() * 9), ligt: false, t: 0 });
          G.fase = "knap"; G.t = 0; w.m.zet("schrik", 1.2, 0); } }
      if (G.t > 14) { G.fase = "uit"; G.t = 0; } return; }
    if (G.fase === "knap") { houdRoede(w, 1); if (G.t > 1.2 && !G.boos) { G.boos = true; w.m.zet("boos", 1, 0); const k = camera ? afstandXZ(camera.position, w.g.position) : 0; geluid.speel("wim-niet-leuk", { gain: Math.max(0.3, 1 - k / 30) }); }   /* (Bob 1-12) Wims echte zin uit de video */ if (G.t > 4) { G.fase = "uit"; G.t = 0; G.binnen = true; w.m.zet("lopen"); } return; }
    if (G.fase === "uit") { houdRoede(w, 0.85); const R = [...route().reverse(), wereldIn(DEUR.x, bi + 1.8)]; G.j ??= 0; if (loopNaar(w, R[Math.min(G.j, R.length - 1)], dt) && ++G.j >= R.length) { roede.visible = false; w.helpt = false; G.w = null; G.fase = null; G.boos = false; G.j = null; G.rust = 180; w.terug?.(); } }
  }
  function stapStukken(dt) { for (const s_ of stukken) { if (s_.ligt) { if ((s_.t += dt) > 90) { s_.m.removeFromParent(); s_.weg = true; } continue; } s_.v.y -= 9.8 * dt; s_.m.position.addScaledVector(s_.v, dt); s_.m.rotation.x += s_.w.x * dt; s_.m.rotation.y += s_.w.y * dt; s_.m.rotation.z += s_.w.z * dt;
      const l = kamer.worldToLocal(s_.m.position.clone()); if (Math.abs(l.x) > bi - 0.1) { s_.v.x *= -0.4; s_.v.z *= -0.4; } if (Math.abs(l.z) > bi - 0.1) { s_.v.x *= -0.4; s_.v.z *= -0.4; }
      const vloer = kamer.localToWorld(V(0, y0 + 0.01, 0)).y; if (s_.m.position.y < vloer) { s_.m.position.y = vloer; s_.m.rotation.set(Math.PI / 2, Math.random() * 6, 0); s_.ligt = true; geluid.speel("fles-neer", { gain: 0.25, rate: 2.2 }); } }
    for (let i = stukken.length - 1; i >= 0; i--) if (stukken[i].weg) stukken.splice(i, 1); }

  return {
    fan: draai, F, G, stukken, meubels: { lamp, kast, tv, bankje }, keuken,   /* (voor de test, Bob 5-12; de keuken Bob 6-12) */
    /** (voor de test) de grap nu */ __grap() { G.rust = 0; G.binnenT = 99; },
    /** (Bob 5-12: "waarom breekt Wims hengel, maar kan de mijne door de ventilator?") Gaat een hengel van p0 (kolf) naar p1 (top) door de draaiende
     *  bladen? Dan knapt hij daar: knap, het topje vliegt weg en valt op de vloer (zoals bij Wim). Geeft { t } (0..1, waar langs de hengel) of null. */
    raakFan(p0, p1) { if (!F.aan) return null; const c = draai.getWorldPosition(V(0, 0, 0)), dy = p1.y - p0.y; if (Math.abs(dy) < 1e-3) return null;
      const t = (c.y - p0.y) / dy; if (t <= 0.05 || t >= 1) return null; const P = p0.clone().lerp(p1, t); if (afstandXZ(P, c) >= 0.67) return null;
      geluid.speel("knap", { gain: 1 }); geluid.speel("klap", { gain: 0.7, rate: 1.7 });
      const dir = p1.clone().sub(p0).normalize(), L = p0.distanceTo(p1) * (1 - t), st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, L, 6), topMat);
      st.position.copy(P).addScaledVector(dir, L / 2); st.quaternion.setFromUnitVectors(V(0, 1, 0), dir); scene.add(st);
      const raak = V(P.z - c.z, 0, -(P.x - c.x)).normalize(); stukken.push({ m: st, v: raak.multiplyScalar(4.5).add(V(0, 1.2, 0)), w: V(Math.random() * 9, Math.random() * 4, Math.random() * 9), ligt: false, t: 0 });
      return { t }; },
    /** Waar de bladen draaien (wereld) en hoe groot: voor de grap met Wims hengel. */
    fanPlek() { return draai.getWorldPosition(V(0, 0, 0)); }, fanStraal: 0.67,
    stap(dt) { if (F.aan) draai.rotation.y += dt * F.toeren; stapGrap(dt); stapStukken(dt); },
  };
}
