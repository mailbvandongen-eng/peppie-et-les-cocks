// Leven in de anderen (de Cocks die je niet speelt): ze kijken naar je als je in de buurt komt, nemen af en toe een slok
// (Wim van zijn Fristi, de rest bier), en als je bij ze staat kun je proosten: dan heffen ze hun drank naar je en tikt het glas.
// Alles met de bestaande bewegingen (bewegingen.glb) en armsturing (m.arm); de geluiden zijn echte opnames (Freesound, CC0).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const glad = (t) => t * t * (3 - 2 * t);
const qY = new THREE.Quaternion(), qP = new THREE.Quaternion(), qPi = new THREE.Quaternion(), Y = V(0, 1, 0);

/**
 * fles: een model (Heineken) om in de hand te geven; tafelDrank(): het drankje op de picknicktafel dat nu zichtbaar is (of null);
 * geluid: { speel(naam, {gain}) }.
 */
export function maakLeven({ fles, fristi = null, tafelDrank, geluid, houd = null }) {
  const L = new Map();
  const staat = (w) => { let s = L.get(w); if (!s) L.set(w, (s = { kijk: 0, slokT: tussen(6, 20), slok: -1, praat: 0, hand: null, proost: 0 })); return s; };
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

  return {
    inHand,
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
      if (speler) { const d = speler.clone().sub(w.g.position); afst = Math.hypot(d.x, d.z); let a = Math.atan2(d.x, d.z) - w.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (afst < 7 && Math.abs(a) < 2.2) doel = klem(a, -1.1, 1.1); }
      // wie staat en met je praat of proost, draait zich naar je toe (en daarna terug naar zijn plek)
      if (!w.zit) { w.plekYaw ??= w.g.rotation.y; let naar = w.plekYaw;
        if (speler && (s.praat > 0.3 || s.proost) && afst < 4) naar = Math.atan2(speler.x - w.g.position.x, speler.z - w.g.position.z);
        let dy = naar - w.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); w.g.rotation.y += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.2);
        if (speler) { const d = speler.clone().sub(w.g.position); let a = Math.atan2(d.x, d.z) - w.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); doel = afst < 7 && Math.abs(a) < 2.2 ? klem(a, -1.1, 1.1) : 0; } }
      s.kijk += (doel - s.kijk) * Math.min(1, dt * 2.5);
      m.object.updateMatrixWorld(true); draaiY(s.nek, s.kijk * 0.4); draaiY(s.kop, s.kijk * 0.6);
      // praten als je er vlak bij staat
      const dichtbij = afst < 2.6; if (!w.klets) s.praat = dichtbij ? Math.min(4, s.praat + dt) : Math.max(0, s.praat - dt);
      const houding = w.zit ? (s.praat > 1 ? "zittenPraten" : "zitten") : (s.praat > 1 ? "praten" : "staan");
      if (w.houding !== houding) { w.houding = houding; m.zet(houding, 1, houding.startsWith("zitten") ? 0 : null); }
      // een slok: hand naar de drank, naar de mond, even houden, en terug (proosten: eerst naar jou toe heffen)
      if (s.wacht > 0 && (s.wacht -= dt) <= 0) s.slok = 0;   // proosten: eerst omgedraaid, dan pas heffen
      if (s.slok < 0 && !(s.wacht > 0) && (s.slokT -= dt) <= 0) { s.slok = 0; s.slokT = tussen(14, 35); }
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
        let voorMij = false; if (speler) { const d = speler.clone().sub(w.g.position); let a = Math.atan2(d.x, d.z) - w.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); voorMij = Math.abs(a) < 0.9; }
        const pr = s.proost ? (voorMij ? mo.clone().lerp(V(speler.x, mo.y + 0.2, speler.z), 0.4) : mo.clone().addScaledVector(voor(w), 0.28).add(V(0, 0.18, 0))) : mo;
        const l = s.proost ? [[0, van], [0.12, pak], [0.3, pr], [0.45, pr], [0.62, mo], [0.8, mo], [0.95, pak], [1, pak]]
                           : [[0, van], [0.15, pak], [0.4, mo], [0.7, mo], [0.9, pak], [1, pak]];
        hand = pad(t, l); s.vast = !tafel || (t > (s.proost ? 0.12 : 0.15) && t < (s.proost ? 0.95 : 0.9));
        const aanMond = s.proost ? [0.62, 0.8] : [0.4, 0.7]; kantel = t > aanMond[0] - 0.05 && t < aanMond[1] + 0.05 ? Math.sin(Math.PI * klem((t - aanMond[0] + 0.05) / (aanMond[1] - aanMond[0] + 0.1), 0, 1)) : 0;
        if (s.proost && t > 0.3 && !s.getikt) { s.getikt = true; if (afst < 15 && !w.geenTik) geluid.speel("proost", { gain: 0.8 }); }
        if (!s.geslikt && t > aanMond[0] + 0.05) { s.geslikt = true; if (afst < 10) geluid.speel("slok", { gain: Math.max(0.15, 0.6 - afst / 20) }); }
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
    dichtste(lijst, p, r = 2.2) { let best = null, bd = r; for (const w of lijst) { if (!w.g.visible) continue; const d = Math.hypot(w.g.position.x - p.x, w.g.position.z - p.z); if (d < bd) { bd = d; best = w; } } return best; },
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
