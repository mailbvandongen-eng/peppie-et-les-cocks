// Met stoel en al het water in (Bob 6-12): "Ik schop de stoel onder iemand vandaan … het liefst met stoel en al het water in.
// Hij roept dan iets van 'hee doe normaal man!' … Als Paul of een ander in het water ligt, moet hij via het trapje eruit,
// of via de inham als er geen trapje is."
// Een flinke schop (src/vechten.js, een trap) tegen een stoel waar iemand op zit, en de stoel staat bij de rand van een steiger
// of de oever met het water in de richting van je schop: de stoel vliegt in een boog het water in (de echte natuurkunde van
// src/fysica.js), en wie erop zat gaat mee, nog zittend. Plons, spetters, een kreet. Daarna zwemt hij (Swim_Fwd_Loop, zoals in
// het zwembad) naar de dichtstbijzijnde uitgang: een RVS-trapje van een steiger, of de instapplek (W.waad) waar je in het water
// kunt staan. Hij klimt het trapje op (Climb_Up_Loop, Climb_Exit) of waadt de kant op, staat even uit te hijgen en te druipen,
// en loopt terug naar zijn plek. De stoel drijft (src/fysica.js) en spoelt met de stroming verder; je kunt hem uit het water pakken.
// Een zachte tik (slaan) of een stoel die niet bij het water staat: dan valt hij eraf op de steiger, zoals eerst (src/rookwijn.js).
// Ben jij het die erin gaat (een ander schopt jouw stoel, samen spelen), dan zwem je zelf (main.js modus "rivier").
// De kreet: een opname uit assets/geluid/stemmen.json met "wanneer": "stoel-water" (eventueel met "wie"), anders "auw".
// Alle getallen: assets/gedrag.json "stoel_water".
import * as THREE from "three";
import { V, klem, kortsteHoek, afstandXZ, gladTussen, bereik } from "./wiskunde.js";

const PEIL = 0;   // het waterpeil van de Lot in het spel

