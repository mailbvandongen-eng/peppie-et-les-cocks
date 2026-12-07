// Bewegingen voor de greepbank: zo doet het spel het nu (src/spullen.js, src/main.js, src/leven.js, src/fysica.js).
// Een beweging = { duur, clip, snelheid, modus, stap(c, t) }. c = { m (maakMens), g (groep van het personage), item, extra, hoog }.
// stap() zet het voorwerp neer (modus "wereld") en/of geeft de elleboogrichting terug; houd() uit grepen.js doet daarna de handen.
import * as THREE from "three";
import { V, klem, glad, afstandXZ } from "../../src/wiskunde.js";
import { houd, palmWereld, VINGERS, vingerPunten, palmPunten } from "./grepen.js";
import { polsHoeken, armStand, GRENS } from "./toets.js";
import { lijfVorm, oppervlak } from "./lijf.js";
import { botsVorm, afstand } from "./auto.js";
import { HOUDING, mengHouding, legInHand, elleboogHengel, drilHouding } from "../../src/hengel.js";
import { zetVis } from "../../src/grepen.js";

// ---- een vis vasthouden (2-12): dezelfde zetVis als het spel (src/grepen.js); de houdingen uit assets/grepen.json "vissen" ----
let VISHOUD = null; fetch("../assets/grepen.json", { cache: "no-store" }).then((r) => r.json()).then((d) => { VISHOUD = d.vissen?.houdingen ?? null; }).catch(() => {});
/** handeling = "voor je borst" | "lippen" (horizontaal, twee handen) | "aan de bek" (hangend aan de duim in de bek). */
export const visVast = (handeling) => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c) { const hz = VISHOUD?.[handeling] ?? { soort: handeling === "aan de bek" ? "hangend" : "horizontaal" }, r = rechts(c), f = voor(c);
    zetVis(c.m, c.item, null, handeling, hz, { grepen: c.grepen ?? [] });
    return hz.soort === "hangend" ? { R: V(0, -1, 0).addScaledVector(r, 0.6).addScaledVector(f, -0.2), L: V(0, -1, 0).addScaledVector(r, -0.6).addScaledVector(f, -0.2) }
      : { R: V(0, -1, 0).addScaledVector(r, 0.35).addScaledVector(f, -0.3), L: V(0, -1, 0).addScaledVector(r, -0.35).addScaledVector(f, -0.3) }; } });

const voor = (c) => V(Math.sin(c.g.rotation.y), 0, Math.cos(c.g.rotation.y));
const rechts = (c) => V(-Math.cos(c.g.rotation.y), 0, Math.sin(c.g.rotation.y));
const pad = (t, l) => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const [t0, a] = l[i - 1], [t1, b] = l[i]; return a.clone().lerp(b, glad((t - t0) / Math.max(1e-6, t1 - t0))); } return l[l.length - 1][1].clone(); };
const zetItem = (c, p, rx = 0, rz = 0) => { c.item.position.copy(p); c.item.rotation.set(rx, c.g.rotation.y, rz, "YXZ"); c.item.updateMatrixWorld(true); };

/** In de hand, zoals de schep: de hand hangt zoals de beweging hem laat, het voorwerp zit in de hand (pakSchep). */
export const inHand = (clip = "staan") => ({ duur: 2.5, clip, modus: "hand", stap() {} });

/** Voeren (src/spullen.js + main.js): de bovenhandse worp (OverhandThrow, 1,3x), na 0,42 s vliegen de pellets. */
export const voeren = () => ({ duur: 1.6, clip: "gooien", snelheid: 1.3, eenmalig: true, modus: "hand",
  stap(c, t) {
    // de pellets: 24 bolletjes uit het midden van de schep, zoals gooi() in spullen.js (vaste toevalsgetallen, zodat schuiven klopt)
    const pel = c.extra.pellets; if (!pel) return;
    if (t < 0.42) { pel.visible = false; c.extra.los = null; return; }
    if (!c.extra.los) { const mid = c.item.getObjectByName("schep-midden"); c.extra.los = (mid ?? c.item).getWorldPosition(V()); }
    pel.visible = true; const f = voor(c), dt = t - 0.42, o = new THREE.Object3D();
    for (let i = 0; i < pel.count; i++) { const r = (k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
      const v = f.clone().multiplyScalar(4.5 + 3 * r(1)).add(V(-0.8 + 1.6 * r(2), 2.2 + 1.4 * r(3), -0.8 + 1.6 * r(4)));
      o.position.copy(c.extra.los).add(V(-0.04 + 0.08 * r(5), 0, -0.04 + 0.08 * r(6))).addScaledVector(v, dt); o.position.y -= 4.9 * dt * dt; o.updateMatrix(); pel.setMatrixAt(i, o.matrix); }
    pel.instanceMatrix.needsUpdate = true;
  } });

/** De romp van dit personage (alles behalve de armen) als botsvorm, zoals de beweging hem nu zet (ook een rustbeweging wiegt een
 *  paar cm): opnieuw gemaakt als de beweging 0,1 s verder is, het personage verplaatst is of zijn rug anders gebogen is. */
const rompVan = (c) => { const q = c.m.object.getObjectByName("DEF-spine003")?.quaternion, sl = `${c.m.huidig}|${(c.m.actie?.time ?? 0).toFixed(1)}|${c.g.position.x.toFixed(2)}|${c.g.position.y.toFixed(2)}|${c.g.rotation.y.toFixed(2)}|${q ? q.x.toFixed(2) + q.w.toFixed(2) : ""}`; if (c.extra.romp?.sl !== sl) c.extra.romp = { sl, L: lijfVorm(c.m, { armen: false }) }; return c.extra.romp.L; };
/** Hoeveel ruimte komt het voorwerp tekort t.o.v. lijfvorm L (m, opgeteld over de punten; 0 = overal vrij met marge)? */
const tekortRuimte = (c, L, punten, marge = 0.025) => { const M = c.item.matrixWorld, p = V(), ruim = (tekortRuimte.b ??= new THREE.Box3()).copy(L.box).expandByScalar(0.05); let te = 0;
  for (const q of punten) { p.copy(q.p).applyMatrix4(M); if (!ruim.containsPoint(p)) continue; const d = L.afstand(p).d; if (d < 0.22 && L.binnen(p)) te += 0.06 + q.r; else te += Math.max(0, q.r + marge - d); } return te; };
/** Punten van het voorwerp (eigen assen) om tegen het lijf te meten: een greep uit de hoekpunten van zijn stukken (± 300 per stuk). */
const itemPunten = (c, sleutel, filter = () => true) => ((c.extra.punten ??= {})[sleutel] ??= (() => {
  const it = c.item; it.updateMatrixWorld(true); const inv = it.matrixWorld.clone().invert(), l = [], v = V();
  it.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; for (let x = o; x && x !== it; x = x.parent) if (x.name === "palm-proxy" || x.userData?.hulp || x.visible === false) return;
    const P = o.geometry.attributes.position, stap = Math.max(1, Math.floor(P.count / 300)); for (let i = 0; i < P.count; i += stap) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (filter(v)) l.push({ p: v.clone(), r: 0 }); } });
  return l; })());
/** Punten OP het oppervlak van het voorwerp (eigen assen), hooguit 1,5 cm uit elkaar: een krat heeft grote vlakken met alleen
 *  hoekpunten aan de randen, daar steekt een buik zo tussendoor. */
const itemVlak = (c) => ((c.extra.punten ??= {}).vlak ??= (() => { c.item.updateMatrixWorld(true); const inv = c.item.matrixWorld.clone().invert(); return oppervlak(botsVorm(c.item), 0.03, 1200).map((p) => ({ p: p.clone().applyMatrix4(inv), r: 0 })); })());
/** Hoe diep (m) steekt het voorwerp zoals het nu staat in lijfvorm L (0 = nergens)? */
const diepInLijf = (c, L, punten) => { const M = c.item.matrixWorld, p = V(); let diep = 0; for (const q of punten) { p.copy(q.p).applyMatrix4(M); if (L.box.containsPoint(p) && L.binnen(p)) diep = Math.max(diep, L.afstand(p).d); } return diep; };

/** De handen op het voorwerp zoals het nu staat: straf = wat niet kan (arm te kort, pols of elleboog over de grens, hand in het
 *  lijf), last = hoe ver de polsen uit hun ruststand staan. Zet de armen (houd), dus alleen vóór de echte houd() van dit beeld. */
const handenOp = (c, buig, L) => {
  if (!c.grepen?.length || !c.H) return { straf: 0, last: 0 };
  const res = houd(c.H, c.item, null, null, { modus: "wereld", grepen: c.grepen, buig, trek: false, volg: false }), over = (x, lo, hi) => Math.max(0, lo + 4 - x, x - (hi - 4)); let straf = 0, last = 0;
  for (const g of res.grepen) { const k = g.hand, p = polsHoeken(c.H, k), ar = armStand(c.H, k, res.doel[k]);
    straf += (res.buiten[k] ? 1 : 0) + (over(p.buig, -GRENS.polsStrek, GRENS.polsBuig) + over(p.zij, -GRENS.polsPink, GRENS.polsDuim) + over(p.draai ?? 0, GRENS.polsDraai[0], GRENS.polsDraai[1])) / 10 + Math.max(0, ar.bereik - 0.975) * 40 + Math.max(0, ar.elleboog - (GRENS.elleboog - 6)) / 10;
    const pw = palmWereld(c.H, k).p; if (L.binnen(pw)) straf += 1; else straf += Math.max(0, 0.03 - L.afstand(pw).d) * 20;
    last += Math.abs(p.zij + 5) / 40 + Math.abs(p.buig + 12) / 70 + Math.max(0, Math.abs(p.draai ?? 0) - 45) / 60 + Math.max(0, ar.bereik - 0.9) * 3; }
  return { straf, last };
};
/** Hoe diep (m) zit een hand van de grepen in lijfvorm L (romp, hoofd, benen), met het voorwerp zoals het nu staat? Zet de armen
 *  (houd), dus alleen vóór de echte houd() van dit beeld. Voor handelingen die het voorwerp vlak bij het lijf brengen. */
const handInLijf = (c, buig, L) => {
  if (!c.grepen?.length || !c.H) return 0;
  const res = houd(c.H, c.item, null, null, { modus: "wereld", grepen: c.grepen, buig, trek: false, volg: false }); c.m.object.updateMatrixWorld(true); let diep = 0;
  for (const g of res.grepen) for (const q of [...VINGERS.flatMap((f) => vingerPunten(c.H, g.hand, f)), ...palmPunten(c.H, g.hand)]) if (L.box.containsPoint(q.p) && L.binnen(q.p)) diep = Math.max(diep, L.afstand(q.p).d);
  return diep;
};
/** De meervalhengel vasthouden zoals bellyHengel() in main.js: kolf tegen de buik, reelhand op de reel, de andere op de voorgreep. */
const hengelOp = (c, hoek, bocht) => {
  // de kolf tegen de buik: op de huid van dit personage (Wims buik steekt verder uit), niet op een vaste afstand van zijn ruggengraat
  const m = c.m, f = voor(c), links = V(f.z, 0, -f.x), by = m.plek("DEF-spine001").y + 0.1 * (c.g.children[0]?.scale.y ?? 1), lv = lijfVoor(c, by, 0);
  const buik = lv > -0.5 ? c.g.position.clone().addScaledVector(f, lv + 0.004).setY(by) : m.plek("DEF-spine001").clone().addScaledVector(f, 0.02).add(V(0, 0.1, 0));
  const k = c.spiegel ? "L" : "R", ander = k === "R" ? "L" : "R", zijk = k === "R" ? -1 : 1, h = c.extra.hengel, naarAnder = links.clone().multiplyScalar(k === "R" ? 1 : -1); h.buig(bocht);
  // De hengel mag nergens door het lijf (R4). De kolf rust óp de buik (hooguit 3 mm indrukken); staat de hengel steil
  // (inwerpen), dan zou hij langs borst en kin schuren en zit de reel in het gezicht; zit het personage (bellyboat), dan liggen
  // de dijen in de weg. De kolf komt dan los van de buik: zo weinig mogelijk naar voren (en zo nodig omhoog) tot het eind van
  // de kolf nergens meer dan 3 mm in het lijf steekt en de rest van hengel en reel overal ≥ 1,5 cm vrij is.
  const L = rompVan(c), pt = itemPunten(c, "tot130", (p) => p.z < 1.3), ruim = L.box.clone().expandByScalar(0.03), wp = V();
  const klem_ = () => { const M = c.item.matrixWorld; let te = 0; for (const q of pt) { wp.copy(q.p).applyMatrix4(M); if (!ruim.containsPoint(wp)) continue; const d = L.afstand(wp).d, erin = d < 0.22 && L.binnen(wp); if (q.p.z < 0.08) { if (erin && d > 0.003) te += d; } else te += erin ? 0.06 : Math.max(0, 0.015 - d); } return te; };
  const grof = []; for (const w of [0, 0.04, 0.08, 0.12, 0.16]) for (let v = 0; v <= 0.3601; v += 0.03) grof.push([v, w]); grof.sort((x, y) => x[0] + 2 * x[1] - y[0] - 2 * y[1]);
  const buig = { [k]: V(0, -1, 0).addScaledVector(links, zijk * 0.7), [ander]: V(0, -1, 0).addScaledVector(links, -zijk * 0.7) };
  const leg = (gier) => { const d = f.clone().multiplyScalar(Math.cos(gier)).addScaledVector(naarAnder, Math.sin(gier)).multiplyScalar(Math.cos(hoek)).setY(Math.sin(hoek)), op = (v, w) => { h.leg(buik.clone().addScaledVector(f, v).add(V(0, w, 0)), d); return klem_(); };
    let [v, w] = grof.find(([v, w]) => op(v, w) <= 0) ?? [0.36, 0.16];
    for (let x = Math.max(0, v - 0.025); x < v - 1e-6; x += 0.005) if (op(x, w) <= 0) { v = x; break; }   // tot tegen de huid, niet 3 cm ervoor
    op(v, w); };
  // kan een hand er niet bij of staat een pols over zijn grens, dan de hengel naar de kant van de voorste hand draaien
  let beste = null;
  for (let gier = 0; gier <= 1.21; gier += 0.15) { leg(gier); if (!c.grepen?.length) break;
    const te = Math.max(...c.grepen.map((g) => tekort(c, g))), kost = Math.max(0, te + 0.025) * 20 + handenOp(c, buig, L).straf; if (!beste || kost < beste.kost - 1e-6) beste = { gier, kost }; if (kost <= 0) break; }
  if (beste) leg(beste.gier);
  return buig;
};

