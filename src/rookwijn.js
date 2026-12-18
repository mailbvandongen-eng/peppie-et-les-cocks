// Jan en Nicole bij de steigertalk (Bob 5-12): sigaretten bietsen, wijn, van de stoel vallen, en boeren en scheten.
// - Zit Jan of Nicole er alleen (zonder de ander), dan vraagt hij of zij steeds een sigaret aan Paul of Dave: de hand omhoog naar hem toe,
//   hij gooit het pakje Marlboro, ze trekt er met de lippen een sigaret uit, gooit het pakje terug, steekt op (aansteker) en rookt: af en toe
//   een trek (de hand naar de mond, het puntje gloeit, daarna rook uit de mond), en de sigaret brandt korter. Op = wegschieten naar het water,
//   en na een poosje vraagt hij een nieuwe. Zitten ze er allebei, dan vragen ze niets.
// - Nicole drinkt witte wijn uit een glas (de fles staat naast haar stoel), rustig. Jan drinkt rode wijn uit de fles, en hij zuipt als een ketter:
//   een slok om de paar seconden. Is de fles leeg, dan valt hij van zijn stoel: hij wankelt, glijdt naar voren op zijn kont op de steiger (de lege
//   fles valt en blijft liggen), ligt even, krabbelt op (LayToIdle), pakt geknield een nieuwe fles van naast zijn stoel (PickUp_Kneeling) en gaat
//   weer zitten (Sitting_Enter). Zo valt hij bij elke fles een keer.
// - Boeren en scheten (echte opnames, Freesound CC0) met enige regelmaat, bij wie het doet (links/rechts en zachter verderop; Jan het vaakst),
//   met een klein gebaar van het lijf (hoofd omhoog bij een boer, een bil op bij een scheet). Opent iemand de chat om te typen, dan stoppen ze
//   meteen en komt er niets nieuws, net als de stemmen (src/steigertalk.js).
// Alle getallen staan in assets/gedrag.json, steigertalk (met uitleg). Alleen beeld en geluid: geen tekst in beeld.
import * as THREE from "three";
import { V, tussen, bereik, klem, glad, kortsteHoek } from "./wiskunde.js";

const KANTEL = 0.75;   // zo ver (rad) leunt hij achterover als hij op zijn kont op de steiger zit (zoals bij de stoelbreuk, src/stoelbreuk.js)
const UP = V(0, 1, 0), Z = V(0, 0, 1);

/**
 * W, scene, leven (src/leven.js), geluid (main.js: speel, speelBij), fx (src/effecten.js), laadModel(pad) -> scene,
 * zitWeer(w): zet w weer op zijn eigen stoel (src/steigertalk.js zetZitten).
 */
