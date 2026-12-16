// Aasgedrag en de dril met een meerval, naar wat Bob vertelt en laat zien (ref/livescope-echt.mp4, ref/dril-meter.mp4).
//
// AASGEDRAG — niet elke vis die langs zwemt wil je aas. Komt een vis binnen een paar meter, dan beslist hij één keer of hij
// nieuwsgierig is (kleine meervallen bijna altijd, grote minder). Is hij dat, dan komt hij naar het aas, op dezelfde diepte,
// en draait er rondjes omheen. Dan:
//   - meerval rond 80 cm: pakt bijna meteen;
//   - rond 150 cm: draait vaak een tijd rond en gaat dan weer weg;
//   - 200 cm en meer: moet je lokken — optillen, laten zakken en dan stil houden. Dat stilhouden na een beweging is het moment.
//   - soms gaan ze "aan": dan pakt elke vis meteen (een paar minuten lang).
//   - kleine vis (30-40 cm) die op de bodem ligt, komt op je aas af als het op de bodem ligt, en plukt aan je wormen.
// Pakt een vis, dan heb je een korte tijd om aan te slaan (de rode knop). Te laat: hij laat los.
// 's NACHTS (Bob 4-12: zo vist hij echt op de Lot, met hoofdlamp) bijten de meervallen beter: ze merken je aas van verder op, zijn vaker nieuwsgierig
// en krijgen sneller zin (en in src/vissen.js zwemmen ze hoger in het water en wat vlotter). Hoeveel: assets/gedrag.json "vis/meerval.glb".nacht;
// elke meerval rolt één keer zijn eigen aard binnen die bereiken. this.nacht = hoe donker het is (0..1, src/nacht.js), this.nachtG = die bereiken.
//
// DE DRIL — de hengel staat meteen krom. Een meerval vecht op zijn eigen manier: hij komt omhoog en duikt dan hard naar beneden.
// Je drilt door de hengel op te trekken (▲), snel te laten zakken (▼) en ondertussen in te draaien (de rode knop vasthouden).
// Trekt hij harder dan je slip, dan loopt de lijn eraf (en gilt de reel). Met 50-80 ponds lijn kan de slip bijna op slot.
// Duur in het spel: 80 cm ± 20 s, 120 cm ± 1 min, 150 cm ± 1,5 min, 200 cm ± 3,5 min, de grootste ± 5 min.
import { tussen, klem, afstandXZ } from "./wiskunde.js";


/** Als assets/gedrag.json ontbreekt: dezelfde bereiken als daar. */
export const NACHT_STD = { ziet: [1.2, 1.45], nieuwsgierig: [1.3, 1.6], zin: [1.4, 1.9], hoger_m: [0.5, 1.4], sneller: [1.1, 1.3] };
/** De nachtfactor van één vis: 1 overdag, 's nachts zijn eigen waarde binnen het bereik [laag, hoog] (één keer gerold: f.nachtAard). */
export function nachtFactor(f, bereik, nm) { if (!(nm > 0) || !bereik) return 1; f.nachtAard ??= Math.random(); return 1 + (bereik[0] + (bereik[1] - bereik[0]) * f.nachtAard - 1) * nm; }