// De meervalhengel gebruik je in het spel alleen in de bellyboat (stapBelly in src/main.js): zittend, de boot eronder (regel R12).
export const hengelVast = () => ({ duur: 2.5, clip: "zitten", boot: true, modus: "wereld", trek: false, volg: false, stap: (c) => hengelOp(c, 0.1 + 0.25 * 0.75, 0.05) });
/** Inwerpen zoals stapKant() fase "worp": de hengel van steil omhoog naar voren en terug (0,9 s), daarna even stil. */
export const inwerpen = () => ({ duur: 1.6, clip: "zitten", boot: true, sleutel: [0.45, 0.9], modus: "wereld", trek: false, volg: false, stap: (c, t) => { const f = Math.min(1, t / 0.9); return hengelOp(c, 1.2 - Math.sin(f * Math.PI) * 0.7, 0.05); } });

/**
 * Hoe ver (m, langs voor) steekt het lijf van dit personage uit vóór zijn oorsprong, op hoogte y en zij (m naar rechts)?
 * Met een straal op de huid zoals hij nu staat (three rekent de botten mee). Voor een dikke buik (Wim): dan moet de onderarm
 * verder naar voren, anders gaat hij door het shirt. Per beweging, hoogte en zij één keer gemeten.
 */
const lijfVoor = (c, y, zij = 0) => {
  const f = voor(c), sl = `${c.m.huidig}|${(y - c.g.position.y).toFixed(2)}|${zij.toFixed(2)}`, m = (c.extra.lijf ??= {});
  if (m[sl] !== undefined) return m[sl];
  // op de huid zoals de beweging hem NU zet (lijf.js rekent elk punt met zijn botten uit; een straal van three op een
  // SkinnedMesh gebruikt een omhullende bol van een eerdere houding en mist dan soms het hele lijf), zonder de armen
  const o = c.g.position.clone().addScaledVector(rechts(c), zij).addScaledVector(f, 0.8).setY(y), h = rompVan(c).straal(o, o.clone().addScaledVector(f, -1.6))[0];
  return (m[sl] = h ? 0.8 - h.t + o.clone().sub(c.g.position).dot(f) - 0.8 : -1);
};
/** Een rustpunt van de hand vóór de heup zo ver naar voren dat de onderarm vóór de buik langs gaat (niet erdoor). */
const vrijVanBuik = (c, p, zij = 0.12) => {
  const f = voor(c), z = p.clone().sub(c.g.position).dot(f);
  let lijf = -1; for (const dy of [0.05, 0.12]) for (const dz of [zij, zij + 0.05]) lijf = Math.max(lijf, lijfVoor(c, p.y + dy, dz));
  const te = lijf + 0.075 - z; if (te > 0) p.addScaledVector(f, te * 0.4).addScaledVector(rechts(c), te * 0.8).add(V(0, te * 0.3, 0));
  return p;
};
/** Drank (src/leven.js): in de rechterhand vóór het lijf; een slok (3 s) of proosten (3,8 s, eerst heffen). */
const rust = (c) => heupPalm(c);
/** De elleboog (wereld) als de pols van hand k op punt pols staat (dezelfde som als m.arm in src/mensen.js). */
const elleboogBij = (c, k, pols, buig) => {
  const h = c.H[k], hs = h.hb.getWorldScale(V()).x, la = h.la * hs, lb = h.lb * hs, a = h.arm.A.getWorldPosition(V()), naar = pols.clone().sub(a);
  const d = klem(naar.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3), n = naar.normalize(), p = buig.clone().addScaledVector(n, -buig.dot(n)).normalize();
  const hoek = Math.acos(klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));
  return a.addScaledVector(n, la * Math.cos(hoek)).addScaledVector(p, la * Math.sin(hoek));
};
/**
 * Zet een ROND voorwerp (blik, fles, glas: om zijn eigen y-as overal gelijk) zo dat punt anker (eigen assen) op wereldpunt doel
 * ligt, gekanteld (rx, rz), en draai het om zijn eigen as tot de pols van de hand die het vasthoudt recht staat: de vingers in
 * het verlengde van de onderarm (alleen het knikken naar duim of pink blijft over; dat hangt af van hoe scheef de onderarm op het
 * voorwerp staat). strek = hoeveel de pols naar achteren staat (rad; ± 0,2 is de gewone stand van een hand die iets omvat).
 */
const zetRecht = (c, g, anker, doel, rx = 0, rz = 0, buig = null, strek = 0.2) => {
  const h = c.H?.[g?.hand]; let psi = 0; const it = c.item, s = it.getWorldScale(V()).x;
  for (let i = 0; i < 3; i++) {
    it.rotation.set(rx, c.g.rotation.y, rz, "YXZ"); it.rotateY(psi); it.position.copy(doel).sub(anker.clone().multiplyScalar(s).applyQuaternion(it.quaternion)); it.updateMatrixWorld(true);
    if (!h || i === 2) break;
    const qT = it.quaternion.clone().multiply(new THREE.Quaternion().fromArray(g.palm.quat)), pT = V().fromArray(g.palm.pos).applyMatrix4(it.matrixWorld);
    const qH = qT.clone().multiply(h.ql.clone().invert()), pols = pT.sub(h.pl.clone().multiplyScalar(h.hb.getWorldScale(V()).x).applyQuaternion(qH));
    const zij = g.hand === "R" ? rechts(c) : rechts(c).negate(), e = elleboogBij(c, g.hand, pols, buig ?? V(0, -1, 0).addScaledVector(zij, 0.6));
    const as = V(0, 1, 0).applyQuaternion(it.quaternion), u = pols.sub(e).normalize(), yp = V(0, 1, 0).applyQuaternion(qT);
    u.addScaledVector(as, -u.dot(as)); yp.addScaledVector(as, -yp.dot(as)); if (u.length() < 0.15 || yp.length() < 0.15) break;   // de onderarm staat (bijna) langs de as: dan helpt draaien niet
    // de vingers iets voorbij de onderarm, naar de rug van de hand toe (strek): om de as die naar de wijsvinger wijst
    const xp = V(1, 0, 0).applyQuaternion(qT), teken = Math.sign(xp.dot(as)) || 1;
    psi += Math.atan2(V().crossVectors(yp, u).dot(as), yp.dot(u)) - strek * teken;
  }
};
export const drankVast = () => voorHeup({ rond: true });
export const slok = (proost) => slokOpening(proost, 1.1, { rond: true });

/**
 * Proosten: de hand omhoog en naar voren, op ± schouderhoogte vóór de schouder aan de kant van de hand, de elleboog ± 35° gebogen
 * (niet gestrekt, niet voor het gezicht langs). Geeft waar de handpalm dan zit; de afstand komt uit de armlengte van dit personage.
 */
const proostPalm = (c, k = "R") => {
  const h = c.H?.[k], sch = c.m.plek(k === "R" ? "DEF-upper_armR" : "DEF-upper_armL"), zij = k === "R" ? rechts(c) : rechts(c).negate();
  const hs = h ? h.hb.getWorldScale(V()).x : 1, la = h?.la ?? 0.274, lb = h?.lb ?? 0.273, pl = h ? h.pl.length() * hs : 0.06;
  const pols = Math.sqrt(la * la + lb * lb + 2 * la * lb * Math.cos(0.61)) * hs;   // schouder–pols bij 35° gebogen elleboog
  return sch.addScaledVector(voor(c).addScaledVector(zij, 0.25).add(V(0, 0.18, 0)).normalize(), pols + pl * 0.85);
};
/** Iets met twee handen voor je dragen (src/fysica.js + main.js): vóór je buik, een hand aan elke kant. De lange kant dwars voor
 *  het lichaam (de grepen zitten aan de korte kanten), dus een voorwerp dat langs z lang is, draait een kwartslag.
 *  Met grepen: het voorwerp zo dat de handen hangen waar gestrekte armen (licht gebogen) uitkomen, het voorwerp vlak voor de
 *  dijen (zoals je een vol krat draagt); hoog = hoe ver de handen omhoog komen (0 = hangende armen, 1 = voor de borst). */
const tweeHanden = (c, hoog = 0, dz = 0) => {
  const f = voor(c), half = c.half ?? V(0.1, 0.1, 0.1), gs = (c.grepen ?? []).filter((g) => g.hand === "R" || g.hand === "L");
  // Hoe het voorwerp draait, bepalen de grepen: de lijn van de rechter- naar de linkerhand komt dwars voor het lichaam (in kwartslagen).
  // Zonder twee grepen: de lange kant dwars.
  const gR = gs.find((g) => g.hand === "R"), gL = gs.find((g) => g.hand === "L"), dRL = gR && gL ? V().fromArray(gL.palm.pos).sub(V().fromArray(gR.palm.pos)) : null;
  const kwart = dRL && Math.hypot(dRL.x, dRL.z) > 0.02 ? Math.round(Math.atan2(dRL.z, dRL.x) / (Math.PI / 2)) : half.z > half.x * 1.05 ? 1 : 0, dwars = Math.abs(kwart) % 2 === 1, diep = dwars ? half.x : half.z;
  const r = rechts(c), buig = { R: V(0, -1, 0).addScaledVector(r, 0.6).addScaledVector(f, -0.2), L: V(0, -1, 0).addScaledVector(r, -0.6).addScaledVector(f, -0.2) };
  if (gs.length < 2) {
    const p = c.g.position.clone().addScaledVector(f, 0.3 + diep).setY(c.g.position.y + 0.95 - 2 * half.y * 0.6);
    zetItem(c, p); if (dwars) { c.item.rotation.y += Math.PI / 2; c.item.updateMatrixWorld(true); } return buig;
  }
  // Het lijf staat in de rustbeweging niet recht (één schouder naar voren, één been voor): het voorwerp komt recht vóór de
  // BORST (dwars op de lijn tussen de schouders), dan hangen beide armen even ver.
  const sR = c.m.plek("DEF-upper_armR"), sL = c.m.plek("DEF-upper_armL"), r2 = sR.clone().sub(sL).setY(0).normalize(), f2 = V(0, 1, 0).cross(r2).normalize(), gier = Math.atan2(f2.x, f2.z);
  c.item.position.copy(c.g.position); c.item.rotation.set(0, gier + kwart * Math.PI / 2, 0); c.item.updateMatrixWorld(true);
  // het midden van de handpalmen (in de wereld, t.o.v. de oorsprong van het voorwerp)
  const s = c.item.getWorldScale(V()).x, mid = gs.reduce((a, g) => a.add(V().fromArray(g.palm.pos)), V()).multiplyScalar(s / gs.length).applyQuaternion(c.item.quaternion);
  const sch = sR.clone().add(sL).multiplyScalar(0.5), arm = sR.distanceTo(c.m.plek("DEF-forearmR")) + c.m.plek("DEF-forearmR").distanceTo(c.m.plek("DEF-handR")) + 0.06, o = sch.clone().setY(c.g.position.y);
  // Vóór het lijf: zo dichtbij als kan zonder dat het voorwerp of een hand door het lijf gaat (het mag tegen de dijen rusten,
  // gemeten op de huid van dit personage); bij elke afstand zo laag als de armen (licht gebogen) reiken, en omhoog tot ze er echt bij kunnen.
  const L = rompVan(c), pt = itemVlak(c);
  const zet = (vz, op = 0) => { const laag = sch.y - Math.sqrt(Math.max(0.01, (arm * 0.95) ** 2 - vz * vz)), y = laag + hoog * (sch.y - 0.12 - laag) + op;
    c.item.position.copy(o.clone().addScaledVector(f2, vz).setY(y).sub(mid)); c.item.updateMatrixWorld(true);
    for (let i = 0; i < 8; i++) { const te = Math.max(...gs.map((g) => tekort(c, g))); if (te < -0.012) break; c.item.position.y += te + 0.016; c.item.updateMatrixWorld(true); } };
  const sl = `twee|${c.m.huidig}|${hoog}|${dz}|${gs.map((g) => g.palm.pos.join(",")).join(";")}`, st = (c.extra.tweeStand ??= {});
  // (hoger houden met gebogen ellebogen brengt het dichterbij, maar dan knikken de polsen over hun grens: de handen staan rechtop in de handgaten)
  if (st[sl] === undefined) { let b = null; zoek: for (let vz = 0.1 + diep + dz; vz < 0.6 + diep; vz += 0.01) for (const op of [0]) { zet(vz, op); if (tekortRuimte(c, L, pt, 0.015) <= 0 && handInLijf(c, buig, L) <= 0.002) { b = [vz, op]; break zoek; } /* 1,5 cm vrij: in de rustbeweging komen de benen nog iets naar voren */ } st[sl] = b ?? [0.3 + diep, 0]; }
  zet(...st[sl]);
  return buig;
};
export const dragen = () => ({ duur: 2.5, clip: "staan", modus: "wereld", stap: (c) => tweeHanden(c, 0) });
/** Duwen (6-12, wachtrij nr. 24: het rijdende kledingrek): het voorwerp staat op de grond en rijdt voor je uit; beide handen om
 *  de twee staanders aan jouw kant (knopen greep-rechts en greep-links, in het bestand aan de -x-kant: het rek rijdt naar +x, dus
 *  de eigen x-as van het voorwerp komt langs je kijkrichting). Het voorwerp komt zo ver voor je dat de handen op de hoogte van de
 *  knopen liggen met de ellebogen gebogen (de handpalm ± 0,38 m vóór de schouders), de onderarmen naar voren, de
 *  ellebogen omlaag langs het lijf. clip "lopen": hetzelfde terwijl je loopt (het rek rijdt mee). */
