// NODE_PATH=<map met sharp> node tools/vakantieboot/overlay.cjs <render-zij.png> <uit.jpg> [foto] [px/m foto] [steven-x] [steven-y] [wl-y]
// Legt de orthografische zij-render (kijk.html?v=zij: 109,4 px/m, steven op z 3,75 y 1,24) halfdoorzichtig over een zijfoto.
const sharp = require("sharp"), path = require("path");
const [render, uit = path.join(__dirname, "foto/overlay.jpg"), foto = path.join(__dirname, "foto/ref-mazury-am_780.jpg"), pxm = "178.2", sx = "1746", sy = "916", wly = "1126"] = process.argv.slice(2);
(async () => {
  const RPXM = 1000 / (6.4 * 1000 / 700), s = +pxm / RPXM;           // render: hoogte 6,4 m over 700 px
  const meta = await sharp(foto).metadata();
  const rx = 500 + (3.75 - 0.05) * RPXM, ry = 350 - (1.24 - 1.2) * RPXM;   // steven in de render
  const W = Math.round(1000 * s), H = Math.round(700 * s);
  // verticale positie op de waterlijn (betrouwbaarder dan de steventop), horizontaal op de steven
  const left = Math.round(+sx - rx * s), top = Math.round(+wly - (350 + 1.2 * RPXM) * s);
  let r = await sharp(render).resize(W, H).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const d = r.data; for (let i = 0; i < d.length; i += 4) { const bg = Math.abs(d[i] - 183) + Math.abs(d[i + 1] - 211) + Math.abs(d[i + 2] - 232) < 20; d[i + 3] = bg ? 0 : 140; }
  // bijsnijden tot binnen de foto
  const x0 = Math.max(0, -left), y0 = Math.max(0, -top), x1 = Math.min(W, meta.width - left), y1 = Math.min(H, meta.height - top);
  const stuk = await sharp(d, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).png().toBuffer();
  const samen = await sharp(foto).composite([{ input: stuk, left: left + x0, top: top + y0 }]).png().toBuffer();
  await sharp(samen).resize(1400).jpeg({ quality: 85 }).toFile(uit);
  console.log(uit, "schaal", s.toFixed(3));
})();
