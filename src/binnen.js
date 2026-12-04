// De duiventil van binnen (Bob 1-12, zijn video's van de kamer en de rondgang van april 2023, tools/binnen/kamers.md): wanden van
// brede gewitte planken, beige tegels, een plafondventilator met lange donkere houten bladen, een bruine leren bank, een fauteuil met
// koeienhuid in ruiten en een rode, een schemerlamp met een crème franjekap, een rood Perzisch kleed, de tv op een kastje, een houten
// bankje voor twee, hengels tegen de wand, Klimts "De kus" en oude prenten, een paars gordijn bij de deur.
// Modellen (Sketchfab, CC BY 4.0; zie assets/bronnen.json): "Ceiling Fan" (lucaboechat), "Vintage Living Room Furniture Pack"
// (RenendStudio), "Fancy Persian Carpet" (zzzhya), "1800s Simple Wooden Benches" (Mad_Lobster_Workshop), "Flat Screen Television"
// (hippostance). Schilderijen: Wikimedia Commons, publiek domein. De muren, de trap en de vloeren zelf staan in src/domein.js.
import * as THREE from "three";
import { V, kortsteHoek, afstandXZ } from "./wiskunde.js";


export async function maakBinnen({ scene, dom, W, laad, geluid, camera = null, wim = () => null, speler = () => null }) {
  const T = dom.torenBinnen, kamer = T.groep, y0 = T.y0, bi = T.bi;
  const [bankG, fauteuilG, lampG, kastG, bankjeG, fanG, kleedG, tvG, hengelG] = await Promise.all(["bank", "fauteuil", "schemerlamp", "kastje", "bankje", "ventilator", "kleed", "tv"].map((n) => laad(`binnen/${n}.glb`)).concat([laad("hengels/hengel.glb")]));
  const GAM = Object.fromEntries(await Promise.all(["bank-zwart", "kachel", "kuipstoel", "eettafel", "pedaalemmer", "radiator", "afzuigkap"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // gîte A (Bob 2-12)
  const GBM = Object.fromEntries(await Promise.all(["keuken", "toilet", "wastafel", "bed", "kast", "kapstok", "spiegel", "klok", "stoel", "commode"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // gîte B (Bob 1-12)
  const schaduw = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  /** Een model op maat (b: de grootste maat in het vlak, h: de hoogte) met de onderkant op y en het midden op (x, z), in de kamer. */
  const plaats = (bron, { b = null, h = null, x = 0, y = y0, z = 0, yaw = 0, kloon = false, ouder = kamer }) => {
    const binnen = kloon ? bron.clone(true) : bron, buiten = new THREE.Group(); buiten.add(binnen); binnen.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(binnen); const m = bb.getSize(V(0, 0, 0)), s = h ? h / m.y : b / Math.max(m.x, m.z); binnen.scale.multiplyScalar(s); binnen.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(binnen); const c = bb.getCenter(V(0, 0, 0)); binnen.position.sub(V(c.x, bb.min.y, c.z));
    buiten.position.set(x, y, z); buiten.rotation.y = yaw; ouder.add(schaduw(buiten)); return buiten; };
  const kleed = (kleur, n = 128, teken) => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.fillStyle = kleur; x.fillRect(0, 0, n, n); teken?.(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ---------- de meubels (in de assen van de toren: +x naar het westen, +z naar de rivier; de trap staat langs de westmuur) ----------
  plaats(bankG.scene, { b: 2.05, x: -bi + 0.48, z: -0.05, yaw: Math.PI / 2 });   // de bruine leren bank langs de oostmuur
  { // een gebloemde plaid over de rugleuning (rood-roze bloemen, zoals op de video)
    const t = kleed("#3d5a3a", 128, (x, n) => { for (let i = 0; i < 60; i++) { x.fillStyle = ["#c8455a", "#e88a9a", "#d9b36c", "#8d2f3c"][i % 4]; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 4 + Math.random() * 7, 0, 6.3); x.fill(); } }); t.repeat.set(2, 1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); p.position.set(-bi + 0.17, y0 + 0.8, -0.05); p.rotation.set(0, Math.PI / 2, -0.2); kamer.add(p); }
  { // de fauteuil met koeienhuid in ruiten (bruin, beige, wit)
    const f = plaats(fauteuilG.scene, { b: 0.9, x: 0.55, z: 0.35, yaw: -Math.PI / 2 - 0.35, kloon: true });
    const t = kleed("#efe9df", 128, (x, n) => { const s = n / 4; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { x.fillStyle = ["#5a3a24", "#b88d62", "#efe9df", "#7d5236"][(i + j * 2 + 8) % 4]; x.beginPath(); x.moveTo(i * s + s / 2, j * s); x.lineTo(i * s + s, j * s + s / 2); x.lineTo(i * s + s / 2, j * s + s); x.lineTo(i * s, j * s + s / 2); x.fill(); } }); t.repeat.set(3, 3);
    f.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); }); }
  { const r = plaats(fauteuilG.scene, { b: 0.85, x: 0.45, z: -1.2, yaw: -Math.PI / 2 + 0.4, kloon: true });   // de rode fauteuil bij de tv
    r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color("#c0392b"); } }); }
  const lamp = plaats(lampG.scene, { h: 1.62, x: -bi + 0.35, z: -bi + 0.55 });   // de schemerlamp in de hoek achter de bank (voor in de oostmuur zit de deur naar het woonhuis, Bob 1-12)
  { // franjes onder de kap (Bobs video: een crème kap met een rand van bolletjes)
    const bb = new THREE.Box3().setFromObject(lamp), top = bb.max.y, k = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#d9c28f", roughness: 0.8 }); let r = 0.2;
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.004), m); f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.y = -a; k.add(f); }
    k.position.set(lamp.position.x, top - 0.27, lamp.position.z); kamer.add(k);
    const licht = new THREE.PointLight("#ffd39a", 2.2, 5, 1.5); licht.position.set(lamp.position.x, top - 0.15, lamp.position.z); kamer.add(licht); }
  const kast = plaats(kastG.scene, { b: 1.0, x: -0.35, z: -bi + 0.44 });   // het kastje met de tv tegen de achtermuur
  plaats(tvG.scene, { b: 0.95, x: -0.35, y: new THREE.Box3().setFromObject(kast).max.y - kamer.position.y, z: -bi + 0.41, yaw: Math.PI / 2 });
  plaats(kleedG.scene, { b: 2.5, x: -0.4, z: 0.05, yaw: Math.PI / 2 });   // het rode Perzische kleed
  plaats(bankjeG.scene, { b: 1.15, x: 0.72, z: bi - 0.22, yaw: Math.PI });   // het houten bankje voor twee, tussen de deur en de trap
  // hengels tegen de wand (in de hoek achter de bank)
  for (const [x, schuin] of [[-1.28, 0.16], [-1.1, 0.11], [-0.94, 0.19]]) { const h = hengelG.scene.clone(true); h.scale.setScalar(2.4 / 3.3); h.rotation.x = -Math.PI / 2 - schuin; h.position.set(x, y0, -bi + 0.25 + 2.4 * Math.sin(schuin)); kamer.add(schaduw(h)); }   // het model ligt langs z, de voet op 0: rechtop, met de top tegen de muur
  // ---------- aan de muren: Klimt, oude prenten, een paars gordijn bij de deur ----------
  const schilderij = (n, b, h, x, y, z, ry, lijst = "#b08d3c", ouder = kamer) => { const t = new THREE.TextureLoader().load(`assets/binnen/kunst-${n}.jpg?v=${window.VERSIE ?? ""}`); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(b + 0.08, h + 0.08, 0.03), new THREE.MeshStandardMaterial({ color: lijst, metalness: 0.6, roughness: 0.4 })));
    const doek = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); doek.position.z = 0.017; g.add(doek); g.position.set(x, y, z); g.rotation.y = ry; ouder.add(g); };
  schilderij("kus", 0.72, 0.72, 0.7, y0 + 1.7, -bi + 0.2, 0);
  schilderij("millet", 0.5, 0.37, -bi + 0.03, y0 + 1.75, -0.5, Math.PI / 2, "#6b4a2e"); schilderij("jongkind", 0.5, 0.37, -bi + 0.03, y0 + 1.75, 0.4, Math.PI / 2, "#6b4a2e");
  schilderij("reiger", 0.42, 0.24, -1.25, y0 + 1.6, bi - 0.03, Math.PI, "#3a2a1c");
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.3), new THREE.MeshStandardMaterial({ color: "#6a2c6e", roughness: 0.95, side: THREE.DoubleSide })); g.position.set(T.DEUR.x + T.DEUR.b / 2 + 0.35, y0 + 1.15, bi - 0.06); g.rotation.y = Math.PI; kamer.add(g); }

  // ---------- de plafondventilator: lange donkere houten bladen aan een stang, en zijn lamp ----------
  const fan = plaats(fanG.scene, { b: 1.35, x: -0.3, y: 2.92, z: 0.05 });
  kamer.updateMatrixWorld(true);   // eerst echt ophangen, dan meten (anders zaten de bladen voor de grap 3 m te laag)
  let bladen = null; { let best = 0; fan.traverse((o) => { if (!o.isMesh) return; const s = new THREE.Box3().setFromObject(o).getSize(V(0, 0, 0)); if (s.x * s.z > best) { best = s.x * s.z; bladen = o; } }); }
  const draai = new THREE.Group(); if (bladen) { const c = new THREE.Box3().setFromObject(bladen).getCenter(V(0, 0, 0)); kamer.worldToLocal(c); draai.position.copy(c); kamer.add(draai); draai.attach(bladen); }
  const top = new THREE.Box3().setFromObject(fan).max.y - kamer.position.y, stang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, T.HV - 0.1 - top, 8), new THREE.MeshStandardMaterial({ color: "#3b2f27", metalness: 0.6, roughness: 0.4 }));
  stang.position.set(-0.3, (top + T.HV - 0.1) / 2, 0.05); kamer.add(stang);
  const fanLicht = new THREE.PointLight("#ffe2b0", 3, 7, 1.4); fanLicht.position.set(-0.3, 2.7, 0.05); kamer.add(fanLicht);
  const F = { toeren: 6.5, aan: true };

  // ---------- gîte B: het woonhuis (Bob 1-12, de rondgang van april 2023; de kamers in src/domein.js, GB) ----------
  { const D = dom.groep, G = dom.giteB, yv = G.yv, H = G.H, P = (bron, o) => plaats(bron, { ...o, y: o.y ?? yv, ouder: D });
    const kleur = (o, k, re = null, licht = new THREE.Color(k).getHSL({}).l > 0.6) => o.traverse((c) => { if (c.isMesh && (!re || re.test(c.material.name))) { c.material = c.material.clone(); c.material.color = new THREE.Color(k); if (licht) c.material.map = null; } });   // wit of goud over donker hout bleef donker: dan zonder de houtplaat
    // de keuken: wit, in een L langs de achtermuur en de westmuur, met grijze metrotegels in plaats van het zwarte marmer
    const keuken = P(GBM.keuken.scene, { b: 3.9, x: -6.15, z: -8.35, yaw: Math.PI });
    { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#b9c0c4"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "#eef0f0"; x.lineWidth = 2; for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(0, j * 16); x.lineTo(64, j * 16); x.stroke(); for (let i = 0; i < 2; i++) { const xx = i * 32 + (j % 2) * 16; x.beginPath(); x.moveTo(xx, j * 16); x.lineTo(xx, j * 16 + 16); x.stroke(); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; const metro = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 });
      keuken.traverse((o) => { if (o.isMesh && /Material\.005|Material\.012/.test(o.material.name)) o.material = metro; }); }
    // de gouden zonneklok en een abstract schilderij (Kandinsky, publiek domein) op de oostmuur van de keuken
    { const k = P(GBM.klok.scene, { b: 0.3, x: -8.12, y: yv + 1.75, z: -6.35, yaw: Math.PI / 2 }); const zon = new THREE.Group(), goud = new THREE.MeshStandardMaterial({ color: "#c9a227", metalness: 0.8, roughness: 0.3 });
      for (let i = 0; i < 16; i++) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.025, i % 2 ? 0.14 : 0.2, 4), goud); const a_ = (i / 16) * Math.PI * 2; st.position.set(Math.cos(a_) * (0.18 + (i % 2 ? 0.05 : 0.08)), Math.sin(a_) * (0.18 + (i % 2 ? 0.05 : 0.08)), 0); st.rotation.z = a_ - Math.PI / 2; zon.add(st); }
      zon.position.set(-8.13, yv + 1.9, -6.35); zon.rotation.y = Math.PI / 2; D.add(zon); }
    schilderij("kandinsky", 0.9, 0.62, -8.13, yv + 1.6, -7.35, Math.PI / 2, "#f2f2ee", D);
    // het toilet: de pot tegen de achtermuur, een zwarte wasbak op een houten kastje
    P(GBM.toilet.scene, { h: 0.78, x: -8.9, z: -9.62, yaw: 0 });
    { const w = P(GBM.wastafel.scene, { b: 0.62, x: -9.33, z: -7.6, yaw: Math.PI / 2 }); w.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(o.position.y > 0.6 || /sink|basin/i.test(o.material.name) ? "#1d1e20" : "#8a6a48"); } }); }
    // Wims slaapkamer: houten bed, de donkere antieke kast, de vergulde spiegel, een bureautje met stoel, de gele hanglamp in lagen
    P(GBM.bed.scene, { b: 2.1, x: -7.3, z: -2.15, yaw: Math.PI / 2 });
    P(GBM.kast.scene, { h: 2.0, x: -6.3, z: -3.7, yaw: 0 });
    { const sp = P(GBM.spiegel.scene, { h: 1.1, x: -3.68, y: yv + 1.0, z: -1.2, yaw: -Math.PI / 2 }); kleur(sp, "#c9a227", /frame|wood|Material/i); }
    P(GBM.commode.scene, { b: 1.0, x: -4.7, z: -0.65, yaw: Math.PI }); P(GBM.stoel.scene, { h: 0.95, x: -4.7, z: -1.25, yaw: 0 });
    { const lamp = new THREE.Group(), geel = new THREE.MeshStandardMaterial({ color: "#e6b422", emissive: "#5a3c00", roughness: 0.9, side: THREE.DoubleSide });
      [[0.3, 0.09], [0.24, 0.08], [0.18, 0.07]].forEach(([r, h], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), geel); c.position.y = -0.35 - i * 0.07; lamp.add(c); });
      const snoer = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 6), new THREE.MeshStandardMaterial({ color: "#222" })); snoer.position.y = -0.17; lamp.add(snoer);
      lamp.position.set(-6.0, yv + H, -2.1); D.add(lamp); }
    // de gang: de witte buffetkast met servies, posters
    { const b = P(GBM.kast.scene, { h: 2.0, x: -10.6, z: -5.12, yaw: 0, kloon: true }); kleur(b, "#f4f2ec"); }
    schilderij("millet", 0.6, 0.45, -8.6, yv + 1.6, -5.33, 0, "#2a2a2a", D); schilderij("jongkind", 0.6, 0.44, -2.4, yv + 1.6, -5.33, 0, "#2a2a2a", D);
    // de hal bij de duiventil: de smeedijzeren kapstok
    { const k = P(GBM.kapstok.scene, { b: 1.2, x: -3.5, y: yv + 1.7, z: -2.2, yaw: Math.PI / 2 }); kleur(k, "#1f1d1b"); const plank = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 1.25), new THREE.MeshStandardMaterial({ color: "#1f1d1b", roughness: 0.6 })); plank.position.set(-3.53, yv + 1.72, -2.2); D.add(plank); }   // de smeedijzeren kapstok op een zwarte lat
    // de hal achter: de spiegel met een plankje en haakjes eronder, een kandelaar met een roze kaars
    { P(GBM.spiegel.scene, { h: 0.9, x: -0.9, y: yv + 1.25, z: -12.2, yaw: -Math.PI / 2, kloon: true }); const pl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.9), new THREE.MeshStandardMaterial({ color: "#8a6a48" })); pl.position.set(-0.9, yv + 1.12, -12.2); D.add(pl);
      const kh = P(GBM.kapstok.scene, { b: 0.9, x: -0.86, y: yv + 0.95, z: -12.2, yaw: -Math.PI / 2, kloon: true }); kleur(kh, "#8a6a48");
      const kaars = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), new THREE.MeshStandardMaterial({ color: "#e88fb2" })); kaars.position.set(-0.92, yv + 1.95, -11.45); D.add(kaars);
      const houder = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: "#1f1d1b" })); houder.position.set(-0.86, yv + 1.84, -11.45); houder.rotation.set(0, Math.PI / 2, Math.PI); D.add(houder); }
  }

  // ---------- gîte A: het gastenhuis (Bob 2-12, de rondgang van april 2023, 1-20; de muren in src/domein.js, GA) ----------
  { const D = dom.groep, G = dom.giteA, yv = G.yv, H = G.H, P = (bron, o) => plaats(bron, { ...o, y: o.y ?? yv, ouder: D });
    const M = (k, o = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.6, ...o });
    const box = (x, y, z, b, h, d, m, ouder = D) => { const q = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; ouder.add(q); return q; };
    const doek = (teken, w = 256, h = 256, rep = [1, 1]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; teken(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t; };
    // de woonkamer: de zwarte leren bank met een kleurig kussen, de tv op een lage kast van licht hout met mintgroene laden, een glazen salontafel, een geel kleed
    P(GAM["bank-zwart"].scene, { b: 2.2, x: 29.4, z: 0.6, yaw: Math.PI / 2 });
    { const hout = M("#d8c3a0", { roughness: 0.7 }), mint = M("#a6d8c4"); box(32.45, yv + 0.25, 0.6, 0.42, 0.5, 1.8, hout); for (const z of [0.15, 1.05]) box(32.23, yv + 0.2, z, 0.02, 0.3, 0.84, mint); box(32.45, yv + 0.51, 0.6, 0.44, 0.03, 1.82, hout);
      const tv = plaats(tvG.scene, { b: 1.1, x: 32.45, y: yv + 0.53, z: 0.6, yaw: -Math.PI / 2, kloon: true, ouder: D }); }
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
  const loopNaar = (w, doel, dt, v = 1.1) => { const p = w.g.position, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.08) return true; const s_ = Math.min(l, v * dt); p.x += (dx / l) * s_; p.z += (dz / l) * s_; let d = kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 8); return false; };
  const zetY = (w) => { const l = kamer.worldToLocal(w.g.position.clone()); w.g.position.y = Math.abs(l.x) < bi + 0.2 && Math.abs(l.z) < bi + 0.35 ? kamer.localToWorld(V(0, y0, 0)).y : W.vloer(w.g.position.x, w.g.position.z); };
  function houdRoede(w, op = 1) { w.g.updateMatrixWorld(true); const hand = w.m.plek("DEF-handR", V()), f = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), dir = V(0, 1, 0).multiplyScalar(op).addScaledVector(f, 0.28).normalize();
    roede.position.copy(hand); roede.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return { hand, dir }; }
  function stapGrap(dt) {
    const sp = speler(); if (!sp?.g) return; const ls = kamer.worldToLocal(sp.g.position.clone()), binnen = Math.abs(ls.x) < bi && Math.abs(ls.z) < bi && ls.y < T.HV - 0.5;
    if (!G.fase) { G.rust -= dt; G.binnenT = binnen ? G.binnenT + dt : 0; if (G.binnenT < 5 || G.rust > 0 || !F.aan) return;
      const w = wim(); if (!w || w === sp || w.extern || w.weg || !w.g.visible || w.helpt) { G.rust = 20; return; }
      G.w = w; w.helpt = true; w.volgt = false; w.zit = false; w.g.position.copy(wereldIn(DEUR.x, bi + 1.6)); w.g.rotation.set(0, Math.atan2(-Math.sin(dom.yaw + Math.PI), 1) * 0 + dom.yaw + Math.PI, 0); w.m.zet("lopen", 1, 0);
      roede.visible = true; roede.scale.set(1, 1, 1); G.fase = "in"; G.t = 0; G.doel = wereldIn(-0.3 + 0.25, 0.05 + 0.75); G.door = wereldIn(DEUR.x, bi - 0.3); return; }
    const w = G.w; G.t += dt; zetY(w);
    if (G.fase === "in") { const naarDeur = !G.binnen; if (naarDeur && loopNaar(w, G.door, dt)) G.binnen = true; if (!naarDeur) loopNaar(w, G.doel, dt, 0.9);
      const { hand, dir } = houdRoede(w); const c = draai.getWorldPosition(V()); if (dir.y > 0.05) { const t = (c.y - hand.y) / dir.y, P = hand.clone().addScaledVector(dir, t); const af = afstandXZ(P, c); if (!G.dbg || af < G.dbg.af) G.dbg = { af: +af.toFixed(2), t: +t.toFixed(2), handY: +(hand.y - c.y).toFixed(2), w: kamer.worldToLocal(w.g.position.clone()).toArray().map((v) => +v.toFixed(2)) };
        if (t > 0 && t < ROEDE && afstandXZ(P, c) < 0.67) {   // de bladen raken de hengel: knap
          geluid.speel("knap", { gain: 1 }); geluid.speel("klap", { gain: 0.7, rate: 1.7 }); roede.scale.y = t / ROEDE;
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, ROEDE - t, 6), topMat); st.position.copy(P).addScaledVector(dir, (ROEDE - t) / 2); st.quaternion.copy(roede.quaternion); scene.add(st);
          const raak = V(P.z - c.z, 0, -(P.x - c.x)).normalize(); stukken.push({ m: st, v: raak.multiplyScalar(4.5).add(V(0, 1.2, 0)), w: V(Math.random() * 9, Math.random() * 4, Math.random() * 9), ligt: false, t: 0 });
          G.fase = "knap"; G.t = 0; w.m.zet("schrik", 1.2, 0); } }
      if (G.t > 14) { G.fase = "uit"; G.t = 0; } return; }
    if (G.fase === "knap") { houdRoede(w, 1); if (G.t > 1.2 && !G.boos) { G.boos = true; w.m.zet("boos", 1, 0); const k = camera ? afstandXZ(camera.position, w.g.position) : 0; geluid.speel("wim-niet-leuk", { gain: Math.max(0.3, 1 - k / 30) }); }   /* (Bob 1-12) Wims echte zin uit de video */ if (G.t > 4) { G.fase = "uit"; G.t = 0; G.binnen = true; w.m.zet("lopen"); } return; }
    if (G.fase === "uit") { houdRoede(w, 0.85); const doel = G.binnen ? G.door : wereldIn(DEUR.x, bi + 1.8); if (loopNaar(w, doel, dt)) { if (G.binnen) G.binnen = false; else { roede.visible = false; w.helpt = false; G.w = null; G.fase = null; G.boos = false; G.rust = 180; w.terug?.(); } } }
  }
  function stapStukken(dt) { for (const s_ of stukken) { if (s_.ligt) { if ((s_.t += dt) > 90) { s_.m.removeFromParent(); s_.weg = true; } continue; } s_.v.y -= 9.8 * dt; s_.m.position.addScaledVector(s_.v, dt); s_.m.rotation.x += s_.w.x * dt; s_.m.rotation.y += s_.w.y * dt; s_.m.rotation.z += s_.w.z * dt;
      const l = kamer.worldToLocal(s_.m.position.clone()); if (Math.abs(l.x) > bi - 0.1) { s_.v.x *= -0.4; s_.v.z *= -0.4; } if (Math.abs(l.z) > bi - 0.1) { s_.v.x *= -0.4; s_.v.z *= -0.4; }
      const vloer = kamer.localToWorld(V(0, y0 + 0.01, 0)).y; if (s_.m.position.y < vloer) { s_.m.position.y = vloer; s_.m.rotation.set(Math.PI / 2, Math.random() * 6, 0); s_.ligt = true; geluid.speel("fles-neer", { gain: 0.25, rate: 2.2 }); } }
    for (let i = stukken.length - 1; i >= 0; i--) if (stukken[i].weg) stukken.splice(i, 1); }

  return {
    fan: draai, F, G, stukken,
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