export const duwen = (clip = "staan") => ({ duur: clip === "staan" ? 2.5 : (lusDuur[clip] ?? 1.3333), clip, modus: "wereld", trek: false, volg: false,
  stap(c) {
    const f = voor(c), r = rechts(c), it = c.item, gs = (c.grepen ?? []).filter((g) => g.hand === "R" || g.hand === "L");
    it.position.copy(c.g.position); it.rotation.set(0, c.g.rotation.y - Math.PI / 2, 0); it.updateMatrixWorld(true);
    const s = it.getWorldScale(V()).x, inv = it.matrixWorld.clone().invert();
    // het midden van de handen in de assen van het voorwerp: de handpalmen van de grepen, anders de twee knopen
    const knoop = (n) => it.getObjectByName(n)?.getWorldPosition(V()).applyMatrix4(inv);
    const mid = gs.length >= 2 ? gs.reduce((a, g) => a.add(V().fromArray(g.palm.pos)), V()).multiplyScalar(1 / gs.length)
      : (knoop("greep-rechts") && knoop("greep-links") ? knoop("greep-rechts").add(knoop("greep-links")).multiplyScalar(0.5) : V(-0.5, 1, 0));
    const sR = c.m.plek("DEF-upper_armR"), sL = c.m.plek("DEF-upper_armL"), sch = sR.clone().add(sL).multiplyScalar(0.5);
    const arm = sR.distanceTo(c.m.plek("DEF-forearmR")) + c.m.plek("DEF-forearmR").distanceTo(c.m.plek("DEF-handR")) + 0.06;
    // de handen ± 0,38 m vóór de schouders (de ellebogen ± 90-110° gebogen, de onderarmen naar voren); lopend 0,5 m (de armen verder
    // gestrekt: anders stapt de voorste voet op de voet van het rek); nooit verder dan 0,9 armlengte
    const dv = sch.y - (c.g.position.y + mid.y * s), d = Math.min(clip === "staan" ? 0.38 : 0.5, Math.sqrt(Math.max(0.04, (arm * 0.9) ** 2 - dv * dv)));
    // de handen recht vóór het midden tussen de schouders, op afstand d; de onderkant van het voorwerp op de grond
    const nu = mid.clone().multiplyScalar(s).applyQuaternion(it.quaternion).setY(0);
    const zet = (d) => { it.position.copy(sch.clone().setY(c.g.position.y).addScaledVector(f, d).sub(nu)).setY(c.g.position.y); it.updateMatrixWorld(true); };
    // en zo ver dat het rek (de voet onderaan, de wieltjes) 1,5 cm vrij blijft van de voeten en benen van dit personage; lopend onthoudt
    // het de grootste afstand van de beweging tot nu toe (het rek springt niet heen en weer)
    const L = rompVan(c), pt = itemVlak(c), sl = `duw|${c.m.huidig}|${clip}`, st = (c.extra.duwStand ??= {});
    let dd = Math.max(d, st[sl] ?? 0); zet(dd);
    while (dd < 0.7 && tekortRuimte(c, L, pt, 0.015) > 0) { dd += 0.01; zet(dd); }
    st[sl] = dd;
    return { R: V(0, -1, 0).addScaledVector(r, 0.35).addScaledVector(f, -0.35), L: V(0, -1, 0).addScaledVector(r, -0.35).addScaledVector(f, -0.35) };
  } });
/** Met twee handen vóór je borst (een krat hoog tegen je aan, de ellebogen gebogen).
 *  Zo draag je een krat dat je niet aan gestrekte armen wilt laten hangen: ertegenaan, de handen eronder (handpalmen omhoog,
 *  de onderarmen ± horizontaal naar voren, de polsen recht, de ellebogen ± 90° gebogen langs het lijf), de achterkant tegen de
 *  buik. (Niet aan de handgaten met horizontale onderarmen: dan staan de polsen 80–90° geknikt en hangt het krat los voor je.)
 *  Grepen: "onder-rechts"/"onder-links" (handpalm eronder). */
export const voorBorstTwee = () => ({ duur: 2.5, clip: "staan", modus: "wereld",
  stap(c) {
    const f = voor(c), r = rechts(c), half = c.half ?? V(0.1, 0.1, 0.1), dwars = half.z > half.x * 1.05;
    zetItem(c, c.g.position); if (dwars) { c.item.rotation.y += Math.PI / 2; c.item.updateMatrixWorld(true); }
    const gs = (c.grepen ?? []).filter((g) => g.hand === "R" || g.hand === "L"), buig = { R: V(0, -1, 0).addScaledVector(r, 0.25).addScaledVector(f, -0.35), L: V(0, -1, 0).addScaledVector(r, -0.25).addScaledVector(f, -0.35) };
    if (gs.length < 2) return buig;
    const mid = gs.reduce((a, g) => a.add(V().fromArray(g.palm.pos).applyMatrix4(c.item.matrixWorld)), V()).multiplyScalar(1 / gs.length);
    // de achterkant van het voorwerp (langs voor) en de onderkant
    const b = new THREE.Box3(); c.item.traverse((o) => { if (o.isMesh && !o.userData?.hulp && o.visible) b.expandByObject(o, true); });
    let ach = Infinity; for (let i = 0; i < 8; i++) { const p = V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); ach = Math.min(ach, p.sub(c.g.position).dot(f)); }
    const h = c.H?.R, hs = h ? h.hb.getWorldScale(V()).x : 1, la = (h?.la ?? 0.274) * hs;
    const sch = c.m.plek("DEF-upper_armR").add(c.m.plek("DEF-upper_armL")).multiplyScalar(0.5), yP = sch.y - la * 0.92;   // de handpalmen net onder de elleboog
    // de buik: het verst uitstekende stuk lijf over de hoogte van het voorwerp, midden voor
    let lijf = -1; for (let y = yP + 0.03; y < yP + 2 * half.y; y += 0.06) for (const z of [0, 0.08]) lijf = Math.max(lijf, lijfVoor(c, y, z));
    const dz = lijf + 0.015 - ach, dy = yP - mid.y;
    c.item.position.addScaledVector(f, dz).add(V(0, dy, 0)); c.item.updateMatrixWorld(true);
    return buig;
  } });
/** Rechtop in één hand vóór het lijf (de handpalm van de eerste greep waar je een drankje houdt: de onderarm bijna horizontaal).
 *  Voor alles wat rechtop moet blijven. rond: het voorwerp is rond (blik, fles) en draait om zijn as tot de pols recht staat. */
export const voorHeup = ({ rond = false } = {}) => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c) {
    const g = c.grepen?.[0]; if (!g) { zetItem(c, heupPalm(c)); return; }
    const k = g.hand, zij = k === "R" ? rechts(c) : rechts(c).negate(), hand = heupPalm(c, k), buig = V(0, -1, 0).addScaledVector(zij, 0.5).addScaledVector(voor(c), -0.3);
    if (rond) zetRecht(c, g, V().fromArray(g.palm.pos), hand, 0, 0, buig);
    else { c.item.rotation.set(0, c.g.rotation.y, 0); c.item.updateMatrixWorld(true); zetItem(c, hand.sub(V().fromArray(g.palm.pos).multiplyScalar(c.item.getWorldScale(V()).x).applyQuaternion(c.item.quaternion))); }
    return { [k]: buig };
  } });
/** Vóór je borst met één hand (zoals de drone-piloot zijn blikje: voorBorst in main.js). */
export const voorBorst = () => ({ duur: 2.5, clip: "staan", modus: "wereld",
  stap(c) { const f = voor(c), p = c.m.plek("DEF-spine003").addScaledVector(f, 0.3).addScaledVector(rechts(c), 0.08).add(V(0, -0.15, 0)); zetItem(c, p); return { R: V(0, -1, 0).addScaledVector(rechts(c), 0.6) }; } });

// ---------- de gewone hengel (hengels/hengel.glb via src/hengel.js: 3,30 m, de molen hangt ONDER de hengel in de reelhouder) ----------
// Zo houd je een werphengel met vaste-spoelmolen vast (Shimano/Daiwa "how to hold a spinning rod", Sea Angler, MDC "Casting"):
// de hengelhand om de reelhouder, het voetje van de molen tussen middel- en ringvinger, de duim bovenop; de kolf loopt onder de
// onderarm door naar achteren (langs de heup). De andere hand draait aan de slinger (wachten, drillen) of pakt bij het inwerpen
// de kolf onderaan. Bij het inwerpen houdt de wijsvinger van de hengelhand de lijn tegen de hengel (de beugel staat open).
// Het spel (houdHengel in src/main.js) gebruikt dezelfde hoeken boven de horizon: lopen 0,4, wachten 0,62, drillen 0,75 ± 0,22.
// Linkshandig (Wim): alles gespiegeld, de slinger rechts (een werpmolen kan je omzetten).
/** Waar de reelhouder van het hengelmodel zit (m vanaf het eind van de kolf; gemeten: de twee klemringen op 0,76 en 1,00). */
export const MOLEN_Z = 0.88;
/** Zet de hengel: de reelhouder (z = MOLEN_Z) op punt p, steil rad boven de horizon (> π/2 = over de schouder naar achteren),
 *  gier rad naar binnen gedraaid (de top naar de andere hand). De molen blijft aan de onderkant (bij rechtop naar voren). */
const legHengel = (c, p, steil, bocht, gier = 0) => {
  const h = c.extra.hengel, f = voor(c), zij = c.spiegel ? rechts(c).negate() : rechts(c), kop = f.clone().multiplyScalar(Math.cos(gier)).addScaledVector(zij, -Math.sin(gier));
  const d = kop.clone().multiplyScalar(Math.cos(steil)).setY(Math.sin(steil)).normalize(), linksVan = V(0, 1, 0).cross(kop).normalize();
  const y = V().crossVectors(d, linksVan).normalize(), x = V().crossVectors(y, d).normalize();
  h.buig(bocht); h.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d)); h.g.position.copy(p).addScaledVector(d, -MOLEN_Z); h.g.updateMatrixWorld(true);
};
/** De hengelhand van dit personage (k), de andere hand, zijn kant, en de maat van het lijf t.o.v. Paul (uit de armlengte). */
const hengelArm = (c) => { const k = c.spiegel ? "L" : "R", h = c.H?.[k], hs = h ? h.hb.getWorldScale(V()).x : 1; return { k, ander: k === "R" ? "L" : "R", s: (((h?.la ?? 0.274) + (h?.lb ?? 0.273)) * hs) / 0.547, zij: c.spiegel ? rechts(c).negate() : rechts(c) }; };
/** Een punt vóór de borst: (opzij naar de kant van de hengelhand, omhoog, naar voren) in meters bij de maat van Paul, vanaf het borstbeen. */
const borst = (c, a, opzij, omhoog, naarVoren) => c.m.plek("DEF-spine003").addScaledVector(a.zij, opzij * a.s).addScaledVector(voor(c), naarVoren * a.s).add(V(0, omhoog * a.s, 0));
/** De ellebogen bij een hengel: die van de hengelhand naar achteren en iets naar buiten (de onderarm ligt in het verlengde van de kolf), de andere naar buiten. */
const hengelBuig = (c, a, hoog = 0) => ({ [a.k]: V(0, -0.45 - 0.5 * hoog, 0).addScaledVector(a.zij, 0.45).addScaledVector(voor(c), -1 + 1.3 * hoog), [a.ander]: V(0, -0.7, 0).addScaledVector(a.zij, -0.9).addScaledVector(voor(c), -0.3) });

// ----- de hengel zó dat hij nergens door het lijf gaat (regel R4) -----
// De reelhouder zit 88 cm van het eind van de kolf: achter de hengelhand steekt dus bijna een meter hengel uit. Die moet LANGS
// het lijf (onder de onderarm, buiten de heup; bij het inwerpen schuin voor de buik langs naar de andere heup), niet erdoor.
// Een houding is daarom een wens (waar de hand ongeveer is, hoe steil, hoe ver gedraaid) en zoekStand zoekt daar omheen de
// stand waarin (1) de hengel en de molen overal ≥ 2,5 cm van romp, hoofd en benen blijven, (2) beide handen erbij kunnen,
// (3) polsen en ellebogen binnen de grenzen van de toets blijven, (4) geen hand in het lijf zit — en die het dichtst bij de
// wens ligt. Eén keer per houding, personage en greep uitgerekend (extra.standen); lukt het niet, dan meldt de toets het.
/** De punten van de hengel die vrij moeten blijven (assen van de hengel): de as van kolf tot 1,5 m, en de hoeken van de molen. */
const hengelPunten = (c) => (c.extra.vrijPunten ??= (() => {
  const l = []; for (let z = 0; z <= 1.5001; z += 0.03) l.push({ p: V(0, 0, z), r: 0.02 });
  const b = c.extra.molen?.box; if (b) for (const x of [b.min.x, (b.min.x + b.max.x) / 2, b.max.x]) for (const y of [b.min.y, (b.min.y + b.max.y) / 2]) for (const z of [b.min.z, (b.min.z + b.max.z) / 2, b.max.z]) l.push({ p: V(x, y, z), r: 0 });
  return l; })());