export class Aasgedrag {
  constructor() { this.aanT = tussen(180, 360); this.aan = 0; this.vorigAas = 0; this.beweging = 0; this.stil = 0; this.pakt = null; this.paktT = 0; this.pluk = 0; }
  /**
   * Eén stap. vissen = alle vissen; top = {x, z} waar het aas hangt; aas = diepte van het aas; bodem = diepte daar.
   * Geeft { pakt: vis die het aas nu vasthoudt of null, pluk: 0..1 (kleine visjes die aan de wormen plukken) }.
   */
  stap(dt, vissen, top, aas, bodem) {
    // het "aan"-moment: een paar minuten pakt alles
    if (this.aan > 0) this.aan -= dt; else if ((this.aanT -= dt) <= 0) { this.aan = tussen(60, 110); this.aanT = tussen(240, 480); }
    const aanBij = this.aan > 0;
    // beweegt het aas (optillen/zakken), of hangt het stil na een beweging? Dat laatste lokt de grote.
    const v = Math.abs(aas - this.vorigAas) / Math.max(dt, 1e-3); this.vorigAas = aas;
    if (v > 0.2) { this.beweging = Math.min(3, this.beweging + dt * 1.5); this.stil = 0; } else { this.stil += dt; this.beweging = Math.max(0, this.beweging - dt * 0.4); }
    const lokt = this.stil > 0.15 && this.stil < 2.5 && this.beweging > 0.6; // net opgetild en gezakt, nu stil
    const opBodem = bodem - aas < 0.7;
    const nm = this.nacht ?? 0, NG = this.nachtG, nf = (f, k) => nachtFactor(f, NG?.[k] ?? NACHT_STD[k], nm);   // 's nachts (1 overdag)
    let n = 0, pluk = 0;
    for (const f of vissen) {
      if (f.vast) continue;
      const afst = afstandXZ(f, top), dd = Math.abs(f.d - aas);
      // één keer beslissen: wil hij of niet?
      const mv = f.soort === "Meerval";
      if (!f.nieuws && !(f.negeer > 0) && afst < 6 * (mv ? nf(f, "ziet") : 1) && dd < 3.5 * (mv ? nf(f, "ziet") : 1)) {
        const kans = mv ? Math.min(0.97, (f.lengte < 1.1 ? 0.8 : f.lengte < 1.7 ? 0.5 : 0.35) * nf(f, "nieuwsgierig")) : f.soort === "Brasem" ? (opBodem ? 0.7 : 0.15) : f.soort === "Karper" ? 0.08 : 0.25;
        if (Math.random() < (aanBij ? 0.95 : kans)) { f.nieuws = true; f.zin = 0; f.rondT = 0; f.geduld = f.soort === "Meerval" ? (f.lengte < 1.1 ? 30 : f.lengte < 1.7 ? tussen(12, 30) : tussen(40, 90)) : tussen(10, 25); f.fase ??= Math.random() * 6.28; }
        else f.negeer = tussen(25, 60);
      }
      if (f.negeer > 0) f.negeer -= dt;
      if (!f.nieuws) continue;
      if (++n > 4 || afst > 12) { this.laatGaan(f); continue; } // nooit meer dan een paar tegelijk
      // naar het aas toe, op dezelfde diepte, en dan rondjes (steeds kleiner als hij zin krijgt)
      // (16-12, Bobs opname ref/livescope-echt.mp4) een nieuwsgierige meerval van ± 1 m bleef 30 s lang 0,4–1,2 m van het aas (meestal 0,85 m), op dezelfde
      // diepte (± 0,25 m), zwom erlangs heen en weer met 0,1–0,35 m/s en keerde om de 4–5 s. Het doelpunt loopt in dat tempo over de cirkel; hij stuurt er vloeiend achteraan.
      const r = f.soort === "Brasem" ? 0.35 + (1 - f.zin) * 0.8 : 0.45 + (1 - f.zin) * 0.9;
      f.rondT += dt; f.fase += dt * (0.2 + f.zin * 0.12) / r * (f.draaiZin ??= Math.random() < 0.5 ? -1 : 1);
      f.tx = top.x + Math.cos(f.fase) * r; f.tz = top.z + Math.sin(f.fase) * r; f.x0 = f.tx; f.z0 = f.tz; f.straal = 0.2; f.lok = aas + Math.sin(f.fase * 0.7) * (0.1 + (1 - f.zin) * 0.15);
      f.haast = afst > r + 2 ? 0.32 : 0;   // nog ver weg: er vlot naartoe
      // zin opbouwen
      let groei;
      if (f.soort === "Meerval") groei = f.lengte < 1.1 ? 0.45 : f.lengte < 1.7 ? 0.07 + (lokt ? 0.25 : 0) - (this.beweging > 2 ? 0.08 : 0) : 0.01 + (lokt ? 0.2 : 0) - (this.beweging > 1.5 ? 0.06 : 0);
      else if (f.soort === "Brasem") groei = opBodem ? 0.25 : 0.04; else groei = 0.05;
      if (mv && groei > 0) groei *= nf(f, "zin");
      if (aanBij) groei = Math.max(groei, 0.6);
      if (afst < r + 1.5) f.zin = klem(f.zin + groei * dt, 0, 1.05);
      if (f.soort === "Brasem" && afst < 1.2 && opBodem) pluk = Math.max(pluk, 0.5 + Math.sin(f.fase * 6) * 0.5); // aan de wormen plukken
      if (f.rondT > f.geduld && !aanBij) { this.laatGaan(f); continue; }
      // pakken: alleen als er niet al iemand aan hangt
      if (f.zin >= 1 && afst < r + 0.6 && !this.pakt && (f.soort !== "Brasem" || Math.random() < dt * 0.5)) { this.pakt = f; this.paktT = f.soort === "Meerval" ? tussen(0.9, 1.6) : 0.6; }
    }
    this.pluk = pluk;
    if (this.pakt) { if ((this.paktT -= dt) <= 0) { const f = this.pakt; this.pakt = null; f.zin = 0.4; } } // te laat: hij laat los
    return { pakt: this.pakt, pluk, aan: aanBij };
  }
  laatGaan(f) { f.nieuws = false; f.lok = null; f.zin = 0; f.haast = 0; f.straal = f.soort === "Meerval" ? 8 : 14; f.negeer = tussen(30, 90); f.x0 = f.x + tussen(-8, 8); f.z0 = f.z + tussen(-8, 8); }
  /** Aanslaan op niets: het aas springt omhoog en de vissen in de buurt schrikken. */
  mis(vissen, top) { for (const f of vissen) if (f.nieuws && afstandXZ(f, top) < 4) { f.zin = Math.max(0, f.zin - 0.5); if (Math.random() < 0.4) this.laatGaan(f); } }
}

