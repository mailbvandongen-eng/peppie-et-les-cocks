// (Bob 3-12) "Als ik een hengel pak en hem neerzet, staat hij weer op de plek waar hij lag, niet waar ik hem neerleg."
// De hengels op de steunen (de twee meervalhengels van de groene boot naast de parasol, src/groeneboot.js, en de twee in de Sand Spikes
// achter de middelste steiger, src/grashengels.js) zijn nu echte hengels: sta je ernaast en kies je Vissen, dan pak je DIE hengel
// (hij is weg van zijn steun). Stop je met vissen, dan leg je hem neer waar je staat, naast je op de grond of de steiger, en daar blijft
// hij liggen, ook na herladen. Leg je hem neer vlak bij zijn eigen steun (binnen 1,5 m), dan zet je hem terug in de steun.
import { V, afstandXZ } from "./wiskunde.js";

const BEWAAR = "peppie-hengels", PAK = 2.2, TERUG = 1.5;

/** groen = W.groen, gras = W.grasHengels, W = de wereld (vloer, bundel). */
export function maakLoseHengels({ groen, gras, W, meld = null }) {
  // elke hengel: id, r (het record uit de module), rek() = de plek van de steun, terug() = weer in de steun, weg(aan), leg(plek)
  const lijst = [];
  for (const [i, r] of (groen?.hengels ?? []).entries()) lijst.push({ id: "groen" + i, r, rek: () => r.voet,
    weg(aan) { r.weg = aan; if (aan) { if (r.uit) { r.melder.stop(); r.uit = false; } r.lijn.visible = false; r.plek = null; } },   // de lijn naar de boei gaat mee: binnen
    leg(plek) { r.weg = false; r.plek = plek; },
    terug() { r.weg = false; r.plek = null; } });
  for (const [i, r] of (gras?.hengels ?? []).entries()) lijst.push({ id: "gras" + i, r, rek: () => r.kolf,
    weg(aan) { r.weg = aan; if (aan) { r.piep.stop?.(); r.h.g.visible = false; r.lijn.visible = false; } },
    leg(plek) { r.weg = false; r.plek = plek; r.h.g.visible = true; r.h.buig(0.02); r.h.leg(plek.kolf, plek.richting); r.lijn.visible = false; },
    terug() { r.weg = false; r.plek = null; r.h.g.visible = true; r.top.copy(r.h.leg(r.kolf, r.richting)); r.lijn.visible = true; r.vuil = true; } });
  const waar = (e) => e.r.plek ? e.r.plek.kolf : e.rek();
  const los = (e) => { W.bundel?.los?.(e.r.h.g); };   // uit de bundel (src/bundel.js) voordat hij beweegt of verdwijnt
  let inHand = null;

  function bewaar() { const b = {}; for (const e of lijst) if (e.r.plek) { const { kolf: k, richting: d } = e.r.plek; b[e.id] = [k.x, k.y, k.z, d.x, d.y, d.z].map((v) => +v.toFixed(3)); }
    try { localStorage.setItem(BEWAAR, JSON.stringify(b)); } catch {} }
  try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "{}"); for (const e of lijst) { const a = b[e.id]; if (a) { los(e); e.leg({ kolf: V(a[0], a[1], a[2]), richting: V(a[3], a[4], a[5]) }); } } } catch {}

  return {
    lijst,
    /** De hengel die je nu vasthoudt (of null). */
    get inHand() { return inHand; },
    /** De dichtstbijzijnde hengel die je kunt pakken (binnen 2,2 m), of null. */
    bij(p) { let beste = null, bd = PAK; for (const e of lijst) { if (e.r.weg) continue; const d = afstandXZ(waar(e), p); if (d < bd) { bd = d; beste = e; } } return beste; },
    /** Pak deze hengel: hij gaat van zijn steun (of van de grond) in je handen. */
    pak(e) { los(e); e.weg(true); inHand = e; meld?.(e.id, [-1]); },   // samen spelen: bij de anderen is hij ook weg
    /** Leg de hengel die je vasthoudt neer: p = waar je staat, yaw = waar je heen kijkt. Bij zijn eigen steun: terug erin. */
    legNeer(p, yaw) { const e = inHand; if (!e) return null; inHand = null;
      if (afstandXZ(e.rek(), p) < TERUG) { e.terug(); bewaar(); meld?.(e.id, [0]); return "steun"; }
      // naast je (links), met de kolf iets achter je en de top van je af (in je kijkrichting); de molen hangt eronder en staat op de vloer
      const f = V(Math.sin(yaw), 0, Math.cos(yaw)), links = V(f.z, 0, -f.x), kolf = p.clone().addScaledVector(links, 0.45).addScaledVector(f, -0.8);
      const top = kolf.clone().addScaledVector(f, 3), y0 = W.vloer(kolf.x, kolf.z), y1 = W.vloer(top.x, top.z);
      kolf.y = y0 + 0.11; const richting = V(f.x * 3, Math.max(-0.4, Math.min(0.4, (Number.isFinite(y1) ? y1 : y0) - y0)), f.z * 3).normalize();
      e.leg({ kolf, richting }); bewaar(); meld?.(e.id, [kolf.x, kolf.y, kolf.z, richting.x, richting.y, richting.z]); return "neer"; },
    /** Samen spelen: een ander pakte deze hengel ([-1]; bij binnenkomen telt dat als: in de steun), zette hem terug in de steun ([0]) of legde hem neer ([kolf, richting]). */
    vanAnder(id, w, live = true) { const e = lijst.find((x) => x.id === id); if (!e || e === inHand || !Array.isArray(w)) return false; los(e);
      if (w.length === 6) e.leg({ kolf: V(w[0], w[1], w[2]), richting: V(w[3], w[4], w[5]) }); else if (w[0] === -1 && live) e.weg(true); else e.terug();   /* bij binnenkomen (welkom) telt "in iemands handen" niet: wie toen speelde, is misschien al weg */ bewaar(); return true; },
    /** (tests) alles terug op de steunen */
    __terug() { inHand = null; for (const e of lijst) { los(e); e.terug(); } try { localStorage.removeItem(BEWAAR); } catch {} },
  };
}