const ROOSTER = { opzij: [-0.08, -0.04, 0, 0.04, 0.08, 0.12, 0.16, 0.2], gier: [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6], voren: [-0.08, 0, 0.08], omhoog: [-0.07, 0, 0.07] };
/**
 * Zoek rond de wens { p: [opzij, omhoog, naar voren], steil, gier, bocht } de stand van de hengel die kan (zie hierboven).
 * vrij.steil = hoeveel de hoek mag afwijken (rad; 0 = de hoek van het spel aanhouden). Geeft { p, steil, gier, bocht, ok }.
 */
const zoekStand = (c, a, sleutel, wens, hoog = 0, vrij = {}) => {
  const st = (c.extra.standen ??= {}), sig = `${sleutel}|${c.m.huidig}|${(c.grepen ?? []).map((g) => g.id + g.hand + g.palm.pos.join(",") + g.palm.quat.join(",")).join(";")}`;
  if (st[sig]) return st[sig];
  const L = rompVan(c), pt = hengelPunten(c), buig = hengelBuig(c, a, hoog), steilen = vrij.steil ? [0, -vrij.steil, vrij.steil] : [0], K = [];
  for (const ds of steilen) for (const dg of ROOSTER.gier) for (const dx of ROOSTER.opzij) for (const dz of ROOSTER.voren) for (const dy of ROOSTER.omhoog)
    K.push({ p: [wens.p[0] + dx, wens.p[1] + dy, wens.p[2] + dz], steil: wens.steil + ds, gier: wens.gier + dg, bocht: wens.bocht, ver: Math.abs(dx) / 0.12 + Math.abs(dy) / 0.1 + Math.abs(dz) / 0.12 + Math.abs(dg) / 0.5 + Math.abs(ds) / 0.1 });
  const leg = (k) => legHengel(c, borst(c, a, ...k.p), k.steil, k.bocht, k.gier);
  // de ruimte hangt niet van de greep af: per houding één keer (de grepen wisselen als ze gemaakt worden, de romp niet)
  const ruimte = ((c.extra.ruimte ??= {})[`${sleutel}|${c.m.huidig}`] ??= K.map((k) => { leg(k); return tekortRuimte(c, L, pt); }));
  // de handen: van dichtbij de wens naar verder weg, en ophouden zodra verder weg niet meer beter kan zijn dan de tien besten
  K.forEach((k, i) => { k.te = ruimte[i]; k.onder = k.te > 0.03 ? 1000 + k.te * 100 : k.ver + 300 * k.te; }); K.sort((x, y) => x.onder - y.onder);
  const top = [];
  for (const k of K) { if (top.length >= 10 && k.onder >= top[9].kost) break; if (k.te > 0.03) { k.kost = k.onder; k.straf = 1; } else { leg(k); const h = handenOp(c, buig, L); k.straf = h.straf; k.kost = k.onder + 1.5 * h.last + 100 * h.straf; } top.push(k); top.sort((x, y) => x.kost - y.kost); if (top.length > 10) top.length = 10; }
  // de besten nog eens met de armen erbij (de hengel mag ook niet door de bovenarm of de andere onderarm)
  let beste = null;
  for (const k of top) { leg(k); handenOp(c, buig, L); const vol = lijfVorm(c.m, { zonder: (c.grepen ?? []).map((g) => g.hand) }); k.vol = tekortRuimte(c, vol, pt, 0.012); if (k.vol <= 0 && k.te <= 0 && !(k.straf > 0)) { beste = k; break; } }
  beste ??= top.sort((x, y) => (x.kost + 300 * x.vol) - (y.kost + 300 * y.vol))[0];
  return (st[sig] = { p: beste.p, steil: beste.steil, gier: beste.gier, bocht: beste.bocht, ok: beste.te <= 0 && beste.vol <= 0 && !(beste.straf > 0) });
};
const mengStand = (A, B, u) => ({ p: A.p.map((x, n) => x + (B.p[n] - x) * u), steil: A.steil + (B.steil - A.steil) * u, gier: A.gier + (B.gier - A.gier) * u, bocht: A.bocht + (B.bocht - A.bocht) * u });
const zetStandHengel = (c, a, s) => legHengel(c, borst(c, a, ...s.p), s.steil, s.bocht, s.gier);

/** Met één hand (lopen): de hengelhand naast het lijf op ellebooghoogte, de onderarm naar voren, de kolf eronderdoor langs de heup. */
export const hengelLopen = () => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap: (c) => { const a = hengelArm(c); zetStandHengel(c, a, zoekStand(c, a, "lopen", { p: [0.22, -0.17, 0.33], steil: 0.4, gier: 0.05, bocht: 0.02 })); return hengelBuig(c, a); } });
/** Wachten op een beet: de hengelhand naast de buik, de andere hand aan de slinger; de kolf onder de onderarm langs de heup. */
export const hengelWachten = () => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap: (c) => { const a = hengelArm(c); zetStandHengel(c, a, zoekStand(c, a, "wachten", { p: [0.2, -0.13, 0.33], steil: 0.62, gier: 0.2, bocht: 0.02 })); return hengelBuig(c, a); } });
/** Drillen: pompen (de hengel omhoog trekken en al draaiend laten zakken), de hengel krom; de hengelhand komt mee omhoog. */
export const hengelDrillen = () => ({ duur: 4.5, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [1.12, 3.37],
  stap: (c, t) => { const a = hengelArm(c), u = Math.sin(t * 1.4);
    const S = [-1, 0, 1].map((w) => zoekStand(c, a, "dril" + w, { p: [0.2, -0.1 + 0.05 * w, 0.33 - 0.02 * w], steil: 0.75 + w * 0.22, gier: 0.2, bocht: 0.22 + 0.1 * (1 + w) }, 0.15 * (1 + w), { steil: 0.08 }));
    zetStandHengel(c, a, u < 0 ? mengStand(S[1], S[0], -u) : mengStand(S[1], S[2], u)); return hengelBuig(c, a, 0.15 * (1 + u)); } });
/**
 * Inwerpen over de kop met twee handen (werphengel met molen; MDC "Casting", Daiwa "How to cast a long rod", Sea Angler):
 * klaar staan met de hengel schuin omhoog vóór je (de molenhand voor de borst, de andere hand ruim 40 cm lager om de kolf;
 * de kolf loopt schuin vóór de buik langs naar de andere heup), de hengel naar achteren tot ± 1 uur (de molenhand naast het
 * hoofd, de andere hand vóór de borst), even laden, dan vooruit duwen met de bovenste hand terwijl de onderste de kolf naar
 * zich toe trekt; loslaten bij ± 11 uur, doorzwaaien tot ± 10 uur. Zelfde tijd als het spel: de slag duurt 0,9 s.
 * De wijsvinger houdt de lijn vast tot het loslaten (greep "molen-worp"), de beugel staat open.
 */
export const hengelWerpen = () => ({ duur: 2.2, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [0.5, 0.8, 1.0, 1.15, 1.3],
  stap(c, t) {
    const a = hengelArm(c);
    // houdingen: [tijd, naam, wens: plek van de hengelhand (opzij, omhoog, naar voren), steil, gier (de top naar de andere hand), bocht, speling in steil]
    const K = [[0, "klaar", [0.16, 0.02, 0.4], 0.9, -0.5, 0.02, 0.12], [0.25, "klaar"], [0.5, "op", [0.14, 0.2, 0.3], 1.32, -0.3, 0.01, 0], [0.75, "achter", [0.26, 0.34, 0.06], 1.9, 0.5, 0, 0], [0.85, "laden", [0.26, 0.34, 0.06], 1.93, 0.5, 0.05, 0],
      [1.0, "duw", [0.16, 0.28, 0.24], 1.45, -0.2, -0.04, 0], [1.15, "los", [0.16, 0.2, 0.36], 1.0, -0.3, -0.06, 0], [1.4, "uit", [0.14, -0.06, 0.415], 0.55, -0.5, 0.02, 0.12], [2.2, "uit"]];   // uit: 0,44 -> 0,415 naar voren (30-11): bij de Penn zit de steel 8 mm achter het midden van de voet, de hengelhand dus 2,5 cm lager op de hengel; anders kan de kolfhand er niet meer bij; op: steil 1,4 -> 1,32 (30-11): bij 1,4 stond de pols van de kolfhand bij Bob en Dave op de grens (70°), nu hooguit 60°
    const wens = Object.fromEntries(K.filter((k) => k[2]).map((k) => [k[1], k])), stand = (k) => { const w = wens[k[1]]; return zoekStand(c, a, "werp-" + w[1], { p: w[2], steil: w[3], gier: w[4], bocht: w[5] }, klem((w[3] - 0.9) / 1.0, 0, 1), { steil: w[6] }); };
    let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
    const s = mengStand(stand(K[i - 1]), stand(K[i]), glad(klem((t - K[i - 1][0]) / Math.max(1e-6, K[i][0] - K[i - 1][0]), 0, 1)));
    zetStandHengel(c, a, s); return hengelBuig(c, a, klem((s.steil - 0.9) / 1.0, 0, 1));
  } });

// ----- de houdingen van het spel zelf (S12/S18, 1-12): src/hengel.js HOUDING + legInHand, dezelfde code als in het spel -----
// Lopen, rennen en sprinten duren drie lussen van de beweging: de eerste lus "weg" (van de kant af: de punt recht omhoog), de tweede
// gaat vloeiend over naar "naar" (naar de kant toe: de kolf onder de onderarm, de punt naar het water), de derde "naar". Zo meet de
// toets elke stand van de overgang op elk moment van de pas (test.cjs --tijden 40 of meer).
const lusDuur = { lopen: 1.3333, rennen: 0.9167, sprinten: 0.6667 };
/** Met de hengel lopen (clip lopen, rennen of sprinten), één hand, de houding vloeiend van "weg" naar "naar". */
export const hengelGaan = (clip = "lopen") => { const L = lusDuur[clip] ?? 1.3333; return { duur: 3 * L, clip, modus: "wereld", trek: false, volg: false, sleutel: [L, 2 * L],
  stap: (c, t) => { const s = glad(klem((t - L) / L, 0, 1)); legInHand(c.extra.hengel, c.m, c.g.rotation.y, mengHouding(HOUDING.weg, HOUDING.naar, s), !!c.spiegel); return elleboogHengel(c.g.rotation.y, !!c.spiegel); } }; };
/** Staan met de hengel in één houding uit de tabel (staan aan de kant = "naar"). */
export const hengelHouding = (naam, clip = "staan") => ({ duur: 2.5, clip, modus: "wereld", trek: false, volg: false,
  stap: (c) => { legInHand(c.extra.hengel, c.m, c.g.rotation.y, HOUDING[naam], !!c.spiegel); return elleboogHengel(c.g.rotation.y, !!c.spiegel); } });
/** Drillen zoals het spel (src/hengel.js drilHouding): pompen, w van -1 (laag) naar 1 (hoog) en terug in 4,5 s, de hengel krom. */
export const hengelDrilSpel = () => ({ duur: 4.5, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [1.12, 3.37],
  stap: (c, t) => { const w = Math.sin(t * 1.4); legInHand(c.extra.hengel, c.m, c.g.rotation.y, drilHouding(w, 0.3 + 0.1 * w), !!c.spiegel); return elleboogHengel(c.g.rotation.y, !!c.spiegel, 0.15 * (1 + w)); } });
/** Zittend op een stoel (zitten.js, steigertalk.js): HOUDING.zitten; de stoel eronder (regel R12) is een bankje op zithoogte. */
export const hengelZitten = () => ({ duur: 2.5, clip: "zitten", modus: "wereld", trek: false, volg: false,
  stap: (c) => {
    const heup = c.m.plek("DEF-hips"), bank = c.hulp("bank", () => { const g = new THREE.Group(), hout = new THREE.MeshStandardMaterial({ color: "#7a5c3a", roughness: 0.85 });
      const z = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.42), hout); z.position.y = -0.02; g.add(z); for (const x of [-0.2, 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.3), hout); p.position.set(x, -0.52, 0); g.add(p); } return g; });
    bank.position.copy(heup).addScaledVector(voor(c), -0.02).setY(heup.y - 0.1); bank.rotation.set(0, c.g.rotation.y, 0); bank.children.slice(1).forEach((p) => { p.scale.y = heup.y - 0.1 - c.g.position.y - 0.04; p.position.y = -0.04 - p.scale.y / 2; }); bank.updateMatrixWorld(true);
    legInHand(c.extra.hengel, c.m, c.g.rotation.y, HOUDING.zitten, !!c.spiegel); return elleboogHengel(c.g.rotation.y, !!c.spiegel);
  } });

