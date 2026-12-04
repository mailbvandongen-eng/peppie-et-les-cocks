// De onthaakmat en het landen van een meerval (Bob 4-12, ref/onthaakmat-1..4.jpg, ref/meerval-landen.mp4).
// De mat (assets/spullen/onthaakmat.glb, gebouwd met tools/mat/) ligt opgerold op het gras. Daar kun je:
//  - uitrollen en oprollen (A), en hem opgerold meenemen (B) en ergens anders neerleggen (A). Hij blijft liggen tot je hem oprolt;
//    via steigertalk zien de anderen waar hij ligt, of hij open is en welke vis erop ligt (spul "onthaakmat").
//  - met een vis in je handen (na de dril, ook na de bellyboat): "Op de mat" (A). Je bukt, legt hem neer en knielt erachter (foto 3).
//    Een reus (vanaf 1,80 m) til je samen: een maat komt erbij knielen (foto 4).
//    "Meten" (A): de vis ligt met zijn bek bij de 0 van het lint, de lengte staat kort bij zijn staart. Soms geeft hij je een klap met
//    zijn staart: je valt achterover, "auw!". "Foto" (A): een maat komt ervoor staan en maakt de foto (met flits); de foto verschijnt als
//    kaartje, zoals de menukaart. "Verlaat" (B): de vis weer in je handen, opstaan; daarna terug in de rivier of naar het zwembad.
//  - snel terugzetten (ref/meerval-landen.mp4): met een vis in je handen aan de waterkant of op de steiger is "Terug" (B) niet meer een
//    plons uit het niets: je knielt aan de rand, houdt de vis bij de bek in het water, en laat hem dan los; hij zwemt weg.
// Het oprollen rekent dit bestand zelf: elk punt van het platte raster komt op een spiraal (r² = r0² + d·lengte/π), zodat de mat
// ook half open kan liggen. Het reliëf (kreukels uit de stofsimulatie) zakt erin waar de mat net is neergelegd.
import * as THREE from "three";
import { V, klem, glad, kortsteHoek, afstandXZ, tussen } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

const L = 2.6, B = 1.25, Z0 = -L / 2, NUL = Z0 + 0.05;   // lengte, breedte, het kopeinde, de 0 van het lint (lokaal)
const LINT_X = 0.465;                                     // binnenkant van de lintstrook (lokaal x)
const DIK = 0.004, KERN = 0.03;                           // dikte per laag, straal van de binnenste winding
const REUS = 1.8;                                         // vanaf deze lengte (m) komt een maat helpen tillen
const SOORTEN = ["Meerval", "Karper", "Brasem", "Snoekbaars", "Barbeel"];

