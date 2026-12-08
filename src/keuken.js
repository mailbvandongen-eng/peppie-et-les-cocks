// De keuken van de duiventil, de keukentafel en de slaapkamer erachter (Bob 6-12, stap 2; de muren, vloeren, ramen en deuren staan in src/domein.js, DT.keuken).
// Naar Bobs video's: duiventil-beneden 9-57 s (de keuken, het raam boven het aanrecht, de tegeltjes) en de rondgang van april 2023 58-98 s.
// Je komt uit het gangetje door de doorgang in de dikke muur: links de badkamer, voor je tegen de westmuur het fornuis met de oven eronder en de rvs
// afzuigkap erboven, de witte koel-vriescombinatie met de gouden zonneklok erboven, het schilderij, de deur naar de slaapkamer; rechts de eettafel
// met vier stoelen en tegen de noordmuur de witte buffetkast. Links (zuid) het aanrecht onder het raam naar de tuin: spoelbak, een houten blad met
// mokken, waterkoker, koffiezetapparaat, broodrooster; mintgroene wandplanken met flessen. De slaapkamer: houten balken, een tweepersoonsbed tegen de
// westmuur met een eiken hoofdbord, nachtkastjes met roze lampjes, een bureautje met een vergulde spiegel en een spijlenstoel, de donkere kledingkast,
// de muur met de buitendeur van gewitte natuursteen, een gele hanglamp in lagen, een staande lamp met een koraalrode kap, prenten van varens.
// De koelkast heeft losse deuren (nodes "deur" en "vriesdeur", W.binnen.keuken.koelkast) zodat hij later open kan; spelen (eieren bakken,
// koffie zetten, een biertje pakken) komt pas na Bobs akkoord op de keuken.
// Modellen: zie assets/bronnen.json (binnen/*). Wat zelf gebouwd is: de keukenkastjes, het werkblad, de tegeltjes, de wandplanken, de verpakte
// plakken ham en kaas (er is geen vrij model van), de lampjes.
import * as THREE from "three";
import { V } from "./wiskunde.js";

