// De beverrat in beeld (lokaal 2-12, Paul: "de beverrat vond ik voldoende, die mag er voor nu in"). Het model: assets/dieren/beverrat.glb
// (tools/dieren/beverrat.py; op de telefoon beverrat.tel.glb), met de knopen `bek` (tussen de voortanden: daar zit de kip) en `waterlijn`
// (in de zwemhouding steken alleen kop en rug erboven) en de bewegingen lopen, zwemmen, staan, eten en bijten.
// Wat hij doet staat in src/kippen.js (een kip in het water, S8): hij komt uit de oever, zwemt erheen, bijt, en zwemt ermee weg of duikt.
// Dit bestand laadt het model pas als er voor het eerst een kip in het water ligt, en geeft één beverrat (er is er hooguit één tegelijk).
// Hij zit niet in de bundel (hij beweegt): hij hangt los in de scene, niet onder dom.groep.
import * as THREE from "three";

export function maakBeverrat({ scene, telefoon = false }) {
  let g = null, laden = null, klaarZonder = false;
  async function laad() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
    const gl = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`assets/dieren/beverrat${telefoon ? ".tel" : ""}.glb?v=${window.VERSIE ?? ""}`);
    const m = gl.scene; m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const wl = m.getObjectByName("waterlijn"); m.position.y = -(wl?.position.y ?? 0.18);   // de waterlijn van het model op y = 0 van de groep: groep op het water = zwemhouding
    g = new THREE.Group(); g.name = "beverrat"; g.rotation.order = "YXZ"; g.add(m); g.visible = false; scene.add(g);   // YXZ: bij het duiken kantelt de neus om zijn eigen as omlaag
    const mixer = new THREE.AnimationMixer(m), acties = {}; for (const c of gl.animations) acties[c.name] = mixer.clipAction(c);
    if (acties.bijten) { acties.bijten.setLoop(THREE.LoopOnce, 1); acties.bijten.clampWhenFinished = true; }
    const bek = m.getObjectByName("bek"); let nu = null;
    g.userData = {
      /** Een beweging: zwemmen, bijten, staan, eten, lopen (zacht overvloeien). */
      zet(n, snel = 1) { const a = acties[n]; if (!a) return; a.timeScale = snel; if (nu === n) return; a.reset().play(); if (nu && acties[nu]) acties[nu].crossFadeTo(a, 0.2, false); nu = n; },
      stap(dt) { mixer.update(dt); },
      /** De plek van de knoop bek in de wereld (na de beweging van dit beeld). */
      bek(v = new THREE.Vector3()) { g.updateMatrixWorld(true); return bek ? bek.getWorldPosition(v) : g.getWorldPosition(v); },
    };
    return g;
  }
  return {
    /** Begin alvast met laden (de eerste kip in het water). */
    laad() { return (laden ??= laad().catch((e) => { console.warn("beverrat:", e.message); klaarZonder = true; return null; })); },
    /** De beverrat, of null als het model er (nog) niet is. */
    rat() { if (!g) this.laad(); return g; },
    /** Is het laden klaar (gelukt of mislukt)? false zolang het nog bezig is of nog niet begonnen. */
    klaar: () => !!g || klaarZonder,
    stap,
  };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const draai = (van, naar, max) => { let d = naar - van; d = Math.atan2(Math.sin(d), Math.cos(d)); return van + Math.max(-max, Math.min(max, d)); };
/** Eén beeld van de beverrat bij kip k (aangeroepen door src/kippen.js stapNat; K = de kippen, R = { g, a, fase, t }). Fasen:
 *  zwemt (uit de oever omhoog en naar de kip, kop en rug boven water) → bijt (de bijtbeweging; halverwege zit de kip in de bek) →
 *  weg (met de kip terug naar de oever, waar zijn hol is) of meteen duik → duik (neus omlaag, met kip en al onder water) → weg.
 *  Geeft true als hij weg is (dan is de kip ook weg). Waarden: assets/gedrag.json "dieren/beverrat".kip (duikt, weg_s; zwemt_ms). */