// ---------- drank: neerzetten, uit de fles drinken, inschenken, openen; kratten neerzetten, een flesje uit het krat pakken ----------
/** Een picknicktafel (het blad op 76 cm, zoals de tafel in src/main.js waar de drank op staat) als hulpstuk vóór het personage. */
const TAFEL = 0.76;
const tafel = (c, plek) => {
  const t = c.hulp("tafel", () => { const g = new THREE.Group(), hout = new THREE.MeshStandardMaterial({ color: "#8a6a45", roughness: 0.85 });
    const blad = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.6), hout); blad.position.y = TAFEL - 0.0175; g.add(blad);
    for (const x of [-0.4, 0.4]) for (const z of [-0.25, 0.25]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, TAFEL - 0.035, 0.05), hout); p.position.set(x, (TAFEL - 0.035) / 2, z); g.add(p); }
    return g; });
  t.position.copy(plek).setY(c.g.position.y); t.rotation.set(0, c.g.rotation.y, 0); t.updateMatrixWorld(true); return t;
};
/** Vooroverbuigen (rad) vanuit de onderrug, zoals je doet om iets op een tafel te zetten (na de beweging, vóór de armsturing). */
const buk = (c, a) => { if (a <= 1e-3) return; const f = voor(c), op = V(0, 1, 0); c.m.buig("DEF-spine001", op, op.clone().multiplyScalar(Math.cos(a * 0.6)).addScaledVector(f, Math.sin(a * 0.6))); c.m.buig("DEF-spine003", op, op.clone().multiplyScalar(Math.cos(a * 0.4)).addScaledVector(f, Math.sin(a * 0.4))); c.m.object.updateMatrixWorld(true); };
/** Hoe ver (m) komt de arm tekort voor greep g, met het voorwerp zoals het nu staat (< 0: hij kan erbij)? Zelfde som als houd(). */
const tekort = (c, g) => {
  const h = c.H?.[g.hand]; if (!h) return -1; c.m.object.updateMatrixWorld(true); c.item.updateMatrixWorld(true);
  const iq = c.item.getWorldQuaternion(new THREE.Quaternion()), pT = V().fromArray(g.palm.pos).applyMatrix4(c.item.matrixWorld), qT = iq.multiply(new THREE.Quaternion().fromArray(g.palm.quat));
  const qH = qT.multiply(h.ql.clone().invert()), hs = h.hb.getWorldScale(V()).x, pH = pT.sub(h.pl.clone().multiplyScalar(hs).applyQuaternion(qH));
  return h.arm.A.getWorldPosition(V()).distanceTo(pH) - (h.la + h.lb) * hs;
};
/** Schuif het voorwerp (zet(dz) zet het neer, dz = hoeveel dichterbij) horizontaal naar het personage tot alle grepen binnen bereik zijn (marge 1,5 cm). */
const binnenBereik = (c, zet, max = 0.4) => { let dz = 0; zet(0); for (let i = 0; i < 6; i++) { const te = Math.max(...(c.grepen ?? []).map((g) => tekort(c, g))); if (te < -0.015 || dz >= max) break; dz = Math.min(max, dz + te + 0.02); zet(dz); } return dz; };
/** Het voorwerp in zijn eigen assen: de onderkant (y) en het midden van de bovenkant (de opening van een blikje of fles). */
const vormVan = (c) => { let sl = ""; c.item.traverse((o) => { if (o.isMesh) sl += o.visible ? "1" : "0"; }); c.extra.vormen ??= {}; return c.extra.vormen[sl] ??= (() => {
  const it = c.item, q = it.quaternion.clone(), p = it.position.clone(); it.position.set(0, 0, 0); it.quaternion.identity(); it.updateMatrixWorld(true);
  const s = it.getWorldScale(V()).x, b = new THREE.Box3(); it.traverse((o) => { let hulp = false; for (let p = o; p && p !== it; p = p.parent) if (p.name === "palm-proxy" || p.userData?.hulp || p.visible === false) hulp = true; if (o.isMesh && !hulp) b.expandByObject(o, true); });
  it.position.copy(p); it.quaternion.copy(q); it.updateMatrixWorld(true);
  return { onder: b.min.y / s, top: V((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).multiplyScalar(1 / s), s };
})(); };
/** Zet het voorwerp zo dat punt a (in zijn eigen assen) op wereldpunt p ligt, gedraaid zoals het personage en gekanteld (rx, rz). */
const zetOp = (c, a, p, rx = 0, rz = 0) => { c.item.rotation.set(rx, c.g.rotation.y, rz, "YXZ"); c.item.updateMatrixWorld(true); const s = c.item.getWorldScale(V()).x;
  c.item.position.copy(p).sub(a.clone().multiplyScalar(s).applyQuaternion(c.item.quaternion)); c.item.updateMatrixWorld(true); };
const palmVan = (c, i = 0) => { const g = c.grepen?.[i]; return g ? V().fromArray(g.palm.pos) : V(); };
/** De lippen (gemeten op het Fristi-blikje bij een slok zoals het spel hem doet): 8,5 cm vóór en 3,5 cm onder het hoofdbot. */
// de lippen: het hoofdbot zit op kaakhoogte (1,57 m bij een hoofd van 1,55 tot 1,78 m); de mond zit ± 3 cm daarboven en ± 9,5 cm naar voren.
// (Stond 3,5 cm ónder het hoofdbot: de fles kwam op de kin. Paul, 30-11.)
// (dave-drinken 2-12) Nu vanaf de lippen die het spel op het gezicht meet (src/mensen.js m.lippen(): rechtop 11 cm vóór en 0,5 cm boven het hoofdbot):
// lip() = 1,5 cm daarachter en 1,7 cm daarboven, rechtop dus precies de oude plek, maar het gaat mee met het hoofd.
const lippen = (c) => c.m.lippen?.() ?? c.m.plek("DEF-head").addScaledVector(voor(c), 0.11).add(V(0, 0.005, 0));
const lip = (c) => lippen(c).addScaledVector(voor(c), -0.015).add(V(0, 0.017, 0));
/** Het midden van de mond, tussen de lippen (waar een fluitje in gaat): lip() is de plek waar de opening van een fles of blik
 *  komt (de bovenlip, de fles leunt op de onderlip); het mondstuk van een fluitje zat daarmee 1-2 cm te hoog, onder de neus
 *  (Paul, 1-12). Gemeten op de vier personages in de greepbank: de spleet tussen de lippen ligt ± 2 cm onder lip(). */
const mondMidden = (c, dy = -0.02) => lip(c).add(V(0, dy, 0));
/** Waar de opening van een fles of blik komt bij een slok: de lippen zoals het spel ze meet (src/mensen.js lippen(): de spleet tussen de lippen,
 *  op de huid van het model zelf), 5 mm ervoor, net als src/leven.js. lip() hierboven lag 2 cm boven de mond, onder de neus (dave-drinken 2-12). */
const drinkLip = (c) => lippen(c).addScaledVector(voor(c), 0.005);
/** Waar de handpalm is als je iets rechtop vóór je lijf houdt: de bovenarm hangt, de onderarm wijst naar voren, ± 15° omlaag
 *  (dan hoeft de pols maar ± 15° naar de duim te knikken om een blikje rechtop te houden; met een hangende arm zou dat 55° zijn). */
const heupPalm = (c, k = "R") => {
  const h = c.H?.[k], hs = h ? h.hb.getWorldScale(V()).x : 1, A = ((h?.la ?? 0.274) + (h?.lb ?? 0.273)) * hs, zij = k === "R" ? rechts(c) : rechts(c).negate();
  const p = c.m.plek("DEF-upper_arm" + k).addScaledVector(voor(c), 0.62 * A).addScaledVector(zij, 0.02 * A).add(V(0, -0.64 * A, 0));
  return k === "R" ? vrijVanBuik(c, p, 0.12) : p;
};

/** Neerzetten (één hand), zoals in het spel aan de picknicktafel (src/main.js: de drank staat op het blad van 76 cm, wie drinkt zit):
 *  zittend het blikje van boven je dij naar het blad brengen en neerzetten; de hand houdt het nog vast. De plek op het blad is zo
 *  ver als de arm reikt (nooit zwevend: het staat op het blad, of de controle meldt dat de arm te kort is). */
export const neerzetten = ({ rond = false } = {}) => ({ duur: 3, sleutel: [2.4], clip: "zitten", modus: "wereld", trek: false, volg: false,
  stap(c, t) {
    const f = voor(c), r = rechts(c), v = vormVan(c), pa = palmVan(c), s = c.item.getWorldScale(V()).x, u = Math.min(1, t / 2.4);
    const heup = c.m.plek("DEF-hips"), bank = c.hulp("bank", () => { const g = new THREE.Group(), hout = new THREE.MeshStandardMaterial({ color: "#7a5c3a", roughness: 0.85 });
      const z = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), hout); z.position.y = -0.02; g.add(z); for (const x of [-0.2, 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.25), hout); p.position.set(x, -0.52, 0); g.add(p); } return g; });
    bank.position.copy(heup).addScaledVector(f, -0.02).setY(heup.y - 0.1); bank.rotation.set(0, c.g.rotation.y, 0); bank.scale.set(1, 1, 1); bank.children.slice(1).forEach((p) => { p.scale.y = heup.y - 0.1 - c.g.position.y - 0.04; p.position.y = -0.04 - p.scale.y / 2; }); bank.updateMatrixWorld(true);
    buk(c, 0.15);
    const sch = c.m.plek("DEF-upper_armR"), op = c.g.position.clone().addScaledVector(f, sch.clone().sub(c.g.position).dot(f) + 0.5).addScaledVector(r, 0.08).setY(c.g.position.y + TAFEL - v.onder * s);
    const knie = Math.max(0.12, c.m.plek("DEF-shinR").sub(c.g.position).dot(f) + 0.1);   // het blad begint vóór de knieën
    const dz = binnenBereik(c, (d) => { c.item.rotation.set(0, c.g.rotation.y, 0); c.item.position.copy(op).addScaledVector(f, -d); c.item.updateMatrixWorld(true); }, Math.max(0, op.clone().sub(c.g.position).dot(f) - knie - 0.06));
    const plek = op.clone().addScaledVector(f, -dz); tafel(c, plek.clone().setY(0).addScaledVector(f, 0.24));
    const naarP = plek.clone().add(pa.clone().multiplyScalar(s).applyQuaternion(c.item.quaternion));
    const vanP = heup.clone().addScaledVector(f, 0.3).addScaledVector(r, 0.18).add(V(0, 0.1, 0)), boven = vanP.clone().lerp(naarP, 0.6); boven.y = Math.max(vanP.y, naarP.y) + 0.06;
    const buig = V(0, -1, 0).addScaledVector(r, 0.7).addScaledVector(f, -0.3), zetHier = (p) => { if (rond && c.grepen?.[0]) zetRecht(c, c.grepen[0], pa, p, 0, 0, buig); else zetOp(c, pa, p); };
    // het begin: bóven de dij (voorwerp en hand ≥ 3 cm vrij van het been), niet erin; gemeten op het been van dit personage
    { const L = rompVan(c), pt = itemPunten(c, "alles"); for (let i = 0; i < 30; i++) { zetHier(vanP); if (tekortRuimte(c, L, pt, 0.03) <= 0) break; vanP.y += 0.01; } boven.copy(vanP).lerp(naarP, 0.6); boven.y = Math.max(vanP.y, naarP.y) + 0.06; }
    zetHier(pad(u, [[0, vanP], [0.15, vanP], [0.6, boven], [0.85, naarP], [1, naarP]]));
    return { R: buig };
  } });

/**
 * Een slok of proosten uit een fles of blik, op de greep: de handpalm volgt het pad van het spel (heup → [proosten: omhoog naar voren]
 * → mond → heup), en bij de mond komt de OPENING van het voorwerp op de lippen (niet de hand), gekanteld tot kantel rad.
 */
export const slokOpening = (proost, kantel = 1.25, { rond = false } = {}) => ({ duur: proost ? 4.3 : 3.5, sleutel: proost ? [1.45, 2.7] : [1.65], clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c, tijd) {
    const t = Math.min(1, tijd / (proost ? 3.8 : 3)), v = vormVan(c), pa = palmVan(c), f = voor(c), g = c.grepen?.[0];
    const rust = heupPalm(c), li = drinkLip(c), mo =li.clone().addScaledVector(f, 0.05).add(V(0, -0.12, 0)), pr = proostPalm(c);
    const l = proost ? [[0, rust], [0.12, rust], [0.3, pr], [0.45, pr], [0.62, mo], [0.8, mo], [0.95, rust], [1, rust]] : [[0, rust], [0.15, rust], [0.4, mo], [0.7, mo], [0.9, rust], [1, rust]];
    const aan = proost ? [0.62, 0.8] : [0.4, 0.7], k = t > aan[0] - 0.12 && t < aan[1] + 0.12 ? Math.sin(Math.PI * klem((t - aan[0] + 0.12) / (aan[1] - aan[0] + 0.24), 0, 1)) : 0;
    const u = glad(klem(k * 1.6, 0, 1));   // hoeveel de opening (i.p.v. de handpalm) het ankerpunt is
    const anker = pa.clone().lerp(v.top, u), doel = pad(t, l).lerp(li, u);
    // de elleboog: omlaag en naar buiten; bij de mond gaat hij opzij omhoog (zo drink je: de elleboog komt van het lijf)
    const buig = V(0, -1, 0).addScaledVector(rechts(c), 0.5 + 0.9 * k).addScaledVector(f, -0.3 * (1 - k));
    // de opening óp de lippen, niet erin: staat het voorwerp bij de mond meer dan 3 mm in het hoofd (een baard, een dikke lip,
    // een breed blik), dan in stapjes van 2 mm terug naar voren tot het vrij is
    const zet = (v) => { const d2 = v ? doel.clone().addScaledVector(f, v) : doel; if (rond && g) zetRecht(c, g, anker, d2, -kantel * k, 0, buig); else zetOp(c, anker, d2, -kantel * k); };
    zet(0);
    // (ook de hand: bij een kort blikje zit de hand vlak onder de opening en komt hij anders in de kin)
    // (de hele beweging: op de terugweg van de mond naar de heup komt de bodem van een lange fles anders door een dikke buik)
    { const L = rompVan(c), pt = itemPunten(c, "alles"); for (let v = 0.002; v <= 0.0601 && (diepInLijf(c, L, pt) > 0.001 || handInLijf(c, { R: buig }, L) > 0.002); v += 0.002) zet(v); }
    return { R: buig };
  } });

/** Inschenken: de fles van de heup boven een glas op de tafel, kantelen tot hij giet (de hals naar links, over het glas), en terug.
 *  Het glas (en de tafel) staan zo ver weg als de arm bij het gieten (iets gebukt) reikt. */
