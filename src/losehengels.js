// (Bob 3-12) "Als ik een hengel pak en hem neerzet, staat hij weer op de plek waar hij lag, niet waar ik hem neerleg."
// De hengels op de steunen (de twee meervalhengels van de groene boot naast de parasol, src/groeneboot.js, en de twee in de Sand Spikes
// achter de middelste steiger, src/grashengels.js) zijn echte hengels: sta je ernaast en kies je Vissen, dan pak je DIE hengel
// (hij is weg van zijn steun). Stop je met vissen, dan leg je hem neer waar je staat, en daar blijft hij, ook na herladen.
// Leg je hem neer vlak bij zijn eigen steun (binnen 1,5 m), dan zet je hem terug in de steun.
// (Bob 3-12, "bouw 2") Sta je aan de waterkant (op een steiger of vlak aan het water, met water vóór je), dan zet je hem in een
// Ragot meervalsteun (assets/hengels/ragot-steun.glb): de lijn gaat 12-22 m het water in, het aas ligt op de bodem, de beetmelder
// staat erop. Pakt een meerval, dan piept de melder en rinkelt de bel; ren erheen en sla aan (dril vanaf de kant).
import * as THREE from "three";
import { V, afstandXZ, tussen } from "./wiskunde.js";
import { Aasgedrag } from "./meerval.js";
import { spanLijn, LIJN } from "./hengel.js";

const BEWAAR = "peppie-hengels", PAK = 2.2, TERUG = 1.5, KANTEL = 0.5;   // m, m, rad uit het lood (de Ragot staat schuin naar het water)

