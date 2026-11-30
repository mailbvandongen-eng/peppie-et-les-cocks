// NODE_PATH=<map met sharp> node tools/vakantieboot/tex.cjs
// Maakt de texturen voor de vakantieboot (AM 780) in tools/vakantieboot/tex/ uit de CC0-materialen van ambientCG in dl/:
// teak (dek, zwemplatform), mahonie (interieur), vloer (kajuitvloer: mahonie met lichte biesjes), bekleding, vinyl, canvas,
// gelcoat, de romp-beschildering (wit tot de waterlijn, donkere antifouling), het kenteken en het dashboard.
const sharp = require("sharp"), path = require("path"), fs = require("fs");
const HIER = __dirname, DL = path.join(HIER, "dl"), UIT = path.join(HIER, "tex");
fs.mkdirSync(UIT, { recursive: true });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
let zaad = 7; const rnd = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647);
async function laad(id, soort = "Color", maat = 1024) {
  const { data, info } = await sharp(path.join(DL, id, `${id}_1K-JPG_${soort}.jpg`)).resize(maat, maat).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
// kleur een textuur naar een doelkleur (gemiddelde wordt de doelkleur, het contrast blijft, met een factor)
function tint(img, doel, contrast = 1) {
  const n = img.w * img.h, gem = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) gem[c] += img.data[i * 3 + c];
  const lum = (gem[0] + gem[1] + gem[2]) / 3 / n; const out = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    const l = (img.data[i * 3] + img.data[i * 3 + 1] + img.data[i * 3 + 2]) / 3; const f = 1 + ((l - lum) / lum) * contrast;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.max(0, Math.min(255, doel[c] * f));
  }
  return { data: out, w: img.w, h: img.h };
}
const schrijf = (img, naam, q = 88) => sharp(img.data, { raw: { width: img.w, height: img.h, channels: 3 } }).jpeg({ quality: q }).toFile(path.join(UIT, naam));
// planken met naden: hout met de nerf horizontaal, per plank een ander stuk, naad in naadkleur
function planken(hout, doel, naad, nPlank, naadPx, contrast) {
  const W = 1024, H = 1024, out = Buffer.alloc(W * H * 3), t = tint(hout, doel, contrast); const ph = H / nPlank;
  const offs = Array.from({ length: nPlank }, () => [Math.floor(rnd() * W), Math.floor(rnd() * H), 0.93 + rnd() * 0.14]);
  for (let y = 0; y < H; y++) {
    const p = Math.floor(y / ph), iy = Math.floor(y - p * ph), [ox, oy, f] = offs[p];
    // kopse naad halverwege elke tweede plank (planken zijn niet oneindig lang)
    const kop = p % 2 ? Math.floor(W * 0.5 + p * 97) % W : -9999;
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3; const isNaad = iy < naadPx || Math.abs(x - kop) < naadPx * 0.5;
      if (isNaad) { for (let c = 0; c < 3; c++) out[o + c] = naad[c] * (0.92 + rnd() * 0.08); continue; }
      const sx = (x + ox) % W, sy = (iy + oy) % H, s = (sy * W + sx) * 3;
      for (let c = 0; c < 3; c++) out[o + c] = Math.min(255, t.data[s + c] * f);
    }
  }
  return { data: out, w: W, h: H };
}
// normaalkaart voor de planken: naden als groef (hout-normaal eronder)
function plankNormaal(hn, nPlank, naadPx) {
  const W = 1024, H = 1024, out = Buffer.from(hn.data), ph = H / nPlank;
  for (let y = 0; y < H; y++) {
    const iy = Math.floor(y % ph);
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3;
      if (iy < naadPx * 0.5) { out[o] = 128; out[o + 1] = 70; out[o + 2] = 220; } else if (iy < naadPx) { out[o] = 128; out[o + 1] = 186; out[o + 2] = 220; }
    }
  }
  return { data: out, w: W, h: H };
}
function ruis(w, h, kleur, amp) {
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) { const r = (rnd() - 0.5) * amp; for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.max(0, Math.min(255, kleur[c] + r)); }
  return { data: out, w, h };
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

