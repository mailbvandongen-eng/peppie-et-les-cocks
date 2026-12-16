// De livescope op de bellyboat: nagebouwd naar Bobs eigen toestel, een Garmin GPSMAP 923 met LiveScope Plus (LVS34 + GLS 10),
// en naar de officiële handleiding (GPSMAP 7x3/9x3/12x3, Nederlandse webhandleiding: zie /root/wt/livescope-923-handleiding.md).
// Bobs opnames: ref/livescope-echt.mp4 (12 m, overdag), ref/livescope-muur.mp4 (versterking Auto 73 %), ref/livescope-dril-meter.mp4.
//
// Het scherm (Vooruit): bovenaan de afstand (achter de transducer links van 0), links de diepte, een raster van 1 × 1 m (2 × 2 m als het
// bereik groot is), linksboven een zwarte wig met een witte rand (buiten de bundel), linksboven groot de diepte met daaronder de
// watertemperatuur, snelheid, accuspanning en tijd. Onderin de schermknoppen: pauze, bereik − 12m +, versterking − Ver. 68% +, rechts
// diepte − Auto 12m +. Helemaal onderin de ingeklapte balk; een tik op het streepje laat "Menu" zien.
//
// Het menu volgt de handleiding (Nederlandse namen zoals op het toestel): Versterking, Dieptebereik, Voorwaarts bereik, Bereik, Zenden,
// Echoloodinstelling > Presentatie (Kleurenschema, Kleurversterking, Sporen, Bodem vullen), Lay-out (Grid overlay, Schermbediening),
// Ruisonderdrukking, Ghost afwijzen, TVG, Installatie (Oriëntatie, Herstel sonarstandaarden). De instellingen blijven bewaard
// (localStorage "peppie-livescope"); een update van het spel raakt ze niet.

import { EchoGL, VELDEN } from "./livescope-gl.js";

/** Een kleurtabel (256 kleuren) uit stops [plek 0..1, r, g, b]. */
const tabel = (stop) => { const t = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const v = i / 255; let k = 0; while (k < stop.length - 2 && v > stop[k + 1][0]) k++; const a = stop[k], b = stop[k + 1], f = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0]))); for (let c = 0; c < 3; c++) t[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f; }
  return t; };
/** De kleurenschema's. De handleiding noemt geen namen; daarom in het menu als kleurstaal. Gemeten op beelden van echte schermen:
 *  0 = Bobs scherm (blauw → cyaan → groen → geel → oranje → rood, ref/livescope-echt.mp4),
 *  1 = blauw-wit (de LiveScope-afbeelding in de handleiding, GUID-7D3677A6), 2 = amber (de Perspectief- en zoomafbeelding, GUID-52232215/7285F4C1). */
export const PALETTEN = [
  tabel([[0, 3, 12, 198], [0.18, 0, 40, 225], [0.34, 0, 150, 235], [0.46, 0, 210, 215], [0.56, 100, 238, 123], [0.66, 206, 234, 34], [0.78, 254, 160, 0], [0.88, 250, 70, 0], [1, 170, 0, 0]]),
  tabel([[0, 6, 8, 12], [0.16, 4, 10, 70], [0.34, 8, 16, 224], [0.55, 53, 92, 243], [0.74, 131, 191, 252], [0.9, 223, 242, 255], [1, 255, 255, 255]]),
  tabel([[0, 28, 6, 6], [0.2, 70, 8, 4], [0.38, 140, 5, 0], [0.56, 205, 40, 6], [0.72, 230, 126, 11], [0.86, 231, 180, 4], [1, 254, 250, 210]]),
];
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const wolk = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1), su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; };
const BW = 384; // breedte van het sonarbeeld op de CPU (alleen als het toestel geen WebGL2 heeft)
const FONT = '"Helvetica Neue", Arial, sans-serif';
const BEWAAR = "peppie-livescope";
export const NIVEAUS = ["Uit", "Laag", "Middel", "Hoog"];
export const SPOREN = ["Uit", "Kort", "Middel", "Lang"], SPOOR_S = [0, 0.4, 1.0, 2.5];   // hoe lang (s) een echo nagloeit
const STANDEN = { auto: "Automatisch", omlaag: "Omlaag", vooruit: "Vooruit", perspectief: "Perspectief" };
/** De instellingen zoals ze uit de doos komen (en na "Herstel sonarstandaarden"); de waarden van Bobs scherm waar die bekend zijn. */
export const STANDAARD = Object.freeze({ versterking: 68, versterkingAuto: false, voorwaarts: 20, voorwaartsAuto: false, diepte: 12, diepteAuto: true, bereik: 20, bereikAuto: true, zenden: true,
  schema: 0, kleurversterking: 50, sporen: 0, bodemVullen: false, grid: "grid", schermbediening: true, ruis: 1, ghost: 1, tvg: 1, orientatie: "auto" });
const GELDIG = { versterking: [0, 100], voorwaarts: [2, 60], diepte: [2, 60], bereik: [5, 60], kleurversterking: [0, 100], schema: [0, PALETTEN.length - 1], sporen: [0, 3], ruis: [0, 3], ghost: [0, 3], tvg: [0, 3] };

