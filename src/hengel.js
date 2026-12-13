// Hengels en andere vismodellen (Sketchfab, CC BY 4.0; zie README). Overgenomen uit het vislevel van Fatbike Sniper.
import * as THREE from "three";
import { V, glad, tussen } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

// De bestanden hebben hun ware grootte en stand zelf (issue #16, regel R1; lokaal 1-12): het spel meet en schaalt ze niet meer.
// Tot 1-12 legde recht() ze hier recht en op maat (hoofdas uit de punten, schaal op een gevraagde lengte).

/** Laad de modellen; geeft { maakHengel, vorm(naam) } terug. */
/**
 * De werpmolen onder de hengel (de statische hengels vanaf de kant) (lokaal 30-11): de Penn Spinfisher VII 6500, assets/hengels/penn-spinfisher.glb.
 * Dat bestand heeft vaste assen en de ware grootte, dus hier wordt niets meer gemeten of geschaald: de oorsprong is het midden van de bovenkant
 * van de molenvoet (het platte plaatje dat in de reelhouder klemt), +y wijst naar de hengel, +z is de open voorkant van de spoel (naar de hengeltop),
 * +x is de slinger (links van een rechtshandige). links = true spiegelt hem voor een linkshandige (slinger rechts).
 * y = -0,019: de onderkant van de reelhouder onder de as van de hengel. Lege knopen 'lijn-uit' (lijnrol) en 'spoel-voor' voor de lijn naar het eerste oog.
 */
function molenOnder(bron, z, links = false, y = -0.019) {
  const g = new THREE.Group(); g.name = "molen"; const recht = bron.clone(true), gespiegeld = spiegelOpdruk(bron.clone(true)); recht.name = "molen-recht"; gespiegeld.name = "molen-links";
  g.add(recht, gespiegeld); g.position.set(0, y, z); zetLinks(g, links);
  return g;
}
/** Wim (linkshandig): de molen gespiegeld (slinger rechts), met de opdruk die wél leesbaar blijft (lokaal 1-12). */
function zetLinks(g, links) { g.scale.x = links ? -1 : 1; const r = g.getObjectByName("molen-recht"), l = g.getObjectByName("molen-links"); if (r && l) { r.visible = !links; l.visible = links; } }
/**
 * De opdruk (PENN, SPINFISHER VII 6500, HT-100: de stukken met een materiaal "opdruk-…") van een kopie van de molen in u omkeren,
 * binnen het eigen vlak van de textuur van elk stuk. Wordt de molen voor Wim gespiegeld (scale.x = -1), dan staat de tekst daardoor
 * weer goed om in plaats van in spiegelschrift (lokaal 1-12). Geeft o terug.
 */