export const inschenken = () => ({ duur: 4.5, sleutel: [2.3], clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c, tijd) {
    const t = Math.min(1, tijd / 4), f = voor(c), r = rechts(c), v = vormVan(c), pa = palmVan(c), s = c.item.getWorldScale(V()).x;
    const glas = c.hulp("glas", () => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: "#e8f2f4", roughness: 0.05, transparent: true, opacity: 0.35 });
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.085, 28, 1, true), m); w.position.y = 0.0425 + 0.006; g.add(w); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 28), m); b.position.y = 0.003; g.add(b);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.033, 0.02, 24), new THREE.MeshStandardMaterial({ color: "#9a4f12", roughness: 0.2, transparent: true, opacity: 0.85 })); d.position.y = 0.016; g.add(d); return g; });
    const buig = V(0, -1, 0).addScaledVector(r, 0.8), los = () => { for (const n of ["DEF-spine001", "DEF-spine003"]) c.m.los(n); c.m.object.updateMatrixWorld(true); };
    const bukT = (tn, bk) => bk * glad(klem((tn - 0.12) / 0.23, 0, 1)) * (1 - glad(klem((tn - 0.8) / 0.12, 0, 1)));
    // de stand op moment tn (0–1) met het glas op glasP: heup → boven het glas → kantelen met de opening boven het glas → terug
    los(); const rust = heupPalm(c), KANTEL = globalThis.__K ?? 1.75;   // 100°: de hals 10° onder horizontaal
    const zet = (tn, glasP, bk) => { los(); buk(c, bukT(tn, bk));
      const hoek = tn > 0.35 && tn < 0.8 ? Math.sin(Math.PI * klem((tn - 0.35) / 0.45, 0, 1)) : 0;
      const giet = glasP.clone().setY(c.g.position.y + TAFEL + 0.091 + 0.04).addScaledVector(r, 0.02), boven = glasP.clone().addScaledVector(r, 0.12).setY(c.g.position.y + TAFEL + 0.1 + pa.y * s);
      const l = [[0, rust], [0.12, rust], [0.35, boven], [0.75, boven], [0.92, rust], [1, rust]], w = glad(klem(hoek * 1.3, 0, 1));
      // de gietstand (de opening boven het glas) bepaalt waar de handpalm dan is; daartussen gaat de handpalm in een rechte lijn
      // van "rechtop naast het glas" naar die plek terwijl de fles kantelt: twee standen waar de arm bij kan, dus ook ertussen
      zetOp(c, v.top, giet, 0, -KANTEL); const pP = pa.clone().applyMatrix4(c.item.matrixWorld);
      zetOp(c, pa, pad(tn, l).lerp(pP, w), 0, -KANTEL * w); return w; };
    // De tafel staat vlak vóór het lijf van DIT personage (de rand van het blad 2 cm vrij van het lijf, gemeten op de huid ter hoogte van het blad), het glas 8 cm
    // van de rand. Kan de arm er dan niet de hele beweging bij (halverwege het kantelen staat de hand het verst weg), dan bukt
    // hij verder voorover; nooit het glas zo dichtbij dat de tafel in het lijf staat. Eén keer gezocht per personage en greep.
    const sl = `${c.m.huidig}|${pa.toArray().map((x) => x.toFixed(3)).join(",")}`, st = (c.extra.schenk ??= {});
    if (st[sl] === undefined) { los(); let lijf = 0; for (const y of [TAFEL - 0.035, TAFEL + 0.02]) for (const z of [-0.15, 0, 0.15]) lijf = Math.max(lijf, lijfVoor(c, c.g.position.y + y, z));
      const afst = lijf + 0.02 + 0.08, gp = c.g.position.clone().addScaledVector(f, afst).addScaledVector(r, 0.02); let bk = 0.75;
      for (let x = 0.2; x <= 0.7501; x += 0.05) { let te = -1; for (const tn of [0.35, 0.43, 0.5, 0.575]) { zet(tn, gp, x); te = Math.max(te, ...(c.grepen ?? []).map((g) => tekort(c, g))); }
        if (te < -0.015) { bk = x; break; } }
      st[sl] = { afst, bk }; }
    const glasP = c.g.position.clone().addScaledVector(f, st[sl].afst).addScaledVector(r, 0.02);
    tafel(c, glasP.clone().addScaledVector(f, 0.22)); glas.position.copy(glasP).setY(c.g.position.y + TAFEL); glas.rotation.set(0, 0, 0); glas.updateMatrixWorld(true);
    // de elleboog: omlaag en opzij; bij het kantelen komt hij naar het lijf toe (dan draait de onderarm mee en hoeft de pols minder naar de pink te knikken)
    const w = zet(t, glasP, st[sl].bk); buig.addScaledVector(r, (globalThis.__E ?? -0.65) * w).add(V(0, (globalThis.__U ?? 0) * w, 0));
    return { R: buig };
  } });

/**
 * Openen: het blik of de fles in de linkerhand vóór de buik (iets naar je toe gekanteld), de rechterhand aan het lipje of om de
 * dop (de grepen: een linkerhand om het lijf, en een rechterhand met een anker = het punt waar de vingertoppen omheen liggen).
 * rond: het voorwerp is rond en draait om zijn as tot de pols van de linkerhand recht staat.
 * draai (rad): een schroefdop: de rechterhand draait met de dop mee om de as van de fles, heen en weer (losdraaien, overpakken).
 */
export const openen = ({ rond = false, draai = 0 } = {}) => ({ duur: 3, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: draai ? [0.75, 2.25] : [],
  stap(c, t) {
    const f = voor(c), r = rechts(c), gL = c.grepen?.find((g) => g.hand === "L"), pa = gL ? V().fromArray(gL.palm.pos) : V();
    const p = c.m.plek("DEF-spine002").addScaledVector(f, 0.28).addScaledVector(r, -0.04).add(V(0, -0.12, 0)), buigL = V(0, -1, 0).addScaledVector(r, -0.7);
    const buig = { L: buigL, R: V(0, -0.3, 0).addScaledVector(r, 1).addScaledVector(f, -0.2) }, zet = (q) => { if (rond && gL) zetRecht(c, gL, pa, q, 0.12, 0, buigL); else zetOp(c, pa, q, 0.12); };
    // vóór de buik van DIT personage (Wims buik steekt verder uit): naar voren tot voorwerp en handen 2 cm vrij zijn van het lijf
    { const L = rompVan(c), pt = itemPunten(c, "alles"); p.addScaledVector(f, -0.1); for (let i = 0; i < 26; i++) { zet(p); if (tekortRuimte(c, L, pt, 0.02) <= 0 && handInLijf(c, buig, L) <= 0) break; p.addScaledVector(f, 0.01); } }
    if (draai) { const i = (c.grepen ?? []).findIndex((g) => g.hand === "R" && g.anker); if (i >= 0) { const g = c.grepen[i], a = V().fromArray(g.anker), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), draai * (Math.sin((t / 3) * 2 * Math.PI) - 1.2));   // (de slag eindigt vlak vóór de stand van de greep: verder doordraaien knikt de pols over zijn grens)
      c.grepen[i] = { ...g, palm: { pos: V().fromArray(g.palm.pos).sub(a).applyQuaternion(q).add(a).toArray(), quat: q.clone().multiply(new THREE.Quaternion().fromArray(g.palm.quat)).toArray() } }; } }
    return buig;
  } });

// ---------- ergens op zitten (een krat, een koelbox): zonder handen, met de benen op de grond ----------
/** De botten die een handeling zelf buigt (m.buig) en die de greepbank elk beeld eerst terugzet (m.los): de rug en de benen. */
export const GEBOGEN = ["DEF-spine001", "DEF-spine003", "DEF-thighR", "DEF-shinR", "DEF-footR", "DEF-thighL", "DEF-shinL", "DEF-footL"];
/** Beensturing (twee botten, zoals m.arm voor de arm): de enkel van been k op punt doel, de knie in de richting buig; de voet
 *  houdt de richting die hij had (plat op de grond). Met m.buig, dus m.los zet het terug. */
const been = (c, k, doel, buig) => {
  const m = c.m, a = m.plek("DEF-thigh" + k), b = m.plek("DEF-shin" + k), e = m.plek("DEF-foot" + k), teen = m.plek("DEF-toe" + k).sub(e);
  const la = a.distanceTo(b), lb = b.distanceTo(e), naar = doel.clone().sub(a), d = klem(naar.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3), n = naar.normalize();
  const p = buig.clone().addScaledVector(n, -buig.dot(n)).normalize(), hoek = Math.acos(klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));
  const knie = a.clone().addScaledVector(n, la * Math.cos(hoek)).addScaledVector(p, la * Math.sin(hoek));
  m.buig("DEF-thigh" + k, b.clone().sub(a), knie.clone().sub(a)); m.object.updateMatrixWorld(true);
  m.buig("DEF-shin" + k, m.plek("DEF-foot" + k).sub(m.plek("DEF-shin" + k)), doel.clone().sub(m.plek("DEF-shin" + k))); m.object.updateMatrixWorld(true);
  m.buig("DEF-foot" + k, m.plek("DEF-toe" + k).sub(m.plek("DEF-foot" + k)), teen); m.object.updateMatrixWorld(true);
};
/**
 * Op het voorwerp zitten (een bierkrat als krukje): de zitbeweging van het spel (Sitting_Idle_Loop), het voorwerp onder de billen,
 * de lange kant dwars. Een krat is lager (27–28 cm) dan de stoel van de beweging (± 46 cm): het personage zakt tot zijn billen
 * op de bovenkant rusten (gemeten op de huid: het laagste punt van billen en dijen onder de heup), en de benen gaan met
 * beensturing mee zodat de voeten op de grond blijven staan (de knieën komen omhoog, zoals op een laag krukje).
 * omgekeerd: het voorwerp ondersteboven (een leeg krat: de dichte bodem is het zitvlak). De handen houden niets vast
 * (zit: true: de toets meet dan of het personage er echt op zit en of de voeten op de grond staan).
 */
export const eropZitten = ({ omgekeerd = false } = {}) => ({ duur: 2.5, clip: "zitten", modus: "wereld", zit: true, trek: false, volg: false,
  stap(c) {
    const m = c.m, f = voor(c), half = c.half ?? V(0.15, 0.14, 0.15), dwars = half.z > half.x * 1.05, v = vormVan(c), s = c.item.getWorldScale(V()).x, hoog = (v.top.y - v.onder) * s;
    for (const n of GEBOGEN) m.los(n); m.object.updateMatrixWorld(true);
    // hoe ver zit de onderkant van de billen onder het heupbot (op de huid gemeten, één keer per personage)
    const heup = m.plek("DEF-hips"), bil = (c.extra.bil ??= (() => { let y = Infinity; for (const q of rompVan(c).punten) if (/hips|thigh/.test(q.bot) && afstandXZ(q.p, heup) < 0.13 && q.p.y < y) y = q.p.y; return heup.y - y; })());
    const voet = { R: m.plek("DEF-footR"), L: m.plek("DEF-footL") }, zak = heup.y - bil + 0.002 - (c.g.position.y + hoog);   // 2 mm indrukken
    c.g.position.y -= zak; c.g.updateMatrixWorld(true);
    const benen = () => { for (const n of GEBOGEN) m.los(n); m.object.updateMatrixWorld(true); for (const k of ["R", "L"]) been(c, k, voet[k], V(0, 1, 0).addScaledVector(f, 0.6)); };
    const grond = c.g.position.y + zak; benen();
    // het voorwerp onder de billen: het midden 5 cm vóór het heupbot
    const p = m.plek("DEF-hips").addScaledVector(f, 0.05).setY(grond + (omgekeerd ? hoog + v.onder * s : -v.onder * s));
    c.item.position.copy(p); c.item.rotation.set(0, c.g.rotation.y + (dwars ? Math.PI / 2 : 0), omgekeerd ? Math.PI : 0, "YXZ"); c.item.updateMatrixWorld(true);
    // nameten met de benen zoals ze nu staan (de dijen zijn omhoog gedraaid, de huid onder de heup is meegegaan): het laagste
    // punt van billen en dijen boven het zitvlak moet 2 mm IN het zitvlak staan; het verschil bijstellen (één keer per personage)
    if (c.extra.zitBij === undefined) { const inv = c.item.matrixWorld.clone().invert(), b = new THREE.Box3(); for (const q of itemPunten(c, "alles")) b.expandByPoint(q.p); let laag = Infinity; const w = V();
      for (const q of lijfVorm(m, { armen: false }).punten) { if (!/hips|thigh/.test(q.bot)) continue; w.copy(q.p).applyMatrix4(inv); if (w.x > b.min.x && w.x < b.max.x && w.z > b.min.z && w.z < b.max.z && q.p.y < laag) laag = q.p.y; }
      c.extra.zitBij = isFinite(laag) ? laag - (grond + hoog - 0.002) : 0; }
    if (Math.abs(c.extra.zitBij) > 1e-4) { c.g.position.y -= c.extra.zitBij; c.g.updateMatrixWorld(true); benen(); }
    // het zitvlak is niet altijd vlak (de onderkant van een krat heeft een rand en een verdiepte bodem): zakken tot de huid het
    // voorwerp echt raakt (2 mm indrukken), gemeten op het oppervlak zelf
    if (c.extra.zitBij2 === undefined) { const vorm = botsVorm(c.item); let gat = Infinity; for (const q of lijfVorm(m, { armen: false }).punten) if (/hips|thigh/.test(q.bot) && q.p.y < grond + hoog + 0.12) gat = Math.min(gat, afstand(vorm, q.p).d); c.extra.zitBij2 = isFinite(gat) && gat < 0.08 ? Math.max(0, gat - 0.002) : 0; }
    if (c.extra.zitBij2 > 1e-4) { c.g.position.y -= c.extra.zitBij2; c.g.updateMatrixWorld(true); benen(); }
    // de handen op de dijen (de zitbeweging legt ze waar de dijen op een stoel liggen; hier staan de knieën hoger): de hand
    // op twee derde van de dij, zo hoog dat hij er net op ligt (gemeten op de huid, één keer per personage)
    const r = rechts(c), LB = (c.extra.zitL ??= lijfVorm(m, { armen: false })), op = (c.extra.zitHand ??= {});
    for (const k of ["R", "L"]) { const dij = m.plek("DEF-thigh" + k).lerp(m.plek("DEF-shin" + k), 0.62), buig = V(0, -0.4, 0).addScaledVector(r, k === "R" ? 0.8 : -0.8).addScaledVector(f, -0.6);
      const leg = (dy) => { m.arm(k, dij.clone().add(V(0, dy, 0)), buig); m.object.updateMatrixWorld(true); };
      if (op[k] === undefined) { op[k] = 0.2; for (let dy = 0.07; dy < 0.2; dy += 0.01) { leg(dy); if (![...VINGERS.flatMap((x) => vingerPunten(c.H, k, x)), ...palmPunten(c.H, k)].some((q) => LB.box.containsPoint(q.p) && LB.binnen(q.p))) { op[k] = dy; break; } } }
      leg(op[k]); }
  } });

