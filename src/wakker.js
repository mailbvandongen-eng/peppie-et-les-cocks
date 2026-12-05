// (Bob 5-12) De slaper in de toren wakker maken. Wie zijn roes ligt uit te slapen in het bed boven in de duiventil (in de code "cocks":
// Dave als jij Bob speelt, anders de eerste van bob/dave/wim/paul die jij niet bent), lag er "als een lijk" bij: slaan en schoppen gingen
// dwars door hem heen. Nu: sla je hem (op zijn kop of zijn lijf) of schop je hem of tegen zijn bed, dan schrikt hij wakker, slaat wild
// om zich heen (op zijn rug, de vuisten omhoog), rolt uit bed op de vloer, krabbelt op, moppert tegen je (Dave: "Ga je moeder halen!",
// Bob: "Kun je even je kop houden?": echte opnames uit stemmen.json) en kruipt weer onder de wol.
// Bewegingen uit assets/mensen/bewegingen.glb (Hit_Chest, Punch_Jab, Punch_Cross, Hit_Knockback, Death01, LayToIdle, Idle_No_Loop,
// Walk_Loop, Sitting_Enter). Geluiden: alleen echte opnames (klap, trap, auw, zwiep, boef, oef).
import * as THREE from "three";
import { V, tussen, afstandXZ, kortsteHoek, klem } from "./wiskunde.js";
import { balVuist } from "./vuist.js";

const X = V(1, 0, 0), Y = V(0, 1, 0);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

/**
 * huis = W.huis (bed, u, yaw, uit(x,y,z) = toren-lokaal → wereld, naarBinnen(p) = wereld → toren-lokaal); slaper() = de figuur in bed ({ m, g, wakker }) of null
 * als hij er niet ligt; terugInBed() = hem weer in bed leggen (main.js legCocks(false)); speler() = { w, loop }; geluid = { speel, stemmen, speelStem };
 * vrij(x, z, y) = mag daar iemand staan (geen meubel, geen muur); bed = { c, half } in toren-lokale assen (het bed als doos).
 */
