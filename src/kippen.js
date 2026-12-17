// De kippen: een troep die los over het gras en de steigers loopt. Witte, bruine, lavendelgrijze, zwarte, patrijskleurige,
// zwarte met een witte krullenbol, en een haan. Ze pikken, scharrelen, rennen weg als je op ze af rent, en ze zijn gek op
// verrassingen: af en toe ligt er iets roze in het gras (zie de foto's van Bob) en dan stormt de hele troep erop af.
import * as THREE from "three";
import { V, tussen, kortsteHoek, afstandXZ } from "./wiskunde.js";
import { laadGlb } from "./lader.js";


// de soorten: de kleur van de veren (de kam, de lellen en de poten blijven zoals ze zijn)
const SOORTEN = [
  { kleur: null }, { kleur: null }, // roodbruin, zoals het model
  { kleur: "#f1eee6" }, { kleur: "#f1eee6" }, { kleur: "#f1eee6" }, // wit
  { kleur: "#c48d52" }, // licht bruin
  { kleur: "#8c8f99" }, { kleur: "#8c8f99" }, // lavendelgrijs
  { kleur: "#26282c" }, // zwart
  { kleur: "#202226", kuif: true }, { kleur: "#232529", kuif: true }, // zwart met een witte krullenbol
  { kleur: "#6a5440", gestreept: true }, // patrijs
];
const HAAN = { kleur: "#7a3514", haan: true };
const CLIPS = { lopen: "walk01", rennen: "run01", fladder: "run01flap", pikken: "peck_idle2", staan: "idle01", schrik: "chicken_scared01",
  vallen: "flap_falling", zak: "chicken_squat_start", zit: "chicken_squat_cycle01" };   // + de madentafel, krabbelen en stofbaden (src/madentafel.js, lokaal 2-12)
let MODEL = null, ANIMS = [], BRON = null; const KLEURMAT = {};
const DRIJF = -0.2;   // een drijvende kip: de poten en de buik onder water, rug, staart en kop erboven (S8, lokaal 1-12)

/** Het model laden (Sketchfab, CC BY: "Chicken Model (CS2)" van kill6lucius, zie README). */
async function laadModel() { if (MODEL) return;
  const [{ SkeletonUtils }, g] = await Promise.all([import("../lib/three-addons.js"), laadGlb("dieren/kip.glb")]);
  MODEL = { scene: g.scene, clone: SkeletonUtils.clone }; ANIMS = g.animations; g.scene.traverse((o) => { if (o.isMesh && !BRON) BRON = o.material; }); }
/** Een materiaal met andere veren: de bruine veren krijgen de nieuwe kleur, de rode kam en de grijze poten blijven. */
function verenMat(kleur, gestreept) { const sleutel = kleur + (gestreept ? "s" : ""); if (KLEURMAT[sleutel]) return KLEURMAT[sleutel];
  const img = BRON.map.image, c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, doel = new THREE.Color(kleur), t = [doel.r, doel.g, doel.b].map((v) => Math.pow(v, 1 / 2.2) * 255);
  for (let i = 0; i < p.length; i += 4) { const r = p[i], gg = p[i + 1], b = p[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    const rood = r > 120 && r > gg * 1.9 && r > b * 1.9, grijs = sat < 0.12; if (rood || grijs) continue;
    const l = (0.3 * r + 0.59 * gg + 0.11 * b) / 160, streep = gestreept ? (((i / 4) % c.width) % 9 < 3 ? 0.55 : 1.15) : 1;
    for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, t[k] * l * streep); }
  x.putImageData(d, 0, 0);
  // (lokaal 1-12, plan-snelheid stap 7) telefoon: de gekleurde veren op de helft (256 px): 10 kleuren × 1,4 → 0,35 MB geheugen; een kip is maar 45 cm
  let bron = c; if (matchMedia("(pointer: coarse)").matches && c.width > 256 && !new URLSearchParams(location.search).has("ktx2oud")) { bron = document.createElement("canvas"); bron.width = c.width >> 1; bron.height = c.height >> 1; bron.getContext("2d").drawImage(c, 0, 0, bron.width, bron.height); }
  const tex = new THREE.CanvasTexture(bron); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = BRON.map.flipY;
  const m = BRON.clone(); m.map = tex; return (KLEURMAT[sleutel] = m); }

