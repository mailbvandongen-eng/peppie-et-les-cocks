// Slaan, schoppen en vechten (zoals in Fatbike Sniper): jij haalt uit met je vuisten (twee snelle en een zware) of schopt
// (karatetrappen uit motion capture, src/karate.js). Kippen vliegen de lucht in. Sla je een van de anderen, dan vecht hij
// terug: hij komt op je af en haalt om de beurt uit. Wie neergaat, staat weer op; daarna is het goed en loopt hij terug
// naar zijn plek. Niemand raakt gewond. Geluiden: echte opnames (Freesound, CC0).
import { V, tussen, hoekVerschil, hoekNaar, afstandXZ } from "./wiskunde.js";
import { TECHNIEK } from "./karate.js";


// je vuisten: beweging, duur, moment van raken, tempo (uit Fatbike Sniper)
const SLAGEN = [["jab", 0.4, 0.2, 1.7], ["stomp", 0.46, 0.22, 1.75], ["stomp", 0.8, 0.36, 1.05]];
// je trappen: een voortrap, een rondtrap en een hoge rondtrap (de laatste is zwaar)
const TRAPPEN = ["mae", "chudan_mawashi", "jodan_mawashi"];

/**
 * opties: { kippen, geluid, speler() -> { w, loop }, anderen() -> lijst van { m, g, zit, houding },
 *           terug(w) -> zet w weer op zijn plek, geraakt(zwaar) -> jij krijgt een klap }
 */