export function maakWakker({ huis, slaper, terugInBed, speler, geluid, vrij = () => true, bed }) {
  const S = { fase: null, t: 0, w: null, kant: 1, slag: 0, n: 0 };
  const f0 = () => V(Math.sin(huis.yaw), 0, Math.cos(huis.yaw));   // de lengte van het bed: naar het voeteneind (u)
  const opzij = () => huis.uit(1, 0, 0).sub(huis.uit(0, 0, 0)).setY(0).normalize();   // dwars over het bed (toren-x)
  const midden = () => huis.uit(bed.c.x, bed.c.y, bed.c.z);
  const matras = () => huis.uit(0, bed.c.y + bed.half.y, 0).y;   // de bovenkant van het matras (wereld-y)
  const vloer = () => huis.uit(0, bed.c.y - bed.half.y, 0).y;

  /** Ligt hij er (te slapen) en mag hij gewekt worden? */
  function raakbaar() { const w = slaper(); if (!w || w.wakker || S.fase || !w.g.visible) return null; if (afstandXZ(w.g.position, huis.bed) > 1.6) return null; return w; }
  /** Waar je hem kunt raken (wereld): zijn kop, zijn borst, zijn knieën, zijn voeten. Alleen als jij op dezelfde verdieping staat. */
  function punten(p) { const w = raakbaar(); if (!w) return []; if (Math.abs(p.y - vloer()) > 0.9) return [];
    w.g.updateMatrixWorld(true); return ["DEF-head", "DEF-spine003", "DEF-shinL", "DEF-shinR", "DEF-footL", "DEF-footR"].map((n) => { try { return w.m.plek(n); } catch { return null; } }).filter(Boolean); }
  /** Hoe ver je van het bed af staat (rand van de doos, in meters, horizontaal). */
  function totBed(p) { const l = huis.naarBinnen(p.clone()); return Math.hypot(Math.max(0, Math.abs(l.x - bed.c.x) - bed.half.x), Math.max(0, Math.abs(l.z - bed.c.z) - bed.half.z)); }
  /** Het moment van raken (src/vechten.js): p = waar jij staat, f = je kijkrichting, bereik = hoe ver je arm of been reikt; trap = schoppen. */
  function raak(p, f, bereik, trap, zwaar) {
    const w = raakbaar(); if (!w) return false; const pt = punten(p); if (!pt.length) return false;
    let raakt = null;
    for (const q of pt) { const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l > bereik + 0.2) continue; if (l > 0.35 && (dx * f.x + dz * f.z) / l < 0.3) continue; raakt = q; break; }
    if (!raakt && trap) { const l = huis.naarBinnen(p.clone().addScaledVector(f, Math.min(0.9, bereik * 0.6))); if (Math.abs(l.x - bed.c.x) < bed.half.x + 0.12 && Math.abs(l.z - bed.c.z) < bed.half.z + 0.12) raakt = "bed"; }   // tegen het bed schoppen
    if (!raakt) return false;
    geluid.speel(raakt === "bed" ? "boef" : trap ? "trap" : "klap", { gain: 0.9, rate: tussen(0.9, 1.1) });
    wek(w, p, zwaar); return true; }
  /** Waar hij uit bed rolt: de kant (k = ±1, toren-x) en hoe ver naar het voeteneind (dz) met de meeste vrije vloer langs zijn hele lijf
   *  (niet het nachtkastje, niet het trapgat, niet de muur, niet waar jij staat). */
  function kiesKant(p) { const o = opzij(), m = midden(), y = vloer(), f = f0(); let best = null;
    for (const k of [1, -1]) for (const dz of [0, 0.25, 0.5]) { let vrijN = 0; const O = m.clone().addScaledVector(o, k * ZIJ()).addScaledVector(f, 0.75 + dz);
      for (const t of [0, 0.4, 0.8, 1.2, 1.6]) { const q = O.clone().addScaledVector(f, -t); if (vrij(q.x, q.z, y) && !(p && afstandXZ(q, p) < 0.55)) vrijN++; }
      const score = vrijN * 10 - dz * 2 + (p ? afstandXZ(O, p) * 0.1 : 0); if (!best || score > best.score) best = { k, dz, score }; }
    return best; }
  function wek(w, van, zwaar) { const kk = kiesKant(van); Object.assign(S, { fase: "schrik", t: 0, w, kant: kk.k, dz: kk.dz, slag: 0, n: 0, zwaar, yaw: huis.yaw, corr: 0 });
    w.wakker = true; w.g.rotation.order = "XYZ"; w.m.zet("schrik", 1.5, 0, true); w.m.mixer.update(0); zetLig(0, 0, 0);
    { w.g.updateMatrixWorld(true); const f = f0(), kussen = midden().addScaledVector(f, -(bed.half.z - 0.3)); S.corr = klem(-w.m.plek("DEF-head").sub(kussen).dot(f), -0.8, 0.8); zetLig(0, 0, 0); }   // zijn kop op het kussen
    setTimeout(() => { if (S.w === w && S.fase) geluid.speel("auw", { gain: 1, rate: tussen(0.92, 1.05) }); }, 120); }
  /** Op zijn rug, met een bewegingsclip die eigenlijk staand is (de vuisten gaan dan omhoog): de figuur een kwart slag achterover.
   *  zij = hoe ver de oorsprong (zijn voeten) opzij van het midden staat (m, toren-x), hoog = hoe hoog boven het matras, rol = om zijn lengteas. */
  function zetLig(zij, hoog, rol, langs = 0) { const w = S.w, g = w.g, f = f0(), o = opzij();
    g.position.copy(midden()).addScaledVector(f, VOET() + S.corr + langs).addScaledVector(o, zij * S.kant).setY(matras() + 0.11 + hoog);
    qa.setFromAxisAngle(Y, S.yaw); qb.setFromAxisAngle(X, -Math.PI / 2); qc.setFromAxisAngle(Y, -rol * S.kant); g.quaternion.copy(qa).multiply(qb).multiply(qc); }
  const ZIJ = () => bed.half.x + 0.42, VOET = () => bed.half.z - 0.55;   // VOET: waar zijn voeten liggen (zo ligt zijn kop op het kussen)   // waar hij op de vloer naast het bed ligt (oorsprong, m opzij van het midden)
  function stap(dt) {
    if (!S.fase) return; const w = S.w;
    if (slaper() !== w || !w.wakker) { S.fase = null; return; }   // iemand anders legde hem terug (start, kiesSpeler): klaar
    S.t += dt; w.m.mixer.update(dt); const { loop } = speler();
    if (S.fase === "schrik") { zetLig(0, Math.sin(Math.min(1, S.t / 0.35) * Math.PI) * 0.12, 0); if (S.t > 0.45) { S.fase = "slaan"; S.t = 0; } return; }
    if (S.fase === "slaan") {   // wild om zich heen slaan, op zijn rug, en een beetje heen en weer rollen
      zetLig(0, 0.02 + Math.abs(Math.sin(S.t * 9)) * 0.03, Math.sin(S.t * 6.5) * 0.28);
      balVuist(w.m, "L"); balVuist(w.m, "R");   // vuisten, geen open handen
      if ((S.slag -= dt) <= 0) { S.slag = tussen(0.2, 0.32); S.n++; w.m.zet(S.n % 2 ? "jab" : "stomp", tussen(2.1, 2.6), 0); if (S.n % 2) geluid.speel("zwiep", { gain: 0.45, rate: tussen(0.9, 1.2) }); }
      if (S.t > (S.zwaar ? 2.2 : 1.8)) { S.fase = "val"; S.t = 0; w.m.zet("klap", 1.3, 0); } return; }
    if (S.fase === "val") {   // over de rand: opzij, een halve rol op zijn zij en weer terug, en omlaag
      const T = 0.7, f = Math.min(1, S.t / T), zij = ZIJ() * f, val = matras() - vloer(), hoog = 0.08 * Math.sin(f * Math.PI) - val * f * f;
      zetLig(zij, hoog, Math.sin(f * Math.PI) * 1.2, (0.75 + S.dz - VOET() - S.corr) * f); if (S.t >= T) { S.fase = "ligt"; S.t = 0; legOpVloer(); w.m.zet("liggen", 1, "eind"); geluid.speel("boef", { gain: 1, rate: 0.7 }); setTimeout(() => { if (S.w === w && S.fase) geluid.speel("oef", { gain: 0.9, rate: 0.85 }); }, 250); } return; }
    if (S.fase === "ligt") { if (S.t > 1.1) { S.fase = "op"; S.t = 0; w.m.zet("opstaan", 1.1, 0); } return; }
    if (S.fase === "op") { if (S.t > 2.0) { S.fase = "mopper"; S.t = 0; w.m.zet("boos"); moppert(w); } return; }
    if (S.fase === "mopper") {   // naar jou kijken en mopperen
      const p = loop.pos, d = kortsteHoek(Math.atan2(p.x - w.g.position.x, p.z - w.g.position.z) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 5);
      if (S.t > 3.2) { S.fase = "terug"; S.t = 0; S.van = w.g.position.clone(); S.naar = midden().addScaledVector(opzij(), S.kant * (bed.half.x + 0.28)).addScaledVector(f0(), 0.1).setY(vloer()); S.yaw0 = w.g.rotation.y; w.m.zet("lopen"); } return; }
    if (S.fase === "terug") {   // naar de rand van het bed, omdraaien en gaan zitten; dan ligt hij er weer in
      const T = 0.9; if (S.t < T) { const f = S.t / T; w.g.position.lerpVectors(S.van, S.naar, f); const doel = Math.atan2(S.naar.x - S.van.x, S.naar.z - S.van.z); w.g.rotation.y += kortsteHoek(doel - w.g.rotation.y) * Math.min(1, dt * 8); return; }
      if (!S.zit) { S.zit = true; w.g.position.copy(S.naar); const weg = Math.atan2(opzij().x * S.kant, opzij().z * S.kant); w.g.rotation.set(0, weg, 0); w.m.zet("gaanZitten", 1.2, 0); }
      if (S.t > T + 1.4) { S.fase = null; S.zit = false; w.g.rotation.order = "XYZ"; terugInBed(); } } }
  /** Op de vloer naast het bed, op zijn rug, de voeten naar het voeteneind (zoals in bed): Death01 eindigt op zijn rug, de kop ± 1,5 m achter de oorsprong. */
  function legOpVloer() { const w = S.w, g = w.g; g.quaternion.identity(); g.rotation.set(0, S.yaw, 0); g.position.copy(midden()).addScaledVector(opzij(), S.kant * ZIJ()).addScaledVector(f0(), 0.75 + S.dz).setY(vloer()); }
  function moppert(w) { const zin = { dave: "moeder-halen", bob: "kop-houden" }[w.m.naam]; const s_ = zin && geluid.stemmen?.find((s) => s.bestand.includes(zin) && s.buf);
    if (s_) geluid.speelStem(s_); else geluid.speel("oef", { gain: 0.8, rate: 0.8 }); }
  return { raakbaar, punten, raak, stap, totBed, get fase() { return S.fase; }, get S() { return S; }, wek: (p) => { const w = raakbaar(); if (w) wek(w, p ?? null, false); } };
}
