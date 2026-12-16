// Vloeiend zwemmen van de vissen in de Lot (Bob 16-12: "echte vloeiende meervallen"). Zonder three.js, zodat het spel (src/vissen.js)
// en de vergelijking met Bobs LiveScope-opnames (tools/scopevis.cjs) precies hetzelfde zwemmen gebruiken.
//
// Een vis stuurt zoals een echte vis: hij zwemt altijd in de richting van zijn kop, draait in een boog (begrensde draaisnelheid, en die
// draaisnelheid verandert zelf ook geleidelijk), versnelt en remt geleidelijk, glijdt af en toe uit, en schiet heel soms even vooruit.
// Diepte: rustig stijgen en zakken, met een beperkte snelheid; de kop wijst mee (v.helling, voor de echo op de livescope).
// Nieuwe doelen liggen voor hem uit (een bocht van hooguit ± 70°), niet ergens achter hem: zo geen plotselinge omkeer.
//
// De getallen komen uit Bobs opnames (zie /root/wt/livescope-analyse.md): een meerval rond 1 m bij het aas (ref/livescope-echt.mp4)
// zwom in het beeldvlak gemiddeld 0,13 m/s (90 % onder 0,35 m/s, uitschieters tot 0,6 m/s), versnelde zelden harder dan 0,8 m/s²,
// draaide meestal 15–50°/s, en ging met hooguit ± 0,2 m/s omhoog of omlaag.

/** Per soort: kruissnelheid [laag, hoog] in m/s (meerval: per meter lengte iets sneller), piek bij een uitschieter, hoogste draaisnelheid (rad/s),
 *  hoe snel de draaisnelheid mag veranderen (rad/s²), versnellen en remmen (m/s²), stijgen/zakken (m/s). */
export const ZWEM = {
  Meerval: { kruis: [0.1, 0.26], piek: 0.6, draai: 0.9, draaiV: 1.6, versn: 0.35, rem: 0.6, op: 0.18 },
  // de andere vissen: op de livescope alleen vage vlekjes (Bob 16-12); zelfde manier van zwemmen, iets vlotter (ref/livescope-muur.mp4)
  anders: { kruis: [0.14, 0.4], piek: 0.9, draai: 3.5, draaiV: 8.0, versn: 0.9, rem: 1.2, op: 0.3 },
};
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const kort = (d) => Math.atan2(Math.sin(d), Math.cos(d));

/**
 * Eén stap voor vis v (x, z, d, h, tx, tz; optioneel lok = doeldiepte, doelD = gewone doeldiepte, hang = blijf rond het doel hangen).
 * o = { bodem(x, z), rnd (0..1, standaard Math.random), sneller (factor) }. Zet v.sp, v.w (draaisnelheid), v.vd, v.helling, v.draai.
 */
export function zwem(v, dt, o) {
  if (!(dt > 0)) return; const Z = ZWEM[v.soort] ?? ZWEM.anders, rnd = o.rnd ?? Math.random;
  if (v.sp == null) { v.sp = Z.kruis[0] + (Z.kruis[1] - Z.kruis[0]) * rnd(); v.w = 0; v.vd = 0; v.helling = 0; v.glij = rnd() * 6; v.fase = rnd() * 6.28; }
  const dx = v.tx - v.x, dz = v.tz - v.z, afst = Math.hypot(dx, dz);
  // de gewenste snelheid: kruisen met een trage golf (glijden en weer aanzetten), afremmen vlak bij een doel waar hij moet blijven, af en toe een uitschieter
  v.fase += dt * (0.25 + 0.1 * Math.sin(v.glij));
  let doelSp = (Z.kruis[0] + (Z.kruis[1] - Z.kruis[0]) * (0.5 + 0.5 * Math.sin(v.fase))) * (o.sneller ?? 1) * (v.soort === "Meerval" ? 0.8 + 0.2 * Math.min(2, v.lengte ?? 1) : 1);
  if (v.haast) doelSp = Math.max(doelSp, v.haast);
  if (v.hang) doelSp = Math.min(doelSp, 0.05 + afst * 0.35);
  if (v.uitschieter > 0) { v.uitschieter -= dt; doelSp = Z.piek; } else if (rnd() < dt / 30) v.uitschieter = 0.8 + rnd() * 1.4;
  const a = doelSp > v.sp ? Z.versn : Z.rem; v.sp += klem(doelSp - v.sp, -a * dt, a * dt);
  // draaien: naar het doel, in een boog; de draaisnelheid zelf verandert geleidelijk (geen schokjes)
  const dh = afst > 0.05 ? kort(Math.atan2(dx, dz) - v.h) : 0, wMax = Z.draai * (0.4 + 0.6 * Math.min(1, v.sp / 0.2 + 0.3));
  const wDoel = klem(dh * 1.6, -wMax, wMax); v.w += klem(wDoel - v.w, -Z.draaiV * dt, Z.draaiV * dt); v.h = kort(v.h + v.w * dt);
  v.draai = v.w;
  // vooruit, altijd in de richting van de kop; te ondiep voor hem: niet verder, en het doel terug naar zijn eigen plek
  const nx = v.x + Math.sin(v.h) * v.sp * dt, nz = v.z + Math.cos(v.h) * v.sp * dt;
  if (o.bodem(nx + Math.sin(v.h) * 0.8, nz + Math.cos(v.h) * 0.8) > 0.8) { v.x = nx; v.z = nz; } else { v.sp *= 0.9; v.tx = v.x0 ?? v.x; v.tz = v.z0 ?? v.z; }
  // diepte: rustig naar de doeldiepte, met beperkte stijg- en zaksnelheid; de kop wijst mee
  // zonder doeldiepte van het aas zwerft hij ook rustig op en neer (op de opname 80 % tussen −0,09 en +0,14 m/s)
  const dd = (v.lok ?? (v.doelD != null ? v.doelD + Math.sin(v.fase * 0.55 + v.glij) * 0.45 : v.d)) - v.d, vdDoel = klem(dd * 0.6, -Z.op, Z.op); v.vd += klem(vdDoel - v.vd, -0.3 * dt, 0.3 * dt); v.d += v.vd * dt;
  if (o.bodem(v.x, v.z) - 0.15 < v.d) { v.d = o.bodem(v.x, v.z) - 0.15; v.vd = Math.min(0, v.vd); }
  if (v.d < 0.25) { v.d = 0.25; v.vd = Math.max(0, v.vd); }
  v.helling = Math.atan2(v.vd, Math.max(0.06, v.sp));
}

/** Kies een nieuw zwerfdoel voor uit: hooguit ± 70° van de kop, 3–8 m verder, binnen `straal` van zijn plek (x0, z0); daarbuiten terug naar huis. */
export function zwerfDoel(v, rnd = Math.random) {
  // een meerval zwerft in lange bochten; kleine vis schiet korter heen en weer (op de nachtopname draaien die mediaan 40°/s)
  const thuis = Math.hypot(v.x - (v.x0 ?? v.x), v.z - (v.z0 ?? v.z)), r = v.soort === "Meerval" ? 3 + rnd() * 5 : 0.6 + rnd() * 1.8;
  let a = v.h + (rnd() - 0.5) * (v.soort === "Meerval" ? 2.4 : 3.6);
  if (thuis > (v.straal ?? 8)) a = Math.atan2((v.x0 ?? v.x) - v.x, (v.z0 ?? v.z) - v.z) + (rnd() - 0.5) * 0.8;
  v.tx = v.x + Math.sin(a) * r; v.tz = v.z + Math.cos(a) * r;
}
