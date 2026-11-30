// NODE_PATH=<map met sharp> node tools/vakantieboot/naast.cjs <uit.jpg> <beeld1> <beeld2> [...]
// Zet beelden naast elkaar (zelfde hoogte 600 px) om render en foto te vergelijken. Uitvoer met foto's hoort in foto/ (lokaal).
const sharp = require("sharp");
const [uit, ...beelden] = process.argv.slice(2);
(async () => {
  const H = 600; const delen = [];
  for (const b of beelden) { const buf = await sharp(b).resize({ height: H }).png().toBuffer(); const m = await sharp(buf).metadata(); delen.push({ buf, w: m.width }); }
  const W = delen.reduce((s, d) => s + d.w, 0) + 10 * (delen.length - 1); let x = 0; const comp = [];
  for (const d of delen) { comp.push({ input: d.buf, left: x, top: 0 }); x += d.w + 10; }
  await sharp({ create: { width: W, height: H, channels: 3, background: "#fff" } }).composite(comp).jpeg({ quality: 85 }).toFile(uit);
  console.log(uit, W, "x", H);
})();
