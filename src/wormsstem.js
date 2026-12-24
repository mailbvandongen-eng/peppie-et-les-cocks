// De Worms-stemmen (Bob 25-12: "Gebruik de Worms geluiden random in de app."): Bobs eigen opnames van de Nederlandse stemmen uit Worms
// (assets/geluid/worms/, in assets/geluid/stemmen.json met "wanneer": "worms-…" en "lui": true). Af en toe, op een passend moment, zegt
// iemand een passende zin: vanaf zijn eigen plek (links/rechts, zachter verderop), met een eigen toonhoogte per persoon.
//  - Bob gooit een cobra (FIRE, INCOMING …); er valt iemand om: Bob (FATALITY …) of wie valt (OOFF, UH-OH …); later soms wraak (REVENGE …).
//  - Een stoel met iemand erop de Lot in, of een stoel die wegvliegt: NOOO, OOPS (wie valt) of BYEBYE (de dader); is hij eruit, soms wraak.
//  - Slaan en schoppen: OUCH, OW, LEAVEMEALONE (wie geraakt wordt), bij een zware klap ook DRAGONPUNCH of FIREBALL (de dader).
//  - Een vis binnen (een grote vaker): AMAZING, PERFECT …; vis kwijt of mis: BUMMER, MISSED …; Wim doet de meter: een ander AMAZING, BRILLIANT.
//  - Bij de steigertalk en vrij rondlopen af en toe iets van iemand in de buurt (BORING, HELLO …); springen in het zwembad: JUMP.
// Zodat het grappig blijft en niet gaat vervelen: per gebeurtenis een kleine kans, daarna een rustpauze (rust_s) voor alles, en nooit
// twee keer achter elkaar dezelfde zin. Nooit op het startscherm (de intro), niet als het geluid uit staat (de app is weg of het geluid
// is nog niet aan) en niet door een echte stem uit Bobs video's heen (die gaan voor). De opnames worden pas na het startscherm gehaald,
// één voor één als het spel even niets doet; zo wordt het laden niet langer en hapert het spel niet.
// Getallen: assets/gedrag.json "wormsstem".
import * as THREE from "three";
import { bereik, klem } from "./wiskunde.js";

// gebeurtenis → wie wat kan zeggen (de eerste die kan, na schudden): rol = dader (wie het doet), slachtoffer, of omstander (iemand anders dichtbij)
const ZINNEN = {
  "cobra-gooi": [["worms-gooi", "dader"]],
  "cobra-raak": [["worms-raak", "dader"], ["worms-geraakt", "slachtoffer"]],
  "water": [["worms-weg-dader", "dader"], ["worms-weg", "slachtoffer"]],
  "valt": [["worms-weg", "slachtoffer"], ["worms-weg-dader", "omstander"]],
  "wraak": [["worms-wraak", "slachtoffer"]],
  "klap": [["worms-klap", "slachtoffer"], ["worms-afblijven", "slachtoffer"], ["worms-stoot", "dader", "zwaar"]],
  "vangst": [["worms-vangst", "dader"], ["worms-vangst", "omstander"]],
  "kwijt": [["worms-kwijt", "dader"]],
  "meter": [["worms-meter", "omstander"]],
  "praat": [["worms-praat", "omstander"]],
  "spring": [["worms-spring", "dader"]],
};

