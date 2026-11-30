// NODE_PATH=<map met playwright-core> node tools/vakantieboot/render-r2.cjs [achtervoegsel] [views...]
// Ronde 2: één headless Chrome (swiftshader, 1000x700) via de statische server op 127.0.0.1:8081; schrijft render/<view><achtervoegsel>.png.
const { chromium } = require("playwright-core"); const path = require("path");
const V = {
  zij: "c=-11,2.3,-0.8&t=0,1.0,-0.2&f=38&water=1",
  bakboord: "c=10,1.6,-0.6&t=0,1.0,0&f=42&water=1",
  "zij-zoom": "c=-4.2,0.7,-0.3&t=0,0.55,-0.3&f=34&water=1",
  boeg: "c=-3.6,0.8,3.2&t=0,0.5,2.6&f=45&water=1",
  "voor-schuin": "c=-4.5,2.6,6.8&t=0,1.2,0.5&f=40&water=1",
  "hek-schuin": "c=-1.9,3.3,-8.6&t=0,0.9,-3.0&f=34&water=1",
  kuipboven: "c=0.3,3.6,-6&t=0,1.0,-1.5&f=55&water=1",
  "kuip-voor": "c=0.1,2.35,-3.75&t=0,1.25,-1.1&f=62&water=1",
  stoel: "c=0.9,1.7,-3.2&t=0.35,1.1,-2.0&f=50&water=1",
  stoelen: "c=0.15,2.0,-3.55&t=0.1,1.35,-1.6&f=60&water=1",
  dash: "c=-0.42,1.95,-2.15&t=-0.45,1.45,-1.25&f=55&water=1",
  salon: "c=0.1,1.5,-0.9&t=0,0.5,2.5&f=75&licht=1",
  naarachter: "c=-0.2,1.2,2.0&t=0,0.8,-1.5&f=72&licht=1",
  ramen: "c=0.3,1.2,0.4&t=-1,1.35,1.2&f=70&licht=1",
  vkooi: "c=0.0,1.2,-0.2&t=0,0.6,2.8&f=70&licht=1",
  badkamerdeur: "c=0.35,1.25,0.3&t=-0.35,0.5,-1.05&f=70&licht=1",
  "paul-instap": "c=-4.2,2.4,-4.6&t=-0.8,1.6,-2.6&f=45&water=1&p=-1.09,1.18,-2.40,90,Idle_Loop",
  "paul-kuip": "c=-2.6,2.9,-5.2&t=0,1.2,-2.2&f=50&water=1&p=-0.27,0.85,-2.25,0,Idle_Loop;0.45,0.85,-2.45,0,Idle_Loop",
  "paul-trap": "c=0.15,2.6,-3.3&t=0.2,0.7,-1.2&f=60&water=1&p=0.20,0.325,-1.25,180,Idle_Loop",
  "paul-salon": "c=0.05,1.45,1.9&t=0,0.5,-1.0&f=70&licht=1&p=-0.15,-0.20,-0.30,0,Idle_Loop",
  "paul-doorsnede": "c=5.6,0.75,-1.2&t=0,0.65,-1.2&f=44&licht=1&p=-0.27,0.85,-2.25,0,Idle_Loop;0.20,0.325,-1.25,180,Idle_Loop;-0.15,-0.20,-0.30,90,Idle_Loop&n=^(romp|opbouw|ramen.*|vleugel.*|raamband-staart.*|zijdek.*|kuipboord|kuipbank|bankkussen.*|bankrug.*|bolster.*|console-bakboord|console-zijkant.*|berghout.*|kenteken.*|patrijspoort.*|ventilatie.*|voorruit.*|zitbank.*|rugkussen.*|kastje.*|schot-achter|raamlijst|deur-achterkajuit.*|bijrijderstoel.*|reling|relingvoet.*|handreling.*|ingang-wang.*|plafond|dakrand-achter|achterdak|luik-.*|kuip-voering|navlicht.*|greep-vleugel.*|bolder-.*|antennemast.*|toplicht|bimini-.*|achterkajuit-schot|plafondlamp.*|dakluik-koker.*|kuip-eindwand.*|paneel-12v.*)$",
};
const [suf = "-r2", ...views] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
    p.on("pageerror", (e) => console.log("FOUT", e.message));
    for (const [k, q] of Object.entries(V)) {
      if (views.length && !views.includes(k)) continue;
      await p.goto(`http://127.0.0.1:8081/tools/vakantieboot/paul.html?${q}&t2=${Date.now()}`);
      await p.waitForFunction(() => window.KLAAR, null, { timeout: 180000 });
      const uit = path.join(__dirname, "render", `${k}${suf}.png`); await p.screenshot({ path: uit }); console.log(uit);
    }
  } finally { await b.close(); }
})();
