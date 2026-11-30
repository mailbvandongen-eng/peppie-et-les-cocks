// NODE_PATH=<map met playwright-core> node tools/vakantieboot/render.cjs [achtervoegsel] [views...]
// Eén headless Chrome (1000x700), via de live-server op 127.0.0.1:8080; schrijft render/<view><achtervoegsel>.png.
const { chromium } = require("playwright-core"); const path = require("path");
const [suf = "", ...views] = process.argv.slice(2); const V = views.length ? views : ["zij", "voor", "achter", "boven"];
const extra = process.env.EXTRA || "";
(async () => {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
    p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("console", m.text()); });
    for (const v of V) {
      await p.goto(`http://127.0.0.1:8080/tools/vakantieboot/kijk.html?v=${v}${extra}&t=${Date.now()}`);
      await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
      const uit = path.join(__dirname, "render", `${v}${suf}.png`); await p.screenshot({ path: uit }); console.log(uit);
    }
  } finally { await b.close(); }
})();
