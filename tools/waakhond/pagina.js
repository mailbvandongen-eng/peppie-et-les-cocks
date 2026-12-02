// De waakhond in de pagina (tools/waakhond/waakhond.cjs zet dit erin vóór het spel laadt, met addInitScript).
// Hij verandert niets aan het spel zelf. Wat hij wel doet, alleen in deze onzichtbare browser:
//   - vaste willekeur (Math.random met een zaadje), zodat een scenario elke keer hetzelfde loopt;
//   - de klok in eigen hand: elk beeld duurt precies dt (performance.now en requestAnimationFrame worden door hem doorgegeven);
//   - niet tekenen, behalve voor een schermafdruk bij een fout (tekenen kost zonder videokaart seconden per beeld);
//   - geen verbinding met de steigertalk-server (nooit een figuur bezet houden in het echte spel).
// Daarna leest hij alleen window.__spel en stuurt hij invoer: de stuurknop (invoer.x/y), knoppen (Atik, Btik, slaTik) en wat het spel zelf aanbiedt.
(() => {
  "use strict";
  const H = (window.__waak = { klok: { spel: 0, controle: 0, fotos: 0 }, hand: false, nu: 0, wacht: [], beeld: 0, tijd: 0, scenario: "", fouten: new Map(), notities: [], fotos: [], maxFotos: 8, fotoTel: {}, log: [] });

  // ---------- 1. vaste willekeur ----------
  let zaad = 1;
  Math.random = () => { zaad = (zaad + 0x6d2b79f5) | 0; let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  H.zaai = (n) => { zaad = n | 0; };

  // ---------- 2. de klok ----------
  const echtNu = performance.now.bind(performance), echtRaf = window.requestAnimationFrame.bind(window);
  performance.now = () => (H.hand ? H.nu : echtNu());
  window.requestAnimationFrame = (cb) => { if (H.hand) { H.wacht.push(cb); return 1; } return echtRaf((t) => (H.hand ? H.wacht.push(cb) : cb(t))); };
  // zodra het spel klaar is (window.__spel wordt gezet, vlak voor de eerste beeldlus) neemt de waakhond de klok over: er loopt niets in echte tijd
  let spel_ = undefined;
  Object.defineProperty(window, "__spel", { configurable: true, get: () => spel_, set: (v) => { spel_ = v; H.nu = echtNu(); H.hand = true; } });

  // ---------- 3. geen verbinding naar buiten ----------
  window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} };

  // ---------- 4. paginafouten (met scenario en tijdstip) ----------
  H.paginafouten = [];
  H.paginafout = (e) => { const tekst = (e?.message ?? String(e)).slice(0, 400), stapel = (e?.stack ?? "").split("\n").slice(1, 4).map((s) => s.trim().replace(/\?v=\w+/g, "")).join(" | ");
    const vorige = H.paginafouten.find((f) => f.tekst === tekst && f.scenario === H.scenario); if (vorige) { vorige.n++; return; }
    H.paginafouten.push({ scenario: H.scenario || "(laden)", t: Math.round(H.tijd * 100) / 100, tekst, stapel, n: 1 }); };
  addEventListener("error", (e) => H.paginafout(e.error ?? e.message));
  addEventListener("unhandledrejection", (e) => H.paginafout(e.reason));

  // ================= na het laden =================
  let S, T, W, scene, V, ray, lijf = null, tekenAan = false, renderEcht;
  const _a = () => new T.Vector3();
  H.start = async () => {
    S = window.__spel; T = S.THREE; W = S.W; scene = S.peppie.g.parent; V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z); ray = new T.Raycaster();
    renderEcht = S.renderer.render.bind(S.renderer); S.renderer.render = (...a) => { if (tekenAan) renderEcht(...a); };
    try { lijf = await import("/tools/greepbank/lijf.js"); } catch (e) { H.log.push("lijf.js niet geladen: " + e.message); }
    return { lijf: !!lijf };
  };

  // ---------- hulp: wie, waar ----------
  const mensen = () => [...Object.values(S.C), ...(W.bewonersLijst ?? [])];
  const naam = (w) => w.m.naam[0].toUpperCase() + w.m.naam.slice(1);
  const ZIT = new Set(["Sitting_Idle_Loop", "Sitting_Talking_Loop", "Driving_Loop"]);
  const r2 = (v) => Math.round(v * 100) / 100, cm = (v) => Math.round(v * 1000) / 10;
  const ondergrond = (x, z) => W.opSteiger(x, z) != null ? "steiger" : W.opVlak?.(x, z) != null ? (W.vloer(x, z) > W.opVlak(x, z) + 0.005 ? "zeil op tegels" : "tegels/terras") : W.inWater(x, z) ? "water" : W.vloer(x, z) > W.hoogte(x, z) + 0.005 ? "zeil" : "gras";
  const lokaal = (p) => { const l = W.domein.lokaal(V(p.x, 0, p.z)); return [r2(l.x), r2(l.z)]; };
  const zichtbaarObj = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const palm = (w, k) => w.m.plek(`DEF-hand${k}`).lerp(w.m.plek(`DEF-f_middle01${k}`), 0.55);
  /** De mond (wereld), zelf gemeten en niet via m.lippen() van het spel (die kan zelf fout zijn): het profiel van het gezicht in het midden, in de
   *  rusthouding en de assen van het hoofdbot; de onderkant van de neus (het profiel valt 1 cm terug onder de neuspunt) en de spleet tussen de lippen
   *  2 cm daaronder, op de huid (dave-drinken 2-12; per model één keer). */
  const mondLokaal = new WeakMap();
  const mond = (w) => { const m = w.m; let hb = null; m.object.traverse((o) => { if (!hb && o.isBone && o.name === "DEF-head") hb = o; }); if (!hb) return null;
    if (!mondLokaal.has(m)) { const k = hb.getWorldScale(V()).x, v = V(), R = new T.Matrix4(), bak = new Map(), pt = []; let uit = null;
      m.object.traverse((me) => { if (!me.isSkinnedMesh || !me.visible) return; const h = me.skeleton.bones.findIndex((b) => b.name === "DEF-head"); if (h < 0) return;
        R.multiplyMatrices(me.skeleton.boneInverses[h], me.bindMatrix); const SI = me.geometry.attributes.skinIndex, SW = me.geometry.attributes.skinWeight, P = me.geometry.attributes.position;
        for (let i = 0; i < SI.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } if (bj !== h) continue;
          v.fromBufferAttribute(P, i).applyMatrix4(R).multiplyScalar(k); if (Math.abs(v.x) > 0.005 || v.y < -0.03 || v.y > 0.1) continue; pt.push(v.clone()); const b = Math.round(v.y / 0.002); if (!(bak.get(b) >= v.z)) bak.set(b, v.z); } });
      let neus = null; for (const [b, z] of bak) if (b >= 10 && (!neus || z > neus[1])) neus = [b, z];
      if (neus) for (let b = neus[0] - 1; b > neus[0] - 40; b--) { const z = bak.get(b); if (z === undefined || z < neus[1] - 0.04) continue; if (z < neus[1] - 0.01) { const y = b * 0.002 - 0.02; let zz = -Infinity; for (const p of pt) if (Math.abs(p.y - y) <= 0.003) zz = Math.max(zz, p.z); if (isFinite(zz)) uit = V(0, y / k, zz / k); break; } }
      mondLokaal.set(m, uit); }
    const l = mondLokaal.get(m); return l ? hb.localToWorld(l.clone()) : null; };
  /** De opening van een flesje of blikje (wereld): het midden van de bovenkant, in de eigen assen van het voorwerp gemeten (per voorwerp één keer). */
  const openingLokaal = new WeakMap();
  const opening = (o) => { o.updateMatrixWorld(true); if (!openingLokaal.has(o)) { const b = new T.Box3(), inv = o.matrixWorld.clone().invert(), m4 = new T.Matrix4();
      o.traverse((q) => { if (!q.isMesh || q.visible === false) return; q.geometry.boundingBox ?? q.geometry.computeBoundingBox(); m4.multiplyMatrices(inv, q.matrixWorld); b.union(q.geometry.boundingBox.clone().applyMatrix4(m4)); });
      openingLokaal.set(o, V((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)); }
    return o.localToWorld(openingLokaal.get(o).clone()); };

  // ---------- het lijf: punten van de huid in de houding van nu ----------
  // Per huid één keer: welke punten horen bij de voeten (de laagste derde langs de lengteas van het lijf) en welke bij billen en dijen.
  const _v = () => new T.Vector3();
  // Een mens bestaat uit meer huiden (lijf, kleren, schoenen, haar): alle zichtbare SkinnedMeshes samen. Per punt telt het bot met het meeste gewicht.
  function huidInfo(w) {
    if (w.m.waakInfo) return w.m.waakInfo;
    const v = _v(), hoofd = _v(), vm = _v(); let nh = 0, nv = 0; const alle = [];
    w.m.object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !zichtbaarObj(mesh)) return; const P = mesh.geometry.attributes.position, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, bn = mesh.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < P.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } const b = bn[bj] ?? "";
        v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix); if (/head/.test(b)) { hoofd.add(v); nh++; } if (/foot|toe/.test(b)) { vm.add(v); nv++; } if (/foot|toe|hips|thigh/.test(b)) alle.push({ mesh, i, b, p: v.clone() }); } });
    const as = hoofd.divideScalar(Math.max(1, nh)).sub(vm.divideScalar(Math.max(1, nv))).normalize(), voet = { L: [], R: [] }, zit = [];
    for (const k of ["L", "R"]) { const l = alle.filter((a) => /foot|toe/.test(a.b) && a.b.endsWith(k)).map((a) => [a, a.p.dot(as)]); l.sort((a, b) => a[1] - b[1]); voet[k] = l.slice(0, Math.max(20, Math.ceil(l.length * 0.35))).map((x) => [x[0].mesh, x[0].i]); }
    alle.filter((a) => /hips|thigh/.test(a.b)).forEach((a, n) => { if (n % 2 === 0) zit.push([a.mesh, a.i]); });
    return (w.m.waakInfo = { voet, zit });
  }
  /** Het laagste punt (wereld) van deze lijst huidpunten. */
  function laagste(lijst) { const v = _v(); let best = null; for (const [mesh, i] of lijst) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); if (!best || v.y < best.y) best = v.clone(); } return best; }
  /** De onderkant van de billen: het laagste huidpunt van billen en dijen binnen 13 cm (vlak gemeten) van het heupbot, zoals m.billen in src/mensen.js en de greepbank.
   *  (2-12) Eerst telden alle dijpunten mee, en in de zithouding is het laagste daarvan de onderkant van de knie, 35-40 cm vóór de billen: op een stoel
   *  meldde hij dan "zweeft 42 cm" (Paul, Dave, Bob: ze zaten wel goed) en bij Wim "op de grond" terwijl hij in het echt vóór de zitting zweefde. */
  function billen(info, heup) { const v = _v(); let best = null; for (const [mesh, i] of info.zit) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); if (Math.hypot(v.x - heup.x, v.z - heup.z) < 0.13 && (!best || v.y < best.y)) best = v.clone(); } return best ?? laagste(info.zit); }

  // ---------- wat er te zien is onder een punt ----------
  // Alle zichtbare vaste vormen (geen mensen, dieren, gras, losse kleine dingen of de grote vlakken van terrein en rivier), met hun doos.
  let kand = [], kandBeeld = -999;
  function kandidaten() {
    if (H.beeld - kandBeeld < 30) return kand; kandBeeld = H.beeld; kand = [];
    const weg = new Set(); for (const w of mensen()) w.m.object.traverse((o) => weg.add(o));
    for (const k of S.kippen.lijst) k.g.traverse((o) => weg.add(o)); for (const t of W.teckels?.lijst ?? []) t.groep.traverse((o) => weg.add(o));
    const b = new T.Box3(), m = _v(), losSet = new Set(); for (const g of [...W.fys.dingen.map((d) => d.g), ...(W.domein.meubels ?? []).map((d) => d.g)]) g.traverse((o) => losSet.add(o));   // losse spullen en meubels: wie erdoor loopt is een botsing, geen vloerfout
    scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || weg.has(o) || o === W.grond || o === W.water || !zichtbaarObj(o)) return; if (/^drank\//.test(dragerPad(o))) return;
      if (o.isSkinnedMesh) { o.computeBoundingBox(); o.computeBoundingSphere(); b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }   // het zeil: de doos van de huid zoals hij nu is (anders die van het opgevouwen pak)
      else b.setFromObject(o);
      if (b.isEmpty()) return; b.getSize(m); if (Math.max(m.x, m.z) > 60 || Math.max(m.x, m.z) < 0.4) return;
      kand.push({ o, box: b.clone().expandByScalar(o.isSkinnedMesh ? 0.05 : 3), los: losSet.has(o) }); });   // ruime doos: wat beweegt (boten) wordt bij het meten opnieuw gemeten
    return kand;
  }
  function dragerPad(o) { for (let x = o; x; x = x.parent) if (x.userData?.pad) return x.userData.pad; return ""; }
  const mooiNaam = (o) => { const d = []; for (let x = o; x && x !== scene && d.length < 3; x = x.parent) { const n = x.name || (x.isMesh ? x.material?.name : "") || ""; if (n && !/^(Scene|Object_\d+|mesh_\d+)$/i.test(n)) d.push(n); } return d.join(" < ") || "naamloos voorwerp"; };
  const down = () => V(0, -1, 0);
  /** Het hoogste zichtbare oppervlak onder (x, z), beneden y0. uit = voorwerpen (Object3D) om over te slaan. Geeft { y, naam, grond }. */
  let _bx = null, _bl = null;
  function zichtbaar(x, z, y0, uit = [], zonderLos = false) {
    let y = W.hoogte(x, z), nm = "gras (terrein)", grond = true;
    if (W.inWater(x, z) && y < 0) { y = 0; nm = "rivierwater"; }
    const skip = (o) => { for (let q = o; q; q = q.parent) if (uit.includes(q)) return true; return false; };
    const o = V(x, y0, z);
    for (const k of kandidaten()) { let b = k.los ? (_bl ??= new T.Box3()).setFromObject(k.o).expandByScalar(0.05) : k.box;   /* een los ding (stoel) kan sinds de lijst verplaatst zijn: de steigertalk zet de stoelen meters verderop, en dan "zweefde" wie erop zat tot 1 s lang (2-12) */ if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || b.min.y > y0 || b.max.y < y - 0.05) continue; if (skip(k.o) || (zonderLos && k.los)) continue;
      if (!k.o.isSkinnedMesh) { _bx ??= new T.Box3(); b = _bx.setFromObject(k.o).expandByScalar(0.02); if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || b.min.y > y0 || b.max.y < y - 0.05) continue; }
      ray.set(o, down()); ray.far = y0 - y + 0.2; const h = ray.intersectObject(k.o, false)[0]; if (h && h.point.y > y) { y = h.point.y; nm = mooiNaam(k.o); grond = false; } }
    return { y, naam: nm, grond };
  }

  /** Hetzelfde over een voetafdruk (midden en acht punten op de rand, straal rx, rz): het hoogste. Eén straal valt soms net tussen twee planken. */
  function zichtbaarVlak(x, z, rx, rz, y0, uit = [], zonderLos = false) { let best = null; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) { const q = zichtbaar(x + a * rx, z + b * rz, y0, uit, zonderLos); if (!best || q.y > best.y) best = q; } return best; }

  // ---------- boten ----------
  let botenL = null, botenBeeld = -999;
  function boten() { if (botenL && H.beeld - botenBeeld < 15) return botenL.filter((b) => zichtbaarObj(b.o)); botenBeeld = H.beeld;   // de lijst één keer per halve seconde zoeken (dat doorzoekt de hele scène)
    const l = [], bb = scene.children.filter((o) => o.getObjectByName?.("stang"));
    bb.forEach((o, i) => { const varend = i < 4, soort = (varend ? ["paul", "bob", "wim", "dave"] : ["wim", "dave", "bob", "paul"])[i % 4]; if (zichtbaarObj(o)) l.push({ o, naam: varend ? `de bellyboat waarin ${naam(S.peppie)} vaart` : `de aangemeerde bellyboat van ${soort[0].toUpperCase() + soort.slice(1)}` }); });
    if (W.domein.boot && zichtbaarObj(W.domein.boot)) l.push({ o: W.domein.boot, naam: "de groene roeiboot" });
    if (W.vakantieboot && zichtbaarObj(W.vakantieboot)) l.push({ o: W.vakantieboot, naam: "de vakantieboot" });
    return (botenL = l);
  }
  /** De omtrek van een boot van boven (convex omhulsel in zijn eigen assen), één keer per boot. */
  function romp(o) {
    if (o.userData.waakRomp) return o.userData.waakRomp;
    o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), pts = [], v = _v();
    o.traverse((m) => { if (!m.isMesh || !zichtbaarObj(m)) return; const P = m.geometry.attributes.position, stap = Math.max(1, Math.floor(P.count / 4000));
      for (let i = 0; i < P.count; i += stap) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.y > -0.6 && v.y < 0.3) pts.push([v.x, v.z]); } });
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]);
    const lo = [], hi = []; for (const p of pts) { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return (o.userData.waakRomp = lo.slice(0, -1).concat(hi.slice(0, -1)));
  }
  const rompWereld = (o) => { const v = _v(); return romp(o).map(([x, z]) => { v.set(x, 0, z).applyMatrix4(o.matrixWorld); return [v.x, v.z]; }); };
  function binnenPoly(poly, x, z) { let ok = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ok = !ok; } return ok; }
  function indringing(A, B) { let min = Infinity; for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length]; let nx = z2 - z1, nz = x1 - x2; const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const [x, z] of A) { const d = x * nx + z * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, z] of B) { const d = x * nx + z * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      const o = Math.min(a1 - b0, b1 - a0); if (o <= 0) return 0; min = Math.min(min, o); } return min; }

  // ---------- fouten bijhouden ----------
  function meld(regel, wie, waarde, tekst, p, extra = {}) {
    const sleutel = `${H.scenario}|${regel}|${wie}`; let f = H.fouten.get(sleutel);
    const nu = { t: r2(H.tijd), beeld: H.beeld, modus: S.spel.modus, plek: p ? [r2(p.x), r2(p.y), r2(p.z)] : null, lokaal: p ? lokaal(p) : null, ondergrond: p ? ondergrond(p.x, p.z) : null, tekst, waarde: r2(waarde), ...extra };
    if (!f) { f = { scenario: H.scenario, regel, wie, eerste: nu, ergste: nu, laatste: nu, n: 0, foto: null }; H.fouten.set(sleutel, f); H.fotoTel[regel] = H.fotoTel[regel] ?? 0; if (p && H.fotos.length < H.maxFotos && H.fotoTel[regel] < 2 && !H.gefoto.has(`${regel}|${wie}`)) { H.gefoto.add(`${regel}|${wie}`); H.fotoTel[regel]++; f.foto = foto(p, `${H.scenario}-${regel}-${wie}`.replace(/[^a-z0-9-]+/gi, "_").toLowerCase(), regel === "boten"); } }
    f.n++; f.laatste = nu; if (Math.abs(waarde) > Math.abs(f.ergste.waarde)) f.ergste = nu;
  }
  H.notitie = (t) => H.notities.push({ scenario: H.scenario, t: r2(H.tijd), tekst: t });

  // ---------- schermafdruk (alleen bij een fout) ----------
  function foto(p, naam_, boven = false) { const tf = echtNu();
    try { const c = S.camera, oud = { p: c.position.clone(), q: c.quaternion.clone() }, r = S.renderer, pr = r.getPixelRatio();
      const doel = V(p.x, p.y + 0.3, p.z), richting = V(c.position.x - p.x, 0, c.position.z - p.z); if (richting.length() < 0.5) richting.set(1, 0, 1); richting.normalize();
      if (boven) c.position.copy(doel).addScaledVector(richting, 1.2).add(V(0, 5.5, 0));
      else {   // een standpunt zonder iets ertussen (een prullenbak, een struik): rondom zoeken, te beginnen bij de kant van de spelcamera
        const vormen = [], bol = new T.Sphere(); scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o === W.grond || o === W.water || !zichtbaarObj(o)) return; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); bol.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (bol.radius < 25 && bol.distanceToPoint(doel) < 3.5) vormen.push(o); });   // alleen wat dichtbij en niet reusachtig is (terrein, water, de overkant)
        const rc = new T.Raycaster(); let gekozen = null;
        for (const hoek of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI]) { const d = richting.clone().applyAxisAngle(V(0, 1, 0), hoek), cp = doel.clone().addScaledVector(d, 2.4).add(V(0, 0.8, 0)), naar = cp.clone().sub(doel), l = naar.length();
          rc.set(doel, naar.normalize()); rc.near = 0.45; rc.far = l; if (!rc.intersectObjects(vormen, false).length) { gekozen = cp; break; } }
        c.position.copy(gekozen ?? doel.clone().addScaledVector(richting, 2.4).add(V(0, 0.8, 0))); }
      c.lookAt(doel); c.updateMatrixWorld(true);
      r.setPixelRatio(1); tekenAan = true; renderEcht(scene, c); const url = r.domElement.toDataURL("image/png"); tekenAan = false; r.setPixelRatio(pr);
      c.position.copy(oud.p); c.quaternion.copy(oud.q); c.updateMatrixWorld(true);
      H.fotos.push({ naam: naam_, url }); H.klok.fotos += echtNu() - tf; return naam_ + ".png"; } catch (e) { tekenAan = false; return null; }
  }

  // ---------- de regels ----------
  const st = new Map();   // per mens: vorige plek, houding sinds, voetgeschiedenis
  const staat = (w) => { let s = st.get(w); if (!s) st.set(w, (s = { pos: null, zicht: false, clip: null, clipT: 0, voet: [] })); return s; };
  let vorigeT = 0, vorigeModus = null;
  const vastgehouden = () => {
    const l = [], P = S.peppie;
    if (W.fys.vast) l.push({ wie: P, item: W.fys.vast.g, naam: W.fys.vast.soort, handen: W.fys.vast.knuppel ? [W.breuk?.hand?.(P) ?? "R"] : ["L", "R"] });   // de stoelpoot houd je in één hand (src/stoelbreuk.js, 2-12); een linkshandige (Wim) links
    if (S.spel.modus === "belly") { const h = S.mhR.g.visible ? S.mhR.g : S.mhL.g.visible ? S.mhL.g : null; if (h) l.push({ wie: P, item: h, naam: "meervalhengel", handen: ["L", "R"] }); }
    if (S.spel.modus === "kant") { let best = null, bd = 3; for (const o of scene.children) { if (!o.visible || !o.getObjectByName?.("molen")) continue; const d = o.getWorldPosition(_v()).distanceTo(P.g.position); if (d < bd) { bd = d; best = o; } } if (best) l.push({ wie: P, item: best, naam: "hengel", handen: ["R", "L"] }); }
    for (const w of mensen()) { if (!w.g.visible) continue; const acc = new Set([w.m.pet, w.m.bril, w.m.hoed, w.m.gopro].filter(Boolean));
      w.m.object.traverse((o) => { if (o.isBone || !o.parent?.isBone || acc.has(o) || o.isSkinnedMesh) return; const bn = o.parent.name; if (!/hand|f_|thumb/.test(bn)) return; let heeft = false; o.traverse((q) => { if (q.isMesh && !acc.has(q)) heeft = true; }); if (heeft && zichtbaarObj(o)) l.push({ wie: w, item: o, naam: dragerPad(o) || mooiNaam(o.children[0] ?? o), handen: [bn.endsWith("L") ? "L" : "R"] }); }); }
    // een vis in je handen (2-12, R29): in het zwembad-spel (src/spullen.js) en bij het landen met de ultralight (src/ultralight.js); welke handen: de houding uit grepen.json "vissen"
    { const handenVan = (soort, L) => { const s_ = W.grepen?.vissen?.soorten?.[soort], h = s_?.houdingen?.find((x) => L < (x.tot ?? Infinity)) ?? s_?.houdingen?.at(-1); return h?.handeling === "aan de bek" ? ["R"] : ["L", "R"]; }, bek = (soort, L) => handenVan(soort, L).length === 1;
      const B = W.spullen?.zwembad?.BAD; if (S.spel.modus === "vrij" && B?.inHand && B.handG?.visible) l.push({ wie: P, item: B.handG.children[0] ?? B.handG, naam: `vis (${B.inHand.soort} ${Math.round(B.inHand.lengte * 100)} cm)`, handen: handenVan(B.inHand.soort, B.inHand.lengte), vis: true, knijp: bek(B.inHand.soort, B.inHand.lengte) });
      const U = W.ul?.__S; if (S.spel.modus === "belly" && W.ul?.fase === "landen" && U?.vis && W.ul.__vis?.visible && U.t >= 1.6 && U.t < 4.4) l.push({ wie: P, item: W.ul.__vis, naam: `vis (blackbass ${Math.round(U.vis.lengte * 100)} cm)`, handen: handenVan("Blackbass", U.vis.lengte), vis: true, knijp: bek("Blackbass", U.vis.lengte) }); }
    for (const o of scene.children) { const pad = o.userData?.pad; if (!pad || !/^drank\//.test(pad) || !zichtbaarObj(o)) continue; const c = new T.Box3().setFromObject(o).getCenter(_v());
      let best = null, bd = 0.3; for (const w of mensen()) { if (!w.g.visible) continue; for (const k of ["R", "L"]) { const d = palm(w, k).distanceTo(c); if (d < bd) { bd = d; best = { w, k }; } } }
      if (!best) continue; const bx = new T.Box3().setFromObject(o), onder = bx.min.y, z = zichtbaarVlak(c.x, c.z, (bx.max.x - bx.min.x) * 0.35, (bx.max.z - bx.min.z) * 0.35, onder + 0.05, [o]); if (onder - z.y < 0.02) continue;   // staat op iets (de tafel; mag een paar mm erin staan): niet in de hand
      l.push({ wie: best.w, item: o, naam: pad.replace(/^drank\/|\.glb$/g, ""), handen: [best.k], drank: true }); }
    return l;
  };
  const oppCache = new WeakMap();
  /** Punten op het oppervlak van een voorwerp, in zijn eigen assen (één keer per voorwerp). */
  function opp(item) {
    const al = oppCache.get(item); if (al) return al;   // een WeakMap, niet userData: een kloon (clone() kopieert userData als JSON) kreeg anders kale punten zonder clone() (1-12)
    item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), vorm = []; item.traverse((m) => { if (!m.isMesh || !zichtbaarObj(m)) return;
      if (m.isSkinnedMesh) { m.skeleton?.update(); const P = m.geometry.attributes.position, f = new Float32Array(P.count * 3), v = _v(); for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); f[i * 3] = v.x; f[i * 3 + 1] = v.y; f[i * 3 + 2] = v.z; }   /* een vis (skelet): de huid zoals hij nu staat, in de wereld (2-12, R29; eerst telde een skinned mesh niet mee en had een vis geen punten) */
        const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(f, 3)); if (m.geometry.index) g.setIndex(m.geometry.index.clone()); vorm.push({ g, o: { matrixWorld: new T.Matrix4() } }); return; }
      if (!m.isInstancedMesh) { vorm.push({ g: m.geometry, o: m }); return; }
      for (let i = 0; i < m.count; i++) { const mi = new T.Matrix4(); m.getMatrixAt(i, mi); vorm.push({ g: m.geometry, o: { matrixWorld: m.matrixWorld.clone().multiply(mi) } }); } });   // een InstancedMesh (de flesjes in het krat): elk exemplaar op zijn eigen plek; eerst lag de vorm één keer op de plek zonder zijn matrix, tot 1 m naast het krat, en "stak het krat in het lijf" (1-12)
    let pts = []; if (lijf) pts = lijf.oppervlak(vorm, 0.012, 3000); else for (const v_ of vorm) { const P = v_.g.attributes.position; for (let i = 0; i < P.count; i++) pts.push(_v().fromBufferAttribute(P, i).applyMatrix4(v_.o.matrixWorld)); }
    const stap = Math.max(1, Math.floor(pts.length / 2500)); const lok = []; for (let i = 0; i < pts.length; i += stap) lok.push(pts[i].clone().applyMatrix4(inv));
    oppCache.set(item, lok); return lok;
  }
  const oppWereld = (item) => opp(item).map((p) => p.clone().applyMatrix4(item.matrixWorld));

  function controle(dt, zwaar) { H.zwaar = zwaar;
    const t = S.spel.t; if (t < vorigeT - 1e-6 || S.spel.modus !== vorigeModus) H.overgangT = 0.3; else H.overgangT = Math.max(0, (H.overgangT ?? 0) - dt); const overgang = H.overgangT > 0; vorigeT = t; vorigeModus = S.spel.modus; if (overgang) botenBeeld = -999;   // een bewuste overgang (start, instappen, uitstappen) en de beelden net daarna
    const bootLijst = boten(), rompen = bootLijst.map((b) => ({ ...b, poly: rompWereld(b.o) }));
    const inBoot = (x, z) => rompen.some((b) => binnenPoly(b.poly, x, z));
    const vast = H.beeld % 3 === 0 || zwaar ? vastgehouden() : null, vasteDingen = new Set((vast ?? []).map((v) => v.item));
    const k = H.klok, tik = (n, f) => { const t = echtNu(); f(); k[n] = (k[n] ?? 0) + echtNu() - t; };
    tik("mensen", () => { for (const w of mensen()) try { mens(w, dt, overgang, inBoot, vasteDingen); } catch (e) { logEen(`controle ${naam(w)}: ${e.message} (${(e.stack ?? "").split("\n")[1]?.trim()})`); } });
    tik("boten", () => boten_(rompen)); if (vast) tik("vast", () => vastControle(vast)); tik("dieren", dieren); if (H.beeld % 30 === 0 || zwaar) tik("dingen", () => dingen(vasteDingen));
    if (H.beeld % 6 === 0 || zwaar) tik("los", losControle);
  }
  function logEen(t) { if (!H.log.includes(t)) H.log.push(t); }
  function mens(w, dt, overgang, inBoot, vasteDingen) { const zwaar = H.zwaar;
      const s = staat(w), zicht = w.g.visible && !w.extern && !w.badmeester /* Bob in de raamopening van het torentje: voeten in de vloer, verschijnt en verdwijnt (src/badmeester.js, 2-12) */, p = w.g.position;
      // verspringen: meer dan 1 m in één beeld
      if (zicht && s.zicht && s.pos && !overgang) { const d = Math.hypot(p.x - s.pos.x, p.z - s.pos.z, (p.y - s.pos.y) * 0.5); if (d > 1.0) meld("verspringen", naam(w), d, `${naam(w)} verspringt ${d.toFixed(2)} m in één beeld`, p, { van: [r2(s.pos.x), r2(s.pos.y), r2(s.pos.z)] }); }
      s.zicht = zicht; s.pos = p.clone(); if (!zicht) { s.voet = []; return; }
      if (s.clip !== w.m.huidig) { s.clip = w.m.huidig; s.clipT = 0; s.voet = []; } else s.clipT += dt;
      if (w.stoelBreuk) { s.voet = []; return; }   // zakt door een kunststof stoeltje (src/stoelbreuk.js): billen op de grond en benen omhoog horen erbij (2-12)
      const info = huidInfo(w), heup = w.m.heup.getWorldPosition(_v());
      const binnen = W.inHuis(heup.x, heup.z, 0), zit = ZIT.has(w.m.huidig), rijdt = S.spel.modus === "rij" && w === S.peppie;
      // niemand op het water zonder boot
      if (!overgang && W.inWater(heup.x, heup.z) && W.diepte(heup.x, heup.z) > 0.3 && W.opSteiger(heup.x, heup.z) == null && W.opSteiger(p.x, p.z) == null   /* met de voeten op de rand van de steiger: goed */ && !inBoot(heup.x, heup.z) && heup.y < 1.6)
        meld("water", naam(w), W.diepte(heup.x, heup.z), `${naam(w)} ${zit ? "zit" : "staat"} op het water zonder boot (${W.diepte(heup.x, heup.z).toFixed(1)} m diep)`, heup);
      if (binnen || rijdt || s.clipT < 0.3) return;
      if (zit) {   // wie zit, heeft iets onder zijn billen
        if (H.beeld % 3 !== 0 && !zwaar) return;
        const b = billen(info, heup); if (!b) return; const z = zichtbaarVlak(b.x, b.z, 0.02, 0.02, b.y + 0.25, [w.m.object, ...vasteDingen]), gat = b.y - z.y;   // negen stralen: één straal viel tussen de latten van de monobloc door (2-12)
        if (z.grond && inBoot(b.x, b.z)) { /* in een bellyboat zit je laag, met je billen in het water: goed zolang je binnen de boot zit */ }
        else if (z.grond) meld("zit", naam(w), gat, `${naam(w)} zit op ${z.naam === "rivierwater" ? "het water" : "de grond"} (${ondergrond(b.x, b.z)}), niet op een zitting (zitvlak ${gat >= 0 ? cm(gat) + " cm erboven" : cm(-gat) + " cm erin"})`, b, { onder: z.naam });
        else if (Math.abs(gat) > 0.03) meld("zit", naam(w), gat, gat > 0 ? `${naam(w)} zweeft ${cm(gat)} cm boven ${z.naam}` : `${naam(w)} zakt ${cm(-gat)} cm in ${z.naam}`, b, { onder: z.naam });
        if (!(S.spel.modus === "belly" && w === S.peppie)) for (const k of ["L", "R"]) { const v = laagste(info.voet[k]); if (!v || (W.inWater(v.x, v.z) && W.opSteiger(v.x, v.z) == null)) continue; const d = v.y - W.vloer(v.x, v.z);
          if (d < -0.02) meld("vloer-voet", naam(w) + " (zittend)", d, `${naam(w)} zit, en zijn voet zakt ${cm(-d)} cm door de vloer (${ondergrond(v.x, v.z)})`, v); }
        return;
      }
      if (S.spel.modus === "belly" && w === S.peppie) return;
      // niemand staat in een stoel of in een kapotte stoel (2-12, Paul: "op die foto staat hij DOOR de stoel heen"): punten van het oppervlak van
      // stoelen, fauteuils en wrakken binnen 1,2 m mogen niet meer dan 3 cm in zijn lijf of benen zitten (wie zit, valt hierboven al af)
      if (lijf && (H.beeld % 10 === 0 || zwaar)) { let L = null, diep = 0, bot = "", waar = null, wat = "";
        for (const d of W.fys?.dingen ?? []) { if (d === W.fys.vast || !/stoel|fauteuil|adirondack|wrak/.test(d.soort) || d.soort === "stoelpoot") continue; if (Math.hypot(d.g.position.x - p.x, d.g.position.z - p.z) > 1.2) continue;
          const item = d.soort === "wrak" ? d.g.getObjectByName("kapotte stoel") ?? d.g : d.g; L ??= lijf.lijfVorm(w.m);
          for (const q of oppWereld(item)) { if (!L.box.containsPoint(q) || !L.binnen(q)) continue; const a = L.afstand(q); if (a.d > diep) { diep = a.d; bot = a.bot; waar = q; wat = d.soort; } } }
        if (diep > 0.03) meld("in-meubel", `${naam(w)} ${wat}`, diep, `${naam(w)} staat in ${wat === "wrak" ? "de kapotte stoel" : "een " + wat}: ${cm(diep)} cm in ${lijf.DEEL(bot)}`, waar, { bot }); }
      // voeten tegen de vloer: geen enkel beeld erdoor, en niet langer dan een halve seconde (allebei) erboven
      let laag = null;
      for (const k of ["L", "R"]) { const v = laagste(info.voet[k]); if (!v) continue; if (W.inWater(v.x, v.z) && W.opSteiger(v.x, v.z) == null) continue; const d = v.y - W.vloer(v.x, v.z); if (!laag || d < laag.d) laag = { d, v }; }
      if (!laag) return;
      const lijfVl = W.vloer(p.x, p.z), extra = { voetVloer: r2(W.vloer(laag.v.x, laag.v.z)), lijfY: r2(p.y), lijfVloer: r2(lijfVl), lijfOp: ondergrond(p.x, p.z) };
      const waarLijf = Math.abs(extra.voetVloer - lijfVl) > 0.05 ? `; de vloer onder de voet (${ondergrond(laag.v.x, laag.v.z)}) ligt ${cm(Math.abs(extra.voetVloer - lijfVl))} cm ${extra.voetVloer > lijfVl ? "hoger" : "lager"} dan onder het lijf (${extra.lijfOp})` : "";
      if (laag.d < -0.02) meld("vloer-voet", naam(w), laag.d, `${naam(w)}: voet ${cm(-laag.d)} cm door de vloer (${ondergrond(laag.v.x, laag.v.z)}, houding ${w.m.huidig}${waarLijf})`, laag.v, extra);
      s.voet.push([s.clipT, laag.d]); while (s.voet.length && s.voet[0][0] < s.clipT - 0.5) s.voet.shift();
      if (s.clipT > 0.8 && s.voet.length > 5 && s.voet.every(([, d]) => d > 0.02)) { const m_ = Math.min(...s.voet.map(([, d]) => d)); meld("vloer-voet", naam(w) + " (zweeft)", m_, `${naam(w)} zweeft ${cm(m_)} cm boven de vloer (${ondergrond(laag.v.x, laag.v.z)}, houding ${w.m.huidig}${waarLijf})`, laag.v, extra); }
      // klopt W.vloer met wat er te zien is? (alleen als de voet staat)
      if ((H.beeld % 6 === 0 || zwaar) && Math.abs(laag.d) < 0.03) { const z = zichtbaarVlak(laag.v.x, laag.v.z, 0.05, 0.05, laag.v.y + 0.3, [w.m.object, ...vasteDingen], true), d = W.vloer(laag.v.x, laag.v.z) - z.y;
        if (Math.abs(d) > 0.02) meld("vloer-zicht", `${naam(w)} op ${ondergrond(laag.v.x, laag.v.z)}`, d, `W.vloer ligt ${cm(Math.abs(d))} cm ${d < 0 ? "onder" : "boven"} wat je ziet (${z.naam}): de voet van ${naam(w)} ${d < 0 ? "zakt erin" : "zweeft erboven"}`, laag.v, { zichtbaar: z.naam }); }
  }
  function boten_(rompen) {
    // twee boten door elkaar
    for (let i = 0; i < rompen.length; i++) for (let j = i + 1; j < rompen.length; j++) { const d = indringing(rompen[i].poly, rompen[j].poly); if (d > 0.05) { const a = rompen[i].o.getWorldPosition(_v()).lerp(rompen[j].o.getWorldPosition(_v()), 0.5); meld("boten", `${rompen[i].naam} + ${rompen[j].naam}`, d, `${rompen[i].naam} en ${rompen[j].naam} liggen ${cm(d)} cm in elkaar`, a); } }
  }
  function vastControle(vast) { const zwaar = H.zwaar;
    // wat iemand vasthoudt: in de hand, niet door het lijf, drank recht
    for (const h of vast) try {
      const pts = oppWereld(h.item); if (!pts.length) continue;
      for (const k of h.handen) { const pm = h.knijp ? h.wie.m.plek(`DEF-thumb03${k}`) : palm(h.wie, k);   /* aan de bek (knijpgreep): de duim zit op de vis, de handpalm niet (2-12) */ let d = Infinity; for (const q of pts) d = Math.min(d, q.distanceTo(pm)); const sl = `${naam(h.wie)}|${h.naam}|${k}`; H.handTel ??= {}; H.handTel[sl] = d > 0.04 ? (H.handTel[sl] ?? 0) + 1 : 0; if (H.handTel[sl] >= 2) meld("in-hand", `${naam(h.wie)} ${h.naam} ${k}`, d, `${naam(h.wie)} houdt ${h.naam} vast, maar zijn ${k === "R" ? "rechter" : "linker"}handpalm zit ${cm(d)} cm ervan af`, pm); }
      if (h.drank) { const op = V(0, 1, 0).applyQuaternion(h.item.getWorldQuaternion(new T.Quaternion())), hoek = (Math.acos(Math.min(1, Math.max(-1, op.y))) * 180) / Math.PI, c = new T.Box3().setFromObject(h.item).getCenter(_v()), ope = opening(h.item), slok = ope.distanceTo(h.wie.m.plek("DEF-head")) < 0.22;   // een slok: de opening (bovenkant) bij het hoofd; eerst het midden, en dat ligt bij een fles op de lippen ± 25 cm van het hoofdbot (1-12)
        if (hoek > 20 && !slok) meld("drank-kantel", `${naam(h.wie)} ${h.naam}`, hoek, `${naam(h.wie)}: ${h.naam} in de hand kantelt ${Math.round(hoek)}° (niet tijdens een slok)`, c);
        // slok-mond (dave-drinken 2-12, Paul: "Dave drinkt nog steeds met zijn voorhoofd"): op het diepst van een slok (meer dan 55° gekanteld, de opening bij het hoofd)
        // zit de opening op de lippen: hooguit 3 cm van de mond die de waakhond zelf op het gezicht meet (mond(), niet m.lippen() van het spel). Twee beelden achter elkaar.
        const mo = hoek > 55 && slok ? mond(h.wie) : null, dm = mo ? ope.distanceTo(mo) : 0, sl = `${naam(h.wie)}|${h.naam}|mond`; H.handTel ??= {}; H.handTel[sl] = dm > 0.03 ? (H.handTel[sl] ?? 0) + 1 : 0;
        if (H.handTel[sl] >= 2) meld("slok-mond", `${naam(h.wie)} ${h.naam}`, dm, `${naam(h.wie)} drinkt uit ${h.naam}, maar de opening zit ${cm(dm)} cm van zijn mond (${cm(Math.abs(ope.y - mo.y))} cm ${ope.y > mo.y ? "erboven" : "eronder"})`, ope); }
      if (lijf && (H.beeld % 30 === 0 || zwaar)) { const L = lijf.lijfVorm(h.wie.m, { zonder: h.handen }); let diep = 0, bot = "", waar = null;
        for (const q of pts) { if (!L.box.containsPoint(q) || !L.binnen(q)) continue; const a = L.afstand(q); if (a.d > diep) { diep = a.d; bot = a.bot; waar = q; } }
        if (diep > 0.015) meld("door-lijf", `${naam(h.wie)} ${h.naam}`, diep, `${h.naam} steekt ${cm(diep)} cm in ${lijf.DEEL(bot)} van ${naam(h.wie)}`, waar, { bot }); }
    } catch (e) { logEen(`controle vasthouden ${h.naam}: ${e.message}`); }
  }
  function dieren() { const zwaar = H.zwaar;
    // dieren: pootjes tegen de vloer (elke halve seconde)
    if (H.beeld % 15 === 0 || zwaar) for (const [d, g, nm] of [...S.kippen.lijst.map((k) => [k, k.g, k === S.kippen.lijst[0] ? "haan" : "kip"]), ...(W.teckels?.lijst ?? []).map((t_) => [t_, t_.groep, "teckel"])]) {
      if (!zichtbaarObj(g) || d.vlucht || Math.abs(g.rotation.x) > 0.05) { d.waakVoet = []; continue; } const p = g.position; if (W.inWater(p.x, p.z) && W.opSteiger(p.x, p.z) == null) continue;
      let laag = null; g.traverse((m) => { if (!m.isSkinnedMesh && !m.isMesh) return; if (!zichtbaarObj(m)) return; const P = m.geometry.attributes.position, v = _v(), stap = Math.max(1, Math.floor(P.count / 300)); for (let i = 0; i < P.count; i += stap) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (!laag || v.y < laag.y) laag = v.clone(); } });
      if (!laag || (W.inWater(laag.x, laag.z) && W.opSteiger(laag.x, laag.z) == null)) continue; const dy = laag.y - W.vloer(laag.x, laag.z), nr = S.kippen.lijst.indexOf(d) >= 0 ? S.kippen.lijst.indexOf(d) : (W.teckels?.lijst ?? []).indexOf(d), id = nm;
      if (dy < -0.02) meld("vloer-dier", id, dy, `${nm} nr. ${nr} zakt ${cm(-dy)} cm door de vloer (${ondergrond(laag.x, laag.z)}, beweging ${d.nu ?? d.fase ?? "?"})`, laag);
      d.waakVoet = [...(d.waakVoet ?? []), dy].slice(-3); if (d.waakVoet.length === 3 && d.waakVoet.every((x) => x > 0.02)) meld("vloer-dier", id + " (zweeft)", Math.min(...d.waakVoet), `${nm} nr. ${nr} zweeft ${cm(Math.min(...d.waakVoet))} cm boven de vloer (${ondergrond(laag.x, laag.z)})`, laag);
    }
  }
  // pellets op de grond: de bolletjes (een InstancedMesh van bollen van 11 mm)
  let pelVorig = [];
  function dingen(vasteDingen) {
    const b = new T.Box3(), c = _v(), m = _v();
    const lijst = W.fys.dingen.filter((d) => d !== W.fys.vast && !d.nat && d.body.velocity.length() < 0.05).map((d) => [d.g, d.soort]);
    for (const dr of W.drollen ?? []) lijst.push([dr, "hoopje"]);
    if (W.spullen?.zak) lijst.push([W.spullen.zak, "zak pellets"]);
    for (const [g, nm] of lijst) { if (!zichtbaarObj(g) || vasteDingen.has(g)) continue; ligtGoed(g, nm); }
    let bol = null; scene.traverse((o) => { if (o.isInstancedMesh && o.geometry?.parameters?.radius === 0.011) bol = o; });
    if (bol) { const mt = new T.Matrix4(), q = _v(), nu = []; let slecht = 0, ergst = 0, waar = null;
      for (let i = 0; i < bol.count; i++) { bol.getMatrixAt(i, mt); q.setFromMatrixPosition(mt); nu.push(q.clone()); if (!pelVorig.some((v) => v.distanceToSquared(q) < 1e-6)) continue;   // ligt al een seconde op dezelfde plek
        if (W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) == null) continue; const d = q.y - 0.011 - W.vloer(q.x, q.z); if (Math.abs(d) > 0.02) { slecht++; if (Math.abs(d) > Math.abs(ergst)) { ergst = d; waar = q.clone(); } } }
      pelVorig = nu; if (slecht) meld("vloer-ding", "pellets", ergst, `${slecht} pellet(s) liggen niet op de vloer: tot ${cm(Math.abs(ergst))} cm ${ergst < 0 ? "eronder" : "erboven"} (${ondergrond(waar.x, waar.z)})`, waar, { aantal: slecht }); }
  }
  /** Eén keer per scenario: de vaste meubels en tafels (staan ze op de grond?). */
  function meubels() { const los = new Set(W.fys.dingen.map((d) => d.g)); for (const mb of W.domein.meubels ?? []) if (!los.has(mb.g) && zichtbaarObj(mb.g) && mb.soort !== "band") ligtGoed(mb.g, mb.soort);   // banden hangen als stootwil langs de steiger
    if (W.tafel) ligtGoed(W.tafel, "picknicktafel"); }
  /** Staat dit voorwerp op de vloer? Meet de laagste punten van het model (onderste 12 cm) elk tegen W.vloer op hun eigen plek: zo telt een helling niet mee.
   *  Een punt eronder = het zakt erdoor; alles erboven = het zweeft (tenzij er iets anders onder staat, zoals een ander krat). */
  function ligtGoed(g, nm) {
    try { const pts = [], v = _v(); g.updateMatrixWorld(true);
      g.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !zichtbaarObj(m)) return; const P = m.geometry.attributes.position, stap = Math.max(1, Math.floor(P.count / 4000)); for (let i = 0; i < P.count; i += stap) pts.push(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).clone()); });
      if (!pts.length) return; let min = Infinity; for (const q of pts) min = Math.min(min, q.y); let laag = pts.filter((q) => q.y < min + 0.12); if (laag.length > 400) laag = laag.filter((_, i) => i % Math.ceil(laag.length / 400) === 0);
      let best = null; for (const q of laag) { if (W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) == null) continue; const d = q.y - W.vloer(q.x, q.z); if (!best || d < best.d) best = { d, q }; }
      if (!best) return; const id = `${nm} @ ${lokaal(best.q).join(",")}`;
      if (best.d < -0.02) meld("vloer-ding", id, best.d, `${nm} zakt ${cm(-best.d)} cm door de vloer (${ondergrond(best.q.x, best.q.z)})`, best.q);
      else if (best.d > 0.02) { const z = zichtbaarVlak(best.q.x, best.q.z, 0.03, 0.03, best.q.y + 0.05, [g]); if (best.q.y - z.y > 0.02) meld("vloer-ding", id + " (zweeft)", best.d, `${nm} zweeft ${cm(best.q.y - z.y)} cm boven ${z.grond ? "de vloer" : z.naam} (${ondergrond(best.q.x, best.q.z)})`, best.q); }
    } catch (e) { logEen(`controle ${nm}: ${e.message}`); } }

  // ---------- losse spullen: niets blijft in de lucht hangen (1-12: Pauls bierflesje op de plek waar Paul of Dave stond, de halibut-fles) ----------
  // Elk los voorwerp (drank, de halibut-fles, de schep, de zak, alles in W.fys.dingen) dat niet in een hand zit en niet in het water drijft, staat op
  // iets: het laagste punt van het model hooguit 2 cm boven het hoogste oppervlak eronder (vloer, steiger, tafel, boot of een ander los voorwerp).
  // Langer dan 1 s erboven = "zweeft". Daarnaast "na-handeling": de speler loopt vrij rond en heeft iets in zijn hand dat hij niet meer hoort te hebben
  // (geen proost, geen schep, geen handeling, niets gedragen), langer dan 0,5 s. Bij elke melding: wie het het laatst in zijn hand had.
  function losseSpullen() {
    const l = [], gezien = new Set(), vr = W.spullen?.voeren;
    const voeg = (o, naam, extra = {}) => { if (!o || gezien.has(o)) return; gezien.add(o); l.push({ o, naam, ...extra }); };
    for (const d of W.fys.dingen) voeg(d.g, d.soort, { fys: d });
    if (vr?.delen) { voeg(vr.delen.fles, "halibut-fles", { voer: "fles" }); voeg(vr.delen.schep, "voerschep", { voer: "schep" }); }
    if (W.spullen?.zak) voeg(W.spullen.zak, "zak pellets");
    scene.traverse((o) => { const pad = o.userData?.pad; if (!pad || !/^(drank|aas|spullen)\//.test(pad) || gezien.has(o)) return;
      for (let x = o.parent; x; x = x.parent) if (gezien.has(x) || x.isBone) return;   // in een krat (zit al in de lijst) of aan een bot vast
      voeg(o, pad.replace(/^.*\/|\.glb$/g, "")); });
    return l;
  }
  const losSt = new Map();   // per voorwerp: { zweeft: sinds, hand: sinds, laatst: { wie, t } }
  function losControle() {
    const lijst = losseSpullen(), vr = W.spullen?.voeren, P = S.peppie, b = new T.Box3(), c = _v();
    const handen = []; for (const w of mensen()) if (w.g.visible && !w.extern) for (const k of ["L", "R"]) handen.push({ w, k, p: palm(w, k) });
    // wat de speler (vrij rondlopend) mag vasthebben
    const mag = new Set([W.fys.vast?.g, P.proostT > 0 ? P.eigen : null, vr?.voer?.inHand ? vr.delen?.schep : null, vr?.act ? vr.delen?.fles : null, vr?.act ? vr.delen?.schep : null].filter(Boolean));
    for (const it of lijst) {
      const o = it.o; let s = losSt.get(o); if (!s) losSt.set(o, (s = { zweeft: null, hand: null, laatst: null }));
      if (!zichtbaarObj(o)) { s.zweeft = s.hand = null; continue; }
      try {
        b.setFromObject(o); if (b.isEmpty()) continue; b.getCenter(c);
        // in een hand? (handpalm binnen 6 cm van het oppervlak)
        let wie = null; for (const h of handen) { if (b.distanceToPoint(h.p) > 0.08) continue; let d = Infinity; for (const q of oppWereld(o)) d = Math.min(d, q.distanceTo(h.p)); if (d < 0.06) { wie = h; break; } }
        if (wie) { s.laatst = { wie: naam(wie.w), t: r2(H.tijd) }; s.zweeft = null;
          if (wie.w === P && S.spel.modus === "vrij" && !it.fys && !vr?.act && !mag.has(o)) {   /* losse meubels (krat, bak) pak je met twee handen (W.fys.vast); tijdens een handeling mag de vrije hand op de rand */ s.hand ??= H.tijd; if (H.tijd - s.hand >= 0.5) meld("na-handeling", `${naam(P)} ${it.naam}`, H.tijd - s.hand, `${it.naam} hangt nog aan de ${wie.k === "R" ? "rechter" : "linker"}hand van ${naam(P)}, terwijl hij niets meer vasthoudt (geen proost, schep of handeling)`, wie.p); }
          else s.hand = null;
          continue; }
        s.hand = null;
        if (it.fys && (W.fys.vast === it.fys || it.fys.nat || it.fys.body.velocity.length() > 0.05)) { s.zweeft = null; continue; }   // gedragen, in het water, of nog in beweging
        if (W.inWater(c.x, c.z) && W.opSteiger(c.x, c.z) == null && b.min.y < 0.35) { s.zweeft = null; continue; }   // drijft (of zinkt) in de rivier
        // het laagste punt van het model, en het hoogste oppervlak daaronder (over een kleine voetafdruk, met de andere losse spullen erbij)
        // Een breed voorwerp (de bak, een stoel) staat op zijn hele onderkant: het mag met een rand over de steiger hangen. Daarom niet alleen het
        // allerlaagste punt, maar tot 8 punten van de onderkant (binnen 1 cm van de laagste); het best gedragen punt telt (lokaal 1-12: de bak op de
        // rand van de steiger werd "zweeft boven water" omdat zijn laagste hoekpunt net over de rand lag).
        const pts = oppWereld(o); let minY = Infinity; for (const p of pts) minY = Math.min(minY, p.y);
        let bodem = pts.filter((p) => p.y < minY + 0.01); if (!bodem.length) bodem = [V(c.x, b.min.y, c.z)]; if (bodem.length > 8) bodem = Array.from({ length: 8 }, (_, i) => bodem[Math.floor((i * bodem.length) / 8)]);
        const rx = Math.min(0.06, (b.max.x - b.min.x) * 0.3), rz = Math.min(0.06, (b.max.z - b.min.z) * 0.3), anderen = lijst.filter((x) => x.o !== o && zichtbaarObj(x.o)).map((x) => x.o);
        const steun = (q) => { const z = zichtbaarVlak(q.x, q.z, rx, rz, q.y + 0.05, [o]); let onder = z.y, nm = z.grond ? ondergrond(q.x, q.z) : z.naam;
          const vl = W.vloer(q.x, q.z); if (!(W.inWater(q.x, q.z) && W.opSteiger(q.x, q.z) == null) && vl > onder) { onder = vl; nm = ondergrond(q.x, q.z); }
          if (q.y - onder > 0.02) {   // misschien staat het op een ander los voorwerp
            ray.set(V(q.x, q.y + 0.05, q.z), down()); ray.far = q.y - onder + 0.1;
            const raak = ray.intersectObjects(anderen, true).find((h) => h.object.isMesh && zichtbaarObj(h.object)); if (raak && raak.point.y > onder) { onder = raak.point.y; nm = mooiNaam(raak.object); } }
          return { q, gat: q.y - onder, nm }; };
        let best = null; for (const q of bodem) { const s_ = steun(q); if (!best || s_.gat < best.gat) best = s_; if (best.gat <= 0.02) break; }
        const { q, nm } = best, gat = best.gat;
        if (gat > 0.02) { s.zweeft ??= H.tijd; if (H.tijd - s.zweeft >= 1.0) { const wie_ = s.laatst ? `het laatst in de hand van ${s.laatst.wie} (op ${s.laatst.t} s)` : "niemand had het in de hand";
            meld("zweeft", `${it.naam}${s.laatst ? ` (${s.laatst.wie})` : ""}`, gat, `${it.naam} zweeft ${cm(gat)} cm boven ${nm} (al ${(H.tijd - s.zweeft).toFixed(1)} s); ${wie_}`, q, { onder: nm, laatst: s.laatst }); } }
        else s.zweeft = null;
      } catch (e) { logEen(`controle los ${it.naam}: ${e.message}`); }
    }
  }

  // ---------- het spel spelen: beelden, lopen, knoppen ----------
  let dt = 1 / 30, doel = null;
  H.zetDt = (d) => { dt = d; };
  /** Eén beeld: invoer zetten, het spel één stap laten doen, alles nameten. */
  function beeld(zwaar = false) {
    if (doel) stuurDoel();
    H.nu += dt * 1000; const l = H.wacht; H.wacht = [];
    // een fout in de beeldlus: in een echte browser staat het spel dan stil (requestAnimationFrame(lus) staat aan het eind van lus); hier ook
    const t0 = echtNu(); for (const cb of l) { try { cb(H.nu); } catch (e) { H.paginafout(e); } } H.klok.spel += echtNu() - t0;
    if (!H.wacht.length && !H.stil) { H.stil = true; H.notitie("het spel staat stil: de beeldlus vraagt geen nieuw beeld meer aan"); }
    H.beeld++; H.tijd += dt; H.naStap?.(); scene.updateMatrixWorld();   // naStap: alleen voor de zelftest (een oude fout nabootsen)
    try { const t1 = echtNu(); controle(dt, zwaar); H.klok.controle += echtNu() - t1; } catch (e) { logEen(`controle: ${e.message} (${(e.stack ?? "").split("\n")[1]?.trim()})`); }
  }
  function stuurDoel() { const I = S.invoer, c = S.cam.yaw;
    if (doel.soort === "loop") { const p = S.loop.pos, dx = doel.p.x - p.x, dz = doel.p.z - p.z, l = Math.hypot(dx, dz); if (l < doel.r) { I.x = I.y = 0; I.ren = false; doel.klaar = true; return; }
      const ux = dx / l, uz = dz / l, k = Math.min(1, l / 0.6 + 0.3); I.y = -(ux * Math.sin(c) + uz * Math.cos(c)) * k; I.x = (ux * Math.cos(c) - uz * Math.sin(c)) * k; I.ren = !!doel.ren; }
    else if (doel.soort === "vaar") { const b = S.belly, dx = doel.p.x - b.pos.x, dz = doel.p.z - b.pos.z, l = Math.hypot(dx, dz); if (l < doel.r) { I.x = I.y = 0; doel.klaar = true; return; }
      let a = Math.atan2(dx, dz) - b.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); I.x = Math.max(-1, Math.min(1, -a * 2)); I.y = Math.abs(a) > 1.2 ? 0.25 : doel.gas ?? 1; } }
  const pauze = () => new Promise((r) => setTimeout(r, 0));
  /** Laat het spel sec seconden lopen. */
  const stilTest = () => { if (H.stil) throw new Error("het spel staat stil (fout in de beeldlus)"); };
  const wacht = async (sec) => { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { stilTest(); beeld(i === n - 1); if (i % 60 === 59) await pauze(); } };
  /** Loop tot f() waar is (of max seconden). Geeft true als het lukte. */
  const tot = async (f, max = 30) => { const n = Math.round(max / dt); for (let i = 0; i < n; i++) { if (f()) return true; stilTest(); beeld(); if (i % 60 === 59) await pauze(); } return f(); };
  /** Een looproute om alles heen waar je niet mag komen, met de regels van het spel zelf (stapLopen: steiger of land, niet in een gebouw,
   *  niet tegen een meubel of iemand aan). Raster van 25 cm, A*, daarna rechtgetrokken. Geeft een lijst wereldpunten (zonder het begin). */
  function route(van, naar) {
    const G = 0.25, mag = (x, z) => (W.opSteiger(x, z) !== null || W.oever(x, z) < 0.4) && !W.inHuis(x, z) && !W.botst?.(x, z);
    const x0 = Math.min(van.x, naar.x) - 14, z0 = Math.min(van.z, naar.z) - 14, nx = Math.ceil((Math.max(van.x, naar.x) + 14 - x0) / G), nz = Math.ceil((Math.max(van.z, naar.z) + 14 - z0) / G);
    const cel = (x, z) => [Math.round((x - x0) / G), Math.round((z - z0) / G)], wx = (i) => x0 + i * G, wz = (j) => z0 + j * G, k = (i, j) => j * nx + i;
    const vrij = new Map(), ok = (i, j) => { const q = k(i, j); let v = vrij.get(q); if (v === undefined) { v = i >= 0 && j >= 0 && i < nx && j < nz && mag(wx(i), wz(j)); vrij.set(q, v); } return v; };
    const [si, sj] = cel(van.x, van.z); let [di, dj] = cel(naar.x, naar.z);
    if (!ok(di, dj)) { let best = null; for (let r = 1; r < 12 && !best; r++) for (let a = -r; a <= r; a++) for (const [i, j] of [[di + a, dj - r], [di + a, dj + r], [di - r, dj + a], [di + r, dj + a]]) if (ok(i, j) && (!best || Math.hypot(i - di, j - dj) < best[2])) best = [i, j, Math.hypot(i - di, j - dj)]; if (best) [di, dj] = best; }
    const hoop = [], erin = (e) => { hoop.push(e); let i = hoop.length - 1; while (i > 0) { const o = (i - 1) >> 1; if (hoop[o][0] <= hoop[i][0]) break; [hoop[o], hoop[i]] = [hoop[i], hoop[o]]; i = o; } },
      eruit = () => { const top = hoop[0], last = hoop.pop(); if (hoop.length) { hoop[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < hoop.length && hoop[a][0] < hoop[m][0]) m = a; if (b < hoop.length && hoop[b][0] < hoop[m][0]) m = b; if (m === i) break; [hoop[m], hoop[i]] = [hoop[i], hoop[m]]; i = m; } } return top; };
    const g = new Map([[k(si, sj), 0]]), van_ = new Map(), dicht = new Set(); erin([Math.hypot(di - si, dj - sj), si, sj]); let n = 0, gevonden = false;
    while (hoop.length && n++ < 40000) { const [, i, j] = eruit(), q = k(i, j); if (dicht.has(q)) continue; dicht.add(q); if (i === di && j === dj) { gevonden = true; break; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ii = i + a, jj = j + b, qq = k(ii, jj); if (dicht.has(qq) || !ok(ii, jj) || (a && b && (!ok(i + a, j) || !ok(i, j + b)))) continue;
        const ng = g.get(q) + Math.hypot(a, b); if (ng < (g.get(qq) ?? Infinity)) { g.set(qq, ng); van_.set(qq, q); erin([ng + Math.hypot(di - ii, dj - jj), ii, jj]); } } }
    if (!gevonden) return [naar];
    const cellen = []; for (let q = k(di, dj); q !== undefined; q = van_.get(q)) cellen.unshift([q % nx, Math.floor(q / nx)]);
    const zicht = (a, b) => { const st = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let s = 0; s <= st; s++) { const f = s / Math.max(1, st); if (!ok(Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f))) return false; } return true; };
    const punten = []; let a = cellen[0]; for (let i = 1; i < cellen.length; i++) if (i === cellen.length - 1 || !zicht(a, cellen[i + 1])) { punten.push(V(wx(cellen[i][0]), 0, wz(cellen[i][1]))); a = cellen[i]; }
    if (punten.length) punten[punten.length - 1] = V(naar.x, 0, naar.z); return punten.length ? punten : [V(naar.x, 0, naar.z)];
  }
  const loopNaar = async (p, { ren = false, r = 0.35, max = 40, wat = "" } = {}) => {
    let rt = route(S.loop.pos, p), i = 0, beste = Infinity, sinds = 0, plan = 0, ok = false; const n = Math.round(max / dt);
    for (let s = 0; s < n; s++) {
      const q = rt[i], last = i >= rt.length - 1, d = Math.hypot(q.x - S.loop.pos.x, q.z - S.loop.pos.z), dEind = Math.hypot(p.x - S.loop.pos.x, p.z - S.loop.pos.z);
      if (dEind < r) { ok = true; break; } if (!last && d < 0.3) { i++; beste = Infinity; sinds = 0; continue; }
      if (d < beste - 0.05) { beste = d; sinds = 0; } else if ((sinds += dt) > 1.5) { if (plan++ >= 4) break; rt = route(S.loop.pos, p); i = 0; beste = Infinity; sinds = 0; }
      doel = { soort: "loop", p: q, r: last ? r : 0.01, ren }; stilTest(); beeld(); if (s % 60 === 59) await pauze();
    }
    doel = null; const I = S.invoer; I.x = I.y = 0; I.ren = false; beeld();
    if (!ok) H.notitie(`kwam niet aan bij ${wat || lokaal(p).join(", ")} (staat op ${lokaal(S.loop.pos).join(", ")}, nog ${Math.hypot(p.x - S.loop.pos.x, p.z - S.loop.pos.z).toFixed(1)} m)`); return ok; };
  const vaarNaar = async (p, { r = 1.5, max = 40, gas = 1, wat = "" } = {}) => { doel = { soort: "vaar", p, r, gas }; const ok = await tot(() => doel.klaar, max); doel = null; const I = S.invoer; I.x = I.y = 0; beeld();
    if (!ok) H.notitie(`voer niet tot bij ${wat || lokaal(p).join(", ")}`); return ok; };
  const knopTekst = (k) => { const e = document.querySelector(k === "A" ? "#knopA" : "#knopB"); return e && !e.hidden ? (e.dataset.t ?? e.textContent).trim() : null;   /* knoppen hebben een icoon; de actie staat in data-t (30-11) */ };
  /** Druk op knop A of B (één tik), als hij de verwachte tekst heeft. */
  const knop = async (k, verwacht = null) => { beeld(); const tk = knopTekst(k); if (verwacht && tk !== verwacht) { H.notitie(`knop ${k} zegt "${tk ?? "(geen knop)"}" in plaats van "${verwacht}"`); return false; } S.invoer[k + "tik"] = true; beeld(); return true; };
  const L = (lx, lz) => { const p = W.domein.wereld(lx, 0, lz); p.y = 0; return p; };

  // ---------- scenario's draaien ----------
  H.hulp = () => ({ S, W, T, V, beeld, wacht, tot, loopNaar, knop, zichtbaar, laagste, billen, huidInfo, meld, lijf: () => lijf, opp, boten, rompWereld, vastgehouden, oppWereld, palm, lokaal, ondergrond, foto,
    /** Onderzoek: teken één beeld met camera cam (alleen voor --eval) en bewaar het als naam.png in de uitvoermap. */
    teken: (cam, naam_, scherp = 2) => { const tf = echtNu(), pr = S.renderer.getPixelRatio(); tekenAan = true; try { S.renderer.setPixelRatio(scherp); renderEcht(scene, cam); H.fotos.push({ naam: naam_, url: S.renderer.domElement.toDataURL("image/png") }); } finally { tekenAan = false; S.renderer.setPixelRatio(pr); H.klok.fotos += echtNu() - tf; } } });
  H.scenarios = {};
  H.speel = async (naam_, opties = {}) => {
    const sc = H.scenarios[naam_]; if (!sc) throw new Error("onbekend scenario: " + naam_);
    H.scenario = naam_; H.tijd = 0; H.klok = { spel: 0, controle: 0, fotos: 0 }; H.fotoTel = {}; H.gefoto = new Set(opties.gefoto ?? []); H.zaai(sc.zaad ?? 1); dt = opties.snel ? 1 / 20 : 1 / 30; st.clear(); losSt.clear(); pelVorig = []; kandBeeld = -999; botenBeeld = -999;
    for (const k of ["x", "y"]) S.invoer[k] = 0; S.invoer.ren = false; S.invoer.toets = {};
    S.kiesSpeler(sc.speler ?? "paul"); S.start("vrij"); beeld(true); meubels();
    const e0 = Date.now(); let fout = null;
    try { await sc.doe({ S, W, T, V, L, wacht, tot, loopNaar, vaarNaar, knop, knopTekst, notitie: H.notitie, moment: () => beeld(true), snel: !!opties.snel, lokaal }); } catch (e) { fout = e.message; H.notitie("scenario afgebroken: " + e.message); }
    if (!H.stil) beeld(true);
    return { naam: naam_, spelTijd: r2(H.tijd), echt: (Date.now() - e0) / 1000, beelden: H.beeld, fout, klok: Object.fromEntries(Object.entries(H.klok).map(([a, b]) => [a, Math.round(b / 100) / 10])) };
  };
  /** Wat er sinds de vorige keer is gevonden (de foto's gaan apart mee en worden daarna vergeten). */
  H.oogst = () => { const f = [...H.fouten.values()], n = H.notities.slice(), fo = H.fotos.slice(), lg = H.log.slice(); H.fotos.length = 0; H.notities.length = 0; H.log.length = 0; return { fouten: f, notities: n, fotos: fo, log: lg, paginafouten: H.paginafouten.slice(), stil: !!H.stil }; };
})();