/**
 * De jager (Bob 16-12, ref/livescope-meerval-aanbeet.mp4, 27–30 s): hangt er een meerval aan de haak, dan komt er vaak een andere meerval
 * achteraan, op 1–2 m (meestal 2 m) en ongeveer dezelfde diepte (± 0,3 m hoger), een paar seconden lang (op de opname 3 s in beeld, met 0,5 m/s).
 * Liefst een kleinere en een die al nieuwsgierig was. vissen = alle vissen; vis = de gehaakte. Geeft de jager (of null).
 */
export function jaagAchter(dt, vissen, vis, st) {
  if (!vis) { if (st.jager) { st.jager.jaagt = null; st.jager.haast = 0; st.jager.lok = null; st.jager = null; } st.wacht = 2 + Math.random() * 4; return null; }
  let j = st.jager;
  if (!j && (st.wacht = (st.wacht ?? 3) - dt) <= 0) { st.wacht = 6 + Math.random() * 10;
    let best = null, bs = 1e9; for (const f of vissen) { if (f === vis || f.vast || f.soort !== "Meerval") continue; const a = afstandXZ(f, vis); if (a > 10) continue; const s = a + f.lengte * 3 - (f.nieuws ? 4 : 0); if (s < bs) { bs = s; best = f; } }
    if (best && Math.random() < 0.7) { j = st.jager = best; j.jaagt = vis; j.jaagT = 3 + Math.random() * 9; j.jaagAfst = 1.1 + Math.random() * 1.1; } }
  if (j) { j.jaagT -= dt; const h = Math.atan2(j.x - vis.x, j.z - vis.z);
    j.tx = vis.x + Math.sin(h) * j.jaagAfst; j.tz = vis.z + Math.cos(h) * j.jaagAfst; j.x0 = j.tx; j.z0 = j.tz; j.lok = Math.max(0.4, vis.d - 0.3); j.haast = afstandXZ(j, vis) > j.jaagAfst + 0.8 ? 0.5 : 0;
    if (j.jaagT <= 0) { j.jaagt = null; j.haast = 0; j.lok = null; j.nieuws = false; j.negeer = 40; j.x0 = j.x + tussen(-8, 8); j.z0 = j.z + tussen(-8, 8); st.jager = null; } }
  return st.jager ?? null;
}

