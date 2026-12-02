// node tools/besturing.cjs — de nieuwe knoppen (iconen, geen tekst) en een nagebootste controller. Beelden: <tmp>/lot/besturing-*.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await serveer(p);
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  // bij de bellyboat: de grote knop heeft een icoon en geen tekst
  await p.evaluate(() => { const s = window.__spel, eb = s.eigenBoot(); s.loop.pos.set(eb.b.position.x - 1, 0, eb.b.position.z); s.MISSIES.vrij[1](0.05); });
  await wachtSpel(0.3); console.log("knop A:", await p.evaluate(() => { const k = document.querySelector("#knopA"); return { actie: k.dataset.t, tekst: k.textContent.trim(), svg: !!k.querySelector("svg"), zichtbaar: !k.hidden }; }));
  await p.screenshot({ path: `${LOT}/besturing-vrij.png`, timeout: 240000 });
  await p.evaluate(async () => { await window.__spel.start("belly"); }); await wachtSpel(1);
  await p.screenshot({ path: `${LOT}/besturing-belly.png`, timeout: 240000 });
  console.log("tekst in knoppen:", await p.evaluate(() => [...document.querySelectorAll("#hud button")].filter((b) => !b.hidden && b.offsetParent && b.textContent.trim()).map((b) => b.id || b.textContent.trim())));
  // een nagebootste controller: linkerstick vooruit, dan ✕
  console.log("controller:", await p.evaluate(async () => { const s = window.__spel; await s.start("vrij"); const p0 = s.loop.pos.clone();
    const knoppen = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); let pad = { index: 0, id: "Wireless Controller (STANDARD GAMEPAD)", mapping: "standard", axes: [0, -1, 0, 0], buttons: knoppen() };
    navigator.getGamepads = () => [pad]; for (let i = 0; i < 40; i++) { s.W.controller.stap(0.05); s.MISSIES.vrij[1](0.05); }
    const gelopen = Math.hypot(s.loop.pos.x - p0.x, s.loop.pos.z - p0.z); const b = pad.buttons.slice(); b[2] = { pressed: true, value: 1 }; pad = { ...pad, axes: [0, 0, 0, 0], buttons: b }; s.W.controller.stap(0.05); const sla = s.invoer.slaTik;
    return { gelopen: +gelopen.toFixed(2), pad: document.body.classList.contains("pad"), joystickWeg: getComputedStyle(document.querySelector("#stick")).display === "none", vierkantIsSlaan: sla }; }));
  await b.close(); })();