export function spiegelOpdruk(o) {
  o.traverse((x) => { if (!x.isMesh || !/^opdruk/.test(x.material?.name ?? "") || !x.geometry.attributes.uv) return;
    const geo = x.geometry.clone(), uv = geo.attributes.uv; let a = Infinity, b = -Infinity; for (let i = 0; i < uv.count; i++) { a = Math.min(a, uv.getX(i)); b = Math.max(b, uv.getX(i)); }
    for (let i = 0; i < uv.count; i++) uv.setX(i, a + b - uv.getX(i)); uv.needsUpdate = true; x.geometry = geo; });
  return o;
}
export async function laadVisspullen(scene) {
  const M = {};
  // de visspullen staan sinds 1-12 in de map van wat ze zijn (regel R26): hengel en molen in hengels/, de stoel in meubels/, blik en krat in drank/
  const PAD = { hengel: "hengels/hengel.glb", molen: "hengels/molen.glb", stoel: "meubels/campingstoel.glb", blik: "drank/blik.glb", krat: "drank/krat.glb", karper: "vis/karper.glb" };
  await Promise.all(Object.entries(PAD).map(async ([n, pad]) => { M[n] = await laadGlb(pad); }));
  // de nieuwe molen voor onder de hengel (lokaal 30-11); op de telefoon de lichte uitvoering (regel R17)
  M.penn = await laadGlb("hengels/penn-spinfisher.glb", { tel: matchMedia("(pointer: coarse)").matches });
  for (const g of Object.values(M)) g.scene.traverse((o) => { if (o.isMesh) o.castShadow = true; });   // (13-12) niet meer altijd tekenen (frustumCulled stond uit): molen, stoel, blik en krat buigen niet, dus wat buiten beeld is, hoeft niet
  const HENGEL = 3.3;
  const molenVorm = M.molen.scene; // de reel bovenop: hengels/molen.glb, ± 17 cm, lengte langs +z, onderkant op 0 (maat en stand in het bestand, lokaal 1-12)
  /** lengte in meters; boven = reel bovenop (een werpmolen/baitcaster, zoals Bob en de anderen gebruiken); links = voor een linkshandige (Wim): de slinger van de molen eronder aan de andere kant (lokaal 30-11).
   *  dik = factor op de dikte van het bestand (1 = de stok van 3,30 m zoals hij is; tot 1-12 was het 0,5 van een ruwe maat). */
  const maakHengel = (LENGTE = HENGEL, { boven = false, dik = 1, links = false } = {}) => {
    // hengels/hengel.glb is de stok van 3,30 m op ware grootte: kolf in de oorsprong, top naar +z, molenkant en ogen naar -y, zonder de ingebouwde molen
    // (lokaal 1-12; tot dan rekende maakHengel hier de as uit het ruwe model, versmalde hem en knipte de molen eruit). Hier alleen nog lengte en dikte.
    let mesh = null; M.hengel.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
    const bronP = mesh.geometry.attributes.position, n = bronP.count, pos = new Float32Array(n * 3), lz = LENGTE / HENGEL;
    for (let i = 0; i < n; i++) pos.set([bronP.getX(i) * dik, bronP.getY(i) * dik, bronP.getZ(i) * lz], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(mesh.geometry.index);
    if (mesh.geometry.attributes.uv) geo.setAttribute("uv", mesh.geometry.attributes.uv);
    geo.computeVertexNormals();
    // (13-12) de stok buigt (buig), dus een ruime bol die elke bocht omvat: dan mag hij buiten beeld wegvallen (eerst werd hij altijd getekend, ook in de schaduw)
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.3 * LENGTE, 0.5 * LENGTE), 0.9 * LENGTE);
    const m = new THREE.Mesh(geo, mesh.material); m.castShadow = true;
    const g = new THREE.Group(); g.add(m); scene.add(g);
    // een echte molen onder het handvat (die van het hengelmodel is na het versmallen te klein om te zien)
    const onder = new THREE.Object3D(); onder.position.set(0, -0.1, 0.88 * (LENGTE / HENGEL)); g.add(onder);   // een punt onder de hengel: daar moet de molen hangen
    // boven (reel bovenop) blijft zoals het was (het oude molenmodel, nu hengels/molen.glb); eronder hangt de Penn Spinfisher in de reelhouder (op 0,88 m bij een hengel van 3,3 m), spoel naar de top (lokaal 30-11)
    let molenG = null;
    { if (boven) { const mo = new THREE.Group(); mo.add(molenVorm.clone()); mo.rotation.z = Math.PI; mo.position.set(0, 0.03, LENGTE * 0.12); g.add(mo); } else { molenG = molenOnder(M.penn.scene, 0.88 * (LENGTE / HENGEL), links); g.add(molenG); } }
    // Het handvat met de reelhouder is stijf: de hengel buigt pas voorbij de molen (lokaal 30-11). Eerst boog hij vanaf het eind van de kolf, waardoor de
    // reelhouder bij een beet of een dril onder de molen vandaan zakte: de molen leek stil te hangen en de hengel los te bewegen. De top zakt even ver als voorheen.
    const STIJF = boven ? LENGTE * 0.2 : 1.05 * (LENGTE / HENGEL);
    const y0 = Float32Array.from(geo.attributes.position.array);
    const h = { g, bocht: 0, top: new THREE.Vector3(),
      /** Voor een linkshandige (Wim) zit de slinger aan de andere kant. Roep aan als een ander de hengel pakt. (lokaal 30-11) */
      links(aan) { if (molenG) zetLinks(molenG, aan); },
      /** Buig de hengel (0 = recht): de top zakt, het meest aan het eind. */
      buig(k) { if (Math.abs(k - h.bocht) < 0.004) return; h.bocht = k; const q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const s = Math.max(0, (y0[i * 3 + 2] - STIJF) / (LENGTE - STIJF)); q.array[i * 3 + 1] = y0[i * 3 + 1] - k * LENGTE * s ** 2.0; } q.needsUpdate = true; },
      /** Leg hem neer: handvat op p, wijzend naar richting d. Geeft de top (in de wereld) terug. */
      leg(p, d) { g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 0, 1), d.clone().normalize()); const zij2 = V(0, 1, 0).applyQuaternion(g.quaternion); if (zij2.y < 0) g.rotateZ(Math.PI); g.updateMatrixWorld(true);
        if (!boven && onder.getWorldPosition(V(0, 0, 0)).y > V(0, 0, 0.88 * (LENGTE / HENGEL)).applyMatrix4(g.matrixWorld).y) { g.rotateZ(Math.PI); g.updateMatrixWorld(true); } /* de molen hangt altijd onder de hengel */ return h.top.set(0, -h.bocht * LENGTE, LENGTE * (1 - h.bocht * h.bocht * 0.6)).applyMatrix4(g.matrixWorld); }, lengte: LENGTE };
    return h;
  };
  /** Een kopie van een model, zoals het in het bestand staat (ware grootte, onderkant op 0; lokaal 1-12: geen lengte meer, het spel schaalt niet). */
  const vorm = (naam) => { const g = new THREE.Group(); g.add(M[naam].scene.clone(true)); return g; };
  return { maakHengel, vorm, karper: M.karper, HENGEL };
}