/** Eén kip: een kopie van het model met eigen bewegingen; ± 45 cm (de haan 55). */
function maakKip(s) {
  const g = new THREE.Group(), o = MODEL.clone(MODEL.scene); if (s.haan) o.scale.setScalar(0.31 / 0.26); g.add(o);   // het bestand is een kip op ware grootte (± 46 cm); de haan is 19 % groter (lokaal 1-12)
  o.traverse((m) => { if (m.isMesh) { m.castShadow = true; if (m.isSkinnedMesh) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; m.boundingSphere = new THREE.Sphere(b.center.clone(), b.radius * 1.8); }   /* (13-12) ruime bol in plaats van altijd tekenen */ if (s.kleur) m.material = verenMat(s.kleur, s.gestreept); } });
  if (s.kuif) { let kop = null; o.traverse((b) => { if (b.isBone && /head/i.test(b.name) && !kop) kop = b; }); const bol = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshStandardMaterial({ color: "#f5f2ea", roughness: 1, flatShading: true }));
    bol.scale.set(1.1, 0.85, 1.1); if (kop) { const w = new THREE.Vector3(); kop.getWorldScale(w); bol.scale.multiplyScalar(1 / w.x); bol.position.set(0, 0.06 / w.x, 0); kop.add(bol); } else { bol.position.set(0, 0.42, 0.12); g.add(bol); } }
  const mixer = new THREE.AnimationMixer(o), acties = {};
  for (const [n, c] of Object.entries(CLIPS)) { const clip = ANIMS.find((a) => a.name === c); if (clip) acties[n] = mixer.clipAction(clip); }
  return { g, mixer, acties, nu: null };
}
const zetActie = (k, n, snel = 1) => { const a = k.acties[n]; if (!a) return; a.timeScale = snel; if (k.nu === n) return; a.reset().play(); if (k.nu && k.acties[k.nu]) k.acties[k.nu].crossFadeTo(a, 0.25, false); k.nu = n; };

