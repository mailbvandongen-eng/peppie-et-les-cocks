// NODE_PATH=<map met playwright-core> node tools/vakantieboot/rondje.cjs views.json achtervoegsel
// Eén headless Chrome (1000x700) via recensent.html; views.json = {naam: "c=x,y,z&t=x,y,z&f=fov&water=1"}; schrijft render/<naam><achtervoegsel>.png
const { chromium } = require("playwright-core"); const fs = require("fs"); const path = require("path");
const views = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const suf = process.argv[3] || "";
(async () => {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
    p.on("pageerror", (e) => console.log("FOUT", e.message));
    for (const [naam, q] of Object.entries(views)) {
      await p.goto(`http://127.0.0.1:8080/tools/vakantieboot/recensent.html?${q}&z=${Date.now()}`);
      await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
      const uit = path.join(__dirname, "render", naam + suf + ".png"); await p.screenshot({ path: uit }); console.log(uit);
    }
  } finally { await b.close(); }
})();
