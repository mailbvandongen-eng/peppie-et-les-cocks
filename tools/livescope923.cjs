// node tools/livescope923.cjs — regressietest van de livescope als Bobs Garmin GPSMAP 923 (src/livescope.js, src/livescope-gl.js).
//   1. tools/scope.html op iPhone-formaat (844 × 390, dubbele pixels): het beeld komt van de grafische kaart (WebGL2), geen fouten;
//      elke instelling uit het menu verandert het beeld; het menu opent met echte tikken (balk → Menu), rijen en knoppen ≥ 44 px;
//      inzoomen met twee vingers geeft het kleine venster en Terug; de instellingen blijven na opnieuw laden; tijd per beeld.
//   2. het echte spel (bellyboat, Vol): tikken op het streepje onderin → Menu → het menu staat open; geen fouten.
//   BEELD=1: schermafbeeldingen (licht en donker) in <tmp>/lot/livescope923.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const fs = require("fs");
const UIT = uitmap("livescope923"); let fout = 0; const moet = (ok, wat) => { console.log(ok ? "  ok  " : "  FOUT", wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  if (!process.argv.includes("--alleen-spel")) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); await serveer(p, { basis: "http://s.test" });
  const fouten = []; p.on("pageerror", (e) => fouten.push(e.message)); p.on("console", (m) => { if (m.type() === "error" || /livescope/.test(m.text())) fouten.push(m.text()); });
  const open = async (q = "") => { await p.goto("http://s.test/tools/scope.html?w=1688&h=780&k=2" + q); await p.waitForFunction(() => window.KLAAR); };
  const foto = async (n) => { if (!process.env.BEELD) return; const d = await p.evaluate(() => document.getElementById("c").toDataURL()); fs.writeFileSync(`${UIT}/${n}.png`, Buffer.from(d.split(",")[1], "base64")); };
  // een vast beeld (zelfde tijd) en een vingerafdruk ervan: zo zie je of een instelling iets verandert
  const beeld = () => p.evaluate(() => { S.t = 40; S.teken(window.ARG); const c = document.getElementById("c"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 64) h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) >>> 0; return h; });
  await open("&r=12&meer");
  moet(await p.evaluate(() => !!S.gl), "het beeld komt van de grafische kaart (WebGL2)");
  const basis = await beeld(); moet(basis === (await beeld()), "zelfde instellingen → zelfde beeld");
  await foto("0-vooruit");
  for (const [k, v] of [["schema", 1], ["schema", 2], ["kleurversterking", 90], ["versterking", 90], ["versterkingAuto", true], ["bodemVullen", true], ["grid", "radiaal"], ["grid", "uit"], ["schermbediening", false], ["ruis", 3], ["ghost", 3], ["tvg", 3], ["zenden", false], ["diepteAuto", false], ["voorwaarts", 30], ["orientatie", "omlaag"], ["orientatie", "perspectief"]]) {
    const anders = await p.evaluate(([k, v]) => { const oud = S.inst[k]; S.inst[k] = v; if (k === "diepteAuto") S.inst.diepte = 20; return oud; }, [k, v]); const h = await beeld();
    moet(h !== basis, `${k} = ${v} verandert het beeld`); if (k === "schema" || k === "orientatie" || k === "bodemVullen" || k === "grid") await foto(`1-${k}-${v}`);
    await p.evaluate(([k, oud]) => { S.inst[k] = oud; }, [k, anders]); }
  // Sporen: een vis die weg zwemt laat even een spoor na
  const spoor = (n) => p.evaluate((n) => { S.inst.sporen = n; S.gl.rt = {}; const a = window.ARG, oud = a.vissen; a.vissen = [{ v: 5, d: 4, lengte: 1, hoek: 0, soort: "Karper" }]; S.teken(a); S.teken(a); a.vissen = [{ v: 9, d: 4, lengte: 1, hoek: 0, soort: "Karper" }]; S.teken(a);
    const c = document.getElementById("c"), x = Math.round(((5 - S.laatste.kaart.zicht[0]) / (S.laatste.kaart.zicht[1] - S.laatste.kaart.zicht[0])) * c.width), y = Math.round((4 / S.laatste.kaart.zicht[3]) * c.height), d = c.getContext("2d").getImageData(x, y, 1, 1).data; a.vissen = oud; S.inst.sporen = 0; return d[0]; }, n);
  const zonder = await spoor(0), met = await spoor(3); moet(met > zonder + 40, `Sporen Lang: de oude plek gloeit na (rood ${zonder} → ${met})`);
  // het menu met echte tikken: het streepje onderin, dan Menu; de rijen en knoppen zijn minstens 44 CSS-pixels
  const tikC = (x, y) => p.evaluate(([x, y]) => S.tik(x, y), [x, y]);
  await beeld(); const g = await p.evaluate(() => S.greep); await tikC((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2); await beeld();
  const m = await p.evaluate(() => S.balkVlakken[0]); moet(!!m, "de balk klapt uit"); await tikC((m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2); await beeld();
  moet(await p.evaluate(() => S.menu?.[0]?.id === "menu"), "Menu opent het menu");
  const rijen = await p.evaluate(() => S.menuVlakken.map((v) => (v.y1 - v.y0) / S.k)); moet(rijen.length >= 6 && Math.min(...rijen) >= 44, `menuvlakken ≥ 44 px (kleinste ${Math.min(...rijen).toFixed(0)})`); await foto("2-menu");
  // door het menu: Echoloodinstelling > Presentatie > Kleurenschema > het derde staal
  const kies = (label) => p.evaluate((label) => { const p_ = S.pagina(S.menu.at(-1).id), i = (p_.rijen ?? p_.opties).findIndex((r) => (r.label ?? "") === label || r.staal === label); const v = S.menuVlakken[i]; S.tik((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2); return i; }, label);
  await kies("Echoloodinstelling"); await beeld(); await kies("Presentatie"); await beeld(); await foto("3-presentatie"); await kies("Kleurenschema"); await beeld(); await kies(2); await beeld(); await foto("4-schema");
  moet(await p.evaluate(() => S.inst.schema === 2), "Kleurenschema kiezen met een tik");
  // de schermknoppen: versterking + en het bereik −, met de tik op de knop zelf
  const knop = async (id) => { const k = await p.evaluate((id) => S.knoppen.find((q) => q.id === id), id); await tikC((k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2); await beeld(); };
  await p.evaluate(() => { S.menu = null; }); await beeld(); await knop("ver+"); await knop("bereik-");
  const inst = await p.evaluate(() => ({ ...S.inst })); moet(inst.versterking === 70 && inst.voorwaarts === 11, `versterking + (68 → ${inst.versterking}) en bereik − (12 → ${inst.voorwaarts})`);
  const kn = await p.evaluate(() => S.knoppen.map((q) => [q.id, (q.x1 - q.x0) / S.k, (q.y1 - q.y0) / S.k])); console.log("  schermknoppen (CSS px):", kn.map(([i, w, h]) => `${i} ${w.toFixed(0)}×${h.toFixed(0)}`).join(", "));
  // inzoomen met twee vingers, het kleine venster, Terug
  await p.evaluate(() => { S.knijp(2.5, 800, 300); S.teken(window.ARG); }); moet(await p.evaluate(() => !!S.zoom && !!S.inzetVak), "inzoomen: rechtsboven het hele beeld klein"); await foto("5-zoom");
  await p.evaluate(() => { S.balk = true; S.herteken(); const t = S.balkVlakken.find((v) => v.x1 < S.c.width / 2); S.tik(t.x0 + 20, t.y0 + 20); }); moet(await p.evaluate(() => !S.zoom), "Terug: weer het hele beeld");
  // bewaard na opnieuw laden (zoals na een update)
  await open("&bewaar"); const na = await p.evaluate(() => ({ ...S.inst })); moet(na.schema === 2 && na.versterking === 70 && na.voorwaarts === 11, "de instellingen blijven na opnieuw laden");
  await p.evaluate(() => localStorage.setItem("peppie-livescope", '{"schema":99,"grid":"raar","versterking":"x"}')); await open("&bewaar"); moet(await p.evaluate(() => S.inst.schema === 0 && S.inst.grid === "grid" && S.inst.versterking === 68), "een kapotte bewaarde waarde → de standaard");
  // tijd per beeld (in deze testbrowser tekent SwiftShader op de CPU: op een echte videokaart is het veel minder)
  await open("&r=12&meer"); const ms = await p.evaluate(() => { let js = 0; const t0 = performance.now(); for (let i = 0; i < 10; i++) { S.teken(window.ARG); js += S.ms; } document.getElementById("c").getContext("2d").getImageData(0, 0, 1, 1); return { js: js / 10, alles: (performance.now() - t0) / 10 }; });
  console.log(`  tijd per beeld (1688 × 780): rekenwerk ${ms.js.toFixed(2)} ms; met het tekenen in SwiftShader (videokaart nagebootst op de CPU, niet te vergelijken met een iPhone) ${ms.alles.toFixed(0)} ms`);
  moet(ms.js < 8, "rekenwerk per beeld < 8 ms (het spel tekent de livescope 10 × per seconde)");
  moet(fouten.length === 0, `geen fouten in de console${fouten.length ? ": " + fouten.slice(0, 3).join(" | ") : ""}`);
  await ctx.close(); }
  // 2. het echte spel (--alleen-spel: alleen dit deel)
  if (!process.argv.includes("--alleen-scope")) {
    const c2 = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: "dark" }); const q = await c2.newPage(); await serveer(q); const f2 = []; q.on("pageerror", (e) => f2.push(e.message));
    await q.goto("http://spel.test/?snel"); await q.waitForSelector("#menu:not([hidden])", { timeout: 1500000 });
    await q.evaluate(async () => { const s = window.__spel; document.querySelector("#menu").hidden = true; await s.start("belly"); document.querySelector("#weergave [data-w=vol]").click(); });
    await q.waitForFunction(() => { const s = window.__spel.scope, c = document.querySelector("#scope"); return s.greep && s.greep.y1 === c.height && s.laatste?.kaart && c.width > 1000; }, null, { timeout: 300000 }); await q.waitForTimeout(1000);   // de greep op de maat van het grote scherm (Vol)
    const r = await q.evaluate(() => { const c = document.querySelector("#scope"), r = c.getBoundingClientRect(), g = window.__spel.scope.greep, k = c.width / r.width; return { x: r.left + (g.x0 + g.x1) / 2 / k, y: r.top + (g.y0 + g.y1) / 2 / k, k, gl: !!window.__spel.scope.gl }; });
    moet(r.gl, "in het spel: de livescope tekent op de grafische kaart");
    console.log("  tik op", JSON.stringify(r), "element:", await q.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.id || e.tagName) + " z" + getComputedStyle(e).zIndex : null; }, [r.x, r.y]), "scherm", await q.evaluate(() => { const c = document.querySelector("#scope"), b = c.getBoundingClientRect(); return [c.width, c.height, b.left, b.top, b.width, b.height, c.hidden]; }));
    await q.touchscreen.tap(r.x, r.y); await q.waitForFunction(() => window.__spel.scope.balk, null, { timeout: 120000 }).catch(() => {});
    const m2 = await q.evaluate(() => { const c = document.querySelector("#scope"), rr = c.getBoundingClientRect(), v = window.__spel.scope.balkVlakken[0], k = c.width / rr.width; return v && { x: rr.left + (v.x0 + v.x1) / 2 / k, y: rr.top + (v.y0 + v.y1) / 2 / k }; });
    moet(!!m2, "in het spel: tik op het streepje → de balk met Menu"); if (m2) { await q.touchscreen.tap(m2.x, m2.y); await q.waitForFunction(() => !!window.__spel.scope.menu, null, { timeout: 120000 }).catch(() => {}); }
    moet(await q.evaluate(() => window.__spel.scope.menu?.[0]?.id === "menu"), "in het spel: Menu opent het menu");
    if (process.env.BEELD) for (const s of ["dark", "light"]) { await q.emulateMedia({ colorScheme: s }); await q.waitForTimeout(500); await q.screenshot({ path: `${UIT}/spel-menu-${s}.png`, timeout: 180000 }); }
    // Vol: de stuurknop en de spelknoppen weg (de knoppen van het toestel zijn vrij); Hoog: weer terug
    const zicht = () => q.evaluate(() => ["#stick", "#knopA"].map((k) => getComputedStyle(document.querySelector(k)).display !== "none"));
    await q.evaluate(() => { const s = window.__spel.scope; s.menu = null; s.balk = false; s.herteken(); });
    await q.waitForFunction(() => document.querySelector("#scope").style.zIndex === "", null, { timeout: 120000 }).catch(() => {});
    moet(await q.evaluate(() => { const k = document.querySelector("#weergave [data-w=hoog]").getBoundingClientRect(); return !!document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2)?.closest("#weergave"); }), "Vol, menu dicht: de knoppen om van weergave te wisselen zijn te tikken");
    const inVol = await zicht(); moet(inVol.every((v) => !v), `Vol: stuurknop en A-knop weg (${inVol})`);
    // de transducer aan de stang draait mee met Oriëntatie (Omlaag, Perspectief, terug naar Automatisch)
    const draai = () => q.evaluate(() => { const l = []; window.__spel.scene.traverse((o) => { if (o.name === "draaipunt") l.push(o.quaternion.toArray().map((v) => +v.toFixed(3)).join(",")); }); return l.join("|"); });
    const q0 = await draai(); await q.evaluate(() => { window.__spel.scope.inst.orientatie = "perspectief"; window.__spel.belly.scopeT = 0; }); await q.waitForFunction((q0) => { const l = []; window.__spel.scene.traverse((o) => { if (o.name === "draaipunt") l.push(o.quaternion.toArray().map((v) => +v.toFixed(3)).join(",")); }); return l.join("|") !== q0; }, q0, { timeout: 120000 }).catch(() => {});
    const q1 = await draai(); moet(q0 !== q1, "Perspectief: de transducer aan de stang draait mee");
    if (process.env.BEELD) await q.screenshot({ path: `${UIT}/spel-perspectief.png`, timeout: 180000 });
    await q.evaluate(() => { window.__spel.scope.inst.orientatie = "auto"; window.__spel.belly.scopeT = 0; }); await q.waitForFunction((q0) => { const l = []; window.__spel.scene.traverse((o) => { if (o.name === "draaipunt") l.push(o.quaternion.toArray().map((v) => +v.toFixed(3)).join(",")); }); return l.join("|") === q0; }, q0, { timeout: 120000 }).catch(() => {});
    moet((await draai()) === q0, "Automatisch: de transducer weer in de stand Vooruit");
    await q.evaluate(() => document.querySelector("#weergave [data-w=hoog]").click()); const inHoog = await zicht(); moet(inHoog.every(Boolean), `Hoog: stuurknop en A-knop weer terug (${inHoog})`);
    await q.evaluate(() => document.querySelector("#weergave [data-w=vol]").click());
    await q.evaluate(() => { const s = window.__spel.scope; s.menu = null; s.herteken(); }); await q.waitForTimeout(600); if (process.env.BEELD) await q.screenshot({ path: `${UIT}/spel-vol.png`, timeout: 180000 });
    moet(f2.length === 0, `in het spel: geen fouten${f2.length ? ": " + f2.slice(0, 3).join(" | ") : ""}`); await c2.close(); }
  await b.close(); console.log(fout ? `${fout} FOUT(EN)` : "alles goed"); process.exit(fout ? 1 : 0); })();
