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
  const GBM = Object.fromEntries(await Promise.all(["toilet", "wastafel", "bed", "kast", "kapstok", "spiegel", "stoel", "commode"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // gîte B (Bob 1-12)
  const GKM = Object.fromEntries(await Promise.all(["koelkast", "koffiezetter", "spoelbak", "waterkoker", "broodrooster", "koekenpan", "zonklok", "broodmand", "flessen", "stoel-wit"].map(async (n) => [n, await laad(`binnen/${n}.glb`)])));   // de keuken (Bob 4-12)
  const schaduw = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  /** Een model op maat (b: de grootste maat in het vlak, h: de hoogte) met de onderkant op y en het midden op (x, z), in de kamer. */
  const plaats = (bron, { b = null, h = null, x = 0, y = y0, z = 0, yaw = 0, kloon = false, ouder = kamer }) => {
    const binnen = kloon ? bron.clone(true) : bron, buiten = new THREE.Group(); buiten.add(binnen); binnen.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(binnen); const m = bb.getSize(V(0, 0, 0)), s = h ? h / m.y : b / Math.max(m.x, m.z); binnen.scale.multiplyScalar(s); binnen.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(binnen); const c = bb.getCenter(V(0, 0, 0)); binnen.position.sub(V(c.x, bb.min.y, c.z));
    buiten.position.set(x, y, z); buiten.rotation.y = yaw; ouder.add(schaduw(buiten)); return buiten; };
  const kleed = (kleur, n = 128, teken) => { const c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.fillStyle = kleur; x.fillRect(0, 0, n, n); teken?.(x, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ---------- de meubels (in de assen van de toren: +x naar het westen, +z naar de rivier; de trap staat langs de westmuur) ----------
  plaats(bankG.scene, { b: 2.05, x: -bi + 0.48, z: 0.35, yaw: Math.PI / 2 });   // de bruine leren bank langs de oostmuur (Bob 4-12: iets naar voren, achter de bank de deur naar het portaal)
  { // een gebloemde plaid over de rugleuning (rood-roze bloemen, zoals op de video)
    const t = kleed("#3d5a3a", 128, (x, n) => { for (let i = 0; i < 60; i++) { x.fillStyle = ["#c8455a", "#e88a9a", "#d9b36c", "#8d2f3c"][i % 4]; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 4 + Math.random() * 7, 0, 6.3); x.fill(); } }); t.repeat.set(2, 1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide })); p.position.set(-bi + 0.17, y0 + 0.8, 0.35); p.rotation.set(0, Math.PI / 2, -0.2); kamer.add(p); }
  { // de fauteuil met koeienhuid in ruiten (bruin, beige, wit)
    const f = plaats(fauteuilG.scene, { b: 0.9, x: 0.1, z: -0.55, yaw: -0.25, kloon: true });   // (Bob 4-12) voor de voet van de trap, zoals op de video
    const t = kleed("#efe9df", 128, (x, n) => { const s = n / 4; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { x.fillStyle = ["#5a3a24", "#b88d62", "#efe9df", "#7d5236"][(i + j * 2 + 8) % 4]; x.beginPath(); x.moveTo(i * s + s / 2, j * s); x.lineTo(i * s + s, j * s + s / 2); x.lineTo(i * s + s / 2, j * s + s); x.lineTo(i * s, j * s + s / 2); x.fill(); } }); t.repeat.set(3, 3);
    f.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); }); }
  { const r = plaats(fauteuilG.scene, { b: 0.85, x: 0.8, z: 0.75, yaw: -Math.PI / 2 + 0.3, kloon: true });   // de rode fauteuil bij de tv
    r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color("#c0392b"); } }); }
  const lamp = plaats(lampG.scene, { h: 1.62, x: -bi + 0.35, z: bi - 0.42 });   // de schemerlamp aan het eind van de bank, bij de rivier (video duiventil-kamer)
  { // franjes onder de kap (Bobs video: een crème kap met een rand van bolletjes)
    const bb = new THREE.Box3().setFromObject(lamp), top = bb.max.y, k = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#d9c28f", roughness: 0.8 }); let r = 0.2;
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.004), m); f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.y = -a; k.add(f); }
    k.position.set(lamp.position.x, top - 0.27, lamp.position.z); kamer.add(k);
    const licht = new THREE.PointLight("#ffd39a", 2.2, 5, 1.5); licht.position.set(lamp.position.x, top - 0.15, lamp.position.z); kamer.add(licht); }
  const kast = plaats(kastG.scene, { b: 1.0, x: bi - 0.42, z: 0.15, yaw: -Math.PI / 2, kloon: true });   // het kastje met de tv tegen de westmuur (Bob 4-12: langs de achtermuur staat nu de trap)
  plaats(tvG.scene, { b: 0.95, x: bi - 0.45, y: new THREE.Box3().setFromObject(kast).max.y - kamer.position.y, z: 0.15, yaw: 0 });
  plaats(kleedG.scene, { b: 2.5, x: -0.35, z: 0.3, yaw: Math.PI / 2 });   // het rode Perzische kleed
  plaats(bankjeG.scene, { b: 1.15, x: 0.72, z: bi - 0.22, yaw: Math.PI });   // het houten bankje voor twee, tussen de deur en de trap
  // hengels tegen de westmuur, tussen de tv en het bankje (eerst in de hoek achter de bank; daar is nu de deur)
  for (const [z, schuin] of [[0.95, 0.16], [1.1, 0.11], [1.25, 0.19]]) { const g = new THREE.Group(); g.position.set(bi - 0.2, y0, z); g.rotation.y = Math.PI / 2; const h = hengelG.scene.clone(true); h.scale.setScalar(2.4 / 3.3); h.rotation.x = -Math.PI / 2 + schuin; h.position.z = -2.4 * Math.sin(schuin); g.add(h); kamer.add(schaduw(g)); }   // het model ligt langs z, de voet op 0: rechtop, met de top tegen de muur
  // ---------- aan de muren: Klimt, oude prenten, een paars gordijn bij de deur ----------
  const schilderij = (n, b, h, x, y, z, ry, lijst = "#b08d3c", ouder = kamer) => { const t = new THREE.TextureLoader().load(`assets/binnen/kunst-${n}.jpg?v=${window.VERSIE ?? ""}`); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(b + 0.08, h + 0.08, 0.03), new THREE.MeshStandardMaterial({ color: lijst, metalness: 0.6, roughness: 0.4 })));
    const doek = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); doek.position.z = 0.017; g.add(doek); g.position.set(x, y, z); g.rotation.y = ry; ouder.add(g); };
  schilderij("kus", 0.72, 0.72, 1.0, y0 + 1.7, T.TRAP.z1 - 0.06, 0);   // (Bob 4-12) op de planken onder de trap, zoals op de video
  schilderij("millet", 0.5, 0.37, -bi + 0.03, y0 + 1.75, -0.05, Math.PI / 2, "#6b4a2e"); schilderij("jongkind", 0.5, 0.37, -bi + 0.03, y0 + 1.75, 0.85, Math.PI / 2, "#6b4a2e");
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
    // ---------- (Bob 4-12, video duiventil-beneden 10-57 s) de keuken met de eethoek ----------
    // Je komt binnen door de deur van de hal achter (oost) en kijkt dan zoals op de video: tegen de westmuur de kookhoek (inductieplaat, oven,
    // afzuigkap), de witte koel-vriescombinatie met flessen erop en de gouden zonneklok erboven, de rode pedaalemmer, het schilderij en de deur
    // van het toilet. Links (zuid) het aanrecht onder het raam naar de tuin: spoelbak, waterkoker, zwart koffiezetapparaat, broodrooster,
    // broodmand. Grijs gespikkeld werkblad, grijze langwerpige tegeltjes, twee grijsblauwe wandplanken met flessen. Rechts de eethoek: tafel met
    // witte poten, witte stoelen met een biezen zitting, hengels tegen de muur, een houten kastje met een prent.
    // Modellen (zie assets/bronnen.json): koelkast, koffiezetapparaat en spoelbak uit "Kitchen Appliances" (nkilstrup), "French Ladder Back
    // Chair" (Average3DmodelEnjoyer), "Electric kettle" (Annelida), "Toaster" (temp0.crazy), "Pan 3" (plaggy), "Clock sun" (TomiokaSan):
    // Sketchfab, CC BY 4.0; "Wicker Basket 01" en "Wine Bottles 01": Poly Haven, CC0. De kastjes, het werkblad en de tegels zijn zelf gebouwd.
    { const M = (k, o = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.5, ...o });
      const box = (x, y, z, b, h, d, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; D.add(q); return q; };
      const doek = (teken, w, h, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; teken(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t; };
      const WB = 0.92, wit = M("#f4f3ef", { roughness: 0.3 }), naad = M("#c9c8c2"), rvs = M("#c8ccd0", { metalness: 0.85, roughness: 0.3 }), plint = M("#9a9a96");
      const spikkel = (x, w, h) => { x.fillStyle = "#6f7173"; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = ["#9a9c9e", "#55585a", "#c4c6c7", "#3e4042"][i % 4]; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
      const blad = M("#ffffff", { roughness: 0.35, map: doek(spikkel, 256, 256, [2, 2]) });   // grijs gespikkeld werkblad (video 16-23 s)
      const tegel = M("#ffffff", { roughness: 0.35, map: doek((x, w, h) => { x.fillStyle = "#e9ebec"; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { x.fillStyle = ["#b8bdc0", "#c3c7ca", "#aeb3b6"][(i + j) % 3]; x.fillRect(i * 16 + 1, j * 64 + 1, 14, 62);
        for (let k = 0; k < 40; k++) { x.fillStyle = "#6d7276"; x.fillRect(i * 16 + 1 + Math.random() * 13, j * 64 + 1 + Math.random() * 61, 1, 1); } } }, 256, 256, [1, 1]) });   // grijze langwerpige tegeltjes met spikkels (video 36-50 s)
      /** Een rij onderkastjes van x0..x1 (of z0..z1) met het front naar f (+1/-1) langs de andere as; deurtjes van ± 0,6 m met een greep. */
      const kastjes = (as, a_, b_, c0, c1, f, zonder = []) => { const L = b_ - a_, m_ = (a_ + b_) / 2, cm = (c0 + c1) / 2, d = c1 - c0, front = f > 0 ? c1 : c0;
        if (as === "x") { box(m_, yv + 0.06, cm - f * 0.05, L, 0.12, d - 0.1, plint); box(m_, yv + 0.12 + (WB - 0.16) / 2, cm, L, WB - 0.16, d, wit); box(m_, yv + WB - 0.02, cm + f * 0.02, L + 0.02, 0.04, d + 0.04, blad); }
        else { box(cm - f * 0.05, yv + 0.06, m_, d - 0.1, 0.12, L, plint); box(cm, yv + 0.12 + (WB - 0.16) / 2, m_, d, WB - 0.16, L, wit); box(cm + f * 0.02, yv + WB - 0.02, m_, d + 0.04, 0.04, L + 0.02, blad); }
        const n = Math.max(1, Math.round(L / 0.6)); for (let i = 0; i <= n; i++) { const p = a_ + (L * i) / n; if (as === "x") box(p, yv + 0.12 + (WB - 0.16) / 2, front + f * 0.002, 0.006, WB - 0.18, 0.004, naad); else box(front + f * 0.002, yv + 0.12 + (WB - 0.16) / 2, p, 0.004, WB - 0.18, 0.006, naad); }
        for (let i = 0; i < n; i++) { const p = a_ + (L * (i + 0.5)) / n; if (zonder.some(([u, v]) => p > u && p < v)) continue; if (as === "x") box(p, yv + WB - 0.13, front + f * 0.02, 0.16, 0.015, 0.02, rvs); else box(front + f * 0.02, yv + WB - 0.13, p, 0.02, 0.015, 0.16, rvs); }
        box(as === "x" ? m_ : front + f * 0.002, yv + WB - 0.075, as === "x" ? front + f * 0.002 : m_, as === "x" ? L : 0.004, 0.006, as === "x" ? 0.004 : L, naad); };
      const WX = -8.14, ZA = -9.96;   // de binnenkant van de westmuur en van de achtermuur (zuid)
      // de kookhoek tegen de westmuur (front naar het oosten) en het aanrecht onder het raam (front naar het noorden)
      kastjes("z", ZA + 0.6, -8.66, WX, WX + 0.6, 1, [[-9.3, -8.7]]); kastjes("x", WX, -5.3, ZA, ZA + 0.6, 1);
      dom.blokken.push([WX, ZA + 0.6, WX + 0.62, -8.66, 0.05], [WX, ZA, -5.3, ZA + 0.62, 0.05]);   // het aanrecht is hard
      { const ov = -8.98, zwartglas = M("#121314", { roughness: 0.12, metalness: 0.4 }); box(WX + 0.601, yv + 0.5, ov, 0.01, 0.56, 0.58, zwartglas); box(WX + 0.63, yv + 0.74, ov, 0.03, 0.02, 0.46, rvs); box(WX + 0.601, yv + 0.8, ov, 0.012, 0.08, 0.58, M("#2a2b2c"));   // de oven
        const ringen = doek((x, w) => { x.fillStyle = "#0c0d0e"; x.fillRect(0, 0, w, w); x.strokeStyle = "#5d6064"; x.lineWidth = 2; for (const [cx, cy, r] of [[0.28, 0.3, 0.17], [0.72, 0.3, 0.13], [0.28, 0.72, 0.13], [0.72, 0.72, 0.17]]) { x.beginPath(); x.arc(cx * w, cy * w, r * w, 0, 6.3); x.stroke(); } x.fillStyle = "#8a8d90"; x.fillRect(w * 0.35, w * 0.93, w * 0.3, 3); }, 128, 128, [1, 1]);
        box(WX + 0.3, yv + WB + 0.006, ov, 0.52, 0.008, 0.58, M("#ffffff", { map: ringen, roughness: 0.08, metalness: 0.3 }));   // de inductieplaat
        P(GAM.afzuigkap.scene, { b: 0.6, x: WX + 0.28, y: yv + 1.62, z: ov, yaw: Math.PI / 2, kloon: true });
        const pan = P(GKM.koekenpan.scene, { b: 0.42, x: WX + 0.34, y: yv + WB + 0.012, z: ov + 0.08, yaw: 0.6 }); pan.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#3a3b3d"); } }); }
      // de tegeltjes: achter het aanrecht tot de vensterbank en naast het raam, en boven de kookhoek
      for (const [a_, b_, h0, h1] of [[WX, -7.45, WB, 1.55], [-6.05, -5.3, WB, 2.15], [-7.45, -6.05, WB, 1.03]]) box((a_ + b_) / 2, yv + (h0 + h1) / 2, ZA + 0.006, b_ - a_, h1 - h0, 0.008, tegel);
      box(WX + 0.006, yv + (WB + 1.55) / 2, (ZA - 8.66) / 2, 0.008, 1.55 - WB, -8.66 - ZA, tegel);
      // het raam naar de tuin: wit kunststof, twee vleugels, een witte vensterbank
      { const r0 = -7.45, r1 = -6.05, o = 1.05, b_ = 2.2, z = -10.15, kader = M("#f7f7f5", { roughness: 0.4 }), glas = M("#e8f2f4", { roughness: 0.05, transparent: true, opacity: 0.15, depthWrite: false });
        box((r0 + r1) / 2, yv + o - 0.015, z + 0.18, r1 - r0 + 0.06, 0.03, 0.2, kader); box((r0 + r1) / 2, yv + (o + b_) / 2, z, r1 - r0 - 0.1, b_ - o - 0.1, 0.01, glas);
        for (const [x, y_, w, h] of [[(r0 + r1) / 2, yv + o + 0.035, r1 - r0, 0.07], [(r0 + r1) / 2, yv + b_ - 0.035, r1 - r0, 0.07], [r0 + 0.035, yv + (o + b_) / 2, 0.07, b_ - o], [r1 - 0.035, yv + (o + b_) / 2, 0.07, b_ - o], [(r0 + r1) / 2, yv + (o + b_) / 2, 0.09, b_ - o]]) box(x, y_, z + 0.02, w, h, 0.1, kader);
        for (const x of [r0 + 0.35, (r0 + r1) / 2 + 0.07]) box(x, yv + (o + b_) / 2, z + 0.08, 0.02, 0.12, 0.03, kader); }   // de grepen
      // de spoelbak met de afdruip, en op het werkblad (video 18-25 s): waterkoker, zwart koffiezetapparaat, broodrooster, broodmand
      { const sb = P(GKM.spoelbak.scene, { b: 1.15, x: -5.95, y: yv + WB - 0.115, z: ZA + 0.31, yaw: Math.PI }); void sb;
        const ws = P(GKM.waterkoker.scene, { h: 0.25, x: -7.35, y: yv + WB, z: ZA + 0.24, yaw: -0.4 }); ws.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#f2f2f0"); c.material.map = null; } });
        P(GKM.koffiezetter.scene, { h: 0.3, x: -7.0, y: yv + WB, z: ZA + 0.22, yaw: Math.PI }).traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color.multiplyScalar(0.35); } });
        P(GKM.broodrooster.scene, { h: 0.2, x: -6.62, y: yv + WB, z: ZA + 0.25, yaw: Math.PI / 2 });
        P(GKM.broodmand.scene, { b: 0.38, x: -7.82, y: yv + WB, z: ZA + 0.3, yaw: 0.2 }); }
      // de wandplanken (grijsblauw) met flessen, een witte pot met houten lepels
      { const plank = M("#7f929b", { roughness: 0.6 }); for (const h of [1.55, 1.9]) box(-5.68, yv + h, ZA + 0.11, 0.7, 0.03, 0.22, plank);
        const f1 = P(GKM.flessen.scene, { b: 0.5, x: -5.68, y: yv + 1.915, z: ZA + 0.1, kloon: true }); void f1; const f2 = P(GKM.flessen.scene, { b: 0.42, x: -5.55, y: yv + 1.565, z: ZA + 0.1, kloon: true }); void f2;
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.15, 18), M("#f4f3ef", { roughness: 0.3 })); pot.position.set(-5.92, yv + 1.64, ZA + 0.1); D.add(pot);
        for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), M("#b88a52")); l.position.set(-5.92 + (i - 1.5) * 0.02, yv + 1.75, ZA + 0.1 + ((i % 2) - 0.5) * 0.03); l.rotation.z = (i - 1.5) * 0.12; D.add(l); } }
      // de koel-vriescombinatie met groene flessen erop, de gouden zonneklok erboven, de rode pedaalemmer, het schilderij
      { P(GKM.koelkast.scene, { h: 1.75, x: WX + 0.4, z: -8.3, yaw: Math.PI / 2 }).traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#f6f6f3"); c.material.map = null; c.material.metalness = 0.05; c.material.roughness = 0.35; } });   /* wit, zoals op de video */ dom.blokken.push([WX, -8.67, WX + 0.8, -7.93, 0.05]);
        const fl = P(GKM.flessen.scene, { b: 0.5, x: WX + 0.4, y: yv + 1.75, z: -8.3, yaw: Math.PI / 2, kloon: true }); fl.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#3f9a4a"); } });
        const kl = new THREE.Group(), kb = GKM.zonklok.scene; kb.rotation.z = -Math.PI / 2; kl.add(kb); P(kl, { b: 0.5, x: WX + 0.03, y: yv + 2.0, z: -8.3 });
        kl.traverse((c) => { if (c.isMesh && c.material.color && c.material.color.r > c.material.color.b + 0.15) { c.material = c.material.clone(); c.material.color = new THREE.Color("#d4a72c"); c.material.metalness = 0.7; c.material.roughness = 0.35; } }); }
      P(GAM.pedaalemmer.scene, { h: 0.5, x: WX + 0.2, z: -7.72, kloon: true }).traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color = new THREE.Color("#c8221d"); c.material.map = null; } });
      schilderij("kandinsky", 0.55, 0.4, WX + 0.01, yv + 1.6, -7.45, Math.PI / 2, "#f2f2ee", D);
      { const s_ = new THREE.Group(); s_.position.set(WX + 0.06, yv, -7.0); s_.rotation.y = -1.2; D.add(s_); const deur = M("#f6f5f1", { roughness: 0.4 });   // de deur van het toilet staat op een kier
        const d_ = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.05, 0.68), deur); d_.position.set(0, 1.03, 0.34); s_.add(d_); const kl_ = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.12), rvs); kl_.position.set(0.04, 1.02, 0.6); s_.add(kl_); }
      // de eethoek: tafel met witte poten en een houten blad, vier witte stoelen met een biezen zitting, hengels tegen de muur, een kastje met een prent
      { const t = P(GAM.eettafel.scene, { b: 1.3, x: -5.3, z: -7.3, kloon: true }); dom.blokken.push([-6.55, -8.3, -4.65, -6.3, 0.05]);   /* tafel en stoelen zijn hard */ const tb = new THREE.Box3().setFromObject(t);
        t.traverse((c) => { if (!c.isMesh) return; const b_ = new THREE.Box3().setFromObject(c); c.material = c.material.clone(); if (b_.max.y < tb.max.y - 0.06) { c.material.color = new THREE.Color("#f2f1ec"); c.material.map = null; } else c.material.color.multiplyScalar(1.2); });
        const biezen = M("#ffffff", { roughness: 0.9, map: doek((x, w, h) => { x.fillStyle = "#b98b4b"; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 4) { x.fillStyle = i % 8 ? "#a3773c" : "#c99d5c"; x.fillRect(0, i, w, 2); } }, 64, 64, [3, 3]) });
        for (const [x, z, ry] of [[-5.65, -8.05, 0], [-4.95, -8.05, 0], [-6.3, -7.3, Math.PI / 2], [-5.65, -6.55, Math.PI]]) { const s_ = P(GKM["stoel-wit"].scene, { h: 0.95, x, z, yaw: ry, kloon: true });
          let zit = null, maxY = 1e9; s_.traverse((c) => { if (!c.isMesh) return; const b_ = new THREE.Box3().setFromObject(c); if (/Cushion/i.test(c.material.name) || (b_.max.y - b_.min.y < 0.12 && b_.min.y < maxY)) { zit = c; maxY = b_.min.y; } });
          s_.traverse((c) => { if (!c.isMesh) return; c.material = c === zit ? biezen : M("#f3f2ee", { roughness: 0.45 }); }); }
        for (const [z, s] of [[-7.5, 0.12], [-7.75, 0.17]]) { const g = new THREE.Group(); g.position.set(-4.32, yv, z); g.rotation.y = Math.PI / 2; D.add(g); const h = hengelG.scene.clone(true); h.scale.setScalar(2.3 / 3.3); h.rotation.x = -Math.PI / 2 + s; h.position.z = -2.3 * Math.sin(s); g.add(schaduw(h));
          h.traverse((c) => { if (c.isMesh && new THREE.Box3().setFromObject(c).getSize(V(0, 0, 0)).length() > 1) { c.material = c.material.clone(); c.material.color = new THREE.Color("#e3c21c"); } }); }   // gele hengels (video 10-12 s)
        P(kastG.scene, { b: 0.7, x: -7.7, z: -5.75, yaw: Math.PI, kloon: true }); schilderij("millet", 0.42, 0.32, -7.7, yv + 1.5, -5.47, Math.PI, "#2a2a2a", D); dom.blokken.push([-8.1, -6.0, -7.3, -5.46, 0.05]); }
    }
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
    // het portaal achter de duiventil (Bob 4-12, video 8 s): tegenover de ramen de spiegel met een wit plankje en haakjes eronder, een
    // smeedijzeren kandelaar met een roze kaars ernaast, en de glazen deur naar de woonkamer (grijsgroen, met ruitjes) die openstaat
    { const PT = dom.portaal, y = PT.y, z = PT.z1 - 0.02, xs = 1.3;
      P(GBM.spiegel.scene, { h: 0.8, x: xs, y: y + 1.3, z, yaw: Math.PI, kloon: true }); const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: "#f3f0e8" })); pl.position.set(xs, y + 1.18, z - 0.08); D.add(pl);
      const kh = P(GBM.kapstok.scene, { b: 0.8, x: xs, y: y + 1.0, z: z - 0.03, yaw: Math.PI, kloon: true }); kleur(kh, "#f3f0e8");
      const kaars = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), new THREE.MeshStandardMaterial({ color: "#e88fb2" })); kaars.position.set(xs - 0.62, y + 1.95, z - 0.07); D.add(kaars);
      const houder = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: "#1f1d1b" })); houder.position.set(xs - 0.62, y + 1.84, z - 0.05); houder.rotation.set(0, 0, Math.PI); D.add(houder);
      const grijs = new THREE.MeshStandardMaterial({ color: "#a9b8b2", roughness: 0.5 }), ruit = new THREE.MeshStandardMaterial({ color: "#e4f0ee", roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false });
      const sch = new THREE.Group(); sch.position.set(PT.deur.x0 + 0.03, y, PT.z1 + 0.32); sch.rotation.y = -1.45; D.add(sch);   // de deur draait de woonkamer in, tegen de oostmuur
      const vak = (x, yy, b_, h_, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(b_, h_, 0.04), m); q.position.set(x, yy, 0); sch.add(q); return q; }, w = PT.deur.x1 - PT.deur.x0 - 0.04;
      vak(w / 2, 0.4, w, 0.8, grijs); vak(0.04, 1.45, 0.08, 1.3, grijs); vak(w - 0.04, 1.45, 0.08, 1.3, grijs); vak(w / 2, 2.07, w, 0.08, grijs); vak(w / 2, 1.45, w - 0.16, 1.3, ruit);
      for (let i = 1; i < 3; i++) vak(0.08 + ((w - 0.16) * i) / 3, 1.45, 0.025, 1.3, grijs); for (let j = 1; j < 4; j++) vak(w / 2, 0.8 + (1.3 * j) / 4, w - 0.16, 0.025, grijs); }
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