export async function maakOnthaakmat({ scene, dom, W, geluid, renderer, geenBeeld = () => false }) {
  // ---------- het model: één geometrie, de punten zelf te verleggen ----------
  const glb = await laadGlb("spullen/onthaakmat.glb"); glb.scene.updateMatrixWorld(true);
  const delen = []; glb.scene.traverse((o) => { if (o.isMesh) delen.push(o); });
  let n = 0, ni = 0; for (const o of delen) { n += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
  const P0 = new Float32Array(n * 3), RL = new Float32Array(n * 3), UV = new Float32Array(n * 2), UV1 = new Float32Array(n * 2), IX = new Uint32Array(ni);
  const geo = new THREE.BufferGeometry(), mats = []; let a = 0, b = 0;
  for (const o of delen) { const g = o.geometry, p = g.attributes.position, r = g.morphAttributes.position?.[0], rel = g.morphTargetsRelative;
    for (let i = 0; i < p.count; i++) { P0[(a + i) * 3] = p.getX(i); P0[(a + i) * 3 + 1] = p.getY(i); P0[(a + i) * 3 + 2] = p.getZ(i);
      if (r) { RL[(a + i) * 3] = r.getX(i) - (rel ? 0 : p.getX(i)); RL[(a + i) * 3 + 1] = r.getY(i) - (rel ? 0 : p.getY(i)); RL[(a + i) * 3 + 2] = r.getZ(i) - (rel ? 0 : p.getZ(i)); }
      UV[(a + i) * 2] = g.attributes.uv.getX(i); UV[(a + i) * 2 + 1] = g.attributes.uv.getY(i); const u1 = g.attributes.uv1 ?? g.attributes.uv; UV1[(a + i) * 2] = u1.getX(i); UV1[(a + i) * 2 + 1] = u1.getY(i); }
    for (let i = 0; i < g.index.count; i++) IX[b + i] = g.index.getX(i) + a;
    geo.addGroup(b, g.index.count, mats.length); const m = o.material; m.side = THREE.DoubleSide; mats.push(m); a += p.count; b += g.index.count; }
  const POS = new THREE.BufferAttribute(new Float32Array(n * 3), 3); POS.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", POS); geo.setAttribute("uv", new THREE.BufferAttribute(UV, 2)); geo.setAttribute("uv1", new THREE.BufferAttribute(UV1, 2)); geo.setIndex(new THREE.BufferAttribute(IX, 1));
  // punten die dubbel bestaan (de rand van het lint): na het rekenen van de normalen dezelfde normaal, anders zie je een naad
  const dubbel = []; { const k = new Map(); for (let i = 0; i < n; i++) { const s = Math.round(P0[i * 3] * 2000) + "," + Math.round(P0[i * 3 + 2] * 2000); const j = k.get(s); if (j === undefined) k.set(s, i); else dubbel.push(j, i); } }
  const mesh = new THREE.Mesh(geo, mats); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const mat = new THREE.Group(); mat.name = "onthaakmat"; mat.add(mesh); scene.add(mat);
  const G = new Float32Array(n);                         // de grond onder elk punt (t.o.v. mat.position.y), als de mat plat ligt

  // ---------- waar ligt hij ----------
  const grond = (x, z) => W.opSteiger(x, z) ?? W.hoogte(x, z);
  const lokaalNaar = (lx, lz, uit = V()) => mat.localToWorld(uit.set(lx, 0, lz));
  const M = { u: 0, open: false, draagt: false, rol: null, fase: null, t: 0, vis: null, plek: V(), yaw: 0, helper: null, fotograaf: null, fotos: [], label: null, klapT: 0, gemeten: false, terug: null };
  /** Leg de mat neer met het kopeinde (de rol) op p (wereld), uitrollend naar richting yaw. */
  function legNeer(p, yaw) {
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)); mat.rotation.set(0, yaw, 0); mat.position.copy(p).addScaledVector(f, -Z0); mat.position.y = grond(p.x, p.z); mat.updateMatrixWorld(true);
    const w = V(); for (let i = 0; i < n; i++) { lokaalNaar(P0[i * 3], P0[i * 3 + 2], w); G[i] = grond(w.x, w.z) - mat.position.y; }
    vorm(); }
  /** De grond onder de rij op lokale z (midden van de breedte). */
  const grondZ = (z) => { const w = lokaalNaar(0, z); return grond(w.x, w.z) - mat.position.y; };
  /** Kan hij hier helemaal open? (geen water onder de mat) */
  function past(p, yaw) { const f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(Math.cos(yaw), 0, -Math.sin(yaw));
    for (let i = 0; i <= 4; i++) for (const k of [-0.55, 0, 0.55]) { const q = p.clone().addScaledVector(f, (i / 4) * L).addScaledVector(r, k); if (W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) === null) return false; } return true; }

  /** Zet alle punten: de mat is tot u (m) uitgerold, de rest zit in de rol. */
  function vorm() {
    const u = klem(M.u, 0, L), zf = Z0 + u, rest = L - u, ro = Math.sqrt(KERN * KERN + (DIK * rest) / Math.PI), gf = grondZ(zf), A = POS.array, eind = Math.max(0, (u - L + 0.35) / 0.35);
    for (let i = 0; i < n; i++) { const x = P0[i * 3], z = P0[i * 3 + 2];
      if (z <= zf) { const k = glad((zf - z) / 0.35 + eind); A[i * 3] = x + RL[i * 3] * k; A[i * 3 + 1] = G[i] + RL[i * 3 + 1] * k + 0.006; A[i * 3 + 2] = z + RL[i * 3 + 2] * k; }
      else { const s = z - zf, r = Math.sqrt(Math.max(KERN * KERN, ro * ro - (DIK * s) / Math.PI)), th = ((2 * Math.PI) / DIK) * (ro - r);
        A[i * 3] = x; A[i * 3 + 1] = gf + 0.006 + ro - r * Math.cos(th); A[i * 3 + 2] = zf + r * Math.sin(th); } }
    POS.needsUpdate = true; geo.computeVertexNormals(); const N = geo.attributes.normal.array;
    for (let k = 0; k < dubbel.length; k += 2) { const i = dubbel[k] * 3, j = dubbel[k + 1] * 3; for (let c = 0; c < 3; c++) { const m = (N[i + c] + N[j + c]) / 2; N[i + c] = N[j + c] = m; } }
    geo.attributes.normal.needsUpdate = true; geo.computeBoundingSphere(); M.ro = ro; }

  // de mat is een vloer: wie erop staat (of knielt) staat óp de mat
  W.extraVloer?.push((x, z) => { if (!M.open || M.draagt) return null; const l = mat.worldToLocal(V(x, mat.position.y, z)); if (Math.abs(l.x) > B / 2 || l.z < Z0 || l.z > Z0 + M.u) return null; return grond(x, z) + 0.008; });
  const opMat = (pos, rand = 0) => { const l = mat.worldToLocal(pos.clone().setY(mat.position.y)); return Math.abs(l.x) < B / 2 + rand && l.z > Z0 - rand && l.z < Z0 + Math.max(M.u, 0.2) + rand; };
  const rolPunt = () => lokaalNaar(0, Z0 + M.u);

  // beginplek: op het gras tussen het zwembad en de oever, evenwijdig aan de oever (niet bij de stoel en de parasol van de linker steiger)
  { const lx = 9.0, lz = dom.oeverZ(9.0) - 3.4, p = dom.wereld(lx + 1.3, 0, lz), q = dom.wereld(lx - 1.3, 0, lz); legNeer(p, Math.atan2(q.x - p.x, q.z - p.z)); }

  // ---------- samen spelen ----------
  const meld = () => { const k = lokaalNaar(0, Z0); W.samen?.spul?.("onthaakmat", [k.x, k.z, mat.rotation.y, M.open ? 1 : 0, M.vis ? SOORTEN.indexOf(M.vis.v.soort) : -1, M.vis ? +M.vis.v.lengte.toFixed(2) : 0]); };   // het kopeinde (waar de rol ligt als hij dicht is)
  async function vanAnder(w) { if (!Array.isArray(w) || w.length < 4 || M.fase || M.draagt) return;
    const [x, z, yaw, open, s = -1, lengte = 0] = w; legNeer(V(x, 0, z), yaw); M.open = !!open; M.u = M.open ? L : 0; M.rol = null; vorm();
    if (M.vis?.ander) { M.vis.g.removeFromParent(); M.vis = null; }
    if (M.open && s >= 0 && SOORTEN[s] && !M.vis) { const v = { soort: SOORTEN[s], lengte: +lengte }, g = await W.spullen?.zwembad?.maakVis?.(v); if (!g || M.vis) return; scene.add(g); M.vis = { v, g, ander: true }; zetVisOpMat(M.vis, 1); } }

  // ---------- de vis op de mat ----------
  /** Waar ligt de vis (bek bij de 0 van het lint), en waar knielt de visser (aan de andere kant dan het lint)? lokaal */
  const visPlek = (v) => { const l = Math.min(v.lengte, 2.45); return { x: LINT_X - 0.04 - l * 0.07, z: NUL + l / 2, l }; };
  const knielPlek = (v) => { const p = visPlek(v); return { x: p.x - 0.5 - p.l * 0.07, z: p.z - Math.min(0.35, p.l * 0.15) }; };
  function zetVisOpMat(vis, k = 1, van = null) {
    const p = visPlek(vis.v), w = lokaalNaar(p.x, p.z), h = vis.g.userData.half ?? 0.08, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, mat.rotation.y + Math.PI, 0));
    w.y = grond(w.x, w.z) + 0.008 + h * 0.85;
    if (van && k < 1) { vis.g.position.lerpVectors(van.p, w, glad(k)); vis.g.quaternion.slerpQuaternions(van.q, q, glad(k)); vis.g.position.y += Math.sin(k * Math.PI) * 0.12; }
    else { vis.g.position.copy(w); vis.g.quaternion.copy(q); } }
  const BAD = () => W.spullen?.zwembad?.BAD;
  /** De vis uit je handen nemen (het model van het zwembad, src/spullen.js). */
  function neemUitHanden() { const bd = BAD(); if (!bd?.inHand || !bd.handG) return null; const vis = { v: bd.inHand, g: bd.handG }; bd.inHand = null; bd.handG = null; vis.g.visible = true;
    // de greep (W.houdVis) zet het model zelf (het kind van de groep) in de wereld; dat zetten we in de groep, en het kind terug op zijn plek
    const c = vis.g.children[0]; if (c) { c.updateWorldMatrix(true, false); vis.g.position.copy(c.getWorldPosition(V())); vis.g.quaternion.copy(c.getWorldQuaternion(new THREE.Quaternion())); c.position.set(0, 0, 0); c.quaternion.identity(); vis.g.updateMatrixWorld(true); }
    return vis; }
  function terugInHanden(vis) { const bd = BAD(); if (!bd) return; if (bd.inHand) bd.handG?.removeFromParent(); bd.inHand = vis.v; bd.handG = vis.g; }
  const maten = () => (W.maten?.() ?? []).filter((w) => w && !w.extern && w.g.visible && !w.weg);

  function opDeMat(sp) { const vis = neemUitHanden(); if (!vis) return; M.vis = vis; M.naam = sp?.m?.naam ?? null; M.van = { p: vis.g.position.clone(), q: vis.g.quaternion.clone() }; M.fase = "neerleggen"; M.t = 0; M.gemeten = false; M.klapT = tussen(7, 14);
    const k = knielPlek(vis.v), w = lokaalNaar(k.x, k.z); M.plek.set(w.x, 0, w.z); M.yaw = mat.rotation.y + Math.PI / 2;   // naar +x kijken: over de vis heen naar het lint
    if (vis.v.lengte >= REUS) { const h = maten().sort((x, y) => afstandXZ(x.g.position, M.plek) - afstandXZ(y.g.position, M.plek))[0]; if (h) { M.helper = h; h.helpt = true; h.zit = false; h.volgt = false; } }
    geluid.speel("zeil-stap", { gain: 0.3, rate: 0.8 }); meld(); }
  function verlaat() { if (!M.vis) return; M.fase = "opstaan"; M.t = 0; M.van = { p: M.vis.g.position.clone(), q: M.vis.g.quaternion.clone() }; geluid.speel("zeil-stap", { gain: 0.3, rate: 0.9 }); }
  function meten() { if (!M.vis) return; M.gemeten = true; toonLengte(M.vis.v);
    const naam = W.samen?.naam ?? M.naam ?? null; if (naam) W.score?.eigen?.(naam, M.vis.v);   // het scorebord (PR #96), als dat er is
    if (Math.random() < 0.35) M.klapT = tussen(0.6, 1.4); }   // soms geeft hij juist dan een klap
  // de lengte, kort bij de staart op het lint (Bob: alleen deze tekst in beeld)
  function toonLengte(v) { M.label?.removeFromParent(); const c = document.createElement("canvas"); c.width = 256; c.height = 96; const x = c.getContext("2d");
    x.fillStyle = "rgba(20,22,26,0.8)"; x.beginPath(); x.roundRect?.(4, 8, 248, 80, 18); x.fill(); x.fillStyle = "#fff"; x.font = "bold 54px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(v.lengte >= 1 ? `${v.lengte.toFixed(2).replace(".", ",")} m` : `${Math.round(v.lengte * 100)} cm`, 128, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(0.5, 0.19, 1); s.renderOrder = 10;
    const p = visPlek(v), w = lokaalNaar(LINT_X + 0.07, NUL + Math.min(v.lengte, 2.5)); w.y = mat.position.y + grondZ(NUL + v.lengte) + 0.35; s.position.copy(w); scene.add(s); M.label = s; M.labelT = 2.8; }

  // ---------- de foto ----------
  const el = document.createElement("div"); el.id = "matFoto"; el.hidden = true; el.innerHTML = `<div class="polaroid"><img alt=""></div>`; document.body.appendChild(el);
  const stijl = document.createElement("style");
  stijl.textContent = `#matFoto{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#0005;pointer-events:auto}
#matFoto[hidden]{display:none}#matFoto .polaroid{padding:12px 12px 46px;background:#f7f5ef;border-radius:3px;box-shadow:0 10px 34px #000b;transform:rotate(-2deg)}
#matFoto img{display:block;width:min(80vw,440px);aspect-ratio:4/3;object-fit:cover;background:#222}
#matFlits{position:fixed;inset:0;z-index:19;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s ease-out}`;
  document.head.appendChild(stijl); el.addEventListener("click", () => { el.hidden = true; });
  const flitsEl = document.createElement("div"); flitsEl.id = "matFlits"; document.body.appendChild(flitsEl);
  const flits = new THREE.PointLight("#ffffff", 0, 9, 1.6); scene.add(flits);
  const fotoCam = new THREE.PerspectiveCamera(48, 4 / 3, 0.05, 200);
  function foto() { if (!M.vis || M.fase !== "ligt") return; M.fase = "foto"; M.t = 0;
    const kies = maten().filter((w) => w !== M.helper).sort((x, y) => afstandXZ(x.g.position, M.plek) - afstandXZ(y.g.position, M.plek))[0] ?? null;
    M.fotograaf = kies; M.klaarT = null; if (kies) { kies.helpt = true; kies.zit = false; kies.volgt = false; } M.fotoKlaar = false; }
  /** Waar staat de fotograaf: aan de lintkant, 2 m van de vis, met zijn gezicht naar de visser. */
  const fotoPlek = () => { const p = visPlek(M.vis.v); return lokaalNaar(p.x + 2.1, p.z - 0.1); };
  function maakFoto(van) {
    flits.position.copy(van).add(V(0, 0.1, 0)); flits.intensity = W.nacht?.aan ? 30 : 12; M.flitsT = 0.18;
    if (W.nacht?.aan) { flitsEl.style.transition = "none"; flitsEl.style.opacity = "0.75"; requestAnimationFrame(() => { flitsEl.style.transition = ""; flitsEl.style.opacity = "0"; }); }
    const doel = M.vis.g.position.clone().lerp(M.plek.clone().setY(M.vis.g.position.y), 0.35).add(V(0, 0.25, 0));
    fotoCam.position.copy(van); fotoCam.lookAt(doel); fotoCam.updateMatrixWorld(true);
    let url = null;
    if (!geenBeeld() && renderer) { try { const w = 480, h = 360, rt = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(w * h * 4);
      flits.updateMatrixWorld(true); const oud = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, fotoCam); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(oud); rt.dispose();
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), id = x.createImageData(w, h);
      for (let j = 0; j < h; j++) id.data.set(px.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4);   // de rij-volgorde omdraaien
      x.putImageData(id, 0, 0); url = c.toDataURL("image/jpeg", 0.85); } catch (e) { console.warn("foto:", e.message); } }
    M.fotos.push({ url, vis: { ...M.vis.v }, t: Date.now() }); if (M.fotos.length > 30) M.fotos.shift();   // de foto's van vandaag (voor een fotoboekje later)
    if (url) { el.querySelector("img").src = url; el.hidden = false; M.kaartT = 7; } }

  // ---------- snel terugzetten (ref/meerval-landen.mp4) ----------
  function terug(pos, sp = M.sp) {
    const bd = BAD(); if (!bd?.inHand || !sp?.m) return false;
    const e = 0.6, gx = W.oever(pos.x + e, pos.z) - W.oever(pos.x - e, pos.z), gz = W.oever(pos.x, pos.z + e) - W.oever(pos.x, pos.z - e); let yaw = Math.atan2(gx, gz);
    if (!(Math.hypot(gx, gz) > 1e-6)) yaw = sp.yaw;
    let water = null; for (const dy of [0, 0.4, -0.4, 0.8, -0.8]) { const f = V(Math.sin(yaw + dy), 0, Math.cos(yaw + dy)); for (let d = 0.3; d <= 2.6 && !water; d += 0.1) { const q = pos.clone().addScaledVector(f, d); if (W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) === null) { water = q; yaw += dy; } } if (water) break; }
    if (!water) return false;
    const vis = neemUitHanden(); if (!vis) return false;
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)), d = afstandXZ(pos, water);
    // knielen op de rand: tot 45 cm van het water
    const plek = d > 0.75 ? pos.clone().addScaledVector(f, d - 0.6) : pos.clone();
    M.terug = { vis, yaw, f, water: water.clone().addScaledVector(f, 0.1), plek, t: 0, van: { p: vis.g.position.clone(), q: vis.g.quaternion.clone() } }; M.fase = "terug"; return true; }

  // ---------- elk beeld ----------
  const _q = new THREE.Quaternion();
  function houVast(sp, k) {   // de handen op de vis (foto 3): de ene bij de kop, de andere op de rug
    if (!M.vis || !sp.m) return; const g = M.vis.g, l = visPlek(M.vis.v).l, f = V(0, 0, 1).applyQuaternion(g.quaternion), top = g.position.clone().add(V(0, (g.userData.half ?? 0.08) * 0.8, 0));
    sp.m.arm("L", top.clone().addScaledVector(f, l * 0.3 * k), V(0, -1, 0)); sp.m.arm("R", top.clone().addScaledVector(f, -l * 0.05), V(0, -1, 0)); }
  function stapHelper(w, doel, yaw, dt, houding) { if (!w) return true; const p = w.g.position, l = afstandXZ(doel, p);
    if (l > 0.25) { const s = Math.min(l, 4.5 * dt); W.stapNaar(p, p.x + ((doel.x - p.x) / l) * s, p.z + ((doel.z - p.z) / l) * s); w.g.rotation.y = Math.atan2(doel.x - p.x, doel.z - p.z); w.m.zet(l > 2.5 ? "rennen" : "lopen"); return false; }
    w.g.rotation.y += kortsteHoek(yaw - w.g.rotation.y) * Math.min(1, dt * 6); w.m.zet(houding); return true; }
  const laatGaan = (w) => { if (!w) return; w.helpt = false; w.m.zet("staan"); w.terug?.(); };

  function stap(dt, sp) {
    M.t += dt; M.sp = sp;
    if (M.flitsT > 0) { M.flitsT -= dt; flits.intensity = M.flitsT > 0 ? flits.intensity * Math.exp(-dt * 25) : 0; }
    if (M.labelT > 0 && (M.labelT -= dt) <= 0) { M.label?.removeFromParent(); M.label = null; }
    if (M.kaartT > 0 && (M.kaartT -= dt) <= 0) el.hidden = true;
    // uit- of oprollen
    if (M.rol) { const r = M.rol; r.t += dt; const k = klem(r.t / r.duur), e = r.naar > r.van ? 1 - (1 - k) * (1 - k) : k * k * (3 - 2 * k); M.u = r.van + (r.naar - r.van) * e; vorm();
      if (r.klap && k > 0.1) { r.klap = false; geluid.speel("zwiep", { gain: 0.12, rate: 0.6 }); }
      if (sp.m && sp.loop) { sp.loop.wankel = 0.1; sp.loop.yaw += kortsteHoek(r.yaw - sp.loop.yaw) * Math.min(1, dt * 8); sp.g.rotation.set(0, sp.loop.yaw, 0); sp.m.zet("hurken"); }
      if (k >= 1) { M.rol = null; M.open = r.naar > 0; meld(); } return; }
    if (M.draagt) { if (!sp.m) { const p = sp.pos.clone(); legNeer(p, sp.yaw); M.draagt = false; meld(); return; }   // je stapte ergens in: hij valt waar je stond
      const f = V(Math.sin(sp.yaw), 0, Math.cos(sp.yaw)), r = V(-Math.cos(sp.yaw), 0, Math.sin(sp.yaw)), heup = sp.m.plek("DEF-spine001").addScaledVector(f, 0.3).add(V(0, -0.05, 0));
      mat.rotation.set(0, sp.yaw, 0); mat.position.copy(heup).addScaledVector(f, -Z0).add(V(0, -M.ro, 0)); mat.updateMatrixWorld(true);
      sp.m.arm("L", heup.clone().addScaledVector(r, -0.28).add(V(0, -0.02, 0)), V(0, -1, 0).addScaledVector(r, -0.5)); sp.m.arm("R", heup.clone().addScaledVector(r, 0.28).add(V(0, -0.02, 0)), V(0, -1, 0).addScaledVector(r, 0.5)); return; }
    // snel terugzetten
    if (M.fase === "terug") { const T = M.terug, v = T.vis, h = v.g.userData.half ?? 0.08; T.t += dt;
      if (sp.m && sp.loop) { sp.loop.wankel = 0.1; sp.loop.pos.lerp(T.plek, Math.min(1, dt * 6)); sp.loop.yaw += kortsteHoek(T.yaw - sp.loop.yaw) * Math.min(1, dt * 8); sp.g.position.copy(sp.loop.pos); sp.g.rotation.set(0, sp.loop.yaw, 0); sp.m.zet("hurken"); }
      // de vis in het water, de kop tegen de kant (naar de visser toe), een hand aan de onderkaak
      const inWater = T.water.clone().setY(-h * 0.45), q = _q.setFromEuler(new THREE.Euler(0, T.yaw + Math.PI, 0));
      if (T.t < 1.0) { const k = glad(T.t / 1.0); v.g.position.lerpVectors(T.van.p, inWater, k); v.g.quaternion.slerpQuaternions(T.van.q, q, k); }
      else if (T.t < 3.2) { v.g.position.copy(inWater); v.g.position.y += Math.sin(T.t * 3) * 0.01; v.g.quaternion.copy(q); v.g.rotateY(Math.sin(T.t * 2.2) * 0.08); if (T.t - dt < 1.0) geluid.plons?.(0.25); }
      else { if (!T.los) { T.los = true; geluid.speel("plons-meerval", { gain: 0.6, rate: 1.1 }); W.spetter?.(T.water.clone().setY(0), 22, 0.7); }   // hand open: hij zwemt weg met een plons
        const s = (T.t - 3.2); v.g.position.copy(inWater).addScaledVector(T.f, s * s * 0.6 + s * 0.8); v.g.position.y = -h * 0.45 - s * 0.5; v.g.quaternion.copy(q); v.g.rotateY(Math.PI + Math.sin(T.t * 9) * 0.15); }
      if (sp.m && T.t < 3.2) { const bek = v.g.position.clone().addScaledVector(V(0, 0, 1).applyQuaternion(v.g.quaternion), v.lengte * 0.47); sp.m.arm("L", bek, V(0, -1, 0)); }
      if (T.t > 4.6) { v.g.removeFromParent(); M.terug = null; M.fase = null; } return; }
    if (!M.vis || M.vis.ander) return;
    if (!sp.m || !sp.loop) { if (M.fase) { const vis = M.vis; M.vis = null; M.fase = null; terugInHanden(vis); laatGaan(M.helper); laatGaan(M.fotograaf); M.helper = M.fotograaf = null; meld(); } return; }   // je ging iets anders doen
    const L_ = sp.loop; L_.wankel = 0.1; L_.pos.lerp(M.plek, Math.min(1, dt * 5)); L_.pos.y = W.vloer(L_.pos.x, L_.pos.z); L_.yaw += kortsteHoek(M.yaw - L_.yaw) * Math.min(1, dt * 6); sp.g.position.copy(L_.pos); sp.g.rotation.set(0, L_.yaw, 0);
    // een reus: de maat knielt naast je, bij de staart
    if (M.helper) { const k = knielPlek(M.vis.v), w = lokaalNaar(k.x - 0.05, k.z + Math.min(0.95, visPlek(M.vis.v).l * 0.45)); if (stapHelper(M.helper, w, M.yaw, dt, "hurken") && M.fase !== "opstaan") { const g = M.vis.g, f = V(0, 0, 1).applyQuaternion(g.quaternion), top = g.position.clone().add(V(0, (g.userData.half ?? 0.08) * 0.8, 0)), l = visPlek(M.vis.v).l; M.helper.m.arm("L", top.clone().addScaledVector(f, -l * 0.25), V(0, -1, 0)); M.helper.m.arm("R", top.clone().addScaledVector(f, -l * 0.38), V(0, -1, 0)); } }
    if (M.fase === "neerleggen") { const k = klem(M.t / 1.2); zetVisOpMat(M.vis, k, M.van); sp.m.zet("hurken"); houVast(sp, k); if (k >= 1) { M.fase = "ligt"; M.t = 0; geluid.speel("plons-meerval", { gain: 0.08, rate: 2.4 }); } return; }
    if (M.fase === "opstaan") { const k = klem(M.t / 1.0); sp.m.zet(k < 0.6 ? "hurken" : "staan"); if (k >= 1) { const vis = M.vis; M.vis = null; M.fase = null; terugInHanden(vis); laatGaan(M.helper); M.helper = null; meld(); return; }
      zetVisOpMat(M.vis, 1); M.vis.g.position.y += glad(k) * 0.5; houVast(sp, 1); return; }
    if (M.fase === "klap") { const k = M.t; M.vis.g.rotateY(Math.sin(k * 30) * 0.05 * Math.max(0, 1 - k));
      if (!M.klapGezet) { M.klapGezet = true; geluid.speel("klap", { gain: 0.7 }); sp.m.zet("klap", 1, 0); } if (k > 0.15 && !M.auw) { M.auw = true; geluid.speel("auw", { gain: 1 }); }
      if (k > 2.2) { M.fase = "ligt"; M.t = 0; M.auw = false; M.klapGezet = false; M.klapT = tussen(9, 18); } return; }
    sp.m.zet("hurken"); if (M.fase !== "klap") houVast(sp, 1); zetVisOpMat(M.vis, 1);
    if (M.fase === "ligt" && (M.klapT -= dt) <= 0) { M.fase = "klap"; M.t = 0; M.auw = false; return; }   // af en toe: de staart tegen je hoofd
    if (M.fase === "foto") { const w = M.fotograaf, plek = fotoPlek(), yaw = Math.atan2(M.plek.x - plek.x, M.plek.z - plek.z), staat = !w || stapHelper(w, plek, yaw, dt, "richten");
      if (staat && M.klaarT == null) M.klaarT = M.t;
      if ((staat && M.t - M.klaarT > 0.9) || M.t > 14) { if (!M.fotoKlaar) { M.fotoKlaar = true; const oog = w ? w.m.plek("DEF-head").add(V(0, 0.02, 0)).addScaledVector(V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), 0.35) : plek.clone().setY(M.vis.g.position.y + 1.3); maakFoto(oog); M.naT = M.t; } }
      if (M.fotoKlaar && M.t - M.naT > 1.2) { laatGaan(w); M.fotograaf = null; M.klaarT = null; M.fase = "ligt"; M.t = 0; } } }

  // ---------- wat kun je hier doen ----------
  const leeg = { tekst: "", doe() {} };
  function acties(pos, sp = M.sp) {
    if (M.rol || M.fase === "terug" || M.fase === "neerleggen" || M.fase === "opstaan" || M.fase === "klap" || M.fase === "foto") return { A: leeg, B: leeg, voeren: true, alles: true };
    if (M.vis && !M.vis.ander) return { A: { tekst: M.gemeten ? "Foto" : "Meten", doe: () => (M.gemeten ? foto() : meten()) }, B: { tekst: "Verlaat", doe: verlaat }, voeren: true, alles: true };
    if (M.draagt) { const yaw = sp?.yaw ?? 0, f = V(Math.sin(yaw), 0, Math.cos(yaw)), p = pos.clone().addScaledVector(f, 0.55); return { A: { tekst: "Neerleggen", doe: () => { M.draagt = false; legNeer(p, yaw); meld(); } }, B: leeg, voeren: true, alles: true }; }
    const bd = BAD();
    if (bd?.inHand) return M.open && !M.vis && opMat(pos, 0.9) ? { A: { tekst: "Op de mat", doe: () => opDeMat(sp) } } : null;
    if (W.fys?.vast) return null;
    const bijRol = afstandXZ(pos, rolPunt()) < 1.4, bij = bijRol || (M.open && opMat(pos, 0.6));
    if (!bij || M.vis) return null;
    const r = { A: null, B: null };
    if (!M.open && bijRol) { const yaw = mat.rotation.y; if (past(lokaalNaar(0, Z0), yaw)) r.A = { tekst: "Uitrollen", doe: () => { M.rol = { van: M.u, naar: L, t: 0, duur: 1.8, klap: true, yaw: Math.atan2(rolPunt().x - pos.x, rolPunt().z - pos.z) }; } };
      r.B = { tekst: "Meenemen", doe: () => { M.draagt = true; M.open = false; M.u = 0; vorm(); } }; }
    else if (M.open) r.A = { tekst: "Oprollen", doe: () => { M.rol = { van: M.u, naar: 0, t: 0, duur: 2.6, klap: true, yaw: Math.atan2(mat.position.x - pos.x, mat.position.z - pos.z) }; } };
    return r; }

  return { o: mat, M, acties, stap, terug, vanAnder, opMat, legNeer, vorm, get open() { return M.open; }, get u() { return M.u; }, get fotos() { return M.fotos; }, get fase() { return M.fase; },
    /** (voor de tests) */ __: { opDeMat, meten, foto, verlaat, visPlek, knielPlek, rolPunt, past, fotoPlek, kaart: el, L, Z0 } };
}
