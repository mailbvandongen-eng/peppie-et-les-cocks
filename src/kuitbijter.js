// De kuitbijter (Bob 3-12): "als je de gîte uit komt, komen er vijf teckels dreigend op je afgerend. Eén ervan loopt achter je en bijt in je kuiten.
// Daardoor spring je op en roept Auw! De hondjes lopen daarna weer weg." Je komt een huis uit (dom.binnen: gîte A, gîte B of de duiventil) → de vijf
// Pleurisbeesten rennen blaffend op je af en blijven in een halve kring vóór je staan; één loopt om je heen naar achteren en bijt (springen). Jij springt
// op ("Auw!", een echte opname: geluid/auw.mp3) en ze rennen weg. Daarna een tijd niet (opnieuw_s). Werkt bovenop de eigen stap van de teckels, zoals
// de badmeester (src/badmeester.js): vóór die stap hun doel, ná die stap de kop en het blaffen.
import { V, tussen, afstandXZ, kortsteHoek } from "./wiskunde.js";

export function maakKuitbijter({ W, dom, geluid, camera, speler, pos, modus, G = {} }) {
  const T = W.teckels; if (!T) return null;
  const C = { opnieuw_s: 90, kring_m: 1.3, max_s: 14, weg_s: 4, hop_s: 0.45, hop_m: 0.32, ...G };
  const K = { fase: "rust", t: 0, rust: 0, wasBinnen: false, bijter: null, hop: 0, blafT: 0, n: 0 };
  const sterk = (p, max = 1, ver = 50) => max * Math.max(0.1, Math.min(1, 1 - camera.position.distanceTo(p) / ver));
  const voorV = () => { const y = speler().g.rotation.y; return V(Math.sin(y), 0, Math.cos(y)); };
  function begin() { K.fase = "komen"; K.t = 0; K.n++; K.bijter = T.lijst[Math.floor(Math.random() * T.lijst.length)]; K.gebeten = false; K.blafT = 0.2; }
  const voor = (dt) => {
    const p = pos(), binnen = modus() === "vrij" && !!dom.binnen?.(p);
    if (K.rust > 0) K.rust -= dt;
    if (K.wasBinnen && !binnen && modus() === "vrij" && K.fase === "rust" && K.rust <= 0) begin();
    K.wasBinnen = binnen;
    if (K.fase === "rust") return; K.t += dt; const f = voorV(), r = V(f.z, 0, -f.x);
    if (K.fase === "komen") {
      T.lijst.forEach((t, i) => { let d;
        if (t === K.bijter && K.t > 1.6) d = { x: p.x - f.x * 0.42, z: p.z - f.z * 0.42 };   // om je heen, achter je
        else { const a = ((i + 0.5) / T.lijst.length - 0.5) * 2.4; d = { x: p.x + (f.x * Math.cos(a) + r.x * Math.sin(a)) * C.kring_m, z: p.z + (f.z * Math.cos(a) + r.z * Math.sin(a)) * C.kring_m }; }   // een halve kring vóór je
        const l = afstandXZ(V(d.x, 0, d.z), t.groep.position); t.dreigt = true; t.jacht = null; t.doel = d; t.wacht = l < 0.3 ? 5 : 0; t.rent = l > 0.3 ? 9 : 0; t.snuf = 0.9; t.poepT = 0; });
      const b = K.bijter.groep.position; if (!K.gebeten && K.t > 1.6 && afstandXZ(b, V(p.x - f.x * 0.42, 0, p.z - f.z * 0.42)) < 0.3) { K.gebeten = true; K.hop = C.hop_s; geluid.speel("auw", { gain: 1 }); K.bijter.acties?.springen?.reset().play(); K.fase = "weg"; K.t = 0; }
      if (K.t > C.max_s) { K.fase = "weg"; K.t = 0; } }
    if (K.fase === "weg") { if (K.t < 0.05) for (const t of T.lijst) { t.dreigt = false; const q = t.groep.position, a = V(q.x - p.x, 0, q.z - p.z).normalize(); t.doel = { x: q.x + a.x * tussen(6, 9) + tussen(-2, 2), z: q.z + a.z * tussen(6, 9) + tussen(-2, 2) }; t.rent = C.weg_s; t.wacht = 0; }
      if (K.t > C.weg_s) { K.fase = "rust"; K.rust = C.opnieuw_s; } } };
  const na = (dt) => {
    // dreigend: naar je toe gekeerd, en blaffen
    if (K.fase === "komen") { const p = pos(); for (const t of T.lijst) { const q = t.groep.position; if (afstandXZ(q, p) < 2.5) { const d = kortsteHoek(Math.atan2(p.x - q.x, p.z - q.z) - t.groep.rotation.y); t.groep.rotation.y += d * Math.min(1, dt * 6); } }
      if ((K.blafT -= dt) <= 0) { K.blafT = tussen(0.25, 0.7); const t = T.lijst[Math.floor(Math.random() * T.lijst.length)]; geluid.stuk?.("teckel-blaf", 0.55, sterk(t.groep.position, 0.9)); } }
    // jij springt op
    if (K.hop > 0) { K.hop -= dt; const k = 1 - Math.max(0, K.hop) / C.hop_s, w = speler(); w.g.position.y += Math.sin(k * Math.PI) * C.hop_m; } };
  const stap0 = T.stap.bind(T); T.stap = (dt, sp) => { voor(dt); stap0(dt, sp); na(dt); };
  return { get fase() { return K.fase; }, get gebeten() { return K.gebeten; }, get keer() { return K.n; }, /** (voor de test) */ __begin: begin, __rust() { K.rust = 0; K.fase = "rust"; } };
}
