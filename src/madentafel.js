// De madentafel (Paul 2-12: "Ook meer acties van kippen die maden eten etc. Dus ook daar een made bakje plaatsen. liefst op een tafeltje
// waar ze ook op springen"). Een klein kunststof tafeltje (assets/meubels/tafeltje.glb) met het open madenbakje (assets/aas/madenbakje-open.glb)
// erop. Plek (Paul 2-12, later): "Dat tafeltje met die maden dat moet op de steiger hè, dus als we steigertalk aan het doen zijn" en "het moet
// niet ineens tevoorschijn komen hè, tijdens de steigertalk komen die beesten erop af": het staat altijd op de middelste steiger (main.js),
// en alleen tijdens de steigertalk (W.talk.aan) hebben de kippen er echt trek in; daarbuiten komt er hooguit af en toe een langs (tafel.buiten). Kippen komen erop af, wachten om het tafeltje, springen
// fladderend op het blad (hooguit max_op tegelijk, elk op een eigen vaste plek, de kop naar het bakje), pikken maden en springen er weer af.
// Wie staat te wachten, jaagt soms een andere wachter weg. En als ze niet eten: krabbelen in het gras en een stofbad (alleen de bewegingen
// die het model heeft: lopen op de plaats + achteruit + pikken = krabbelen; hurken + wiebelen + stof + opstaan = stofbad).
// Alle getallen: assets/gedrag.json "dieren/kip.glb".tafel en .acties (elk dier zijn eigen vaste waarde in het bereik, R25).
// Zoals de pellets (nr. 77): een kip kiest één plek en houdt die vast tot hij klaar is of echt niet verder kan; nooit elke paar seconden opnieuw kiezen.
// De kippen zelf (src/kippen.js) slaan een kip met k.actie over; trap, water en de teckels gaan voor (dan laat deze module hem los).
import * as THREE from "three";
import { V, tussen, kortsteHoek, hoekNaar, afstandXZ } from "./wiskunde.js";

const draaiNaar = (g, yaw, dt, snel = 8) => { let d = kortsteHoek(yaw - g.rotation.y); g.rotation.y += d * Math.min(1, dt * snel); };

// standaardwaarden (als gedrag.json niets zegt); [laagste, hoogste] → per kip één vaste waarde
const STD_TAFEL = { kijkt_s: [15, 45], trek: [0.25, 0.8], ruikt_m: [8, 22], eet_s: [5, 14], wacht_s: [8, 20], jaagt: [0, 0.5], max_op: 2, max_rond: 3, buiten: 0.05 };   // buiten = de trek buiten de steigertalk (deel van trek)
const STD_ACTIES = { kijkt_s: [5, 12], krabbelt: [0.1, 0.35], krabbel_s: [3, 8], stofbad: [0.02, 0.1], stofbad_s: [8, 18] };
const R_OP = 0.17;     // de plek van een kip op het blad: 17 cm uit het midden; gemeten: de snavel komt bij het pikken 12,6 cm voor de kip op het blad, dus 4,4 cm uit het midden in het bakje (elk aan zijn eigen kant)
const R_WACHT = 0.68;  // de wachtplekken om het tafeltje (op het gras)

/** lx, lz, r = de plek in domeinmaat en de draai (huis-assen). */
/** via = { lx, lz } (domeinmaat, optioneel): de toegang over het gras; een kip van verder weg loopt eerst daarheen en dan recht naar het tafeltje
 *  (de kippen lopen in een rechte lijn: langs de oever liepen ze vast op hengels, stoelen en struiken; de steiger, Paul 2-12). */