export function maakVechten({ kippen, geluid, speler, anderen, terug, geraakt, duw, mag = () => true, wapen = () => false, slaper = () => null, schopStoel = null, stem = null }) {
  // stem(gebeurtenis, o): (Bob 25-12) soms een Worms-zin bij een klap (src/wormsstem.js)
  // schopStoel(p, r, kracht): (Bob 6-12) zit er iemand op een stoel voor je, dan gaat de stoel (bij het water: met hem erop de Lot in, src/stoelwater.js);
  // geeft { w } als dat zo was: dan krijgt hij geen klap (hij vecht niet terug).
  // slaper() = wie in bed ligt te slapen (src/wakker.js): raak je hem, dan schrikt hij wakker (Bob 5-12)
  // wapen() = je hebt iets in je hand om mee te slaan (de stoelpoot, src/stoelbreuk.js): dan een zwaai met de arm, verder en zwaarder (lokaal 2-12).
  // Geeft wapen() "L" (de poot in je linkerhand: Wim is linkshandig), dan de gespiegelde zwaai (zwaaiL, src/mensen.js spiegelClip).
  // mag(w, x, z): mag maat w daar staan? (niet door de picknicktafel, een auto of een ander heen; Bob 30-11)
  const schuif = (w, d) => { const p = w.g.position, nx = p.x + d.x, nz = p.z + d.z; if (mag(w, nx, nz)) { p.x = nx; p.z = nz; return true; } if (mag(w, nx, p.z)) { p.x = nx; return true; } if (mag(w, p.x, nz)) { p.z = nz; return true; } return false; };
  const actie = { t: 0, duur: 0, raakOp: 0, geraakt: true, soort: null, combo: 0, comboT: 0, zwaar: false, straks: null };

  /** Haal uit: soort = "sla" of "schop". Tik je door, dan volgt de volgende meteen. */
  function haalUit(soort) {
    const { w, loop } = speler();
    if (actie.t > 0) { actie.straks = soort; return; }
    let beweging, duur, raak, tempo, zwaar;
    const nr = actie.comboT > 0 && actie.soort === soort ? (actie.combo + 1) % 3 : 0;
    if (soort === "sla" && wapen()) { [beweging, duur, raak, tempo] = [wapen() === "L" ? "zwaaiL" : "zwaai", 0.94, 0.5, 1.6]; zwaar = true; actie.vaart = 0; }   // Sword_Attack (1,5 s) op 1,6× (lokaal 2-12); in je linkerhand (wapen() "L", linkshandig) gespiegeld
    else if (soort === "sla") { [beweging, duur, raak, tempo] = SLAGEN[nr]; zwaar = nr === 2; actie.vaart = 0; }
    // schoppen past bij hoe hard je beweegt (lokaal 30-11): rennend een gedraaide karatetrap met vaart, lopend een voorwaartse trap uit de pas,
    // stilstaand de gewone reeks. In beide gevallen loop je door (actie.vaart, zie main.js stapVrij).
    else { const vaart = loop.v ?? 0, naam = vaart > 4 ? "ushiro_mawashi" : vaart > 1 ? "mae" : TRAPPEN[nr], t = TECHNIEK[naam]; actie.vaart = vaart > 1 ? vaart : 0; tempo = 1.3; beweging = `k_${naam}`; duur = (t?.duur ?? 0.9) / tempo; raak = (t?.raak ?? 0.4) / tempo; zwaar = nr === 2; }
    Object.assign(actie, { t: duur, duur, raakOp: duur - raak, geraakt: false, soort, combo: nr, zwaar, straks: null });
    // draai vanzelf naar wie of wat het dichtst voor je staat (een maat of een kip), en doe een stapje in
    const doel = dichtste(loop.pos, loop.yaw, 2.4);
    if (doel) { loop.yaw = hoekNaar(loop.pos, doel.p); if (doel.d > 1.0 && doel.wie !== "slaper") {   /* naar de slaper geen stapje in: dan stond je in zijn bed */ const d = doel.p.clone().sub(loop.pos).setY(0).normalize(); loop.pos.addScaledVector(d, Math.min(0.5, doel.d - 0.9)); } }
    w.m.zet(beweging, tempo, 0);
    geluid.speel("zwiep", { gain: zwaar ? 0.9 : 0.55, rate: tussen(0.9, 1.15) });
  }
  /** Wat staat er het dichtst voor je: een maat of een kip. */
  function dichtste(p, yaw, r) {
    let best = null; const f = V(Math.sin(yaw), 0, Math.cos(yaw));
    const kijk = (q, wie) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > r || d < 1e-3) return; const maat = d - ((dx * f.x + dz * f.z) / d) * 0.8; if (!best || maat < best.maat) best = { p: q.clone(), d, maat, wie }; };
    for (const w of anderen()) if (w.g.visible) kijk(w.g.position, w);
    for (const k of kippen.lijst) if (!k.vlucht) kijk(k.g.position, k);
    for (const q of slaper()?.punten(p) ?? []) kijk(q, "slaper");   // de slaper in bed: zijn kop, lijf en benen (Bob 5-12)
    return best;
  }
  /** Het moment van raken: wie er voor je staat, krijgt hem. */
  function raak() {
    const { loop } = speler(), f = V(Math.sin(loop.yaw), 0, Math.cos(loop.yaw)), trap = actie.soort === "schop", stok = !trap && wapen() ? 0.45 : 0;   // met de stoelpoot reik je 45 cm verder (lokaal 2-12)
    const n = kippen.trap(loop.pos, f, (trap ? 1.4 : 1.0) + stok, (trap ? 1.15 : 0.8) * (actie.zwaar ? 1.3 : 1));
    duw?.(loop.pos, f, (trap ? 1.1 : 0.6) * (actie.zwaar ? 1.4 : 1));   // stoelen, emmers en zo krijgen een zet
    const stoel = schopStoel?.(loop.pos, f, (trap ? 1.1 : 0.6) * (actie.zwaar ? 1.4 : 1)); if (stoel) return;   // (Bob 6-12) de stoel onder iemand vandaan
    if (n) geluid.speel("boef", { gain: trap ? 0.9 : 0.6, rate: 0.9 + Math.random() * 0.15 });   // een doffe klap tegen de veren (Bob 30-11)
    for (const w of anderen()) {
      if (!w.g.visible) continue; const d = w.g.position.clone().sub(loop.pos).setY(0), l = d.length();
      if (l > (trap ? 1.45 : 1.15) + stok || l < 1e-3 || d.dot(f) / l < 0.35) continue;
      krijgt(w, loop.pos, actie.zwaar || (trap && actie.combo > 0)); geluid.speel(trap ? "trap" : "klap", { gain: 0.9, rate: tussen(0.9, 1.1) }); return;
    }
    slaper()?.raak(loop.pos, f, (trap ? 1.45 : 1.15) + stok, trap, actie.zwaar);   // de slaper in bed (of zijn bed, met een trap): hij schrikt wakker (src/wakker.js)
  }
  /** Een maat wordt geraakt: hij schrikt, en vecht terug. Na een paar klappen (of één zware) gaat hij neer. */
  function krijgt(w, van, zwaar) {
    const v = (w.vecht ??= { fase: "boos", t: 0, hp: 5, aanvalT: tussen(0.4, 0.9), stil: 0 });
    if (v.fase === "neer" || v.fase === "op") return;
    if (w.zit) { w.zit = false; w.houding = null; w.g.position.y = w.grondY?.() ?? w.g.position.y; }   // van de bank af
    v.hp -= zwaar ? 2 : 1; v.stil = 0; v.slag = 0;
    const weg = w.g.position.clone().sub(van).setY(0).normalize();
    w.g.rotation.y = hoekNaar(w.g.position, van);
    if (v.hp <= 0) { v.fase = "neer"; v.t = 0; w.m.zet("klap", 1, 0); v.duw = weg.multiplyScalar(2.2); geluid.speel("oef", { gain: 0.8, rate: tussen(0.8, 0.95) }); }
    else { v.fase = "geraakt"; v.t = 0; w.m.zet(zwaar ? "schrik" : "klapHoofd", 1.2, 0); v.duw = weg.multiplyScalar(zwaar ? 1.6 : 0.9); if (Math.random() < 0.6) geluid.speel("oef", { gain: 0.6, rate: tussen(0.95, 1.2) }); }
    stem?.("klap", { slachtoffer: w, zwaar, na: 0.15 });
  }

  return {
    /** Is er net een actie bezig (dan geen loopbeweging zetten). */
    get bezig() { return actie.t > 0; },
    /** Wat je nu doet: "sla", "schop" of null; en hoe ver (0..1) de beweging is (voor de camera door je ogen). */
    get soort() { return actie.t > 0 ? actie.soort : null; },
    get deel() { return actie.t > 0 ? 1 - actie.t / Math.max(0.01, actie.duur) : 0; },
    /** Met hoeveel vaart (m/s) je tijdens deze trap nog doorloopt (0 = je staat stil). Neemt af tot nul aan het eind van de trap. */
    get vaart() { return actie.t > 0 && actie.vaart ? actie.vaart * Math.min(1, actie.t / Math.max(0.01, actie.duur) + 0.25) : 0; },
    /** (Bob 7-12) Een knal vlakbij (de cobra, src/cobra.js): w valt achterover, weg van van (wereld), blijft lig_s liggen en krabbelt op.
     *  Daarna is het goed: hij vecht niet terug en gaat terug naar zijn plek (of zijn stoel). Niemand raakt gewond.
     *  opt: { duw (m/s naar achteren), lig (s), vloer(x, z) }. Geeft true als hij omvalt. */
    omver(w, van, { duw = 2.4, lig = 1.5, vloer = null } = {}) {
      if (!w?.g?.visible || w.extern) return false; const oud = w.vecht;
      if (oud && ["neer", "op", "omver"].includes(oud.fase)) return false;
      if (w.zit) { w.zit = false; w.houding = null; }   // van de stoel af
      const p = w.g.position; if (vloer) p.y = vloer(p.x, p.z); else p.y = w.grondY?.() ?? p.y;
      const weg = p.clone().sub(van).setY(0); if (weg.lengthSq() < 1e-4) weg.set(Math.random() - 0.5, 0, Math.random() - 0.5); weg.normalize();
      w.g.rotation.set(0, hoekNaar(p, van), 0);   // met zijn gezicht naar de knal: dan valt hij achterover
      w.vecht = { fase: "omver", t: 0, hp: 5, stil: 0, duw: weg.multiplyScalar(duw), lig, volgde: !!w.volgt };
      w.m.zet("liggen", 1.15, 0); geluid.speel("oef", { gain: 0.75, rate: tussen(0.85, 1.05) }); return true;
    },
    sla: () => haalUit("sla"),
    schop: () => haalUit("schop"),
    /** Jouw kant, elke frame. */
    stapSpeler(dt) {
      actie.comboT = Math.max(0, actie.comboT - dt);
      if (actie.t <= 0) return false;
      actie.t -= dt;
      if (!actie.geraakt && actie.t <= actie.raakOp) { actie.geraakt = true; raak(); }
      if (actie.t <= 0) { actie.comboT = 0.6; if (actie.straks) { const s = actie.straks; actie.straks = null; haalUit(s); return true; } return false; }
      return true;
    },
    /** De kant van een maat, elke frame na mixer.update. Geeft true als hij aan het vechten is (dan geen gewoon leven). */
    stapMaat(w, dt) {
      const v = w.vecht; if (!v) return false;
      const { loop } = speler(), sp = loop.pos; v.t += dt;
      if (v.duw) { if (!schuif(w, v.duw.clone().multiplyScalar(dt))) v.duw.multiplyScalar(0.3); v.duw.multiplyScalar(Math.max(0, 1 - dt * 5)); if (v.duw.lengthSq() < 0.01) v.duw = null; }
      w.g.position.y = w.grondY?.() ?? w.g.position.y;
      const afst = afstandXZ(sp, w.g.position);
      if (v.fase === "geraakt") { if (v.t > 0.55) { v.fase = "boos"; v.t = 0; } return true; }
      if (v.fase === "omver") { if (v.t > 1.3 + v.lig) { v.fase = "op"; v.t = 0; w.m.zet("opstaan", 1.1, 0); } return true; }   // (Bob 7-12) achterover door de cobra
      if (v.fase === "neer") { if (v.t > 1.6) { v.fase = "op"; v.t = 0; w.m.zet("opstaan", 1.1, 0); } return true; }
      if (v.fase === "op") { if (v.t > 2.2) { v.fase = "klaar"; v.t = 0; w.m.zet("staan"); } return true; }
      if (v.fase === "klaar") { if (v.t > 0.8) { const volgde = v.volgde; w.vecht = null; if (!volgde) terug(w); } return true; }   // wie met je meeliep, loopt weer mee (Bob 7-12)   // het is weer goed
      // boos: op je af en om de beurt uithalen; loop je weg (of laat je hem lang met rust), dan is het over
      v.stil += dt;
      if (afst > 9 || v.stil > 14) { v.fase = "klaar"; v.t = 0; return true; }
      const naar = hoekNaar(w.g.position, sp); w.g.rotation.y += hoekVerschil(naar, w.g.rotation.y) * Math.min(1, dt * 6);
      if (v.slag > 0) {
        v.slag -= dt;
        if (!v.raakte && v.slag <= v.raakOp) { v.raakte = true; if (afst < 1.25) { geraakt(v.zwaar, w); geluid.speel("klap", { gain: 0.8, rate: tussen(0.85, 1) }); stem?.("klap", { dader: w, slachtoffer: speler().w, zwaar: v.zwaar, na: 0.15 }); } }
        return true;
      }
      if (afst > 1.0) { const d = V(sp.x - w.g.position.x, 0, sp.z - w.g.position.z).normalize(); schuif(w, d.multiplyScalar(Math.min(afst - 0.95, dt * (afst > 3 ? 3.2 : 1.6)))); w.m.zet(afst > 3 ? "rennen" : "lopen"); }
      else { w.m.zet("vechtklaar"); if ((v.aanvalT -= dt) <= 0) { const [b, duur, rk, tempo] = SLAGEN[Math.random() < 0.6 ? 0 : 1]; v.zwaar = Math.random() < 0.2; v.slag = duur / (tempo * 0.8); v.raakOp = v.slag - rk / (tempo * 0.8); v.raakte = false; v.aanvalT = tussen(1.1, 2.0); w.m.zet(b, tempo * 0.8, 0); geluid.speel("zwiep", { gain: 0.5 }); } }
      return true;
    },
  };
}
