// node tools/snelverschil.cjs <map voor> <map na> <uitmap> — per beeld: hoeveel pixels verschillen (en hoeveel), plus een naast-elkaar-beeld met het verschil
const fs = require("fs"), path = require("path");
const { lanceer } = require("./omgeving.cjs");
const [A, B, U] = process.argv.slice(2).map((x) => path.resolve(x)); fs.mkdirSync(U, { recursive: true });
(async () => { const b = await lanceer(); const p = await b.newPage();
  for (const f of fs.readdirSync(A).filter((f) => f.endsWith(".png") && fs.existsSync(path.join(B, f)))) {
    const r = await p.evaluate(async ([a, c]) => { const laad = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = s; });
      const [ia, ib] = await Promise.all([laad(a), laad(c)]), w = ia.width, h = ia.height, cv = document.createElement("canvas"); cv.width = w * 3; cv.height = h; const g = cv.getContext("2d");
      g.drawImage(ia, 0, 0); g.drawImage(ib, w, 0); const da = g.getImageData(0, 0, w, h).data, db = g.getImageData(w, 0, w, h).data, out = g.createImageData(w, h); let n = 0, som = 0;
      for (let i = 0; i < da.length; i += 4) { const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2])); if (d > 24) n++; som += d; out.data[i] = Math.min(255, d * 4); out.data[i + 1] = out.data[i + 2] = Math.min(255, d); out.data[i + 3] = 255; }
      g.putImageData(out, w * 2, 0); return { png: cv.toDataURL("image/png"), anders: +(100 * n / (w * h)).toFixed(2), gem: +(som / (w * h)).toFixed(2) }; },
      ["data:image/png;base64," + fs.readFileSync(path.join(A, f)).toString("base64"), "data:image/png;base64," + fs.readFileSync(path.join(B, f)).toString("base64")]);
    fs.writeFileSync(path.join(U, f), Buffer.from(r.png.split(",")[1], "base64")); console.log(`${f}: ${r.anders} % pixels duidelijk anders, gemiddeld verschil ${r.gem}`); }
  await b.close(); })();
