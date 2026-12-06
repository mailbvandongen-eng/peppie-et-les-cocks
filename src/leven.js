// Leven in de anderen (de Cocks die je niet speelt): ze kijken naar je als je in de buurt komt, nemen af en toe een slok
// (Wim van zijn Fristi, de rest bier), en als je bij ze staat kun je proosten: dan heffen ze hun drank naar je en tikt het glas.
// Alles met de bestaande bewegingen (bewegingen.glb) en armsturing (m.arm); de geluiden zijn echte opnames (Freesound, CC0).
import * as THREE from "three";
import { V, tussen, bereik, klem, glad, kortsteHoek, afstandXZ } from "./wiskunde.js";

const qY = new THREE.Quaternion(), qP = new THREE.Quaternion(), qPi = new THREE.Quaternion(), Y = V(0, 1, 0);

/**
 * fles: een model (Heineken) om in de hand te geven; tafelDrank(): het drankje op de picknicktafel dat nu zichtbaar is (of null);
 * geluid: { speel(naam, {gain}) }.
 */
export function maakLeven({ fles, fristi = null, tafelDrank, geluid, houd = null, gedrag = () => null, water = null, tafelBlad = () => null }) {
  const L = new Map();
  const staat = (w) => { let s = L.get(w); if (!s) L.set(w, (s = { kijk: 0, slokT: w.slokElke ? bereik(w.slokElke, 5) : tussen(6, 20), slok: -1, praat: 0, hand: null, proost: 0 })); return s; };
  const voor = (w) => V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y));
  const rechts = (w) => V(-Math.cos(w.g.rotation.y), 0, Math.sin(w.g.rotation.y));
  /** De lippen (wereld): m.lippen() (src/mensen.js, op het gezicht gemeten); zonder model-meting 11 cm vóór en 0,5 cm boven het hoofdbot (rechtop gemeten). */
  const lippen = (w) => w.m.lippen?.() ?? w.m.plek("DEF-head").addScaledVector(voor(w), 0.11).add(V(0, 0.005, 0));
  /** Waar de hand heen gaat bij een slok: 6 cm vóór, 3 cm rechts van en 7,5 cm onder de lippen (de drank zelf komt met zijn opening op de lippen, zie aanLip).
   *  Eerst een vaste 17 cm vóór en 7 cm onder het hoofdbot: rechtop dezelfde plek, maar met het hoofd voorover of opzij niet (dave-drinken 2-12). */
  const mond = (w) => lippen(w).addScaledVector(voor(w), 0.06).addScaledVector(rechts(w), 0.03).add(V(0, -0.075, 0));
  /** Een pad langs sleutelpunten [[t, punt], ...], vloeiend. */
  const pad = (t, l) => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const [t0, a] = l[i - 1], [t1, b] = l[i]; return a.clone().lerp(b, glad((t - t0) / Math.max(1e-6, t1 - t0))); } return l[l.length - 1][1].clone(); };

  /** Draai een bot om de verticale as van de wereld (na de mixer). */
  function draaiY(bot, hoek) {
    if (!bot || Math.abs(hoek) < 1e-4) return;
    bot.parent.getWorldQuaternion(qP); qPi.copy(qP).invert(); qY.setFromAxisAngle(Y, hoek);
    bot.quaternion.premultiply(qP).premultiply(qY).premultiply(qPi); bot.updateWorldMatrix(false, true);
  }
  const bot = (w, n) => { let b = null; w.m.object.traverse((o) => { if (!b && o.isBone && o.name === n) b = o; }); return b; };
  /** De drank die w nu in zijn hand heeft (s.inHand) laat hij los: een drankje van tafel gaat terug op zijn plek op tafel, zijn eigen fles gaat weg
   *  (zoals wie zit of weg is ook geen fles heeft); een slok of proost die bezig was, stopt. Eén opruimplek voor elke uitgang (lokaal 1-12: eerst bleef
   *  een flesje in de lucht hangen als iemand midden in een slok ging vechten, teruglopen, meelopen of opstaan). */
  function legWeg(w, s) {
    const d = s.inHand; s.inHand = null; s.slok = -1; s.wacht = 0; s.proost = 0; s.getikt = s.geslikt = false;
    if (!d) return;
    if (s.inHandTafel && s.rustTafel) { d.position.copy(s.rustTafel); if (s.rustTafelQ) d.quaternion.copy(s.rustTafelQ); else d.rotation.set(0, d.rotation.y, 0); d.updateMatrixWorld(true); } else d.visible = false;
  }

  /**
   * Een drank (flesje, blikje) in de rechterhand van m: de énige plek die dat doet (opruimen 2-12; eerst had elke plek eigen getallen: Dave bij het plassen
   * een vuist, aan het raam 6 cm onder de pols, de drone 6 cm, een echte medespeler 8 cm onder de pols met een open hand). De drank staat rechtop
   * (of kantel rad naar het gezicht) in de handpalm, en daarna gaat de hand er met de greep uit de greepbank omheen (assets/grepen.json, W.houd);
   * is er geen greep vastgelegd, dan de vuist van vroeger. Roep aan na mixer.update en na wat de arm nog stuurt.
   * opt: yaw = de kijkrichting; pols = op de pols zelf, zonder de draai van de pols (in rust: bij praten gebaart de pols mee en ging de fles door de lucht, S5);
   * lip = de lippen (wereld) en aan = 0..1: zo ver gaat de opening van de drank naar de lippen.
   */
  function inHand(m, drank, { yaw, pols = false, kantel = 0, lip = null, aan = 0 } = {}) {
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(-Math.cos(yaw), 0, Math.sin(yaw)), hoog = (drank.userData.hoog ??= new THREE.Box3().setFromObject(drank).getSize(V()).y);
    const h = pols ? m.plek("DEF-handR").add(V(0, 0.03, 0)) : m.plek("DEF-handR").lerp(m.plek("DEF-f_middle01R"), 0.55);   // de handpalm: tussen pols en middelvinger
    drank.position.copy(h).add(V(0, -0.45 * hoog, 0)).addScaledVector(f, 0.03); drank.rotation.set(-kantel, yaw, 0, "YXZ");
    if (lip && aan > 0) { const op = V(0, 1, 0).applyQuaternion(drank.quaternion); drank.position.lerp(lip.clone().addScaledVector(f, 0.005).addScaledVector(op, -hoog), Math.min(1, aan)); }   // de opening 5 mm vóór de lippen (src/mensen.js lippen)
    drank.updateMatrixWorld(true);
    if (!houd?.(m, drank, drank.userData.pad ?? "drank/heineken-fles.glb", kantel > 0.07 ? "drinken" : "vasthouden", { modus: "wereld", trek: false, volg: false, buig: { R: V(0, -1, 0).addScaledVector(r, 0.6) } })) m.vuist("R");
  }

  // ---------- gebaren met de vrije hand (Bob 4-12, "praten met een biertje in de hand"; issue #18) ----------
  // Wie praat (houding praten of zittenPraten), houdt zijn drank rechts (zie inHand) en vertelt met zijn linkerhand: uitleggen met een open hand
  // (handpalm omhoog, een paar tikjes in de maat), wijzen naar het water, een wegwerpgebaar, de schouders ophalen, en met een vinger tellen/prikken.
  // Bij Wim (linkshandig, assets/gedrag.json "linkshandig") is dat zijn sterke hand. De bibliotheek (Universal Animation Library 1 en 2) heeft geen
  // losse gebaren-clips voor één arm (alleen Idle_Talking_Loop en Sitting_Talking_Loop, die beide armen bewegen): de gebaren zijn daarom sleutelpunten
  // voor de hand met de bestaande armsturing (m.arm), gemeten vanaf de eigen schouder in armlengtes, zodat ze bij elk lijf passen. Tussen twee gebaren
  // doet de arm wat de beweging doet. Hoe groot, hoe vlot, hoe vaak en welke gebaren: per persoon in assets/gedrag.json ("mensen".gebaren).
  // Zittend (picknicktafel, steigertalk) kleiner en hoger (boven het tafelblad). De hand blijft buiten het lijf (de buik op de huid gemeten) en weg van de fles.
  const VRIJ = "L";   // de drank zit altijd rechts (inHand), dus gebaren doet de linkerhand
  /** Sleutelpunten per gebaar: [t (0..1), [voor, opzij naar buiten, omhoog] in armlengtes vanaf de schouder]; null = waar de beweging de hand nu heeft.
   *  d = de richting van de vingers, n = waar de handpalm naar wijst (zelfde assen); vorm = de vingers. */
  const GEBAAR = {
    uitleg: { duur: [1.8, 2.8], vorm: "open", d: [0.85, 0.3, 0.1], n: [0.1, -0.45, 0.85],
      keys: [[0, null], [0.22, [0.52, 0.12, -0.44]], [0.36, [0.5, 0.16, -0.37]], [0.5, [0.53, 0.21, -0.45]], [0.64, [0.5, 0.26, -0.38]], [0.8, [0.5, 0.3, -0.43]], [1, null]] },
    wijs: { duur: [1.6, 2.3], vorm: "wijs", keys: null /* naar het water: zie kiesWijs */ },
    weg: { duur: [1.1, 1.6], vorm: "open", d: [0.3, 0.85, -0.35], n: [-0.3, 0.1, -0.9],
      keys: [[0, null], [0.25, [0.42, 0.02, -0.34]], [0.42, [0.48, 0.58, -0.6]], [0.7, [0.46, 0.6, -0.64]], [1, null]] },
    schouders: { duur: [1.4, 2.0], vorm: "open", d: [0.75, 0.6, 0.05], n: [0, 0, 1], schouder: true,
      keys: [[0, null], [0.28, [0.32, 0.42, -0.6]], [0.65, [0.34, 0.45, -0.58]], [1, null]] },
    // (Bob 4-12, ref/video-mening.mp4) uitbundig, vooral Dave: zwaaien boven zijn hoofd, juichen met de vuist, dirigeren bij het meezingen, en een dansje.
    // lijf = het bovenlijf doet mee: "lach" (hoofd achterover, schudt), "zing" (wiegt), "dans" (heupen heen en weer, veren). Alleen wie ze in zijn profiel heeft.
    zwaai: { duur: [1.8, 2.6], vorm: "open", d: [0.1, 0.2, 1], n: [1, 0, 0], lijf: "lach",
      keys: [[0, null], [0.18, [0.2, 0.45, 0.5]], [0.32, [0.25, 0.12, 0.58]], [0.46, [0.2, 0.5, 0.5]], [0.6, [0.25, 0.14, 0.58]], [0.76, [0.2, 0.48, 0.48]], [1, null]] },
    juich: { duur: [1.4, 2.0], vorm: "vuist", d: [0.1, 0, 1], n: [1, 0, 0], lijf: "lach",
      keys: [[0, null], [0.2, [0.3, 0.3, 0.02]], [0.35, [0.22, 0.3, 0.6]], [0.5, [0.3, 0.3, 0.04]], [0.65, [0.22, 0.3, 0.62]], [1, null]] },
    dirigeer: { duur: [2.2, 3.2], vorm: "open", d: [0.85, 0.3, 0.2], n: [0.1, -0.3, 0.9], lijf: "zing",
      keys: [[0, null], [0.18, [0.42, 0.65, -0.05]], [0.36, [0.52, 0.1, 0.1]], [0.54, [0.42, 0.7, 0.0]], [0.72, [0.52, 0.12, 0.12]], [1, null]] },
    dans: { duur: [4.5, 6.5], vorm: "vuist", d: [0.1, 0, 1], n: [1, 0, 0], lijf: "dans", staand: true,
      keys: [[0, null], [0.1, [0.3, 0.35, 0.0]], [0.2, [0.25, 0.35, 0.45]], [0.3, [0.3, 0.35, 0.0]], [0.4, [0.25, 0.35, 0.45]], [0.5, [0.32, 0.5, 0.1]], [0.6, [0.25, 0.35, 0.5]], [0.7, [0.3, 0.35, 0.0]], [0.8, [0.25, 0.35, 0.45]], [1, null]] },
    tel: { duur: [1.3, 1.9], vorm: "wijs", d: [0.55, 0.15, 0.8], n: [0.75, -0.3, -0.1],
      keys: [[0, null], [0.25, [0.46, 0.1, -0.3]], [0.42, [0.49, 0.11, -0.25]], [0.58, [0.46, 0.12, -0.31]], [0.74, [0.49, 0.13, -0.26]], [1, null]] },
  };
  /** Per persoon uit assets/gedrag.json, anders "standaard". */
  const gp = (w) => { const G = gedrag?.() ?? {}; return { ...(G.standaard ?? {}), ...(G[w.m.naam] ?? {}), zit: G.zit_factor ?? 0.6 }; };
  /** De rusthouding van de vingers (zoals in het model gebouwd: gestrekt), per bot uit de bindhouding van het skelet; één keer per mens. */
  const strekt = new WeakMap();
  function bindVingers(m) { let b = strekt.get(m); if (b) return b; b = new Map(); let sk = null; m.object.traverse((o) => { if (!sk && o.isSkinnedMesh) sk = o.skeleton; });
    if (sk) { const wereld = new Map(); sk.bones.forEach((bn, i) => wereld.set(bn, sk.boneInverses[i].clone().invert()));
      for (const bn of sk.bones) { if (!/^DEF-(f_\w+|thumb)\d\dL$/.test(bn.name) || !wereld.has(bn.parent)) continue; const q = new THREE.Quaternion(); wereld.get(bn.parent).clone().invert().multiply(wereld.get(bn)).decompose(V(), q, V()); b.set(bn.name, { bot: bn, q }); } }
    strekt.set(m, b); return b; }
  /** De vingers van de vrije hand: "open" (gestrekt, wat ontspannen), "wijs" (wijsvinger gestrekt, de rest gebogen); k = hoeveel (0..1). Na de vuist van de beweging. */
  function vingers(m, vorm, k) { if (k <= 0.01) return; const b = bindVingers(m), nu = new Map(); for (const [n, x] of b) nu.set(n, x.bot.quaternion.clone());
    if (vorm === "wijs") m.vuist(VRIJ);
    for (const [n, x] of b) { const wijsv = /f_index/.test(n); if (vorm === "wijs" && !wijsv) { x.bot.quaternion.copy(nu.get(n)).slerp(x.bot.quaternion, k); continue; }   // de rest: naar de vuist
      x.bot.quaternion.copy(nu.get(n)).slerp(x.q, k * (vorm === "wijs" ? 0.95 : 0.8)); } }
  /** Draai de hand (wereld) zodat de vingers naar d wijzen en de handpalm naar n; k = hoeveel. De pols buigt hooguit ± 50° t.o.v. de onderarm. */
  const _b0 = new THREE.Matrix4(), _b1 = new THREE.Matrix4(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
  function pols(m, d, n, k) { if (k <= 0.01) return; const hand = m.object.getObjectByName(`DEF-hand${VRIJ}`); if (!hand) return; m.object.updateMatrixWorld(true);
    const h = m.plek(`DEF-hand${VRIJ}`), mid = m.plek(`DEF-f_middle01${VRIJ}`).sub(h).normalize(), duim = m.plek(`DEF-f_index01${VRIJ}`).sub(m.plek(`DEF-f_pinky01${VRIJ}`)).normalize();
    const onder = h.clone().sub(m.plek(`DEF-forearm${VRIJ}`)).normalize(); let dd = d.clone().normalize(); const hk = Math.acos(klem(dd.dot(onder), -1, 1)), max = 0.87;
    if (hk > max) dd = onder.clone().lerp(dd, max / hk).normalize();   // niet verder buigen dan een pols kan
    const nn = n.clone().addScaledVector(dd, -n.dot(dd)).normalize(), a1 = VRIJ === "L" ? nn.clone().cross(dd) : dd.clone().cross(nn);   // de duimkant: links n × d, rechts d × n
    const m0 = mid.clone(), a0 = duim.clone().addScaledVector(m0, -duim.dot(m0)).normalize();
    _b0.makeBasis(m0, a0, m0.clone().cross(a0)); _b1.makeBasis(dd, a1, dd.clone().cross(a1)); _qa.setFromRotationMatrix(_b1.multiply(_b0.transpose()));
    _qb.identity().slerp(_qa, k); hand.getWorldQuaternion(qP).premultiply(_qb); hand.parent.getWorldQuaternion(qPi).invert(); hand.quaternion.copy(qPi.multiply(qP)); hand.updateWorldMatrix(false, true); }
  /** Waar wijst hij heen: het dichtstbijzijnde stuk water aan zijn vrije kant (voor tot 110° opzij), anders ergens daarginds. Assen [voor, buiten, op]. */
  function kiesWijs(w) { const f = voor(w), u = rechts(w).negate(), p = w.g.position; let best = null;
    if (water) for (let a = -10; a <= 110 && best == null; a += 15) for (const r of [4, 7, 11, 16, 22]) { const ar = (a * Math.PI) / 180, q = p.clone().addScaledVector(f, Math.cos(ar) * r).addScaledVector(u, Math.sin(ar) * r); if (water(q.x, q.z)) { best = a; break; } }
    const ad = ((best ?? tussen(30, 60)) + tussen(-8, 8)) * Math.PI / 180, op = tussen(0.05, 0.18); return [Math.cos(ad) * Math.cos(op), Math.sin(ad) * Math.cos(op), Math.sin(op)]; }
  /** Kies het volgende gebaar (gewogen per persoon, niet twee keer hetzelfde achter elkaar). */
  function nieuwGebaar(w, s) { const P = gp(w), wg = P.soorten ?? { uitleg: 3, wijs: 2, weg: 1, schouders: 1, tel: 1 }; let som = 0; const l = Object.entries(wg).filter(([k, v]) => GEBAAR[k] && v > 0 && k !== s.gVorig && !(GEBAAR[k].staand && w.zit)); for (const [, v] of l) som += v;
    let r = Math.random() * som, soort = l[0]?.[0] ?? "uitleg"; for (const [k, v] of l) { if ((r -= v) <= 0) { soort = k; break; } }
    const G = GEBAAR[soort], tempo = bereik(P.tempo, 1); s.gVorig = soort;
    return { soort, t: 0, duur: bereik(G.duur, 2) / tempo, groot: bereik(P.grootte, 1), wijs: soort === "wijs" ? kiesWijs(w) : null }; }
  /** Elke frame (na de houding, vóór de drankhand): de vrije arm. aan = praat hij nu (0/1). */
  function gebaar(w, s, dt, aan) { const m = w.m;
    { const P = gp(w); if (P.dans_elke_s && !w.zit && !s.gebaar && !(s.slok >= 0)) { s.dansT = (s.dansT ?? bereik(P.dans_elke_s, 60)) - dt; if (s.dansT <= 0) { s.dansT = bereik(P.dans_elke_s, 60); const G = GEBAAR.dans; s.gebaar = { soort: "dans", t: 0, duur: bereik(G.duur, 5), groot: bereik(P.grootte, 1) }; s.gDans = true; } } }   // (Bob 4-12) Dave danst af en toe zomaar
    if (s.gebaar?.soort === "dans") aan = true;   /* tijdens het dansje telt hij als bezig */
    s.gw = klem((s.gw ?? 0) + (aan ? dt / 0.6 : -dt / 0.5), 0, 1);
    if (s.gw <= 0) { if (s.gebaar) m.object.position.y = 0; s.gebaar = null; s.gPauze = tussen(0, 1); return; }
    if (!s.gebaar) { s.gPauze = (s.gPauze ?? 0) - dt; if (s.gPauze <= 0 && aan && !(s.slok >= 0)) s.gebaar = nieuwGebaar(w, s); if (!s.gebaar) return; }
    const g = s.gebaar, G = GEBAAR[g.soort]; g.t += dt / g.duur; if (g.t >= 1) { s.gebaar = null; m.object.position.y = 0; /* het veren van het dansje weer op nul */ const P = gp(w); s.gPauze = bereik(P.pauze_s, 1.2); return; }
    m.object.updateMatrixWorld(true);
    const f = voor(w), u = rechts(w).negate(), op = V(0, 1, 0), zit = !!w.zit, k = (zit ? gp(w).zit : 1) * g.groot, S = m.plek(`DEF-upper_arm${VRIJ}`);
    const L = (s.armL ??= m.plek(`DEF-upper_arm${VRIJ}`).distanceTo(m.plek(`DEF-forearm${VRIJ}`)) + m.plek(`DEF-forearm${VRIJ}`).distanceTo(m.plek(`DEF-hand${VRIJ}`)));
    const mid = zit ? [0.42, 0.12, -0.36] : [0.5, 0.15, -0.45];   // rond dit punt worden de gebaren groter of kleiner
    const punt = (c) => { const a = mid.map((x, i) => x + (c[i] - x) * k); return S.clone().addScaledVector(f, a[0] * L).addScaledVector(u, a[1] * L).addScaledVector(op, a[2] * L); };
    const rust = m.plek(`DEF-hand${VRIJ}`);   // waar de beweging de hand nu heeft
    let keys = G.keys; if (g.soort === "wijs") { const d = g.wijs, at = (x) => [d[0] * x, d[1] * x, -0.1 + d[2] * x]; keys = [[0, null], [0.25, at(0.84)], [0.42, at(0.95)], [0.58, at(0.88)], [0.78, at(0.92)], [1, null]]; }
    let doel = pad(g.t, keys.map(([t, c]) => [t, c ? punt(c) : rust]));
    // buiten het lijf: wie vóór zijn lijf gebaart, houdt de hand vóór zijn buik (op de huid gemeten), niet over het midden naar de drankkant
    const heup = m.plek("DEF-hips"), o = w.g.position; s.gBuik ??= {}; const kb = zit ? "zit" : "staan";
    s.gBuik[kb] ??= (m.voorkant?.(heup.y - (zit ? 0.05 : 0.25), S.y + 0.05, 0.26) ?? 0.2);
    const rel = doel.clone().sub(o), x = rel.dot(u), z = rel.dot(f);
    if (x < 0.02) doel.addScaledVector(u, 0.02 - x);
    if (doel.y > heup.y - 0.3 && doel.y < S.y + 0.1 && x < 0.28 && z < s.gBuik[kb] + 0.09) doel.addScaledVector(f, s.gBuik[kb] + 0.09 - z);
    const tb = zit ? tafelBlad?.() : null; if (tb != null && w.zit && !w.eigen && doel.y < tb + 0.08) doel.y = tb + 0.08;   // aan de picknicktafel: boven het blad
    if (s.inHand) { const fl = s.inHand.position, d = doel.clone().sub(fl); d.y = 0; if (d.length() < 0.14 && Math.abs(doel.y - fl.y - 0.1) < 0.2) doel.addScaledVector(d.lengthSq() > 1e-6 ? d.normalize() : u, 0.14 - Math.hypot(doel.x - fl.x, doel.z - fl.z)); }
    doel = rust.lerp(doel, s.gw);
    // schouders ophalen: beide schouders 4-5 cm omhoog (de drankhand gaat daarna gewoon naar zijn plek)
    const ks = glad(Math.min(g.t / 0.25, (1 - g.t) / 0.3, 1)) * s.gw;
    if (G.schouder) for (const kant of ["L", "R"]) { const sb = m.plek(`DEF-shoulder${kant}`), ab = m.plek(`DEF-upper_arm${kant}`), r0 = ab.clone().sub(sb); m.buig(`DEF-shoulder${kant}`, r0, r0.clone().add(V(0, 0.045 * ks * Math.min(1.3, k), 0))); }
    m.arm(VRIJ, doel, V(0, -1, 0).addScaledVector(u, 0.6).addScaledVector(f, -0.25));
    const as = (c) => f.clone().multiplyScalar(c[0]).addScaledVector(u, c[1]).addScaledVector(op, c[2]);
    if (g.soort === "wijs") { const d = as(g.wijs); pols(m, d, op.clone().negate().addScaledVector(u, -0.4), ks); }
    else pols(m, as(G.d), as(G.n), ks);
    if (G.vorm === "vuist") m.vuist(VRIJ); else vingers(m, G.vorm, ks);
    if (G.lijf) lijf(w, G.lijf, g.t * g.duur, ks);
    s.gDoel = doel; }
  /** (Bob 4-12) het bovenlijf doet mee met een uitbundig gebaar: lach = hoofd achterover en schudden, zing = wiegen, dans = heupen en veren. k = hoeveel (0..1). */
  function lijf(w, soort, t, k) { const m = w.m, bot = (n) => m.object.getObjectByName(n); if (k <= 0.01) return;
    const rug = bot("DEF-spine003"), kop = bot("DEF-head"), heup = bot("DEF-spine");
    if (soort === "lach") { rug?.rotateX(-0.1 * k + Math.sin(t * 22) * 0.025 * k); kop?.rotateX(-0.28 * k); kop?.rotateZ(Math.sin(t * 9) * 0.05 * k); }
    else if (soort === "zing") { rug?.rotateZ(Math.sin(t * 3.2) * 0.07 * k); kop?.rotateX(-0.15 * k); kop?.rotateZ(Math.sin(t * 3.2 + 0.6) * 0.1 * k); }
    else if (soort === "dans" && !w.zit) { heup?.rotateZ(Math.sin(t * 6.3) * 0.12 * k); rug?.rotateZ(-Math.sin(t * 6.3) * 0.1 * k); kop?.rotateZ(Math.sin(t * 6.3 + 0.5) * 0.08 * k); w.m.object.position.y = Math.abs(Math.sin(t * 6.3)) * 0.035 * k; }
    m.object.updateMatrixWorld(true); }

  return {
    inHand,
    /** Voor de tests (tools/gebaren.cjs): de staat van w (gebaar, gw, inHand, fles). */
    staat: (w) => L.get(w) ?? null,
    /** Elke frame na mixer.update: w = { m, g, zit }, speler = Vector3 of null. */
    stap(w, dt, speler) {
      const s = staat(w), m = w.m; s.gestapt = true;   // voor ruimOp: wie deze beeld niet gestapt wordt, laat los
      s.nek ??= bot(w, "DEF-neck"); s.kop ??= bot(w, "DEF-head");
      // de hand met de drank: wie staat, heeft een flesje in zijn rechterhand; wie zit, pakt het van tafel
      const tafel = w.zit && !w.eigen;   // zit hij aan de picknicktafel (drank op tafel) of heeft hij zijn eigen drank in de hand (steigertalk)
      const drank = tafel ? tafelDrank() : w.eigen ?? (s.fles ??= (() => { const f = (w.m.naam === "wim" && fristi ? fristi : fles).clone(true);   /* Wim drinkt alleen Fristi, ook staand en als hij meeloopt (lokaal 30-11) */ f.traverse((o) => { if (o.isMesh) o.castShadow = true; }); w.g.parent.add(f); return f; })());
      if (s.fles) s.fles.visible = !w.zit && !w.eigen && w.g.visible;
      if (s.inHand && s.inHand !== drank) legWeg(w, s);   // een ander drankje dan net (opgestaan van tafel midden in een slok, eigen drank gewisseld): het vorige netjes weg
      // kletsen (steigertalk): af en toe vertelt hij wat, met handen en voeten
      if (w.klets) { s.kletsT = (s.kletsT ?? tussen(1, 6)) - dt; if (s.kletsT <= 0) { s.praat = Math.random() < 0.55 ? 4 : 0; s.kletsT = tussen(3, 9); } }
      // kijken: draai het hoofd (en een beetje de nek) naar je toe, als je binnen 7 m bent en niet achter hem
      let doel = 0, afst = Infinity;
      if (speler) { const d = speler.clone().sub(w.g.position); afst = Math.hypot(d.x, d.z); let a = kortsteHoek(Math.atan2(d.x, d.z) - w.g.rotation.y); if (afst < 7 && Math.abs(a) < 2.2) doel = klem(a, -1.1, 1.1); }
      // wie staat en met je praat of proost, draait zich naar je toe (en daarna terug naar zijn plek)
      if (!w.zit) { w.plekYaw ??= w.g.rotation.y; let naar = w.plekYaw;
        if (speler && (s.praat > 0.3 || s.proost) && afst < 4) naar = Math.atan2(speler.x - w.g.position.x, speler.z - w.g.position.z);
        let dy = kortsteHoek(naar - w.g.rotation.y); w.g.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.2);
        if (speler) { const d = speler.clone().sub(w.g.position); let a = kortsteHoek(Math.atan2(d.x, d.z) - w.g.rotation.y); doel = afst < 7 && Math.abs(a) < 2.2 ? klem(a, -1.1, 1.1) : 0; } }
      s.kijk += (doel - s.kijk) * Math.min(1, dt * 2.5);
      m.object.updateMatrixWorld(true); draaiY(s.nek, s.kijk * 0.4); draaiY(s.kop, s.kijk * 0.6);
      // praten als je er vlak bij staat
      const dichtbij = afst < 2.6; if (!w.klets) s.praat = dichtbij ? Math.min(4, s.praat + dt) : Math.max(0, s.praat - dt);
      const houding = w.zit ? (s.praat > 1 ? "zittenPraten" : "zitten") : (s.praat > 1 ? "praten" : "staan");
      if (w.houding !== houding) { w.houding = houding; m.zet(houding, 1, houding.startsWith("zitten") ? 0 : null); }
      if (w.linksBezig) { if (s.gebaar) m.object.position.y = 0; s.gebaar = null; s.gw = 0; }   // (Bob 5-12) de linkerhand heeft een sigaret (src/rookwijn.js): geen gebaren
      else if (!w.extern) gebaar(w, s, dt, houding === "praten" || houding === "zittenPraten");   // de vrije (linker)arm vertelt mee (Bob 4-12)
      // een slok: hand naar de drank, naar de mond, even houden, en terug (proosten: eerst naar jou toe heffen)
      if (s.wacht > 0 && (s.wacht -= dt) <= 0) s.slok = 0;   // proosten: eerst omgedraaid, dan pas heffen
      // (Bob 5-12) w.slokElke = [min, max] s tussen twee slokken (Jan zuipt: src/rookwijn.js); w.geenSlok: nu niet vanzelf (zijn fles is leeg)
      if (s.slok < 0 && !(s.wacht > 0) && !w.geenSlok && (s.slokT -= dt) <= 0) { s.slok = 0; s.slokT = bereik(w.slokElke, tussen(14, 35)); }
      if (!drank) { if (s.inHand) legWeg(w, s); return; }
      if (tafel && (s.slok <= 0 || !s.rustTafel)) { (s.rustTafel ??= V(0, 0, 0)).copy(drank.position); (s.rustTafelQ ??= new THREE.Quaternion()).copy(drank.quaternion); }   // de plek op tafel zoals hij er nu staat (vóór de slok; eerst één keer bij de eerste slok, ook als de drank daarna verplaatst werd)
      // de drank in rust (S5, lokaal 30-11): wie zit, houdt hem rechtop voor zijn buik, boven de dij (eerst op de dij, 14 cm boven de heup: de fles stak
      // in het been); wie staat, op heuphoogte rechts voor zich. Altijd vóór de buik: hoe ver die uitsteekt, één keer per persoon gemeten op de huid (Wim).
      let rust = tafel ? s.rustTafel : null;
      if (!rust) { const heup = m.plek("DEF-hips"), sl = w.zit ? "buikZit" : "buikStaan";
        s[sl] ??= Math.max(0, m.voorkant?.(heup.y + (w.zit ? 0.15 : -0.05), heup.y + 0.45, 0.25) - heup.clone().sub(w.g.position).dot(voor(w)) || 0);
        rust = heup.addScaledVector(voor(w), Math.min(w.zit ? 0.42 : 0.34, Math.max(w.zit ? 0.3 : 0.22, s[sl] + 0.08))).addScaledVector(rechts(w), w.zit ? 0.12 : 0.2).add(V(0, w.zit ? 0.3 : 0.02, 0)); }
      let hand = null, kantel = 0;
      if (s.slok >= 0) {
        if (s.slok === 0) s.start = m.plek("DEF-handR");
        const duur = s.proost ? 3.8 : 3; s.slok += dt / duur; const t = Math.min(1, s.slok);
        const pak = rust.clone().add(V(0, 0.07, 0)), mo = mond(w), van = tafel ? s.start : pak;
        let voorMij = false; if (speler) { const d = speler.clone().sub(w.g.position); let a = kortsteHoek(Math.atan2(d.x, d.z) - w.g.rotation.y); voorMij = Math.abs(a) < 0.9; }
        const pr = s.proost ? (voorMij ? mo.clone().lerp(V(speler.x, mo.y + 0.2, speler.z), 0.4) : mo.clone().addScaledVector(voor(w), 0.28).add(V(0, 0.18, 0))) : mo;
        const l = s.proost ? [[0, van], [0.12, pak], [0.3, pr], [0.45, pr], [0.62, mo], [0.8, mo], [0.95, pak], [1, pak]]
                           : [[0, van], [0.15, pak], [0.4, mo], [0.7, mo], [0.9, pak], [1, pak]];
        hand = pad(t, l); s.vast = !tafel || (t > (s.proost ? 0.12 : 0.15) && t < (s.proost ? 0.95 : 0.9));
        const aanMond = s.proost ? [0.62, 0.8] : [0.4, 0.7]; kantel = t > aanMond[0] - 0.05 && t < aanMond[1] + 0.05 ? Math.sin(Math.PI * klem((t - aanMond[0] + 0.05) / (aanMond[1] - aanMond[0] + 0.1), 0, 1)) : 0;
        if (s.proost && t > 0.3 && !s.getikt) { s.getikt = true; if (afst < 15 && !w.geenTik) geluid.speel("proost", { gain: 0.8 }); }
        if (!s.geslikt && t > aanMond[0] + 0.05) { s.geslikt = true; if (afst < 10) geluid.speel("slok", { gain: Math.max(0.15, 0.6 - afst / 20) }); w.opSlok?.(); }   // opSlok: de fles van Jan raakt leeg (src/rookwijn.js)
        if (s.slok >= 1) { s.slok = -1; s.proost = 0; s.getikt = s.geslikt = false; s.vast = !tafel; if (tafel) { drank.position.copy(rust); drank.quaternion.copy(s.rustTafelQ); } }
      } else if (!tafel) { hand = rust; s.vast = true; }
      s.inHand = hand && s.vast ? drank : null; s.inHandTafel = tafel;   // wat hij nu vasthoudt (zie legWeg en ruimOp)
      if (hand) {
        m.arm("R", hand, V(0, -1, 0).addScaledVector(rechts(w), 0.6));
        // de drank zit in de hand; aan de mond kantelt hij naar het gezicht
        // in rust (geen slok) staat de drank op de rustplek zelf, niet waar de beweging de hand heen zwaait: bij praten gebaart de pols mee en ging
        // de fles door de lucht (S5). De hand gaat er daarna met de greep omheen; de vrije (linker)arm blijft gebaren.
        // aan de mond: de opening van het flesje of blikje (de bovenkant) komt op de lippen, hoe ver hij ook kantelt (lokaal 30-11; was 1,1 rad: te vlak om uit te drinken)
        if (s.vast) inHand(m, drank, { yaw: w.g.rotation.y, pols: s.slok < 0 && !tafel, kantel: 1.35 * kantel, lip: kantel > 0 ? lippen(w) : null, aan: kantel * 1.6 });
      }
    },
    /** Proost met w: hij heft zijn drank naar je en neemt een slok. */
    proost(w) { const s = staat(w); if (s.slok >= 0 || s.wacht > 0) return; if (w.zit) s.slok = 0; else s.wacht = 1; s.proost = 1; s.praat = 4; s.slokT = tussen(14, 35); },   // staand: eerst ± 1 s omdraaien
    /** Wie van de lijst staat er binnen r m van p? */
    dichtste(lijst, p, r = 2.2) { let best = null, bd = r; for (const w of lijst) { if (!w.g.visible) continue; const d = afstandXZ(w.g.position, p); if (d < bd) { bd = d; best = w; } } return best; },
    /** Een slok (op verzoek, bijvoorbeeld jouw knop). */
    slok(w) { const s = staat(w); if (s.slok < 0 && !(s.wacht > 0)) { s.slok = 0; s.proost = 0; } },
    verberg() { for (const s of L.values()) if (s.fles) s.fles.visible = false; },
    /** Eén keer per beeld, ná alle stap()-aanroepen: wie vorig beeld nog gestapt werd en nu niet meer (hij vecht, loopt terug, helpt, is weg,
     *  jij gaat iets anders doen), laat zijn drank los (legWeg) en zijn fles gaat weg. Zo blijft er nooit een drankje hangen waar iemand stond. */
    ruimOp() { for (const [w, s] of L) { if (s.vorig && !s.gestapt) { legWeg(w, s); if (s.fles) s.fles.visible = false; } s.vorig = s.gestapt; s.gestapt = false; } },
    /** De drank is niet meer in de hand van w: de aanroeper zet hem zelf neer (zitten: naast de stoel als je de hengel pakt). */
    los(w) { const s = staat(w); s.inHand = null; s.slok = -1; s.wacht = 0; s.proost = 0; s.getikt = s.geslikt = false; s.gestapt = true; },
  };
}