/** Een krat neerzetten: op één knie (Fixing_Kneeling uit bewegingen.glb: de heupen lager dan bij Crouch_Idle_Loop, dus de rug kan
 *  rechter blijven), het krat aan de handgaten tot op de grond, vóór de knieën. Hoe ver de rug voorover moet, volgt uit de armen:
 *  zo weinig als nodig om het krat op de grond nog vast te houden (Heineken-krat ± 0,1 rad, het hogere gele krat ± 0,4). */
export const neerzettenTwee = () => ({ duur: 2.5, clip: "Fixing_Kneeling", vanaf: 0.5, modus: "wereld", trek: false, volg: false,
  stap(c, t) {
    const f = voor(c), half = c.half ?? V(0.1, 0.1, 0.1), dwars = half.z > half.x * 1.05, diep = dwars ? half.x : half.z, v = vormVan(c), s = c.item.getWorldScale(V()).x;
    const zak = 1 - glad(klem(t / 1.6, 0, 1)), grond = c.g.position.y - v.onder * s;
    const zet = (z) => { c.item.position.copy(c.g.position).addScaledVector(f, z).setY(grond); c.item.rotation.set(0, c.g.rotation.y + (dwars ? Math.PI / 2 : 0), 0); c.item.updateMatrixWorld(true); };
    const te = () => Math.max(...(c.grepen ?? []).map((g) => tekort(c, g)));
    let a = 0.1;
    for (; ; a += 0.05) {
      for (const n of ["DEF-spine001", "DEF-spine003"]) c.m.los(n); c.m.object.updateMatrixWorld(true); buk(c, a);
      // niet dichter dan de knieën (het krat staat er vóór), zo ver weg als de handen het nog vasthouden
      const knie = Math.max(c.m.plek("DEF-shinR").sub(c.g.position).dot(f), c.m.plek("DEF-shinL").sub(c.g.position).dot(f)) + 0.03 + diep;
      const sch = c.m.plek("DEF-upper_armR").add(c.m.plek("DEF-upper_armL")).multiplyScalar(0.5), z0 = Math.max(knie, sch.clone().sub(c.g.position).dot(f) + 0.05);
      binnenBereik(c, (d) => zet(Math.max(knie, z0 - d)), 0.4);
      if (te() < -0.01 || a >= 0.8) break;
    }
    c.extra.buk = a;
    // de knielbeweging begint staand: zolang de handen de grond nog niet halen, hangt het krat zo laag als de armen reiken
    for (let i = 0; i < 80 && te() > -0.01; i++) { c.item.position.y += 0.012; c.item.updateMatrixWorld(true); }
    const r = rechts(c); return { R: V(0, -0.6, 0).addScaledVector(r, 0.8).addScaledVector(f, -0.2), L: V(0, -0.6, 0).addScaledVector(r, -0.8).addScaledVector(f, -0.2) };
  } });

/**
 * Een flesje uit het krat pakken: het krat staat op de tafel, de linkerhand houdt het aan het handgat, de rechterhand heeft het
 * flesje vóór rechts aan de hals al een eind uit het krat getild (cilindergreep om de hals, de duim ertegenover).
 * De flesjes zijn één InstancedMesh: staat() tilt die ene instantie op (en herstel() zet hem terug voor de andere handelingen).
 */
export const FLES_OP = 0.16;
const tilFles = (item, extra) => {
  let im = null; item.traverse((o) => { if (o.isInstancedMesh && o.count > 1 && !im) im = o; }); if (!im) return "";
  if (!extra.fles || extra.fles.im !== im) {
    // het flesje vóór rechts (het dichtst bij de rechterhand van wie achter het krat staat: kleinste z, kleinste x)
    const m = new THREE.Matrix4(), p = V(); let best = -1, bk = Infinity;
    for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); p.setFromMatrixPosition(m); const k = p.z + p.x * 0.8; if (k < bk) { bk = k; best = i; } }
    im.getMatrixAt(best, m); extra.fles = { im, i: best, m: m.clone() };
    extra.herstel = () => { const F = extra.fles; if (!F?.op) return; F.im.setMatrixAt(F.i, F.m); F.im.instanceMatrix.needsUpdate = true; F.im.computeBoundingSphere?.(); F.op = false; };
  }
  const F = extra.fles; if (!F.op) { const s = F.im.getWorldScale(V()).y / item.getWorldScale(V()).y || 1; F.im.setMatrixAt(F.i, F.m.clone().premultiply(new THREE.Matrix4().makeTranslation(0, FLES_OP / s, 0))); F.im.instanceMatrix.needsUpdate = true; F.im.computeBoundingSphere?.(); F.op = true; }
  return "fles-op";
};
export const flesPakken = () => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false, staat: tilFles,
  stap(c) {
    const f = voor(c), r = rechts(c), v = vormVan(c), s = c.item.getWorldScale(V()).x, sch = c.m.plek("DEF-upper_armR").add(c.m.plek("DEF-upper_armL")).multiplyScalar(0.5);
    buk(c, 0.15); const plek = c.g.position.clone().addScaledVector(f, sch.clone().sub(c.g.position).dot(f) + 0.5).addScaledVector(r, 0.02).setY(c.g.position.y + TAFEL - v.onder * s);
    const dz = binnenBereik(c, (d) => { c.item.position.copy(plek).addScaledVector(f, -d); c.item.rotation.set(0, c.g.rotation.y, 0); c.item.updateMatrixWorld(true); }, 0.4);
    tafel(c, plek.clone().addScaledVector(f, 0.12 - dz));
    return { R: V(0, -0.6, 0).addScaledVector(r, 0.8).addScaledVector(f, -0.3), L: V(0, -0.5, 0).addScaledVector(r, -1) };
  } });

// ---------- portofoon (spullen/alecto-fr300oe.glb): vasthouden, praten, aan de riem, in de lader ----------
/** Zet het voorwerp zo dat punt a (eigen assen) op wereldpunt p ligt, de voorkant (+z) naar het personage toe (een halve slag
 *  gedraaid ten opzichte van zetOp), de bovenkant kantel rad van je af; gier = om de staande as gedraaid, rol = opzij gekanteld. */
const zetNaarJe = (c, a, p, kantel = 0, gier = 0, rol = 0) => { c.item.rotation.set(-kantel, c.g.rotation.y + Math.PI + gier, rol, "YXZ"); c.item.updateMatrixWorld(true); const s = c.item.getWorldScale(V()).x;
  c.item.position.copy(p).sub(a.clone().multiplyScalar(s).applyQuaternion(c.item.quaternion)); c.item.updateMatrixWorld(true); };
/** Een portofoon (of telefoon) in één hand vóór het lijf, het display naar je toe en iets achterover zodat je het kunt lezen. */
export const portofoonVast = (kantel = 0.3) => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c) { const k = c.grepen?.[0]?.hand ?? "R", zij = k === "R" ? rechts(c) : rechts(c).negate(); zetNaarJe(c, palmVan(c), heupPalm(c, k), kantel); return { [k]: V(0, -1, 0).addScaledVector(zij, 0.5).addScaledVector(voor(c), -0.3) }; } });
/** Praten in de portofoon, met de greep "rug": de handpalm tegen de rug (over de riemclip), de vingers om de kant van de
 *  spreektoets, de duim om de andere kant. In rust hangt de onderarm naar voren en kijkt het display naar links (de hand als bij
 *  een hamer). Bij het praten gaat de onderarm omhoog met de elleboog omlaag, en staat de portofoon rechtop schuin vóór de mond:
 *  het display naar het gezicht, de antenne iets van het gezicht af en naar buiten, de microfoon `af` m vóór de lippen.
 *  De standen (kantel, gier, rol; 0 = in rust, zonder 0 = bij de mond) zijn gezocht bij paul, bob, dave en wim op de kleinste
 *  polsbelasting. mic = de plek van de microfoon (eigen assen van het voorwerp). */
const PRAAT = { kantel0: 0, gier0: -1.6, rol0: 0.6, zij0: 0.3, kantel: 0.4, gier: -1.0, rol: -0.5, zij: 0.03, op: -1, af: 0.075 };
export const portofoonPraten = (o = {}) => ({ duur: 4, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [1.6, 2.6],
  stap(c, tijd) {
    const Q = { ...PRAAT, ...o }, mic = V(0.015, 0.05, 0.0195);
    const t = Math.min(1, tijd / 3.6), f = voor(c), k = glad(klem((t - 0.12) / 0.28, 0, 1)) * (1 - glad(klem((t - 0.72) / 0.22, 0, 1)));   // 0 = in rust, 1 = bij de mond
    const mix = (a, b) => a + (b - a) * k, anker = palmVan(c).lerp(mic, k), doel = heupPalm(c).lerp(lip(c).addScaledVector(f, Q.af), k);
    zetNaarJe(c, anker, doel, mix(Q.kantel0, Q.kantel), mix(Q.gier0, Q.gier), mix(Q.rol0, Q.rol));
    return { R: V(0, Q.op, 0).addScaledVector(rechts(c), mix(Q.zij0, Q.zij)).addScaledVector(f, -0.3 * (1 - k)) };
  } });
/** Aan de riem (zonder handen, hangt: true): de portofoon hangt met zijn riemclip aan de broekband op de rechterheup, de rug
 *  tegen het lijf, het display naar buiten, de antenne omhoog; de broekband zit in de gleuf van 3 mm tussen de rug en de clip.
 *  De huid van de heup wordt gemeten op het lijf van dit personage (een raster van stralen van opzij), dus hij hangt bij iedereen
 *  óp de heup. Hij hangt iets vóór de zijnaad (voorz), zodat de hangende arm er vrij langs kan. De armen doen wat de beweging doet.
 *  De toets meet (toets.js, opt.hangt): niet in het lijf, het lijf (de arm) niet in de portofoon, en niet zwevend. */
const RIEM = { hoog: 0.07, gat: 0.002, clipY: 0.088, voorz: 0.05 };
export const portofoonRiem = (o = {}) => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false, hangt: true,
  stap(c) {
    const Q = { ...RIEM, ...o }, zij = rechts(c), f = voor(c), L = rompVan(c), s = c.item.getWorldScale(V()).x;
    const heup = c.m.plek("DEF-hips"), mid = c.g.position.clone().addScaledVector(f, heup.clone().sub(c.g.position).dot(f) + Q.voorz).setY(heup.y + Q.hoog);
    // de huid achter de portofoon: achter de clip (de broekband zit in de gleuf, de clip dus hooguit 4 mm in de kleren) en achter
    // de rest van de rug (die mag het lijf hooguit 3 mm indrukken)
    let clip = -1, rest = -1; for (const dy of [-0.085, -0.06, -0.035, -0.015, 0, 0.015, 0.035]) for (const dz of [-0.025, -0.012, 0, 0.012, 0.025]) { const o0 = mid.clone().addScaledVector(zij, 0.6).add(V(0, dy, 0)).addScaledVector(f, dz), r = L.straal(o0, o0.clone().addScaledVector(zij, -0.6))[0]; if (!r) continue;
      if (dy >= -0.035 && Math.abs(dz) < 0.02) clip = Math.max(clip, 0.6 - r.t); else rest = Math.max(rest, 0.6 - r.t); }
    if (clip < 0) clip = 0.17; const buiten = Math.max(clip, rest - 0.003 - Q.gat);
    c.item.rotation.set(0, Math.atan2(zij.x, zij.z), 0);   // het display (+z) naar buiten
    c.item.position.copy(mid).addScaledVector(zij, buiten + (0.01915 + Q.gat) * s).add(V(0, -Q.clipY * s, 0)); c.item.updateMatrixWorld(true);
  } });
/** In de lader zetten: het laadstation (spullen/alecto-fr300oe-lader.glb) staat op de tafel van 76 cm, zo gedraaid dat de
 *  portofoon in de linker zitplaats met zijn display naar je toe staat. De hand (greep "boven": als bij vasthouden, maar hoger om
 *  het lijf, boven de rand van de lader) brengt hem van 14 cm erboven recht omlaag de zitplaats in en weer terug.
 *  t = 2: hij staat in de lader (de onderkant op de bodem van de zitplaats, 7 mm boven het blad). */