// ---------- de hengel in de hand (S12, S18; lokaal 1-12) ----------
// Waar de statische hengel zit t.o.v. het lijf, per houding. Het spel (src/main.js, src/zitten.js, src/steigertalk.js) en de greepbank
// (tools/greepbank/handelingen.js) gebruiken allebei deze tabel, zodat wat de greepbank meet (nergens door het lijf) ook zo in het spel staat.
// De handen komen er daarna met de grepen op (W.houd, assets/grepen.json "hengels/hengel.glb").
//   p     = de reelhouder (op MOLEN_Z van het eind van de kolf) t.o.v. het borstbeen (DEF-spine003): [opzij naar de kant van de hengelhand,
//           omhoog, naar voren], in meter bij Paul (een ander personage naar zijn armlengte)
//   steil = rad boven de horizon (π/2 = recht omhoog), gier = rad de top naar de andere kant (de kolf gaat dan naar buiten), bocht = hoe krom
// weg:  van de kant af lopen: één hand, de punt recht omhoog, de kolf hangt vóór de dij (Paul 30-11; tools/basis/onderzoek-hengel-houdingen.md (a))
// naar: naar de kant toe lopen (en staan aan de kant): de kolf onder de onderarm langs de heup, de punt 30° omhoog naar het water (b)
// zitten: op een stoel; de reelhouder boven de rechterknie, de kolf langs de buitenkant van de dij naar achteren, de punt 22° omhoog (d)
export const HOUDING = {
  weg: { p: [0.25, -0.22, 0.26], steil: 1.66, gier: 0.1, bocht: 0 },
  naar: { p: [0.33, -0.24, 0.26], steil: 0.55, gier: 0.2, bocht: 0.02 },
  zitten: { p: [0.33, -0.16, 0.38], steil: 0.38, gier: 0.25, bocht: 0.03 },
  // wachten aan de kant met twee handen (de linker aan de slinger): de hengel schuin vóór het lijf langs (gier 0,8), anders kan de andere hand
  // er niet bij; draai = 1: het lijf staat daarvoor een kwartslag gedraaid, zodat de hengel toch recht naar het water wijst (c). De stand is
  // die de greepbank (zoekStand) vond: beide handen erbij, polsen binnen de grenzen, hengel en molen vrij van het lijf.
  wachten: { p: [0.2, -0.13, 0.3], steil: 0.62, gier: 0.8, bocht: 0.02, draai: 1 },
};
/** Drillen (pompen): w = -1 (laag, indraaien) .. 1 (hoog, de hengel omhoog getrokken); bocht = hoe krom de vis hem trekt. */
export const drilHouding = (w, bocht = 0.22) => ({ p: [0.2 + 0.04 * Math.abs(w), -0.1 + 0.05 * Math.max(0, w) + 0.01 * Math.min(0, w), 0.3 + 0.04 * Math.min(0, w)], steil: 0.75 + 0.22 * w, gier: 0.75, bocht, draai: 1 });
/** Inwerpen over de kop met twee handen (de greepbank, handelingen.js hengelWerpen: klaar, op, achter, laden, duw, los, uit), t in s; los op 1,15 s.
 *  De standen zijn die de greepbank (zoekStand) bij Paul vond rond de wensen van hengelWerpen: beide handen erbij, hengel en molen vrij van het lijf. */
const WORP = [[0, { p: [0.28, 0.09, 0.4], steil: 0.9, gier: 0.1, bocht: 0.02 }], [0.25, null], [0.5, { p: [0.3, 0.2, 0.3], steil: 1.32, gier: 0.15, bocht: 0.01 }], [0.75, { p: [0.26, 0.34, 0.14], steil: 1.9, gier: 0.35, bocht: 0 }],
  [0.85, { p: [0.26, 0.34, 0.14], steil: 1.93, gier: 0.35, bocht: 0.05 }], [1.0, { p: [0.36, 0.28, 0.24], steil: 1.45, gier: 0.2, bocht: -0.04 }], [1.15, { p: [0.3, 0.2, 0.44], steil: 1.0, gier: 0.15, bocht: -0.06 }], [1.4, { p: [0.22, 0.01, 0.495], steil: 0.55, gier: 0.1, bocht: 0.02 }]];