export async function maakRookWijn({ W, scene, leven, geluid, fx, laadModel, zitWeer }) {
  const G = () => W.gedrag?.steigertalk ?? {};
  const laad = async (pad) => { const s = (await laadModel(pad)).clone(true); s.traverse((o) => { if (o.isMesh) o.castShadow = true; }); s.userData.pad = pad; return s; };
  const [SIG, PAK, ROOD, WIT, GLAS] = await Promise.all(["drank/sigaret.glb", "spullen/marlboro-pakje.glb" /* (17-12) Pauls rode pakje (PR #130), met een dekseltje dat opengaat; ook op de buitentafel (src/paulspullen.js) */, "drank/wijnfles-rood.glb", "drank/wijnfles-wit.glb", "drank/wijnglas-wit.glb"].map(laad));
  const kopie = (o) => { const c = o.clone(true); c.userData = { ...o.userData }; c.visible = true; scene.add(c); dingen.push(c); return c; };
  const dingen = [];   // alles wat deze ronde in de scène staat (weg bij stop)

  // ---------- de sigaret: het filter op z = 0, 8,4 cm lang langs +z; het stuk voorbij het filter (27 %) brandt korter ----------
  function maakSigaret() { const g = kopie(SIG); let mesh = null; g.traverse((o) => { if (!mesh && o.isMesh) mesh = o; });
    mesh.geometry = mesh.geometry.clone(); const P = mesh.geometry.attributes.position; let z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    // (Bob 6-12: de sigaret was op geen enkel beeld te zien) een gloeiend puntje aan het brandende eind: zo zie je hem ook van een paar meter
    const gloed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff5a12", toneMapped: false })); gloed.position.z = z1; gloed.scale.z = 0.6; g.add(gloed);
    g.userData.sig = { mesh, P, oud: Float32Array.from({ length: P.count }, (_, i) => P.getZ(i)), z0, z1, kort: 0, gloed }; return g; }
  /** Hoe ver hij op is: 0 = net aan, 1 = op (dan is er 80 % van het papier weg). */
  function brand(g, f) { const S = g.userData.sig, kort = klem(f, 0, 1) * 0.8; if (Math.abs(kort - S.kort) < 0.004) return; S.kort = kort; const F = S.z0 + (S.z1 - S.z0) * 0.27;
    for (let i = 0; i < S.P.count; i++) { const z = S.oud[i]; S.P.setZ(i, z > F ? F + (z - F) * (1 - kort) : z); } S.P.needsUpdate = true; S.mesh.geometry.computeBoundingSphere(); const F2 = S.z0 + (S.z1 - S.z0) * 0.27; S.gloed.position.z = F2 + (S.z1 - F2) * (1 - kort); }
  const lengte = (g) => 0.084 * (1 - 0.73 * (g.userData.sig?.kort ?? 0));
  const punt = (g) => g.localToWorld(V(0, 0, lengte(g)));

  // ---------- het lijf: richtingen en plekken (wereld) ----------
  const voor = (w) => V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y));
  const links = (w) => V(Math.cos(w.g.rotation.y), 0, -Math.sin(w.g.rotation.y));
  const lip = (w) => w.m.lippen?.() ?? w.m.plek("DEF-head").addScaledVector(voor(w), 0.11);
  const plek = {
    vang: (w) => w.m.plek("DEF-upper_armL").addScaledVector(voor(w), 0.33).addScaledVector(UP, -0.12).addScaledVector(links(w), 0.05),
    hoog: (w) => plek.vang(w).addScaledVector(UP, 0.14).addScaledVector(voor(w), 0.04),
    zak: (w) => w.m.plek("DEF-hips").addScaledVector(links(w), 0.17).addScaledVector(voor(w), 0.2).addScaledVector(UP, 0.03),
    mond: (w) => lip(w).addScaledVector(voor(w), 0.055).addScaledVector(UP, -0.07).addScaledVector(links(w), 0.045),
    pakMond: (w) => lip(w).addScaledVector(voor(w), 0.1).addScaledVector(UP, -0.09),
    knie: (w) => w.m.plek("DEF-shinL").addScaledVector(UP, 0.09).addScaledVector(voor(w), -0.02),
  };
  const knijp = (w) => w.m.plek("DEF-f_index02L").lerp(w.m.plek("DEF-thumb03L"), 0.5);   // tussen duim en wijsvinger van de linkervuist
  /** De linkerhand naar doel (wereld), de elleboog naar buiten en omlaag. */
  const armL = (w, doel) => w.m.arm("L", doel, V(0, -1, 0).addScaledVector(links(w), 0.6));
  /** Een pad langs sleutelpunten [[t, punt]] (t 0..1), vloeiend. */
  const pad = (t, l) => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const [t0, a] = l[i - 1], [t1, b] = l[i]; return a.clone().lerp(b, glad(klem((t - t0) / Math.max(1e-6, t1 - t0), 0, 1))); } return l[l.length - 1][1].clone(); };
  /** Draai hoofd en nek naar p (na de mixer, vóór leven: die telt er zijn eigen kijken bij op). k = hoeveel. */
  const qP = new THREE.Quaternion(), qY = new THREE.Quaternion();
  function kijk(w, p, k) { if (!p || k <= 0.01) return; const a = klem(kortsteHoek(Math.atan2(p.x - w.g.position.x, p.z - w.g.position.z) - w.g.rotation.y), -1.1, 1.1) * k; w.m.object.updateMatrixWorld(true);
    for (const [n, f] of [["DEF-neck", 0.4], ["DEF-head", 0.6]]) { const b = w.m.object.getObjectByName(n); if (!b) continue; b.parent.getWorldQuaternion(qP); qY.setFromAxisAngle(UP, a * f); b.quaternion.premultiply(qP).premultiply(qY).premultiply(qP.invert()); b.updateWorldMatrix(false, true); } }
  /** Een voorwerp in de linkervuist (het pakje), rechtop met de voorkant naar het lijf. */
  function inVuistL(w, o) { const h = w.m.plek("DEF-handL").lerp(w.m.plek("DEF-f_middle01L"), 0.6); o.position.copy(h).add(V(0, -0.05, 0)); o.rotation.set(0, w.g.rotation.y + Math.PI, 0); o.updateMatrixWorld(true); w.m.vuist("L"); }
  /** De sigaret neerzetten: "hand" (tussen duim en wijsvinger, naar voren) of "lip" (in de mondhoek, schuin omlaag), of ertussen (k: 0 = hand, 1 = lip). */
  function zetSigaret(w, g, k) { const f = voor(w), l = links(w), P = knijp(w), d1 = f.clone().multiplyScalar(0.75).addScaledVector(l, 0.45).addScaledVector(UP, 0.25).normalize();   // in de hand: naar voren en een beetje naar buiten, het puntje iets omhoog
    const d2 = f.clone().multiplyScalar(0.9).addScaledVector(l, 0.25).addScaledVector(UP, -0.3).normalize(), d = d1.lerp(d2, k).normalize();
    const a = P.addScaledVector(d1, 0.012),   /* (Bob 6-12) iets verder uit de vingers: eerst zat hij er bijna helemaal in */ b = lip(w).addScaledVector(f, 0.004).addScaledVector(l, 0.012);
    g.position.copy(a.lerp(b, k)); g.quaternion.setFromUnitVectors(Z, d); g.updateMatrixWorld(true); }
  /** Een worp in een boog van a naar b (t 0..1, hoogte h). */
  const boog = (a, b, t, h) => a.clone().lerp(b, t).addScaledVector(UP, 4 * h * t * (1 - t));
  const rook = (p, v, o = {}) => fx?.deeltje(p, { leven: o.leven ?? 2.2, kleur: o.kleur ?? "#d2d5d8", r0: o.r0 ?? 0.008, r1: o.r1 ?? 0.09, v, a: o.a ?? 0.22 });

  // ---------- de staat van deze ronde ----------
  const R = { aan: false, wie: [], S: new Map(), roker: null, boerT: 0, scheetT: 0, bronnen: [], gespeeld: [], gestopt: 0, laatste: -9 };
  const S = (w) => { let s = R.S.get(w); if (!s) R.S.set(w, (s = {})); return s; };
  const naam = (w) => w?.m?.naam;
  const zit = (w) => w && !w.extern && w.g.visible && w.zit && !w.valt;

  /** De plekken naast een stoel op de steiger (de hoogte van het dek eronder). */
  const opDek = (p) => { const y = W.opSteiger?.(p.x, p.z) ?? W.vloer?.(p.x, p.z) ?? p.y; return p.setY(y); };
  function naastStoel(w, rechts, naar = 0) { const s = S(w).stoel; return opDek(s.p.clone().addScaledVector(links(w), rechts ? -0.42 : 0.42).addScaledVector(voor(w), naar)); }

  // ---------- wijn ----------
  function nieuweFles(w) { const s = S(w); s.fles = bereik(G().jan_fles_slokken, Math.round(tussen(8, 12))); w.geenSlok = false; }
  function zetVoorraad(w) { const s = S(w); for (const d of s.voorraad ?? []) d.removeFromParent(); s.voorraad = [];
    const n = Math.max(1, G().jan_voorraad ?? 2); for (let i = 0; i < n; i++) { const d = kopie(ROOD), p = naastStoel(w, true, -0.05 + i * 0.09).addScaledVector(links(w), -0.06 * i); d.position.copy(p); d.rotation.set(0, tussen(0, 6.28), 0); s.voorraad.push(d); } }
  /** De lege fles valt uit zijn hand en blijft op de steiger liggen (de oudste gaat weg als er te veel liggen). */
  function laatVallen(w, d) { const s = S(w); s.lege ??= []; if (!d) return; d.removeFromParent(); scene.add(d); if (!dingen.includes(d)) dingen.push(d);
    const doel = naastStoel(w, false, tussen(0.15, 0.55)).add(V(0, 0.036, 0)), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, tussen(0, 6.28), 0, "YXZ"));
    s.valFles = { d, van: d.position.clone(), q0: d.quaternion.clone(), doel, q, t: 0 }; s.lege.push(d);
    while (s.lege.length > Math.max(1, G().jan_lege_max ?? 4)) { const o = s.lege.shift(); o.removeFromParent(); } }

  // ---------- van de stoel vallen (Jan) ----------
  function begintVal(w, stoelWeg = false) { const s = S(w), m = w.m; if (s.val) return;
    const r = s.rook; if (!stoelWeg && r && !["rook", "wacht"].includes(r.fase)) return;   // niet midden in het bietsen (een weggeschopte stoel wacht niet)
    w.valt = true; w.zit = false; w.houding = null; w.klets = false; w.linksBezig = !!r?.sig && r.fase === "rook";
    const d = w.eigen; w.eigen = null; laatVallen(w, d); leven.los(w);
    const yaw = w.g.rotation.y; w.g.updateMatrixWorld(true); const heup0 = m.heup.getWorldPosition(V());
    w.g.rotation.order = "YXZ"; w.g.rotation.set(-KANTEL, yaw, 0); w.g.updateMatrixWorld(true); const zv = m.zitvlak(), hp = m.heup.getWorldPosition(V()); const dz = zv ? hp.y - zv.y : 0.12;
    w.g.rotation.set(0, yaw, 0); w.g.updateMatrixWorld(true);
    const naar = heup0.clone().addScaledVector(voor(w), 0.34), dek = opDek(naar.clone()).y;
    s.val = { fase: stoelWeg ? "glijd" : "wankel", t: 0, yaw, heup0, eind: naar.setY(dek + dz), dek, stoelWeg }; if (!stoelWeg) geluid.speel("fles-neer", { gain: 0.7, rate: 0.85 }); }
  function plaats(w, kantel, doel) { w.g.rotation.order = "YXZ"; w.g.rotation.set(-kantel, S(w).val.yaw, 0); w.g.updateMatrixWorld(true); w.g.position.add(doel.clone().sub(w.m.heup.getWorldPosition(V()))); }
  /** Een stap van het vallen (in plaats van leven.stap). Geeft true zolang hij bezig is. */
  function stapVal(w, dt) { const s = S(w), B = s.val, m = w.m, g = G(); if (!B) return false; B.t += dt; leven.los(w);   // los: zijn hand is leeg; leven.ruimOp laat niets verdwijnen
    if (B.fase === "wankel") { const k = Math.min(1, B.t / 0.9); for (const [n, a] of [["DEF-spine001", 0.07], ["DEF-spine003", 0.1], ["DEF-head", 0.12]]) m.object.getObjectByName(n)?.rotateZ(Math.sin(B.t * 7.5) * a * k);
      if (B.t >= 0.9) { B.fase = "glijd"; B.t = 0; } }
    else if (B.fase === "glijd") { const k = Math.min(1, B.t / 0.5), e = k * k; plaats(w, KANTEL * e, B.heup0.clone().lerp(B.eind, e));
      if (k >= 1) { geluid.speel("boef", { gain: 0.9, rate: 0.75 }); geluid.speel("oef", { gain: 0.8, rate: 0.8 }); B.fase = "grond"; B.t = 0; B.grond = bereik(g.jan_grond_s, 2); } }
    else if (B.fase === "grond") { plaats(w, KANTEL, B.eind.clone()); if (B.t > B.grond) { B.pin = m.heup.getWorldPosition(V()); m.zet("opstaan", 1, 0); B.fase = "op"; B.t = 0; } }
    else if (B.fase === "op") { const k = Math.min(1, B.t / 0.3); w.g.rotation.set(-KANTEL * (1 - k), B.yaw, 0); w.g.position.y = B.dek;
      if (B.t < 0.35) { w.g.updateMatrixWorld(true); const hp = m.heup.getWorldPosition(V()); w.g.position.x += B.pin.x - hp.x; w.g.position.z += B.pin.z - hp.z; }
      if (B.t > 1.45 && B.stoelWeg) { m.zet("staan"); w.g.rotation.order = "XYZ"; w.g.rotation.set(0, B.yaw, 0); s.val = null; w.valt = false; w.staat = true; return false; }   // (Bob 6-12) zijn stoel is weg: hij blijft staan (gaat weer zitten als er een stoel staat)
      if (B.t > 1.45) { m.zet("staan"); w.g.rotation.order = "XYZ"; w.g.rotation.set(0, B.yaw, 0); B.fase = "draai"; B.t = 0; B.doelFles = s.voorraad?.[0] ?? null;
        B.naar = B.doelFles ? Math.atan2(B.doelFles.position.x - w.g.position.x, B.doelFles.position.z - w.g.position.z) : B.yaw; } }
    else if (B.fase === "draai" || B.fase === "terug") { const doel = B.fase === "draai" ? B.naar : B.yaw, k = Math.min(1, B.t / 0.5); w.g.rotation.y = (B.van ??= w.g.rotation.y) + kortsteHoek(doel - B.van) * glad(k); m.zet("staan");
      if (B.fase === "terug" && B.fles) leven.inHand(m, B.fles, { yaw: w.g.rotation.y });
      if (k >= 1) { B.van = null; B.t = 0; if (B.fase === "draai") { B.fase = "pak"; m.zet("knielPak", 1, 0); B.laagste = Infinity; } else { B.fase = "zit"; m.zet("gaanZitten", 1, 0); B.staP = w.g.position.clone(); } } }
    else if (B.fase === "pak") { const a = m.actie, hand = m.plek("DEF-handR"), duur = a?.getClip().duration ?? 2.5;
      if (!B.fles) { if (hand.y < B.laagste - 0.002) B.laagste = hand.y; else if (B.laagste < Infinity && hand.y > B.laagste + 0.015 || B.t > duur * 0.6) { B.fles = B.doelFles ?? kopie(ROOD); s.voorraad = (s.voorraad ?? []).filter((x) => x !== B.fles); geluid.speel("fles-neer", { gain: 0.4, rate: 1.2 }); } }
      if (B.fles) leven.inHand(m, B.fles, { yaw: w.g.rotation.y });
      if (B.t > duur - 0.05) { m.zet("staan"); B.fase = "terug"; B.t = 0; } }
    else if (B.fase === "zit") { const duur = m.actie?.getClip().duration ?? 1.2, k = Math.min(1, B.t / duur); w.g.position.lerpVectors(B.staP, S(w).stoel.p, glad(k)); if (B.fles) leven.inHand(m, B.fles, { yaw: w.g.rotation.y });
      if (k >= 1) { const fles = B.fles ?? kopie(ROOD); s.val = null; w.valt = false; zitWeer(w); w.eigen = fles; nieuweFles(w); if (!s.voorraad?.length) zetVoorraad(w); return false; } }
    // de lege fles valt en rolt nog even
    return true; }
  function stapFles(w, dt) { const F = S(w).valFles; if (!F) return; F.t += dt; const k = Math.min(1, F.t / 0.45); F.d.position.copy(F.van).lerp(F.doel, k); F.d.position.y = F.van.y + (F.doel.y - F.van.y) * k * k; F.d.quaternion.copy(F.q0).slerp(F.q, k); if (k >= 1) S(w).valFles = null; }

  // ---------- sigaretten bietsen en roken ----------
  const gevers = () => R.wie.filter((x) => ["paul", "dave"].includes(naam(x)) && zit(x));
  function stapRook(w, dt, speler) { const s = S(w), r = s.rook; if (!r) return; const g = G(); r.t += dt;
    const sig = r.sig, gv = r.gever;
    if (sig && r.fase !== "uit") { brand(sig, r.op); if (r.fase !== "vraag" && r.fase !== "pak" && r.fase !== "gooi" && r.fase !== "neem" && r.fase !== "terug" && r.fase !== "steek") r.op += dt / (r.duur ?? 80); }
    if (w.valt) { if (sig) { zetSigaret(w, sig, 0); w.m.vuist("L"); } return; }   // hij valt: de sigaret gaat mee in zijn vuist
    switch (r.fase) {
      case "wacht": { w.linksBezig = false; if ((r.wacht -= dt) > 0) break; const l = gevers(), beste = l.filter((x) => x !== speler); const k = (beste.length ? beste : l)[Math.floor(Math.random() * (beste.length || l.length))];
        if (!k || S(k).geeft) { r.wacht = 2; break; } r.gever = k; S(k).geeft = true; r.fase = "vraag"; r.t = 0; break; }
      case "vraag": { w.linksBezig = true; const k = glad(Math.min(1, r.t / 0.5)), naar = gv.g.position.clone().sub(w.g.position).setY(0).normalize();
        armL(w, plek.zak(w).lerp(plek.vang(w).addScaledVector(naar, 0.12).addScaledVector(UP, 0.07), k)); if (r.t > 1.2) { r.fase = "pak"; r.t = 0; } break; }
      case "pak": { w.linksBezig = gv.linksBezig = true; armL(w, plek.vang(w)); const k = glad(Math.min(1, r.t / 0.7)); armL(gv, plek.zak(gv).lerp(plek.vang(gv), k));
        if (r.t > 0.2) { r.pak ??= kopie(PAK); inVuistL(gv, r.pak); } if (r.t > 0.8) { r.fase = "gooi"; r.t = 0; r.los = null; } break; }
      case "gooi": { w.linksBezig = gv.linksBezig = true; const vang = plek.vang(w).addScaledVector(UP, 0.04);
        if (!r.los) { const k = Math.min(1, r.t / 0.25); armL(gv, plek.vang(gv).lerp(plek.hoog(gv), glad(k))); inVuistL(gv, r.pak); armL(w, vang); if (k >= 1) { r.los = { van: r.pak.position.clone(), t: 0 }; geluid.speel("zwiep", { gain: 0.35, rate: 1.3 }); } }
        else { r.los.t += dt; const k = Math.min(1, r.los.t / 0.55); armL(gv, plek.hoog(gv).lerp(plek.zak(gv), glad(k))); armL(w, vang); w.m.vuist("L"); r.pak.position.copy(boog(r.los.van, w.m.plek("DEF-handL").lerp(w.m.plek("DEF-f_middle01L"), 0.6).add(V(0, -0.05, 0)), k, 0.3)); r.pak.rotation.y += dt * 9;
          if (k >= 1) { gv.linksBezig = false; r.fase = "neem"; r.t = 0; } } break; }
      case "neem": { w.linksBezig = true; armL(w, pad(r.t / 1.6, [[0, plek.vang(w)], [0.3, plek.pakMond(w)], [0.6, plek.pakMond(w)], [0.85, plek.vang(w)], [1, plek.vang(w)]])); inVuistL(w, r.pak);
        { const dk = r.pak.getObjectByName("deksel"); if (dk) dk.rotation.x = -1.9 * glad(klem((r.t - 0.1) / 0.3, 0, 1)) * (1 - glad(klem((r.t - 1.05) / 0.35, 0, 1))); }   // (17-12) het dekseltje open voor de mond, en weer dicht
        if (r.t > 0.75 && !r.sig) { r.sig = maakSigaret(); r.op = 0; r.duur = bereik(g.sigaret_s, 80); } if (r.sig) zetSigaret(w, r.sig, 1);
        if (r.t > 1.6) { r.fase = "terug"; r.t = 0; r.los = null; } break; }
      case "terug": { w.linksBezig = gv.linksBezig = true; zetSigaret(w, r.sig, 1); const vang = plek.vang(gv).addScaledVector(UP, 0.04);
        if (!r.los) { const k = Math.min(1, r.t / 0.25); armL(w, plek.vang(w).lerp(plek.hoog(w), glad(k))); inVuistL(w, r.pak); armL(gv, plek.zak(gv).lerp(vang, glad(Math.min(1, r.t / 0.25)))); if (k >= 1) { r.los = { van: r.pak.position.clone(), t: 0 }; } }
        else { r.los.t += dt; const k = Math.min(1, r.los.t / 0.55); armL(w, plek.hoog(w).lerp(plek.knie(w), glad(k))); armL(gv, vang); gv.m.vuist("L");
          if (k < 1) { r.pak.position.copy(boog(r.los.van, gv.m.plek("DEF-handL").lerp(gv.m.plek("DEF-f_middle01L"), 0.6).add(V(0, -0.05, 0)), k, 0.3)); r.pak.rotation.y -= dt * 9; }
          else { const k2 = Math.min(1, (r.los.t - 0.55) / 0.5); inVuistL(gv, r.pak); armL(gv, vang.lerp(plek.zak(gv), glad(k2))); if (k2 >= 1) { r.pak.removeFromParent(); r.pak = null; gv.linksBezig = false; S(gv).geeft = false; r.gever = null; r.fase = "steek"; r.t = 0; } } } break; }
      case "steek": { w.linksBezig = true; const k = r.t / 1.7, tip = punt(r.sig);
        armL(w, pad(k, [[0, plek.knie(w)], [0.3, tip.clone().addScaledVector(UP, -0.05).addScaledVector(voor(w), -0.02)], [0.62, tip.clone().addScaledVector(UP, -0.05).addScaledVector(voor(w), -0.02)], [0.75, plek.mond(w)], [1, plek.knie(w)]])); w.m.vuist("L");
        zetSigaret(w, r.sig, k < 0.72 ? 1 : 1 - glad(klem((k - 0.72) / 0.2, 0, 1)));
        if (k > 0.35 && !r.vuur) { r.vuur = true; geluid.speelBij?.("talk/aansteker", tip, { gain: 0.6 }); }
        if (r.vuur && k < 0.62 && Math.random() < dt * 25) fx?.deeltje(tip, { leven: 0.18, kleur: Math.random() < 0.5 ? "#ffb347" : "#ffe08a", licht: true, r0: 0.01, r1: 0.025, v: V(0, 0.15, 0) });
        if (k > 0.62 && !r.pufje) { r.pufje = true; for (let i = 0; i < 4; i++) rook(lip(w).addScaledVector(voor(w), 0.03), voor(w).multiplyScalar(0.25).add(V(tussen(-0.05, 0.05), 0.08, tussen(-0.05, 0.05))), { r0: 0.02, r1: 0.18, leven: 1.6, a: 0.28 }); }
        if (k >= 1) { r.fase = "rook"; r.t = 0; r.vuur = r.pufje = false; r.trekT = bereik(g.trek_s, 8); } break; }
      case "rook": { w.linksBezig = true; let aan = 0;
        if (r.trek) { r.trek.t += dt; const k = r.trek.t / 2.2; armL(w, pad(k, [[0, plek.knie(w)], [0.3, plek.mond(w)], [0.65, plek.mond(w)], [0.95, plek.knie(w)], [1, plek.knie(w)]]));
          aan = k < 0.2 ? 0 : k < 0.3 ? (k - 0.2) / 0.1 : k < 0.65 ? 1 : k < 0.75 ? 1 - (k - 0.65) / 0.1 : 0;
          if (k > 0.35 && k < 0.6 && Math.random() < dt * 20) fx?.deeltje(punt(r.sig), { leven: 0.15, kleur: "#ff7a2e", licht: true, r0: 0.006, r1: 0.014, v: V(0, 0.02, 0) });   // het puntje gloeit bij de trek
          if (k > 1.25) { for (let i = 0; i < 6; i++) rook(lip(w).addScaledVector(voor(w), 0.03), voor(w).multiplyScalar(tussen(0.2, 0.4)).add(V(tussen(-0.06, 0.06), tussen(0.04, 0.12), tussen(-0.06, 0.06))), { r0: 0.025, r1: tussen(0.18, 0.3), leven: tussen(1.5, 2.4), a: 0.3 });
            r.trek = null; r.trekT = bereik(g.trek_s, 8); r.op += 0.04; } }
        else { armL(w, plek.knie(w)); if ((r.trekT -= dt) <= 0) r.trek = { t: 0 }; }
        w.m.vuist("L"); zetSigaret(w, r.sig, aan);
        if (!r.trek && Math.random() < dt * 5) rook(punt(r.sig), V(tussen(-0.02, 0.02), tussen(0.1, 0.16), tussen(-0.02, 0.02)));   // een dun sliertje van het puntje
        if (r.op >= 1 && !r.trek) { r.fase = "uit"; r.t = 0; r.weg = null; } break; }
      case "uit": { const k = Math.min(1, r.t / 0.4);   // wegschieten, richting het water
        if (!r.weg) { armL(w, plek.knie(w).lerp(plek.vang(w).addScaledVector(voor(w), 0.1), glad(k))); w.m.vuist("L"); zetSigaret(w, r.sig, 0); if (k >= 1) { r.weg = { van: r.sig.position.clone(), naar: r.sig.position.clone().addScaledVector(voor(w), tussen(2, 3)).setY(0), t: 0 }; geluid.speel("zwiep", { gain: 0.2, rate: 1.6 }); } }
        else { r.weg.t += dt; const k2 = Math.min(1, r.weg.t / 0.8); armL(w, plek.vang(w).lerp(plek.knie(w), glad(k2))); r.sig.position.copy(boog(r.weg.van, r.weg.naar, k2, 0.5)); r.sig.rotateX(dt * 14);
          if (k2 >= 1) { r.sig.removeFromParent(); r.sig = null; r.op = 0; r.fase = "wacht"; r.wacht = bereik(g.sigaret_pauze_s, 10); r.rookte = (r.rookte ?? 0) + 1; w.linksBezig = false; } } break; }
    } }

  // ---------- boeren en scheten ----------
  function speelGeluid(soort, wie = null) { const g = G(), l = R.wie.filter((x) => !x.extern && x.g.visible && (x.zit || x.valt)); if (!l.length) return null;
    if (!wie) { const gew = l.map((x) => (naam(x) === "jan" ? (soort === "boer" ? g.jan_boer_gewicht ?? 3 : g.jan_scheet_gewicht ?? 2) : 1)); let som = gew.reduce((a, b) => a + b, 0), r = Math.random() * som; wie = l[l.length - 1]; for (let i = 0; i < l.length; i++) if ((r -= gew[i]) <= 0) { wie = l[i]; break; } }
    const n = soort === "boer" ? 6 : 6, keuze = `talk/${soort}-${1 + Math.floor(Math.random() * n)}`, p = wie.m.plek(soort === "boer" ? "DEF-head" : "DEF-hips");
    const bron = geluid.speelBij?.(keuze, p, { gain: soort === "boer" ? g.boer_gain ?? 0.85 : g.scheet_gain ?? 0.9, rate: tussen(0.92, 1.08) });
    R.gespeeld.push({ soort, wie: naam(wie), naam: keuze, t: performance.now() }); R.laatste = R.tijd;
    if (bron) { R.bronnen.push(bron); bron.onended = () => { R.bronnen = R.bronnen.filter((x) => x !== bron); }; }
    S(wie).cue = { soort, t: 0, duur: soort === "boer" ? 0.9 : 1.1, kant: Math.random() < 0.5 ? 1 : -1 }; return keuze; }
  /** Het lijf doet mee (na de mixer, vóór leven): een boer = borst vooruit, hoofd omhoog; een scheet = een bil op (heupen en rug opzij). */
  function stapCue(w, dt) { const c = S(w).cue; if (!c) return; c.t += dt; if (c.t >= c.duur) { S(w).cue = null; return; } const k = Math.sin(Math.PI * c.t / c.duur), o = (n) => w.m.object.getObjectByName(n);
    if (c.soort === "boer") { o("DEF-spine003")?.rotateX(-0.12 * k); o("DEF-head")?.rotateX(-0.25 * k); }
    else { o("DEF-spine")?.rotateZ(0.14 * k * c.kant); o("DEF-spine002")?.rotateZ(-0.1 * k * c.kant); }
    w.m.object.updateMatrixWorld(true); }

  return {
    /** Welke drank krijgt w bij de steigertalk: Jan een fles rode wijn, Nicole een glas witte wijn; anderen null (die houden hun bier of Fristi). */
    drank(w) { const n = naam(w); return n === "jan" ? kopie(ROOD) : n === "nicole" ? kopie(GLAS) : null; },
    /** De steigertalk begint: wie = iedereen die zit (w.g.position = op zijn stoel). */
    begin(wie) { R.aan = true;   /* de steigertalk roept eerst stop() aan (vóór de dranken: stop haalt alles van deze module weg) */ R.wie = wie; R.tijd = 0; const g = G(); R.boerT = bereik(g.boer_s, 30); R.scheetT = bereik(g.scheet_s, 50);
      const jan = wie.find((w) => naam(w) === "jan" && !w.extern), nicole = wie.find((w) => naam(w) === "nicole" && !w.extern);
      for (const w of wie) { if (w.extern) continue; S(w).stoel = { p: w.g.position.clone(), yaw: w.g.rotation.y }; }
      if (jan) { jan.slokElke = g.jan_slok_s ?? [3, 7]; nieuweFles(jan); jan.opSlok = () => { if (--S(jan).fles <= 0 && !jan.geenSlok) { jan.geenSlok = true; S(jan).valT = bereik(g.jan_val_na_leeg_s, 4); } if (Math.random() < (g.jan_boer_na_slok ?? 0.2) && R.tijd - R.laatste > 3) speelGeluid("boer", jan); };
        const st = leven.staat?.(jan); if (st) st.slokT = tussen(1, 3); zetVoorraad(jan); }
      if (nicole) { nicole.slokElke = g.nicole_slok_s ?? [18, 40]; const d = kopie(WIT); d.position.copy(naastStoel(nicole, true, 0.05)); d.rotation.set(0, tussen(0, 6.28), 0); }
      // bietsen: alleen wie er zonder de ander zit
      const roker = jan && !nicole ? jan : nicole && !jan ? nicole : null; R.roker = roker; if (roker) S(roker).rook = { fase: "wacht", wacht: bereik(g.sigaret_eerste_s, 8), t: 0, op: 0, rookte: 0 }; },
    /** Na de mixer, vóór leven.stap: het lijf bij een boer of scheet, en het kijken bij het bietsen. Geeft true als w valt (dan geen leven.stap). */
    voorLeven(w, dt) { if (!R.aan) return false; stapCue(w, dt); stapFles(w, dt);
      const s = S(w); if (s.val) return stapVal(w, dt);
      const r = s.rook; if (r?.gever && ["vraag", "pak", "gooi", "terug"].includes(r.fase)) kijk(w, r.gever.g.position, Math.min(1, r.t * 3));
      for (const x of R.wie) { const rx = S(x).rook; if (rx?.gever === w && ["vraag", "pak", "gooi", "terug"].includes(rx.fase) && rx.t > 0.3) kijk(w, x.g.position, 1); }
      if (naam(w) === "jan" && w.geenSlok && !(leven.staat?.(w)?.slok >= 0) && (s.valT -= dt) <= 0) begintVal(w);
      return false; },
    /** Na leven.stap (en na een mep): de linkerhand met het pakje of de sigaret. */
    naLeven(w, dt, speler) { if (!R.aan) return; if (S(w).rook) stapRook(w, dt, speler); },
    /** Na iedereen: de boeren en scheten. typt = de chat staat open (dan stil en geen nieuwe). */
    stap(dt, typt) { if (!R.aan) return; R.tijd += dt; const g = G();
      if (typt) { if (R.bronnen.length) { for (const b of R.bronnen) try { b.stop(); } catch {} R.bronnen = []; R.gestopt++; } return; }
      if ((R.boerT -= dt) <= 0) { R.boerT = bereik(g.boer_s, 30); if (R.tijd - R.laatste > 2.5) speelGeluid("boer"); else R.boerT = 3; }
      if ((R.scheetT -= dt) <= 0) { R.scheetT = bereik(g.scheet_s, 50); if (R.tijd - R.laatste > 2.5) speelGeluid("scheet"); else R.scheetT = 4; } },
    stop() { for (const b of R.bronnen) try { b.stop(); } catch {} R.bronnen = [];
      for (const w of R.wie) { const s = S(w); if (s.val) { w.g.rotation.order = "XYZ"; w.g.rotation.set(0, s.val.yaw, 0); w.valt = false; } w.linksBezig = false; w.slokElke = null; w.geenSlok = false; w.opSlok = null; }
      for (const d of dingen) d.removeFromParent(); dingen.length = 0; R.S.clear(); R.wie = []; R.roker = null; R.aan = false; },
    /** (Bob 6-12) w doet niet meer mee (jij staat op, de rest blijft zitten): zijn sigaret en val weg. */
    laat(w) { const s = R.S.get(w); if (s?.rook?.sig) s.rook.sig.removeFromParent?.(); if (s?.val) { w.g.rotation.order = "XYZ"; w.g.rotation.set(0, s.val.yaw, 0); w.valt = false; }
      w.linksBezig = false; w.slokElke = null; w.geenSlok = false; w.opSlok = null; R.S.delete(w); R.wie = R.wie.filter((x) => x !== w); if (R.roker === w) R.roker = null;
      for (const x of R.wie) { const r = R.S.get(x)?.rook; if (r?.gever === w) Object.assign(r, { fase: "wacht", wacht: 3, t: 0, gever: null }); } },
    /** Valt w nu (dan stapt de steigertalk hem niet zelf)? */
    valt: (w) => !!S(w).val,
    /** (Bob 6-12) zijn stoel wordt onder hem weggeschopt of weggehaald: hij valt op de steiger en blijft daarna staan (niet meer zweven). Ook als Jan/Nicole-dingen uit staan. */
    valVanStoel(w) { if (S(w).val || w.extern) return false; begintVal(w, true); return true; },
    // ---------- voor de tests (tools/talkjn.cjs) ----------
    toestand(w) { const s = S(w); return { rook: s.rook ? { fase: s.rook.fase, op: +(s.rook.op ?? 0).toFixed(2), rookte: s.rook.rookte ?? 0, sigaret: !!s.rook.sig, gever: naam(s.rook.gever) } : null, fles: s.fles ?? null, leeg: !!w.geenSlok, val: s.val?.fase ?? null, lege: s.lege?.length ?? 0, voorraad: s.voorraad?.length ?? 0 }; },
    get roker() { return R.roker; },
    get gespeeld() { return R.gespeeld; },
    get gestopt() { return R.gestopt; },
    get spelend() { return R.bronnen.length; },
    /** De fles van w is nu leeg (de test hoeft niet te wachten). */
    leeg(w) { const s = S(w); s.fles = 0; w.geenSlok = true; s.valT = 0.1; },
    /** Nu een boer of scheet (van wie, of willekeurig). */
    nu: (soort, wie = null) => speelGeluid(soort, wie),
    sigaret: (w) => S(w).rook?.sig ?? null,
    /** (voor de schermafbeeldingen) w rookt nu, met een trek op k (0..1 van de trek: 0,3-0,65 = aan de mond), of null = de hand op de knie. */
    zetRook(w, k = null, op = 0.25) { const s = S(w); s.rook ??= { fase: "wacht", wacht: 1, t: 0, op: 0, rookte: 0 }; const r = s.rook; if (!r.sig) r.sig = maakSigaret();
      Object.assign(r, { fase: "rook", t: 0, op, duur: 1e4, trek: k == null ? null : { t: k * 2.2 }, trekT: 1e4 }); w.linksBezig = true; },
  };
}