/** groen = W.groen, gras = W.grasHengels, W = de wereld, vb = de vissen, scene, laad = glb laden, meld(id, w) = samen spelen. */
export async function maakLoseHengels({ groen, gras, W, vb, scene, laad, meld = null }) {
  const ragotG = await laad("hengels/ragot-steun.glb").catch(() => null);
  const lijst = [];
  const melderVan = (r) => r.melder ?? r.piep;   // groene boot: melder; Sand Spikes: piep (beide maakMelder, met bel)
  for (const [i, r] of (groen?.hengels ?? []).entries()) lijst.push({ id: "groen" + i, r, rek: () => r.voet,
    weg(aan) { r.weg = aan; if (aan) { if (r.uit) { r.melder.stop(); r.uit = false; } r.lijn.visible = false; r.plek = null; } },   // de lijn naar de boei gaat mee: binnen
    toon() { r.weg = false; r.h.g.visible = true; },
    terug() { r.weg = false; r.plek = null; r.h.g.visible = true; } });
  for (const [i, r] of (gras?.hengels ?? []).entries()) lijst.push({ id: "gras" + i, r, rek: () => r.kolf,
    weg(aan) { r.weg = aan; if (aan) { r.piep.stop?.(); r.h.g.visible = false; r.lijn.visible = false; r.plek = null; } },
    toon() { r.weg = false; r.h.g.visible = true; },
    terug() { r.weg = false; r.plek = null; r.h.g.visible = true; r.top.copy(r.h.leg(r.kolf, r.richting)); r.lijn.visible = true; r.vuil = true; } });
  const waar = (e) => e.r.plek ? (e.r.plek.voet ?? e.r.plek.kolf) : e.rek();
  const los = (e) => { W.bundel?.los?.(e.r.h.g); };   // uit de bundel (src/bundel.js) voordat hij beweegt of verdwijnt
  let inHand = null, t = 0;

  // ---------- de Ragot-steun: één per hengel, pas gemaakt als hij nodig is ----------
  function steunVan(e) {
    if (e.steun || !ragotG) return e.steun ?? null;
    const s = ragotG.scene.clone(true); s.traverse((m) => { if (!m.isMesh) return; if ([m.material].flat().some((x) => x?.name === "onzichtbaar")) m.visible = false; else m.castShadow = true; });
    s.visible = false; scene.add(s); return (e.steun = s); }
  /** Zet hengel e in een steun op voet (wereld), schuin naar yaw (het water), met de lijn naar punt (wereld, y = 0). */
  function inSteun(e, voet, yaw, punt) {
    const s = steunVan(e), f = V(Math.sin(yaw), 0, Math.cos(yaw));
    const as = f.clone().multiplyScalar(Math.sin(KANTEL)).add(V(0, Math.cos(KANTEL), 0)).normalize();
    const terug = f.clone().multiplyScalar(-Math.cos(KANTEL)).add(V(0, Math.sin(KANTEL), 0)).normalize(), zij = as.clone().cross(terug);
    const opSteiger = W.opSteiger(voet.x, voet.z) !== null, diep = opSteiger ? 0.02 : 0.22;   // in het gras de punt erin; op de planken (geklemd) er bovenop
    let kolf, richting;
    if (s) { s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(zij, as, terug)); s.position.copy(voet).addScaledVector(as, -diep); s.visible = true; s.updateMatrixWorld(true);
      kolf = s.getObjectByName("rust-achter").getWorldPosition(V()); richting = s.getObjectByName("rust-voor").getWorldPosition(V()).sub(kolf).normalize(); }
    else { kolf = voet.clone().add(V(0, 0.5, 0)); richting = as.clone(); }   // zonder model: toch schuin omhoog naar het water
    e.r.plek = { voet: voet.clone(), yaw, punt: punt.clone().setY(0), kolf, richting, steun: true };
    e.aas ??= new Aasgedrag(); e.toon(); e.r.lijn.visible = true; }
  /** Leg hengel e plat neer (kolf, richting). */
  function plat(e, kolf, richting) { if (e.steun) e.steun.visible = false; e.r.plek = { kolf, richting }; e.r.lijn.visible = false; melderVan(e.r).stop?.(); e.toon(); e.r.h.buig(0.02); e.r.h.leg(kolf, richting); }
  /** De hengel uit zijn steun of van de grond: de steun gaat mee (die is van jou). */
  function vrij(e) { if (e.steun) e.steun.visible = false; melderVan(e.r).stop?.(); }

  const pakket = (e) => { const p = e.r.plek; if (!p) return null; if (p.steun) return [p.voet.x, p.voet.y, p.voet.z, p.yaw, p.punt.x, p.punt.z, 1]; return [p.kolf.x, p.kolf.y, p.kolf.z, p.richting.x, p.richting.y, p.richting.z]; };
  const uitPakket = (e, a) => { if (a.length === 7) inSteun(e, V(a[0], a[1], a[2]), a[3], V(a[4], 0, a[5])); else plat(e, V(a[0], a[1], a[2]), V(a[3], a[4], a[5])); };
  function bewaar() { const b = {}; for (const e of lijst) { const w = pakket(e); if (w) b[e.id] = w.map((v) => +(+v).toFixed(3)); }
    try { localStorage.setItem(BEWAAR, JSON.stringify(b)); } catch {} }
  try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "{}"); for (const e of lijst) { const a = b[e.id]; if (Array.isArray(a) && (a.length === 6 || a.length === 7)) { if (W.domein?.binnen?.(V(a[0], a[1], a[2]))) continue; /* (Bob 5-12) een hengel die binnen lag (in de duiventil): terug op zijn eigen steun */ los(e); uitPakket(e, a); } } } catch {}

  /** Kun je hier een lijn uitzetten? Op een steiger of vlak aan het water (hooguit 3 m van de rand), met 12-22 m vóór je diep genoeg water. */
  function lijnPlek(p, yaw) { const f = V(Math.sin(yaw), 0, Math.cos(yaw));
    if (!(W.opSteiger(p.x, p.z) !== null || W.oever(p.x, p.z) > -3)) return null;
    for (const d of [22, 20, 18, 15, 12]) { const q = p.clone().addScaledVector(f, d); if (W.inWater(q.x, q.z) && (W.diepte(q.x, q.z) ?? 0) > 1.5) return q.addScaledVector(V(-f.z, 0, f.x), tussen(-1.5, 1.5)).setY(0); }
    return null; }

  const L = {
    lijst,
    /** De hengel die je nu vasthoudt (of null). */
    get inHand() { return inHand; },
    /** De dichtstbijzijnde hengel die je kunt pakken (binnen 2,2 m), of null. */
    bij(p) { let beste = null, bd = PAK; for (const e of lijst) { if (e.r.weg) continue; const q = waar(e), d = afstandXZ(q, p); if (d < bd && !(Math.abs((q.y ?? p.y) - p.y) > 1.5)) { bd = d; beste = e; } } return beste; },   /* (Bob 5-12) ook in de hoogte dichtbij: boven in de duiventil gaf een hengel in het gras eronder de knop Vissen */
    /** Pak deze hengel: hij gaat van zijn steun (of van de grond) in je handen. */
    pak(e) { los(e); vrij(e); e.weg(true); inHand = e; bewaar(); meld?.(e.id, [-1]); },   // samen spelen: bij de anderen is hij ook weg
    /** Leg de hengel die je vasthoudt neer: p = waar je staat, yaw = waar je heen kijkt. Bij zijn eigen steun: terug erin; aan het water: in een
     *  Ragot-steun met de lijn uit; anders plat naast je. Geeft "steun", "lijn" of "neer". */
    legNeer(p, yaw) { const e = inHand; if (!e) return null; inHand = null;
      if (afstandXZ(e.rek(), p) < TERUG) { e.terug(); bewaar(); meld?.(e.id, [0]); return "steun"; }
      const f = V(Math.sin(yaw), 0, Math.cos(yaw)), punt = lijnPlek(p, yaw);
      if (punt) {   // de steun een halve meter vóór je, op de vloer (planken of gras)
        const voet = p.clone().addScaledVector(f, 0.5); voet.y = W.vloer(voet.x, voet.z); inSteun(e, voet, yaw, punt); bewaar(); meld?.(e.id, pakket(e)); return "lijn"; }
      // naast je (links), met de kolf iets achter je en de top van je af (in je kijkrichting); de molen hangt eronder en staat op de vloer
      const links = V(f.z, 0, -f.x), kolf = p.clone().addScaledVector(links, 0.45).addScaledVector(f, -0.8);
      const top = kolf.clone().addScaledVector(f, 3), y0 = W.vloer(kolf.x, kolf.z), y1 = W.vloer(top.x, top.z);
      kolf.y = y0 + 0.11; const richting = V(f.x * 3, Math.max(-0.4, Math.min(0.4, (Number.isFinite(y1) ? y1 : y0) - y0)), f.z * 3).normalize();
      plat(e, kolf, richting); bewaar(); meld?.(e.id, pakket(e)); return "neer"; },
    /** Een hengel in een steun met een beet, binnen 3 m van p (om aan te slaan), of null. */
    beetBij(p) { return lijst.find((e) => e.r.plek?.steun && !e.r.weg && melderVan(e.r).aan && afstandXZ(e.r.plek.voet, p) < 3 && !(Math.abs(e.r.plek.voet.y - p.y) > 1.5)) ?? null; },
    /** Aanslaan: de vis, waar hij zit, en waar je staat; de hengel komt in je handen (stop je daarna, dan leg je hem weer neer). */
    dril(e) { const pl = e.r.plek, v = melderVan(e.r).stop(); const uit = { vis: { soort: v?.soort ?? "Meerval", lengte: v?.lengte ?? tussen(1.2, 2.2) }, doel: pl.punt.clone(), steiger: pl.voet.clone().addScaledVector(V(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)), -0.4) };
      L.pak(e); return uit; },
    /** Elk beeld: de hengels in een Ragot-steun (de top buigt bij een beet, de lijn, het aas op de bodem, de melder). */
    stap(dt) { t += dt;
      for (const e of lijst) { const pl = e.r.plek; if (!pl?.steun || e.r.weg) continue; const m = melderVan(e.r);
        e.r.h.buig(m.aan ? 0.32 + Math.sin(t * 11) * 0.08 : 0.06); const top = e.r.h.leg(pl.kolf, pl.richting);
        spanLijn(e.r.lijn, top, pl.punt, m.aan ? LIJN.beet : LIJN.rust, LIJN.diep);
        const bodem = W.diepte(pl.punt.x, pl.punt.z) || 5, res = e.aas.stap(dt, vb?.lijst ?? vb?.alle?.() ?? [], { x: pl.punt.x, z: pl.punt.z }, bodem - 0.3, bodem);
        if (res?.pakt && !m.aan && res.pakt.soort === "Meerval") m.start(res.pakt);
        m.stap?.(dt); } },
    /** Samen spelen: een ander pakte deze hengel ([-1]; bij binnenkomen telt dat als: in de steun), zette hem terug in de steun ([0]),
     *  legde hem neer ([kolf, richting]) of zette er een lijn mee uit ([voet, yaw, punt, 1]). */
    vanAnder(id, w, live = true) { const e = lijst.find((x) => x.id === id); if (!e || e === inHand || !Array.isArray(w)) return false; los(e);
      if (w.length === 6 || w.length === 7) uitPakket(e, w); else if (w[0] === -1 && live) { vrij(e); e.weg(true); } else { vrij(e); e.terug(); } bewaar(); return true; },
    /** (tests) een beet op deze hengel (in een steun) */ __beet(e) { melderVan(e.r).start({ soort: "Meerval", lengte: 1.7 }); },
    /** (tests) alles terug op de steunen */
    __terug() { inHand = null; for (const e of lijst) { los(e); vrij(e); e.terug(); } try { localStorage.removeItem(BEWAAR); } catch {} },
  };
  return L;
}