WORP.forEach((k, i) => { k[1] ??= WORP[i - 1][1]; });
/** De worphouding op tijdstip t (s), vloeiend tussen de sleutelstanden. */
export function worpHouding(t) { let i = 1; while (i < WORP.length - 1 && t > WORP[i][0]) i++; const [t0, a] = WORP[i - 1], [t1, b] = WORP[i], u = glad((t - t0) / Math.max(1e-6, t1 - t0)); return mengHouding(a, b, u); }
/** Waar de reelhouder op de hengel zit (m van het eind van de kolf, bij een hengel van 3,30 m). */
export const MOLEN_Z = 0.88;
/** Een houding tussen a (u = 0) en b (u = 1). */
export const mengHouding = (a, b, u) => ({ p: a.p.map((x, i) => x + (b.p[i] - x) * u), steil: a.steil + (b.steil - a.steil) * u, gier: a.gier + (b.gier - a.gier) * u, bocht: a.bocht + (b.bocht - a.bocht) * u, draai: (a.draai ?? 0) + ((b.draai ?? 0) - (a.draai ?? 0)) * u });
/** Hoe het lijf moet staan (yaw) zodat de hengel in houding s naar richting yaw wijst (s.draai = 1; anders kijkt het lijf zelf die kant op). */
export const lijfYaw = (yaw, s, links = false) => yaw - (links ? -1 : 1) * (s.gier ?? 0) * (s.draai ?? 0);
const _o = new THREE.Vector3(0, 1, 0), _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
/** De armlengte van dit personage t.o.v. Paul (0,547 m van schouder tot pols), één keer gemeten. */
const armMaat = (m) => (m._armMaat ??= (() => { m.object.updateMatrixWorld(true); const a = m.plek("DEF-upper_armR"), b = m.plek("DEF-forearmR"), c = m.plek("DEF-handR"); return (a.distanceTo(b) + b.distanceTo(c)) / 0.547; })());
/**
 * Leg hengel h (uit maakHengel) in de houding s (zie HOUDING) bij personage m, dat naar yaw kijkt. links = linkshandig (Wim): alles
 * gespiegeld, de hengel in de linkerhand. Roep aan na mixer.update; daarna de handen met W.houd (modus "wereld"). Geeft de top (wereld).
 */
export function legInHand(h, m, yaw, s, links = false) {
  const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), zij = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(links ? -1 : 1), k = armMaat(m);
  m.object.updateMatrixWorld(true);
  const p = m.plek("DEF-spine003", _p).addScaledVector(zij, s.p[0] * k).addScaledVector(f, s.p[2] * k); p.y += s.p[1] * k;
  const kop = f.clone().multiplyScalar(Math.cos(s.gier)).addScaledVector(zij, -Math.sin(s.gier)), d = kop.clone().multiplyScalar(Math.cos(s.steil)).setY(Math.sin(s.steil)).normalize();
  const linksVan = _q.crossVectors(_o, kop).normalize(), y = new THREE.Vector3().crossVectors(d, linksVan).normalize(), x = new THREE.Vector3().crossVectors(y, d).normalize();
  h.buig(s.bocht); h.g.quaternion.setFromRotationMatrix(_m4.makeBasis(x, y, d)); h.g.position.copy(p).addScaledVector(d, -MOLEN_Z * (h.lengte / 3.3)); h.g.updateMatrixWorld(true);
  return h.top.set(0, -h.bocht * h.lengte, h.lengte * (1 - h.bocht * h.bocht * 0.6)).applyMatrix4(h.g.matrixWorld);
}
/** De ellebogen bij de hengel (voor W.houd, opt.buig): die van de hengelhand naar achteren en iets naar buiten (de onderarm in het verlengde
 *  van de kolf), de andere naar buiten. hoog = 0..1: de hengelhand komt omhoog (drillen, inwerpen). */
export function elleboogHengel(yaw, links = false, hoog = 0) {
  const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), zij = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar(links ? -1 : 1), k = links ? "L" : "R", a = links ? "R" : "L";
  return { [k]: new THREE.Vector3(0, -0.45 - 0.5 * hoog, 0).addScaledVector(zij, 0.45).addScaledVector(f, -1 + 1.3 * hoog), [a]: new THREE.Vector3(0, -0.7, 0).addScaledVector(zij, -0.9).addScaledVector(f, -0.3) };
}