/** W, geluid (main.js), camera, speler() -> { w } (wie je speelt), mensen() -> iedereen (de Cocks en de bewoners), modus() -> spel.modus */
export function maakWormsStem({ W, geluid, camera, speler, mensen, modus }) {
  const G = () => W.gedrag?.wormsstem ?? {};
  const S = { t: 0, rustTot: 0, laatsteT: -99, vorige: null, eindT: 0, wacht: [], log: [], praatT: null, buf: new Map(), halen: null, rnd: Math.random };

  // ---------- de opnames: pas na het startscherm, één voor één als het spel niets doet ----------
  const lijst = () => (geluid.stemmen ?? []).filter((s) => s.wanneer?.startsWith("worms-"));
  const rustig = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 120));
  function haal() {
    const c = geluid.ctx; if (S.halen || !c || !lijst().length) return S.halen;
    const namen = [...new Set(lijst().map((s) => s.bestand))];
    S.halen = new Promise((klaar) => { const volgende = () => { const n = namen.shift(); if (!n) return klaar();
      fetch(`assets/geluid/${n}`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && c.decodeAudioData(a)).then((b) => { if (b) { S.buf.set(n, b); for (const s of lijst()) if (s.bestand === n) s.buf = b; } })
        .catch(() => {}).finally(() => rustig(volgende)); };
      rustig(volgende); });
    return S.halen;
  }

  // ---------- wie zegt het ----------
  const zichtbaar = (w) => !!w?.g && w.g.visible !== false && !!w.m;
  const plek = (w) => w.g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.5, 0));
  function omstander(o) {
    const g = G(), bij = o.bij ?? o.dader?.g?.position ?? o.slachtoffer?.g?.position ?? camera.position, r = g.omstander_m ?? 12, jij = speler()?.w;
    const l = mensen().filter((w) => zichtbaar(w) && w !== o.dader && w !== o.slachtoffer && !w.inDeLot && (o.gebeurtenis !== "praat" || w !== jij) && Math.hypot(w.g.position.x - bij.x, w.g.position.z - bij.z) < r);
    return l.length ? l[(S.rnd() * l.length) | 0] : null;
  }
  function wie(rol, o) { if (rol === "dader") return zichtbaar(o.dader) ? o.dader : null; if (rol === "slachtoffer") return zichtbaar(o.slachtoffer) ? o.slachtoffer : null; return omstander(o); }

  /** Waarom er nu niets mag klinken (of null). */
  function stil() {
    const c = geluid.ctx, g = G();
    if (g.aan === false) return "uit";
    if (!c || c.state !== "running") return "stil";   // het geluid is (nog) niet aan, of de app is weg
    if (modus() === "menu" || W.intro?.bron) return "menu";   // nooit bij de intro op het startscherm
    if (document.querySelector("#chatInvoer:not([hidden])")) return "chat";
    if (c.currentTime < Math.max(geluid.stemTot ?? 0, (geluid.stilTot ?? 0) - 4)) return "stem";   // een echte stem uit Bobs video's gaat voor
    return null;
  }

  /** De zin echt laten horen, vanaf w. */
  function speel(s, w) {
    const c = geluid.ctx, g = G(), b = s.buf, p = plek(w), cp = camera.position, d = p.clone().sub(cp), l = Math.max(0.5, d.length());
    const bron = c.createBufferSource(), gn = c.createGain(), rate = (g.toon?.[w.m.naam] ?? 1) * bereik(g.toon_speling, 1);
    bron.buffer = b; bron.playbackRate.value = rate; gn.gain.value = (g.gain ?? 0.9) / (1 + Math.max(0, l - 2) * 0.12);
    let uit = gn; if (c.createStereoPanner) { const pan = c.createStereoPanner(), r = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); pan.pan.value = klem(d.dot(r) / l, -1, 1) * 0.75; gn.connect(pan); uit = pan; }
    bron.connect(gn); uit.connect(c.destination); bron.start();
    S.eindT = c.currentTime + b.duration / rate;
    return gn.gain.value;
  }

  function nu(gebeurtenis, o) {
    const log = (uitkomst, x = {}) => { const r = { gebeurtenis, uitkomst, t: +S.t.toFixed(2), ...x }; S.log.push(r); if (S.log.length > 60) S.log.shift(); return uitkomst === "speelt" ? r : null; };
    const opties = ZINNEN[gebeurtenis]; if (!opties) return log("onbekend");
    const g = G(), waarom = stil(); if (waarom) return log(waarom);
    if (S.t < S.rustTot && !(o.vervolg && S.t - S.laatsteT >= (g.vervolg_min_s ?? 5))) return log("rust");
    const kans = o.kans ?? (o.groot ? g.kans?.[`${gebeurtenis}-groot`] : null) ?? g.kans?.[gebeurtenis] ?? 0.3;
    if (S.rnd() >= kans) return log("kans");
    // wie kan er iets zeggen, en wat (een opname die al binnen is, niet dezelfde als de vorige)
    const keus = opties.filter((x) => !x[2] || o[x[2]]).map((x) => ({ wanneer: x[0], w: wie(x[1], o) })).filter((x) => x.w && Math.hypot(...plek(x.w).sub(camera.position).toArray()) < (g.hoorbaar_m ?? 45));
    for (let i = keus.length - 1; i > 0; i--) { const j = (S.rnd() * (i + 1)) | 0; [keus[i], keus[j]] = [keus[j], keus[i]]; }
    for (const k of keus) {
      const l = lijst().filter((s) => s.wanneer === k.wanneer && s.buf), m = l.length > 1 ? l.filter((s) => s.bestand !== S.vorige) : l; if (!m.length) continue;
      const s = m[(S.rnd() * m.length) | 0], gain = speel(s, k.w);
      S.vorige = s.bestand; S.laatsteT = S.t; S.rustTot = S.t + bereik(g.rust_s, 30);
      return log("speelt", { bestand: s.bestand, wanneer: k.wanneer, wie: k.w.m.naam, gain: +gain.toFixed(3) });
    }
    return log(keus.length ? "niet-binnen" : "niemand");
  }

  return {
    /**
     * Een gebeurtenis (zie ZINNEN): misschien zegt iemand er iets bij. o = { dader, slachtoffer (figuren), bij (plek), zwaar, groot,
     * na (s wachten), vervolg (mag kort na een vorige zin: de wraak), kans (anders gedrag.json) }. Zonder dader: wie je speelt.
     * Geeft (zonder na) wat er klonk, of null.
     */
    zeg(gebeurtenis, o = {}) {
      o = { ...o, gebeurtenis }; if (!("dader" in o)) { const jij = speler()?.w; if (jij && jij !== o.slachtoffer) o.dader = jij; }
      if (o.na > 0) { S.wacht.push({ t: S.t + o.na, gebeurtenis, o }); return null; }
      return nu(gebeurtenis, o);
    },
    /** Elk beeld: de wachtende zinnen, het praten tussendoor, en na het startscherm de opnames binnenhalen. */
    stap(dt) {
      S.t += dt; const g = G();
      if (geluid.ctx && modus() !== "menu" && !S.halen) haal();
      for (const x of [...S.wacht]) if (S.t >= x.t) { S.wacht.splice(S.wacht.indexOf(x), 1); nu(x.gebeurtenis, x.o); }
      // af en toe iets tussendoor, bij de steigertalk en vrij rondlopen (alleen als er iemand in de buurt is)
      const m = modus(); if (m !== "talk" && m !== "vrij") { S.praatT = null; return; }
      if (S.praatT == null) S.praatT = S.t + bereik(g.praat_elke_s, 60);
      if (S.t >= S.praatT) { nu("praat", { gebeurtenis: "praat", bij: camera.position }); const u = S.log.at(-1)?.uitkomst; S.praatT = S.t + (u === "stem" || u === "chat" ? 3 : bereik(g.praat_elke_s, 60)); }   // een echte stem of de chat: zo meteen nog eens
    },
    /** Klinkt er nu een Worms-zin (dan wacht de steigertalk even met de volgende echte stem). */
    get bezig() { return !!geluid.ctx && geluid.ctx.currentTime < S.eindT; },
    /** (tests) wat er gebeurde, de opnames, het toeval en de klok */
    get log() { return S.log; },
    get binnen() { return S.buf.size; },
    haal,
    set rnd(f) { S.rnd = f ?? Math.random; },
    get toestand() { return { t: S.t, rustTot: S.rustTot, vorige: S.vorige, wacht: S.wacht.length, praatT: S.praatT }; },
    reset() { S.rustTot = 0; S.laatsteT = -99; S.vorige = null; S.wacht.length = 0; S.log.length = 0; S.praatT = null; S.eindT = 0; },
  };
}