function stap(K, k, R, dt) {
  const g = R.g, u = g.userData, r = g.position, p = k.g.position, Wt = K.water, a = R.a, zw = a.zwemt_ms ?? 0.7; R.t += dt;
  if (!R.van) { R.van = r.clone(); g.rotation.set(0, Math.atan2(p.x - r.x, p.z - r.z), 0); }
  const voor = () => V(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
  if (R.fase === "zwemt") { u.zet("zwemmen");
    const bk = u.bek(), dx = p.x - r.x, dz = p.z - r.z, l = Math.hypot(dx, dz);
    if (Math.hypot(p.x - bk.x, p.z - bk.z) < 0.22 || l < 0.3) { R.fase = "bijt"; R.b = 0; u.zet("bijten"); K.geluid?.("kakel"); Wt.spetter?.(p, 14); }
    else { g.rotation.y = draai(g.rotation.y, Math.atan2(dx, dz), dt * 2.5); const f = voor(); r.x += f.x * zw * dt; r.z += f.z * zw * dt; } }
  else if (R.fase === "bijt") { R.b += dt; if (R.b > 0.35) R.vast = true;
    if (R.b > 0.85) { R.fase = Math.random() < (a.duikt ?? 0.4) ? "duik" : "weg"; R.w = a.weg_s ?? 5; R.d = 0; u.zet("zwemmen", 0.8); if (R.fase === "duik") Wt.spetter?.(r, 12); } }
  else if (R.fase === "weg") { R.w -= dt; u.zet("zwemmen", 0.8);   // met de kip in de bek terug naar waar hij vandaan kwam (de oever)
    const dx = R.van.x - r.x, dz = R.van.z - r.z; g.rotation.y = draai(g.rotation.y, Math.atan2(dx, dz), dt * 1.6); const f = voor(); r.x += f.x * zw * 0.6 * dt; r.z += f.z * zw * 0.6 * dt;
    if (R.w <= 0 || Math.hypot(dx, dz) < 0.5 || Wt.oever(r.x, r.z) < 0.3) { R.fase = "duik"; R.d = 0; Wt.spetter?.(r, 12); K.geluid?.("plons"); } }
  else {   // duik: de neus omlaag en weg onder water, de kip gaat mee
    R.d = Math.min(1, R.d + dt / 1.5); g.rotation.x = 0.55 * Math.min(1, R.d * 2.5); const f = voor(); r.x += f.x * zw * 0.4 * dt; r.z += f.z * zw * 0.4 * dt;
    if (Math.random() < dt * 6) Wt.spetter?.(r, 3);
    if (R.d >= 1) { g.visible = false; g.rotation.x = 0; K.rat = null; K.weg(k, false); K.tel.rat++; return true; } }
  // hoogte: de waterlijn van het model op het water (y = 0), met een kleine deining; de eerste 0,6 s komt hij omhoog uit het water
  r.y = R.fase === "duik" ? -0.95 * R.d * R.d : Math.sin(R.t * 3) * 0.01 - 0.25 * Math.max(0, 1 - R.t / 0.6);
  u.stap(dt);
  if (R.vast) {   // de kip in de bek: zijn lijf net voor de bek, dwars, met de rug bij de tanden
    const bk = u.bek(), f = voor(); p.set(bk.x + f.x * 0.1, R.fase === "duik" ? bk.y - 0.2 : Math.max(bk.y - 0.18, -0.21), bk.z + f.z * 0.1);   /* boven water blijft hij drijven (-0,2, zoals src/kippen.js DRIJF), ook als de kop bij het bijten omlaag gaat */ k.g.rotation.y = g.rotation.y + Math.PI / 2; k.nat.spartel = true; }
  if (R.fase !== "duik" && Math.random() < dt * 2.5) Wt.spetter?.(r, 2);
  return false;
}