/**
 * De wolken op de livescope bij een aanbeet en een dril (Bob 16-12, ref/livescope-meerval-aanbeet.mp4):
 *  - de aanbeet (14–15 s): de meerval wordt ± 1,2 s een dikke felle vlek (hij slaat om zich heen), daarna waaiert er een wolk uit die in
 *    ± 1,5 s groeit tot ± 1,0 × 1,3 m (breed × hoog). Licht en wazig (gemiddeld 0,30–0,36 op de kleurschaal: lichtblauw), met streepjes naar
 *    beneden. Hij blijft minstens 16 s hangen en drijft rustig weg (0,07 m/s opzij, 0,06 m/s omhoog).
 *  - tijdens de dril: rond de vechtende vis telkens een nieuwe wolk; komt hij boven (minder dan ± 1,5 m diep), dan blijven er korrelige
 *    wolken van 1,5–3,5 × 0,5–1,7 m hangen (korrels van 7–11 cm², 30–80 % gevuld), meer dan 25 s lang.
 * Elke wolk: { x, z, d, t, duur, b, h (eindmaat, m), groei (s), soort 0 = wazig, 1 = korrelig, dx, dz, dd (drift, m/s), zaad }.
 */
export class Wolken {
  constructor() { this.lijst = []; this.puf = 2; this.boven = 0; }
  nieuw(x, z, d, o = {}) { const a = Math.random() * 6.28, w = { x, z, d, t: 0, duur: o.duur ?? tussen(16, 24), b: o.b ?? tussen(0.9, 1.15), h: o.h ?? tussen(1.3, 1.6), groei: o.groei ?? 1.5, soort: o.soort ?? 0,
      dx: Math.sin(a) * 0.07, dz: Math.cos(a) * 0.07, dd: o.dd ?? -0.06, zaad: Math.random() * 100 }; this.lijst.push(w); if (this.lijst.length > 8) this.lijst.shift(); return w; }
  /** De aanbeet bij (x, z) op diepte d: de vis schudt eerst (vis.schud, s), daarna de wolk. */
  aanbeet(vis, x, z, d) { if (vis) vis.schud = 1.2; this.nieuw(x, z, d, { wacht: 1.0 }).t = -1.0; }
  /** vis = de gehaakte vis (of null), fase = de fase van de dril ("rust", "omhoog", "duik"). */
  stap(dt, vis, fase) {
    for (const w of this.lijst) { w.t += dt; if (w.t > 0) { w.x += w.dx * dt; w.z += w.dz * dt; w.d = Math.max(0.3, w.d + w.dd * dt); } }
    this.lijst = this.lijst.filter((w) => w.t < w.duur);
    if (vis?.schud > 0) vis.schud -= dt;
    if (!vis) return;
    if ((this.puf -= dt * (fase === "duik" ? 1.8 : 1)) <= 0) { this.puf = tussen(3, 6); this.nieuw(vis.x, vis.z, vis.d + 0.2, { b: tussen(0.6, 1.0), h: tussen(0.8, 1.3), duur: tussen(10, 16) }); }
    // korrelige wolken boven de vechtende vis (op de opname 1–2,5 m hoger, 1,5–4,5 × 0,5–1,7 m), en vlak onder het oppervlak als hij boven komt
    if ((this.boven -= dt) <= 0) { this.boven = tussen(6, 11); const d = vis.d < 1.6 ? tussen(0.9, 1.4) : Math.max(0.8, vis.d - tussen(1, 2.5)), a = Math.random() * 6.28;
      this.nieuw(vis.x + Math.sin(a) * 0.8, vis.z + Math.cos(a) * 0.8, d, { soort: 1, b: tussen(1.5, 3.5), h: tussen(0.6, 1.5), duur: tussen(25, 40), groei: 2, dd: -0.02 }); }
  }
  /** De wolken in de bundel, voor de livescope: zie(x, z, d) geeft de afstand voor de transducer (of null). */
  inBeeld(zie) { const uit = []; for (const w of this.lijst) { if (w.t <= 0) continue; const v = zie(w.x, w.z, w.d); if (v === null) continue;
      const g = Math.min(1, w.t / w.groei), f = Math.min(1, (w.duur - w.t) / 5); uit.push({ v, d: w.d, b: w.b * (0.55 + 0.45 * g), h: w.h * (0.45 + 0.55 * g), sterk: (0.55 + 0.45 * (1 - g)) * f, soort: w.soort, zaad: w.zaad, oud: w.t }); }
    return uit; }
}

