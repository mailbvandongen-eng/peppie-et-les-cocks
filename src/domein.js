// Het huis aan de Lot met alles eromheen, nagebouwd naar Bobs foto's, video's en de luchtfoto (zie PLAN.md, ref/ staat niet in de repo).
// Eén groep met eigen assen: x = langs de oever naar het westen (stroomafwaarts), z = naar de rivier, y = omhoog. De oorsprong is
// het midden van de voorgevel uit IGN BD TOPO. Van oost naar west: het witte woonhuis, de toren (met de slaapkamer boven),
// de bakstenen schuur met het rode dak. Voor de toren het zwembad. Langs de oever drie steigers: de rechter onder de bomen
// (oost), de middelste, en de linker bij de toren met de groene boot (links en rechts zoals je ze vanaf het huis ziet).
import * as THREE from "three";
import { V, gladTussen } from "./wiskunde.js";
import { grondMat, natUit } from "./grond.js";

function ruis(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }

// ---------- texturen, op de canvas getekend; 1 herhaling = 1 meter ----------
function tex(px, teken) { const c = document.createElement("canvas"); c.width = c.height = px; const x = c.getContext("2d"); teken(x, px); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const korrel = (x, n, a, kleur = "0,0,0") => { for (let i = 0; i < n * n * 0.5; i++) { x.fillStyle = `rgba(${kleur},${Math.random() * a})`; x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
const TEX = {
  // de roze-oranje platte bakstenen van de streek (brique foraine): lang en dun, met brede lichte voegen
  // de roze-oranje bakstenen van de streek: lang en dun, brede lichte voegen, en hier en daar een band in visgraat (zie ref/huis-zwembad-*.jpg)
  baksteen: () => tex(512, (x, n) => { x.fillStyle = "#d9c3a8"; x.fillRect(0, 0, n, n); const R = 30, rij = n / R;
    const steen = (px, py, l, h, hoek = 0) => { const hu = 14 + Math.random() * 12, sa = 42 + Math.random() * 20, li = 64 + Math.random() * 14; x.save(); x.translate(px, py); x.rotate(hoek); x.fillStyle = `hsl(${hu},${sa}%,${li}%)`; x.fillRect(-l / 2, -h / 2, l, h); x.restore(); };
    for (let r = 0; r < R; r++) { const y = r * rij + rij / 2;
      if (r % 9 === 4 || r % 13 === 8) { for (let p = 0; p < n + 20; p += rij * 1.1) steen(p, y, rij * 1.6, rij * 0.5, (Math.floor(p / (rij * 1.1)) % 2 ? 0.7 : -0.7)); continue; } // visgraat
      let p = (r % 2) * -rij * 1.7; while (p < n) { const l = rij * (2.6 + Math.random() * 1.2); steen(p + l / 2, y, l - 3, rij - 4); p += l; } }
    korrel(x, n, 0.1); }),
  pleister: () => tex(256, (x, n) => { x.fillStyle = "#ece3c9"; x.fillRect(0, 0, n, n); korrel(x, n, 0.05); korrel(x, n, 0.06, "255,255,255"); }),
  // holle pannen: banen van boven naar beneden met licht op de bolling
  pannen: (kleur = [16, 58, 46]) => tex(256, (x, n) => { const b = n / 5; for (let k = 0; k < 5; k++) for (let r = 0; r < 6; r++) { const y = r * (n / 6), li = kleur[2] + (Math.random() - 0.5) * 10;
      const g = x.createLinearGradient(k * b, 0, (k + 1) * b, 0); g.addColorStop(0, `hsl(${kleur[0]},${kleur[1]}%,${li - 16}%)`); g.addColorStop(0.45, `hsl(${kleur[0] + 4},${kleur[1]}%,${li + 6}%)`); g.addColorStop(1, `hsl(${kleur[0]},${kleur[1]}%,${li - 20}%)`);
      x.fillStyle = g; x.fillRect(k * b, y, b, n / 6); x.fillStyle = "rgba(40,15,5,0.45)"; x.fillRect(k * b, y + n / 6 - 4, b, 4); }
    korrel(x, n, 0.15); }),
  // verweerde gegroefde vlonderplanken
  // houten vlonderplanken (geen steen): elke plank een eigen tint met lange houtnerf en een donkere naad (zie ref/uitrusting/foto-18)
  planken: (licht = 62, warm = 0.25) => tex(256, (x, n) => { const b = n / 6;
    for (let k = 0; k < 6; k++) { const li = licht + (Math.random() - 0.5) * 9, sa = 22 + warm * 30; x.fillStyle = `hsl(${32 + Math.random() * 6},${sa}%,${li}%)`; x.fillRect(0, k * b, n, b);
      for (let g = 0; g < 9; g++) { const y0 = k * b + 2 + Math.random() * (b - 4), a = Math.random() * 6, amp = 0.6 + Math.random() * 1.6; x.strokeStyle = `hsla(28,${sa + 10}%,${li - 12 - Math.random() * 10}%,${0.25 + Math.random() * 0.3})`; x.lineWidth = 0.6 + Math.random() * 1.2; x.beginPath(); for (let px = 0; px <= n; px += 8) { const py = y0 + Math.sin(px * 0.03 + a) * amp; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      if (Math.random() < 0.6) { const kx = Math.random() * n, ky = k * b + b * (0.3 + Math.random() * 0.4); x.fillStyle = `hsla(25,40%,${li - 25}%,0.6)`; x.beginPath(); x.ellipse(kx, ky, 4 + Math.random() * 4, 2 + Math.random() * 2, 0, 0, 6.3); x.fill(); } // een kwast
      x.fillStyle = "rgba(25,18,10,0.75)"; x.fillRect(0, k * b + b - 2.5, n, 2.5); x.fillStyle = "rgba(25,18,10,0.6)"; x.fillRect(Math.random() * n, k * b, 2, b); } }),
  tegels: () => tex(256, (x, n) => { x.fillStyle = "#b9ad97"; x.fillRect(0, 0, n, n); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = `hsl(38,${20 + Math.random() * 8}%,${76 + Math.random() * 6}%)`; x.fillRect(i * n / 2 + 2, j * n / 2 + 2, n / 2 - 4, n / 2 - 4); } korrel(x, n, 0.1); }),
  // blauw mozaïek (kleine tegeltjes in verschillende blauwen)
  zwembad: () => tex(256, (x, n) => { x.fillStyle = "#cfd8dc"; x.fillRect(0, 0, n, n); const k = n / 32; for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { x.fillStyle = `hsl(${205 + Math.random() * 10},${70 + Math.random() * 20}%,${36 + Math.random() * 18}%)`; x.fillRect(i * k + 0.6, j * k + 0.6, k - 1.2, k - 1.2); } }),
  rand: () => tex(256, (x, n) => { x.fillStyle = "#d6c4a3"; x.fillRect(0, 0, n, n); x.strokeStyle = "rgba(120,100,70,0.5)"; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * n / 2, 0); x.lineTo(i * n / 2, n); x.stroke(); } korrel(x, n, 0.12); korrel(x, n, 0.06, "255,255,255"); }),
  steen: () => tex(256, (x, n) => { x.fillStyle = "#9c9488"; x.fillRect(0, 0, n, n); korrel(x, n, 0.25); korrel(x, n, 0.12, "255,255,255"); }),
};

/** Zet de uv's van een doos in meters, zodat texturen op elke maat even groot blijven. */
function uvMeter(g, bx, by, bz) { const uv = g.attributes.uv, maat = [[bz, by], [bz, by], [bx, bz], [bx, bz], [bx, by], [bx, by]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * maat[f][0], uv.getY(i) * maat[f][1]); } return g; }

export function bouwDomein(W, scene) {
  const O = V(1.05, 0, -2.0), t = V(0.954, 0, 0.299).normalize(), u = V(0.299, 0, -0.954).normalize(), yaw = Math.atan2(u.x, u.z);
  const D = new THREE.Group(); D.position.copy(O); D.rotation.y = yaw; scene.add(D); D.updateMatrixWorld(true);
  const wereld = (x, y, z) => V(x, y, z).applyMatrix4(D.matrixWorld);
  // Het domein staat stil: de omgekeerde matrix één keer uitrekenen in plaats van bij elke aanroep (worldToLocal keert elke keer een matrix om en
  // werkt de hele boom bij; vloer, steigers en tegels vragen dit honderden keren per beeld voor kippen, teckels, pellets en mensen). (lokaal 1-12)
  const _inv = new THREE.Matrix4(); let _invVan = null;
  const lokaal = (p) => { if (_invVan === null || !_invVan.equals(D.matrixWorld)) { D.updateWorldMatrix(true, false); _inv.copy(D.matrixWorld).invert(); _invVan = D.matrixWorld.clone(); } return p.clone().applyMatrix4(_inv); };
  // ---------- het gazon en de wal: een fijn eigen grondstuk (0,5 m) in plaats van het grove raster (3 m) ----------
  // Op de foto's loopt het gazon vlak tot de oever en dan een wal van een meter steil naar het water, met stenen treden.
  const VK = { x0: -46, x1: 46, z0: -32, z1: 30, stap: 0.5 }, basisH = W.hoogte;
  const naarLokaal = (x, z) => { const dx = x - O.x, dz = z - O.z; return [-(dx * t.x + dz * t.z), dx * u.x + dz * u.z]; };
  const fijnH = (x, z) => { const [lx, lz] = naarLokaal(x, z), b = basisH(x, z);
    const rand = Math.min(lx - VK.x0, VK.x1 - lx, lz - VK.z0, VK.z1 - lz); if (rand <= 0) return b;
    const s = W.oever(x, z); if (s > 0) { const w = waadBodem(lx, lz); return w == null ? b : Math.max(b, w); } // in het water: de rivierbodem blijft zoals hij is, behalve bij de instapplek (Bob 4-12)
    const gras = 0.05 + 0.95 * gladTussen(0, 2.2, -s) + 0.25 * gladTussen(4, 40, -s) + (ruis(Math.round(lx / 4), Math.round(lz / 4)) - 0.5) * 0.04, w = gladTussen(0, 8, rand);
    return b * (1 - w) + gras * w; };
  W.hoogte = (x, z) => fijnH(x, z);
  // (Bob 4-12, ref/instapplek.mp4, instapplek-1.jpg) De instapplek: naast het uiteinde van de linker steiger aan de kant van de parasol (oost, x klein),
  // tussen de steiger en de oever met struiken, is de enige plek waar je in het water kunt staan (± 80 cm, tot de heup in je waadpak). Daar stap je in
  // je bellyboat en maak je alles klaar. De rivierbodem is een raster van 3 m; dit stuk komt er als eigen vorm overheen (bodem en diepte).
  const WAAD = { x0: 16.5 - 3.8 - 1.9, x1: 16.5 - 3.8 + 0.25, bodem: -0.8, z0: null, z1: null };
  const waadRand = () => { if (WAAD.z0 === null) { const z = oeverZ(WAAD.x0 + 1); WAAD.z0 = z - 0.4; WAAD.z1 = z + 1.8; } return WAAD; };
  /** De bodem bij de instapplek (lokaal): -0,8 m binnen het stuk, daarbuiten binnen een meter glooiend naar het diepe; verder weg null. */
  function waadBodem(lx, lz) { const R = waadRand(), dx = Math.max(R.x0 - lx, 0, lx - R.x1), dz = Math.max(R.z0 - lz, 0, lz - R.z1), d = Math.hypot(dx, dz); return d > 1.2 ? null : R.bodem - d * 2.2; }
  { const dOud = W.diepte; W.diepte = (x, z) => { const [lx, lz] = naarLokaal(x, z), w = waadBodem(lx, lz), d = dOud(x, z); return w == null ? d : Math.min(d, Math.max(0, -w)); }; }
  /** Sta je bij de instapplek in het water (wereld)? Dan mag je daar lopen (waden). */
  W.waad = (x, z) => { const [lx, lz] = naarLokaal(x, z), R = waadRand(); return lx > R.x0 - 0.05 && lx < R.x1 + 0.05 && lz > R.z0 && lz < R.z1 + 0.05; };
  W.waadPlek = () => wereld((WAAD.x0 + WAAD.x1) / 2, 0, (waadRand().z0 + WAAD.z1) / 2);
  const gy = (x, z) => { const p = wereld(x, 0, z); return W.hoogte(p.x, p.z); };
  // het grove raster binnen dit stuk niet tekenen
  if (W.grond) W.grond.material = grondMat({ O, t, u, rects: [[VK.x0 + 0.3, VK.z0 + 0.3, VK.x1 - 0.3, VK.z1 - 0.3]] });
  /** Waar begint het water, recht voor x? */
  const oeverZ = (x) => { let z = 0; while (z < 90) { const p = wereld(x, 0, z); if (W.inWater(p.x, p.z)) return z; z += 0.2; } return z; };

  const ZBgat = [4.5, 5.5, 14.5, 10.5];   /* zwembad op x 9,5 (dronefoto's, 1-12) */   // het gat voor het zwembad (ZB hieronder: x 1,2 ± 5, z 8 ± 2,5)
  { const nx = Math.round((VK.x1 - VK.x0) / VK.stap), nz = Math.round((VK.z1 - VK.z0) / VK.stap), pos = new Float32Array((nx + 1) * (nz + 1) * 3), kl = new Float32Array(pos.length), nat = new Float32Array((nx + 1) * (nz + 1)), idx = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const lx = VK.x0 + i * VK.stap, lz = VK.z0 + j * VK.stap, p = wereld(lx, 0, lz), h = W.hoogte(p.x, p.z), s = W.oever(p.x, p.z), k = (j * (nx + 1) + i) * 3;
      pos.set([lx, h - 0.005, lz], k);
      if (s > 0) c.set("#5b5a44").lerp(new THREE.Color("#2a3328"), gladTussen(0, 5, -h)); else if (s > -0.5) c.set("#6a6142"); else if (s > -2.4) c.set("#5f8a3c").lerp(new THREE.Color("#4f7a34"), ruis(i, j));
      else { c.set(Math.floor(lx / 1.6) % 2 ? "#6b8f45" : "#638840").lerp(new THREE.Color("#8d9a50"), ruis(Math.round(lx / 3), Math.round(lz / 3)) * 0.6); }
      kl.set([c.r, c.g, c.b], k); nat[k / 3] = s > 0 ? natUit(s) : Math.max(0, 1 + s / 0.7); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = VK.x0 + (i + 0.5) * VK.stap, z = VK.z0 + (j + 0.5) * VK.stap; if (x > ZBgat[0] && x < ZBgat[2] && z > ZBgat[1] && z < ZBgat[3]) continue; const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(kl, 3)); g.setAttribute("nat", new THREE.BufferAttribute(nat, 1)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, grondMat()); m.receiveShadow = true; D.add(m); }

  const M = {}; const mat = (naam, o) => (M[naam] ??= Object.assign(new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), { name: naam }));   // met naam: de nacht (ramen) en Dave achter het raam zoeken het glas op naam
  const tx = {}; const T = (n, ...a) => (tx[n + a.join()] ??= TEX[n](...a));
  const zet = (m, x, y, z, ouder = D) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; ouder.add(m); return m; };
  const doos = (x, y, z, bx, by, bz, m, ouder = D) => zet(new THREE.Mesh(uvMeter(new THREE.BoxGeometry(bx, by, bz), bx, by, bz), m), x, y, z, ouder);
  const cil = (x, y, z, r1, r2, h, m, n = 12, ouder = D) => zet(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m), x, y, z, ouder);
  const bol = (x, y, z, r, m, ouder = D) => zet(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m), x, y, z, ouder);

  // (lokaal 1-12, plan-snelheid stap 7) als KTX2 (assets/<naam>.ktx2, van de .jpg met tools/ktx2/omzetten.mjs): op de telefoon 13 → 1,8 MB geheugen.
  // Meteen een lege textuur teruggeven (zoals TextureLoader.load) en die vullen zodra de KTX2 binnen is, zodat de materialen niet hoeven te wachten.
  // ?ktx2oud in het adres: de .jpg zoals vroeger (om te vergelijken)
  const laadT = (f, srgb, r) => { const x = new URLSearchParams(location.search).has("ktx2oud") ? new THREE.TextureLoader().load(`assets/${f}?v=${window.VERSIE ?? ""}`) : new THREE.CompressedTexture(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(r[0], r[1]); x.anisotropy = 4; if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    if (x.isCompressedTexture) import("../lib/three-addons.js").then(({ ktx2Loader }) => ktx2Loader().loadAsync(`assets/${f.replace(/\.jpg$/, ".ktx2")}?v=${window.VERSIE ?? ""}`)).then((t) => {
      for (const k of ["image", "mipmaps", "format", "type", "minFilter", "magFilter", "generateMipmaps"]) x[k] = t[k]; x.needsUpdate = true; });
    return x; };
  // echte baksteen ("Medieval Red Brick", Poly Haven CC0), bijgekleurd naar de toren op Bobs foto: bleek zalmroze met rode strepen, brede lichte voegen; 2 × 2 m per tegel (iets uitgerekt: platte lange stenen)
  const Mb = mat("baksteen", { map: laadT("baksteen.jpg", true, [1 / 2.3, 1 / 1.9]), normalMap: laadT("baksteen-normaal.jpg", false, [1 / 2.3, 1 / 1.9]), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, color: "#ffe6da" }), Mp = mat("pleister", (() => { const t = (f, srgb) => laadT(f, srgb, [1 / 3, 1 / 3]);   // echt stucwerk ("Beige Wall 002", Poly Haven CC0), 3 × 3 m per tegel
    return { color: "#fff0d2", map: t("pleister.jpg", true), normalMap: t("pleister-normaal.jpg"), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.95 }; })()), Mpan = mat("pannen", { map: T("pannen") }), Mrood = mat("roodpan", { map: T("pannen", [8, 62, 44]) });
  const Mluik = mat("luik", { color: "#95ae97", roughness: 0.65 }), Mglas = mat("glas", { color: "#26343c", roughness: 0.08, metalness: 0.6 }), Mwit = mat("wit", { color: "#f4f2ec", roughness: 0.5 });
  const Mlicht = mat("lichtsteen", { color: "#e6d9bf", roughness: 0.9 }), Mzwart = mat("zwart", { color: "#1d1f22", roughness: 0.5 }), Mrvs = mat("rvs", { color: "#d8dde2", metalness: 0.9, roughness: 0.25 });
  const Mband = mat("band", { color: "#18191b", roughness: 0.95 }), Mhout = mat("hout", { color: "#6b4c33", roughness: 0.85 }), Mterra = mat("terra", { color: "#b5532f", roughness: 0.8 });

  // ---------- gebouwen ----------
  const blokken = []; // [x0, z0, x1, z1] in lokale assen: hier kun je niet doorheen lopen
  // Vlakken waar je óp staat: alles wat boven het gras uitsteekt en waar je overheen loopt of iets op zet (de tegelrand en het terras van het zwembad,
  // het houten terras). [x0, z0, x1, z1, y] in lokale assen, y = de bovenkant. Zonder dit stond alles op de hoogte van het gras eronder en zakte het
  // door de tegels: mensen, dieren, bloempotten. (lokaal 30-11)
  // yNu (Bob 1-12, de duiventil): wie op hoogte yNu staat, krijgt de hoogste vloer die hij met een stap haalt; zo loop je onder de slaapkamer door en de trap op. Zonder yNu: de hoogste.
  const vlakken = [], opVlak = (x, z, yNu = null) => { const l = lokaal(V(x, 0, z)), max = yNu == null ? Infinity : yNu + 0.36; let y = null; for (const [x0, z0, x1, z1, h] of vlakken) if (l.x >= x0 && l.x <= x1 && l.z >= z0 && l.z <= z1 && h <= max && (y === null || h > y)) y = h; return y; };
  const vlakLokaal = (lx, lz) => { let y = null; for (const [x0, z0, x1, z1, h] of vlakken) if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1 && (y === null || h > y)) y = h; return y; };
  /** Waar een meubel op komt te staan: het hoogste stuk vloer (tegels/terras, anders gras) onder zijn voetafdruk (± rx, ± rz lokaal), zodat geen poot erdoor zakt.
   *  Eerst stond alles op de hoogte van het gras in het midden: door de tegels heen, en op de wal met de poten aan de hoge kant in het gras. (lokaal 1-12) */
  const vloerOnder = (lx, lz, rx = 0.3, rz = rx) => { let y = -Infinity; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const x = lx + a * rx, z = lz + b * rz; y = Math.max(y, vlakLokaal(x, z) ?? gy(x, z)); } return y; };
  /** Een zadeldak: nok langs x (of langs z als langsZ), goot op hoogte y. */
  function zadeldak(cx, y, cz, lx, lz, nok, m, gevel, langsZ = false, over = 0.45) {
    const g = new THREE.Group(); g.position.set(cx, y, cz); if (langsZ) g.rotation.y = Math.PI / 2; D.add(g);
    const len = langsZ ? lz : lx, hb = (langsZ ? lx : lz) / 2, hoek = Math.atan2(nok, hb), zak = over * Math.tan(hoek), schuin = Math.hypot(hb + over, nok + zak);
    for (const k of [-1, 1]) { const vlak = doos(0, (nok - zak) / 2 + 0.07, k * (hb + over) / 2, len + over * 2, 0.12, schuin, m, g); vlak.rotation.x = k * hoek; }
    const sh = new THREE.Shape(); sh.moveTo(-hb, 0); sh.lineTo(hb, 0); sh.lineTo(0, nok); sh.closePath();
    const gm = gevel.clone(); gm.side = THREE.DoubleSide;
    for (const k of [-1, 1]) { const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv, pp = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i), pp.getY(i));
      const m2 = new THREE.Mesh(geo, gm); m2.position.set(k * len / 2, 0, 0); m2.rotation.y = Math.PI / 2; m2.castShadow = true; g.add(m2); }
    const vorst = cil(0, nok + 0.08, 0, 0.11, 0.11, len + over * 2, m, 8, g); vorst.rotation.z = Math.PI / 2;
    return g;
  }
  /** Een schilddak: vier schuine vlakken (lx langs x, lz langs z), nok in het midden. */
  function schilddak(cx, y, cz, lx, lz, nok, m, over = 0.45) { const X = lx / 2 + over, Z = lz / 2 + over, rug = Math.max(0, X - Z), zak = over * nok / (lz / 2), y0 = y - zak;
    const P = [[-X, y0, -Z], [X, y0, -Z], [X, y0, Z], [-X, y0, Z], [-rug, y + nok, 0], [rug, y + nok, 0]], F_ = [[3, 2, 5, 4], [1, 0, 4, 5], [0, 3, 4], [2, 1, 5]];
    const pos = [], uv = []; for (const f_ of F_) { const tri = f_.length === 4 ? [[f_[0], f_[1], f_[2]], [f_[0], f_[2], f_[3]]] : [f_]; for (const t_ of tri) for (const i of t_) { const q = P[i]; pos.push(q[0] + cx, q[1], q[2] + cz); uv.push(q[0] + q[2] * (f_.length === 3 ? 1 : 0), q[1] * 1.6 + (f_.length === 4 ? q[2] : q[0]) * 0); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const mm = m.clone(); mm.side = THREE.DoubleSide; const me = new THREE.Mesh(g, mm); me.castShadow = me.receiveShadow = true; D.add(me);
    // de nok en de hoekgraten in een lichtere kleur
    return me; }
  /** Een gebouw: muren als één blok met texturen, dak erop. */
  /** Een huis met een afgewolfd dak (het witte huis, Bobs foto's): de nok loopt van voor naar achter, de voor- en achtergevel lopen
   *  schuin op tot een deel (f) van de nokhoogte, en daarboven loopt het dak met een schuin vlak naar achteren. Geeft de voethoogte. */
  /** (Bob 1-12, gîte B) Holle muren in plaats van een dichte doos: vier muren met gaten (deuren), en alleen de muren zijn hard.
   *  gaten: [zijde, van, tot, hoogte, onder]; zijde v (z1, de rivierkant), a (z0), o (x0), w (x1); van/tot langs die muur; onder (een raam): de borstwering. */
  function holleMuren(x0, x1, z0, z1, y, h, muur, gaten = [], dik = 0.3, binnen = null) {   // binnen: de muren van binnen gewit (anders zag je binnen de buitenpleister)
    const Z = { v: [x0, x1, z1 - dik / 2, "x"], a: [x0, x1, z0 + dik / 2, "x"], o: [z0, z1, x0 + dik / 2, "z"], w: [z0, z1, x1 - dik / 2, "z"] };
    for (const [k, [a_, b_, c, as]] of Object.entries(Z)) { const gg = gaten.filter((g) => g[0] === k).sort((p_, q) => p_[1] - q[1]);
      const stuk = (s_, e, y0_, y1_) => { if (e - s_ < 0.01 || y1_ - y0_ < 0.01) return; const m_ = (s_ + e) / 2, L = e - s_; if (as === "x") doos(m_, y + (y0_ + y1_) / 2, c, L, y1_ - y0_, dik, muur); else doos(c, y + (y0_ + y1_) / 2, m_, dik, y1_ - y0_, L, muur);
        if (binnen) { const sg = k === "v" || k === "w" ? -1 : 1, cb = c + sg * (dik / 2 + 0.006); if (as === "x") doos(m_, y + (y0_ + y1_) / 2, cb, L, y1_ - y0_, 0.01, binnen); else doos(cb, y + (y0_ + y1_) / 2, m_, 0.01, y1_ - y0_, L, binnen); } };
      const blok = (s_, e) => { if (e - s_ > 0.01) blokken.push(as === "x" ? [s_, c - dik / 2, e, c + dik / 2, 0.12] : [c - dik / 2, s_, c + dik / 2, e, 0.12]); };
      let p_ = a_; for (const [, van, tot, hg, onder = 0] of gg) { stuk(p_, van, 0, h); stuk(van, tot, hg, h); if (onder > 0) { stuk(van, tot, 0, onder); blok(van, tot); } blok(p_, van); p_ = tot; } stuk(p_, b_, 0, h); blok(p_, b_); } }   /* (Bob 6-12) onder: een raam (borstwering tot die hoogte, en hard) */
  function wolfhuis(x0, x1, z0, z1, hoog, nok, f, muur, dak, hol = null) {
    const y = Math.min(gy(x0, z0), gy(x1, z0), gy(x0, z1), gy(x1, z1)) - 0.2, h = hoog + 0.2, w = x1 - x0, xm = (x0 + x1) / 2, hw = f * nok, inw = f * w / 2, d = (1 - f) * nok * 1.1, ov = 0.35;
    if (hol) holleMuren(x0, x1, z0, z1, y, h, muur, hol.gaten, 0.3, hol.binnen); else doos(xm, y + h / 2, (z0 + z1) / 2, w, h, z1 - z0, muur);
    // de gevels: een trapezium boven de muur (voor en achter)
    const gv = new THREE.Shape(); gv.moveTo(-w / 2, 0); gv.lineTo(w / 2, 0); gv.lineTo(w / 2 - inw, hw); gv.lineTo(-w / 2 + inw, hw); gv.closePath();
    for (const z of [z1, z0]) { const g_ = new THREE.ShapeGeometry(gv), uv = g_.attributes.uv, pp = g_.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i), pp.getY(i));
      const m_ = new THREE.Mesh(g_, muur.side === THREE.DoubleSide ? muur : Object.assign(muur.clone(), { side: THREE.DoubleSide })); m_.position.set(xm, y + h, z); m_.castShadow = true; D.add(m_); }
    // het dak: twee lange vlakken en twee wolfvlakken, met een overstek
    const Y = y + h, P = (x, yy, z) => [x, yy, z], eL = (z) => P(x0 - ov, Y - ov * nok / (w / 2), z), eR = (z) => P(x1 + ov, Y - ov * nok / (w / 2), z);
    const zv = z1 + ov, za = z0 - ov, A = P(x0 + inw, Y + hw, zv), B = P(x1 - inw, Y + hw, zv), A2 = P(x0 + inw, Y + hw, za), B2 = P(x1 - inw, Y + hw, za), R = P(xm, Y + nok, z1 - d), R2 = P(xm, Y + nok, z0 + d);
    const tri = [], uvs = [], vlak = (pts, ux, uy) => { for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) { tri.push(...q); uvs.push(q[ux] * 1, q[uy] * 1); } };
    vlak([eL(zv), A, R, R2, A2, eL(za)], 2, 1); vlak([eR(za), B2, R2, R, B, eR(zv)], 2, 1); vlak([A, B, R], 0, 2); vlak([B2, A2, R2], 0, 2);
    // de rand van het dak langs de gevel (de schuine stukken onder de wolf)
    vlak([eL(zv), P(x0 - ov, Y - ov * nok / (w / 2), z1), A], 0, 1); vlak([B, P(x1 + ov, Y - ov * nok / (w / 2), z1), eR(zv)], 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals();
    const dm = dak.side === THREE.DoubleSide ? dak : Object.assign(dak.clone(), { side: THREE.DoubleSide }); const m = new THREE.Mesh(g, dm); m.castShadow = true; D.add(m);
    if (!hol) blokken.push([x0, z0, x1, z1]); return y + 0.2; }
  function gebouw(x0, x1, z0, z1, hoog, muur, dak, nok, langsZ = false, schild = false, hol = null) { const y = Math.min(gy(x0, z0), gy(x1, z0), gy(x0, z1), gy(x1, z1)) - 0.2, h = hoog + 0.2;
    if (hol) holleMuren(x0, x1, z0, z1, y, h, muur, hol.gaten, 0.3, hol.binnen); else doos((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, muur); if (schild) { schilddak((x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0, z1 - z0, nok, dak); if (!hol) blokken.push([x0, z0, x1, z1]); return y + 0.2; } zadeldak((x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0, z1 - z0, nok, dak, muur, langsZ); if (!hol) blokken.push([x0, z0, x1, z1]); return y + 0.2; }
  /** Een raam met luiken op de gevel naar de rivier (z = gevel). */
  function raam(x, y, z, b, h, { luiken = true, kozijn = Mwit, deur = false, dicht = false, boog = false, plank = false, open = false } = {}) {
    // open (Bob 1-12, gîte B): een doorgang met alleen de stenen omlijsting eromheen en de luiken opengeslagen ernaast
    if (open) { const st = Mlicht; for (const k of [-1, 1]) doos(x + k * (b / 2 + 0.09), y + (boog ? b * 0.25 : 0), z + 0.02, 0.18, h + 0.3 + (boog ? b * 0.5 : 0), 0.05, st);
      if (boog) { const bk = new THREE.Mesh(new THREE.RingGeometry(b / 2, b / 2 + 0.18, 20, 1, 0, Math.PI), st); zet(bk, x, y + h / 2, z + 0.03); } else doos(x, y + h / 2 + 0.09, z + 0.02, b + 0.36, 0.18, 0.05, st);
      if (luiken) for (const k of [-1, 1]) { const lb = b / 2 + 0.02, l = doos(x + k * (b / 2 + 0.2 + lb / 2), y + (boog ? b * 0.2 : 0), z + 0.1, lb, h + 0.05 + (boog ? b * 0.4 : 0), 0.045, Mluik); for (let i = 0; i < 4; i++) doos(-lb / 2 + (i + 0.5) * lb / 4, 0, 0.026, 0.008, h + (boog ? b * 0.4 : 0), 0.01, mat("luiknaad", { color: "#7e9680" }), l); }
      return; }
    // stenen omlijsting zoals op de foto's, daarbinnen een wit kozijn met glas
    const st = Mlicht; doos(x, y + (boog ? b * 0.25 : 0), z + 0.02, b + 0.36, h + 0.3 + (boog ? b * 0.5 : 0), 0.05, st);
    doos(x, y, z + 0.05, b + 0.06, h + 0.06, 0.03, kozijn); doos(x, y, z + 0.07, b, h, 0.02, deur ? mat("deurglas", { color: "#3a4a50", roughness: 0.15, metalness: 0.4 }) : Mglas);
    doos(x, y, z + 0.085, 0.05, h, 0.02, Mwit); if (!deur) doos(x, y + h * 0.15, z + 0.085, b, 0.04, 0.02, Mwit); else for (let i = 1; i < 4; i++) doos(x, y - h / 2 + (i * h) / 4, z + 0.085, b, 0.035, 0.02, Mwit);
    if (boog) { const bg = new THREE.Mesh(new THREE.CircleGeometry(b / 2, 20, 0, Math.PI), Mglas); zet(bg, x, y + h / 2, z + 0.075); const bk = new THREE.Mesh(new THREE.RingGeometry(b / 2, b / 2 + 0.05, 20, 1, 0, Math.PI), Mwit); zet(bk, x, y + h / 2, z + 0.08);
      for (let i = 1; i < 4; i++) { const sp = doos(x, y + h / 2 + b * 0.22, z + 0.085, 0.025, b * 0.45, 0.015, Mwit); sp.rotation.z = (i - 2) * 0.7; sp.position.x = x + Math.sin((i - 2) * 0.7) * b * 0.22; sp.position.y = y + h / 2 + Math.cos((i - 2) * 0.7) * b * 0.22; } }
    if (dicht) { const l = doos(x, y, z + 0.11, b + 0.04, h + 0.04, 0.04, Mluik); for (let i = 1; i < 14; i++) doos(0, -h / 2 + (i * h) / 14, 0.025, b, 0.028, 0.012, mat("luiklat", { color: "#86a389" }), l); return; }
    if (luiken) for (const k of [-1, 1]) { const lb = b / 2 + 0.02, l = doos(x + k * (b / 2 + 0.2 + lb / 2), y + (boog ? b * 0.2 : 0), z + 0.1, lb, h + 0.05 + (boog ? b * 0.4 : 0), 0.045, Mluik);
      if (plank) for (let i = 0; i < 4; i++) doos(-lb / 2 + (i + 0.5) * lb / 4, 0, 0.026, 0.008, h + (boog ? b * 0.4 : 0), 0.01, mat("luiknaad", { color: "#7e9680" }), l);
      else for (let i = 1; i < 10; i++) doos(0, -h / 2 + (i * h) / 10, 0.026, lb, 0.03, 0.01, mat("luiklat", { color: "#86a389" }), l); } }

  // het witte woonhuis (oost), lang en laag, met witte schoorsteen en twee dakramen; achter een vleugel
  const Mdonker = mat("donkerpan", { map: T("pannen", [15, 30, 40]) })   /* oude bruinrode pannen (foto vanaf het water) */;
  // de maten van de achterkant uit IGN BD TOPO (29-11): het middenstuk is 6 m diep, links en rechts lopen de aanbouwen verder door
  // maten uit IGN BD TOPO en Bobs foto's (ref/huis-zwembad-*.jpg, 29-11): het witte huis is 10,8 m breed en 10,3 m diep, met aan de
  // voorkant een raam, de boogdeur met groene luiken en weer een raam; erachter een vleugel tot 15,1 m
  const yWit = wolfhuis(-12.7, -0.5, -10.3, 0, 2.9, 3.6, 0.62, Mp, Mdonker);   // 12,2 m breed (verhouding op Bobs foto), afgewolfd dak; (Bob 5-12) weer dicht: de kamers die hier binnen gebouwd waren, klopten niet
  gebouw(-15.2, -12.7, -10.3, -1.5, 2.3, Mp, Mdonker, 0.9, true);   // het lage aanbouwtje links (de rest van de IGN-voetafdruk)   // zadeldak met de nok van voor naar achter: een puntgevel naar het zwembad (foto)
  gebouw(-4.5, -0.5, -15.1, -10.3, 3.0, Mp, Mdonker, 1.6, true, true);   // de vleugel achter (IGN)
  doos(-4.4, yWit + 4.9, -4.0, 0.7, 2.0, 0.6, Mwit); doos(-4.4, yWit + 5.95, -4.0, 0.85, 0.12, 0.75, Mwit); doos(-4.4, yWit + 6.07, -4.0, 0.5, 0.14, 0.4, Mzwart);   // de witte schoorsteen, achter op het dak
  raam(-10.9, yWit + 1.4, 0, 0.85, 1.15, { dicht: true }); raam(-7.2, yWit + 1.05, 0, 1.25, 2.1, { deur: true, boog: true, plank: true }); raam(-3.1, yWit + 1.4, 0, 0.85, 1.15, { dicht: true });
  // een stenen boog boven de openslaande deur en een lampje
  { const bg = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.95, 24, 1, 0, Math.PI), Mlicht); zet(bg, -7.2, yWit + 2.1, 0.06); doos(-5.9, yWit + 2.5, 0.08, 0.12, 0.18, 0.1, Mzwart); }
  { mat("goot", { color: "#c9c6bf", metalness: 0.4, roughness: 0.4 }); /* geen goot langs de puntgevel; wel de regenpijp op de hoek */ cil(-0.7, yWit + 1.6, 0.25, 0.05, 0.05, 3.3, M.goot, 8); }   // de regenpijp op de hoek bij de toren

  // de toren: baksteen, lichte stenen omlijstingen, duivengaten bovenin; boven de slaapkamer met het open raam naar de rivier
  const TB = 4.6, TH = 9.6, HV = 4.4, MD = 0.3;
  const toren = new THREE.Group(); toren.position.set(1.8, Math.min(gy(-0.5, 0), gy(4.1, 0), gy(-0.5, -4.6), gy(4.1, -4.6)) - 0.1, -2.3); D.add(toren);   // direct naast het witte huis (Bobs foto's)
  const TX = 1.8, TZ = -2.3;
  // ---------- (Bob 5-12, ref/duiventil-voorkant.jpg en -bob-getekend.jpg, zijn uitleg en de video's duiventil-beneden, duiventil-kamer en de rondgang) ----------
  // De voordeur zit niet in de toren maar ernaast: in het lage deel onder het pannendak (west), een groene deur met een lichte stenen omlijsting.
  // Waar eerst de deur in de toren zat, zit een raam met groene luiken. Door de voordeur kom je in de woonkamer: de begane grond van de toren met
  // de entree ernaast (in het lage deel), door een brede doorgang in de westmuur van de toren één kamer. Binnenkomen: direct rechts de schemerlamp,
  // links de tv, rechts het houten bankje; recht voor je de trap, die links (naar het oosten) omhoog gaat; rechts naast de trap de glazen deur naar het
  // gangetje. In het gangetje links een inham achter de trap, rechts de gang naar de keuken (Bob 6-12: open, src/keuken.js), en recht voor je de deur naar buiten.
  // Alles hieronder in de assen van de toren (+x west, +z rivier), tenzij er "domein" staat.
  const ENTREE = { x0: TB / 2, x1: TB / 2 + 2.0, z0: -TB / 2 + MD, z1: TB / 2 - MD };   // de entree in het lage deel: 2 m breed, net zo diep als de kamer
  const DEUR = { x: TB / 2 + 0.6, b: 0.9, h: 2.15 };   // de voordeur: in de gevel van het lage deel (z = TB / 2), meteen naast de toren (Bobs foto)
  // de westmuur van de toren is beneden bijna helemaal open, van de achtermuur (de voet van de trap) tot het kastje met de tv: de entree en de
  // toren zijn één woonkamer (video's duiventil-beneden 0 s en rondgang 110-115 s: de trap en de glazen deur staan vlak naast elkaar, je ziet ze meteen)
  const DOORGANG = { z0: -1.83, z1: 0.3, h: 2.3 };
  const GLASDEUR = { x0: TB / 2 + 0.25, x1: TB / 2 + 1.05, h: 2.1 };   // de glazen deur naar het gangetje, in de achtermuur van de entree
  // de tegelvloer boven het hoogste gras binnen (het terrein loopt schuin): onder de toren, de entree en het gangetje
  let gMax = -Infinity; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) gMax = Math.max(gMax, gy(-0.5 + i * 0.9125, -6.0 + j * 1.0));
  const y0T = Math.max(0.12, gMax - toren.position.y + 0.04);
  // de muren van de toren hard (vanbinnen loop je tot 12 cm langs de planken; achter en west staan de planken 17 cm naar voren, zie hieronder)
  blokken.push([-0.5, -4.6, 4.1, -4.13, 0.12], [-0.5, -4.6, -0.2, 0, 0.12], [3.63, -4.6, 4.1, TZ + DOORGANG.z0, 0.12], [3.63, TZ + DOORGANG.z1, 4.1, 0, 0.12], [-0.5, -0.3, 4.1, 0, 0.12]);
  const dozen = []; const tdoos = (x, y, z, bx, by, bz, m, bots = true) => { doos(x, y, z, bx, by, bz, m, toren); if (bots) dozen.push([x - bx / 2, y - by / 2, z - bz / 2, x + bx / 2, y + by / 2, z + bz / 2]); };
  /** Een muur met rechthoekige gaten (ramen, deuren): langs x (op z = c) of langs z (op x = c), van a0 tot a1 en van ya tot yb hoog; gaten [a, b, y0, y1]. */
  const gatenMuur = (as, c, a0, a1, ya, yb, dik, gaten, maak) => { const ks = [...new Set([a0, a1, ...gaten.flatMap((g) => [g[0], g[1]])])].filter((k) => k >= a0 && k <= a1).sort((p_, q) => p_ - q);
    for (let i = 0; i < ks.length - 1; i++) { const s_ = ks[i], e = ks[i + 1], mid = (s_ + e) / 2; if (e - s_ < 0.005) continue;
      const open = gaten.filter((g) => mid > g[0] && mid < g[1]).map((g) => [g[2], g[3]]).sort((p_, q) => p_[0] - q[0]); let y = ya;
      const stuk = (y1_, y2_) => { if (y2_ - y1_ < 0.005) return; if (as === "x") maak(mid, (y1_ + y2_) / 2, c, e - s_, y2_ - y1_, dik); else maak(c, (y1_ + y2_) / 2, mid, dik, y2_ - y1_, e - s_); };
      for (const [g0, g1] of open) { stuk(y, Math.min(g0, yb)); y = Math.max(y, g1); } stuk(y, yb); } };
  const RAAM = { x: -0.2, y: 5.2, b: 0.95, h: 1.15 };   // het raam halverwege (Bobs foto 29-11)
  const RAAMB = { x: -0.5, b: 0.7, h: 1.05, y: y0T + 1.0 + 0.525 };   // (Bob 5-12) het raam beneden, waar eerst de deur zat: wit, kleine ruitjes, groene luiken, links van het midden (foto)
  tdoos(0, TH / 2, -TB / 2 + MD / 2, TB, TH, MD, Mb); tdoos(-TB / 2 + MD / 2, TH / 2, 0, MD, TH, TB, Mb);   // achter en oost dicht
  gatenMuur("z", TB / 2 - MD / 2, -TB / 2, TB / 2, 0, TH, MD, [[DOORGANG.z0, DOORGANG.z1, -1, y0T + DOORGANG.h]], (x, y, z, bx, by, bz) => tdoos(x, y, z, bx, by, bz, Mb));   // west: beneden de doorgang naar de entree
  { const zf = TB / 2 - MD / 2, r0 = RAAM.y - RAAM.h / 2, r1 = RAAM.y + RAAM.h / 2, l0 = RAAM.x - RAAM.b / 2, l1 = RAAM.x + RAAM.b / 2;
    gatenMuur("x", zf, -TB / 2, TB / 2, 0, TH, MD, [[RAAMB.x - RAAMB.b / 2, RAAMB.x + RAAMB.b / 2, RAAMB.y - RAAMB.h / 2, RAAMB.y + RAAMB.h / 2], [l0, l1, r0, r1]], (x, y, z, bx, by, bz) => tdoos(x, y, z, bx, by, bz, Mb));   // voor: de twee ramen
    // de omlijsting: licht natuursteen en een wit kozijn dat openstaat
    tdoos(0, r0 - 0.08, zf + 0.17, RAAM.b + 0.5, 0.16, 0.06, Mlicht, false); tdoos(0, r1 + 0.1, zf + 0.17, RAAM.b + 0.5, 0.2, 0.06, Mlicht, false);
    for (const k of [-1, 1]) { tdoos(k * (RAAM.b / 2 + 0.12), RAAM.y, zf + 0.17, 0.24, RAAM.h, 0.06, Mlicht, false); tdoos(k * (RAAM.b / 2 - 0.02), RAAM.y, zf - 0.25, 0.06, RAAM.h, 0.5, Mwit, false); } }
  // binnen gepleisterd, zodat je door het raam een kamer ziet
  { const bi = TB - 2 * MD - 0.02, y = (HV + TH) / 2, h = TH - HV; doos(0, y, -TB / 2 + MD + 0.01, bi, h, 0.02, Mp, toren); for (const k of [-1, 1]) doos(k * (TB / 2 - MD - 0.01), y, 0, 0.02, h, bi, Mp, toren); }
  // (Bob 4-12: "de trap staat een kwartslag gedraaid"; Bob 5-12: "recht voor je de trap, die links omhoog gaat") de trap loopt langs de achtermuur: de voet
  // in het westen, bij de doorgang en de glazen deur, boven in het oosten. Open treden van licht hout, een witte trapboom met een paal met een bol, de
  // onderkant dicht met gewitte planken (video duiventil-beneden). langs "x", op -1: de trap stijgt naar -x (de voet bij x1); gatX: oostelijk hiervan is de
  // slaapkamervloer open boven de trap (anders stoot je je hoofd).
  const TRAP = { x0: -0.9, x1: 1.72, z0: -1.83, z1: -1.08, langs: "x", op: -1, gatX: 0.6 };
  { const bi = TB / 2 - MD, vl = mat("vloer", { color: "#9a6b44" }); tdoos((TRAP.gatX + bi) / 2, HV, 0, bi - TRAP.gatX, 0.2, 2 * bi, vl); tdoos((-bi + TRAP.gatX) / 2, HV, (TRAP.z1 + 0.03 + bi) / 2, TRAP.gatX + bi, 0.2, bi - TRAP.z1 - 0.03, vl); }   // met het trapgat langs de achtermuur
  tdoos(0, TH - 0.1, 0, TB, 0.2, TB, Mhout);
  // in de gevel kleine nissen: vier aan de voorkant rond het bovenste raam en een paar aan de zijkant (Bobs foto 29-11). Geen hoekstenen.
  { const zf = TB / 2 + 0.01;
    doos(RAAM.x, RAAM.y + RAAM.h / 2 + 0.25, zf + 0.12, RAAM.b + 0.9, 0.36, 0.05, Mlicht, toren);   // de stenen latei boven het raam
    const gat = mat("gat", { color: "#2a1d16" });
    for (const [x, y] of [[-1.45, 4.75], [1.4, 5.1], [1.5, 7.0], [-0.9, 6.5]]) doos(x, y, zf - 0.02, 0.16, 0.2, 0.08, gat, toren);   // vier nissen voor
    for (const [z, y] of [[1.2, 6.8], [0.5, 5.6], [-0.3, 5.9], [-0.6, 4.9], [-1.2, 5.4], [-0.1, 7.6], [0.8, 4.6]]) doos(TB / 2 + 0.01, y, z, 0.08, 0.2, 0.16, gat, toren); }   // en aan de zijkant
  // (Bob 5-12) het raam beneden: een wit kozijn met kleine ruitjes in een witte stenen omlijsting, de groene luiken opengeslagen (src/domein.js raam)
  raam(TX + RAAMB.x, toren.position.y + RAAMB.y, TZ + TB / 2, RAAMB.b, RAAMB.h, { plank: true });
  { const zf = TZ + TB / 2 + 0.085, y = toren.position.y + RAAMB.y; for (let j = 1; j < 3; j++) doos(TX + RAAMB.x, y - RAAMB.h / 2 + (RAAMB.h * j) / 3, zf, RAAMB.b, 0.03, 0.02, Mwit); }   // drie rijen ruitjes (foto)
  // geen puntdak: de muren lopen recht door en aflopend naar achter (een lessenaarsdak achter de rand, Bobs foto)
  { const zij = new THREE.Shape(); zij.moveTo(-TB / 2, 0); zij.lineTo(TB / 2, 0); zij.lineTo(TB / 2, 0.9); zij.closePath();   // voor 0,9 m hoger dan achter
    for (const k of [-1, 1]) { const g_ = new THREE.ExtrudeGeometry(zij, { depth: MD, bevelEnabled: false }); const m_ = new THREE.Mesh(g_, Mb); m_.rotation.y = -Math.PI / 2; m_.position.set(k * (TB / 2) + (k > 0 ? 0 : MD), TH, 0); m_.castShadow = true; toren.add(m_); }
    tdoos(0, TH + 0.45, TB / 2 - MD / 2, TB, 0.9, MD, Mb, false);   // de voorgevel loopt door tot de bovenrand
    const dak = doos(0, TH + 0.3, 0, TB - 2 * MD, 0.08, TB, Mrood, toren); dak.rotation.x = -Math.atan2(0.9, TB); }
  // de slaapkamer: bed onder het raam, nachtkastje, lampje
  const BED = { x: 0.15, z: 0.45, y: HV + 0.1 };   /* (Bob 1-12) opzij voor het trapgat */
  // (Bob 5-12) het bed en het nachtkastje zijn hard, maar alleen op deze verdieping (een doos met hoogte, in de assen van de toren): eerst liep je er
  // dwars doorheen en stond je bovenop de slaper. W.inMeubel (src/main.js) gebruikt ze; src/wakker.js het bed.
  const BEDDOOS = { c: V(BED.x, BED.y + 0.33, BED.z), half: V(0.725, 0.33, 1.025) }, hardBinnen = [{ groep: toren, ...BEDDOOS, naam: "bed" }, { groep: toren, c: V(BED.x + 1.15, BED.y + 0.3, BED.z - 0.75), half: V(0.225, 0.3, 0.225), naam: "nachtkastje" }];
  { const bm = (k) => mat("bed" + k, { color: k }); doos(BED.x, BED.y + 0.2, BED.z, 1.45, 0.4, 2.05, bm("#6b4a30"), toren); doos(BED.x, BED.y + 0.48, BED.z, 1.4, 0.18, 2.0, bm("#e8e4da"), toren); doos(BED.x, BED.y + 0.62, BED.z - 0.78, 0.7, 0.14, 0.38, bm("#f4f1ea"), toren); doos(BED.x + 1.15, BED.y + 0.3, BED.z - 0.75, 0.45, 0.6, 0.45, Mhout, toren);   /* het nachtkastje aan de westkant: in het oosten kom je nu boven */
    const lamp = new THREE.PointLight("#ffd9a0", 5, 6); lamp.position.set(0, TH - 0.8, 0); toren.add(lamp); }
  // ---------- de duiventil van binnen (Bob 1-12, video's): beige tegels, wanden van brede gewitte planken, wit plafond, een steile trap van witte planken ----------
  const binnenTex = (n, r = 1) => { const t = new THREE.TextureLoader().load(`assets/binnen/${n}.jpg?v=${window.VERSIE ?? ""}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(r, r); return t; };
  const Mtegel = mat("binnentegel", { map: binnenTex("tegels-beige", 0.5), roughness: 0.6 }), Mplank = mat("binnenplank", { map: binnenTex("planken-gewit", 0.5), roughness: 0.9 }), Mplafond = mat("plafond", { color: "#f3f1ec", roughness: 0.95 }), Mtrap = mat("trapwit", { color: "#efece4", roughness: 0.7 });
  const TBIN = { bi: TB / 2 - MD, y0: y0T, HV, TH, TRAP, DEUR, ENTREE, DOORGANG, GLASDEUR, RAAMB, groep: toren };
  { const bi = TBIN.bi, y0 = TBIN.y0, h = HV - 0.1 - y0, y = y0 + h / 2, V_ = 0.17, rb0 = RAAMB.x - RAAMB.b / 2, rb1 = RAAMB.x + RAAMB.b / 2, yb0 = RAAMB.y - RAAMB.h / 2, yb1 = RAAMB.y + RAAMB.h / 2;
    doos(0, y0 - 0.01, 0, 2 * bi, 0.02, 2 * bi, Mtegel, toren);   // de vloer
    { const g = TRAP.gatX, zg = TRAP.z1 + 0.03; doos((g + bi) / 2, HV - 0.105, 0, bi - g, 0.01, 2 * bi, Mplafond, toren); doos((-bi + g) / 2, HV - 0.105, (zg + bi) / 2, g + bi, 0.01, bi - zg, Mplafond, toren); }   // het plafond (de onderkant van de slaapkamervloer), open boven de trap
    const plank = (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mplank, toren);
    plank(0, y, -bi + V_, 2 * bi, h, 0.02); plank(-(bi - 0.01), y, 0, 0.02, h, 2 * bi);   // achter en oost; achter en west 17 cm naar voren: de dakranden van de buren (45 cm overstek) staken door de muur de kamer in (Bob 1-12)
    gatenMuur("z", bi - V_, -bi, bi, y0, HV - 0.1, 0.02, [[DOORGANG.z0, DOORGANG.z1, y0 - 1, y0 + DOORGANG.h]], plank);   // west, met de doorgang naar de entree
    { const d = TB / 2 - (bi - V_), xm = (bi - V_ + TB / 2) / 2, zm = (DOORGANG.z0 + DOORGANG.z1) / 2, b_ = DOORGANG.z1 - DOORGANG.z0;   // de dagkanten van de doorgang (planken) en de tegels erin
      for (const z of [DOORGANG.z0, DOORGANG.z1]) plank(xm, y0 + DOORGANG.h / 2, z, d, DOORGANG.h, 0.02); plank(xm, y0 + DOORGANG.h, zm, d, 0.02, b_); doos(xm, y0 - 0.01, zm, d + 0.02, 0.02, b_, Mtegel, toren);
      const Mbalk = mat("balk", { color: "#5a3f2b", roughness: 0.85 }); doos(xm, y0 + DOORGANG.h + 0.01, zm, d + 0.06, 0.22, b_ + 0.3, Mbalk, toren); }   // een donkere houten balk over de brede opening (over de naad van de latei: daar scheen een rood randje door)
    gatenMuur("x", bi - 0.01, -bi, bi, y0, HV - 0.1, 0.02, [[rb0, rb1, yb0, yb1]], plank);   // voor, met het raam
    for (const x of [rb0, rb1]) plank(x, (yb0 + yb1) / 2, (bi + TB / 2) / 2, 0.02, yb1 - yb0, TB / 2 - bi); plank(RAAMB.x, yb1, (bi + TB / 2) / 2, RAAMB.b, 0.02, TB / 2 - bi);   // de nis
    doos(RAAMB.x, yb0 + 0.015, (bi + TB / 2) / 2 - 0.03, RAAMB.b + 0.12, 0.03, TB / 2 - bi + 0.06, Mwit, toren);   // de witte vensterbank
    { const k = mat("kozijnbinnen", { color: "#f6f5f1", roughness: 0.4 }), zk = TB / 2 - 0.05; for (const [x, yy, bx, by] of [[RAAMB.x, yb0 + 0.03, RAAMB.b, 0.06], [RAAMB.x, yb1 - 0.03, RAAMB.b, 0.06], [rb0 + 0.03, (yb0 + yb1) / 2, 0.06, RAAMB.h], [rb1 - 0.03, (yb0 + yb1) / 2, 0.06, RAAMB.h], [RAAMB.x, (yb0 + yb1) / 2, 0.04, RAAMB.h]]) doos(x, yy, zk, bx, by, 0.05, k, toren);
      for (let j = 1; j < 3; j++) doos(RAAMB.x, yb0 + (RAAMB.h * j) / 3, zk, RAAMB.b, 0.025, 0.04, k, toren); } }   // het kozijn van binnen, met de ruitjes
  // de trap (Bob 4-12): 22 open treden van licht hout langs de achtermuur, stijgend naar het oosten (Bob 5-12). Onder de treden een dichte wand van
  // gewitte planken die met de treden mee trapt (op de video hangt daar De kus aan), aan de open kant een witte trapboom, een leuning en
  // onderaan een witte paal met een bol.
  { const n = 22, H_ = HV + 0.1 - TBIN.y0, rise = H_ / n, run = (TRAP.x1 - TRAP.x0) / n, br = TRAP.z1 - TRAP.z0, zm = (TRAP.z0 + TRAP.z1) / 2, y0 = TBIN.y0;
    const Mtrede = mat("trede", { map: binnenTex("planken-gewit", 0.5), color: "#e9d9bb", roughness: 0.75 });
    for (let i = 0; i < n; i++) { const top = y0 + (i + 1) * rise, xm = TRAP.x1 - (i + 0.5) * run; doos(xm, top - 0.02, zm, run + 0.035, 0.04, br, Mtrede, toren);
      { const h_ = Math.min(top - 0.04, y0 + 2.2) - y0; doos(xm, y0 + h_ / 2, TRAP.z1 - 0.01, run + 0.002, h_, 0.02, Mplank, toren); }   // de dichte onderkant aan de kamerkant: trapsgewijs, tot 2,2 m; daarboven zie je de open treden
      vlakken.push([TX + xm - run / 2, TZ + TRAP.z0, TX + xm + run / 2, TZ + TRAP.z1, toren.position.y + top]); }
    const L = Math.hypot(TRAP.x1 - TRAP.x0, H_), hoek = Math.atan2(H_, TRAP.x1 - TRAP.x0);
    const schuin = (dy, hh, dz) => { const m_ = doos((TRAP.x0 + TRAP.x1) / 2, y0 + H_ / 2 + dy, TRAP.z1 + dz, L, hh, 0.045, Mtrap, toren); m_.rotation.z = -hoek; return m_; };
    schuin(0.02, 0.26, 0.03); schuin(0.92, 0.07, 0.03);   // de trapboom en de leuning
    for (let i = 2; i < n - 1; i += 3) { const x = TRAP.x1 - (i + 0.5) * run, top = y0 + (i + 1) * rise; doos(x, top + 0.47, TRAP.z1 + 0.03, 0.035, 0.9, 0.035, Mtrap, toren); }   // spijlen
    doos(TRAP.x1 + 0.03, y0 + 0.62, TRAP.z1 + 0.03, 0.08, 1.24, 0.08, Mtrap, toren); const bol = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), Mtrap); bol.position.set(TRAP.x1 + 0.03, y0 + 1.3, TRAP.z1 + 0.03); toren.add(bol);   // de paal met de bol
    // de trapwand is hard (je loopt niet onder de trap door de planken, en boven is hij de rand van het trapgat); de onderste treden neem je wel van opzij
    blokken.push([TX + TRAP.x0 + 0.45, TZ + TRAP.z1 - 0.03, TX + TRAP.x1 - 3 * run, TZ + TRAP.z1 + 0.02, 0.05]); }   // bovenaan (de laatste 45 cm) open: daar stap je opzij de slaapkamer in
  // de vloeren om op te lopen: beneden de tegels (ook in de doorgang), boven de slaapkamer (zonder het trapgat; je stapt bovenaan opzij de kamer in)
  { const bi = TBIN.bi, y = toren.position.y; vlakken.push([TX - bi, TZ - bi, TX + bi, TZ + bi, y + TBIN.y0], [TX + bi, TZ + DOORGANG.z0, TX + TB / 2, TZ + DOORGANG.z1, y + TBIN.y0]);
    vlakken.push([TX + TRAP.gatX, TZ - bi, TX + bi, TZ + bi, y + HV + 0.1], [TX - bi, TZ + TRAP.z1 + 0.03, TX + TRAP.gatX, TZ + bi, y + HV + 0.1]); }
  // achter de oosthelft van de toren een dicht laag bakstenen deel tot de achtergevel (IGN: 6 m diep; Bob 5-12: daar is geen kamer)
  gebouw(-0.5, 1.9, -6.0, -4.6, 2.6, Mb, Mrood, 1.0, true);
  // het bakstenen gebouw met het rode dak, rechts naast de toren (IGN: 6 m diep, het laatste stuk 9,1 m). Hol (Bob 5-12): de voordeur, de entree en de
  // gang erachter; (Bob 6-12) daarachter de keuken met de badkamer en de slaapkamer. De oostmuur is de toren; achter de entree loopt het gangetje met zijn eigen ramen.
  const Moranje = mat("oranjepan", { map: T("pannen", [15, 72, 52]) });   /* felle oranje pannen (dronefoto's, Bob 30-11) */
  const Mbinwit = mat("binnenwit", { color: "#f3efe7", roughness: 0.95 });
  const dX0 = TX + DEUR.x - DEUR.b / 2, dX1 = TX + DEUR.x + DEUR.b / 2;   // de voordeur (domein)
  const yA = Math.min(gy(4.1, -6.0), gy(15.2, -6.0), gy(4.1, 0), gy(15.2, 0)) - 0.2;   // de voet van de muren (zoals in gebouw)
  // (Bob 6-12, stap 2) de keuken en de slaapkamer erachter: van het gangetje rechtdoor de keuken in (video duiventil-beneden 9-57 s, rondgang 58-98 s).
  // De keuken loopt van de achtermuur (het raam naar de tuin) tot halverwege het lage deel; de achterbouw (IGN: tot 9,1 m) en het lage deel zijn daar één ruimte.
  // KK in domein-assen: de keuken (x0..x1, z0..z1, binnenkant), de badkamer in de hoek bij het gangetje, de slaapkamer ten westen van de keuken.
  const yVl = toren.position.y + TBIN.y0, yAchter = Math.min(gy(6.8, -9.1), gy(15.2, -9.1), gy(6.8, -6.0), gy(15.2, -6.0)) - 0.2;
  const KK = { x0: 7.1, x1: 11.3, xw: 11.42, z0: -8.79, z1: -2.9, raam: { x0: 9.2, x1: 10.6, y0: 1.02, y1: 2.18 }, wc: { x0: 7.1, x1: 9.0, z1: -6.0, deur: [-7.85, -7.1], raam: [-7.8, -7.15, 1.1, 2.0] },   /* (Bob 7-12) de badkamer: groter, met douche, wasbak en wc */
    doorgang: [-5.45, -4.65], slaap: { x0: 11.42, x1: 14.9, z0: -8.79, z1: -4.12, raam: [12.0, 13.0, 0.95, 2.1] } };   /* (Bob 7-12) geen buitendeur maar een raam */
  const yBak = gebouw(4.1, 15.2, -6.0, 0, 2.6, Mb, Moranje, 1.7, false, true, { gaten: [["v", dX0, dX1, toren.position.y + TBIN.y0 + DEUR.h - yA], ["o", -6.0, 0, 99], ["a", 4.1, 15.2, 99]], binnen: Mbinwit });   /* schilddak (dronefoto's) */   // lager dan het witte huis, met een laag dak (foto)
  gebouw(6.8, 15.2, -9.1, -6.0, 2.9, Mb, Moranje, 1.4, true, true, { gaten: [["v", 6.8, 15.2, 99], ["a", KK.raam.x0, KK.raam.x1, yVl + KK.raam.y1 - yAchter, yVl + KK.raam.y0 - yAchter], ["a", KK.slaap.raam[0], KK.slaap.raam[1], yVl + KK.slaap.raam[3] - yAchter, yVl + KK.slaap.raam[2] - yAchter],
    ["o", KK.wc.raam[0], KK.wc.raam[1], yVl + KK.wc.raam[3] - yAchter, yVl + KK.wc.raam[2] - yAchter]], binnen: Mbinwit });   /* (Bob 6-12) hol: de keuken, de badkamer en de slaapkamer */
  { const z = 0, Mgroen = mat("deurgroen", { color: "#8fa592", roughness: 0.6 }), yd = toren.position.y + TBIN.y0, xm = (dX0 + dX1) / 2;   /* de deur zoals op Bobs foto: een brede lichte omlijsting, onder een groen paneel, boven glas in een groen kozijn */
    // de omlijsting van lichte steen: de dagkanten in de muur en een rand op de gevel (links tegen de toren, rechts breder)
    doos(dX0 - 0.07, yd + 1.17, z + 0.03, 0.14, 2.34, 0.06, Mlicht); doos(dX1 + 0.14, yd + 1.17, z + 0.03, 0.28, 2.34, 0.06, Mlicht); doos(xm + 0.07, yd + DEUR.h + 0.13, z + 0.03, dX1 - dX0 + 0.42, 0.26, 0.06, Mlicht);
    for (const x of [dX0 + 0.02, dX1 - 0.02]) doos(x, yd + DEUR.h / 2, -0.15, 0.04, DEUR.h, 0.3, Mlicht); doos(xm, yd + DEUR.h + 0.02, -0.15, dX1 - dX0, 0.04, 0.3, Mlicht);
    doos(xm, yd - 0.02, 0.05, dX1 - dX0 + 0.3, 0.06, 0.75, Mlicht);   // de stoep van steen voor de deur
    // de deur staat open, naar binnen, tegen de muur met de tv (Bob 5-12: de deur opent naar binnen); buiten groen, binnen wit (rondgang 125 s)
    const sch = new THREE.Group(); sch.position.set(dX0 + 0.04, yd, -0.3); sch.rotation.y = Math.PI / 2 - 0.14; D.add(sch); const w = dX1 - dX0 - 0.06, glasD = mat("deurglas", { color: "#3a4a50", roughness: 0.15, metalness: 0.4 });
    doos(w / 2, 0.47, 0.02, w, 0.94, 0.04, Mgroen, sch); for (const [x, y, b, h] of [[w / 2, 2.05, w, 0.1], [0.05, 1.5, 0.1, 1.2], [w - 0.05, 1.5, 0.1, 1.2], [w / 2, 0.97, w, 0.08]]) doos(x, y, 0.02, b, h, 0.04, Mgroen, sch);
    doos(w / 2, 1.5, 0.02, w - 0.2, 1.0, 0.01, glasD, sch); doos(w / 2, 1.1, -0.004, w, 2.18, 0.004, mat("deurbinnen", { color: "#f0eee8" }), sch).position.y = 1.08;
    doos(w - 0.1, 1.02, 0.05, 0.12, 0.02, 0.02, mat("klink", { color: "#c9c9c4", metalness: 0.8, roughness: 0.3 }), sch);
    // het bordje met een boogje en het lampje, rechts naast de deur (foto)
    { const bord = new THREE.Shape(); bord.moveTo(-0.22, 0); bord.lineTo(0.22, 0); bord.lineTo(0.22, 0.42); bord.absarc(0, 0.42, 0.22, 0, Math.PI, false); bord.lineTo(-0.22, 0);
      const m_ = new THREE.Mesh(new THREE.ExtrudeGeometry(bord, { depth: 0.025, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 1 }), mat("bord", { color: "#3d4a52" })); zet(m_, dX1 + 0.62, yd + 1.0, z + 0.03); } doos(dX1 + 0.45, yd + 2.4, z + 0.08, 0.12, 0.18, 0.1, Mzwart);
    raam(10.4, yBak + 1.4, z, 0.9, 1.1); raam(13.6, yBak + 1.4, z, 0.9, 1.1, { dicht: true }); }
  // ---------- de entree en het gangetje (Bob 5-12; domein-assen) ----------
  const DT = (() => {
    const y = toren.position.y + TBIN.y0, H = Math.min(2.45, yA + 2.8 - 0.06 - y),   /* onder de dakrand van het lage deel */ E = { x0: TX + ENTREE.x0, x1: TX + ENTREE.x1, z0: TZ + ENTREE.z0, z1: TZ + ENTREE.z1 }, gd = { x0: TX + GLASDEUR.x0, x1: TX + GLASDEUR.x1 };
    const G = { x0: 2.02, x1: 6.8, z0: -5.88, z1: -4.6 }, ad = { x0: gd.x0, x1: gd.x1 }, dW = 0.12, kamers = [];
    const Mbr = mat("portaalhout", { color: "#a3602e", roughness: 0.5 }), Mru = mat("portaalglas", { color: "#e4f0ee", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false }), Mrand = mat("tegelrand", { color: "#9b3f2b" });
    const steenT = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#efe9de"; x.fillRect(0, 0, 256, 256);
      x.fillStyle = "#c0643f"; for (let j = 0; j < 9; j++) for (let i = 0; i < 2; i++) { const xx = i * 128 + (j % 2) * 60 + ((i * 7 + j * 13) % 19); x.beginPath(); x.ellipse(xx + 40, j * 28 + 16, 34 + ((i + j) % 3) * 8, 5, 0, 0, 6.3); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1.2, 1.2); return t; })();   // gewitte baksteen: rode stenen die door de witkalk steken (video 8-10 s)
    const Mgewit = mat("gewittesteen", { map: steenT, roughness: 0.95 });
    const Mplaf = mat("plafondentree", { color: "#f3f1ec", emissive: "#4a4741", roughness: 0.95 }) /* een beetje eigen licht: zonder lamp erboven werd het plafond donkergrijs */, Mdeurwit = mat("binnendeur", { color: "#f4f2ec", roughness: 0.45 });
    // --- de entree: tegels, wit plafond; de toren aan de oostkant met gewitte planken (daar staat de tv), de westmuur glad wit (de video's)
    doos((E.x0 + E.x1) / 2, y - 0.01, (E.z0 + E.z1) / 2, E.x1 - E.x0, 0.02, E.z1 - E.z0, Mtegel); doos((dX0 + dX1) / 2, y - 0.01, -0.15, dX1 - dX0, 0.02, 0.3, Mtegel);
    doos((E.x0 + E.x1) / 2, y + H, (E.z0 + E.z1) / 2, E.x1 - E.x0 + 0.02, 0.02, E.z1 - E.z0 + 0.02, Mplaf);
    vlakken.push([E.x0, E.z0, E.x1, E.z1, y], [dX0, E.z1, dX1, 0.45, y], [gd.x0, -4.6, gd.x1, E.z0, y]);
    gatenMuur("z", E.x0 + 0.01, E.z0, E.z1, y, y + H, 0.02, [[TZ + DOORGANG.z0, TZ + DOORGANG.z1, y - 1, y + DOORGANG.h]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mplank));   // de toren: planken
    doos(E.x1 + 0.075, y + H / 2, (E.z0 + E.z1) / 2 - 0.15, 0.15, H + 0.1, E.z1 - E.z0 + 0.3, Mbinwit); blokken.push([E.x1, E.z0 - 0.3, E.x1 + 0.15, E.z1, 0.12]);   // de westmuur: glad wit
    gatenMuur("x", -4.45, E.x0, E.x1 + 0.15, y, y + H, 0.3, [[gd.x0, gd.x1, y - 1, y + GLASDEUR.h]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mbinwit));   // de achtermuur met de glazen deur
    blokken.push([E.x0, -4.6, gd.x0, -4.3, 0.12], [gd.x1, -4.6, E.x1 + 0.15, -4.3, 0.12]);
    kamers.push({ n: "entree", x0: E.x0, x1: E.x1, z0: E.z0, z1: E.z1, y0: y, y1: y + H });
    // de glazen deur (Bob 4-12, video 0-3 s, rondgang 109 s): grijsgroen met ruitjes en een gordijntje met kippen; hij staat open, de entree in
    { const grijs = mat("deurgrijsgroen", { color: "#a9b8b2", roughness: 0.5 }), ruit = mat("ruitbinnen", { color: "#e4f0ee", roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false });
      const kip = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#efe6d4"; x.fillRect(0, 0, 128, 128);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const cx = i * 42 + 18 + (j % 2) * 20, cy = j * 32 + 18; x.fillStyle = ["#9a4b33", "#c98d5a", "#7a3b2a"][(i + j) % 3]; x.beginPath(); x.ellipse(cx, cy, 9, 6, 0, 0, 6.3); x.fill(); x.beginPath(); x.arc(cx + 8, cy - 6, 3.5, 0, 6.3); x.fill(); x.fillStyle = "#c8221d"; x.fillRect(cx + 7, cy - 11, 3, 3); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
      const sch = new THREE.Group(); sch.position.set(gd.x1 - 0.02, y, -4.3); sch.rotation.y = Math.PI / 2 - 0.1; D.add(sch);   // scharnier aan de westkant, open tegen de westmuur aan
      const w = gd.x1 - gd.x0 - 0.04, vak = (x, yy, b_, h_, m, d = 0.04) => doos(x, yy, 0, b_, h_, d, m, sch);
      vak(-w / 2, 0.4, w, 0.8, grijs); vak(-0.04, 1.45, 0.08, 1.3, grijs); vak(-w + 0.04, 1.45, 0.08, 1.3, grijs); vak(-w / 2, 2.07, w, 0.08, grijs); vak(-w / 2, 1.45, w - 0.16, 1.3, ruit, 0.01);
      for (let i = 1; i < 3; i++) vak(-0.08 - ((w - 0.16) * i) / 3, 1.45, 0.025, 1.3, grijs); for (let j = 1; j < 4; j++) vak(-w / 2, 0.8 + (1.3 * j) / 4, w - 0.16, 0.025, grijs);
      const gord = doos(-w / 2, 1.45, -0.03, w - 0.18, 1.25, 0.01, mat("kippengordijn", { map: kip, roughness: 0.95 }), sch); void gord; }
    // --- het gangetje: tegels, wit plafond, een lessenaarsdak van rode pannen boven de inham; aan de kant van het erf een lage witte borstwering met een
    // rode tegelrand, bruine houten ramen met ruitjes en de bruine deur naar buiten (met de rood-gele boei); de toren en de entree van achteren gewitte baksteen
    doos((G.x0 + G.x1) / 2, y - 0.02, (G.z0 + G.z1) / 2 - 0.06, G.x1 - G.x0 + 0.12, 0.04, G.z1 - G.z0 + 0.12, Mtegel); vlakken.push([G.x0, G.z0, G.x1, G.z1, y]);
    doos((G.x0 + G.x1) / 2, y + H, (G.z0 + G.z1) / 2, G.x1 - G.x0, 0.03, G.z1 - G.z0, Mplaf);
    { const dak = doos((1.9 + E.x0) / 2, y + H + 0.16, (-6.0 - 4.6) / 2 - 0.1, E.x0 - 1.9 + 0.1, 0.07, 1.8, Mrood); dak.rotation.x = -0.16; }
    doos(G.x0 - dW / 2, y + H / 2 - 0.1, (G.z0 + G.z1) / 2 - dW / 2, dW, H + 0.2, G.z1 - G.z0 + dW, Mb); doos(G.x0 + 0.005, y + H / 2, (G.z0 + G.z1) / 2, 0.01, H, G.z1 - G.z0, Mgewit); blokken.push([1.9, -6.0, G.x0, -4.6, 0.12]);   // de inham loopt dood tegen het dichte deel
    doos((G.x0 + E.x0) / 2, y + H / 2, G.z1 - 0.005, E.x0 - G.x0, H, 0.01, Mgewit);   // de achterkant van de toren
    doos((E.x1 + 0.15 + G.x1) / 2, y + H / 2, -4.525, G.x1 - E.x1 - 0.15, H, 0.15, Mbinwit); blokken.push([E.x1 + 0.15, -4.6, G.x1, -4.45, 0.12]);
    // de westkant (Bob 6-12, stap 2): een doorgang in een dikke muur, links de pijler van gewitte baksteen, en daarachter de keuken (video 9-10 s, rondgang 58-60 s)
    kamers.push({ n: "gang", x0: G.x0, x1: G.x1, z0: G.z0, z1: G.z1, y0: y, y1: y + H });
    const K = (() => {
      const [dg0, dg1] = KK.doorgang, hD = 2.05, x0 = KK.x0, x1 = KK.x1, xw = KK.xw, z0 = KK.z0, z1 = KK.z1, S = KK.slaap, W_ = KK.wc, R_ = KK.raam;
      const binnenT = (n, r = 1, kleur = null) => { const t = new THREE.TextureLoader().load(`assets/binnen/${n}.jpg?v=${window.VERSIE ?? ""}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(r, r); return t; };
      const Mroze = mat("keukenroze", { color: "#f8d9cc", roughness: 0.92 }), Mkplaf = mat("plafondkeuken", { color: "#f4f2ee", emissive: "#6b6760", roughness: 0.95 });
      const Mkvloer = mat("keukenvloer", { map: binnenTex("tegels-beige", 0.5), color: "#d9d4cf", roughness: 0.55 }), Mslvloer = mat("slaapvloer", { map: binnenTex("tegels-beige", 0.5), color: "#6e4b3a", roughness: 0.6 });
      const Msteen = mat("slaapsteen", { map: binnenT("muur-steen-gewit", 0.4), roughness: 0.95 }), Mslwit = mat("slaapwit", { color: "#f2f0ea", roughness: 0.95 });
      const Mwctegel = mat("wctegel", { map: (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#b9b6b0"; x.fillRect(0, 0, 128, 128); x.fillStyle = "#a9a59f"; x.fillRect(0, 0, 128, 2); x.fillRect(0, 64, 128, 2); x.fillRect(0, 0, 2, 64); x.fillRect(64, 64, 2, 64);
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 1.2, 1 / 0.6); return t; })(), roughness: 0.5 });   // grote grijze tegels (rondgang 68-70 s)
      const Mpvc = mat("pvcwit", { color: "#f7f7f5", roughness: 0.35 }), Mglaskeuken = mat("glaskeuken", { color: "#e8f2f4", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }), Mdraad = mat("draadglas", { map: (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#e9eeee"; x.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "190,200,200"},0.18)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }   // het ingegoten, licht gekorrelde glas
        x.strokeStyle = "rgba(70,72,72,0.75)"; x.lineWidth = 1; for (let k = -256; k <= 512; k += 32) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 256, 256); x.stroke(); x.beginPath(); x.moveTo(k, 256); x.lineTo(k + 256, 0); x.stroke(); }   // het draadnet in ruiten, ± 2,5 cm
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.2, 1 / 0.2); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.35, transparent: true, opacity: 0.82 });   /* (Bob 7-12) Engels draadglas */
      const Mbalk = mat("balkslaap", { color: "#8a6a4a", roughness: 0.9 }), Mbalkdonker = mat("balkkeuken", { color: "#3b2e25", roughness: 0.85 });
      /** Een raam van wit kunststof in een muur langs as ("x": op z = c, "z": op x = c) van a0..a1 en y0..y1, n vakken; de dagkanten wit gestuct over de dikte dik. */
      const pvcRaam = (as, c, a0, a1, ya, yb, n, dik, glas = Mglaskeuken) => { const L = a1 - a0, h = yb - ya, m = (a0 + a1) / 2, ym = (ya + yb) / 2, k = 0.065, B = (u, yy, b_, hh, d_, mm, cc = c) => as === "x" ? doos(u, yy, cc, b_, hh, d_, mm) : doos(cc, yy, u, d_, hh, b_, mm);
        B(m, ya + k / 2, L, k, 0.07, Mpvc); B(m, yb - k / 2, L, k, 0.07, Mpvc); B(a0 + k / 2, ym, k, h, 0.07, Mpvc); B(a1 - k / 2, ym, k, h, 0.07, Mpvc); B(m, ym, L - 2 * k, h - 2 * k, 0.01, glas);
        for (let i = 1; i < n; i++) B(a0 + (L * i) / n, ym, 0.085, h, 0.07, Mpvc);
        for (const u of [a0 + 0.006, a1 - 0.006]) B(u, ym, 0.012, h, dik + 0.004, Mbinwit); B(m, yb - 0.006, L, 0.012, dik + 0.004, Mbinwit);   /* binnen de opening: anders schemerde de baksteen van de muur erdoor */ B(m, ya - 0.012, L + 0.04, 0.024, dik + 0.04, Mbinwit); };   // de dagkanten en de vensterbank
      // --- vloeren en plafonds (één hoogte met de gang); de vloer loopt door de doorgang
      doos((x0 + x1) / 2, y - 0.01, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0, Mkvloer); doos((6.8 + x0) / 2, y - 0.01, (dg0 + dg1) / 2, x0 - 6.8, 0.02, dg1 - dg0, Mkvloer);
      doos((S.x0 + S.x1) / 2, y - 0.01, (S.z0 + S.z1) / 2, S.x1 - S.x0, 0.02, S.z1 - S.z0, Mslvloer); doos((x1 + xw) / 2, y - 0.01, (dg0 + dg1) / 2, xw - x1, 0.02, dg1 - dg0, Mkvloer);
      vlakken.push([6.8, z0, S.x1, z1, y]);
      doos((x0 + x1) / 2, y + H + 0.005, (z0 + z1) / 2, x1 - x0, 0.01, z1 - z0, Mkplaf); doos((S.x0 + S.x1) / 2, y + H + 0.005, (S.z0 + S.z1) / 2, S.x1 - S.x0, 0.01, S.z1 - S.z0, Mkplaf);
      doos((x0 + x1) / 2, y + H - 0.09, -3.95, x1 - x0, 0.18, 0.16, Mbalkdonker);   // een donkere balk over de eethoek (rondgang 60-62 s)
      for (const z of [-4.9, -7.6]) doos((S.x0 + S.x1) / 2, y + H - 0.08, z, S.x1 - S.x0, 0.16, 0.14, Mbalk);   // de houten balken in de slaapkamer (rondgang 95-97 s)
      // een brede balk waar het lage deel en de achterbouw tegen elkaar aan staan: daar zakt de dakrand van het lage deel tot 3,5 m (onder het plafond)
      doos((x0 + x1) / 2, y + H - 0.12, -6.3, x1 - x0, 0.24, 0.42, Mbalkdonker); doos((S.x0 + S.x1) / 2, y + H - 0.12, -6.3, S.x1 - S.x0, 0.24, 0.42, Mbalk);
      // --- de oostmuur met de doorgang vanuit het gangetje: dik (30 cm), wit gestuct; aan de gangkant links de pijler van gewitte baksteen
      gatenMuur("z", 6.95, -6.0, z1, y, y + H, 0.3, [[dg0, dg1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mbinwit));
      blokken.push([6.8, -6.0, 7.1, dg0, 0.12], [6.8, dg1, 7.1, z1 + 0.12, 0.12]);
      doos(6.795, y + H / 2, (G.z0 + dg0) / 2, 0.01, H, dg0 - G.z0, Mgewit); doos(6.85, y + hD + 0.005, (dg0 + dg1) / 2, 0.1, 0.01, dg1 - dg0, Mbinwit);
      gatenMuur("z", 7.106, W_.z1 + 0.12, z1, y, y + H, 0.008, [[dg0, dg1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mroze));
      // de deur van de doorgang staat open, de keuken in, tegen de muur (rondgang 59 s: links net na de doorgang)
      const deur = (x, z, ry, b_ = 0.8, open = 0) => { const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.y = ry; D.add(d); doos(b_ / 2, 1.02, 0, b_ - 0.02, 2.04, 0.035, Mdeurwit, d);
        for (const [yy, h_] of [[0.55, 0.75], [1.5, 0.85]]) for (const k of [-1, 1]) doos(b_ / 2, yy, k * 0.019, b_ - 0.24, h_, 0.006, mat("deurpaneel", { color: "#e9e6de", roughness: 0.5 }), d);
        for (const k of [-1, 1]) doos(b_ - 0.1, 1.02, k * 0.04, 0.12, 0.02, 0.03, mat("klink", { color: "#c9c9c4", metalness: 0.8, roughness: 0.3 }), d); void open; return d; };
      deur(x0 + 0.03, dg1, -Math.PI / 2 + 0.05);   // (Bob 7-12) naar het noorden open: aan de zuidkant staat nu de badkamer
      // --- de noordmuur van de keuken (achter de eethoek; daarachter liggen de kamers aan de voorkant, die horen bij stap 3)
      doos((6.8 + S.x1) / 2, y + H / 2, z1 + 0.06, S.x1 - 6.8, H, 0.12, Mbinwit); doos((x0 + x1) / 2, y + H / 2, z1 - 0.004, x1 - x0, H, 0.008, Mroze); blokken.push([6.8, z1, S.x1, z1 + 0.12, 0.12]);
      // --- de muur tussen de keuken en de slaapkamer, met de deur recht tegenover de doorgang (rondgang 59-65 s)
      gatenMuur("z", (x1 + xw) / 2, z0, z1, y, y + H, xw - x1, [[dg0, dg1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mslwit));
      gatenMuur("z", x1 - 0.004, z0, z1, y, y + H, 0.008, [[dg0, dg1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mroze));
      blokken.push([x1, z0, xw, dg0, 0.12], [x1, dg1, xw, z1, 0.12]); doos((x1 + xw) / 2, y + hD + 0.005, (dg0 + dg1) / 2, xw - x1, 0.01, dg1 - dg0, Mslwit);
      deur(x1 - 0.03, dg1, -Math.PI / 2 - 0.08);   // de deur van de slaapkamer staat open, de keuken in (rondgang 61-65 s)
      // --- de slaapkamer: de noordmuur, de muur met de buitendeur van natuursteen (gewit), de rest wit
      doos((S.x0 + S.x1) / 2, y + H / 2, S.z1 + 0.06, S.x1 - S.x0, H, 0.12, Mslwit); blokken.push([S.x0, S.z1, S.x1, z1, 0.12]);
      // (Bob 7-12) de muur van gewitte natuursteen heeft geen buitendeur maar een raam: wit kunststof, twee vakken
      gatenMuur("x", S.z0 + 0.006, S.x0, S.x1, y, y + H, 0.012, [[S.raam[0], S.raam[1], y + S.raam[2], y + S.raam[3]]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Msteen));
      pvcRaam("x", -8.95, S.raam[0], S.raam[1], y + S.raam[2], y + S.raam[3], 2, 0.3);
      // --- het raam boven het aanrecht: wit kunststof, drie vakken (video 10-13 s, rondgang 74-77 s); het raam van de badkamer: draadglas
      pvcRaam("x", -8.95, R_.x0, R_.x1, y + R_.y0, y + R_.y1, 3, 0.3);
      pvcRaam("z", 6.95, W_.raam[0], W_.raam[1], y + W_.raam[2], y + W_.raam[3], 1, 0.3, Mdraad);
      // de muren van de keuken van binnen roze (lichtroze stuc, de video's); achter het aanrecht en het fornuis tegeltjes (src/keuken.js)
      gatenMuur("x", z0 + 0.016, W_.x1 + 0.1, x1, y, y + H, 0.008, [[R_.x0, R_.x1, y + R_.y0, y + R_.y1]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mroze));
      // --- de badkamer in de hoek bij het gangetje (Bob 7-12): een tussenmuur met een deur, grijze tegels (rondgang 67-72 s); douche, wasbak en wc in src/keuken.js
      { const tx = W_.x1, tz = W_.z1, [d0, d1] = W_.deur;
        gatenMuur("z", tx + 0.05, z0, tz + 0.12, y, y + H, 0.1, [[d0, d1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mbinwit)); doos(tx + 0.05, y + hD + 0.005, (d0 + d1) / 2, 0.1, 0.01, d1 - d0, Mbinwit);
        doos((x0 + tx + 0.1) / 2, y + H / 2, tz + 0.06, tx + 0.1 - x0, H, 0.12, Mbinwit);
        blokken.push([tx, z0, tx + 0.1, d0, 0.08], [tx, d1, tx + 0.1, tz + 0.12, 0.08], [x0, tz, tx + 0.1, tz + 0.12, 0.08]);
        gatenMuur("z", tx + 0.104, z0, tz + 0.12, y, y + H, 0.008, [[d0, d1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mroze)); doos((x0 + tx + 0.1) / 2, y + H / 2, tz + 0.124, tx + 0.1 - x0, H, 0.008, Mroze);
        // binnen: tegels tot het plafond
        gatenMuur("z", tx - 0.006, z0, tz, y, y + H, 0.008, [[d0, d1, y - 1, y + hD]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mwctegel)); doos((x0 + tx) / 2, y + H / 2, tz - 0.006, tx - x0, H, 0.008, Mwctegel);
        doos((x0 + tx) / 2, y + H / 2, z0 + 0.016, tx - x0, H, 0.008, Mwctegel); gatenMuur("z", x0 + 0.016, z0, tz, y, y + H, 0.008, [[W_.raam[0], W_.raam[1], y + W_.raam[2], y + W_.raam[3]]], (x, yy, z, bx, by, bz) => doos(x, yy, z, bx, by, bz, Mwctegel));
        doos((x0 + tx) / 2, y - 0.008, (z0 + tz) / 2, tx - x0, 0.02, tz - z0, mat("wcvloer", { color: "#5e5b57", roughness: 0.6 }));
        deur(tx + 0.13, d1, -Math.PI / 2 + 0.05, d1 - d0); }   // (Bob 7-12) de deur staat open, de keuken in, tegen de muur van de badkamer
      kamers.push({ n: "badkamer", x0, x1: W_.x1, z0, z1: W_.z1, y0: y, y1: y + H }, { n: "keuken", x0: 6.8, x1, z0, z1, y0: y, y1: y + H }, { n: "slaapkamer", x0: x1, x1: S.x1, z0: S.z0, z1: S.z1, y0: y, y1: y + H });
      return { ...KK, y, H, hD };
    })();
    // de kant van het erf
    const zb = G.z0 - dW / 2, ob = 0.85;
    for (const [a_, b_] of [[G.x0 - dW, ad.x0], [ad.x1, G.x1 + 0.12]]) { doos((a_ + b_) / 2, y + ob / 2 - 0.15, zb, b_ - a_, ob + 0.3, dW, Mp); doos((a_ + b_) / 2, y + ob / 2, zb + dW / 2 + 0.004, b_ - a_, ob, 0.008, Mbinwit); doos((a_ + b_) / 2, y + ob + 0.02, zb, b_ - a_ + 0.02, 0.04, dW + 0.08, Mrand); }
    blokken.push([G.x0 - dW, -6.0, ad.x0, G.z0, 0.12], [ad.x1, -6.0, G.x1 + 0.12, G.z0, 0.12]);
    const raamvak = (a_, b_, ya, yb, cols, rows, ouder = D, zz = zb) => { const w = b_ - a_, h = yb - ya, xm = (a_ + b_) / 2, ym = (ya + yb) / 2, k = 0.06;
      doos(xm, ya + k / 2, zz, w, k, 0.07, Mbr, ouder); doos(xm, yb - k / 2, zz, w, k, 0.07, Mbr, ouder); doos(a_ + k / 2, ym, zz, k, h, 0.07, Mbr, ouder); doos(b_ - k / 2, ym, zz, k, h, 0.07, Mbr, ouder);
      doos(xm, ym, zz, w - 2 * k, h - 2 * k, 0.01, Mru, ouder);
      for (let i = 1; i < cols; i++) doos(a_ + k + ((w - 2 * k) * i) / cols, ym, zz, 0.025, h - 2 * k, 0.03, Mbr, ouder);
      for (let j = 1; j < rows; j++) doos(xm, ya + k + ((h - 2 * k) * j) / rows, zz, w - 2 * k, 0.025, 0.03, Mbr, ouder); };
    for (const [a_, b_] of [[G.x0, ad.x0], [ad.x1, G.x1]]) { const n = Math.max(1, Math.round((b_ - a_) / 1.1)); for (let i = 0; i < n; i++) raamvak(a_ + ((b_ - a_) * i) / n, a_ + ((b_ - a_) * (i + 1)) / n, y + ob + 0.04, y + 2.2, 3, 3); }
    doos((G.x0 + G.x1) / 2, y + (2.2 + H) / 2, zb, G.x1 - G.x0 + 0.24, H - 2.2, dW, Mbr);   // de houten balk boven de ramen en de deur
    // de deur naar buiten (achter de duiventil): bruin met ruitjes, hij staat open naar buiten (Bob 5-12: vanuit de gang kun je zo naar buiten)
    { const g = new THREE.Group(); g.position.set(ad.x0 + 0.02, y, G.z0 - dW); g.rotation.y = 1.35; D.add(g); const w = ad.x1 - ad.x0 - 0.04;
      doos(w / 2, 0.38, 0, w, 0.76, 0.05, Mbr, g); doos(w / 2, 0.38, 0.03, w - 0.16, 0.6, 0.01, mat("portaalpaneel", { color: "#8f5124", roughness: 0.6 }), g); raamvak(0, w, 0.76, 2.2, 3, 3, g, 0);
      doos(w - 0.08, 1.05, 0.05, 0.02, 0.16, 0.03, M.klink, g); doos(w - 0.12, 1.12, 0.065, 0.1, 0.02, 0.02, M.klink, g); }
    doos((ad.x0 + ad.x1) / 2, y - 0.02, G.z0 - dW / 2, ad.x1 - ad.x0, 0.04, dW + 0.02, Mtegel); vlakken.push([ad.x0, -6.05, ad.x1, G.z0, y]);
    { const yg = gy((ad.x0 + ad.x1) / 2, -6.5); if (y - yg > 0.25) { doos((ad.x0 + ad.x1) / 2, (y + yg) / 2 - 0.1, -6.35, ad.x1 - ad.x0 + 0.3, y - yg, 0.6, Mlicht); vlakken.push([ad.x0 - 0.15, -6.65, ad.x1 + 0.15, -6.05, (y + yg) / 2]); } }   // een stoep als de gang hoog ligt
    // de rood-gele boei aan een touwtje naast de deur (video 3-6 s): wit boven, geel, rood onder
    { const g = new THREE.Group(); g.position.set(ad.x1 + 0.22, y + 1.05, zb + 0.13); D.add(g); const r = 0.085;
      for (const [k, h0, h1] of [["#f4f1ea", 0.32, 0.46], ["#e8b923", 0.16, 0.32], ["#c8221d", 0, 0.16]]) { const m_ = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h1 - h0, 20), mat("boei" + k, { color: k, roughness: 0.55 })); m_.position.y = (h0 + h1) / 2; g.add(m_); }
      for (const [yy, k] of [[0.46, "#f4f1ea"], [0, "#c8221d"]]) { const kap = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 8, 0, 6.3, yy ? 0 : Math.PI / 2, Math.PI / 2), M["boei" + k]); kap.scale.y = 0.5; kap.position.y = yy; g.add(kap); }
      const touw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.55, 6), mat("touw", { color: "#d8cfb8" })); touw.position.y = 0.78; g.add(touw); g.rotation.z = 0.08; }
    // een muurdam van gewitte rode baksteen tussen de inham en de gang (video 8-10 s, rondgang 53 s)
    doos(E.x0 + 0.06, y + H / 2, G.z1 - 0.12, 0.3, H, 0.24, Mgewit); blokken.push([E.x0 - 0.09, -4.84, E.x0 + 0.21, -4.6, 0.08]);
    kamers.push({ n: "inham", x0: G.x0, x1: E.x0, z0: G.z0, z1: G.z1, y0: y, y1: y + H });
    return { y, H, entree: E, gang: G, kamers, glasdeur: gd, achterdeur: ad, voordeur: { x0: dX0, x1: dX1 }, keuken: K };
  })();
  // de bakstenen schuur in het westen: rood dak, blauwgrijze deur, bordje
  const ySchuur = gebouw(21.7, 33, -3.9, 2.5, 3.1, Mp, Moranje, 2.1, false, true, { gaten: [["v", 27.55, 28.45, 2.3], ["a", 29.0, 29.85, 2.35]], binnen: mat("binnenwit", { color: "#f3efe7", roughness: 0.95 }) });   /* hol: gîte A van binnen (Bob 2-12) */   /* het gastenhuis: crème stucwerk met een oranje schilddak (dronefoto's 30-11) */   // plek en maat uit IGN BD TOPO (29-11): 6,7 m van het huis, 11,3 × 6,4 m
  gebouw(21.8, 26.6, -6.45, -4.25, 2.6, Mp, Moranje, 1.2, false, true);   // het aanbouwtje erachter; 35 cm van de muur (de dakrand): eerst stak zijn dak binnen in gîte A door de achtermuur (Bob 2-12)
  gebouw(28.9, 34.5, -21.3, -13.5, 2.9, Mb, mat("grijsdak", { color: "#8c8f92", roughness: 0.8 }), 0.6);   /* grijs, bijna plat dak (dronefoto's) */   // het schuurtje achter de schuur
  gebouw(45.1, 49.6, -16.9, 3.1, 2.4, Mb, Mrood, 1.4, true);   // het lange lage gebouw in het westen (20 m)
  { const z = 2.5; doos(25, ySchuur + 1.05, z + 0.04, 1.0, 2.1, 0.06, M.deurgrijs); doos(25, ySchuur + 1.05, z + 0.02, 1.25, 2.3, 0.04, Mlicht);
    raam(22.8, ySchuur + 1.05, z, 1.0, 2.05, { deur: true }); raam(28.0, ySchuur + 1.05, z, 0.9, 2.1, { deur: true, open: true }); raam(31.0, ySchuur + 1.4, z, 0.9, 1.1);   /* 28,0: de openslaande deuren vanaf het terras staan open (Bob 2-12, de rondgang 1-5) */
    { const dy = ySchuur + 0.32; doos(29.3, dy, z + 1.6, 5.2, 0.08, 3.0, Mhout); for (const [x_, z_] of [[26.9, 0.3], [31.7, 0.3], [26.9, 2.9], [31.7, 2.9]]) doos(x_, dy / 2, z + z_, 0.12, dy, 0.12, Mhout); for (let i = 0; i < 2; i++) doos(26.4, ySchuur + 0.1 + i * 0.14, z + 1.6, 0.5 - i * 0.2, 0.06, 1.2, Mhout); } }   /* houten terras voor het rechterdeel, met een trapje (dronefoto's) */
  // ---------- gîte A van binnen (Bob 2-12, de rondgang van april 2023, 1-20; tools/binnen/kamers.md): van het terras door de openslaande deuren de
  // woonkamer in (zwarte leren bank, tv op een lage kast, geel kleed), links de eethoek met oranje kuipstoelen en de keukenhoek met de houtkachel in een
  // nis van gestreepte baksteen, rechtdoor een gangetje naar de achterdeur met bovenlicht (naar de parkeerplaats). Het meubilair staat in src/binnen.js.
  const GA = (() => {
    let gMax = -Infinity; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) gMax = Math.max(gMax, gy(21.7 + (11.3 * i) / 8, -3.9 + (6.4 * j) / 5));
    const yv = Math.max(ySchuur - 0.18, gMax + 0.04), H = Math.min(2.6, ySchuur + 3.0 - yv), Mbin =   /* het plafond onder de dakrand: anders zag je binnen de pannen */ mat("binnenwit", { color: "#f3efe7", roughness: 0.95 });
    const Mtegel = mat("vloerA", { map: (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#ecebe6"; x.fillRect(0, 0, 128, 128); x.strokeStyle = "#cfcdc6"; x.lineWidth = 2; x.strokeRect(1, 1, 126, 126);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.35 });   // grote lichte tegels, 60 cm
    const wand = (as, c, a_, b_, gaten = []) => { const stuk = (s_, e, y0_, y1_) => { if (e - s_ < 0.01 || y1_ - y0_ < 0.01) return; const m_ = (s_ + e) / 2; if (as === "x") doos(m_, yv + (y0_ + y1_) / 2, c, e - s_, y1_ - y0_, 0.12, Mbin); else doos(c, yv + (y0_ + y1_) / 2, m_, 0.12, y1_ - y0_, e - s_, Mbin); };
      const blok = (s_, e) => { if (e - s_ > 0.01) blokken.push(as === "x" ? [s_, c - 0.06, e, c + 0.06, 0.12] : [c - 0.06, s_, c + 0.06, e, 0.12]); };
      let p_ = a_; for (const [van, tot, hg] of [...gaten].sort((p1, q1) => p1[0] - q1[0])) { stuk(p_, van, 0, H); stuk(van, tot, hg, H); blok(p_, van); p_ = tot; } stuk(p_, b_, 0, H); blok(p_, b_); };
    // vloer (een dikke plaat: het gras steekt er niet door) en plafond
    doos(27.35, yv - 0.135, -0.7, 11.3, 0.3, 6.4, Mtegel); doos(27.35, yv + H + 0.01, -0.7, 10.7, 0.02, 5.8, mat("plafondB", { color: "#f6f4ef", roughness: 0.95 }));
    // de binnenwanden: de woonkamer | de eethoek (een brede doorgang), het gangetje naar de achterdeur tussen de slaapkamer en de badkamer (dicht, met een bruine deur)
    wand("z", 27.2, -3.6, 2.2, [[-0.9, 1.5, 2.3]]);
    wand("x", -1.0, 27.2, 32.7, [[28.95, 29.9, 2.15]]); wand("z", 28.95, -3.6, -1.0); wand("z", 29.9, -3.6, -1.0);
    const Mdeur = mat("deurbruin", { color: "#6b4a38", roughness: 0.7 });
    for (const [x, z, ry] of [[28.08, -1.07, 0], [31.3, -1.07, 0]]) { const d = doos(x, yv + 1.03, z, 0.82, 2.06, 0.04, Mdeur); d.rotation.y = ry; doos(x + 0.3, yv + 1.0, z - 0.04, 0.1, 0.03, 0.04, mat("klink", { color: "#c9c9c9", metalness: 0.8, roughness: 0.3 })); }   // de deuren van de badkamer en de slaapkamer (dicht)
    // de achterdeur: bruin hout met ruitjes, open naar binnen, en een bovenlicht
    { const D_ = [29.0, 29.85], g = new THREE.Group(); zet(g, D_[0], yv, -3.6, D); g.rotation.y = -1.4; doos((D_[1] - D_[0]) / 2, 1.05, 0, D_[1] - D_[0], 2.1, 0.05, Mdeur, g);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) doos(0.2 + j * 0.42, 1.25 + i * 0.32, 0.03, 0.34, 0.26, 0.01, mat("deurruit", { color: "#b9ccd2", roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.5 }), g);
      doos((D_[0] + D_[1]) / 2, yv + 2.32, -3.75, D_[1] - D_[0], 0.34, 0.02, mat("deurruit")); doos((D_[0] + D_[1]) / 2, yv + 2.15, -3.72, D_[1] - D_[0] + 0.1, 0.05, 0.06, Mdeur); }
    vlakken.push([21.7, -3.9 - 0.25, 33, 2.5, yv]);
    // het houten terras (al gebouwd, hierboven) krijgt zijn groene buisleuning op houten palen (Paul, issue #39: daar hangen de waadpakken overheen)
    const dek = ySchuur + 0.36, Mgroen = mat("leuninggroen", { color: "#2f6e4e", roughness: 0.4, metalness: 0.3 }), Mpaal = mat("paalhout", { color: "#6a4a34", roughness: 0.85 }), leuning = [];
    const buis = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), r = V(x1 - x0, 0, z1 - z0).normalize(); for (const hh of [0.95, 0.5]) { const b_ = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 10), Mgroen); zet(b_, (x0 + x1) / 2, dek + hh, 2.5 + (z0 + z1) / 2); b_.quaternion.setFromUnitVectors(V(0, 1, 0), r); }
      leuning.push({ van: [x0, dek + 0.95, 2.5 + z0], tot: [x1, dek + 0.95, 2.5 + z1] }); };   // de bovenste buis (lokale assen) voor wie er iets overheen hangt
    for (const [x, z] of [[26.9, 0.3], [26.9, 0.95], [26.9, 2.25], [26.9, 2.9], [29.3, 2.9], [31.7, 2.9], [31.7, 1.6], [31.7, 0.3]]) doos(x, dek + 0.5, 2.5 + z, 0.1, 1.0, 0.1, Mpaal);
    buis(26.9, 0.3, 26.9, 0.95); buis(26.9, 2.25, 26.9, 2.9); buis(26.9, 2.9, 31.7, 2.9); buis(31.7, 2.9, 31.7, 0.3);   /* aan de westkant een opening bij het trapje */
    for (const [x0, z0, x1, z1] of [[26.85, 2.8, 26.95, 3.45], [26.85, 4.75, 26.95, 5.45], [26.85, 5.35, 31.75, 5.45], [31.65, 2.8, 31.75, 5.45]]) blokken.push([x0, z0, x1, z1, 0.08]);
    const kamers = [["woonkamer", 27.2, 32.7, -1.0, 2.2], ["eethoek", 22.0, 27.2, -3.6, 2.2], ["gangA", 28.95, 29.9, -3.6, -1.0]].map(([n, x0, x1, z0, z1]) => ({ n, x0, x1, z0, z1, y0: yv, y1: yv + H }));
    return { yv, H, kamers, leuning, dek };
  })();


  // ---------- terras, zwembad, tuin ----------
  // stapstenen over het gras van het terras naar het zwembad (dronefoto's, Bob 30-11): ronde lichte stenen, een pas uit elkaar
  { const st = mat("stapsteen", { color: "#d9d2c2", roughness: 0.9 }), van = [-5.2, 3.6], naar = [2.5, 7.4] /* 2 m voor de linkerrand van het zwembad (ZB staat hieronder) */, n = 9;
    for (let i = 0; i < n; i++) { const f = i / (n - 1), x = van[0] + (naar[0] - van[0]) * f + Math.sin(i * 1.7) * 0.12, z = van[1] + (naar[1] - van[1]) * f + Math.cos(i * 2.3) * 0.1; const c_ = cil(x, gy(x, z) + 0.015, z, 0.27, 0.29, 0.04, st, 16); c_.castShadow = false; } }
  // houten terras voor de openslaande deuren
  { const y = gy(-8.4, 1.5) + 0.12; const t_ = doos(-8.4, y - 0.1, 1.5, 6.6, 0.12, 3.0, mat("terrastegel", { map: T("rand") })); /* stenen tegels (foto), geen hout */ t_.receiveShadow = true; vlakken.push([-8.4 - 3.3, 1.5 - 1.5, -8.4 + 3.3, 1.5 + 1.5, y - 0.04]); }
  // het zwembad: helder blauw, lichte tegelrand, rolafdekking aan de korte kant, een robot op de rand
  const ZB = { x: 9.5, z: 8, b: 10, d: 5 };   /* dronefoto's (Bob 30-11): iets meer naar links, voor het lage bakstenen gebouw */   // voor het bakstenen gebouw, recht boven de linker steiger (luchtfoto, video ref/linker-steiger.mp4)
  const yZ = Math.max(gy(ZB.x, ZB.z), gy(ZB.x - 6, ZB.z - 4), gy(ZB.x + 6, ZB.z + 4)) + 0.06;
  // (lokaal 1-12) tegelrand 1,8 m rondom, ook aan de huiskant (Pauls foto voorbeeld/zwembad.JPEG, gemeten met de perspectief van het bad zelf, 5 m breed:
  // voor 1,65, huiskant 1,8, overkant 1,8, korte kant bij de trap 2,0 m); het brede terras van 4,3 m aan de huiskant staat niet op de foto.
  // Van de huiskant lopen twee paadjes van één tegel breed naar het gebouw.
  // (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg) de rand van grijs-beige korrelige steen ("Granite002A", ambientCG CC0, bijgekleurd; randstenen van 50 cm,
  // 1 m per beeld) en het bad zelf met kleine mozaïektegeltjes van 5 cm in gemengde blauwen ("Tiles132A", ambientCG CC0, per tegeltje gekleurd naar de foto;
  // 60 cm per beeld). Beide als KTX2 (tools/zwembad/tegels.py maakt de .jpg, tools/ktx2/omzetten.mjs de .ktx2).
  { const rand = 1.8, tm = mat("zwembadrand", { map: laadT("zwembad-rand.jpg", true, [1, 1]), roughness: 0.85 });
    doos(ZB.x, yZ - 0.6, ZB.z - ZB.d / 2 - rand / 2, ZB.b + 2 * rand, 1.2, rand, tm); doos(ZB.x, yZ - 0.6, ZB.z + ZB.d / 2 + rand / 2, ZB.b + 2 * rand, 1.2, rand, tm);
    for (const k of [-1, 1]) doos(ZB.x + k * (ZB.b / 2 + rand / 2), yZ - 0.6, ZB.z, rand, 1.2, ZB.d, tm);
    // de twee tegelpaadjes naar het gebouw (foto): bij de trapkant (x ± 8) en net voorbij de rol (x ± 17,1), 45 cm breed, tot 30 cm voor de gevel
    for (const px of [ZB.x - 3.0, ZB.x + 6.1]) { const z1 = ZB.z - ZB.d / 2 - rand, z0 = 0.3, n_ = Math.round((z1 - z0) / 0.5);
      for (let i = 0; i < n_; i++) { const zt = z0 + (i + 0.5) * (z1 - z0) / n_; doos(px, gy(px, zt) + 0.005, zt, 0.45, 0.05, (z1 - z0) / n_ - 0.01, tm); } }
    const bak = mat("bak", { map: laadT("zwembad-tegels.jpg", true, [1 / 0.6, 1 / 0.6]), normalMap: laadT("zwembad-tegels-normaal.jpg", false, [1 / 0.6, 1 / 0.6]), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.3 }); doos(ZB.x, yZ - 1.55, ZB.z, ZB.b, 0.1, ZB.d, bak); for (const k of [-1, 1]) { doos(ZB.x, yZ - 0.8, ZB.z + k * (ZB.d / 2 - 0.05), ZB.b, 1.5, 0.1, bak); doos(ZB.x + k * (ZB.b / 2 - 0.05), yZ - 0.8, ZB.z, 0.1, 1.5, ZB.d, bak); }
    // (lokaal 2-12) het water zelf: licht turkoois als op Pauls foto, met vaste rimpeltjes (een kleine normal map van 128 px, geen extra tekenopdracht), zodat
    // lucht en zon erin spiegelen en je ziet dat het bad vol is. Eerst was het zo doorzichtig en vlak dat het bad leeg leek (een boei leek voor de wand te hangen).
    const rimpel = (() => { const n = 128, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"), im = x.createImageData(n, n), P = 2 * Math.PI / n;
      const GOLF = [[3, 1, 0.5], [-2, 3, 0.45], [5, -4, 0.22], [-7, -5, 0.14], [1, 9, 0.1]];   // vijf golfjes (richting in hele golven per tegel, hoogte) die naadloos herhalen
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let gx = 0, gy = 0; for (const [u, v, h] of GOLF) { const s = Math.cos(P * (u * i + v * j) + u * 1.7) * h * P * 8; gx -= u * s; gy -= v * s; }
        const l = Math.hypot(gx, gy, 1), k = (j * n + i) * 4; im.data[k] = (gx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (gy / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255; }
      x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ZB.b / 1.6, ZB.d / 1.6); return t; })();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(ZB.b, ZB.d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#4fc6ea", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.5, emissive: "#137fae", emissiveIntensity: 0.18, /* (Bob 6-12) iets helderder, zodat de blauwe mozaïektegeltjes doorschemeren zoals op de foto */ normalMap: rimpel, normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: 1.8 })); zet(water, ZB.x, yZ - 0.12, ZB.z).castShadow = false;
    // de rol met de lichtblauwe lamellenafdekking: aan de korte kant die van de picknicktafel af ligt (Pauls foto voorbeeld/zwembad.JPEG; lokaal 30-11,
    // eerst stond hij aan de andere korte kant), op witte steunen
    { const xr = ZB.x + ZB.b / 2 + 0.8, wit = mat("rolsteun", { color: "#eef0f1", roughness: 0.5 });
      const rol = cil(xr, yZ + 0.45, ZB.z, 0.34, 0.34, ZB.d + 0.4, mat("afdek", { color: "#9cc9ee", roughness: 0.55 }), 18); rol.rotation.x = Math.PI / 2;
      for (const k of [-1, 1]) { doos(xr, yZ + 0.25, ZB.z + k * (ZB.d / 2 + 0.3), 0.08, 0.5, 0.08, wit); const w = cil(xr, yZ + 0.45, ZB.z + k * (ZB.d / 2 + 0.36), 0.42, 0.42, 0.04, mat("wiel", { color: "#d9dde0" }), 16); w.rotation.x = Math.PI / 2; } }
    // (de zwembadrobot is een echt model van Paul en rijdt door het bad: src/spullen.js)
    // de trap in het bad (Pauls foto voorbeeld/zwembad.JPEG, wachtrij nr. 2; Bob 3-12): brede treden over de HELE korte kant aan de huiskant (de kant van de
    // gîte en de picknicktafel, x klein), van wand tot wand, met één gebogen RVS-leuning aan de kant van het gebouw: hij staat met één poot in de tegelrand,
    // buigt over de rand en loopt schuin mee naar beneden tot op de derde trede. Vier treden van 35 cm diep en 28 cm hoog; de bovenste ligt 10 cm onder water.
    { const x0 = ZB.x - ZB.b / 2 + 0.1, z0 = ZB.z - ZB.d / 2 + 0.1, br = ZB.d - 0.2, diep = 0.35, n = 4, tm = mat("bak");   /* (Bob 6-12) de treden met dezelfde mozaïektegeltjes als het bad (foto: de pad zit op een betegelde trede) */
      for (let i = 0; i < n; i++) { const top = yZ - 0.22 - i * 0.28, onder = yZ - 1.5; doos(x0 + (i + 0.5) * diep, (top + onder) / 2, z0 + br / 2, diep, top - onder, br, tm); }
      ZB.trap = { x0, x1: x0 + n * diep, n, diep, hoog: 0.28 };   // voor de robot, de vissen en de pad
      for (let i = 0; i < n; i++) vlakken.push([x0 + i * diep, z0, x0 + (i + 1) * diep, z0 + br, yZ - 0.22 - i * 0.28]);   /* (Bob 3-12) de treden zijn beloopbaar: je loopt het bad in */
      // de leuning: een buis van ⌀ 43 mm langs een vloeiende lijn (zoals een gebogen RVS-zwembadleuning), 45 cm uit de wand aan de gebouwkant
      const zl = z0 + 0.45, pt = (x, y) => new THREE.Vector3(x, y, zl);
      const lijn = new THREE.CatmullRomCurve3([pt(x0 - 0.55, yZ), pt(x0 - 0.55, yZ + 0.55), pt(x0 - 0.42, yZ + 0.85), pt(x0 - 0.1, yZ + 0.9), pt(x0 + 0.3, yZ + 0.62),
        pt(x0 + 0.68, yZ + 0.2), pt(x0 + 0.85, yZ - 0.1), pt(x0 + 0.88, yZ - 0.4), pt(x0 + 0.88, yZ - 0.78)], false, "centripetal");
      const leuning = new THREE.Mesh(new THREE.TubeGeometry(lijn, 48, 0.0215, 8, false), Mrvs); leuning.castShadow = true; const lg = new THREE.Group(); lg.name = "zwembadleuning"; lg.add(leuning); D.add(lg);   /* in een eigen groep: dan wordt hij hard (src/main.js blokken), je loopt er niet meer doorheen */
      for (const [x, y] of [[x0 - 0.55, yZ], [x0 + 0.88, yZ - 0.78]]) cil(x, y + 0.004, zl, 0.04, 0.04, 0.008, Mrvs, 12); }   // de twee voetplaatjes (op de tegel en op de trede)
    blokken.push([ZB.trap ? ZB.trap.x1 + 0.8 : ZB.x - ZB.b / 2, ZB.z - ZB.d / 2, ZB.x + ZB.b / 2, ZB.z + ZB.d / 2]);   /* (Bob 3-12) behalve de trap: die loop je af; vlak voorbij de onderste trede lig je in het water en zwem je (het blok begint 80 cm verder: met de marge rond de speler was 30 cm te krap) */
    if (ZB.trap) { const xa = ZB.x - ZB.b / 2, za = ZB.z - ZB.d / 2, zb = ZB.z + ZB.d / 2, t = ZB.trap;   // (Bob 3-12) de tegelrand rondom, maar niet over de trap: daar zijn de treden de vloer
      vlakken.push([xa - rand, za - rand, t.x0, zb + rand, yZ], [t.x0, za - rand, t.x1, za + 0.1, yZ], [t.x0, zb - 0.1, t.x1, zb + rand, yZ], [t.x1, za - rand, ZB.x + ZB.b / 2 + rand, za, yZ], [t.x1, zb, ZB.x + ZB.b / 2 + rand, zb + rand, yZ], [ZB.x + ZB.b / 2, za, ZB.x + ZB.b / 2 + rand, zb, yZ],
        [t.x1, za, ZB.x + ZB.b / 2, zb, yZ - 1.5]); }   /* binnen de rand de bodem van het bad: voorbij de onderste trede stap je het diepe in (eerst lag de tegelhoogte erover: een muur) */
    else vlakken.push([ZB.x - ZB.b / 2 - rand, ZB.z - ZB.d / 2 - rand, ZB.x + ZB.b / 2 + rand, ZB.z + ZB.d / 2 + rand, yZ]); }   // de tegelrand rondom (zonder het oude terras, lokaal 1-12)

  // ---------- meubels ----------
  /** Kuipstoel (grijs op de steiger, turquoise bij het bad): een dichte kunststof stoel met hoge rug en armleuningen. */
  // elk meubel wordt hieronder nog uit vormen opgebouwd (als reserve); src/meubels.js zet er het echte model in (assets/meubels)
  const meubels = [], reg = (g, soort, kleur = null) => { meubels.push({ g, soort, kleur }); return g; };
  function kuipstoel(x, z, rot, kleur, y = null) { const g = new THREE.Group(), m = mat("kuip" + kleur, { color: kleur, roughness: 0.55 }); zet(g, x, y ?? vloerOnder(x, z), z); g.rotation.y = rot;
    doos(0, 0.4, 0.02, 0.62, 0.06, 0.55, m, g); doos(0, 0.66, -0.3, 0.7, 0.62, 0.08, m, g); for (const k of [-1, 1]) { doos(k * 0.33, 0.48, -0.02, 0.07, 0.42, 0.62, m, g); doos(k * 0.3, 0.2, 0.22, 0.12, 0.4, 0.12, m, g); doos(k * 0.3, 0.2, -0.25, 0.12, 0.4, 0.12, m, g); } return reg(g, "kunststofstoel", kleur); }
  function adirondack(x, z, rot, kleur, y = null) { const g = new THREE.Group(), m = mat("adi" + kleur, { color: kleur, roughness: 0.6 }); zet(g, x, y ?? vloerOnder(x, z), z); g.rotation.y = rot;
    for (let i = 0; i < 5; i++) doos(-0.24 + i * 0.12, 0.36, 0.05, 0.1, 0.04, 0.55, m, g); for (let i = 0; i < 5; i++) { const l = doos(-0.24 + i * 0.12, 0.72, -0.32, 0.1, 0.8 + (i === 2 ? 0.08 : 0), 0.03, m, g); l.rotation.x = -0.35; }
    for (const k of [-1, 1]) { doos(k * 0.36, 0.58, -0.02, 0.14, 0.03, 0.7, m, g); doos(k * 0.36, 0.28, 0.25, 0.05, 0.56, 0.06, m, g); doos(k * 0.3, 0.2, -0.2, 0.05, 0.4, 0.4, m, g); } return reg(g, "adirondack", kleur); }
  function stapelstoel(x, z, rot, kleur, y = null) { const g = new THREE.Group(), m = mat("st" + kleur, { color: kleur, roughness: 0.5 }); zet(g, x, y ?? vloerOnder(x, z), z); g.rotation.y = rot;
    doos(0, 0.44, 0, 0.46, 0.05, 0.46, m, g); doos(0, 0.72, -0.22, 0.46, 0.5, 0.04, m, g); for (const a of [-1, 1]) for (const b of [-1, 1]) doos(a * 0.21, 0.22, b * 0.2, 0.04, 0.44, 0.04, m, g); return reg(g, "klapstoel", kleur); }
  function tafeltje(x, z, kleur, y = null, b = 0.7) { const g = new THREE.Group(), m = mat("taf" + kleur, { color: kleur, roughness: 0.6 }); zet(g, x, y ?? vloerOnder(x, z), z); doos(0, 0.7, 0, b, 0.04, b, m, g); for (const a of [-1, 1]) for (const c of [-1, 1]) doos(a * (b / 2 - 0.05), 0.35, c * (b / 2 - 0.05), 0.03, 0.7, 0.03, m, g); return reg(g, "tafeltje", kleur); }
  function parasol(x, z, kleur, open, y = null) { const g = new THREE.Group(); zet(g, x, y ?? vloerOnder(x, z), z); cil(0, 0.07, 0, 0.32, 0.36, 0.14, Mzwart, 18, g); cil(0, 1.25, 0, 0.022, 0.022, 2.5, mat("paal", { color: "#c4c4c4", metalness: 0.5 }), 8, g);
    const m = mat("par" + kleur, { color: kleur, roughness: 0.8, side: THREE.DoubleSide }); if (open) zet(new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.45, 8, 1, true), m), 0, 2.4, 0, g); else zet(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1.4, 8), m), 0, 1.9, 0, g); return reg(g, "parasol", null); }
  function band(x, y, z, rot, ouder = D) { if (y < DEK) z += 0.13;   /* een stootband hangt buiten tegen de rand */ const g = new THREE.Group(); g.rotation.y = rot; zet(g, x, y, z, ouder); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.11, 8, 16), Mband)); return reg(g, "band"); }
  function emmer(x, y, z, kleur) { const g = new THREE.Group(); zet(g, x, y, z); cil(0, 0.15, 0, 0.15, 0.12, 0.3, mat("em" + kleur, { color: kleur, roughness: 0.5 }), 14, g); return reg(g, "emmer", kleur); }
  function pot(x, z, palm = true) { const g = new THREE.Group(); zet(g, x, vlakLokaal(x, z) ?? gy(x, z), z);   /* op de tegels als hij daar staat (lokaal 30-11) */ cil(0, 0.28, 0, 0.3, 0.2, 0.56, Mterra, 14, g); cil(0, 0.55, 0, 0.31, 0.31, 0.05, Mterra, 14, g);
    const blad = mat("palmblad", { color: "#3f7a32", roughness: 0.8, side: THREE.DoubleSide });
    if (palm) for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.9).translate(0, 0.45, 0), blad); b.rotation.set(0.5 + Math.random() * 0.5, (i / 9) * 6.28, 0, "YXZ"); zet(b, 0, 0.55, 0, g); }
    else for (let i = 0; i < 6; i++) bol(Math.sin(i) * 0.15, 0.75 + (i % 3) * 0.08, Math.cos(i) * 0.15, 0.2, mat("plant", { color: "#4c8a3a" }), g);
    return reg(g, palm ? "plant-groot" : "plant-pot"); }
  function lig(x, z, rot) { const g = new THREE.Group(), m = mat("lig", { color: "#5c6166", roughness: 0.75 }); zet(g, x, vloerOnder(x, z, 0.33, 0.95), z); g.rotation.y = rot; doos(0, 0.32, 0.2, 0.65, 0.05, 1.4, m, g); const r = doos(0, 0.52, -0.7, 0.65, 0.05, 0.7, m, g); r.rotation.x = -0.7; for (const a of [-1, 1]) doos(a * 0.3, 0.16, 0, 0.04, 0.32, 1.9, Mzwart, g); return reg(g, "ligbed", "#4a4f54"); }
  function prullenbak(x, y, z) { const g = new THREE.Group(); zet(g, x, y, z); cil(0, 0.38, 0, 0.24, 0.22, 0.76, mat("prul", { color: "#7c8084", metalness: 0.6, roughness: 0.4 }), 16, g); cil(0, 0.78, 0, 0.26, 0.26, 0.05, M.prul, 16, g); return reg(g, "prullenbak", null); }

  // tuin bij het huis
  // (lokaal 1-12) de potten zoals op Pauls foto: de grote rode pot met palm op de hoek bij de trap aan de rivierkant, een kleinere rode pot op de rand
  // aan de trapkant; de hoek aan de huiskant van de trap is leeg (daar stonden eerst een palm en een kleine pot)
  const DXZ = ZB.x - 11;   /* alles rond het zwembad schuift mee met het bad (1-12) */
  for (const [x, z, palm] of [[4.6, 11.8, true], [17.4, 11.8, true], [5.0, 9.7, false]]) pot(x + DXZ, z, palm);
  // de groene kuipfauteuils van de foto (assets/meubels/kuipfauteuil.glb, lokaal 1-12; Bob 3-12: ze blijven, maar alle drie op het gras): één op het gras aan de rivierkant bij de rol, één ernaast
  // omgevallen in het gras (op zijn kop, op de schuine bovenrand), één op het gras voorbij de trapkant, met zijn rug naar het bad
  function kuipfauteuil(x, z, rot, om = false) { const g = new THREE.Group(); g.rotation.order = "YXZ"; g.rotation.y = rot;
    if (om) { g.rotation.x = Math.PI - 0.374; zet(g, x, vloerOnder(x, z) + 0.505, z); }   // de schuine bovenrand (70 → 39 cm) plat op de grond
    else zet(g, x, vloerOnder(x, z, 0.39, 0.4), z); return reg(g, "kuipfauteuil"); }
  kuipfauteuil(14.6 + DXZ, 13.5, 0.35);   /* (Bob 3-12) niet meer op de tegelrand: op het gras naar de rivier toe */ kuipfauteuil(11.6 + DXZ, 13.0, 0.4, true); kuipfauteuil(0.7, 11.5, 0.2);
  // aan de huiskant van het bad: metalen stoelen (grijsgroen), witte ronde tafeltjes, donkergrijze ligbedden (zie ref/huis-zwembad-1.jpg)
  function metaalstoel(x, z, rot) { const g = new THREE.Group(), m = mat("metaalstoel", { color: "#93a9a8", roughness: 0.45, metalness: 0.4 }); zet(g, x, vloerOnder(x, z), z); g.rotation.y = rot;
    doos(0, 0.44, 0.02, 0.5, 0.03, 0.48, m, g); const r = doos(0, 0.78, -0.24, 0.5, 0.62, 0.03, m, g); r.rotation.x = -0.15; for (const a of [-1, 1]) { const p1 = cil(a * 0.24, 0.42, 0, 0.012, 0.012, 0.9, Mrvs, 6, g); p1.rotation.x = 0.5; const p2 = cil(a * 0.24, 0.42, 0, 0.012, 0.012, 0.9, Mrvs, 6, g); p2.rotation.x = -0.5; } return reg(g, "klapstoel", "#93a9a8"); }
  function rondTafeltje(x, z) { const g = new THREE.Group(), w = mat("witmetaal", { color: "#f2f2f0", roughness: 0.4, metalness: 0.3 }); zet(g, x, vloerOnder(x, z), z); cil(0, 0.5, 0, 0.26, 0.26, 0.02, w, 20, g); for (let i = 0; i < 3; i++) { const p_ = cil(Math.sin(i * 2.1) * 0.13, 0.25, Math.cos(i * 2.1) * 0.13, 0.012, 0.012, 0.52, w, 6, g); p_.rotation.set(Math.cos(i * 2.1) * 0.45, 0, -Math.sin(i * 2.1) * 0.45); } return g; }
  metaalstoel(14.6 + DXZ, 3.0, Math.PI + 0.3); metaalstoel(16.0 + DXZ, 3.1, Math.PI - 0.2); rondTafeltje(15.3 + DXZ, 2.6); rondTafeltje(20.2 + DXZ, 2.8);
  for (const x of [17.6, 18.9]) lig(x + DXZ, 3.4, Math.PI + 0.1);
  // grote struiken: voor de schuur (laurier) en aan de voet van de toren
  // (de struiken voor de schuur en aan de voet van de toren zijn echte modellen, zie de bomen hieronder; geen bollen meer, Bob 29-11)
  const heesters = [[18.6, -0.4, 2.6], [12.6, 1.0, 2.4]];   // (Bob 5-12, ref/middelste-steiger-open.jpg) bij de middelste steiger geen struiken meer: open gras tot het water, ruimte voor de hengels
  parasol(16.8 + DXZ, 1.6, "#b9b2a4", false); /* (Bob 5-12, ref/middelste-steiger-overzicht.jpg) rechts van de middelste steiger: één stoel op het gras tussen steiger en buitentafel; de andere twee verder opzij */ kuipstoel(-12.6, oeverZ(-12.6) - 2.2, 0.5, "#2a2c2e"); stapelstoel(-6.6, oeverZ(-6.6) - 1.5, Math.PI * 0.9, "#26282a"); tafeltje(-11.4, oeverZ(-11.4) - 2.4, "#26282a");
  // de picknicktafel op het gras bij de middelste steiger
  // (dit is de reserve; main.js zet er het echte model overheen: assets/meubels/picknicktafel.glb, en verbergt deze)
  let picknick; { const x = -9.0, z = oeverZ(-9.0) - 3.6,   /* (Bob 5-12, foto) dichter bij het water, rechts naast de middelste steiger, evenwijdig aan de oever; was -6,5 en 6 m landinwaarts */ g = new THREE.Group(), m = mat("picknick", { map: T("planken", 48, 0.8) }); zet(g, x, gy(x, z), z); g.rotation.y = 0.15; picknick = g;
    /* 3,4 m lang met drie onderstellen, zoals op Pauls foto en het model (lokaal 1-12; was 2,0 m) */
    doos(0, 0.74, 0, 3.4, 0.05, 0.8, m, g); for (const k of [-1, 1]) { doos(0, 0.44, k * 0.7, 3.4, 0.04, 0.28, m, g); for (const a of [-1, 0, 1]) { const p = doos(a * 1.42, 0.37, 0, 0.07, 0.04, 1.7, m, g); p.position.y = 0.36; p.rotation.x = 0; doos(a * 1.42, 0.37, k * 0.35, 0.07, 0.74, 0.07, m, g); } } }
  // (de bollen-struiken langs de gevel zijn weg: die staan niet op Bobs foto's, 28-11)

  // ---------- de steigers ----------
  const DEK = 0.42; // hoogte van de BOVENKANT van het dek boven het water: daar sta je op (lokaal 1-12; eerst was dit het midden van de 7 cm dikke planken en zakte iedereen 3,5 cm in het hout)
  const DIK = 0.07;   // dikte van de planken
  const steigers = [];
  /** Een steiger: dekstukken [cx, cz, bx, bz, draai] (lokaal), banden aan de waterkant, palen, en een stenen trap het talud op. */
  function steiger(naam, x, delen, { hout, trap = null, trapMat = hout }) { const z0 = oeverZ(x), g = new THREE.Group(); zet(g, x, 0, z0); const stukken = [];
    for (const [cx, cz, bx, bz, r = 0, hoger = 0] of delen) { const s = new THREE.Group(); s.position.set(cx, hoger, cz); s.rotation.y = r; s.userData.dek = DEK + hoger; g.add(s);
      doos(0, DEK - DIK / 2, 0, bx, DIK, bz, hout, s).receiveShadow = true; doos(0, DEK - 0.12, bz / 2 - 0.04, bx, 0.18, 0.08, hout, s); doos(-bx / 2 + 0.04, DEK - 0.12, 0, 0.08, 0.18, bz, hout, s); doos(bx / 2 - 0.04, DEK - 0.12, 0, 0.08, 0.18, bz, hout, s);
      for (let i = 0; i <= Math.ceil(bx / 2); i++) for (const k of [-1, 1]) cil(-bx / 2 + 0.1 + i * ((bx - 0.2) / Math.ceil(bx / 2)), DEK - 1.3, k * (bz / 2 - 0.1), 0.08, 0.08, 2.6, mat("paal", { color: "#3e3226" }), 8, s);
      stukken.push(s); }
    // trap = [x, aantal treden, hoger]: hoger = de hoogte van het stuk aan de landkant boven DEK (lokaal 1-12: de rechter steiger begint aan de landkant met een
    // verhoogd deel van 30 cm, 47-67 cm boven het gras ernaast; daar komt een trapje van twee treden het talud op, anders kon je er niet op)
    if (trap) { const [tx_, n, hoog = 0] = trap, st = trapMat, achter = Math.min(...delen.map((d) => d[1] - d[3] / 2)), yTop = gy(x + tx_, z0 + achter - n * 0.42) + 0.04, y0 = DEK + hoog;
      for (let i = 0; i < n; i++) { const top = y0 + ((yTop - y0) * (i + 1)) / n, zc = achter - 0.21 - i * 0.42; doos(tx_, (top - 0.4) / 2, zc, 1.3, top + 0.4, 0.44, st, g);
        vlakken.push([x + tx_ - 0.65, z0 + zc - 0.22, x + tx_ + 0.65, z0 + zc + 0.22, top]); } }   // elke trede is vloer: je loopt de trap op in plaats van door de treden (lokaal 1-12)
    g.updateMatrixWorld(true); const inv = stukken.map((s) => ({ s, b: s.children[0].geometry.parameters }));
    const st_ = { naam, x, z0, groep: g, dek: DEK, stukken,
      /** Lokaal punt (in domein-assen) op dit dek? */
      /** De hoogte van het dek op dit punt (een steiger kan een verhoogd stuk hebben), of null. Bij twee stukken: het hoogste. */
      // eerst de stukken waar het punt echt op ligt; alleen daarbuiten telt een rand van 5 cm (zodat je op de rand aan het water kunt staan). Eerst telde die
      // rand altijd, en gaf een punt 5 cm naast het verhoogde deel de hoogte van het verhoogde deel (lokaal 1-12)
      op(px, pz) { let h = null, rand = null; for (const st of inv) { const { s, b } = st; if (!st.m) { s.updateWorldMatrix(true, false); st.m = new THREE.Matrix4().copy(s.matrixWorld).invert().multiply(D.matrixWorld); } const l = V(px, s.userData.dek, pz).applyMatrix4(st.m),   /* stilstaand stuk: matrix één keer (lokaal 1-12) */ dx = Math.abs(l.x) - b.width / 2, dz = Math.abs(l.z) - b.depth / 2;
        if (dx <= 0 && dz <= 0) h = Math.max(h ?? -Infinity, s.userData.dek); else if (dx < 0.05 && dz < 0.05) rand = Math.max(rand ?? -Infinity, s.userData.dek); } return h ?? rand; },
      punt(lx, lz) { return V(x + lx, DEK, z0 + lz); } };
    steigers.push(st_); return st_; }

  // de linker steiger, bij de toren: laag en lang langs de oever, stenen trap omhoog, zwarte stoeltjes, rode parasol, de groene boot ligt ervoor
  // (Bob 5-12) echte verweerde planken (Poly Haven, CC0; assets/steigerhout-*.jpg, 2 × 2 m per tegel, de planken langs de steiger) in plaats van getekende:
  // links bruingrijs ("Weathered Planks", ref/linker-steiger-overzicht.jpg), midden licht zilvergrijs met de nagelrijen ("Plank Flooring 03",
  // ref/wim-middelste-steiger.png), rechts donker ("Dark Wooden Planks", ref/rechter-steiger.png)
  const hout = (n, kleur) => mat("hout" + n, { map: laadT(`steigerhout-${n}.jpg`, true, [0.5, 0.5]), color: kleur, roughness: 0.92 });
  const houtL = hout("links", "#f2ede6"), houtM = hout("midden", "#e2e0dc"), houtR = hout("rechts", "#cfc9c2");
  const SL = steiger("links", 16.5, [[0, 0.5, 7.6, 1.9]], { hout: houtL, trap: [0.4, 4], trapMat: mat("steentrap", { map: T("steen"), color: "#b3ada3", roughness: 0.95 }) });   // (Bob 5-12) de trap het talud op is van grijze steen, niet van hout (ref/linker-steiger-overzicht.jpg, ref/middelste-steiger-vanaf-water.jpg)
  { const y = DEK, g = SL.groep; band(-3.2, y - 0.25, 1.48, 0, g); band(2.6, y - 0.25, 1.48, 0, g);
    stapelstoel(SL.x - 3.4, SL.z0 - 3.0, 0.2, "#26282a"); stapelstoel(SL.x - 0.9, SL.z0 + 0.7, -0.3, "#26282a", y); tafeltje(SL.x - 2.2, SL.z0 + 0.25, "#26282a", y, 0.5); parasol(SL.x - 2.4, SL.z0 - 3.3, "#e0573a", false);   /* (Bob 1-12) opgeruimd: de stoelen verder uit elkaar, de parasol niet op de steiger maar boven op het gras; (Bob 3-12) de parasol een stukje opzij, de hengels van de groene boot rechtop ernaast (src/groeneboot.js) en één stoel van de steiger erbij */
    // RVS-trapje aan het westeinde
    for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 14, Math.PI), Mrvs); b.rotation.y = Math.PI / 2; zet(b, 3.4 + k * 0.22, y + 0.05, 1.3, g); cil(3.4 + k * 0.22, y - 0.6, 1.62, 0.02, 0.02, 1.3, Mrvs, 6, g); } }
  // de middelste steiger: twee delen in een hoek, trapje links, drie grijze kuipstoelen, emmers, prullenbak, hengels
  const SM = steiger("midden", -1.7, [[2.5, 0.95, 3.6, 2.9], [-1.8, 0.95, 5.0, 2.9, 0, 0.22]], { hout: houtM });   // laag deel met het trapje, en een verhoogd deel van 22 cm; geen trap (Bobs foto 29-11)
  { const y = DEK, g = SM.groep, P = (lx, lz) => [SM.x + lx, SM.z0 + lz], yh = (lx) => (lx < 0.7 ? DEK + 0.22 : DEK);   // links van 0,7 m het verhoogde deel
    band(-3.4, yh(-3.4) - 0.25, 2.4, 0, g); band(1.6, y - 0.25, 2.4, 0, g);
    // (Bob 5-12) de drie grijze stoelen op Wims foto (ref/wim-middelste-steiger.png) zijn dezelfde dikke kunststof kuipfauteuils als de groene bij het
    // zwembad (vier platte poten, brede armleuningen), in grijs: het model van de groene (assets/meubels/kuipfauteuil.glb), niet de witte monobloc
    for (const [lx, lz, r] of [[1.2, 0.7, 0.5], [2.3, 1.1, 0.1], [-2.6, 0.3, -0.3]]) { const [x_, z_] = P(lx, lz), k = new THREE.Group(); k.rotation.order = "YXZ"; k.rotation.y = r; zet(k, x_, yh(lx), z_); reg(k, "kuipfauteuil", "#9aa3a3"); }
    parasol(picknick.position.x + 0.4, picknick.position.z + 0.75, "#c8c2b4", false);   // (Bob 5-12) de band op het vlonder weg; de dichte parasol staat aan de waterkant van de buitentafel (foto)
    emmer(SM.x + 2.6, y, SM.z0 + 1.7, "#e9e9e4"); emmer(SM.x - 1.6, yh(-1.6), SM.z0 + 1.1, "#5a5f63"); { const k = new THREE.Group(); zet(k, -1.7, yh(-1.7), 1.15, g); doos(0, 0.15, 0, 0.35, 0.3, 0.3, mat("krukje", { color: "#4d5258" }), k); reg(k, "krukje"); const a = new THREE.Group(); zet(a, -2.6, yh(-2.6), 1.3, g); a.rotation.y = 0.2; doos(0, 0.12, 0, 0.55, 0.24, 0.38, mat("aasbak", { color: "#dfe7c8", transparent: true, opacity: 0.85 }), a); reg(a, "curver"); }
    prullenbak(SM.x - 4.0, yh(-4.0), SM.z0 + 0.2);
    { const k = new THREE.Group(); zet(k, 0.6, yh(0.6), 0.9, g); k.rotation.y = 0.3; doos(0, 0.14, 0, 0.4, 0.28, 0.27, mat("krat", { color: "#1f7a3a", roughness: 0.5 }), k); reg(k, "krat"); }   // een krat Heineken (Paul), om mee te sjouwen
    // (lokaal 2-12, Paul 1-12) hier stonden drie hengelsteunen met hengels; die hengels staan nu in twee Sand Spikes in het gras achter deze steiger (src/grashengels.js)
    // het RVS-trapje aan het lage deel
    for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 14, Math.PI), Mrvs); b.rotation.y = Math.PI / 2; zet(b, 3.6 + k * 0.22, y + 0.05, 2.25, g); cil(3.6 + k * 0.22, y - 0.6, 2.45, 0.02, 0.02, 1.3, Mrvs, 6, g); } }
  // de rechter steiger: donker hout onder hoge bomen, drie banden, oranje vlaggetjes, turquoise en witte stoelen
  const SR = steiger("rechts", -21, [[0, 1.65, 6.4, 1.6], [-0.3, 0.2, 4.6, 1.3, 0, 0.3]], { hout: houtR, trap: [-0.3, 2, 0.3] });   // laag deel aan het water en een verhoogd deel naar het gras (Bobs foto vanaf het water, 29-11)
  { const y = DEK, g = SR.groep; for (const lx of [-2.9, 0.4, 2.9]) band(lx, y - 0.22, 2.45, 0, g);   // drie banden aan de voorkant
    // op het lage deel een turquoise Adirondack en een blauwe koelbox; op het gras erachter twee bordeauxrode klapstoelen, een turquoise stoel en een tafeltje
    adirondack(SR.x + 1.4, SR.z0 + 1.7, Math.PI * 1.05, "#45d1c6", y); emmer(SR.x - 0.6, y + 0.3, SR.z0 + 0.4, "#2f8fd8");
    for (const [lx, lz, r, k] of [[-1.4, -1.6, Math.PI * 0.9, "#6b1f2e"], [0.2, -1.8, Math.PI, "#45d1c6"], [1.6, -1.6, Math.PI * 1.1, "#6b1f2e"]]) stapelstoel(SR.x + lx, SR.z0 + lz, r, k);
    tafeltje(SR.x - 2.6, SR.z0 - 1.5, "#6b4a30", null, 0.5);
    // de vlaggetjeslijn langs de oever naar het oosten
    const vl = mat("vlag", { color: "#ff6a1f", side: THREE.DoubleSide }); const a = V(-3.9, y + 0.2, 1.9), b = V(-11, 0.5, 1.2);
    for (let i = 0; i <= 14; i++) { const f = i / 14, p = a.clone().lerp(b, f); p.y -= Math.sin(f * Math.PI) * 0.25; const v = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(-0.12, 0, 0), V(0.12, 0, 0), V(0, -0.2, 0)]), vl); v.geometry.computeVertexNormals(); zet(v, p.x, p.y, p.z, g); } }

  // ---------- de groene boot: polyester roeiboot met elektromotor, aan de linker steiger ----------
  const boot = maakGroeneBoot(mat, cil, doos, zet);
  boot.position.set(SL.x - 0.6, 0.02, SL.z0 + 2.4); boot.rotation.y = Math.PI / 2 + 0.06; D.add(boot);

  // ---------- bomen: populieren achter het huis, grote bomen in het oosten en rond de rechter steiger (echte modellen: src/natuur.js) ----------
  const bomen = [];
  { const boom = (x, z, h, soort) => { if (x > 15.2 && x < 21.8 && z > -10.2 && z < -0.3) return;   /* niet op de asfalten parkeerplaats */ const p = wereld(x, 0, z); bomen.push({ x: p.x, z: p.z, y: gy(x, z), h, soort }); };
    for (let x = -55; x <= -12; x += 2.8) if (Math.abs(x + 24) > 8) boom(x + Math.sin(x) * 0.5, -117 + Math.cos(x) * 1.5, 22 + ruis(x, 1) * 5, "populier");   /* (Bob 1-12) voorbij de straat: op z -72 stonden ze midden in de schapenweide; niet op de twee huizen aan de overkant */   // twee rijen populieren ver achteraan, voorbij het weiland (dronefoto's 30-11)
    for (let x = 22; x <= 62; x += 2.8) if (Math.abs(x - 54) > 7) boom(x + Math.sin(x) * 0.5, -121 + Math.cos(x) * 1.5, 22 + ruis(x, 2) * 5, "populier");   /* (Bob 1-12) ook voorbij de straat: op z -64 stonden ze dwars over de oprit */   // de rij populieren van noord naar zuid ten oosten van de schuur (de smalle donkere streep op de luchtfoto)
    // de grote bomen op de luchtfoto: een dicht bos ten westen van het huis tot aan de oever, een groep achter het huis en de oprit, en bomen in het noordoosten
    for (const [x, z, h] of [[-35, -14, 16], [-41, -22, 17], [-32, -28, 15], [-45, -8, 15], [-38, -34, 16], [-24, -37, 13], [-48, 2, 14], [-42, 24, 13], [-36, 26, 12], [-8, -38.5, 15], [6, -38, 13], [16, -39.5, 12], [23.5, -39, 14], [37, -44, 13], [46, -32, 14], [46, -50, 15]]) boom(x + ruis(z, 4) * 1.5, Math.min(z, oeverZ(x) - 2.5), h + ruis(x, 5) * 2, "esdoorn");
    for (const [x, z, h, soort] of [[9, -20.5, 3.2, "struik"], [12.5, -22, 2.6, "struik"], [15, -19.5, 2.2, "struik"]]) boom(x, z, h, soort);   // het ovale gazon met struiken binnen de oprit, en de grote bomen erachter
    // struiken langs de oever tussen de steigers (de stekken), zoals op Bobs foto's en video
    for (const [x, z, h] of heesters) boom(x, z, h, "struik");
    for (const [a, b, d] of [[-38, -25.5, 1], [-16.5, -13, 0.6], [6, 12.5, 0.6], [21, 34, 0.8]]   /* (Bob 5-12) van x -13 tot 6 open: de oever rond de middelste steiger is op de foto open gras */)   /* ook links van de middelste steiger dichter en hoger (dronefoto's) */ for (let x = a; x < b; x += (1.6 + ruis(x, 3) * 1.4) * d) { const z = oeverZ(x) - 1.1 - ruis(x, 7) * 1.6; boom(x, z, (2.2 + ruis(x, 9) * 2.4) * (d < 1 ? 1.35 : 1), "struik"); }   // tussen de rechter en de middelste steiger dichter en hoger (dronefoto's)
    for (const [x, h] of [[5, 14], [21.5, 12.5]]) boom(x, oeverZ(x) - 3.6, h, "esdoorn");   /* (Bob 5-12) de esdoorn naast de middelste steiger iets opzij (stond op het pad) */   // de twee grote ronde bomen op de oever: tussen de middelste steiger en het zwembad, en rechts van de linker steiger
    for (const [x, z, h, soort] of [[19.6, 99, 7, "esdoorn"], [-36, 6, 15, "esdoorn"], [-33, 14, 13, "esdoorn"], [-41, -2, 15, "esdoorn"], [-35, 19, 10, "wilg"], [-35, 12, 14, "esdoorn"], [-25, -6, 12, "esdoorn"],   /* het gazon ten westen van het huis is open (luchtfoto): het bos begint pas bij ± 30 m */ [33, 6, 12, "esdoorn"], [36, -6, 14, "esdoorn"], [-14, -20, 12, "esdoorn"], [31, -20, 11, "esdoorn"], [29, 15, 9, "wilg"], [-40, 18, 10, "wilg"]]) boom(x, Math.min(z, oeverZ(x) - 2.5), h, soort); }

  // ---------- het erf (Bob 1-12): de schapenweide naast de oprit, de erfgrenzen met de buren (een hek met planten: je loopt niet zomaar naar
  // de buren), en langs de straat een brede heg van 2 m over de hele breedte van het perceel, met de oprit erdoor. Waar: Bobs tekening op de
  // luchtfoto, omgerekend met het huis, de schuren en het zwembad als vaste punten (± 2 m); de oprit en de straat uit IGN BD TOPO.
  const ERF = (() => {
    const oprit = [[27, -8], [27.2, -16], [29, -24], [30, -31], [31, -40], [32.3, -55], [34, -67], [35.5, -80], [37, -95], [37.7, -103], [37.9, -108]];
    const straatHeg = [[47.5, -107], [37.7, -104.6], [23, -101.6], [15, -101.6], [-26, -100.6], [-42.6, -98.6]], hegGat = [35.4, 40];   // het gat: de oprit (x)
    const west = [[41, oeverZ(41) - 0.8], [43.6, -20], [47.5, -107]], oost = [[-58.7, oeverZ(-58.7) - 0.8], [-42.6, -98.6]];
    const weide = [[26, -44], [33, -99], [-29, -96], [-35, -42]], poort = [-1.5, 1.5];   // de weide (het hek rond), en de opening in het hek aan de kant van het huis (x)
    const binnen = (x, z, P = weide) => { let in_ = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) in_ = !in_; } return in_; };
    // de lijnen waar je niet doorheen kunt: [ax, az, bx, bz, halve dikte]
    const lijnen = [], lijn = (P, r, gat = null, alleen = null) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1];
      if (gat && (alleen === null || alleen === i) && Math.min(ax, bx) < gat[1] && Math.max(ax, bx) > gat[0]) { const t0 = (gat[0] - ax) / (bx - ax), t1 = (gat[1] - ax) / (bx - ax), [ta, tb] = [Math.min(t0, t1), Math.max(t0, t1)];
        if (ta > 0) lijnen.push([ax, az, ax + (bx - ax) * ta, az + (bz - az) * ta, r]); if (tb < 1) lijnen.push([ax + (bx - ax) * tb, az + (bz - az) * tb, bx, bz, r]); continue; }
      lijnen.push([ax, az, bx, bz, r]); } };
    lijn(straatHeg, 0.8, hegGat); lijn(west, 0.35); lijn(oost, 0.35); lijn([...weide, weide[0]], 0.1, poort, 3);   /* de poort zit alleen in de kant naar het huis */
    // de heg en de planten op de erfgrens: dezelfde echte struiken als in de tuin (src/natuur.js), dicht op elkaar
    const langs = (P, stap, h, dh, gat = null) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < l; d += stap) { const x = ax + ((bx - ax) * d) / l, z = az + ((bz - az) * d) / l; if (gat && x > gat[0] - 0.6 && x < gat[1] + 0.6) continue; const p = wereld(x, 0, z); bomen.push({ x: p.x, z: p.z, y: gy(x, z), h: h + ruis(x, z) * dh, soort: "struik" }); } } };
    langs(straatHeg, 1.05, 2.0, 0.35, hegGat); langs(west, 2.1, 1.7, 0.9); langs(oost, 2.1, 1.7, 0.9);
    return { oprit, straatHeg, hegGat, west, oost, weide, poort, lijnen, binnen,
      ren: { x: -49, z: -12, b: 5, d: 4 }, hok: { x: -50.2, z: -12, yaw: Math.PI / 2 }, schuur: { x: -48.5, z: -22.5, yaw: Math.PI / 2 } };   // de kippenren en het schuurtje van de ezel: onder de bomen bij de oostgrens (Bobs derde foto)
  })();
  for (const [x0, z0, x1, z1] of [[ERF.ren.x - ERF.ren.b / 2, ERF.ren.z - ERF.ren.d / 2, ERF.ren.x + ERF.ren.b / 2, ERF.ren.z + ERF.ren.d / 2], [ERF.schuur.x - 1.25, ERF.schuur.z - 1.3, ERF.schuur.x + 1.25, ERF.schuur.z + 1.3]]) blokken.push([x0, z0, x1, z1]);
  // geen bomen in de weide (de verspreide bomen uit de kaart, src/wereld.js, vragen dit ook)
  for (let i = bomen.length - 1; i >= 0; i--) { const l = lokaal(V(bomen[i].x, 0, bomen[i].z)); if (ERF.binnen(l.x, l.z) && bomen[i].soort !== "struik") bomen.splice(i, 1); }

  // ---------- de wereld laten weten wat waar is ----------
  D.updateMatrixWorld(true);
  const tw = (p) => p.clone().applyMatrix4(toren.matrixWorld);
  /** Staat doel (wereld) binnen in de duiventil? Dan de camera p (wereld) binnen de muren en onder het plafond houden. (Bob 1-12) */
  /** De camera in een kamer van gîte B: binnen die kamer en onder het plafond (Bob 1-12). */
  const klemKamer = (p, doel) => { const ld = lokaal(doel.clone()), k = [...DT.kamers, ...GA.kamers].find((q) => ld.x > q.x0 && ld.x < q.x1 && ld.z > q.z0 && ld.z < q.z1 && ld.y > q.y0 - 0.5 && ld.y < q.y1 + 0.5); if (!k) return null;
    const lp = lokaal(p.clone()), m = 0.22; lp.x = Math.max(k.x0 + m, Math.min(k.x1 - m, lp.x)); lp.z = Math.max(k.z0 + m, Math.min(k.z1 - m, lp.z)); lp.y = Math.max(k.y0 + 0.7, Math.min(k.y1 - 0.25, lp.y)); return wereld(lp.x, lp.y, lp.z); };
  const inToren = (x, z) => { const l = lokaal(V(x, 0, z)); return l.x > TX - TB / 2 && l.x < TX + TB / 2 && l.z > TZ - TB / 2 && l.z < TZ + TB / 2 + 0.25; };   // voor de camera: in de toren zelf
  // voor kippen en teckels: die blijven buiten de toren, de entree en het gangetje (Bob 5-12)
  const inDuiventil = (x, z) => { const l = lokaal(V(x, 0, z)); return inToren(x, z) || (l.x > 1.9 && l.x < 6.95 && l.z > -6.1 && l.z < 0.5) || (l.x > 6.7 && l.x < 15.3 && l.z > -9.2 && l.z < -2.7); };   /* (Bob 6-12) ook de keuken en de slaapkamer */
  // binnen (Bob 2-12, voor de camera door je eigen ogen): in de duiventil, of in een kamer van gîte B
  const binnen = (p) => { if (inToren(p.x, p.z)) { const l = toren.worldToLocal(p.clone()); return l.y > -0.5 && l.y < TH; } const l = lokaal(p.clone());
    return [...DT.kamers, ...GA.kamers].some((k) => l.x > k.x0 - 0.1 && l.x < k.x1 + 0.1 && l.z > k.z0 - 0.1 && l.z < k.z1 + 0.1 && l.y > k.y0 - 0.5 && l.y < k.y1); };
  const klemBinnen = (p, doel) => { const ld = toren.worldToLocal(doel.clone()), bi = TBIN.bi; if (Math.abs(ld.x) > bi || Math.abs(ld.z) > bi || ld.y < 0 || ld.y > TH) return klemKamer(p, doel);
    const boven = ld.y > HV - 0.4, lp = toren.worldToLocal(p.clone()), m = bi - 0.25; lp.x = Math.max(-m, Math.min(m, lp.x)); lp.z = Math.max(-m, Math.min(m, lp.z)); lp.y = boven ? Math.max(HV + 0.6, Math.min(TH - 0.5, lp.y)) : Math.max(0.7, Math.min(HV - 0.35, lp.y)); return toren.localToWorld(lp); };
  const huis = { groep: toren, pos: toren.getWorldPosition(V(0, 0, 0)), yaw, u, t, naarBinnen: (p) => toren.worldToLocal(p.clone()), uit: (x, y, z) => tw(V(x, y, z)), raam: tw(V(RAAM.x, RAAM.y, TB / 2)), bed: tw(V(BED.x, BED.y + 0.58, BED.z)), bedDoos: BEDDOOS, vloerY: tw(V(0, HV + 0.1, 0)).y, RAAM, BX: TB, BZ: TB, HT: TH };
  const opSteiger = (x, z) => { const l = lokaal(V(x, 0, z)); for (const s of steigers) { if (Math.abs(l.x - s.x) >= 7) continue; const h = s.op(l.x, l.z); if (h !== null) return h; } return null; };
  const inGebouw = (x, z, marge = 0.4) => { const l = lokaal(V(x, 0, z)); for (const [x0, z0, x1, z1, mm] of blokken) { const mg = mm == null ? marge : Math.min(marge, mm); if (l.x > x0 - mg && l.x < x1 + mg && l.z > z0 - mg && l.z < z1 + mg) return true; }
    for (const [ax, az, bx, bz, r] of ERF.lijnen) { const R = r + marge, dx = bx - ax, dz = bz - az; if (l.x < Math.min(ax, bx) - R || l.x > Math.max(ax, bx) + R || l.z < Math.min(az, bz) - R || l.z > Math.max(az, bz) + R) continue;
      const t = Math.max(0, Math.min(1, ((l.x - ax) * dx + (l.z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(l.x - ax - dx * t, l.z - az - dz * t) < R) return true; }   /* het erf: heggen, erfgrenzen, het hek van de weide (Bob 1-12) */
    return false; };
  const wSt = (s, lx, lz) => wereld(s.x + lx, DEK, s.z0 + lz);
  // voor de missies: de middelste steiger is "de" steiger (van de kant naar het water)
  const steigerInfo = { groep: SM.groep, begin: wSt(SM, 0, -0.4), eind: wSt(SM, 0, 1.6), midden: wSt(SM, 0, 0.6), dek: DEK, breed: 2.2, lengte: 2.0 };
  return { hardBinnen, erf: ERF, torenBinnen: TBIN, duiventil: DT, giteA: GA, blokken, klemBinnen, inToren: inDuiventil, binnen, groep: D, meubels, picknick, wereld, lokaal, gy, oeverZ, huis, dozen, steigers, steiger: steigerInfo, opSteiger, opVlak, vlakken, inGebouw, bomen, boot, zwembad: { ...ZB, y: yZ },
    oeverPunt: wereld(-1.7, 0, SM.z0), tuin: wereld(-3, gy(-3, 6), 6.5), lawn: { x0: -16, x1: 20, z0: 1.5 }, t, u, yaw };
}

/** De groene polyester roeiboot (± 3,6 m) met houten zitbanken, beugels en een elektrische buitenboordmotor met helmstok. */
function maakGroeneBoot(mat, cil, doos, zet) {
  const g = new THREE.Group(), L = 3.6, B = 1.35, H = 0.55, NS = 22, NT = 12;
  // de romp als raster: s langs de boot (0 = spiegel, 1 = boeg), a rond de doorsnede
  const pos = [], idx = [];
  const breed = (s) => (s < 0.62 ? 1 - 0.08 * (0.62 - s) : Math.sqrt(Math.max(0, 1 - ((s - 0.62) / 0.38) ** 2)) * 0.92 + 0.08 * (1 - (s - 0.62) / 0.38)) * B / 2;
  const sheer = (s) => H + (s > 0.7 ? ((s - 0.7) / 0.3) ** 2 * 0.18 : 0);
  for (let i = 0; i <= NS; i++) { const s = i / NS, w = breed(s), top = sheer(s), bodem = 0.02 + (s > 0.75 ? ((s - 0.75) / 0.25) ** 1.5 * 0.35 : 0);
    for (let j = 0; j <= NT; j++) { const a = (j / NT) * Math.PI, c = Math.cos(a), sn = Math.sin(a); const x = Math.sign(c) * Math.abs(c) ** 0.55 * w, y = top - (top - bodem) * sn ** 0.35; pos.push(x, y, (s - 0.5) * L); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const groen = mat("bootgroen", { color: "#2b7466", roughness: 0.45, side: THREE.DoubleSide }); const romp = new THREE.Mesh(geo, groen); romp.position.y = -0.18; romp.castShadow = true; g.add(romp);
  // de spiegel (achterkant) dicht
  { const sh = new THREE.Shape(), w = breed(0); for (let j = 0; j <= NT; j++) { const a = (j / NT) * Math.PI, c = Math.cos(a), sn = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** 0.55 * w, y = H - (H - 0.02) * sn ** 0.35; if (j) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), groen); m.position.set(0, -0.18, -L / 2); g.add(m); }
  // het dolboord: een lichtere rand
  { const pts = []; for (let i = 0; i <= NS; i++) { const s = i / NS; pts.push(new THREE.Vector3(breed(s), sheer(s) - 0.18, (s - 0.5) * L)); } for (let i = NS; i >= 0; i--) { const s = i / NS; pts.push(new THREE.Vector3(-breed(s), sheer(s) - 0.18, (s - 0.5) * L)); }
    const rand = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.035, 6, true), mat("bootrand", { color: "#3a8a7a", roughness: 0.5 })); g.add(rand); }
  // zitbanken van hout en de beugels op de zijkant
  const bank = mat("bank", { color: "#b48a5a", roughness: 0.8 }); for (const [z, b] of [[-1.35, 1.15], [0.05, 1.25], [0.95, 1.05]]) doos(0, 0.2, z, b, 0.05, 0.28, bank, g).name = z < 0 ? "achterbank" : "bank";   // achterbank: daar zit je bij de motor (src/groeneboot.js)
  // een vierde plank, doormidden gebroken (Paul, lokaal 30-11): in de grootste open ruimte, tussen de achterste en de middelste bank, net vóór de voeten van wie
  // achterin bij de motor zit. De twee helften hangen aan de boorden en zakken naar het midden; daar zit de breuk, met een paar splinters.
  { const zb = -0.25, lang = 0.54, breuk = mat("bankbreuk", { color: "#d8b98a", roughness: 0.9 });
    for (const [k, hoek] of [[-1, 0.27], [1, 0.19]]) { const h = new THREE.Group(); h.position.set(k * 0.61, 0.2, zb + k * 0.012); h.rotation.z = k * hoek; g.add(h);   // scharnier aan het boord
      doos(-k * lang / 2, 0, 0, lang, 0.05, 0.26, bank, h); doos(-k * (lang - 0.004), 0, 0, 0.01, 0.048, 0.25, breuk, h);   // de plank en het verse hout van de breuk
      for (const [dz, l, r] of [[-0.08, 0.07, 0.25], [0.02, 0.1, -0.15], [0.09, 0.05, 0.4]]) { const sp = doos(-k * (lang + l / 2 - 0.01), 0.005, dz, l, 0.012, 0.02, breuk, h); sp.rotation.y = r * k; sp.rotation.z = -k * 0.12; } } }
  const ring = mat("ring", { color: "#c8ccd0", metalness: 0.8, roughness: 0.3 }); for (const z of [-0.6, 0.5]) for (const k of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 12, Math.PI), ring); r.rotation.set(0, Math.PI / 2, Math.PI); zet(r, k * (breed(0.5 + z / 3.6) + 0.02), 0.22, z, g); }
  // de motor: accu-bak, kop met helmstok, schacht het water in
  const mz = -L / 2 - 0.05; doos(0, 0.45, mz - 0.05, 0.16, 0.22, 0.12, mat("motorkop", { color: "#1d1f22", roughness: 0.4 }), g); const helm = doos(0, 0.5, mz + 0.4, 0.05, 0.05, 0.75, mat("motorkop"), g); helm.rotation.x = -0.15;
  cil(0, -0.05, mz - 0.08, 0.025, 0.025, 1.0, mat("motorkop"), 8, g); cil(0, -0.55, mz - 0.08, 0.06, 0.06, 0.3, mat("motorkop"), 10, g).rotation.x = Math.PI / 2; doos(0, 0.08, -1.45, 0.32, 0.22, 0.2, mat("accu", { color: "#26292d" }), g);
  g.userData = { lengte: L, breed: B };
  return g;
}