// ---------- de vislijn en de beetmelder: één versie voor elke visplek (opruimen 2-12) ----------
// Tot 2-12 had elke visplek een eigen kopie (de steiger, een stoel, de groene boot, de hengels in het gras, de lijn van de speler), elk met
// andere getallen: doorhang 0,3 tot 0,7 m, vier kleuren, 3 tot 16 punten, en op de steiger trok de lijn bij een beet niet strak.
/** De vislijn: kleur, doorzichtigheid, punten; doorhang in rust en bij een beet (m, in het midden); diep = hoe ver de lijn naar
 *  een aas op de bodem het water in loopt voor hij uit beeld is (m; met het eind óp het water lag de lijn de laatste meters plat en zag je een lusje). */
export const LIJN = { kleur: "#d8e8c0", dekking: 0.7, punten: 16, rust: 0.3, beet: 0.05, diep: 0.4 };
let lijnMat = null;
/** Een nieuwe vislijn in de scene (verborgen tot hij gespannen wordt, zichtbaar = true om hem meteen te tonen). */
export function maakLijn(scene, zichtbaar = false) {
  lijnMat ??= new THREE.LineBasicMaterial({ color: LIJN.kleur, transparent: true, opacity: LIJN.dekking });
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: LIJN.punten }, () => V(0, 0, 0))), lijnMat);
  l.frustumCulled = false; l.visible = zichtbaar; scene.add(l); return l;
}
/** Span de lijn van de top naar het eind, met doorhang (m in het midden; LIJN.rust, LIJN.beet of een eigen waarde). diep: het eind zoveel
 *  onder het eindpunt (LIJN.diep voor een aas op de bodem). De lijn komt nooit lager dan zijn laagste eind (anders een lusje boven het water). */
export function spanLijn(lijn, top, eind, doorhang = LIJN.rust, diep = 0) {
  const p = lijn.geometry.attributes.position, n = p.count - 1, ey = eind.y - diep, laag = Math.min(top.y, ey);
  for (let i = 0; i <= n; i++) { const f = i / n, y = top.y + (ey - top.y) * f - Math.sin(f * Math.PI) * doorhang;
    p.setXYZ(i, top.x + (eind.x - top.x) * f, Math.max(y, laag), top.z + (eind.z - top.z) * f); }
  p.needsUpdate = true;
}

/** De beetmelder: piept zolang er een vis aan zit en laat na MELDER.los seconden los (de vis lost). Een meerval trekt hard: snel piepen;
 *  een andere vis (brasem, karper) trekt rustig: traag piepen. */
const MELDER = { snel: [0.08, 0.14], traag: [0.3, 0.6], los: 8, belT: [0.7, 1.2] };
/**
 * Een beetmelder voor één hengel. geluid = het geluid van het spel. los = na hoeveel seconden de vis lost (groter als je eerst naar de
 * hengel moet lopen); bel = er hangen bellen aan de hengel (Big Bells): die rinkelen mee.
 * m.beet = de vis (of null); m.t = hoe lang hij al trekt; m.aan = piept hij nu.
 */
export function maakMelder(geluid, { los = MELDER.los, bel = false } = {}) {
  const m = { beet: null, t: 0, duur: los, piepT: 0, belT: 0,
    get aan() { return !!m.beet; },
    /** Een vis pakt het aas (vis = { soort, lengte }); sec = hoe lang hij blijft trekken (standaard los). */
    start(vis, sec = los) { m.beet = vis; m.t = 0; m.duur = sec; m.piepT = 0; m.belT = 0; },
    /** Aangeslagen of opgeruimd: stil (elke piep is los, er loopt niets door). Geeft de vis terug. */
    stop() { const v = m.beet; m.beet = null; return v; },
    stap(dt) { if (!m.beet) return; m.t += dt;
      if ((m.piepT -= dt) <= 0) { geluid.speel("beetmelder", { gain: 0.9 }); m.piepT = tussen(...(m.beet.soort && m.beet.soort !== "Meerval" ? MELDER.traag : MELDER.snel)); }
      if (bel && (m.belT -= dt) <= 0) { geluid.speel("hengelbel", { gain: 0.8, rate: tussen(0.97, 1.03) }); m.belT = tussen(...MELDER.belT); }
      if (m.t > m.duur) m.beet = null; },   // na een tijdje laat hij los
  };
  return m;
}