/** W, dom, geluid, spetter(p, n, k) (main.js), leven (W.leven: de drank los). */
export function maakStoelWater({ W, dom, geluid, spetter, leven }) {
  const G = () => W.gedrag?.stoel_water ?? {};
  const P = new Map();   // wie er nu bezig is: w -> toestand
  const lok = (x, y, z) => dom.groep.localToWorld(V(x, y, z));
  const vrijWater = (x, z) => W.inWater(x, z) && W.opSteiger(x, z) == null;

  // ---------- de uitgangen: de RVS-trapjes van de middelste en de linker steiger (src/domein.js), en de instapplek ----------
  let UIT = null;
  function uitgangen() {
    if (UIT) return UIT; UIT = [];
    // [steiger, x van het trapje, z van de waterrand van het dek] in de assen van de steiger (domein.js: zet(b, 3.6, …, 2.25) en de palen op 2.45)
    for (const [naam, tx, rand] of [["midden", 3.6, 2.4], ["links", 3.4, 1.45]]) {
      const s = dom.steigers.find((x) => x.naam === naam); if (!s) continue;
      const w = (lx, lz) => lok(s.x + lx, 0, s.z0 + lz), op = w(tx, rand - 0.45); op.y = W.opSteiger(op.x, op.z) ?? s.dek;
      UIT.push({ soort: "trap", naam, water: w(tx, rand + 0.42), aan: w(tx, rand + 0.2), op, dek: op.y });
    }
    const wp = W.waadPlek?.(); if (wp) { const l = dom.lokaal(wp.clone()), oz = dom.oeverZ(l.x), water = lok(l.x, 0, oz + 1.2), land = lok(l.x, 0, oz - 1.4);
      land.y = W.vloer(land.x, land.z); UIT.push({ soort: "waad", naam: "instapplek", water, land }); }
    return UIT;
  }
  const dichtsteUit = (p) => uitgangen().reduce((b, u) => (!b || afstandXZ(p, u.water) < afstandXZ(p, b.water) ? u : b), null);

  /** Ligt er vanaf punt c in richting r (genormaliseerd, xz) vrij water binnen max meter? Geeft de afstand, of null. */
  function waterIn(c, r, max) { for (let d = 0.15; d <= max; d += 0.1) { const x = c.x + r.x * d, z = c.z + r.z * d; if (vrijWater(x, z)) return d; } return null; }
  /** De richting naar het water die het dichtst bij r ligt (tot ± 50°), met de afstand; of null. */
  function naarWater(c, r, max) { for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.87, -0.87]) { const q = V(r.x * Math.cos(a) + r.z * Math.sin(a), 0, -r.x * Math.sin(a) + r.z * Math.cos(a)).normalize(), d = waterIn(c, q, max); if (d != null) return { r: q, d }; } return null; }

  /** De kreet bij de val: een opname "stoel-water" uit stemmen.json (eerst die van hem zelf), anders "auw". */
  function kreet(w) {
    const n = w.m?.naam, l = (geluid.stemmen ?? []).filter((s) => s.wanneer === "stoel-water" && s.buf), eigen = l.filter((s) => s.wie === n), keus = eigen.length ? eigen : l.filter((s) => !s.wie);
    if (keus.length) { geluid.speelStem?.(keus[(Math.random() * keus.length) | 0]); return "stem"; }
    geluid.speel("auw", { gain: 0.95, rate: 0.95 + Math.random() * 0.1 }); return "auw"; }

  /** Gooi z ({ w, d (de stoel, W.fys.dingen), route() -> [punten terug], klaar(w), speler }) in richting r het water in. */
  function lanceer(z, r, afst) {
    const g = G(), d = z.d, b = d.body, w = z.w;
    b.type = 1; b.collisionResponse = false; b.allowSleep = false; b.wakeUp();   // tijdens de vlucht botst hij nergens tegen (de rand van het dek, de grond die onder de steiger tot vlak onder de planken komt, src/fysica.js); bij de plons weer wel   // 1 = dynamisch (de stoelen van de steigertalk staan kinematisch, src/steigertalk.js)
    const vh = (bereik(g.vaart_ms, 3.2) + Math.max(0, afst - 0.6) * 1.2), vy = bereik(g.omhoog_ms, 2.8);
    b.velocity.set(r.x * vh, vy, r.z * vh); b.angularVelocity.set(0, 0, 0);   // het kantelen pas als hij los is van het dek (stapEen): anders slaat de voorrand in de planken en blijft hij op de steiger
    d.g.updateMatrixWorld(true); w.g.updateMatrixWorld(true); const rel = d.g.matrixWorld.clone().invert().multiply(w.g.matrixWorld);
    if (w.eigen) { w.eigen.visible = false; w.eigen = null; } leven?.los?.(w);   // de drank is weg (in de Lot)
    Object.assign(w, { zit: false, staat: false, valt: false, klets: false, houding: null, mep: null, zitVoet: null, inDeLot: true });
    P.set(w, { fase: "vlucht", t: 0, d, rel, r: r.clone(), route: z.route, klaar: z.klaar, speler: !!z.speler, p: V(), v: V(), yaw: Math.atan2(r.x, r.z) });
    z.kreet = kreet(w); geluid.speel("trap", { gain: 0.9 }); W.worms?.zeg("water", { slachtoffer: w, na: 0.8 });   /* (Bob 25-12) soms een Worms-zin: BYEBYE, NOOO … (src/wormsstem.js) */ return true;
  }

  /** Het hoofd op hoogte y (de zwembewegingen hebben hun eigen hoogte), zoals src/zwemmen.js. */
  function hoofdOp(w, y, snel, dt) { w.g.updateMatrixWorld(true); const k = w.m.plek("DEF-head").y; w.g.position.y += (y - k) * Math.min(1, dt * snel); }
  /** Mag een zwemmer hier zijn: open water (niet onder een steiger), of de instapplek. */
  const magZwem = (x, z) => (vrijWater(x, z) && (W.diepte?.(x, z) ?? 2) > 0.45) || !!W.waad?.(x, z);

  function zet(S, f) { S.fase = f; S.t = 0; }
  function stapEen(w, S, dt) {
    const g = G(); S.t += dt;
    if (S.fase === "vlucht") {   // mee met de stoel, nog zittend
      const b = S.d.body; if (!S.gedraaid && S.t > 0.12) { S.gedraaid = true; const k = bereik(g.kantel_rads, 1.2); b.angularVelocity.set(S.r.z * k, 0, -S.r.x * k); }   // hij kantelt met de bovenkant naar het water
      if (S.t > 2.5 && !vrijWater(b.position.x, b.position.z)) { b.collisionResponse = true; w.g.quaternion.identity(); w.g.rotation.set(0, S.yaw, 0); w.g.position.y = W.vloer(w.g.position.x, w.g.position.z); w.m.zet("staan"); w.staat = true; return "klaar"; }   // toch niet in het water (iets stond in de weg): hij staat waar hij neerkwam
      S.d.g.updateMatrixWorld(true); const m = S.d.g.matrixWorld.clone().multiply(S.rel); m.decompose(w.g.position, w.g.quaternion, V()); w.m.mixer.update(dt);
      if ((b.position.y < PEIL + 0.2 && vrijWater(b.position.x, b.position.z) && b.velocity.y < 0.3) || S.t > 3) {
        b.collisionResponse = true; const p = V(b.position.x, PEIL, b.position.z); spetter?.(p, bereik(g.spetters, 90), 1.5); geluid.speel("plons-meerval", { gain: 1, rate: 0.8 });
        S.p.copy(w.g.position); S.v.set(b.velocity.x, 0, b.velocity.z).multiplyScalar(0.35); w.g.quaternion.identity(); w.g.rotation.set(0, S.yaw, 0); zet(S, "onder"); b.allowSleep = true; }
    } else if (S.fase === "onder") {   // onder water en weer boven
      const k = S.t / 1.0; S.p.addScaledVector(S.v, dt); S.v.multiplyScalar(1 - dt * 1.5); w.m.zet("staan"); w.m.mixer.update(dt); w.g.rotation.set(0, S.yaw, 0);
      if (magZwem(S.p.x, S.p.z)) { w.g.position.x = S.p.x; w.g.position.z = S.p.z; } hoofdOp(w, PEIL - 0.7 + Math.min(1, k) * 0.84, 8, dt);
      if (k >= 1) { zet(S, "zwemt"); S.uit = dichtsteUit(w.g.position); S.snel = 0; spetter?.(w.m.plek("DEF-head").setY(PEIL), 14, 0.5); }
    } else if (S.fase === "zwemt") {
      const p = w.g.position; let doel = null, kracht = 0;
      if (S.speler) { const s = S.stuur ?? { x: 0, y: 0 }; kracht = Math.hypot(s.x, s.y);
        if (kracht > 0.15) { const cy = S.camYaw ?? 0, dx = -Math.sin(cy) * s.y + Math.cos(cy) * s.x, dz = -Math.cos(cy) * s.y - Math.sin(cy) * s.x; S.yaw += kortsteHoek(Math.atan2(dx, dz) - S.yaw) * Math.min(1, dt * 2.5); } }
      else { doel = S.uit?.water; if (doel) { S.yaw += kortsteHoek(Math.atan2(doel.x - p.x, doel.z - p.z) - S.yaw) * Math.min(1, dt * 3); kracht = 1; } }
      const vMax = bereik(g.zwem_ms, 0.9); S.snel += ((kracht > 0.15 ? vMax * Math.min(1, kracht) : 0) - S.snel) * Math.min(1, dt * 1.5);
      // vooruit; ligt er een steiger of de kant voor je, dan een stukje opzij (eerst een kwart, dan een halve slag)
      const stap = Math.max(0, S.snel) * dt; let gelukt = stap < 1e-4;
      for (const a of stap < 1e-4 ? [] : [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) { const y = S.yaw + a, nx = p.x + Math.sin(y) * stap, nz = p.z + Math.cos(y) * stap; if (magZwem(nx, nz)) { p.x = nx; p.z = nz; gelukt = true; if (a && !S.speler) S.yaw += kortsteHoek(y - S.yaw) * Math.min(1, dt * 2); break; } }
      if (!gelukt) S.snel *= 0.5;
      const zwemt = S.snel > 0.2; w.m.zet(zwemt ? "zwemmen" : "staan", zwemt ? 0.7 + 0.4 * Math.min(1, S.snel) : 1); w.m.mixer.update(dt); w.g.rotation.set(0, S.yaw, 0); hoofdOp(w, PEIL + (zwemt ? 0.04 : 0.14), 4, dt);
      if (zwemt && Math.random() < dt * 2.5) spetter?.(w.m.plek("DEF-handR").setY(PEIL), 3, 0.2);
      // bij een uitgang: het trapje op (de speler met de knop), of bij de instapplek de kant op waden
      const u = S.speler ? dichtsteUit(p) : S.uit; S.bijTrap = u?.soort === "trap" && afstandXZ(p, u.water) < (S.speler ? 0.95 : 0.35) ? u : null;
      if (S.speler && W.waad?.(p.x, p.z) && (W.diepte?.(p.x, p.z) ?? 2) < 1.0) return "klaar";   // jij: bij de instapplek sta je, en loop je zelf de kant op
      if (u?.soort === "waad" && W.waad?.(p.x, p.z) && (W.diepte?.(p.x, p.z) ?? 2) < 1.0) { S.uit = u; zet(S, "waadt"); S.van = p.clone(); }
      else if (S.bijTrap && (!S.speler || S.eruit)) { S.uit = S.bijTrap; S.eruit = false; S.van = w.g.position.clone(); zet(S, "klimt"); spetter?.(S.uit.water.clone().setY(PEIL), 10, 0.4); }
      S.eruit = false;
    } else if (S.fase === "klimt") {   // het trapje op: naar de treden, omhoog (Climb_Up_Loop), en eroverheen het dek op (Climb_Exit)
      const u = S.uit, yaw = Math.atan2(u.op.x - u.aan.x, u.op.z - u.aan.z), T1 = bereik(g.klim_s, 1.6), T0 = 0.35; w.g.rotation.set(0, yaw, 0);
      const onder = u.aan.clone().setY(PEIL - 1.05), boven = u.aan.clone().setY(u.dek - 0.62);
      if (S.t < T0) { w.m.zet("trapOp", 1, 0); w.m.mixer.update(dt); w.g.position.lerpVectors(S.van, onder, gladTussen(0, 1, S.t / T0)); }
      else if (S.t < T0 + T1) { w.m.zet("trapOp", 1); w.m.mixer.update(dt); w.g.position.lerpVectors(onder, boven, (S.t - T0) / T1); if (Math.random() < dt * 4) spetter?.(u.aan.clone().setY(PEIL), 3, 0.15); }
      else { if (!S.af) { S.af = true; w.m.zet("trapAf", 1, 0); S.afDuur = Math.min(1.6, w.m.actie?.getClip().duration ?? 1.2); } w.m.mixer.update(dt); const k = klem((S.t - T0 - T1) / S.afDuur);
        w.g.position.lerpVectors(boven, u.op, gladTussen(0, 1, k)); if (k >= 1) { S.af = false; w.g.position.copy(u.op); zet(S, "druipt"); } }
    } else if (S.fase === "waadt") {   // bij de instapplek: opstaan in het water en de kant op lopen
      const u = S.uit, p = w.g.position, d = afstandXZ(p, u.land), yaw = Math.atan2(u.land.x - p.x, u.land.z - p.z); w.g.rotation.set(0, yaw, 0); w.m.zet("lopen", 0.8); w.m.mixer.update(dt);
      if (d < 0.15) { zet(S, "druipt"); } else { const s = Math.min(d, 0.9 * dt); p.x += Math.sin(yaw) * s; p.z += Math.cos(yaw) * s; const y = W.vloer(p.x, p.z); p.y += (y - p.y) * Math.min(1, dt * 6); }
    } else if (S.fase === "druipt") {   // even uithijgen en druipen
      if (!S.wraak) { S.wraak = true; W.worms?.zeg("wraak", { slachtoffer: w, dader: null, vervolg: true, na: 0.4 }); }   // (Bob 25-12) soms wraak: REVENGE … (src/wormsstem.js)
      w.m.zet("uithijgen"); w.m.mixer.update(dt); if ((S.drup = (S.drup ?? 0) - dt) <= 0) { S.drup = 0.22; spetter?.(w.m.plek("DEF-hips"), 2, 0.12); }
      if (S.t > (S.speler ? 1.2 : bereik(g.druipen_s, 2.5))) { if (S.speler) return "klaar"; S.punten = S.route?.() ?? []; zet(S, "terug"); }
    } else if (S.fase === "terug") {   // terug naar zijn plek, langs de punten van de route
      const p = w.g.position, doel = S.punten[0]; w.inDeLot = false;
      if (!doel || S.t > 40) { if (doel) p.copy(S.punten[S.punten.length - 1]); return "klaar"; }
      const dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz);
      if (l < 0.25) { S.punten.shift(); return null; }
      const s = Math.min(l, 1.3 * dt); let ok = false;
      for (const a of [0, 0.7, -0.7]) { const c = Math.cos(a), sn = Math.sin(a), ux = (dx * c + dz * sn) / l, uz = (-dx * sn + dz * c) / l, nx = p.x + ux * s, nz = p.z + uz * s;
        if (W.opSteiger(nx, nz) == null && W.oever(nx, nz) > 0.3) continue; if (W.stapNaar ? W.stapNaar(p, nx, nz, 0.2) : ((p.x = nx), (p.z = nz), true)) { ok = true; break; } }
      if (!ok) { p.x += (dx / l) * s; p.z += (dz / l) * s; p.y = W.vloer(p.x, p.z); }   // vast: dan er gewoon heen (hij staat nooit vast op de steiger)
      w.g.rotation.y += kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y) * Math.min(1, dt * 6); w.m.zet("lopen"); w.m.mixer.update(dt);
    }
    return null;
  }

  return {
    get bezig() { return P.size > 0; },
    /** Is w nu met stoel en al in de Lot (of eruit aan het klimmen, druipen, teruglopen)? Dan doet niemand anders iets met hem. */
    heeft: (w) => P.has(w),
    /** (hotfix 13-12) Zit er iemand met deze stoel (W.fys.dingen) in de Lot? Dan zet src/fysica.js hem niet terug op zijn plek. */
    stoelBezig: (d) => { for (const x of P.values()) if (x.d === d) return true; return false; },
    /** De fase van w (voor de tests en main.js), of null. */
    fase: (w) => P.get(w)?.fase ?? null,
    toestand: (w) => P.get(w) ?? null,
    uitgangen,
    /**
     * Een schop of klap vanaf p in richting f (genormaliseerd, xz) met kracht (src/vechten.js: een trap 1,1, een klap 0,6; zwaar × 1,4).
     * zitters = [{ w, d, route, klaar, extern, speler }]: wie er op een losse stoel zit. Geeft null (niets geraakt), of { w, soort: "water" | "steiger" }.
     */
    schop(p, f, kracht, zitters) {
      const g = G(); let best = null, bd = bereik(g.bereik_m, 1.6);
      for (const z of zitters) { if (!z.d || P.has(z.w)) continue; const c = z.d.body.position, dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz); if (l > bd || l < 1e-3 || (dx * f.x + dz * f.z) / l < 0.3) continue; bd = l; best = z; }
      if (!best) return null;
      const c = best.d.body.position, nw = kracht >= bereik(g.min_kracht, 1.0) ? naarWater(c, f, bereik(g.rand_m, 1.8)) : null;
      if (nw) { if (best.extern) { best.opSchop?.(nw.r); const b = best.d.body; b.type = 1; b.wakeUp(); const vh = bereik(g.vaart_ms, 3.2) + Math.max(0, nw.d - 0.6) * 1.2; b.velocity.set(nw.r.x * vh, bereik(g.omhoog_ms, 2.8), nw.r.z * vh); geluid.speel("trap", { gain: 0.9 }); return { w: best.w, soort: "water" }; }
        lanceer(best, nw.r, nw.d); return { w: best.w, soort: "water", kreet: best.kreet }; }
      // een zachte schop: de stoel schuift onder hem vandaan, hij valt op de steiger (src/steigertalk.js ziet dat zijn stoel weg is)
      const b = best.d.body; b.type = 1; b.wakeUp(); const k = Math.max(2.2, 4.5 * kracht / Math.sqrt(b.mass)); b.velocity.set(f.x * k, 1.0, f.z * k);   /* ver genoeg (± een halve meter) dat hij er echt af valt */ geluid.speel("trap", { gain: 0.7 }); W.worms?.zeg("valt", { slachtoffer: best.w, na: 0.5 }); return { w: best.w, soort: "steiger" };
    },
    /** Iemand anders schopte jouw stoel (samen spelen): z = { w, d, route, klaar, speler: true }, r = de richting. Geeft true als je erin gaat. */
    jijErin(z, r) { if (!z.d || P.has(z.w)) return false; const c = z.d.body.position, nw = naarWater(c, r, 2.5) ?? (() => { for (let a = 0; a < 6.28; a += 0.4) { const q = V(Math.sin(a), 0, Math.cos(a)), d = waterIn(c, q, 2.5); if (d != null) return { r: q, d }; } return null; })();
      if (!nw) return false; return lanceer(z, nw.r, nw.d); },
    /** (tests) zet w met stoel d meteen in de lucht richting r. */
    __lanceer: (z, r, afst = 0.8) => lanceer(z, r, afst),
    /** Na W.fys.stap: iedereen in de Lot een stap. speler = { stuur, camYaw, eruit } voor wie je zelf speelt. */
    stap(dt, speler = null) {
      for (const [w, S] of P) { if (S.speler && speler) { S.stuur = speler.stuur; S.camYaw = speler.camYaw; S.eruit = S.eruit || !!speler.eruit; }
        if (stapEen(w, S, dt) === "klaar") { P.delete(w); w.inDeLot = false; S.klaar?.(w, w.g.position.clone()); } }
    },
    /** Jij (de speler): wat er nu kan. { fase, bijTrap (knop Eruit), hoofd } */
    jij(w) { const S = P.get(w); if (!S) return null; return { fase: S.fase, bijTrap: !!S.bijTrap && S.fase === "zwemt", hoofd: w.m.plek("DEF-head"), vliegt: S.fase === "vlucht" || S.fase === "onder" }; },
  };
}