export async function maakMadentafel({ scene, dom, W, kippen, fx, laad, lx, lz, r = 0, via = null }) {
  const [taf, mad] = await Promise.all([laad("meubels/tafeltje.glb"), laad("aas/madenbakje-open.glb")]);
  const t = taf.scene, w = dom.wereld(lx, 0, lz), yaw = dom.yaw + r, as = V(Math.cos(yaw), 0, -Math.sin(yaw)), dw = V(Math.sin(yaw), 0, Math.cos(yaw));
  t.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  // op de grond: het laagste van de vier poten (geen poot in de lucht; op een helling zakt de hoogste een paar mm in het gras)
  let y0 = Infinity; for (const a of [-1, 1]) for (const b of [-1, 1]) y0 = Math.min(y0, W.vloer(w.x + as.x * a * 0.28 + dw.x * b * 0.28, w.z + as.z * a * 0.28 + dw.z * b * 0.28));
  t.position.set(w.x, y0, w.z); t.rotation.y = yaw; scene.add(t); t.updateMatrixWorld(true);
  // het blad gemeten op het model (R16): stralen recht omlaag; hoogte = het midden, halve maat = tot waar de straal nog raakt
  const rc = new THREE.Raycaster(), raak = (x, z) => { rc.set(V(x, y0 + 2, z), V(0, -1, 0)); return rc.intersectObject(t, true)[0]?.point.y ?? null; };
  const top = raak(w.x, w.z) ?? y0 + 0.5;
  const half = (d) => { let h = 0; for (let s = 0.02; s < 0.6; s += 0.01) { const y = raak(w.x + d.x * s, w.z + d.z * s); if (y == null || Math.abs(y - top) > 0.01) break; h = s; } return h; };
  const HA = Math.min(half(as), half(as.clone().negate())), HD = Math.min(half(dw), half(dw.clone().negate()));
  const opBlad = (x, z, m = 0) => { const dx = x - w.x, dz = z - w.z; return Math.abs(dx * as.x + dz * as.z) < HA - m && Math.abs(dx * dw.x + dz * dw.z) < HD - m; };
  // het bakje midden op het blad, met de kruipende maden
  const bak = mad.scene; bak.traverse((o) => { if (o.isMesh) o.castShadow = true; }); bak.position.set(w.x, top, w.z); bak.rotation.y = yaw + 0.7; scene.add(bak);
  const mixer = new THREE.AnimationMixer(bak), kruip = mad.animations.find((a) => a.name === "kruipen"); if (kruip) mixer.clipAction(kruip).play();
  // hard (R28: blok): niemand loopt erdoor; en het blad is vloer: wie (of wat) erop staat, staat óp het blad (W.vloer, ook voor de waakhond)
  W.blokNeem?.(t); const vloerF = (x, z) => (opBlad(x, z) ? top : null); W.extraVloer.push(vloerF);
  // plekken: max_op op het blad (gelijk verdeeld; bij 2 recht tegenover elkaar), 6 wachtplekken op het gras (om de 60°)
  const rond = [0, 1, 2, 3, 4, 5].map((i) => { const a = yaw + 0.5 + (i * Math.PI) / 3, p = V(w.x + Math.sin(a) * R_WACHT, 0, w.z + Math.cos(a) * R_WACHT); return { a, p, kip: null, ok: kippen.mag(p.x, p.z) }; });
  const midden = V(w.x, top, w.z), viaP = via ? dom.wereld(via.lx, 0, via.lz) : null;
  // de opstap: het dek van de steiger ligt ± 40 cm boven het gras ervoor (gemeten 2-12: gras 23 cm, dek 64 cm), te hoog om op te lopen (W.magLoper).
  // Op de lijn van het tafeltje naar via: dekP = net op het dek, grasP = net ervoor in het gras; daar springt een kip fladderend op en af.
  let dekP = null, grasP = null;
  if (viaP) { const L = afstandXZ(viaP, w), punt = (f) => ({ x: w.x + ((viaP.x - w.x) * f), z: w.z + ((viaP.z - w.z) * f) }); let fd = null;
    for (let f = 0; f <= 1; f += 0.02 / L) { const q = punt(f); if (W.opSteiger(q.x, q.z) != null) fd = f; else if (fd != null) { for (let g = f; g <= 1; g += 0.02 / L) { const r = punt(g); if (kippen.mag(r.x, r.z)) { grasP = punt(Math.min(1, g + 0.12 / L)); break; } } break; } }
    if (fd != null && grasP) dekP = punt(Math.max(0, fd - 0.15 / L)); else grasP = null; }

  // de aard van elke kip (R25): eigen vaste waarden
  const G = W.gedrag?.["dieren/kip.glb"] ?? {};
  const rol = (std, deel) => { const a = {}; for (const [n, v] of Object.entries({ ...std, ...(deel ?? {}) })) if (Array.isArray(v)) a[n] = tussen(v[0], v[1]); else if (typeof v === "number") a[n] = v; return a; };
  const aard = (k) => (k.mt ??= { t: rol(STD_TAFEL, G.tafel), x: rol(STD_ACTIES, G.acties), kijk: 0, akijk: 0 });
  const MAX_OP = Math.max(1, Math.min(3, Math.round(rol(STD_TAFEL, G.tafel).max_op))), MAX_ROND = Math.round(rol(STD_TAFEL, G.tafel).max_rond);
  // bij 2 recht tegenover elkaar: bij 120° raakten de haan en een kip elkaar (beeld lokaal 2-12)
  const op = Array.from({ length: MAX_OP }, (_, i) => { const a = yaw + 0.5 + (i * 2 * Math.PI) / MAX_OP; return { a, p: V(w.x + Math.sin(a) * R_OP, top, w.z + Math.cos(a) * R_OP), kip: null }; });
  { for (const k of kippen.lijst) { const m = aard(k); m.kijk = m.t.kijkt_s * Math.random(); m.akijk = m.x.kijkt_s * Math.random(); } }

  const bezig = new Set(), tel = { op: 0, gesprongen: 0, gegeten: 0, gejaagd: 0, krabbel: 0, stofbad: 0 };
  const duur = (k, n) => k.acties[n]?.getClip().duration ?? 1;
  const speel = (k, n, s = 1) => kippen.speel(k, n, s);
  /** Laat een kip los: terug naar het gewone kippenleven (src/kippen.js). */
  const los = (k, ren = false) => { const S = k.actie; if (S?.wacht) S.wacht.kip = null; if (S?.op) S.op.kip = null; k.actie = null; bezig.delete(k); k.g.rotation.x = k.g.rotation.z = 0;
    const p = k.g.position, a = Math.random() * 6.283, d = ren ? 3 : tussen(1, 2.5), doel = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d };
    k.doel = kippen.mag(doel.x, doel.z) ? doel : kippen.plek(); k.wacht = ren ? 0 : tussen(0.3, 1.5); k.v = 0; k.ren = ren ? 1 : 0; k.fladder = ren ? 0.5 : 0; if (k.mt) k.mt.kijk = k.mt.t.kijkt_s * tussen(0.8, 1.6); };
  const vrijeKip = (k) => !k.actie && !k.vlucht && !k.nat && k.g.visible && !k.ren && !k.lok && !k.eet;
  /** Lopen naar q (op het gras), met de gewone stapjes van de kippen. Geeft "er" (aangekomen), "vast" of null (onderweg). */
  const loop = (k, q, dt, ren = false) => { const p = k.g.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 0.06) { k.v = 0; return "er"; }
    const snel = (ren ? 2.4 : 0.55) * (k.tempo ?? 1), s = Math.min(l, snel * dt), nx = p.x + (dx / l) * s, nz = p.z + (dz / l) * s;
    if (kippen.mag(nx, nz) || l < 0.3) { p.x = nx; p.z = nz; k.v = snel; k.actie.vast = 0; } else { k.v = 0; if ((k.actie.vast = (k.actie.vast ?? 0) + dt) > 1.2) return "vast"; }
    draaiNaar(k.g, Math.atan2(dx, dz), dt); p.y = kippen.grond(p.x, p.z, k.g.rotation.y); speel(k, ren ? "rennen" : "lopen", ren ? 1.1 : 1.3); return null; };
  const spring = (k, naar, yNaar, f0) => ({ van: k.g.position.clone(), naar: V(naar.x, yNaar, naar.z), f: 0, dur: 0.55 / Math.min(1.25, k.tempo ?? 1), f0 });
  const hop = (k, S, naar, dan) => { S.fase = "hop"; S.dan = dan; S.sp = spring(k, naar, kippen.grond(naar.x, naar.z), 0); };

  // ---------- naar het tafeltje ----------
  const kiesWacht = (k) => { let b = null, bd = Infinity; for (const s of rond) { if (s.kip || !(s.ok = kippen.mag(s.p.x, s.p.z) && !W.fys?.dingen.some((d) => afstandXZ(d.body.position, s.p) < 0.3))) continue;   /* elke keer opnieuw: op de steiger staan losse emmers, een krukje, en tijdens de steigertalk de stoelen */ const d = s.p.distanceTo(V(k.g.position.x, 0, k.g.position.z)); if (d < bd) { bd = d; b = s; } } return b; };
  const naarTafel = (k) => { const s = kiesWacht(k); if (!s) return false; s.kip = k; k.actie = { soort: "tafel", fase: "loopt", wacht: s, op: null, t: 0, pad: dekP && W.opSteiger(k.g.position.x, k.g.position.z) == null ? (afstandXZ(k.g.position, w) > afstandXZ(viaP, w) ? [viaP, grasP] : [grasP]) : null, ren: Math.random() < 0.35 && k.g.position.distanceTo(s.p) > 3 }; bezig.add(k); return true; };
  const opVrij = (s) => { if (op.filter((o) => o.kip).length >= MAX_OP) return null;
    if (MAX_OP === 1) { const o = op[0]; o.a = s.a; o.p.set(w.x + Math.sin(s.a) * R_OP, top, w.z + Math.cos(s.a) * R_OP); return o; }   // één plek op het blad: aan de kant van wie wacht (op de steiger zijn niet alle wachtplekken bruikbaar)
    let b = null, bd = Infinity; for (const o of op) { if (o.kip) continue; let d = Math.abs(kortsteHoek(o.a - s.a)); if (d < bd) { bd = d; b = o; } } return bd < 1.1 ? b : null; };
  /** Een landingsplek op het gras: naar buiten vanaf zijn plek op het blad, vrij van de wachters. */
  const afPlek = (k, weg = null) => { const p = k.g.position, a0 = weg ? hoekNaar(weg, p) : hoekNaar(midden, p);
    for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2]) { const a = a0 + da + tussen(-0.15, 0.15), r = tussen(0.85, 1.1), x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r;
      if (kippen.mag(x, z) && !rond.some((s) => s.kip && s.kip !== k && Math.hypot(s.p.x - x, s.p.z - z) < 0.35)) return { x, z }; } return null; };
  function stapTafel(k, S, dt, speler) {
    const p = k.g.position, a = k.mt.t;
    const schrik = speler && speler.v > 2.5 && afstandXZ(p, speler) < 2.6;
    if (S.fase === "loopt") { if (schrik) return los(k, true); if (S.pad?.length) { const q = S.pad[0], r = loop(k, q, dt, S.ren); if (r === "vast" || (S.t += dt) > 60) return los(k); if (r === "er" || afstandXZ(p, q) < 0.3) { S.pad.shift(); if (!S.pad.length) hop(k, S, dekP, "loopt"); } return; }   // eerst over het gras naar de opstap, dan de steiger op
      const r = loop(k, S.wacht.p, dt, S.ren); if (r === "vast" || (S.t += dt) > 60) return los(k); if (r === "er") { S.fase = "wacht"; S.t = 0; S.pik = tussen(0.5, 2); } return; }
    if (S.fase === "wacht") { if (schrik) return los(k, true); S.t += dt; k.v = 0; draaiNaar(k.g, hoekNaar(p, midden), dt, 5); p.y = kippen.grond(p.x, p.z, k.g.rotation.y);
      const o = opVrij(S.wacht); if (o && S.t > 0.6) { o.kip = k; S.op = o; S.wacht.kip = null; S.wacht = null; S.fase = "omhoog"; S.sp = spring(k, o.p, top, 0); kippen.geluid?.("tok"); return; }
      // wegjagen: een andere wachter vlakbij, en deze is er de kip naar
      if (S.t > 1.5 && Math.random() < a.jaagt * dt * 0.4) { const ander = [...bezig].find((q) => q !== k && q.actie?.fase === "wacht" && q.g.position.distanceTo(p) < 1.1); if (ander) { S.fase = "jaagt"; S.prooi = ander; S.terug = S.wacht.p; S.t = 0; los(ander, true); ander.fladder = 0.8; tel.gejaagd++; kippen.geluid?.("kakel"); return; } }
      if ((S.pik -= dt) <= 0) S.pik = tussen(1, 3); speel(k, S.pik > 1 ? "pikken" : "staan");   // pikt wat er naast het bakje gevallen is
      if (S.t > a.wacht_s) los(k); return; }
    if (S.fase === "jaagt") { S.t += dt; const q = S.prooi.g.position; if (S.t < 0.7 && p.distanceTo(q) > 0.35) { loop(k, q, dt, true); k.fladder = 0.3; speel(k, "fladder", 1.3); } else { S.fase = "loopt"; S.t = 0; S.ren = false; } return; }
    // de steiger op of af: één fladdersprong (zie dekP/grasP); dan verder met S.dan ("loopt", of "los" = terug naar het gewone kippenleven)
    if (S.fase === "hop") { const J = S.sp; J.f = Math.min(1, J.f + dt / J.dur); p.lerpVectors(J.van, J.naar, J.f); p.y += Math.sin(J.f * Math.PI) * 0.25; draaiNaar(k.g, hoekNaar(J.van, J.naar), dt, 10); speel(k, "fladder", 1.6);
      if (J.f >= 1) { p.y = kippen.grond(p.x, p.z, k.g.rotation.y); if (S.dan === "los") return los(k); S.fase = S.dan; S.t = 0; } return; }
    // van de steiger af: naar de opstap lopen en eraf springen
    if (S.fase === "af") { const r = loop(k, dekP, dt); if (r === "vast" || (S.t += dt) > 30) return los(k); if (r === "er" || afstandXZ(p, dekP) < 0.25) hop(k, S, grasP, "los"); return; }
    if (S.fase === "omhoog" || S.fase === "omlaag") { const J = S.sp; J.f = Math.min(1, J.f + dt / J.dur); const f = J.f;
      p.lerpVectors(J.van, J.naar, f); p.y += Math.sin(f * Math.PI) * (S.fase === "omhoog" ? 0.22 : 0.12);
      k.g.rotation.y = hoekNaar(J.van, J.naar) + (S.fase === "omhoog" ? 0 : 0); k.g.rotation.x = (S.fase === "omhoog" ? -0.45 : 0.35) * Math.sin(f * Math.PI) + (S.fase === "omhoog" ? -0.06 : 0.06) * (1 - f);   // kop omhoog bij het opspringen, omlaag bij het afspringen
      speel(k, S.fase === "omhoog" ? "fladder" : "vallen", 1.6);
      if (f >= 1) { k.g.rotation.x = 0; if (S.fase === "omhoog") { p.y = top; S.fase = "op"; S.t = 0; S.eet = a.eet_s; S.pik = 0; S.pikt = false; tel.gesprongen++; } else { p.y = kippen.grond(p.x, p.z, k.g.rotation.y); S.op = null; if (dekP && !S.ren) { S.fase = "af"; S.t = 0; } else los(k, S.ren); } }
      return; }
    if (S.fase === "op") { S.t += dt; p.copy(S.op.p); p.y = top;
      const kijk = hoekNaar(p, midden) + (S.draai ?? 0); draaiNaar(k.g, kijk, dt, 4);
      // pikken in het bakje, af en toe even opkijken (een beetje opzij gedraaid) en slikken
      // met twee op het blad pikken ze om de beurt: wie niet pikt, kijkt met de kop opzij (anders raakten hun koppen elkaar boven het bakje; beeld lokaal 2-12)
      if ((S.pik -= dt) <= 0) { const ander = op.find((o) => o.kip && o.kip !== k && o.kip.actie?.fase === "op"), beurt = !ander || !ander.kip.actie.pikt;
        S.pikt = !S.pikt && beurt; S.pik = S.pikt ? tussen(1.5, 3.5) : tussen(0.6, 1.4); S.draai = S.pikt ? 0 : (Math.random() < 0.5 ? -1 : 1) * (ander ? tussen(0.55, 0.8) : tussen(0.1, 0.35)); if (S.pikt) tel.gegeten++; else if (Math.random() < 0.3) kippen.geluid?.("tok"); }
      speel(k, S.pikt ? "pikken" : "staan");
      if (S.t > S.eet || schrik) { const q = afPlek(k, schrik ? speler : null); if (q) { S.op.kip = null; S.fase = "omlaag"; S.ren = schrik; S.sp = spring(k, q, kippen.grond(q.x, q.z), 0); if (schrik) kippen.geluid?.("kakel"); } else S.eet += 1; }
      return; }
  }

  // ---------- krabbelen en stofbaden ----------
  const opGras = (x, z) => W.opSteiger(x, z) == null && W.opVlak?.(x, z) == null;
  function stapKrabbel(k, S, dt, speler) { const p = k.g.position; S.t += dt; S.f += dt;
    if ((speler && speler.v > 0.2 && afstandXZ(p, speler) < (speler.v > 2.5 ? 3.2 : 1.1)) || S.t > S.duur) return los(k);
    if (S.stuk === "krab") { speel(k, "lopen", 2.1); k.v = 0; if (Math.random() < dt * 4) fx?.deeltje(V(p.x + Math.sin(k.g.rotation.y) * -0.05, p.y + 0.02, p.z + Math.cos(k.g.rotation.y) * -0.05), { leven: 0.5, kleur: "#7a6a4a", r0: 0.015, r1: 0.04, v: V(tussen(-0.2, 0.2), tussen(0.2, 0.5), tussen(-0.2, 0.2)), g: 1.5, a: 0.6 });
      if (S.f > S.lang) { S.stuk = "stap"; S.f = 0; } }
    else if (S.stuk === "stap") { speel(k, "lopen", 1.2); const yw = k.g.rotation.y, nx = p.x - Math.sin(yw) * 0.3 * dt, nz = p.z - Math.cos(yw) * 0.3 * dt; if (kippen.mag(nx, nz)) { p.x = nx; p.z = nz; } if (S.f > 0.3) { S.stuk = "pik"; S.f = 0; S.lang = tussen(0.6, 1.4); } }   // een stapje achteruit, dan kijken wat er ligt
    else { speel(k, "pikken"); if (S.f > S.lang) { S.stuk = "krab"; S.f = 0; S.lang = tussen(0.5, 1); k.g.rotation.y += tussen(-0.5, 0.5); } }
    p.y = kippen.grond(p.x, p.z, k.g.rotation.y) + (S.stuk === "krab" ? 0.01 : 0); }   // trappelen op de plaats zakt 1 cm dieper dan lopen (gemeten): even op
  function stapStofbad(k, S, dt, speler) { const p = k.g.position; S.t += dt;
    if (speler && speler.v > 0.2 && afstandXZ(p, speler) < (speler.v > 2.5 ? 3.2 : 1.1)) { k.g.rotation.z = 0; return los(k, true); }
    if (S.stuk === "zak") { speel(k, "zak"); if (S.t > duur(k, "zak") * 0.95) { S.stuk = "bad"; S.t = 0; } }
    else if (S.stuk === "bad") { speel(k, "zit"); k.g.rotation.z = Math.sin(S.t * 5.5) * 0.05; k.g.rotation.y += Math.sin(S.t * 1.3) * 0.25 * dt;
      if (Math.random() < dt * 5) { const a = Math.random() * 6.283; fx?.deeltje(V(p.x + Math.sin(a) * 0.12, p.y + 0.05, p.z + Math.cos(a) * 0.12), { leven: tussen(0.8, 1.4), kleur: Math.random() < 0.5 ? "#8b7650" : "#a59070", r0: 0.03, r1: 0.14, v: V(Math.sin(a) * 0.4, tussen(0.3, 0.8), Math.cos(a) * 0.4), g: 0.6, a: 0.45 }); }
      if (S.t > S.duur) { S.stuk = "schud"; S.t = 0; k.g.rotation.z = 0; } }
    else { speel(k, "staan"); if (S.t > 0.6) return los(k); }   // opstaan (de vleugelklap "flap" zakt tot 7,6 cm door de grond: niet gebruikt)
    p.y = kippen.grond(p.x, p.z, k.g.rotation.y) + (S.stuk === "bad" ? 0.01 : 0); }

  return {
    /** (Bob 5-12) het tafeltje wordt opgepakt: elke kip laat het los (wie erop staat, springt eraf: valt gewoon), het tafeltje en het bakje weg,
     *  niet meer hard en geen vloer meer. Neerzetten = een nieuw tafeltje op de nieuwe plek (main.js). */
    weg() { for (const k of kippen.lijst) if (k.actie && bezig.has(k)) { los(k); k.g.position.y = kippen.grond(k.g.position.x, k.g.position.z, k.g.rotation.y); }
      scene.remove(t, bak); W.blokWeg?.(t); const i = W.extraVloer.indexOf(vloerF); if (i >= 0) W.extraVloer.splice(i, 1); },
    tafeltje: t, bakje: bak, midden, top, blad: { HA, HD }, op, rond, tel, opBlad, opstap: { dekP, grasP },
    /** Elk beeld, na kippen.stap. speler = { x, z, v } of null (zoals bij de kippen). */
    stap(dt, speler) { mixer.update(dt); tel.op = op.filter((o) => o.kip).length;
      for (const k of kippen.lijst) {
        const S = k.actie;
        if (S && (k.vlucht || k.nat || !k.g.visible)) { if (S.wacht) S.wacht.kip = null; if (S.op) S.op.kip = null; k.actie = null; bezig.delete(k); k.g.rotation.z = 0; continue; }   // getrapt, in het water, gepakt: de rest gaat voor
        if (S) { if (S.soort === "tafel") stapTafel(k, S, dt, speler); else if (S.soort === "krabbel") stapKrabbel(k, S, dt, speler); else stapStofbad(k, S, dt, speler); k.mixer.update(dt); continue; }
        if (!vrijeKip(k)) continue; const m = aard(k), p = k.g.position;
        // naar het tafeltje? (ieder op zijn eigen moment, als het niet al vol is)
        if ((m.kijk -= dt) <= 0) { m.kijk = m.t.kijkt_s * tussen(0.6, 1.4); if (bezig.size < MAX_OP + MAX_ROND && afstandXZ(p, w) < m.t.ruikt_m && Math.random() < m.t.trek * (W.talk?.aan ? 1 : m.t.buiten) && naarTafel(k)) continue; }   // tijdens de steigertalk komen ze erop af (Paul 2-12)
        // staat hij op de steiger bij het tafeltje (eraf gesprongen, weggejaagd, gemept): af en toe eraf, over de opstap (anders bleef hij erop)
        if (dekP && Math.random() < dt * 0.3 && W.opSteiger(p.x, p.z) != null && afstandXZ(p, w) < 6) { k.actie = { soort: "tafel", fase: "af", t: 0 }; bezig.add(k); continue; }
        // staat hij stil: krabbelen of een stofbad
        if (k.v === 0 && k.wacht > 0.5 && (m.akijk -= dt) <= 0) { m.akijk = m.x.kijkt_s * tussen(0.6, 1.4); const g = opGras(p.x, p.z), u = Math.random();
          if (g && u < m.x.krabbelt) { k.actie = { soort: "krabbel", t: 0, f: 0, stuk: "krab", lang: tussen(0.5, 1), duur: m.x.krabbel_s * tussen(0.7, 1.3) }; tel.krabbel++; }
          else if (g && u < m.x.krabbelt + m.x.stofbad && afstandXZ(p, w) > 1.2) { k.actie = { soort: "stofbad", t: 0, stuk: "zak", duur: m.x.stofbad_s * tussen(0.7, 1.3) }; tel.stofbad++; } }
      }
    },
  };
}