export class Kippen {
  /** gebied(x, z) → mag een kip hier staan? grond(x, z) → hoogte. plekken() → een willekeurig punt { x, z } om naartoe te lopen. */
  static laad() { return laadModel(); }
  /** Een beweging van het model spelen (voor src/madentafel.js). */
  speel(k, n, snel = 1) { zetActie(k, n, snel); }
  constructor(scene, { grond, mag, plek, aantal = 16, geluid = null }) {
    this.scene = scene; this.grond = grond; this.mag = mag; this.plek = plek; this.geluid = geluid; this.lijst = []; this.t = 0; this.tel = { water: 0, meerval: 0, rat: 0, kant: 0, nieuw: 0 };   // tellers voor de kip in het water (S8, lokaal 1-12)
    for (let i = 0; i < aantal; i++) { const s = i === 0 ? HAAN : SOORTEN[i % SOORTEN.length], d = maakKip(s), p = plek(); d.g.position.set(p.x, grond(p.x, p.z), p.z); d.g.rotation.y = Math.random() * 6.28; scene.add(d.g);
      d.mixer.update(Math.random() * 3); this.lijst.push({ ...d, s, doel: plek(), wacht: tussen(0, 3), fase: Math.random() * 6, pik: 0, ren: 0, v: 0, fladder: 0 }); }
    // de verrassing: een roze rubberen ding in het gras
    const roze = new THREE.MeshStandardMaterial({ color: "#f2a3a8", roughness: 0.45 }), v = new THREE.Group();
    const schacht = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 6, 12), roze); schacht.position.y = 0.16; v.add(schacht);
    for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 9), roze); b.position.set(k * 0.045, 0.045, 0.02); v.add(b); }
    const rand = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), roze); rand.rotation.x = Math.PI / 2; rand.position.y = 0.24; v.add(rand);
    v.traverse((o) => { if (o.isMesh) o.castShadow = true; }); v.visible = false; scene.add(v); this.verrassing = { g: v, aan: false, t: tussen(25, 60), duur: 0 };
  }
  /** Laat er nu een verrassing verschijnen (bij x, z). */
  verras(x, z) { const vr = this.verrassing; vr.g.position.set(x, this.grond(x, z), z); vr.g.rotation.set(0, Math.random() * 6, 0); vr.g.visible = vr.aan = true; vr.duur = tussen(25, 40); for (const k of this.lijst) { k.doel = { x: x + tussen(-0.5, 0.5), z: z + tussen(-0.5, 0.5) }; k.wacht = 0; k.ren = 1; } this.geluid?.("kakel"); }
  /** Een trap of klap vanaf p in richting r (eenheidsvector, xz): elke kip binnen bereik vliegt de lucht in. Geeft het aantal. */
  trap(p, r, bereik = 1.2, kracht = 1) { let n = 0;
    for (const k of this.lijst) { if (k.vlucht || k.nat) continue; const dx = k.g.position.x - p.x, dz = k.g.position.z - p.z, d = Math.hypot(dx, dz); if (d > bereik || d < 1e-3 || (dx * r.x + dz * r.z) / d < 0.2) continue;
      k.vlucht = { v: V(r.x * tussen(3, 5) * kracht + (dx / d) * 0.6, tussen(5, 7.5) * kracht, r.z * tussen(3, 5) * kracht + (dz / d) * 0.6), spin: tussen(-12, 12), t: 0 };
      k.ren = 1; k.fladder = 3; k.wacht = 0; n++; }
    if (n) this.geluid?.("schrik"); return n; }

  /** (Bob 7-12) Een knal op p (de cobra, src/cobra.js): wie binnen straal staat, fladdert de lucht in, weg van de knal; tot schrik meter rennen ze
   *  fladderend weg. Niemand raakt gewond. Geeft het aantal kippen dat schrok. */
  knal(p, straal = 3.5, schrik = 14) { let n = 0;
    for (const k of this.lijst) { if (k.vlucht || k.nat || k.actie) continue; const q = k.g.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > schrik) continue;
      const ux = d > 1e-3 ? dx / d : Math.random() - 0.5, uz = d > 1e-3 ? dz / d : Math.random() - 0.5, f = 1 - d / schrik;
      if (d < straal) k.vlucht = { v: V(ux * tussen(2.5, 4), tussen(3.5, 5.5) * (0.6 + 0.4 * f), uz * tussen(2.5, 4)), spin: tussen(-10, 10), t: 0 };
      else { const ver = tussen(4, 7), x = q.x + ux * ver, z = q.z + uz * ver; k.doel = this.mag(x, z) ? { x, z } : this.plek(); }
      k.ren = 1; k.fladder = 1.5 + f * 2; k.wacht = 0; k.lok = false; n++; }
    if (n) this.geluid?.("schrik"); return n; }

  // ---------- een kip in het water (S8, lokaal 1-12) ----------
  // Een kip die je het water in trapt of slaat, drijft: hij dobbert, spartelt en kakelt, drijft af met de stroom en peddelt intussen naar de kant.
  // Zwemt er een grote meerval in de buurt, dan kan die van onderen komen en hem weghappen (plons, veren op het water); anders kan er een beverrat
  // uit de oever komen die hem grijpt en naar de kant sleept. Gebeurt geen van beide, dan klautert hij ergens weer op de kant. Is hij weg, dan komt
  // er na een tijdje een nieuwe kip bij. Alle kansen, snelheden en afstanden: assets/gedrag.json ("dieren/kip.glb".water, "vis/meerval.glb".kip,
  // "dieren/beverrat".kip); elk dier rolt zijn eigen vaste waarden daarin (R25).
  // this.water wordt gezet door main.js: { nat(x, z), oever(x, z) (> 0 = in het water, afstand tot de kant), stroom {x, z} (eenheid), gedrag,
  //   meerval(p) → vis of null (src/vissen.js kipJager), hap(vis, p, klaar) (src/vissen.js), rat() → Group of null, spetter(p, n) }
  /** De eigen waarden van één dier uit assets/gedrag.json: van elk bereik [laagste, hoogste] één vaste waarde. */
  aard(pad, deel, std = {}) { const a = { ...std }; for (const [n, w] of Object.entries(this.water?.gedrag?.[pad]?.[deel] ?? {})) { if (Array.isArray(w)) a[n] = tussen(w[0], w[1]); else if (typeof w === "number") a[n] = w; } return a; }
  /** De richting naar de kant (tegen het verloop van de afstand tot de oever in). */
  naarKant(x, z) { const o = this.water.oever, h = 0.6, gx = o(x + h, z) - o(x - h, z), gz = o(x, z + h) - o(x, z - h), l = Math.hypot(gx, gz) || 1; return { x: -gx / l, z: -gz / l }; }
  /** Het dichtstbijzijnde punt van de kant: { x, z, d } (d = afstand), of null. */
  kantPunt(x, z) { let d = 0; for (let i = 0; i < 120; i++) { if (this.water.oever(x, z) <= 0) return { x, z, d }; const r = this.naarKant(x, z); x += r.x * 0.35; z += r.z * 0.35; d += 0.35; } return null; }
  /** Een plek op de kant waar een kip mag staan, binnen r meter van (x, z), zo dichtbij mogelijk. */
  landPlek(x, z, r) { for (let d = 0.4; d <= r; d += 0.4) { const n = Math.max(8, Math.round(d * 6)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (this.mag(px, pz)) return { x: px, z: pz }; } } return null; }
  inWater(k) { const p = k.g.position; p.y = DRIJF; k.vlucht = null; k.g.rotation.x = 0; this.tel.water++;
    k.nat = { t: 0, a: this.aard("dieren/kip.glb", "water", { afdrijven_ms: 0.2, peddelt_ms: 0.08, spartelt: 0.45, kakelt_s: 3, drijft_s: 50, nieuwe_kip_s: 15 }),
      fase: Math.random() * 6, kakel: tussen(0.2, 1), sp: 0, spartel: true, kijk: tussen(0.5, 1.5), gezien: new Set(), lot: null, zoek: 0 };
    k.nat.ratT = this.aard("dieren/beverrat", "kip", { kijkt_s: 6 }).kijkt_s;   // wanneer een beverrat hem opmerkt (één keer per kip)
    this.water.ratLaad?.();   // het beverratmodel pas nu laden (src/beverrat.js, lokaal 2-12)
    this.geluid?.("plons"); this.water.spetter?.(p, 18); this.geluid?.("kakel"); }
  /** Weg: opgegeten of weggesleept. Na een tijdje komt er een nieuwe kip bij. */
  weg(k, veren = true) { const N = k.nat; if (veren) this.veer(k.g.position, k.s.kleur ?? "#8d4a24"); k.g.visible = false; N.lot = "weg"; N.nieuw = N.a.nieuwe_kip_s; N.rat = null; }
  stapNat(k, dt) {
    const N = k.nat, A = N.a, p = k.g.position, Wt = this.water; N.t += dt;
    if (N.lot === "weg") { if ((N.nieuw -= dt) <= 0) { k.nat = null; const q = this.plek(); p.set(q.x, this.grond(q.x, q.z), q.z); k.g.rotation.set(0, Math.random() * 6.28, 0); k.g.visible = true; k.doel = this.plek(); k.wacht = tussen(0.5, 3); k.ren = 0; this.tel.nieuw++; } return; }
    if (N.klim) {   // op de kant klauteren: fladderend omhoog en het land op
      const c = N.klim; c.t += dt / 1.1; const f = Math.min(1, c.t); p.lerpVectors(c.van, c.naar, f); p.y += Math.sin(f * Math.PI) * 0.35; k.g.rotation.set(-0.4 * (1 - f), Math.atan2(c.naar.x - c.van.x, c.naar.z - c.van.z), 0); zetActie(k, "fladder", 1.6); k.mixer.update(dt);
      if (f >= 1) { k.nat = null; k.doel = this.plek(); k.ren = 1; k.fladder = 0.8; k.wacht = 0; this.geluid?.("kakel"); this.tel.kant++; } return; }
    const R = N.rat;
    if (R && Wt.ratStap) { if (Wt.ratStap(this, k, R, dt)) return; }   // het beverratmodel: erheen zwemmen, bijten, wegzwemmen of duiken (src/beverrat.js, lokaal 2-12)
    else if (R) {   // (zonder model) de beverrat: erheen zwemmen, grijpen, naar de kant slepen en de oever op
      const r = R.g.position; R.t += dt;
      if (R.fase === "zwemt") { const dx = p.x - r.x, dz = p.z - r.z, l = Math.hypot(dx, dz); if (l < 0.38) { R.fase = "sleept"; R.kant = this.kantPunt(r.x, r.z); this.geluid?.("kakel"); this.water.spetter?.(p, 14); }
        else { r.x += (dx / l) * R.a.zwemt_ms * dt; r.z += (dz / l) * R.a.zwemt_ms * dt; R.g.rotation.y = Math.atan2(dx, dz); } }
      else if (R.fase === "sleept") { const doel = R.kant ?? p, dx = doel.x - r.x, dz = doel.z - r.z, l = Math.hypot(dx, dz);
        if (l < 0.15 || Wt.oever(r.x, r.z) <= 0.05) { R.fase = "kant"; R.van = r.clone(); const n = this.naarKant(r.x, r.z); R.naar = r.clone().add(V(n.x * 1.4, 0, n.z * 1.4)); R.naar.y = this.grond(R.naar.x, R.naar.z); R.k = 0; }
        else { r.x += (dx / l) * R.a.zwemt_ms * 0.6 * dt; r.z += (dz / l) * R.a.zwemt_ms * 0.6 * dt; R.g.rotation.y = Math.atan2(dx, dz); } }
      else { R.k = Math.min(1, R.k + dt / 1.6); r.lerpVectors(R.van, R.naar, R.k); if (R.k >= 1) { R.g.visible = false; this.rat = null; this.weg(k, false); this.tel.rat++; return; } }
      if (R.fase !== "kant") r.y = -0.07 + Math.sin(R.t * 3) * 0.012;
      if (R.fase !== "zwemt") { const f = V(Math.sin(R.g.rotation.y), 0, Math.cos(R.g.rotation.y)); p.set(r.x + f.x * 0.36, R.fase === "kant" ? r.y + 0.02 : DRIJF, r.z + f.z * 0.36); N.spartel = true; }
      if (R.fase !== "kant" && Math.random() < dt * 2.5) this.water.spetter?.(r, 2);
    } else if (N.lot === "meerval" && N.t - N.hapT > 15) N.lot = null;   // de hap kwam nooit: gewoon verder drijven
    else if (N.lot !== "meerval") {
      // drijven: mee met de stroom, en peddelen naar de kant
      const s = Wt.stroom, n = this.naarKant(p.x, p.z); p.x += (s.x * A.afdrijven_ms + n.x * A.peddelt_ms) * dt; p.z += (s.z * A.afdrijven_ms + n.z * A.peddelt_ms) * dt;
      // bij de kant (of te lang in het water): ergens op de kant klauteren
      if ((N.zoek -= dt) <= 0 && N.t > 4 && (Wt.oever(p.x, p.z) < 0.7 || N.t > A.drijft_s)) { N.zoek = 0.5; const q = this.landPlek(p.x, p.z, N.t > A.drijft_s ? 14 : 2.2); if (q) { N.klim = { van: p.clone(), naar: V(q.x, this.grond(q.x, q.z), q.z), t: 0 }; return; } }
      // de meerval: elke grote meerval die hem opmerkt, beslist één keer of hij gaat
      if ((N.kijk -= dt) <= 0) { N.kijk = tussen(0.8, 1.6); const m = Wt.meerval?.(p, N.gezien); if (m) { N.lot = "meerval"; N.hapT = N.t; Wt.hap(m, p, () => { this.geluid?.("plons"); this.weg(k); this.tel.meerval++; }); } }
      // de beverrat: één keer per kip, op zijn eigen moment
      if (N.lot !== "meerval" && N.ratT != null && (N.ratT -= dt) <= 0 && Wt.ratKlaar?.() === false) N.ratT = 0.5;   // het model laadt nog: even later beslissen (lokaal 2-12)
      else if (N.lot !== "meerval" && N.ratT != null && N.ratT <= 0) { N.ratT = null; const ra = this.aard("dieren/beverrat", "kip", { ziet_m: 20, grijpt: 0.4, zwemt_ms: 0.7 }), kp = this.kantPunt(p.x, p.z);
        if (!this.rat && kp && kp.d < ra.ziet_m && Math.random() < ra.grijpt) { const g = Wt.rat?.(); if (g) {   // hij komt een paar meter verderop uit de oever
            const n = this.naarKant(kp.x, kp.z), opz = tussen(-5, 5); let x = kp.x - n.z * opz, z = kp.z + n.x * opz; for (let i = 0; i < 30 && Wt.oever(x, z) < 0.35; i++) { x -= n.x * 0.2; z -= n.z * 0.2; }
            g.position.set(x, -0.07, z); g.visible = true; this.rat = N.rat = { g, a: ra, fase: "zwemt", t: 0 }; this.water.spetter?.(g.position, 8); this.geluid?.("plons"); } } }
    }
    // dobberen, spartelen en kakelen
    if ((N.sp -= dt) <= 0) { N.spartel = Math.random() < A.spartelt; N.sp = tussen(0.6, 2.2); }
    if ((N.kakel -= dt) <= 0) { N.kakel = A.kakelt_s * tussen(0.6, 1.4); this.geluid?.(N.spartel ? "kakel" : "tok"); }
    if (!R || R.fase === "zwemt") p.y = DRIJF + Math.sin(N.t * 2.3 + N.fase) * 0.022 + (N.spartel ? Math.sin(N.t * 17) * 0.01 : 0);
    k.g.rotation.x = Math.sin(N.t * 1.7 + N.fase) * 0.07; k.g.rotation.z = Math.sin(N.t * 1.3) * 0.07 + (N.spartel ? Math.sin(N.t * 13) * 0.08 : 0);
    if (!R || R.fase === "zwemt") k.g.rotation.y += (N.spartel ? Math.sin(N.t * 5) * 1.2 : 0.15) * dt;
    if (N.spartel && Math.random() < dt * 3) this.water.spetter?.(p, 2);
    zetActie(k, N.spartel ? "fladder" : "schrik", N.spartel ? 1.8 : 1); k.mixer.update(dt);
  }
  /** Veren op het water: ze dwarrelen neer en blijven drijven, en verdwijnen na een tijdje. */
  veer(p, kleur) { this.verenLijst ??= []; const geo = (this.verenGeo ??= new THREE.PlaneGeometry(0.075, 0.022));
    for (let i = 0; i < 16; i++) { let v = this.verenLijst.find((q) => q.t <= 0); if (!v) { if (this.verenLijst.length >= 48) break; v = { m: new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, transparent: true })) }; this.scene.add(v.m); this.verenLijst.push(v); }
      v.m.material.color.set(i % 4 ? kleur : "#f2efe6"); v.m.material.opacity = 1; v.m.position.set(p.x + tussen(-0.25, 0.25), 0.15 + Math.random() * 0.4, p.z + tussen(-0.25, 0.25)); v.m.rotation.set(Math.random() * 6, Math.random() * 6, 0); v.m.visible = true;
      v.v = V(tussen(-0.8, 0.8), tussen(1, 2.6), tussen(-0.8, 0.8)); v.t = tussen(12, 20); v.max = v.t; }
  }
  stapVeren(dt) { if (!this.verenLijst) return; const s = this.water?.stroom ?? { x: 0, z: 0 };
    for (const v of this.verenLijst) { if (v.t <= 0) continue; v.t -= dt; const q = v.m.position;
      if (q.y > 0.006) { v.v.y = Math.max(-0.35, v.v.y - 4 * dt); v.v.x *= 1 - dt * 1.5; v.v.z *= 1 - dt * 1.5; q.addScaledVector(v.v, dt); v.m.rotation.x += dt * 3; v.m.rotation.z += dt * 2; if (q.y <= 0.006) { q.y = 0.006; v.m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); } }
      else { q.x += s.x * 0.2 * dt; q.z += s.z * 0.2 * dt; }
      v.m.material.opacity = Math.min(1, v.t / 3); if (v.t <= 0) v.m.visible = false; } }
  /** dt; speler = { x, z, v } (v = loopsnelheid) of null. */
  stap(dt, speler) {
    this.t += dt; const vr = this.verrassing;
    if (!vr.aan && (vr.t -= dt) <= 0) { const p = this.plek(); this.verras(p.x, p.z); }
    if (vr.aan && (vr.duur -= dt) <= 0) { vr.aan = false; vr.g.visible = false; vr.t = tussen(70, 140); }
    this.stapVeren(dt);
    // kippen lokken (Bob 30-11): sta je een paar seconden stil, dan komen de kippen in de buurt nieuwsgierig kijken; ze scharrelen
    // en pikken om je voeten (dan kun je ze een schop verkopen). Loop je weer, dan zijn ze het kwijt.
    this.stil = speler && speler.v < 0.2 ? (this.stil ?? 0) + dt : 0;
    const lokt = this.stil > 2.5, rondJe = () => { const a = Math.random() * 6.283, r = tussen(0.6, 1.4); return { x: speler.x + Math.cos(a) * r, z: speler.z + Math.sin(a) * r }; };
    for (const k of this.lijst) {
      if (k.nat) { this.stapNat(k, dt); continue; }   // in het water (S8, lokaal 1-12)
      // de lucht in getrapt: een boog, fladderend en tollend; bij de landing rent hij weg
      if (k.vlucht) { const f = k.vlucht, q = k.g.position; f.t += dt; f.v.y -= 9.8 * dt; q.addScaledVector(f.v, dt); k.g.rotation.y += f.spin * dt; k.g.rotation.x = Math.sin(f.t * 9) * 0.5;
        const nat = !!this.water && !this.mag(q.x, q.z) && this.water.nat(q.x, q.z);   // valt hij in het water, dan blijft hij drijven (S8, lokaal 1-12)
        const grond = nat ? DRIJF : this.mag(q.x, q.z) ? this.grond(q.x, q.z) : Math.max(this.grond(q.x, q.z), -0.6);
        zetActie(k, "fladder", 1.6); k.mixer.update(dt);
        if (nat && q.y <= grond && f.v.y < 0) { this.inWater(k); continue; }
        if (q.y <= grond && f.v.y < 0) { q.y = grond; k.g.rotation.x = 0; k.vlucht = null; k.doel = this.mag(q.x, q.z) ? { x: q.x + f.v.x * 0.6, z: q.z + f.v.z * 0.6 } : this.plek(); if (!this.mag(q.x, q.z)) { const p2 = this.plek(); q.set(p2.x, this.grond(p2.x, p2.z), p2.z); } k.ren = 1; k.wacht = 0; this.geluid?.("kakel"); }
        continue; }
      if (k.actie) continue;   // op of bij de madentafel, krabbelen, stofbad: dat stuurt src/madentafel.js (lokaal 2-12)
      const p = k.g.position;
      if (!lokt) k.lok = false;
      else if (!k.lok && !k.ren && afstandXZ(p, speler) < 14 && Math.random() < dt / 2.5) { const d = rondJe(); if (this.mag(d.x, d.z)) { k.lok = true; k.doel = d; k.wacht = 0; } }
      let dx = k.doel.x - p.x, dz = k.doel.z - p.z, l = Math.hypot(dx, dz);
      // wegrennen voor de speler als die snel dichtbij komt
      if (speler && speler.v > 0.2) { const sx = p.x - speler.x, sz = p.z - speler.z, sl = Math.hypot(sx, sz); if (sl < (speler.v > 2.5 ? 3.2 : 1.1) && sl > 0.01) { k.doel = { x: p.x + (sx / sl) * 3, z: p.z + (sz / sl) * 3 }; k.ren = 1; k.fladder = speler.v > 2.5 ? 0.6 : 0; k.wacht = 0; dx = k.doel.x - p.x; dz = k.doel.z - p.z; l = Math.hypot(dx, dz); if (k.fladder && Math.random() < 0.3) this.geluid?.("kakel", "rust"); } }
      const bijVerrassing = vr.aan && afstandXZ(p, vr.g.position) < 0.9;
      if (l < 0.15 || k.wacht > 0) {
        // staan en pikken
        k.v = 0; if (k.wacht > 0) k.wacht -= dt; else { k.wacht = bijVerrassing ? tussen(0.5, 1.5) : tussen(1, 5); k.pik = Math.random() < 0.8 ? 1 : 0; }
        if (k.wacht <= 0 && k.lok) { const d = rondJe(); k.doel = this.mag(d.x, d.z) ? d : k.doel; }   // nieuwsgierig: blijft om je heen scharrelen
        else if (k.wacht <= 0) { k.ren = 0; const vp = this.voer?.length && Math.random() < 0.22 ? this.voer[(Math.random() * this.voer.length) | 0] : null; k.doel = vp ? { x: vp.x + tussen(-0.35, 0.35), z: vp.z + tussen(-0.35, 0.35) } : vr.aan && Math.random() < 0.6 ? { x: vr.g.position.x + tussen(-0.6, 0.6), z: vr.g.position.z + tussen(-0.6, 0.6) } : Math.random() < 0.7 ? { x: p.x + tussen(-2.5, 2.5), z: p.z + tussen(-2.5, 2.5) } : this.plek(); }
      } else {
        const snel = (k.ren ? 2.6 : 0.55) * (k.tempo ?? 1), nx = p.x + (dx / l) * snel * dt, nz = p.z + (dz / l) * snel * dt;
        if (this.mag(nx, nz)) { p.x = nx; p.z = nz; k.v = snel; }
        else if (k.ren && k.fladder > 0 && this.water?.nat(p.x + (dx / l) * 1.2, p.z + (dz / l) * 1.2) && Math.random() < (k.valt ??= this.aard("dieren/kip.glb", "water", { valt_erin: 0.15 }).valt_erin)) {
          // in paniek over de rand: fladderend van de kant of de steiger het water in (Paul, issue #18; lokaal 4-12). Kans valt_erin per keer dat hij op de rand stuit (daarna kiest hij een ander doel).
          k.vlucht = { v: V((dx / l) * tussen(2.2, 2.8), tussen(2.6, 3.4), (dz / l) * tussen(2.2, 2.8)), spin: tussen(-3, 3), t: 0 }; k.fladder = 0; this.geluid?.("kakel"); }
        else { k.doel = this.plek(); k.v = 0; }
        let d = kortsteHoek(Math.atan2(dx, dz) - k.g.rotation.y); k.g.rotation.y += d * Math.min(1, dt * 8);
      }
      p.y = this.grond(p.x, p.z, k.g.rotation.y);   // met de looprichting: de pootjes voor en achter (lokaal 1-12)
      // de beweging: de echte bewegingen van het model (lopen, rennen, fladderen, pikken, rondkijken)
      k.fladder = Math.max(0, k.fladder - dt);
      if (k.v > 1.5) zetActie(k, k.fladder > 0 ? "fladder" : "rennen", 1.1); else if (k.v > 0) zetActie(k, "lopen", 1.3); else if (k.wacht > 0 && (k.pik > 0 || bijVerrassing)) zetActie(k, "pikken"); else zetActie(k, "staan");
      k.pik = Math.max(0, k.pik - dt * 0.3); k.mixer.update(dt);
    }
    // af en toe kraait de haan, en tokt er een kip
    if (Math.random() < dt / 40) this.geluid?.("kraai", "rust"); else if (Math.random() < dt / 6) this.geluid?.("tok", "rust");   // "rust": main.js laat dit maar af en toe door (Bob 5-12)
  }
}