(async () => {
  // ---- hout ----
  const wood049 = await laad("Wood049"), wood049n = await laad("Wood049", "NormalGL"), wood092 = await laad("Wood092");
  await schrijf(planken(wood049, hex("#8A5A33"), hex("#E8E0C8"), 10, 8, 1.1), "teak.jpg");
  await schrijf(plankNormaal(wood049n, 10, 8), "teak-normaal.jpg");
  await schrijf(tint(wood092, hex("#A0602E"), 1.2), "mahonie.jpg");
  await schrijf(planken(wood092, hex("#93552A"), hex("#EDE6D6"), 14, 4, 1.2), "vloer.jpg");
  // ---- stof en vinyl ----
  // stof op 512 px: de fijne ruis kost in webp veel bytes en is op 512 nog scherp genoeg (tegel 0,45-0,6 m)
  // bekleding (i1, am780-interieur-naar-voor-vkooi.jpg): grijs-beige stof met een donkerder golvend lijnpatroon
  {
    const basis = tint(await laad("Fabric030", "Color", 512), hex("#BDB3A3"), 2.0);
    let paden = "";
    for (let r = 0; r < 6; r++) {                       // naadloos: periode 512 in x en y
      const y0 = r * 512 / 6 + 20; let d = `M -10 ${y0.toFixed(1)}`;
      for (let x = 0; x <= 532; x += 8) d += ` L ${x} ${(y0 + 22 * Math.sin((x / 512) * 4 * Math.PI + r * 1.3) + 9 * Math.sin((x / 512) * 10 * Math.PI + r)).toFixed(1)}`;
      paden += `<path d="${d}" fill="none" stroke="#5f584d" stroke-width="2.4" stroke-opacity="0.55"/>`;
    }
    const lijn = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${paden}</svg>`)).png().toBuffer();
    const b = await sharp(basis.data, { raw: { width: 512, height: 512, channels: 3 } }).composite([{ input: lijn }]).removeAlpha().raw().toBuffer();
    await schrijf({ data: b, w: 512, h: 512 }, "bekleding.jpg");
  }
  // wandbekleding (tapijtvoering op de rompzijden en in de achterkajuit, i1): beige
  await schrijf(tint(await laad("Fabric030", "Color", 512), hex("#CFC3B0"), 1.6), "voering.jpg");
  const fn = await laad("Fabric030", "NormalGL", 512); await schrijf(fn, "stof-normaal.jpg");
  const leer = await laad("Leather035D");
  await schrijf(tint(leer, hex("#E4DED0"), 1.4), "vinyl-creme.jpg");
  await schrijf(tint(leer, hex("#F3F1EA"), 1.2), "vinyl-wit.jpg");
  await schrijf(tint(await laad("Fabric082A"), hex("#ECE6D6"), 1.6), "canvas.jpg");
  // ---- antislip (ruitjespatroon in de gelcoat van zijdekken en voordek): normaalkaart, 512 px = 0,25 m ----
  {
    const N = 512, P = 32, out = Buffer.alloc(N * N * 3);
    const h = (x, y) => { const u = ((x % P) + P) % P / P - 0.5, v = ((y % P) + P) % P / P - 0.5; return Math.max(0, 0.32 - Math.abs(u) - Math.abs(v)); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * 6, dy = (h(x, y + 1) - h(x, y - 1)) * 6, l = Math.hypot(dx, dy, 1), o = (y * N + x) * 3;
      out[o] = 128 + 127 * (-dx / l); out[o + 1] = 128 + 127 * (dy / l); out[o + 2] = 128 + 127 * (1 / l);
    }
    await schrijf({ data: out, w: N, h: N }, "antislip-normaal.jpg", 92);
  }
  // ---- gelcoat (een glad maar niet egaal oppervlak) ----
  const pl = await laad("Plastic010");
  await schrijf(tint(pl, hex("#F1EEE4"), 0.6), "gelcoat-wit.jpg");
  await schrijf(tint(pl, hex("#E6E1D4"), 0.6), "hemel.jpg");          // plafond/voering binnen: gebroken wit GVK
  await schrijf(tint(pl, hex("#1B2232"), 0.6), "gelcoat-navy.jpg");
  // ---- de romp: u = z (-4.1 .. 3.9), v = y (1.5 boven .. -0.75 onder) ----
  const RW = 2048, RH = 1024, Z0 = -4.1, Z1 = 3.9, YB = 1.5, YO = -0.75, romp = Buffer.alloc(RW * RH * 3);
  // De boot van Jan & Nicole sinds de refit van 2021 (P2, eigen-zijkant-stuurboord-steiger.jpg): wit tot de waterlijn,
  // daaronder bijna zwarte antifouling, geen waterlijnstreep. Boot-lijn achter WL + 0,05 (aanname, Pauls wens), naar voren
  // licht oplopend tot ~0,25 boven de WL bij de voorvoet (P2: donker 0,17 onder de knik bij x 1300-1600). spec.md 4.
  // Ronde 2 (review): P2 toont aan de boeg duidelijk donker tot vlak onder de knik (berghout): 0,17 onder de knik bij
  // x 1300-1600 (z +1,70 .. +3,03 bij 225 px/m vanaf de spiegel x 162 = z -3,36) en bijna tot de knik bij de steven (x 1720,
  // y 988 tegen knik ~990-1005: ~0,05). Achter z +1,70 verbergt de steiger de romp; de overgang van WL+0,05 naar de boeg-
  // lijn tussen z +1,10 en +1,70 is een aanname. yr = berghouthoogte (zelfde formule als vakantieboot.py).
  const lerp = (a, b, t) => a + (b - a) * t;
  const yr = (z) => lerp(0.88, 0.90, smooth(-3.33, 0.27, z)) + 0.12 * Math.pow(smooth(0.27, 3.75, z), 1.5);
  const yBoeg = (z) => yr(z) - lerp(0.17, 0.05, smooth(3.03, 3.56, z));
  const yn = (z) => lerp(0.05, yBoeg(z), smooth(1.10, 1.70, z));
  const [WIT, AF] = [hex("#F1EEE4"), hex("#1E2018")];
  for (let py = 0; py < RH; py++) for (let px = 0; px < RW; px++) {
    const z = Z0 + ((px + 0.5) / RW) * (Z1 - Z0), y = YB - ((py + 0.5) / RH) * (YB - YO);
    const k = y < yn(z) ? AF : WIT; const r = (rnd() - 0.5) * 5, o = (py * RW + px) * 3;
    for (let c = 0; c < 3; c++) romp[o + c] = Math.max(0, Math.min(255, k[c] + r));
  }
  await sharp(romp, { raw: { width: RW, height: RH, channels: 3 } }).blur(0.6).jpeg({ quality: 90 }).toFile(path.join(UIT, "romp.jpg"));
  // ---- kenteken (zwarte letters, transparant) ----
  const svgK = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="160"><text x="512" y="132" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="bold" font-size="150" text-anchor="middle" fill="#111" textLength="980" lengthAdjust="spacingAndGlyphs">AC F39010</text></svg>`;
  await sharp(Buffer.from(svgK)).png().toFile(path.join(UIT, "kenteken.png"));
  // ---- dashboard (achterkant van de stuurconsole): meters, schakelaars ----
  let g = "";
  const meter = (x, y, r, t) => {
    let s = `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="#c9cdd1"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f4f2ec"/>`;
    for (let i = 0; i <= 10; i++) { const a = (-225 + i * 27) * Math.PI / 180; s += `<line x1="${x + Math.cos(a) * r * 0.78}" y1="${y + Math.sin(a) * r * 0.78}" x2="${x + Math.cos(a) * r * 0.95}" y2="${y + Math.sin(a) * r * 0.95}" stroke="#222" stroke-width="3"/>`; }
    const a = (-225 + 95) * Math.PI / 180; s += `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * r * 0.75}" y2="${y + Math.sin(a) * r * 0.75}" stroke="#d22" stroke-width="5"/><circle cx="${x}" cy="${y}" r="6" fill="#222"/>`;
    return s + `<text x="${x}" y="${y + r * 0.5}" font-family="Arial" font-size="${r * 0.22}" text-anchor="middle" fill="#333">${t}</text>`;
  };
  g += meter(150, 130, 62, "RPM") + meter(330, 110, 48, "TEMP") + meter(470, 110, 48, "FUEL") + meter(610, 110, 48, "VOLT");
  g += `<rect x="700" y="60" width="200" height="110" rx="14" fill="#1c1f22"/><rect x="716" y="74" width="168" height="82" fill="#3a6f8f"/><text x="800" y="128" font-family="Arial" font-size="40" text-anchor="middle" fill="#d9f0ff">7.04</text>`;
  for (let i = 0; i < 6; i++) g += `<rect x="${110 + i * 70}" y="300" width="52" height="80" rx="6" fill="#1c1f22"/><rect x="${124 + i * 70}" y="${i % 2 ? 312 : 336}" width="24" height="32" rx="4" fill="#555"/>`;
  g += `<circle cx="620" cy="340" r="26" fill="#1c1f22"/><rect x="700" y="300" width="200" height="90" rx="10" fill="#d9d4c6" stroke="#b9b3a3" stroke-width="4"/>`;
  const svgD = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512"><rect width="1024" height="512" fill="#ede9de"/>${g}</svg>`;
  await sharp(Buffer.from(svgD)).jpeg({ quality: 90 }).toFile(path.join(UIT, "dashboard.jpg"));
  console.log("klaar", fs.readdirSync(UIT).join(" "));
})();