/** Waar de gehaakte vis zwemt tijdens de dril: onder de top op de lengte van de lijn, vloeiend (geen sprongen als de top beweegt).
 *  Op Bobs opname (27–39 s) hing de gehaakte meerval schuin omhoog (± 30°), zakte rustig (0,1–0,15 m/s) en kwam met 0,2 m/s dichterbij. */
export function drilPlek(v, d, top, dt, bodem) {
  v.h += Math.sin((v.drilK = (v.drilK ?? 0) + dt) * 0.7) * 0.6 * dt; const ver = v.rommel ? 0.15 : Math.min(4, d.lijn * 0.35);
  const tx = top.x + Math.sin(v.h) * ver, tz = top.z + Math.cos(v.h) * ver, td = klem(Math.sqrt(Math.max(0, d.lijn ** 2 - ver ** 2)), 0.3, bodem(tx, tz) - 0.2);
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z) || !Number.isFinite(v.d)) { v.x = tx; v.z = tz; v.d = td; }
  const k = v.rommel ? 1 : Math.min(1, dt * 1.5), od = v.d; let sx = (tx - v.x) * k, sz = (tz - v.z) * k, sd = (td - v.d) * k;
  const m = v.rommel ? 1e9 : 0.8 * dt, l = Math.hypot(sx, sz, sd); if (l > m) { sx *= m / l; sz *= m / l; sd *= m / l; }   // hooguit 0,8 m/s: geen sprongen
  v.x += sx; v.z += sz; v.d += sd;
  v.vd = (v.d - od) / Math.max(dt, 1e-3); v.sp = 0.2;
  // schuin omhoog tijdens het vechten (de livescope tekent de echo zo); duikt hij, dan de kop omlaag
  v.helling = d.fase === "duik" ? 0.35 : d.fase === "omhoog" ? -0.8 : -0.5;
}

