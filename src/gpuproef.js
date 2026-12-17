// ?gpu-proef (Bob 16-12): waar zit de videokaart vol op de iPhone? Na Start (5 s rust) telkens 10 s een variant, en per variant de beelden per
// seconde naar de meting (talk.bobvindt.nl/meting, soort "gpu"). Alleen voor deze proef; het gewone spel verandert niet. Bob: niet bewegen.
// Varianten: normaal, geen spiegeling, schaduwkaart stil, geen water, geen bomen, geen grond, pixelverhouding 1 (alleen als proef), normaal.
export function maakGpuProef({ renderer, water, bomen, W, meld, fase }) {
  const pr0 = renderer.getPixelRatio(), zet = (lijst, v) => { for (const o of lijst) if (o) o.visible = v; };
  const bomenM = () => bomen.groepen.flatMap((g) => [...g.dm, ...(g.ds ?? []), g.vm]);
  const STAPPEN = [
    ["normaal", () => {}, () => {}],
    ["geen spiegeling", () => { W.gpuUit.spiegel = true; }, () => { W.gpuUit.spiegel = false; }],
    ["schaduwkaart stil", () => { W.gpuUit.schaduw = true; }, () => { W.gpuUit.schaduw = false; }],
    ["geen water", () => zet([water.mesh], false), () => zet([water.mesh], true)],
    ["geen bomen", () => zet(bomenM(), false), () => zet(bomenM(), true)],
    ["geen grond", () => zet([W.grond], false), () => zet([W.grond], true)],
    ["pixelverhouding 1", () => { renderer.setPixelRatio(1); dispatchEvent(new Event("resize")); }, () => { renderer.setPixelRatio(pr0); dispatchEvent(new Event("resize")); }],
    ["normaal (weer)", () => {}, () => {}],
  ];
  W.gpuUit = { spiegel: false, schaduw: false };
  let i = -2, t0 = 0, vorig = 0, ft = [];
  return { stap(t, speelt) {
    if (i === -2) { if (!speelt) return; i = -1; t0 = t; return; }
    if (i === -1) { if (t - t0 < 5000) return; i = 0; t0 = t; STAPPEN[0][1](); fase(`gpu ${STAPPEN[0][0]}`); vorig = t; return; }
    if (i >= STAPPEN.length) return;
    ft.push(t - vorig); vorig = t;
    if (t - t0 >= 10000) { const s = [...ft].sort((a, b) => a - b), gem = ft.reduce((a, b) => a + b, 0) / ft.length, laag = s.slice(Math.floor(s.length * 0.99));
      meld({ soort: "gpu", stap: STAPPEN[i][0], fps: Math.round(10000 / gem) / 10, laag1: Math.round(10000 / (laag.reduce((a, b) => a + b, 0) / laag.length)) / 10, beelden: ft.length, pixelratio: renderer.getPixelRatio() });
      STAPPEN[i][2](); ft = []; i++; t0 = t; if (i < STAPPEN.length) { STAPPEN[i][1](); fase(`gpu ${STAPPEN[i][0]}`); } else fase("gpu klaar"); } } };
}
