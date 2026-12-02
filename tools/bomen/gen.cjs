const { lanceer, serveer } = require("../omgeving.cjs"); const fs = require("fs"), path = require("path"), os = require("os");
const EZ = path.join(os.tmpdir(), "eztree");   // de ez-tree-pagina in <tmp>/eztree/www; de bomen komen in <tmp>/eztree
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1600, height: 600 } }); p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("C", m.text()); });
  await serveer(p, { basis: "http://boom.test", map: path.join(EZ, "www") });
  await p.goto("http://boom.test/gen.html"); await p.waitForFunction(() => window.maak);
  console.log(JSON.stringify(await p.evaluate((l) => window.maak(l), JSON.parse(process.argv[2]))));
  await p.waitForTimeout(3000); await p.screenshot({ path: path.join(EZ, "voorbeeld.png") });
  for (const [bestand, namen] of Object.entries(JSON.parse(process.argv[3] || "{}"))) { const b64 = await p.evaluate((n) => window.exporteer(n), namen); fs.writeFileSync(path.join(EZ, `${bestand}.glb`), Buffer.from(b64, "base64")); console.log("geschreven", bestand, namen.length); } await b.close(); })();