let laderBron = null;
const laadLader = () => (laderBron ??= import("../../src/lader.js").then(({ glbLader }) => glbLader.loadAsync(new URL("../../assets/spullen/alecto-fr300oe-lader.glb", import.meta.url).href)).then((g) => g.scene));
const ZIT = { pos: [-0.029, 0.007, 0], rot: -(Math.PI / 2 - 15 * Math.PI / 180) };   // zit-links in de lader (wordt uit het model gelezen zodra het geladen is)
export const portofoonLader = () => ({ duur: 4, clip: "zitten", modus: "wereld", trek: false, volg: false, sleutel: [2.0],
  stap(c, tijd) {
    const f = voor(c), r = rechts(c), s = c.item.getWorldScale(V()).x, hoek = c.g.rotation.y + Math.PI;
    const lader = c.hulp("lader", () => { const g = new THREE.Group(); laadLader().then((m) => { const k = m.clone(true); k.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); g.add(k); const z = k.getObjectByName("zit-links"); if (z) g.userData.zit = { pos: z.position.toArray(), rot: z.rotation.y }; }); return g; });
    const zit = lader.userData.zit ?? ZIT;
    // zittend aan de picknicktafel, zoals bij neerzetten: de bank onder het personage, het blad op 76 cm vóór de knieën
    const heup = c.m.plek("DEF-hips"), bank = c.hulp("bank", () => { const g = new THREE.Group(), hout = new THREE.MeshStandardMaterial({ color: "#7a5c3a", roughness: 0.85 });
      const z = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), hout); z.position.y = -0.02; g.add(z); for (const x of [-0.2, 0.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.25), hout); p.position.set(x, -0.52, 0); g.add(p); } return g; });
    bank.position.copy(heup).addScaledVector(f, -0.02).setY(heup.y - 0.1); bank.rotation.set(0, c.g.rotation.y, 0); bank.scale.set(1, 1, 1); bank.children.slice(1).forEach((p) => { p.scale.y = heup.y - 0.1 - c.g.position.y - 0.04; p.position.y = -0.04 - p.scale.y / 2; }); bank.updateMatrixWorld(true);
    buk(c, 0.15);
    const sch = c.m.plek("DEF-upper_armR"), op = c.g.position.clone().addScaledVector(f, sch.clone().sub(c.g.position).dot(f) + 0.5).addScaledVector(r, 0.08).setY(c.g.position.y + TAFEL + zit.pos[1] * s);
    const knie = Math.max(0.12, c.m.plek("DEF-shinR").sub(c.g.position).dot(f) + 0.1);   // het blad begint vóór de knieën
    const zet = (p) => { c.item.rotation.set(0, hoek, 0); c.item.position.copy(p); c.item.updateMatrixWorld(true); };
    const dz = binnenBereik(c, (d) => zet(op.clone().addScaledVector(f, -d)), Math.max(0, op.clone().sub(c.g.position).dot(f) - knie - 0.1)), plek = op.clone().addScaledVector(f, -dz);
    lader.rotation.set(0, hoek - zit.rot, 0); lader.position.copy(plek).sub(V(...zit.pos).multiplyScalar(s).applyAxisAngle(V(0, 1, 0), hoek - zit.rot)); lader.updateMatrixWorld(true);
    tafel(c, plek.clone().setY(0).addScaledVector(f, 0.2));
    const u = glad(klem((tijd - 0.4) / 1.4, 0, 1)) * (1 - glad(klem((tijd - 2.5) / 1.3, 0, 1)));   // 1 = in de lader
    zet(plek.clone().add(V(0, 0.14 * (1 - u) * s, 0)));
    return { R: V(0, -1, 0).addScaledVector(r, 0.7).addScaledVector(f, -0.3) };
  } });

/**
 * Aan één hand langs het lijf, hangend aan een greep of hengsel (draagmand met flesjes, emmer, tas): het voorwerp hangt loodrecht
 * (de zwaartekracht trekt het recht onder de vingers, het kantelt niet mee met de hand zoals bij inHand), de handpalm kijkt naar
 * het been, de arm hangt bijna gestrekt. Het voorwerp hangt zo ver naast het been dat het er net niet tegenaan komt: de huid
 * van het been wordt over de hoogte en de lengte van het voorwerp gemeten.
 */
export const aanHengsel = () => ({ duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false,
  stap(c) {
    const g = c.grepen?.[0]; if (!g) { zetItem(c, heupPalm(c)); return; }
    const k = g.hand, zij = k === "R" ? rechts(c) : rechts(c).negate(), f = voor(c), h = c.H?.[k], hs = h ? h.hb.getWorldScale(V()).x : 1, A = ((h?.la ?? 0.274) + (h?.lb ?? 0.273)) * hs;
    const s = c.item.getWorldScale(V()).x, half = c.half ?? V(0.1, 0.1, 0.1), pp = V().fromArray(g.palm.pos).multiplyScalar(s);
    // rechtop, om zijn as gedraaid tot de handpalm naar het lijf kijkt
    const n = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(g.palm.quat)).setY(0); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
    const hoek = Math.atan2(-zij.x, -zij.z) - Math.atan2(n.x, n.z); c.item.rotation.set(0, hoek, 0);
    // hoe ver steekt het voorwerp vanaf de handpalm naar het lijf, en hoe ver naar voren en achteren (in zijn eigen assen: n en dwars daarop)
    const d = V(n.z, 0, -n.x), naarLijf = Math.abs(n.x) * half.x + Math.abs(n.z) * half.z - pp.dot(n), lang = Math.abs(d.x) * half.x + Math.abs(d.z) * half.z;
    const sch = c.m.plek("DEF-upper_arm" + k), mid = c.g.position.clone().addScaledVector(f, sch.clone().sub(c.g.position).dot(f)), L = rompVan(c);
    const pols = 0.085 * hs, yPalm0 = sch.y - 0.95 * A - pols, onder = yPalm0 - pp.y, boven = onder + 2 * half.y * s;
    // de buitenkant van het lijf (romp en been) over de hoogte en lengte van het voorwerp
    let buiten = 0;
    for (let y = Math.max(c.g.position.y + 0.05, onder); y <= boven + 1e-6; y += 0.04) for (const z of [-lang, -lang / 2, 0, lang / 2, lang]) {
      const o = mid.clone().addScaledVector(f, z).addScaledVector(zij, 0.9).setY(y), r = L.straal(o, o.clone().addScaledVector(zij, -0.9))[0]; if (r) buiten = Math.max(buiten, 0.9 - r.t); }
    const zijPalm = Math.max(buiten + 0.02 + naarLijf, sch.clone().sub(mid).dot(zij) - 0.02), dx = zijPalm - sch.clone().sub(mid).dot(zij);
    const zak = Math.sqrt(Math.max(0.01, (0.95 * A) ** 2 - dx * dx)), palm = mid.clone().addScaledVector(zij, zijPalm).setY(sch.y - zak - pols);
    c.item.position.copy(palm.sub(pp.applyAxisAngle(V(0, 1, 0), hoek))); c.item.updateMatrixWorld(true);
    return { [k]: V(0, -1, 0).addScaledVector(zij, 0.35).addScaledVector(f, -0.4) };
  } });

// ---------- badmeesterfluitje (zwembad/fluitje.glb, 1-12): vasthouden en fluiten ----------
/** Een knoop van het voorwerp (bv. "mond") in de eigen assen van het voorwerp, of null. */
const knoopIn = (c, naam) => { const o = c.item.getObjectByName(naam); if (!o) return null; c.item.updateMatrixWorld(true); return c.item.worldToLocal(o.getWorldPosition(V())); };
/** Fluiten: het fluitje tussen duim en wijsvinger (knijpgreep), van vóór het lijf naar de mond en terug. Bij de mond ligt het mondstuk
 *  (knoop "mond", aan de +z-kant van het fluitje) op de lippen (mondMidden, 2 cm onder lip(): niet onder de neus), het fluitje recht
 *  naar voren (de +z-kant naar je toe). t ± 1,0–1,9 s: bij de mond (drie korte stoten).
 *  Zoals een badmeester het doet (Paul 2-12: "de vuist vóór neus en ogen ziet er raar uit"): de hand ONDER het fluitje, duim en
 *  wijsvinger aan de zijkanten van de bol, de elleboog laag en dicht bij het lijf (ez: hoe ver de elleboog opzij mag), het gezicht vrij.
 *  Daarvoor staat het fluitje bij de mond 0,4 rad gekanteld (de bol iets omlaag), 0,4 rad gedraaid en 0,6 rad gerold (kantel, gier, rol);
 *  in rust vóór het lijf rust = [kantel, gier, rol]. Gezocht over de greep en deze standen bij paul, bob, dave en wim
 *  (scratchpad fluit5/zoek.cjs): bij de mond ligt de handpalm 7,5-11 cm onder het hoofdbot en de elleboog 21-27 cm onder de schouder,
 *  en geen pols of onderarm over zijn grens. (Eerder: de hand kneep van bovenaf, de vuist voor neus en ogen, pols 86-97° gebogen.) */
export const fluiten = (o = {}) => ({ duur: 3, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [1.45],
  stap(c, tijd) {
    const Q = { kantel: 0.4, gier: 0.4, rol: 0.6, af: 0.032, dy: -0.02, rust: [1.3, 0.3, 0.2], ez: 0.3, ...o }, t = Math.min(1, tijd / 2.8), f = voor(c), k = glad(klem((t - 0.08) / 0.27, 0, 1)) * (1 - glad(klem((t - 0.72) / 0.22, 0, 1)));
    const mond = knoopIn(c, "mond") ?? vormVan(c).top, anker = palmVan(c).lerp(mond, k), doel = heupPalm(c).lerp(mondMidden(c, Q.dy).addScaledVector(f, Q.af), k), j = 1 - k;
    zetNaarJe(c, anker, doel, Q.kantel * k + Q.rust[0] * j, Q.gier * k + Q.rust[1] * j, Q.rol * k + Q.rust[2] * j);
    return { R: V(0, -1, 0).addScaledVector(rechts(c), 0.3 + (Q.ez - 0.3) * k).addScaledVector(f, -0.3 * j) };
  } });

// ---------- de vaste telefoon (5-12, wachtrij nr. 23: binnen/telefoon.glb, de hoorn los als binnen/telefoon-hoorn.glb) ----------
/**
 * Bellen: de hoorn van de vaste telefoon aan het oor. Het oorstuk (knoop "oor", de onderkant van de kap) ligt plat tegen het oor:
 * de plek van het oor wordt op de huid van het hoofd gemeten (een straal van opzij, `op` boven het hoofdbot = ooghoogte, `terug` achter
 * het midden), `kier` ervan af. (5-12: met `op` 3,5 cm lag de hoorn horizontaal van het oor naar de mond: het oor zit hoger, op neushoogte.) Het spreekstuk (knoop "mond") wijst naar een punt vóór de mond, iets opzij (`mondZij`, `mondVoor`).
 * In rust (begin en eind) ligt de hoorn horizontaal in de hand vóór het lijf, zoals bij vasthouden; ertussen gaat hij naar het oor.
 * De elleboog gaat omlaag en naar buiten, zoals bij iedereen die belt.
 */
const BEL = { op: 0.075, terug: 0.008, kier: 0.010, mondZij: 0.035, mondVoor: 0.03 };   // het oor: 7,5 cm boven het hoofdbot (kaakhoogte), ± 4,5 cm boven de mond
export const hoornAanOor = (o = {}) => ({ duur: 4, clip: "staan", modus: "wereld", trek: false, volg: false, sleutel: [2.0],
  stap(c, tijd) {
    const Q = { ...BEL, ...o }, g = c.grepen?.[0], k = g?.hand ?? "R", zij = k === "R" ? rechts(c) : rechts(c).negate(), f = voor(c), s = c.item.getWorldScale(V()).x;
    const t = Math.min(1, tijd / 4), u = glad(klem((t - 0.1) / 0.3, 0, 1)) * (1 - glad(klem((t - 0.75) / 0.2, 0, 1)));   // 0 = in rust, 1 = aan het oor
    // aan het oor
    const hoofd = c.m.plek("DEF-head").add(V(0, Q.op, 0)).addScaledVector(f, Q.terug);
    const r = rompVan(c).straal(hoofd.clone().addScaledVector(zij, 0.3), hoofd)[0], oor = hoofd.clone().addScaledVector(zij, (r ? 0.3 - r.t : 0.075) + Q.kier);
    const mond = lip(c).addScaledVector(zij, Q.mondZij).addScaledVector(f, Q.mondVoor);
    const oorL = knoopIn(c, "oor") ?? V(0.08, 0, 0), mondL = knoopIn(c, "mond") ?? V(-0.08, 0, 0), Y = zij.clone(), X = oor.clone().sub(mond).normalize();
    X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = V().crossVectors(X, Y);
    // langs de as van de hoorn (oor - mond in eigen assen) moet X liggen: de eigen as kan iets scheef staan (de handgreep is gebogen)
    const as = oorL.clone().sub(mondL).normalize(), q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), corr = new THREE.Quaternion().setFromUnitVectors(as, V(1, 0, 0));
    q1.multiply(corr); const p1 = oor.clone().sub(oorL.clone().multiplyScalar(s).applyQuaternion(q1));
    // in rust: horizontaal, de lengte dwars voor het lijf, de handpalm waar je iets vóór je lijf houdt
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, c.g.rotation.y, 0)), palm = g ? V().fromArray(g.palm.pos) : V();
    const p0 = heupPalm(c, k).sub(palm.clone().multiplyScalar(s).applyQuaternion(q0));
    c.item.quaternion.copy(q0).slerp(q1, u); c.item.position.copy(p0).lerp(p1, u); c.item.updateMatrixWorld(true);
    return { [k]: V(0, -1, 0).addScaledVector(zij, 0.5 + 0.3 * u).addScaledVector(f, -0.3 * (1 - u)) };
  } });