export class Livescope {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext("2d"); this.klein = document.createElement("canvas"); this.kx = this.klein.getContext("2d"); this.t = 0; this.pauze = false; this.knoppen = [];
    this.inst = { ...STANDAARD }; this.laad(); this.menu = null; this.balk = false; this.menuVlakken = []; this.balkVlakken = []; this.autoGain = 72; this.dieptePlot = this.inst.diepte; this.laatste = null; this.zoom = null;
    this.echo = new Float32Array(VELDEN * 256); try { this.gl = new EchoGL(PALETTEN); } catch (e) { this.gl = null; console.warn("livescope: geen WebGL2, het beeld komt van de CPU:", e.message); } }
  // ---------- de instellingen ----------
  laad() { try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "null"); if (!b || typeof b !== "object") return;
      for (const [k, v] of Object.entries(b)) { if (!(k in STANDAARD) || typeof v !== typeof STANDAARD[k]) continue; if (GELDIG[k] && (v < GELDIG[k][0] || v > GELDIG[k][1])) continue;
        if (k === "grid" && !["uit", "grid", "radiaal"].includes(v)) continue; if (k === "orientatie" && !STANDEN[v]) continue; this.inst[k] = v; } } catch {} }
  bewaar() { try { localStorage.setItem(BEWAAR, JSON.stringify(this.inst)); } catch {} }
  zet(k, v) { this.inst[k] = v; this.bewaar(); }
  // de oude namen (tools/scope.html, tests): bereik vooruit, diepte, Auto uit, versterking
  get vooruit() { return this.inst.voorwaarts; } set vooruit(v) { this.inst.voorwaarts = v; this.inst.voorwaartsAuto = false; }
  get diepte() { return this.dieptePlot; } set diepte(v) { this.inst.diepte = v; this.dieptePlot = v; }
  get autoUit() { return !this.inst.diepteAuto; } set autoUit(v) { this.inst.diepteAuto = !v; }
  get gain() { return this.inst.versterkingAuto ? this.autoGain : this.inst.versterking; } set gain(v) { this.inst.versterking = v; this.inst.versterkingAuto = false; }
  /** De stand van de transducer: Automatisch = zoals hij aan de stang zit (in het spel: vooruit). */
  stand() { const o = this.inst.orientatie; return o === "auto" ? "vooruit" : o; }
  /** Pixels per CSS-pixel van het canvas: knoppen zijn minstens 44 CSS-pixels (iPhone). */
  get k() { const w = this.c.clientWidth; return w > 0 ? this.c.width / w : 1; }

  // ---------- tikken, slepen ----------
  /** Een tik op het scherm (in canvas-pixels). Geeft true als het toestel iets met de tik deed (knop, menu, balk). */
  tik(px, py) { const raak = (v) => px >= v.x0 && px <= v.x1 && py >= v.y0 && py <= v.y1;
    if (this.menu) { for (const v of this.menuVlakken) if (raak(v)) { v.actie(px, py); this.herteken(); return true; }
      if (!this.paneel || px < this.paneel.x0) { this.menu = null; this.balk = false; this.herteken(); } return true; }
    if (this.balk) for (const v of this.balkVlakken) if (raak(v)) { v.actie(); this.herteken(); return true; }
    if (this.greep && raak(this.greep)) { this.balk = !this.balk; this.herteken(); return true; }
    if (this.balk) { this.balk = false; this.herteken(); return true; }
    if (this.tikExtra?.(px, py)) { this.herteken(); return true; }
    // de schermknoppen: de dichtstbijzijnde binnen zijn eigen vlak, of binnen 44 CSS-pixels (op een klein scherm zijn de knoppen kleiner dan een vinger)
    const m = 22 * this.k; let best = null, bd = 1e9;
    for (const kn of this.knoppen) { const cx = (kn.x0 + kn.x1) / 2, cy = (kn.y0 + kn.y1) / 2, hx = Math.max((kn.x1 - kn.x0) / 2, m), hy = Math.max((kn.y1 - kn.y0) / 2, m);
      if (Math.abs(px - cx) > hx || Math.abs(py - cy) > hy) continue; const d = Math.hypot((px - cx) / hx, (py - cy) / hy); if (d < bd) { bd = d; best = kn; } }
    if (!best) return false; this.knop(best.id); this.herteken(); return true; }
  knop(id) { const I = this.inst, st = (k, d, lo, hi) => { this.zet(k, Math.max(lo, Math.min(hi, I[k] + d))); };
    if (id === "bereik-" || id === "bereik+") { const d = id === "bereik+" ? 1 : -1;   // per meter, zoals op het toestel
      if (this.stand() === "perspectief") { if (I.bereikAuto) { I.bereik = this.bereikPlot ?? I.bereik; I.bereikAuto = false; } st("bereik", d * 5, 5, 60); } else { if (I.voorwaartsAuto) { I.voorwaarts = this.voorPlot ?? I.voorwaarts; I.voorwaartsAuto = false; } st("voorwaarts", d, 2, 60); } }
    if (id === "bereik") this.open(this.stand() === "perspectief" ? "pbereik" : "voorwaarts");
    if (id === "ver-" || id === "ver+") { if (I.versterkingAuto) { I.versterking = this.autoGain; I.versterkingAuto = false; } st("versterking", id === "ver+" ? 2 : -2, 0, 100); }
    if (id === "ver") this.open("versterking");
    if (id === "pauze") this.pauze = !this.pauze;
    if (id === "diep-" || id === "diep+") { if (I.diepteAuto) { I.diepte = this.dieptePlot; I.diepteAuto = false; } st("diepte", id === "diep+" ? 1 : -1, 2, 60); }
    if (id === "auto") this.zet("diepteAuto", true);
    if (id === "pbereik") this.zet("bereikAuto", true); }
  /** Begint een sleep op (px, py) bij het toestel zelf (het menu)? Dan draait hij de transducer niet. */
  vast(px, py) { return !!(this.menu && this.paneel && px >= this.paneel.x0); }
  /** Slepen (canvas-pixels): in het menu schuift de lijst mee. */
  sleep(dx, dy) { if (!this.menu) return false; const top = this.menu[this.menu.length - 1]; top.scroll = Math.max(0, Math.min(top.max ?? 0, (top.scroll ?? 0) - dy)); this.herteken(); return true; }
  open(id) { this.menu = id === "menu" ? [{ id: "menu" }] : [{ id: "menu" }, { id }]; this.balk = false; }
  herteken() { if (this.laatste) this.overlay(this.laatste); }

  // ---------- het menu (zoals in de handleiding) ----------
  pagina(id) { const I = this.inst, st = this.stand(), aan = (b) => (b ? "Aan" : "Uit"), naar = (p) => () => this.menu.push({ id: p });
    const kies = (titel, k, opties, waarde = (i) => i) => ({ titel, opties: opties.map((o, i) => ({ label: o, aan: I[k] === waarde(i), actie: () => this.zet(k, waarde(i)) })) });
    const schuif = (titel, k, lo, hi, stap, auto, eenheid) => ({ titel, schuif: { k, lo, hi, stap, auto, eenheid } });
    switch (id) {
      case "menu": return { titel: "LiveScope", rijen: [
        { label: "Versterking", waarde: I.versterkingAuto ? `Auto (${this.autoGain}%)` : `${I.versterking}%`, actie: naar("versterking") },
        ...(st !== "perspectief" ? [{ label: "Dieptebereik", waarde: I.diepteAuto ? `Auto (${this.dieptePlot} m)` : `${I.diepte} m`, actie: naar("diepte") },
          { label: "Voorwaarts bereik", waarde: I.voorwaartsAuto ? `Auto (${this.voorPlot ?? I.voorwaarts} m)` : `${I.voorwaarts} m`, actie: naar("voorwaarts") }]
          : [{ label: "Bereik", waarde: I.bereikAuto ? `Auto (${this.bereikPlot ?? I.bereik} m)` : `${I.bereik} m`, actie: naar("pbereik") }]),
        { label: "Zenden", waarde: aan(I.zenden), wissel: true, actie: () => this.zet("zenden", !I.zenden) },
        { label: "Echoloodinstelling", actie: naar("instelling") }] };
      case "versterking": return schuif("Versterking", "versterking", 0, 100, 1, "versterkingAuto", "%");
      case "diepte": return schuif("Dieptebereik", "diepte", 2, 60, 1, "diepteAuto", "m");
      case "voorwaarts": return schuif("Voorwaarts bereik", "voorwaarts", 2, 60, 1, "voorwaartsAuto", "m");
      case "pbereik": return schuif("Bereik", "bereik", 5, 60, 5, "bereikAuto", "m");
      case "instelling": return { titel: "Echoloodinstelling", rijen: [
        { label: "Presentatie", actie: naar("presentatie") }, { label: "Lay-out", actie: naar("layout") },
        { label: "Ruisonderdrukking", waarde: NIVEAUS[I.ruis], actie: naar("ruis") },
        ...(st === "vooruit" ? [{ label: "Ghost afwijzen", waarde: NIVEAUS[I.ghost], actie: naar("ghost") }] : []),
        { label: "TVG", waarde: NIVEAUS[I.tvg], actie: naar("tvg") }, { label: "Installatie", actie: naar("installatie") }] };
      case "presentatie": return { titel: "Presentatie", rijen: [
        { label: "Kleurenschema", staal: I.schema, actie: naar("schema") }, { label: "Kleurversterking", waarde: `${I.kleurversterking}%`, actie: naar("kleurversterking") },
        { label: "Sporen", waarde: SPOREN[I.sporen], actie: naar("sporen") }, ...(st !== "perspectief" ? [{ label: "Bodem vullen", waarde: aan(I.bodemVullen), wissel: true, actie: () => this.zet("bodemVullen", !I.bodemVullen) }] : [])] };
      case "schema": return { titel: "Kleurenschema", opties: PALETTEN.map((_, i) => ({ staal: i, aan: I.schema === i, actie: () => this.zet("schema", i) })) };
      case "kleurversterking": return schuif("Kleurversterking", "kleurversterking", 0, 100, 1, null, "%");
      case "sporen": return kies("Sporen", "sporen", SPOREN);
      case "layout": return { titel: "Lay-out", rijen: [{ label: "Grid overlay", waarde: { uit: "Uit", grid: "Grid", radiaal: "Radiaal" }[I.grid], actie: naar("grid") },
        { label: "Schermbediening", waarde: aan(I.schermbediening), wissel: true, actie: () => this.zet("schermbediening", !I.schermbediening) }] };
      case "grid": return kies("Grid overlay", "grid", ["Uit", "Grid", "Radiaal"], (i) => ["uit", "grid", "radiaal"][i]);
      case "ruis": return kies("Ruisonderdrukking", "ruis", NIVEAUS);
      case "ghost": return kies("Ghost afwijzen", "ghost", NIVEAUS);
      case "tvg": return kies("TVG", "tvg", NIVEAUS);
      case "installatie": return { titel: "Installatie", rijen: [{ label: "Oriëntatie", waarde: STANDEN[I.orientatie], actie: naar("orientatie") },
        { label: "Herstel sonarstandaarden", wissel: true, actie: () => { this.inst = { ...STANDAARD }; this.bewaar(); this.menu = [{ id: "menu" }]; } }] };
      case "orientatie": return kies("Oriëntatie", "orientatie", Object.values(STANDEN), (i) => Object.keys(STANDEN)[i]);
    } return { titel: "", rijen: [] }; }
  /** Het menu tekenen: een paneel rechts (op een klein scherm het hele scherm), met een kop (terug, titel, sluiten) en rijen van minstens 44 CSS-pixels. */
  tekenMenu(x, W, H, F) { const k = this.k, klein = W / k < 560, pw = klein ? W : Math.max(320 * k, W * 0.4), x0 = W - pw, rh = Math.max(46 * k, F * 0.1), top = this.menu[this.menu.length - 1], p = this.pagina(top.id);
    this.paneel = { x0, y0: 0 }; this.menuVlakken = []; const V = (x0_, y0_, x1_, y1_, actie) => { if (y1_ > rh && y0_ < H) this.menuVlakken.push({ x0: x0_, y0: Math.max(y0_, y0_ < rh ? 0 : rh), x1: x1_, y1: Math.min(H, y1_), actie }); };
    x.save(); x.fillStyle = "rgba(26,29,34,0.97)"; x.fillRect(x0, 0, pw, H); x.strokeStyle = "#454a53"; x.lineWidth = Math.max(1, k); x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0, H); x.stroke();
    const fl = Math.round(rh * 0.36), fw = Math.round(rh * 0.27), pad = rh * 0.32, lijn = () => { x.strokeStyle = "#3c4048"; x.lineWidth = Math.max(1, k); };
    const staal = (i, sx, sy, sw, sh) => { const t = PALETTEN[i], g = x.createLinearGradient(sx, 0, sx + sw, 0); for (let j = 0; j <= 8; j++) { const q = Math.round((j / 8) * 255) * 3; g.addColorStop(j / 8, `rgb(${t[q]},${t[q + 1]},${t[q + 2]})`); } x.fillStyle = g; x.fillRect(sx, sy, sw, sh); x.strokeStyle = "#8a9099"; x.lineWidth = Math.max(1, k); x.strokeRect(sx, sy, sw, sh); };
    // de lijst (onder de kop, schuift mee)
    x.save(); x.beginPath(); x.rect(x0, rh, pw, H - rh); x.clip();
    const s0 = top.scroll ?? 0; let y = rh - s0;
    if (p.rijen) for (const r of p.rijen) { const twee = r.waarde != null || r.staal != null, hh = twee ? rh * 1.25 : rh;
      x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "middle"; x.font = `${fl}px ${FONT}`; x.fillText(r.label, x0 + pad, y + (twee ? hh * 0.34 : hh / 2));
      if (r.waarde != null) { x.fillStyle = "#8fc1ff"; x.font = `${fw}px ${FONT}`; x.fillText(r.waarde, x0 + pad, y + hh * 0.72); }
      if (r.staal != null) staal(r.staal, x0 + pad, y + hh * 0.6, Math.min(pw * 0.5, 160 * k), hh * 0.24);
      if (!r.wissel) { x.fillStyle = "#9aa0a8"; x.textAlign = "right"; x.font = `${Math.round(rh * 0.5)}px ${FONT}`; x.fillText("›", W - pad, y + hh / 2); }
      lijn(); x.beginPath(); x.moveTo(x0 + pad, y + hh); x.lineTo(W, y + hh); x.stroke(); V(x0, y, W, y + hh, r.actie); y += hh; }
    if (p.opties) for (const o of p.opties) { const hh = rh, cy = y + hh / 2, cx = x0 + pad + rh * 0.18;
      x.beginPath(); x.arc(cx, cy, rh * 0.17, 0, 6.3); x.strokeStyle = o.aan ? "#2f8fff" : "#9aa0a8"; x.lineWidth = Math.max(1.5, 2 * k); x.stroke(); if (o.aan) { x.fillStyle = "#2f8fff"; x.beginPath(); x.arc(cx, cy, rh * 0.1, 0, 6.3); x.fill(); }
      const lx = x0 + pad + rh * 0.55; if (o.staal != null) staal(o.staal, lx, y + hh * 0.25, Math.min(pw - (lx - x0) - pad, 220 * k), hh * 0.5); else { x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "middle"; x.font = `${fl}px ${FONT}`; x.fillText(o.label, lx, cy); }
      lijn(); x.beginPath(); x.moveTo(x0 + pad, y + hh); x.lineTo(W, y + hh); x.stroke(); V(x0, y, W, y + hh, o.actie); y += hh; }
    if (p.schuif) { const s = p.schuif, I = this.inst, isAuto = s.auto && I[s.auto], w = isAuto ? ({ versterking: this.autoGain, diepte: this.dieptePlot, voorwaarts: this.voorPlot, bereik: this.bereikPlot }[s.k] ?? I[s.k]) : I[s.k];
      const zet = (v) => { if (s.auto) I[s.auto] = false; this.zet(s.k, Math.max(s.lo, Math.min(s.hi, v))); };
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `bold ${Math.round(rh * 0.7)}px ${FONT}`; x.fillText(`${w}${s.eenheid === "%" ? "%" : " m"}`, x0 + pw / 2, y + rh * 0.75); y += rh * 1.5;
      // − [balk] +   (tik op de balk = die waarde)
      const bx0 = x0 + pad + rh * 1.2, bx1 = W - pad - rh * 1.2, by = y + rh / 2, f = Math.max(0, Math.min(1, (w - s.lo) / (s.hi - s.lo)));
      x.fillStyle = "#3c4048"; x.fillRect(bx0, by - rh * 0.06, bx1 - bx0, rh * 0.12); x.fillStyle = isAuto ? "#7d8792" : "#2f8fff"; x.fillRect(bx0, by - rh * 0.06, (bx1 - bx0) * f, rh * 0.12); x.beginPath(); x.arc(bx0 + (bx1 - bx0) * f, by, rh * 0.2, 0, 6.3); x.fill();
      for (const [cx, t, d] of [[x0 + pad + rh * 0.5, "–", -s.stap], [W - pad - rh * 0.5, "+", s.stap]]) { x.fillStyle = "#3a3e46"; x.fillRect(cx - rh / 2, y, rh, rh); x.fillStyle = "#fff"; x.font = `${Math.round(rh * 0.55)}px ${FONT}`; x.fillText(t, cx, y + rh / 2); V(cx - rh / 2, y, cx + rh / 2, y + rh, () => zet(w + d)); }
      V(bx0 - rh * 0.15, y, bx1 + rh * 0.15, y + rh, (px) => zet(Math.round((s.lo + ((px - bx0) / (bx1 - bx0)) * (s.hi - s.lo)) / s.stap) * s.stap)); y += rh * 1.4;
      if (s.auto) { x.strokeStyle = "#9aa0a8"; x.lineWidth = Math.max(1.5, 2 * k); const bx = x0 + pad, bs = rh * 0.42; x.strokeRect(bx, y + (rh - bs) / 2, bs, bs); if (isAuto) { x.fillStyle = "#2f8fff"; x.fillRect(bx + bs * 0.18, y + (rh - bs) / 2 + bs * 0.18, bs * 0.64, bs * 0.64); }
        x.fillStyle = "#fff"; x.textAlign = "left"; x.font = `${fl}px ${FONT}`; x.fillText("Auto", bx + bs + pad, y + rh / 2); V(x0, y, W, y + rh, () => this.zet(s.auto, !I[s.auto])); y += rh; } }
    top.max = Math.max(0, y + s0 - H + rh * 0.3); x.restore();
    // de kop: terug (‹), de titel, sluiten (×)
    x.fillStyle = "#30343b"; x.fillRect(x0, 0, pw, rh); x.fillStyle = "#fff"; x.textBaseline = "middle";
    if (this.menu.length > 1) { x.textAlign = "center"; x.font = `${Math.round(rh * 0.6)}px ${FONT}`; x.fillText("‹", x0 + rh / 2, rh * 0.46); this.menuVlakken.push({ x0, y0: 0, x1: x0 + rh, y1: rh, actie: () => this.menu.pop() }); }
    x.font = `bold ${fl}px ${FONT}`; x.textAlign = "left"; x.fillText(p.titel, x0 + (this.menu.length > 1 ? rh : pad), rh / 2);
    x.textAlign = "center"; x.font = `${Math.round(rh * 0.5)}px ${FONT}`; x.fillText("×", W - rh / 2, rh * 0.48); this.menuVlakken.push({ x0: W - rh, y0: 0, x1: W, y1: rh, actie: () => { this.menu = null; } });
    x.restore(); }

  // ---------- het beeld ----------
  /** De kaart van het beeld: welke meters waar op het scherm staan. rect = [x0, x1, y0, y1] van het hele beeld, zicht = wat er nu te zien is (ingezoomd: een stuk). */
  kaart(o) { const { bodem, onder = null } = o, W = this.c.width, H = this.c.height, I = this.inst, stand = this.gl ? this.stand() : "vooruit";
    // het bereik: vooruit zoals ingesteld (Auto: mee met de diepte); diepte Auto = de bodem in beeld plus wat ruimte, in stappen van 6 m (12, 18, 24)
    const ref = onder ?? bodem(0), R = I.voorwaartsAuto ? Math.max(6, Math.min(60, Math.ceil(ref * 1.5))) : I.voorwaarts; this.voorPlot = R;
    let maxB = ref; for (let v = stand === "omlaag" ? -R : 0; v <= R; v += R / 12) maxB = Math.max(maxB, bodem(v));
    this.dieptePlot = I.diepteAuto ? Math.min(60, Math.max(6, Math.ceil((maxB + 2.5) / 6) * 6)) : I.diepte;
    // Perspectief, Bereik Auto: de bodem in het buitenste derde deel (handleiding); de bundel raakt de bodem vanaf ± 1,9 × de diepte
    this.bereikPlot = I.bereikAuto ? Math.min(60, Math.max(10, Math.ceil((ref * 2.8) / 5) * 5)) : I.bereik;
    // versterking Auto: het toestel kiest zelf (Bobs opname: 73 % bij 8 m); dieper water een tikje meer
    this.autoGain = Math.round(Math.max(55, Math.min(85, 70 + (ref - 6) * 0.6)));
    const DA = this.dieptePlot, D1 = DA * 0.94 * Math.max(1, (H / W) * (16 / 9) * 0.85);
    let k;
    if (stand === "perspectief") { const P = this.bereikPlot, mpp = (P * 1.06) / H, L = (W / 2) * mpp; k = { stand, rect: [-L, L, P * 1.03, P * 1.03 - H * mpp], R: P, DA }; }
    else if (stand === "omlaag") { const XR = (W / 2) * (D1 / H) * 0.79; k = { stand, rect: [-XR, XR, 0, D1], R, DA }; }
    else { const X1 = R * 0.985, X0 = -0.4 * D1 * Math.min(1, (W / H) * (9 / 16)); k = { stand, rect: [X0, X1, 0, D1], wig: (-0.55 * D1) / X0, R, DA }; }
    if (stand === "perspectief") this.zoom = null;
    k.zicht = this.zoom ? this.zoomRect(k.rect) : k.rect; return k; }
  /** Ingezoomd: het stuk van het beeld rond het zoompunt (blijft binnen het hele beeld). */
  zoomRect([x0, x1, y0, y1]) { const z = this.zoom, w = (x1 - x0) / z.z, h = (y1 - y0) / z.z;
    const cx = Math.max(x0 + w / 2, Math.min(x1 - w / 2, z.cx)), cy = Math.max(Math.min(y0, y1) + Math.abs(h) / 2, Math.min(Math.max(y0, y1) - Math.abs(h) / 2, z.cy)); z.cx = cx; z.cy = cy;
    return [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2]; }
  /** Knijpen of spreiden met twee vingers (Vooruit en Omlaag): f > 1 = inzoomen, rond (px, py) in canvas-pixels. Rechtsboven verschijnt dan het hele beeld klein. */
  knijp(f, px, py) { const k = this.laatste?.kaart; if (!k || k.stand === "perspectief") return false; const [a, b, c, d] = k.zicht, W = this.c.width, H = this.c.height;
    const wx = a + (px / W) * (b - a), wy = c + (py / H) * (d - c), z0 = this.zoom?.z ?? 1, z = Math.max(1, Math.min(6, z0 * f));
    if (z < 1.04) { this.zoom = null; this.herteken(); return true; }
    const [x0, x1, y0, y1] = k.rect, w = (x1 - x0) / z, h = (y1 - y0) / z;   // het punt onder de vingers blijft onder de vingers
    this.zoom = { z, cx: wx - (px / W - 0.5) * w, cy: wy - (py / H - 0.5) * h }; k.zicht = this.zoomRect(k.rect); this.herteken(); return true; }
  /** Een tik in het kleine venster (ingezoomd): daarheen schuiven. */
  tikExtra(px, py) { const v = this.inzetVak; if (!this.zoom || !v || px < v.x0 || px > v.x1 || py < v.y0 || py > v.y1) return false; const [x0, x1, y0, y1] = this.laatste.kaart.rect;
    this.zoom.cx = x0 + ((px - v.x0) / (v.x1 - v.x0)) * (x1 - x0); this.zoom.cy = y0 + ((py - v.y0) / (v.y1 - v.y0)) * (y1 - y0); this.laatste.kaart.zicht = this.zoomRect(this.laatste.kaart.rect); return true; }
  /**
   * bodem(v) = diepte op v meter voor de transducer (negatief = erachter); vissen = [{ v, d, lengte, hoek, soort, zij }];
   * school = [{ v, d }]; planten = [{ v, bodem, top }]; aas = { v, d } of null; onder = diepte onder de boot; richting = stand van de transducer.
   * Voor Perspectief ook: bodemXY(opzij, vooruit) en rond = [{ f, l, d, lengte, hoek, soort }] (vissen om de boot).
   */
  teken(o) { this.t += 1; if (this.pauze && this.laatste) { this.overlay(this.laatste); return; } // stilgezet met de pauzeknop: het beeld staat stil, het menu werkt nog
    const kaart = this.kaart(o); const t0 = performance.now();
    if (this.gl) { try { this.beeldGL(o, kaart); } catch (e) { console.warn("livescope GL:", e.message); this.gl = null; } }
    if (!this.gl) this.beeldCPU(o, { X0: kaart.rect[0], X1: kaart.rect[1], D1: kaart.rect[3], wig: kaart.wig });
    this.ms = performance.now() - t0;
    this.laatste = { o, kaart }; this.overlay(this.laatste); }
  /** Een keer alles tekenen in een klein vak (achter het laadscherm), zodat de shaders klaar zijn als je de livescope opent. */
  opwarmen() { if (!this.gl) return; const b = new Float32Array(1024).fill(5), b2 = new Float32Array(96 * 96).fill(5), e = new Float32Array(VELDEN).fill(0.5);
    for (const stand of [0, 2]) for (const spoor of [false, true]) this.gl.teken(4, 4, { nacht: 1, rect: [-1, 1, 0, 2], stand, wig: 1, t: 0, bodem: b, bodemAB: [-1, 1], bodem2: b2, b2: [-1, 1, 0, 2], bereik: 2, echo: e, n: 1, ruis: 1, ghost: 1, tvg: 1, zenden: true, versterk: 1, cg: 1, schema: 0, vullen: false, doof: 0.5, spoor });
    this.gl.rt = Object.fromEntries(Object.entries(this.gl.rt).filter(([, r]) => { if (r.w > 4) return true; this.gl.gl.deleteTexture(r.t); this.gl.gl.deleteFramebuffer(r.f); return false; })); }
  /** Het beeld op de grafische kaart (src/livescope-gl.js): eerst de lijst met echo's, dan tekenen en naar het scherm-canvas. */
  beeldGL(o, kaart) { const c = this.c, W = c.width, H = c.height, I = this.inst, st = { vooruit: 0, omlaag: 1, perspectief: 2 }[kaart.stand];
    const p = { stand: st, wig: kaart.wig, t: this.t * 0.1, bereik: kaart.R, ruis: I.ruis, ghost: I.ghost, tvg: I.tvg, zenden: I.zenden, versterk: Math.max(0.15, this.gain / 68) ** 0.8, cg: 0.5 + I.kleurversterking / 100, schema: I.schema, vullen: I.bodemVullen && st !== 2, nacht: Math.max(0, Math.min(1, o.nacht ?? 0)) };
    const bodemen = (rect) => { if (st === 2) { const b2 = (this.b2 ??= new Float32Array(96 * 96)), [l0, l1, f0, f1] = rect, fy0 = Math.min(f0, f1), fy1 = Math.max(f0, f1), fn = o.bodemXY ?? ((l, f) => o.bodem(f));
        for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) b2[j * 96 + i] = fn(l0 + ((l1 - l0) * i) / 95, fy0 + ((fy1 - fy0) * j) / 95); return { bodem2: b2, b2: [l0, l1, fy0, fy1] }; }
      const b = (this.b1 ??= new Float32Array(1024)), [a, z] = rect; for (let i = 0; i < 1024; i++) b[i] = o.bodem(a + ((z - a) * i) / 1023); return { bodem: b, bodemAB: [a, z] }; };
    const n = this.echos(o, kaart, kaart.zicht, W, H);
    this.gl.teken(W, H, { ...p, ...bodemen(kaart.zicht), rect: kaart.zicht, echo: this.echo, n, doof: I.sporen ? Math.exp(-0.1 / SPOOR_S[I.sporen]) : 0, spoor: I.sporen > 0 });
    const B = (this.bronC ??= document.createElement("canvas")); if (B.width !== W || B.height !== H) { B.width = W; B.height = H; }
    const bx = B.getContext("2d"); bx.drawImage(this.gl.c, 0, 0, W, H, 0, 0, W, H); this.bron = B;
    if (this.zoom) { // het kleine venster rechtsboven: het hele beeld
      const iw = Math.round(W * 0.3), ih = Math.round(H * 0.3), n2 = this.echos(o, kaart, kaart.rect, iw, ih);
      this.gl.teken(iw, ih, { ...p, ...bodemen(kaart.rect), rect: kaart.rect, echo: this.echo, n: n2, doof: 0, spoor: false });
      const Z = (this.inzetC ??= document.createElement("canvas")); if (Z.width !== iw || Z.height !== ih) { Z.width = iw; Z.height = ih; } Z.getContext("2d").drawImage(this.gl.c, 0, 0, iw, ih, 0, 0, iw, ih); } }
  /**
   * De echo's als vlakjes voor de shader (VELDEN getallen per stuk). Naar de bundel van de LVS34: hoe verder weg, hoe breder en vager;
   * een vis die opzij zwemt geeft een lange echo, een vis die op je af zwemt een korte; wie uit de 20°-bundel zwemt, vervaagt.
   */
  echos(o, kaart, [x0, x1, y0, y1], W, H) { const { vissen = [], aas = null, school = [], planten = [], takken = [], wolk: turb = null, wolken = [], rond = [] } = o, t = this.t;
    let e = this.echo; const ppx = W / Math.abs(x1 - x0), ppy = H / Math.abs(y1 - y0), mx = (px) => px / ppx, my = (px) => px / ppy; let n = 0;
    const zet = (cx, cy, hx, hy, hoek, soort, sterk, zaad, buig = 0, kop = 1, c3 = 0, c4 = 0) => { if (sterk <= 0.01) return; if ((n + 1) * VELDEN > e.length) { const g = new Float32Array(e.length * 2); g.set(e); e = this.echo = g; }
      e.set([cx, cy, hx, hy, hoek, soort, sterk, zaad, buig, kop, c3, c4], n * VELDEN); n++; };
    const lx = Math.min(x0, x1) - 2, hx_ = Math.max(x0, x1) + 2, ly = Math.min(y0, y1) - 2, hy_ = Math.max(y0, y1) + 2, binnen = (x, y) => x > lx && x < hx_ && y > ly && y < hy_;
    const stip = (x, y, rpx, s, zaad) => { if (binnen(x, y)) zet(x, y, mx(rpx) * 1.4, my(rpx) * 1.4, 0, 3, s, zaad); };
    if (!this.inst.zenden) return 0;
    if (kaart.stand === "perspectief") { // van boven: vissen in de platte bundel als ze op de goede diepte zwemmen (de bundel kijkt 8°–28° omlaag)
      rond.forEach((f, i) => { const r = Math.hypot(f.f, f.l); if (!binnen(f.l, f.f) || r < 0.5) return; const inB = Math.min(1, Math.max(0, (f.d - r * 0.14 + 0.6) / 1.2)) * Math.min(1, Math.max(0, (r * 0.53 + 0.6 - f.d) / 1.2)); if (inB <= 0) return;
        const a = f.hoek ?? 0, L = f.lengte * 0.5 + r * 0.02, T = f.lengte * 0.16 + r * 0.012; zet(f.l, f.f, Math.max(L, mx(3)) * 1.4, Math.max(T, my(2.4)) * 1.4, Math.atan2(Math.cos(a), Math.sin(a)), f.soort === "Meerval" ? 1 : f.soort === "Karper" || f.soort === "Brasem" ? 2 : 0, inB * (1 - r / 80), i * 0.37 + 0.1); });
      return n; }
    for (const p of planten) { if (p.v < lx || p.v > hx_) continue; for (let d = p.bodem; d > p.top; d -= 0.22) stip(p.v + Math.sin(d * 5 + p.v) * 0.05, d, 1.8, 0.45 * (0.4 + 0.6 * (d - p.top) / (p.bodem - p.top + 0.01)), d * 3.1); }
    for (const tk of takken) { const dx = tk.v1 - tk.v0, dy = tk.d1 - tk.d0, L = Math.hypot(dx, dy); if (!binnen((tk.v0 + tk.v1) / 2, (tk.d0 + tk.d1) / 2)) continue; zet((tk.v0 + tk.v1) / 2, (tk.d0 + tk.d1) / 2, L / 2 + mx(2), Math.max(0.04, my(1.6)), Math.atan2(dy, dx), 4, 0.8, tk.v0 * 1.7); }
    school.forEach((s, i) => stip(s.v + Math.sin(t * 0.07 + s.d * 9) * 0.04, s.d + Math.cos(t * 0.05 + s.v * 7) * 0.03, 2.1, 0.7, i * 0.61));
    // de wolken van een aanbeet en een dril (src/meerval.js Wolken): wazig of korrelig, achter de vissen
    wolken.forEach((w) => { if (!binnen(w.v, w.d)) return; zet(w.v, w.d, (w.b / 2) * 1.35, (w.h / 2) * 1.35, 0, 5, w.sterk, w.zaad, 0, 1, w.h / w.b, w.soort === 1 ? w.b / 2 / 1.35 / 0.09 : 0); });
    // (16-12) de vissen. Een meerval naar Bobs opnames (/root/wt/livescope-analyse.md): de echo is zo lang als de vis als hij dwars door het beeld
    // zwemt (± 0,85–1,05 m voor een meerval van ± 1 m), 0,35 × zo lang als hij recht op je af zwemt, ± 0,27 m dik; de kop iets lager dan de staart (± 4°),
    // en hij helt mee als hij stijgt of zakt. Andere vissen: alleen een vage vlek (Bob 16-12: op de livescope zie je geen soorten).
    vissen.forEach((f, i) => { if (!binnen(f.v, f.d)) return; const r = Math.hypot(f.v, f.d), ver = Math.min(0.45, (r / 30) * 0.45), half = 0.3 + r * 0.176, zij = f.zij == null ? 0 : Math.abs(f.zij) / half;
      const fade = 1 - Math.min(1, Math.max(0, (zij - 0.55) / 0.45)) ** 2, z = (f.sterk ?? 1) * (1 - ver) * fade, zaad = (f.vis?.id ?? i) * 0.731 + 0.13, cs = Math.cos(f.hoek ?? 0), kop = cs >= 0 ? 1 : -1;
      if (f.lengte < 0.3) { stip(f.v, f.d, 2.6, 0.7 * fade, zaad); return; }
      const wijd = r * 0.025, helling = Math.max(-1.2, Math.min(1.2, f.helling ?? 0));   // verder weg breder (de bundel waaiert uit)
      if (f.staand) { zet(f.v, f.d - f.lengte * 0.15, Math.max(f.lengte * 0.5, my(6)) * 1.35, Math.max(0.06 + f.lengte * 0.05 + wijd * 0.3, mx(2.4)) * 1.35, -Math.PI / 2 * kop, 1, z, zaad, 0, kop); return; }   // een reus aan de haak hangt rechtop
      if (f.soort === "Meerval") { const L = f.lengte * 0.9 * (0.35 + 0.65 * Math.abs(cs)) + wijd, T = 0.08 + f.lengte * 0.12 + r * 0.008, sch = Math.max(0, Math.min(1, f.schud ?? 0));
        zet(f.v, f.d, Math.max(L * 0.5, mx(5)) * 1.35 * (1 - sch * 0.35), Math.max(T * 0.5, my(2.6)) * 1.35 * (1 + sch * 1.1), kop * (helling * Math.min(1, Math.abs(cs) * 1.5 + 0.3) + 0.07), 1, z * (0.6 + 0.4 * Math.min(1, f.lengte / 1.1)) * (1 + sch * 0.25), zaad, f.buig ?? 0, kop, sch); return; }
      const L = f.lengte * (0.45 + 0.55 * Math.abs(cs)) + wijd, T = 0.08 + f.lengte * 0.25 + r * 0.008;
      const ts = t * 0.1, wx = Math.sin(ts * 11 + zaad * 7) * 0.035, wy = Math.cos(ts * 13 + zaad * 5) * 0.025;   // het visje schudt wat heen en weer (staartslag)
      zet(f.v + wx, f.d + wy, Math.max(L * 0.5, mx(3.5)) * 1.35, Math.max(T * 0.5, my(2.4)) * 1.35, kop * helling * 0.8, 0, z * 0.62, zaad, 0, kop); });
    if (aas && aas.v != null) { for (let i = 0; i < 4; i++) stip(aas.v, aas.d - i * 0.06, 1.6, 0.9 - i * 0.12, 5 + i); for (let d = aas.d - 0.4; d > 0.4; d -= 0.35) if (h2(d * 10, t >> 2) > 0.45) stip(aas.v + Math.sin(d * 3) * 0.02, d, 0.9, 0.25, d); }   // het aas: een streepje rechtop, met een vage lijn naar boven
    return n; }
  /** Het sonarbeeld op de CPU: per pixel water, bodem en onder de bodem, daarna de echo's als vlekken. */
  beeldCPU({ bodem, vissen = [], aas = null, school = [], planten = [], takken = [], wolk: turb = null }, { X0, X1, D1, wig }) {
    const t = this.t, c = this.c, W = c.width, H = c.height, I = this.inst, pal = PALETTEN[I.schema] ?? PALETTEN[0];
    const versterk = Math.max(0.15, this.gain / 68) ** 0.8, cg = 0.5 + I.kleurversterking / 100, ruisF = 1 - I.ruis * 0.22, tvg = I.tvg;
    const BH = Math.max(80, Math.round((BW * H) / W)); if (this.klein.width !== BW || this.klein.height !== BH) { this.klein.width = BW; this.klein.height = BH; this.beeld = this.kx.createImageData(BW, BH); }
    const px = this.beeld.data, bod = new Float32Array(BW); for (let i = 0; i < BW; i++) bod[i] = bodem(X0 + ((i + 0.5) / BW) * (X1 - X0));
    for (let j = 0; j < BH; j++) { const d = ((j + 0.5) / BH) * D1;
      for (let i = 0; i < BW; i++) { const v = X0 + ((i + 0.5) / BW) * (X1 - X0), b = bod[i], o = (j * BW + i) * 4;
        if (v < 0 && d < -v * wig) { px[o] = px[o + 1] = px[o + 2] = 6; px[o + 3] = 255; continue; } // buiten de bundel: zwart
        if (!I.zenden) { px[o] = pal[0]; px[o + 1] = pal[1]; px[o + 2] = pal[2]; px[o + 3] = 255; continue; }   // Zenden uit: geen echo's
        const korrel = h2(i + t * 7.3, j - t * 3.1); let s = 0.01 + korrel * 0.035 * ruisF, onderB = false;
        if (d < b - 0.15) {
          // het water: effen met een fijne korrel; af en toe een lichter spikkeltje; bij de transducer de waaier (TVG dempt die)
          const r = Math.hypot(v, d * 0.9);
          if (d > b - 0.7) { const hr = h2(i, 91); if (hr > 0.82) s += (0.2 + (hr - 0.82) * 2) * (1 - (b - d) / 0.7) * (0.6 + korrel * 0.4); }
          if (korrel > 0.9985 && I.ruis < 2) s += 0.16; s += (wolk(i * 0.08 + t * 0.01, j * 0.1) - 0.5) * 0.04 * ruisF;
          if (r < 3.0 && v > -0.15) { const a = Math.atan2(d, v), st = h2(Math.round(a * 140), Math.floor(r * 3 + h2(Math.round(a * 140), 5) * 3) + (t >> 2)); if (st > 0.82 && a < 1.45) s += ((0.32 + korrel * 0.15) * (1 - r / 3.0) ** 0.7 + 0.06) * (1 - tvg * 0.25); }
        } else if (d < b + 0.75) {
          // de bodem: een dikke kern met lichtere randen en schuine strepen
          const x_ = (d - b + 0.15) / 0.9, kern = Math.sin(Math.min(1, x_ * 1.15) * Math.PI) ** 1.3, streep = wolk((i * 0.9 - j * 1.6) * 0.09, (i * 0.3 + j * 0.9) * 0.6) * 0.6 + wolk(i * 0.05 + 7, j * 0.12) * 0.4, fijn = wolk((i * 1.4 - j * 2.2) * 0.25, (i + j) * 0.9);
          const dikte = (0.65 + wolk(i * 0.018 + 3, 1.7) * 0.55) * (1 - Math.max(0, v) / 50); s = 0.36 + kern * 0.52 * dikte + (streep - 0.5) * 0.36 + (fijn - 0.5) * 0.16 + (korrel - 0.5) * 0.08 - (1 - kern) * 0.12;
        } else {
          // onder de bodem: donker met schuine vegen (Ghost afwijzen dempt ze)
          const veeg = wolk((i * 0.35 + j * 0.15) * 0.12, (j * 0.35 - i * 0.12) * 0.05) * wolk(i * 0.6 - j * 0.3, j * 0.25), diep = d - b - 0.75; onderB = true;
          s = 0.03 + Math.max(0, veeg - 0.3) * 1.3 * Math.max(0.25, 1 - diep / 4) * (1 - I.ghost * 0.2) + korrel * 0.04;
        }
        if (s > 0.08) s *= versterk; s = 0.04 + (s - 0.04) * cg;
        if (onderB && I.bodemVullen) { const q = Math.max(0, Math.min(1, s)); px[o] = 70 + q * 90; px[o + 1] = 42 + q * 55; px[o + 2] = 18 + q * 25; px[o + 3] = 255; continue; }   // Bodem vullen: bruin
        const k = Math.max(0, Math.min(255, (s * 255) | 0)) * 3; px[o] = pal[k]; px[o + 1] = pal[k + 1]; px[o + 2] = pal[k + 2]; px[o + 3] = 255; } }
    this.kx.putImageData(this.beeld, 0, 0); this.bron = this.klein;
    if (!I.zenden) return;
    // vissen, visjes, planten en het aas: lichtgevende vlekken die optellen (kleuren uit het gekozen palet)
    const X = (v) => ((v - X0) / (X1 - X0)) * BW, Y = (d) => (d / D1) * BH, k = this.kx, ppm = BW / (X1 - X0), ppmY = BH / D1; k.globalCompositeOperation = "source-over";
    const kl = (q, a) => { const i = Math.round(Math.min(1, q) * 255) * 3; return `rgba(${pal[i]},${pal[i + 1]},${pal[i + 2]},${a})`; };
    const vlek = (cx, cy, rx, ry, sterk) => { k.save(); k.translate(cx, cy); k.scale(1, ry / rx); const g = k.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, kl(0.95, Math.min(1, 1.0 * sterk))); g.addColorStop(0.28, kl(0.8, Math.min(1, 0.95 * sterk))); g.addColorStop(0.5, kl(0.66, 0.85 * sterk)); g.addColorStop(0.7, kl(0.56, 0.6 * sterk)); g.addColorStop(0.86, kl(0.42, 0.35 * sterk)); g.addColorStop(1, kl(0.18, 0)); k.fillStyle = g; k.beginPath(); k.arc(0, 0, rx, 0, 6.3); k.fill(); k.restore(); };
    const stip = (cx, cy, r, sterk) => { const g = k.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, kl(0.5, sterk)); g.addColorStop(0.5, kl(0.42, sterk * 0.6)); g.addColorStop(1, kl(0.18, 0)); k.fillStyle = g; k.beginPath(); k.arc(cx, cy, r, 0, 6.3); k.fill(); };
    for (const p of planten) { if (p.v < X0 || p.v > X1) continue; for (let d = p.bodem; d > p.top; d -= 0.22) stip(X(p.v) + Math.sin(d * 5 + p.v) * 1.1, Y(d), 1.8, 0.45 * (0.4 + 0.6 * (d - p.top) / (p.bodem - p.top + 0.01))); }
    for (const tk of takken) { const n = 14; for (let i = 0; i <= n; i++) { const f = i / n, v = tk.v0 + (tk.v1 - tk.v0) * f, d = tk.d0 + (tk.d1 - tk.d0) * f; if (v < X0 || v > X1) continue; vlek(X(v), Y(d), 1.6, 1.1, 0.75); } }
    for (const s of school) { if (s.v < X0 || s.v > X1) continue; stip(X(s.v) + Math.sin(t * 0.7 + s.d * 9) * 0.8, Y(s.d) + Math.cos(t * 0.5 + s.v * 7) * 0.5, 2.0, 0.7); }
    for (const f of vissen) { if (f.v < X0 || f.v > X1 || f.d > D1) continue;
      const ver = Math.max(0, f.v) / 30, cs = Math.cos(f.hoek ?? 0), kop = cs >= 0 ? 1 : -1, L = f.lengte * ppm * (0.45 + 0.55 * Math.abs(cs)) + ver * 6, cx = X(f.v), cy = Y(f.d), wieg = Math.sin(t * 0.25 + f.v * 3) * 0.5, z = (f.sterk ?? 1) * (1 - ver * 0.45) * Math.min(1.3, versterk);
      if (f.lengte < 0.3) { stip(cx, cy, 2.6, 0.85); continue; }
      if (f.staand) { const hS = f.lengte * ppmY; for (let i = 0; i < 9; i++) { const a = i / 8; vlek(cx + Math.sin(t * 0.6 + a * 5) * 1.2, cy - hS * (a - 0.35), Math.max(2.2, f.lengte * ppm * 0.08), Math.max(1.8, hS * 0.09), z * (1 - Math.abs(a - 0.35) * 0.6)); } continue; }
      const dik = Math.max(2.4, ppmY * (0.14 + f.lengte * 0.1)) + ver * 3;
      if (f.soort === "Meerval") { const LM = f.lengte * ppm * 1.1 * (0.35 + 0.65 * Math.abs(cs)), buig = (f.buig ?? 0) * dik * 3, r0 = Math.sin(t * 0.7 + f.v * 4) * 0.25;
        vlek(cx + kop * LM * 0.28, cy - dik * 0.1, Math.max(3.2, LM * 0.24), dik * (1.05 + r0 * 0.2), z); vlek(cx + kop * LM * 0.08, cy + dik * 0.12, Math.max(3, LM * 0.24), dik * 1.1, z); vlek(cx + kop * LM * 0.38, cy + dik * 0.25 * r0, Math.max(2, LM * 0.12), dik * 0.7, z * 0.8);
        for (let i = 0; i < 14; i++) { const a = (i + 1) / 14; vlek(cx - kop * LM * (0.05 + a * 0.55), cy + buig * 0.5 * a * a + wieg * a * 0.4, Math.max(2, LM * (0.13 - a * 0.06)), dik * (0.6 - a * 0.32), z * (0.75 - a * 0.4)); }
      } else if (f.soort === "Karper" || f.soort === "Brasem") { vlek(cx + kop * L * 0.04, cy, Math.max(3, L * 0.42), dik * 1.5, z); vlek(cx - kop * L * 0.45, cy + wieg * 0.3, Math.max(1.4, L * 0.13), dik * 0.7, z * 0.7); }
      else { vlek(cx + kop * L * 0.05, cy, Math.max(2.6, L * 0.45), dik, z); vlek(cx - kop * L * 0.42, cy, Math.max(1.4, L * 0.2), dik * 0.6, z * 0.6); }
      for (let i = 0; i < 3; i++) { const q = Math.sin(t * 0.9 + i * 2.3 + f.v * 5); vlek(cx + (i - 1) * L * 0.3 + q * 1.2, cy + q * dik * 0.4, Math.max(1.4, L * 0.12), dik * 0.45, 0.5 * z); }
      if (f.soort !== "Meerval") vlek(cx - kop * L * 0.85, cy, Math.max(2, L * 0.55), dik * 0.4, 0.3 * z); }
    if (turb && turb.v >= X0 && turb.v <= X1) { const n = 60, r = 0.4 + turb.t * 1.4; for (let i = 0; i < n; i++) { const a = h2(i, 7) * 6.28, q = Math.sqrt(h2(i, 3)), dd = turb.d + Math.sin(a) * r * q * 0.8 + turb.t * 0.8, vv = turb.v + Math.cos(a) * r * q; stip(X(vv), Y(dd), 1.6 + q, 0.6 * (1 - turb.t / 3)); } }
    if (aas && aas.v != null) { const ax = X(aas.v), ay = Y(aas.d); for (let i = 0; i < 4; i++) stip(ax, ay - i * ppmY * 0.08, 1.6, 0.9 - i * 0.12); for (let d = aas.d - 0.4; d > 0.4; d -= 0.35) if (h2(d * 10, t >> 2) > 0.45) stip(ax + Math.sin(d * 3) * 0.3, Y(d), 0.9, 0.25); } }

  /** Het sonarbeeld naar het scherm, met raster, cijfers, knoppen, balk en menu erover. */
  overlay({ o, kaart }) { const { richting = null, boot = null, onder = null, temp = 14.8, snelheid = 0, volt = 12.5, tijd = "12:50" } = o, I = this.inst;
    const c = this.c, W = c.width, H = c.height, F = Math.min(H, (W * 9) / 16), x = this.x, { stand, wig, R, DA } = kaart, [a, b, c0, d] = kaart.zicht;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(this.bron, 0, 0, W, H);
    const sx = (v) => ((v - a) / (b - a)) * W, sy = (y) => ((y - c0) / (d - c0)) * H, lijn = Math.max(1, F / 600), pxM = Math.min(W / Math.abs(b - a), H / Math.abs(d - c0));
    // worden de hokjes van 1 bij 1 m te klein, dan 2 bij 2 m (zoals op de livescope zelf); bij een groot bereik 5 of 10 m, ingezoomd 0,5 m
    const stapM = pxM > F * 0.3 ? 0.5 : pxM >= F * 0.075 ? 1 : pxM >= F * 0.0375 ? 2 : pxM >= F * 0.015 ? 5 : 10, elke = Math.max(1, Math.ceil((F * 0.055) / (pxM * stapM)));
    const fmt = (v) => String(Math.round(Math.abs(v) * 10) / 10);
    x.strokeStyle = "rgba(255,255,255,0.33)"; x.lineWidth = lijn; x.fillStyle = "#fff"; x.font = `${Math.round(F * 0.034)}px ${FONT}`;
    // bovenaan de afstand (Vooruit: achter de transducer links van 0; Omlaag en Perspectief: opzij), links de diepte (Perspectief: vooruit)
    const lo = Math.min(c0, d), hi = Math.max(c0, d);
    x.textAlign = "center"; x.textBaseline = "top"; let i = 0;
    for (let v = Math.ceil(a / stapM) * stapM; v <= b; v += stapM, i++) { if (I.grid === "grid") { x.beginPath(); x.moveTo(sx(v), 0); x.lineTo(sx(v), H); x.stroke(); } if (i % elke === 0) x.fillText(fmt(v), sx(v), F * 0.004); }
    x.textAlign = "left"; x.textBaseline = "middle"; i = 0;
    for (let y = Math.ceil(lo / stapM) * stapM; y <= hi; y += stapM, i++) { if (y <= 0.001 && stand !== "perspectief") continue; if (I.grid === "grid") { x.beginPath(); x.moveTo(0, sy(y)); x.lineTo(W, sy(y)); x.stroke(); } if (i % elke === 0 && sy(y) > F * 0.05 && sy(y) < H - F * 0.03) x.fillText(fmt(y), F * 0.006, sy(y)); }
    // Radiaal: cirkels om de transducer met hoeklijnen om de 15° (binnen de bundel)
    const [h0, h1] = stand === "vooruit" ? [-0.02, 135] : stand === "omlaag" ? [22.5, 157.5] : [-157.5, -22.5], pt = (r, gr) => { const q = (gr * Math.PI) / 180; return stand === "perspectief" ? [sx(Math.cos(q) * r), sy(-Math.sin(q) * r)] : [sx(Math.cos(q) * r), sy(Math.sin(q) * r)]; };
    if (I.grid === "radiaal") { const st = stapM * 2, rm = Math.hypot(Math.max(Math.abs(a), Math.abs(b)), hi) * 1.2; x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
      for (let r = st; r < rm; r += st) { x.beginPath(); for (let g = h0; g <= h1 + 0.01; g += 2.5) { const [px_, py_] = pt(r, g); g === h0 ? x.moveTo(px_, py_) : x.lineTo(px_, py_); } x.stroke(); }
      for (let g = Math.ceil(h0 / 15) * 15; g <= h1; g += 15) { const [p0x, p0y] = pt(0, g), [p1x, p1y] = pt(rm, g); x.beginPath(); x.moveTo(p0x, p0y); x.lineTo(p1x, p1y); x.stroke(); } x.restore(); }
    // de rand van de bundel (wit)
    x.strokeStyle = "#fff"; x.lineWidth = lijn * 2; x.beginPath();
    if (stand === "vooruit") { const X0 = kaart.rect[0], X1 = kaart.rect[1]; x.moveTo(sx(X0), sy(-X0 * wig)); x.lineTo(sx(0), sy(0.02)); x.lineTo(sx(X1 * 0.3), sy(0)); }
    else if (stand === "omlaag") { const r = hi * 3; x.moveTo(...pt(r, 22.5)); x.lineTo(sx(0), sy(0)); x.lineTo(...pt(r, 157.5)); }
    else { x.moveTo(...pt(R, -157.5)); x.lineTo(sx(0), sy(0)); x.lineTo(...pt(R, -22.5)); for (let g = -22.5; g >= -157.5; g -= 2.5) x.lineTo(...pt(R, g)); }
    x.stroke();
    this.gegevens(x, F, { onder, temp, snelheid, volt, tijd });
    if (!this.zoom) this.bundelPict(x, W, F, richting, boot);
    // het kleine venster rechtsboven als je ingezoomd bent (handleiding: Inzoomen), met een kader waar je bent
    this.inzetVak = null; if (this.zoom && this.inzetC) { const iw = this.inzetC.width, ih = this.inzetC.height, ix = W - iw - F * 0.02, iy = F * 0.02;
      x.drawImage(this.inzetC, ix, iy); x.strokeStyle = "#fff"; x.lineWidth = lijn * 1.5; x.strokeRect(ix, iy, iw, ih); const [r0, r1, r2, r3] = kaart.rect, q = (v, m0, m1, s0, sw) => s0 + ((v - m0) / (m1 - m0)) * sw;
      x.strokeRect(q(a, r0, r1, ix, iw), q(c0, r2, r3, iy, ih), ((b - a) / (r1 - r0)) * iw, ((d - c0) / (r3 - r2)) * ih); this.inzetVak = { x0: ix, x1: ix + iw, y0: iy, y1: iy + ih }; }
    // de schermknoppen (Schermbediening), zoals op Bobs opname; Perspectief: alleen het bereik onderin het midden (zoals in de handleiding)
    const U = (F * 16) / 9; this.knoppen = [];
    const knop = (kx_, ky, tekst, klein, bb, h, id) => { const bw = U * bb, bh = F * h; x.fillStyle = "rgba(58,62,70,0.85)"; x.fillRect(kx_ - bw / 2, ky - bh / 2, bw, bh); this.knoppen.push({ id, x0: kx_ - bw / 2, x1: kx_ + bw / 2, y0: ky - bh / 2, y1: ky + bh / 2 });
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; const rg = tekst.split("\n"); x.font = `${Math.round(F * (klein ? 0.026 : 0.05))}px ${FONT}`; rg.forEach((r_, j) => x.fillText(r_, kx_, ky + (j - (rg.length - 1) / 2) * F * 0.03)); };
    if (I.schermbediening && stand === "perspectief") { const by = H - F * 0.086; for (const [dx, tk, kl, id] of [[-0.085, "–", false, "bereik-"], [0, I.bereikAuto ? `Auto\n${R}m` : `${R}m`, true, "pbereik"], [0.085, "+", false, "bereik+"]]) knop(W / 2 + U * dx, by, tk, kl, 0.074, 0.09, id); }
    else if (I.schermbediening) { const by = H - F * 0.086; knop(U * 0.08, by, "II", false, 0.074, 0.09, "pauze");
      for (const [px_, tk, kl, id] of [[0.257, "–", false, "bereik-"], [0.342, `${R}m`, true, "bereik"], [0.427, "+", false, "bereik+"]]) knop(U * px_, by, tk, kl, 0.074, 0.09, id);
      for (const [px_, tk, kl, id] of [[0.794, "+", false, "ver+"], [0.709, I.versterkingAuto ? `Auto\n${this.autoGain}%` : `Ver.\n${I.versterking}%`, true, "ver"], [0.624, "–", false, "ver-"]]) knop(W - U * (1 - px_), by, tk, kl, 0.074, 0.09, id);
      const rx = W - U * 0.034; knop(rx, H - F * 0.355, "–", false, 0.05, 0.12, "diep-"); knop(rx, H - F * 0.222, I.diepteAuto ? `Auto\n${DA}m` : `${DA}m`, true, 0.05, 0.12, "auto"); knop(rx, H - F * 0.095, "+", false, 0.05, 0.12, "diep+");
      x.textAlign = "left"; x.textBaseline = "middle"; x.font = `${Math.round(F * 0.025)}px ${FONT}`; x.fillStyle = "#fff"; x.fillText("GLS10", U * 0.045, H - F * 0.145); }
    this.tekenBalk(x, W, H, F);
    if (this.menu) this.tekenMenu(x, W, H, F); else this.paneel = null; }
  /** Linksboven groot de diepte, daaronder watertemperatuur, snelheid (knopen), accuspanning en tijd (zoals op Bobs opname). */
  gegevens(x, F, { onder, temp, snelheid, volt, tijd }) { const L0 = F * 0.08; x.fillStyle = "#fff"; x.textAlign = "left"; x.textBaseline = "alphabetic"; x.shadowColor = "rgba(0,0,0,0.5)"; x.shadowBlur = F * 0.01;
    if (onder != null) { x.font = `bold ${Math.round(F * 0.19)}px ${FONT}`; const tk = onder.toFixed(1); x.fillText(tk, L0, F * 0.175); const bw = x.measureText(tk).width; x.font = `bold ${Math.round(F * 0.1)}px ${FONT}`; x.fillText("m", L0 + bw + F * 0.005, F * 0.175); }
    [[temp.toFixed(2), "°", "C"], [snelheid.toFixed(2), "k", "t"], [volt.toFixed(1), "", "V"], [tijd, "", ""]].forEach(([w, e1, e2], i) => { const y = F * (0.226 + i * 0.0445); x.font = `${Math.round(F * 0.056)}px ${FONT}`; x.fillText(w, L0, y); const bw = x.measureText(w).width; x.font = `${Math.round(F * 0.027)}px ${FONT}`; if (e1) x.fillText(e1, L0 + bw + 2, y - F * 0.022); if (e2) x.fillText(e2, L0 + bw + 2, y - (e1 ? 0 : F * 0.002)); });
    x.shadowBlur = 0; }
  /** Waar kijkt de transducer heen? (een bellyboat van boven met de bundel; niet van Garmin, maar handig in het spel) */
  bundelPict(x, W, F, richting, boot) { if (richting === null) return; const r = F * 0.09, cx = W - F * 0.2, cy = F * 0.2; x.save(); x.fillStyle = "rgba(10,14,30,0.55)"; x.beginPath(); x.arc(cx, cy, r * 1.2, 0, 6.3); x.fill();
    x.strokeStyle = "rgba(255,255,255,0.35)"; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r * 1.2, 0, 6.3); x.stroke();
    if (boot !== null) { x.strokeStyle = "rgba(90,200,90,0.85)"; x.lineWidth = r * 0.12; x.beginPath(); x.arc(cx, cy, r * 1.12, Math.PI * 0.3, Math.PI * 0.7); x.stroke(); x.save(); x.translate(cx, cy); x.rotate(-boot); x.fillStyle = "rgba(255,255,255,0.75)"; x.beginPath(); x.moveTo(0, -r * 0.42); x.quadraticCurveTo(r * 0.3, -r * 0.2, r * 0.26, r * 0.32); x.lineTo(-r * 0.26, r * 0.32); x.quadraticCurveTo(-r * 0.3, -r * 0.2, 0, -r * 0.42); x.fill(); x.restore(); }   /* (Bob 3-12) de boot zelf, gedraaid zoals hij in beeld ligt */
    const a = -Math.PI / 2 - richting; x.fillStyle = "rgba(255,226,70,0.7)"; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r * 1.15, a - 0.38, a + 0.38); x.closePath(); x.fill();
    x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, cy, r * 0.1, 0, 6.3); x.fill(); x.restore(); }
  /** De balk onderin: ingeklapt een smal streepje (zoals op Bobs opname); een tik erop klapt hem uit met Menu (en Terug als je ingezoomd bent). */
  tekenBalk(x, W, H, F) { const k = this.k, bh = Math.max(3, F * 0.012), gw = Math.max(44 * k, F * 0.12);
    x.fillStyle = "#0b0d10"; x.fillRect(0, H - bh, W, bh); x.fillStyle = "#2f8fff"; x.fillRect(W / 2 - F * 0.025, H - bh * 0.75, F * 0.05, bh * 0.5);
    this.greep = { x0: W / 2 - gw / 2, x1: W / 2 + gw / 2, y0: H - Math.max(44 * k, F * 0.07), y1: H };
    this.balkVlakken = []; if (!this.balk) return;
    const hh = Math.max(46 * k, F * 0.1); x.fillStyle = "rgba(20,22,26,0.96)"; x.fillRect(0, H - hh, W, hh); x.fillStyle = "#2f8fff"; x.fillRect(W / 2 - F * 0.025, H - hh + 2, F * 0.05, bh * 0.5);
    const kn = (tekst, x0_, x1_, actie) => { x.fillStyle = "#3a3e46"; x.fillRect(x0_ + 4, H - hh + 6, x1_ - x0_ - 8, hh - 10); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `${Math.round(hh * 0.36)}px ${FONT}`; x.fillText(tekst, (x0_ + x1_) / 2, H - hh / 2 + 1); this.balkVlakken.push({ x0: x0_, x1: x1_, y0: H - hh, y1: H, actie }); };
    // de knoppen naast het streepje in het midden (in het spel liggen links en rechts onderin de stuurknop en de A-knop)
    const bw = Math.max(100 * k, W * 0.12), m = Math.max(gw / 2, W * 0.03); kn("Menu", W / 2 + m, W / 2 + m + bw, () => this.open("menu"));
    if (this.zoom) kn("Terug", W / 2 - m - bw, W / 2 - m, () => { this.zoom = null; this.balk = false; }); }
}
