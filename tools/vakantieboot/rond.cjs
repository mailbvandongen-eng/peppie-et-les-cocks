// NODE_PATH=<map met playwright-core> node tools/vakantieboot/rond.cjs <views.json> [achtervoegsel] [naam ...]
// Eén headless Chrome (1000x700, swiftshader), via de statische server op 127.0.0.1:8080; views.json = {naam: "pagina?query"}
// (pagina = paul.html of kijk.html); schrijft render/<naam><achtervoegsel>.png en sluit Chrome daarna.
const { chromium } = require("playwright-core"); const fs = require("fs"); const path = require("path");
const alle = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const suf = process.argv[3] || ""; const kies = process.argv.slice(4);
const views = Object.entries(alle).filter(([n]) => !kies.length || kies.includes(n));
(async () => {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("console", m.text()); });
    for (const [naam, q] of views) {
      await p.goto(`http://127.0.0.1:8080/tools/vakantieboot/${q}${q.includes("?") ? "&" : "?"}z=${Date.now()}`);
      await p.waitForFunction(() => window.KLAAR, null, { timeout: 180000 });
      const uit = path.join(__dirname, "render", naam + suf + ".png"); await p.screenshot({ path: uit }); console.log(uit);
    }
  } finally { await b.close(); }
})();