export async function maakKeuken({ dom, laad, plaats, schilderij }) {
  const D = dom.groep, DT = dom.duiventil, K = DT.keuken, y = DT.y, H = DT.H, P = (bron, o) => plaats(bron, { ...o, y: o.y ?? y, ouder: D });
  const namen = ["koelkast", "magnetron", "oven", "kookpan", "gebakken-ei", "eierdoos", "bord", "mok", "kledingkast", "stoel-spijlen", "buffetkast", "nachtkastje", "bureautje",
    "afzuigkap", "spoelbak", "waterkoker", "koffiezetter", "broodrooster", "koekenpan", "zonklok", "flessen", "stoel-wit", "eettafel", "pedaalemmer", "toilet", "wastafel", "douchecabine", "bed", "spiegel", "schemerlamp"];
  const G = Object.fromEntries(await Promise.all(namen.map(async (n) => [n, await laad(`binnen/${n}.glb`)])));
  const [bierG, menuG, hengelG] = await Promise.all([laad("drank/heineken-fles.glb"), laad("spullen/menukaart.glb"), laad("hengels/hengel.glb")]);
  const M = (k, o = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.5, ...o });
  const box = (x, yy, z, b, h, d, m, ouder = D) => { const q = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), m); q.position.set(x, yy, z); q.castShadow = q.receiveShadow = true; ouder.add(q); return q; };
  const doek = (teken, w, h, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; teken(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const kleur = (o, k, { re = null, zonder = false, ...rest } = {}) => o.traverse((c) => { if (c.isMesh && (!re || re.test(c.material.name))) { c.material = c.material.clone(); c.material.color = new THREE.Color(k); if (zonder) c.material.map = null; Object.assign(c.material, rest); } });
  const hard = (x0, z0, x1, z1, m = 0.05) => dom.blokken.push([x0, z0, x1, z1, m]);
  const x1 = K.x1, z0 = K.z0, WB = 0.92, S = K.slaap;
  const uit = { meubels: {} };

  // ---------- de kastjes en het werkblad (zelf gebouwd naar de video: crèmewitte fronten met lange rvs grepen, grijs gespikkeld werkblad) ----------
  const wit = M("#f1eee6", { roughness: 0.3 }), naad = M("#cfcac0"), rvs = M("#c8ccd0", { metalness: 0.85, roughness: 0.3 }), plint = M("#9a9a96");
  const blad = M("#ffffff", { roughness: 0.35, map: doek((x, w, h) => { x.fillStyle = "#6f7173"; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = ["#9a9c9e", "#55585a", "#c4c6c7", "#3e4042"][i % 4]; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }, 256, 256, [2, 2]) });
  const tegel = M("#ffffff", { roughness: 0.35, map: doek((x, w, h) => { x.fillStyle = "#e3e7e8"; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { x.fillStyle = ["#b7c2c6", "#c3cbce", "#aeb9bd"][(i + j) % 3]; x.fillRect(i * 16 + 1, j * 64 + 1, 14, 62);
    for (let k = 0; k < 40; k++) { x.fillStyle = "#6d7276"; x.fillRect(i * 16 + 1 + Math.random() * 13, j * 64 + 1 + Math.random() * 61, 1, 1); } } }, 256, 256, [1, 1]) });   // grijsblauwe langwerpige tegeltjes met spikkels (video 36-50 s)
  /** Een rij onderkastjes langs as ("x" of "z") van a_..b_, diepte c0..c1 op de andere as, het front aan de kant f (+1: c1, -1: c0). zonder: geen greep daar. */
  const kastjes = (as, a_, b_, c0, c1, f, zonder = []) => { const L = b_ - a_, m_ = (a_ + b_) / 2, cm = (c0 + c1) / 2, d = c1 - c0, front = f > 0 ? c1 : c0;
    const B = (u, yy, c, bu, by, bc, mm) => as === "x" ? box(u, yy, c, bu, by, bc, mm) : box(c, yy, u, bc, by, bu, mm);
    B(m_, y + 0.06, cm - f * 0.05, L, 0.12, d - 0.1, plint); B(m_, y + 0.12 + (WB - 0.16) / 2, cm, L, WB - 0.16, d, wit); B(m_, y + WB - 0.02, cm + f * 0.02, L + 0.02, 0.04, d + 0.04, blad);
    const n = Math.max(1, Math.round(L / 0.6)); for (let i = 0; i <= n; i++) B(a_ + (L * i) / n, y + 0.12 + (WB - 0.16) / 2, front + f * 0.002, 0.006, WB - 0.18, 0.004, naad);
    for (let i = 0; i < n; i++) { const p = a_ + (L * (i + 0.5)) / n; if (zonder.some(([u, v]) => p > u && p < v)) continue; B(p, y + WB - 0.13, front + f * 0.02, 0.36, 0.015, 0.02, rvs); }
    B(m_, y + WB - 0.075, front + f * 0.002, L, 0.006, 0.004, naad); };
  const ZA = z0, XW = x1;   // de binnenkant van de achtermuur (zuid, met het raam) en van de westmuur (de slaapkamer)
  kastjes("x", K.wc.x1 + 0.1, XW, ZA, ZA + 0.6, 1); kastjes("z", ZA + 0.6, -6.95, XW - 0.6, XW, -1, [[-8.05, -7.45]]);
  hard(K.wc.x1 + 0.1, ZA, XW, ZA + 0.62); hard(XW - 0.62, ZA, XW, -6.95);   // het aanrecht is hard
  // de tegeltjes: achter het aanrecht tot de vensterbank, naast het raam en boven het fornuis tot 1,55 m; ook op de muur van de badkamer boven het blad
  for (const [a_, b_, h1] of [[K.wc.x1 + 0.1, K.raam.x0, 1.55], [K.raam.x0, K.raam.x1, K.raam.y0 - 0.02], [K.raam.x1, XW, 1.55]]) box((a_ + b_) / 2, y + (WB + h1) / 2, ZA + 0.026, b_ - a_, h1 - WB, 0.008, tegel);
  box(XW - 0.026, y + (WB + 1.55) / 2, (ZA - 6.95) / 2, 0.008, 1.55 - WB, -6.95 - ZA, tegel); box(K.wc.x1 + 0.126, y + (WB + 1.55) / 2, ZA + 0.31, 0.008, 1.55 - WB, 0.62, tegel);
  // de oven onder de inductieplaat, de afzuigkap erboven (video 7-8 s, rondgang 75-77 s)
  const ovZ = -7.75;
  uit.meubels.oven = P(G.oven.scene, { b: 0.6, x: XW - 0.6 + 0.265, y: y + 0.2, z: ovZ, yaw: -Math.PI / 2 });
  { const ringen = doek((x, w) => { x.fillStyle = "#0c0d0e"; x.fillRect(0, 0, w, w); x.strokeStyle = "#5d6064"; x.lineWidth = 2; for (const [cx, cy, r] of [[0.28, 0.3, 0.17], [0.72, 0.3, 0.13], [0.28, 0.72, 0.13], [0.72, 0.72, 0.17]]) { x.beginPath(); x.arc(cx * w, cy * w, r * w, 0, 6.3); x.stroke(); } x.fillStyle = "#8a8d90"; x.fillRect(w * 0.35, w * 0.93, w * 0.3, 3); }, 128, 128, [1, 1]);
    box(XW - 0.3, y + WB + 0.006, ovZ, 0.52, 0.008, 0.58, M("#ffffff", { map: ringen, roughness: 0.08, metalness: 0.3 })); }   // de inductieplaat (zwart glas)
  P(G.afzuigkap.scene, { b: 0.6, x: XW - 0.27, y: y + 1.6, z: ovZ, yaw: -Math.PI / 2 });
  // op het fornuis: de koekenpan met een gebakken ei, en de kookpan met deksel
  { const pan = P(G.koekenpan.scene, { b: 0.42, x: XW - 0.36, y: y + WB + 0.012, z: ovZ - 0.1, yaw: -0.9 }); kleur(pan, "#3a3b3d");
    uit.meubels.pan = pan; uit.meubels.ei = P(G["gebakken-ei"].scene, { b: 0.14, x: XW - 0.33, y: y + WB + 0.03, z: ovZ - 0.1, yaw: 0.4 }); }
  uit.meubels.kookpan = P(G.kookpan.scene, { h: 0.17, x: XW - 0.25, y: y + WB + 0.012, z: ovZ + 0.17, yaw: 0.3 });
  // de magnetron op het blad tussen het fornuis en de koelkast
  uit.meubels.magnetron = P(G.magnetron.scene, { b: 0.48, x: XW - 0.33, y: y + WB, z: -7.2, yaw: -Math.PI / 2 });
  // de witte koel-vriescombinatie met groene flesjes bier erop en de gouden zonneklok erboven (video 3-8 s, rondgang 63-66 s)
  const koelkast = P(G.koelkast.scene, { h: 1.8, x: XW - 0.39, z: -6.65, yaw: -Math.PI / 2 });
  koelkast.traverse((c) => { if (c.isMesh && /refrigerator/i.test(c.material.name)) { c.material = c.material.clone(); c.material.color = new THREE.Color("#f6f6f3"); c.material.map = null; c.material.metalness = 0.05; c.material.roughness = 0.22; } });
  hard(XW - 0.78, -6.95, XW, -6.35);
  uit.koelkast = { groep: koelkast, deur: koelkast.getObjectByName("deur"), vriesdeur: koelkast.getObjectByName("vriesdeur") };
  for (const [dz, dx] of [[-0.12, -0.05], [0.0, 0.03], [0.12, -0.04], [0.06, 0.12]]) P(bierG.scene, { h: 0.235, x: XW - 0.35 + dx, y: y + 1.8, z: -6.65 + dz, kloon: true });
  { const kl = new THREE.Group(), kb = G.zonklok.scene; kb.rotation.z = -Math.PI / 2; kl.add(kb); const k = P(kl, { b: 0.5, x: XW - 0.03, y: y + 1.88, z: -6.65, yaw: Math.PI });
    k.traverse((c) => { if (c.isMesh && c.material.color && c.material.color.r > c.material.color.b + 0.15) { c.material = c.material.clone(); c.material.color = new THREE.Color("#d4a72c"); c.material.metalness = 0.7; c.material.roughness = 0.35; } }); uit.meubels.klok = k; }
  // het schilderij tussen de klok en de deur, de rode pedaalemmer eronder
  schilderij("kandinsky", 0.72, 0.5, XW - 0.012, y + 1.6, -6.0, -Math.PI / 2, "#f2f2ee", D);
  kleur(P(G.pedaalemmer.scene, { h: 0.5, x: XW - 0.2, z: -6.1 }), "#c8221d", { zonder: true }); hard(XW - 0.4, -6.3, XW, -5.9);
  // de spoelbak in het blad onder het raam; een houten blad met mokken, de waterkoker, het zwarte koffiezetapparaat en de broodrooster in de hoek (video 15-25 s)
  P(G.spoelbak.scene, { b: 1.0, x: 9.65, y: y + WB - 0.115, z: ZA + 0.31, yaw: Math.PI });
  { box(10.3, y + WB + 0.01, ZA + 0.27, 0.42, 0.02, 0.28, M("#b98b52", { roughness: 0.7 }));
    for (const [dx, dz, ry] of [[-0.12, -0.05, 0.3], [0.0, 0.06, 2.1], [0.12, -0.04, 1.0]]) P(G.mok.scene, { h: 0.095, x: 10.3 + dx, y: y + WB + 0.02, z: ZA + 0.27 + dz, yaw: ry, kloon: true }); }
  kleur(P(G.waterkoker.scene, { h: 0.25, x: 10.7, y: y + WB, z: ZA + 0.24, yaw: -0.4 }), "#f2f2f0", { zonder: true });
  (uit.meubels.koffie = P(G.koffiezetter.scene, { h: 0.3, x: 10.93, y: y + WB, z: ZA + 0.22, yaw: Math.PI })).traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color.multiplyScalar(0.35); } });
  P(G.broodrooster.scene, { h: 0.2, x: 11.12, y: y + WB, z: ZA + 0.4, yaw: Math.PI / 2 });
  // twee mintgroene wandplanken op de muur van de badkamer, met flessen en een pot met houten lepels (rondgang 76-77 s, video 48-50 s)
  { const plank = M("#9fc7b7", { roughness: 0.6 }), xp = K.wc.x1 + 0.1 + 0.11; for (const h of [1.55, 1.9]) box(xp, y + h, ZA + 0.36, 0.22, 0.03, 0.56, plank);
    P(G.flessen.scene, { b: 0.42, x: xp, y: y + 1.915, z: ZA + 0.36, yaw: Math.PI / 2, kloon: true }); P(G.flessen.scene, { b: 0.36, x: xp, y: y + 1.565, z: ZA + 0.42, yaw: Math.PI / 2, kloon: true });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.15, 18), M("#f4f3ef", { roughness: 0.3 })); pot.position.set(xp, y + 1.64, ZA + 0.16); D.add(pot);
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), M("#b88a52")); l.position.set(xp + ((i % 2) - 0.5) * 0.03, y + 1.75, ZA + 0.16 + (i - 1.5) * 0.02); l.rotation.x = (i - 1.5) * 0.12; D.add(l); } }
  // de lamp aan het plafond: een witte schaal
  { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.06, 24), M("#ffffff", { emissive: "#fff3dc", emissiveIntensity: 0.6, roughness: 0.4 })); l.position.set(9.9, y + H - 0.03, -6.3); D.add(l); }

  // ---------- de eethoek: tafel met een houten blad en witte poten, vier witte stoelen met een biezen zitting (video 2-6 s, rondgang 60-62 s) ----------
  const TX_ = 9.8, TZ_ = -3.95;
  { const t = P(G.eettafel.scene, { h: 0.76, x: TX_, z: TZ_, kloon: true }); const tb = new THREE.Box3().setFromObject(t); uit.meubels.tafel = t;   // 1,90 × 0,95 m (het model op ware hoogte)
    t.traverse((c) => { if (!c.isMesh) return; const b_ = new THREE.Box3().setFromObject(c); c.material = c.material.clone(); if (b_.max.y < tb.max.y - 0.06) { c.material.color = new THREE.Color("#f2f1ec"); c.material.map = null; } else c.material.color.multiplyScalar(1.2); });
    const biezen = M("#ffffff", { roughness: 0.9, map: doek((x, w, h) => { x.fillStyle = "#b98b4b"; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 4) { x.fillStyle = i % 8 ? "#a3773c" : "#c99d5c"; x.fillRect(0, i, w, 2); } }, 64, 64, [3, 3]) });
    uit.meubels.stoelen = [];
    for (const [x, z, ry] of [[TX_ - 0.45, TZ_ - 0.66, 0], [TX_ + 0.45, TZ_ - 0.66, 0], [TX_ - 0.45, TZ_ + 0.7, Math.PI], [TX_ + 0.45, TZ_ + 0.7, Math.PI]]) { const s_ = P(G["stoel-wit"].scene, { h: 0.95, x, z, yaw: ry, kloon: true }); uit.meubels.stoelen.push(s_);
      let zit = null, maxY = 1e9; s_.traverse((c) => { if (!c.isMesh) return; const b_ = new THREE.Box3().setFromObject(c); if (/Cushion/i.test(c.material.name) || (b_.max.y - b_.min.y < 0.12 && b_.min.y < maxY)) { zit = c; maxY = b_.min.y; } });
      s_.traverse((c) => { if (!c.isMesh) return; c.material = c === zit ? biezen : M("#f3f2ee", { roughness: 0.45 }); }); }
    hard(TX_ - 0.97, TZ_ - 0.9, TX_ + 0.97, TZ_ + 0.93);
    // op tafel (Bob 5-12): vier borden en mokken, het doosje eieren, de verpakte plakken ham en kaas
    const top = tb.max.y - D.position.y;   // (het domein draait alleen om y: hoogtes zijn gewoon te verschuiven)
    for (const [dx, dz] of [[-0.45, -0.24], [0.45, -0.24], [-0.45, 0.24], [0.45, 0.24]]) { P(G.bord.scene, { b: 0.26, x: TX_ + dx, y: top, z: TZ_ + dz, kloon: true }); P(G.mok.scene, { h: 0.095, x: TX_ + dx + 0.2, y: top, z: TZ_ + dz * 1.25, yaw: dz > 0 ? Math.PI : 0, kloon: true }); }
    uit.meubels.eieren = P(G.eierdoos.scene, { b: 0.155, x: TX_ - 0.05, y: top, z: TZ_, yaw: 0.25 });
    uit.meubels.ham = verpakking("ham", TX_ + 0.15, top, TZ_ + 0.02, -0.3); uit.meubels.kaas = verpakking("kaas", TX_ + 0.15, top + 0.022, TZ_ + 0.03, 0.15); }
  /** Een verpakking plakken (ham: roze, kaas: geel) in een plastic bakje met een folie en een etiket; 18 × 12 × 2 cm. Er is geen vrij model van. */
  function verpakking(soort, x, yy, z, ry) { const g = new THREE.Group(); g.position.set(x, yy, z); g.rotation.y = ry; D.add(g); const ham = soort === "ham";
    const plak = M(ham ? "#e8a4a0" : "#f2cf6a", { roughness: 0.55, map: doek((c, w, h) => { c.fillStyle = ham ? "#e8a4a0" : "#f2cf6a"; c.fillRect(0, 0, w, h); if (ham) { for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? "#f3c9c3" : "#d98d8a"; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 8, 1 + Math.random() * 3, Math.random() * 3, 0, 6.3); c.fill(); } c.strokeStyle = "#f8e6df"; c.lineWidth = 5; c.strokeRect(2, 2, w - 4, h - 4); }
      else for (let i = 0; i < 10; i++) { c.fillStyle = "#e4bb4e"; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, 6.3); c.fill(); } }, 64, 64, [1, 1]) });
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(ham ? new THREE.CylinderGeometry(0.075, 0.075, 0.003, 24) : new THREE.BoxGeometry(0.11, 0.003, 0.11), plak); if (ham) p.scale.set(1.0, 1, 0.68); p.position.set((i - 2) * 0.012, 0.004 + i * 0.0032, 0); p.rotation.y = (i - 2) * 0.04; g.add(p); }
    const bak = M(ham ? "#2d6e3e" : "#1d4f8c", { roughness: 0.4 }); for (const [bx, bz, px, pz] of [[0.18, 0.003, 0, -0.06], [0.18, 0.003, 0, 0.06], [0.003, 0.12, -0.09, 0], [0.003, 0.12, 0.09, 0]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(bx, 0.022, bz), bak); r.position.set(px, 0.011, pz); g.add(r); }
    const bodem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.002, 0.12), bak); bodem.position.y = 0.001; g.add(bodem);
    const folie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.001, 0.12), M("#ffffff", { roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false })); folie.position.y = 0.023; g.add(folie);
    const etiket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.0015, 0.12), M("#ffffff", { map: doek((c, w, h) => { c.fillStyle = "#f7f3ea"; c.fillRect(0, 0, w, h); c.fillStyle = ham ? "#2d6e3e" : "#1d4f8c"; c.fillRect(0, 0, w, h * 0.3); c.fillStyle = "#222"; c.font = "bold 18px sans-serif"; c.textAlign = "center"; c.fillText(ham ? "JAMBON" : "EMMENTAL", w / 2, h * 0.62); c.font = "12px sans-serif"; c.fillText(ham ? "4 tranches" : "8 tranches", w / 2, h * 0.85); }, 128, 64, [1, 1]) })); etiket.position.set(-0.05, 0.0245, 0); g.add(etiket);
    g.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = true; } }); return g; }
  // de witte buffetkast met servies tegen de noordmuur (rondgang 99-101 s, video 55-56 s)
  uit.meubels.buffet = P(G.buffetkast.scene, { h: 2.0, x: 7.95, z: K.z1 - 0.3, yaw: -Math.PI / 2 }); kleur(uit.meubels.buffet, "#f1efe8", { zonder: true, roughness: 0.55 });   // wit geschilderd, met servies op de planken
  { const bb = new THREE.Box3().setFromObject(uit.meubels.buffet), hy = bb.max.y - D.position.y;   // de planken liggen bij ± 1,25, 1,55 en 1,8 m (het model op 2 m)
    for (const [hh, n] of [[hy - 0.73, 4], [hy - 0.45, 3]]) for (let i = 0; i < n; i++) { const b_ = P(G.bord.scene, { b: 0.24, x: 7.45 + i * (1.0 / (n - 1)), y: y + 1.0, z: K.z1 - 0.12, kloon: true }); b_.rotation.x = -1.3; b_.position.y = hh + 0.12; }
    for (let i = 0; i < 4; i++) P(G.mok.scene, { h: 0.095, x: 7.5 + i * 0.3, y: hy - 1.02, z: K.z1 - 0.2, yaw: 1.2, kloon: true }); } hard(7.2, K.z1 - 0.6, 8.7, K.z1);
  // gele hengels tegen de muur bij de doorgang (video 3-6 s)
  for (const [z, s] of [[-5.62, 0.12], [-5.76, 0.17]]) { const g = new THREE.Group(); g.position.set(K.x0 + 0.08, y, z); g.rotation.y = -Math.PI / 2; D.add(g); const h = hengelG.scene.clone(true); h.scale.setScalar(2.3 / 3.3); h.rotation.x = -Math.PI / 2 + s; h.position.z = -2.3 * Math.sin(s); g.add(h);
    h.traverse((c) => { if (c.isMesh && new THREE.Box3().setFromObject(c).getSize(V(0, 0, 0)).length() > 1) { c.material = c.material.clone(); c.material.color = new THREE.Color("#e3c21c"); } }); }
  // een prent en een houten tafeltje met de kaart naast de deur van de slaapkamer (rondgang 61-64 s)
  schilderij("millet", 0.42, 0.32, XW - 0.012, y + 1.55, -3.6, -Math.PI / 2, "#6b4a2e", D);
  { box(XW - 0.2, y + 0.36, -3.55, 0.36, 0.72, 0.5, M("#8a6440", { roughness: 0.7 })); hard(XW - 0.4, -3.85, XW, -3.25); P(menuG.scene, { h: 0.21, x: XW - 0.2, y: y + 0.72, z: -3.55, yaw: -Math.PI / 2 }); }

  // ---------- de badkamer (Bob 7-12): de deur staat open; kom je binnen, dan rechts de wasbak met kraan (zwart op een houten kastje, rondgang 70 s), direct links
  // de douchecabine met een glazen deur, in de nis daarachter de wc die naar de wasbak kijkt, recht tegenover de deur een raam van draadglas ----------
  const WC = K.wc;
  uit.meubels.douche = P(G.douchecabine.scene, { h: 2.1, x: WC.x1 - 0.64, z: WC.z1 - 0.5, yaw: Math.PI }); hard(WC.x1 - 1.26, WC.z1 - 1.0, WC.x1, WC.z1);
  uit.meubels.wc = P(G.toilet.scene, { h: 0.78, x: WC.x0 + 0.32, z: WC.z1 - 0.32, yaw: Math.PI }); hard(WC.x0, WC.z1 - 0.68, WC.x0 + 0.62, WC.z1);
  { const w = P(G.wastafel.scene, { b: 0.6, x: WC.x1 - 0.65, z: z0 + 0.22, yaw: 0 }); uit.meubels.wasbak = w; D.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(w), rand = wb.min.y + (wb.max.y - wb.min.y) * 0.7, zw = new THREE.Color("#1d1e20"), hout = new THREE.Color("#8a6a48"), q = new THREE.Vector3();
    w.traverse((o) => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); const pos = o.geometry.attributes.position, kl = new Float32Array(pos.count * 3);   /* het model is één stuk: per hoekpunt kleuren, boven de rand zwart (wasbak en kraan), eronder het houten kastje */
      for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); (q.y > rand ? zw : hout).toArray(kl, i * 3); }
      o.geometry.setAttribute("color", new THREE.BufferAttribute(kl, 3)); o.material = o.material.clone(); o.material.map = null; o.material.vertexColors = true; o.material.color = new THREE.Color("#ffffff"); o.material.roughness = 0.45; }); hard(WC.x1 - 1.0, z0, WC.x1 - 0.3, z0 + 0.45); }
  box(WC.x0 + 0.03, y + 1.2, -8.35, 0.05, 1.1, 0.45, M("#1c1c1e", { roughness: 0.4 }));   // de zwarte handdoekradiator

  // ---------- de slaapkamer (rondgang 92-98 s) ----------
  // tegen de westmuur het bed met een eiken hoofdbord, links en rechts een nachtkastje met een roze lampje, prenten van varens erboven
  const BZ = -6.9;
  { const bed = P(G.bed.scene, { b: 2.15, x: S.x1 - 1.07, z: BZ, yaw: Math.PI }); kleur(bed, "#d8d2d8", { re: /^Sheet_Material$/ });   /* het beddengoed lichtgrijs-lila (rondgang 94 s); het hout en de kussens blijven */ uit.meubels.bed = bed;
    box(S.x1 - 0.03, y + 0.75, BZ, 0.04, 0.8, 1.7, M("#c99a62", { roughness: 0.6 })); hard(S.x1 - 2.2, BZ - 0.8, S.x1, BZ + 0.8); }
  for (const z of [BZ - 1.05, BZ + 1.05]) { P(G.nachtkastje.scene, { h: 0.55, x: S.x1 - 0.2, z, yaw: -Math.PI / 2, kloon: true }); hard(S.x1 - 0.4, z - 0.24, S.x1, z + 0.24);
    const l = new THREE.Group(); l.position.set(S.x1 - 0.2, y + 0.55, z); D.add(l); const voet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 12), M("#d8cfc2", { metalness: 0.2 })); voet.position.y = 0.1; l.add(voet);
    const kap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.17, 20, 1, true), M("#d97a7a", { side: THREE.DoubleSide, emissive: "#5a2020", roughness: 0.9 })); kap.position.y = 0.28; l.add(kap); }
  for (const [n, z, yy] of [["varen1", BZ - 0.55, 1.55], ["varen2", BZ, 1.7], ["varen3", BZ + 0.55, 1.55]]) schilderij(n, 0.3, 0.42, S.x1 - 0.012, y + yy, z, -Math.PI / 2, "#c9a57a", D);
  // het bureautje (grijsblauw geschilderd) met de vergulde spiegel erboven en de spijlenstoel met een oranje kussen
  const BUZ = -5.15;
  { const bu = P(G.bureautje.scene, { h: 0.616, x: S.x1 - 0.23, z: BUZ, yaw: -Math.PI / 2 }); bu.scale.set(0.9 / 0.505, 0.76 / 0.616, 0.45 / 0.509); kleur(bu, "#c3ced0"); uit.meubels.bureau = bu;
    P(G.spiegel.scene, { h: 0.95, x: S.x1 - 0.02, y: y + 0.95, z: BUZ, yaw: -Math.PI / 2, kloon: true });
    { const goud = M("#c9a227", { metalness: 0.7, roughness: 0.35 }), xs = S.x1 - 0.035; for (const [yy, hh, zz, bb] of [[0.93, 0.07, 0, 0.62], [1.92, 0.12, 0, 0.62], [1.42, 1.0, -0.29, 0.06], [1.42, 1.0, 0.29, 0.06]]) box(xs, y + yy, BUZ + zz, 0.04, hh, bb, goud); }   // de vergulde lijst (het model heeft er één materiaal voor alles)
    const st = P(G["stoel-spijlen"].scene, { h: 0.95, x: S.x1 - 0.62, z: BUZ, yaw: Math.PI / 2 }); kleur(st, "#5a3a22", { zonder: true });
    const kussen = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), M("#e08a2c", { roughness: 0.9 })); kussen.position.set(S.x1 - 0.62, y + 0.47, BUZ); D.add(kussen); hard(S.x1 - 0.9, BUZ - 0.48, S.x1, BUZ + 0.48);
    // een kleedje met een zigzag in zwart en wit
    const kl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), M("#ffffff", { roughness: 0.95, map: doek((c, w, h) => { c.fillStyle = "#efe9dc"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1f1d1b"; c.lineWidth = 6; for (let j = 0; j < 6; j++) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo((i * w) / 8, j * (h / 6) + (i % 2 ? 6 : 16)); c.stroke(); } }, 128, 128, [1, 1]) }));
    kl.rotation.x = -Math.PI / 2; kl.position.set(S.x1 - 0.9, y + 0.004, BUZ); kl.receiveShadow = true; D.add(kl); }
  // de donkere houten kledingkast, meteen rechts als je binnenkomt
  uit.meubels.kast = P(G.kledingkast.scene, { h: 2.05, x: S.x0 + 0.95, z: S.z1 - 0.44, yaw: Math.PI }); kleur(uit.meubels.kast, "#9a6a45"); hard(S.x0 + 0.22, S.z1 - 0.88, S.x0 + 1.68, S.z1);
  // een staande lamp met een koraalrode geplooide kap bij de buitendeur, een lichtblauw gordijn naast de deur
  { const l = P(G.schemerlamp.scene, { h: 1.6, x: S.x0 + 0.3, z: S.z0 + 0.35, kloon: true }); hard(S.x0, S.z0, S.x0 + 0.55, S.z0 + 0.6); const lb = new THREE.Box3().setFromObject(l), cx = (lb.min.x + lb.max.x) / 2, cz = (lb.min.z + lb.max.z) / 2;
    const plooi = new THREE.CylinderGeometry(0.17, 0.27, 0.34, 28, 1, true), pos = plooi.attributes.position; for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), f = 1 + 0.06 * Math.cos(a * 14); pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f); } plooi.computeVertexNormals();
    const kap = new THREE.Mesh(plooi, M("#e8705f", { side: THREE.DoubleSide, roughness: 0.9, emissive: "#3a1208" })); D.add(kap); kap.position.copy(D.worldToLocal(V(cx, lb.max.y - 0.2, cz))); }   // de koraalrode geplooide kap (rondgang 96-97 s) over de kap van het model
  { const gd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.03), M("#a9c4cf", { roughness: 0.95 })); gd.position.set(S.raam[1] + 0.14, y + 1.1, S.z0 + 0.06); D.add(gd);
    const roe = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.3, 8), M("#6a6158", { metalness: 0.6 })); roe.rotation.z = Math.PI / 2; roe.position.set((S.raam[0] + S.raam[1]) / 2 + 0.1, y + 2.2, S.z0 + 0.07); D.add(roe); }
  // de gele hanglamp in lagen
  { const lamp = new THREE.Group(), geel = M("#e6b422", { emissive: "#5a3c00", roughness: 0.9, side: THREE.DoubleSide });
    [[0.3, 0.09], [0.24, 0.08], [0.18, 0.07]].forEach(([r, h], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), geel); c.position.y = -0.35 - i * 0.07; lamp.add(c); });
    const snoer = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 6), M("#222")); snoer.position.y = -0.17; lamp.add(snoer); lamp.position.set((S.x0 + S.x1) / 2, y + H, -6.4); D.add(lamp); }
  // (Bob 5-12) om mee te spelen (src/keukendoen.js): de modellen en de verpakte plakken
  uit.G = G; uit.bierG = bierG; uit.verpakking = verpakking; uit.WB = WB;
  return uit;
}