export class Dril {
  /** vis = { lengte, d }; diep = hoe ver de vis onder de top zit. */
  constructor(vis, diep) {
    const L = vis.lengte; this.vis = vis; this.L = L;
    this.duur = 20 * (L / 0.8) ** 2.4;                // beoogde duur in seconden
    this.kracht = 0.35 + L * 0.55;                     // hoe hard hij trekt (in "slip-eenheden": slip 1 = 1)
    this.uithoudings = 1; this.lijn = diep + 0.6; this.fase = "rust"; this.faseT = 0.8; this.trek = 0; this.slap = 0; this.t = 0; this.op = 0; this.pomp = 0; this.af = 0;
  }
  /**
   * draait = rode knop ingedrukt; op/neer = hengel opheffen/laten zakken; slip 0..1. Geeft "bezig", "binnen", "los" of "breuk".
   * Na afloop: this.trek (0..1+), this.af (m/s lijn eraf), this.fase ("rust" | "omhoog" | "duik"), this.op (stand van de hengel 0..1).
   */
  stap(dt, { draait, op, neer, slip }) {
    this.t += dt; const S = this.uithoudings, F = this.kracht * (0.35 + 0.65 * S);
    // de vis wisselt: rustig trekken, omhoog komen, en hard naar beneden duiken (vaker en langer naarmate hij groter en frisser is)
    if ((this.faseT -= dt) <= 0) {
      const r = Math.random(), duikKans = 0.3 + this.L * 0.18 * S;
      if (this.fase !== "rust") { this.fase = "rust"; this.faseT = tussen(0.8, 2.2); }
      else if (r < duikKans) { this.fase = "duik"; this.faseT = tussen(1.2, 2.2 + this.L * 1.5) * (0.5 + S * 0.5); }
      else { this.fase = "omhoog"; this.faseT = tussen(1, 2.5); } }
    const P = this.fase === "duik" ? F * tussen(1.1, 1.5) : this.fase === "omhoog" ? 0 : F * 0.45; // wat hij nu trekt
    // de hengel: ▲ heft hem op (dat wint lijn), ▼ laat hem zakken
    const opOud = this.op; if (op) this.op = Math.min(1, this.op + dt * 1.6); if (neer) this.op = Math.max(0, this.op - dt * 2.5); if (!op && !neer) this.op += (0.35 - this.op) * dt * 0.6;
    const pompWinst = Math.max(0, this.op - opOud) * 1.1; // optillen trekt de vis een stuk naar je toe
    // de slip: trekt hij harder dan de slip, dan loopt de lijn eraf
    const D = 0.25 + slip * 1.6; this.af = 0;
    if (P > D) { this.af = (P - D) * 1.6; this.lijn += this.af * dt; }
    else { if (draait) this.lijn -= (0.55 + (1 - P / D) * 0.6) * dt * (this.fase === "duik" ? 0.15 : 1); this.lijn -= pompWinst * (this.fase === "duik" ? 0.2 : 1); }
    // slap: hij komt omhoog en jij draait niet in
    if (this.fase === "omhoog" && !draait && this.op < 0.6) this.slap += dt; else this.slap = Math.max(0, this.slap - dt * 2);
    // vermoeien: vooral door druk (slip strak, pompen, indraaien), langzaam vanzelf
    const druk = Math.min(1, D / Math.max(0.3, this.kracht)) * (draait ? 1 : 0.5) + (pompWinst > 0 ? 0.5 : 0);
    this.uithoudings = Math.max(0, S - dt / this.duur * (0.4 + druk * 0.5));
    this.trek = Math.min(1.3, (P > D ? D : Math.max(P, draait ? D * 0.55 : P * 0.8)) / 1.4 + (this.fase === "duik" ? 0.25 : 0));
    this.lijn = Math.max(0, this.lijn);
    // afloop
    if (this.slap > 2.6) return "los";
    if (slip > 0.97 && this.fase === "duik" && P > 1.9 && Math.random() < dt * 0.15) return "breuk"; // slip echt op slot bij een reus
    if (this.lijn < 1.2 && this.uithoudings < 0.25) return "binnen";
    if (this.lijn < 1.2) this.lijn = 1.2; // hij is er nog niet aan toe: hij duikt weer weg
    return "bezig";
  }
}

/** Rommel aan de haak (S15, lokaal 1-12): dood gewicht. Geen gevecht: hij trekt niet, duikt niet en de slip loopt niet; de hengel staat krom van
 *  het gewicht en je draait hem zwaar binnen. Zelfde vorm als Dril (stap, trek, af, fase, op, lijn), zodat de bellyboat er niets van merkt.
 *  ding = { kg } (assets/gedrag.json "vangbare_rommel"); diep = hoe ver het onder de top ligt. */
export class DodeDril {
  constructor(ding, diep) { this.vis = ding; this.kg = ding.kg ?? 0.5; this.lijn = diep + 0.4; this.fase = "rust"; this.trek = 0; this.af = 0; this.op = 0.35; this.uithoudings = 0; this.t = 0; }
  stap(dt, { draait, op, neer }) {
    this.t += dt; const opOud = this.op, zwaar = Math.min(1, 0.25 + this.kg * 0.5);
    if (op) this.op = Math.min(1, this.op + dt * 1.6); if (neer) this.op = Math.max(0, this.op - dt * 2.5); if (!op && !neer) this.op += (0.35 - this.op) * dt * 0.6;
    if (draait) this.lijn -= (0.75 - zwaar * 0.3) * dt; this.lijn -= Math.max(0, this.op - opOud) * 0.5;
    this.trek = draait ? 0.2 + zwaar * 0.3 : 0.1 + zwaar * 0.15; this.lijn = Math.max(0, this.lijn);
    return this.lijn < 0.9 ? "binnen" : "bezig";
  }
}
