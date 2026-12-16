// Het sonarbeeld van de livescope op de grafische kaart (WebGL2), op volle schermresolutie: scherp en snel op de iPhone.
// Drie stappen per beeld:
//   1. echo: per pixel het water, de bodem en wat eronder zit (een shader), daarna elke echo (vis, school, plant, tak, aas, wolk)
//      als een rafelig vlekje (instanced quads, optellend). Een meerval is een kikkervisje naar het gemiddelde van Bobs opnames (stompe kop
//      met een kleine felle kern, lange staart die meeslaat; /root/wt/livescope-analyse.md); andere vissen alleen een vage vlek (Bob 16-12);
//      de wolken van een aanbeet en een dril wazig of korrelig.
//   2. sporen: het nieuwe beeld of het oude (iets uitgedoofd), wat het felst is (Sporen in het menu: hoe lang een echo nagloeit).
//   3. kleur: versterking, kleurversterking (contrast), het palet, bodem vullen (bruin), buiten de bundel zwart.
// De bundel van de LVS34 (135° voor-achter, 20° opzij) zit in de kaart (src/livescope.js) en in hoe sterk en breed een echo is.

const VS_VLAK = `#version 300 es
in vec2 aPos; out vec2 vUv; void main() { vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }`;

const RUIS = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vruis(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }`;

// stap 1a: het water, de bodem en eronder (per pixel)
const FS_ACHTER = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 o;
uniform vec4 uRect; uniform int uStand; uniform float uWig, uT, uRuis, uGhost, uTvg, uZenden, uBereik, uSpik;
uniform sampler2D uBodem; uniform vec2 uBodemAB; uniform sampler2D uBodem2; uniform vec4 uB2;
${RUIS}
float bodem1(float v) { float n = float(textureSize(uBodem, 0).x), u = clamp((v - uBodemAB.x) / (uBodemAB.y - uBodemAB.x), 0.0, 1.0) * (n - 1.0), i = floor(u);
  return mix(texelFetch(uBodem, ivec2(int(i), 0), 0).r, texelFetch(uBodem, ivec2(int(min(i + 1.0, n - 1.0)), 0), 0).r, u - i); }
float bodem2(vec2 w) { vec2 n = vec2(textureSize(uBodem2, 0)), u = clamp((w - uB2.xz) / (uB2.yw - uB2.xz), 0.0, 1.0) * (n - 1.0), i = floor(u), f = u - i; ivec2 a = ivec2(i), b = ivec2(min(i + 1.0, n - 1.0));
  return mix(mix(texelFetch(uBodem2, a, 0).r, texelFetch(uBodem2, ivec2(b.x, a.y), 0).r, f.x), mix(texelFetch(uBodem2, ivec2(a.x, b.y), 0).r, texelFetch(uBodem2, b, 0).r, f.x), f.y); }
void main() {
  vec2 w = vec2(mix(uRect.x, uRect.y, vUv.x), mix(uRect.z, uRect.w, vUv.y));
  float t = uT, ruisF = 1.0 - uRuis * 0.22, tvg = uTvg;
  float korrel = hash(floor(gl_FragCoord.xy * 0.5) + vec2(floor(t * 10.0) * 7.3, -floor(t * 10.0) * 3.1));
  if (uStand == 2) { // Perspectief: van boven; x = opzij, y = vooruit. De bundel ligt plat (135°) en kijkt schuin omlaag (20°): de bodem licht op waar hij in de bundel komt
    float r = length(w), a = atan(w.x, w.y);
    if (w.y < 0.0 || abs(a) > 1.1781 || r > uBereik) { o = vec4(0.0, 0.0, 1.0, 1.0); return; }
    float s = 0.015 + korrel * 0.03 * ruisF;
    if (uZenden > 0.5) { float b = bodem2(w), raak = smoothstep(b - 0.6, b + 0.4, r * 0.53) * smoothstep(-0.2, 0.6, b - r * 0.14 + 1.0);
      vec2 gr = vec2(bodem2(w + vec2(0.4, 0.0)) - bodem2(w - vec2(0.4, 0.0)), bodem2(w + vec2(0.0, 0.4)) - bodem2(w - vec2(0.0, 0.4)));
      float helling = clamp(0.6 - dot(gr, normalize(w + 1e-4)) * 0.9, 0.2, 1.4);
      float tex = 0.45 * vruis(w * 2.3) + 0.35 * vruis(w * 7.0 + 3.1) + 0.3 * korrel;
      s += raak * tex * helling * (1.0 - r / (uBereik * 1.6)) * 1.45; }
    o = vec4(s, 0.0, 0.0, 1.0); return; }
  float v = w.x, d = w.y;
  bool buiten = d < 0.0 || (uStand == 0 ? (v < 0.0 && d < -v * uWig) : abs(v) > d * 2.4142);
  if (buiten) { o = vec4(0.0, 0.0, 1.0, 1.0); return; }
  if (uZenden < 0.5) { o = vec4(0.0); return; }
  float b = bodem1(v), I = v * 16.0, J = d * 18.0, s = 0.012 + korrel * 0.018 * ruisF, onder = 0.0, BAND = 1.1 + (vruis(vec2(v * 0.9, 2.0)) - 0.5) * 0.5;
  float grof = hash(floor(gl_FragCoord.xy * 0.28) + vec2(floor(t * 10.0) * 3.7, 1.0));
  if (d < b - 0.15) {
    // het water: effen met een fijne korrel, af en toe een spikkel; vlak boven de bodem staande spikkels; bij de transducer de waaier
    float r = length(vec2(v, d * 0.9));
    if (d > b - 0.7) { float hr = hash(vec2(floor(I * 0.7), 91.0)); if (hr > 0.9) s += (0.2 + (hr - 0.82) * 2.0) * (1.0 - (b - d) / 0.7) * (0.6 + korrel * 0.4); }
    if (korrel > 0.9985 && uRuis < 2.0) s += 0.16;
    // losse vage spikkels door het hele water (kleine visjes en ruis): op Bobs opnames overdag 0,03 en 's nachts 0,44 per m², ± 40 cm² elk,
    // lichtblauw (0,3–0,42). Per cel van 0,6 × 0,6 m een kans; elke spikkel schiet wat heen en weer en verdwijnt na ± 1,5 s weer.
    { vec2 cw = vec2(v, d) / 0.6, ci = floor(cw); float h = hash(ci + 17.0), ft = floor(uT * 0.65 + h * 7.0);
      if (hash(ci + ft * 3.1) < uSpik * 0.36) { vec2 c = vec2(hash(ci + ft), hash(ci - ft + 5.0)) * 0.7 + 0.15 + 0.08 * vec2(sin(uT * 3.0 + h * 40.0), cos(uT * 2.3 + h * 20.0));
        float r = length((cw - ci - c) * 0.6 * vec2(0.75, 1.3)); s += smoothstep(0.042, 0.012, r) * (0.33 + 0.14 * hash(ci + ft + 9.0)) * (1.0 - uRuis * 0.08); } }
    s += (vruis(vec2(I * 0.08 + t * 0.1, J * 0.1)) - 0.5) * 0.04 * ruisF;
    float a = atan(d, v);
    if (r < 2.2 && (uStand == 1 || v > -0.15)) { float ai = floor(a * 90.0 + 0.5), st = hash(vec2(ai, floor(r * 7.0 + hash(vec2(ai, 5.0)) * 7.0) + floor(t * 2.5)));
      if (st > 0.8 && (uStand == 1 || a < 1.45)) s += ((0.32 + korrel * 0.15) * pow(1.0 - r / 2.2, 0.8) + 0.06) * (1.0 - tvg * 0.25); }
    // vlak onder het oppervlak: golfjes en luchtbelletjes (TVG dempt ze)
    if (d < 1.4) s += smoothstep(0.55, 0.9, vruis(vec2(I * 0.25 + t * 0.6, J * 0.6))) * 0.22 * (1.0 - d / 1.4) * (1.0 - tvg / 3.0);
  } else if (d < b + BAND) {
    // de bodem: een dikke kern met lichtere, rafelige randen en schuine strepen
    float x_ = (d - b + 0.15) / (BAND + 0.15), kern = pow(sin(min(1.0, x_ * 1.15) * 3.14159), 1.3);
    float streep = vruis(vec2((I * 0.9 - J * 1.6) * 0.09, (I * 0.3 + J * 0.9) * 0.6)) * 0.6 + vruis(vec2(I * 0.05 + 7.0, J * 0.12)) * 0.4;
    float fijn = vruis(vec2((I * 1.4 - J * 2.2) * 0.25, (I + J) * 0.9)), fijner = vruis(vec2((I * 3.1 - J * 4.4) * 0.35, (I + J) * 2.2));
    float dikte = (0.65 + vruis(vec2(I * 0.018 + 3.0, 1.7)) * 0.55) * (1.0 - abs(v) / 50.0);
    float vlek = vruis(vec2(I * 0.11 + 5.0, J * 0.3)) * 0.6 + vruis(vec2(I * 0.32, J * 0.7)) * 0.4;   // grote rode vlekken in de kern (Bobs opname)
    s = 0.42 + kern * (0.64 + (vlek - 0.45) * 0.6) * dikte + (streep - 0.5) * 0.38 + (fijn - 0.5) * 0.12 + (fijner - 0.5) * 0.04 + (grof - 0.5) * 0.04 - (1.0 - kern) * 0.17;
    if (x_ < 0.12) s *= smoothstep(-0.05, 0.12, x_ + (fijner - 0.5) * 0.12);
    s = mix(s, 0.05 + grof * 0.04, smoothstep(0.66, 1.0, x_ + (streep - 0.5) * 0.5));   // de onderkant loopt rafelig uit
  } else {
    // onder de bodem: donker met schuine vegen, en "spoken" (schuine strepen) door de harde bodem; Ghost afwijzen dempt ze
    float veeg = vruis(vec2((I * 0.35 + J * 0.15) * 0.12, (J * 0.35 - I * 0.12) * 0.05)) * vruis(vec2(I * 0.6 - J * 0.3, J * 0.25)), diep = d - b - BAND; onder = 1.0;
    float sleep = smoothstep(0.45, 0.85, vruis(vec2(I * 0.1, J * 0.3))) * exp(-diep / 1.6) * smoothstep(0.0, 0.5, diep) * 0.42;   // vlak onder de bodem: lichte wolken (de bodem "loopt uit")
    float g1 = smoothstep(0.6, 0.85, vruis(vec2((v * 0.8 + d * 0.9) * 0.45, 3.0))), g2 = smoothstep(0.62, 0.88, vruis(vec2((v * 0.8 - d * 0.9) * 0.45, 9.0)));
    float spook = max(g1, g2) * (0.55 + 0.45 * vruis(vec2(I * 0.7, J * 0.3))) * 0.42 * exp(-diep / 5.0) * smoothstep(0.0, 0.4, diep);
    s = 0.03 + sleep + (max(0.0, veeg - 0.3) * 1.3 * smoothstep(0.0, 0.4, diep) * max(0.25, 1.0 - diep / 4.0) + spook) * (1.0 - uGhost * 0.25) + grof * 0.04;
  }
  o = vec4(s, onder, 0.0, 1.0);
}`;

// stap 1b: de echo's (een vlakje per echo, optellend)
const VS_ECHO = `#version 300 es
in vec2 aPos; in vec4 aA; in vec4 aB; in vec4 aC;
uniform vec4 uRect;
out vec2 vL; flat out vec4 vB; flat out vec4 vC;
void main() { float ca = cos(aB.x), sa = sin(aB.x); vec2 c = aPos;
  vec2 w = aA.xy + vec2(ca * c.x * aA.z - sa * c.y * aA.w, sa * c.x * aA.z + ca * c.y * aA.w);
  vec2 uv = vec2((w.x - uRect.x) / (uRect.y - uRect.x), (w.y - uRect.z) / (uRect.w - uRect.z));
  gl_Position = vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0); vL = c; vB = aB; vC = aC; }`;
const FS_ECHO = `#version 300 es
precision highp float;
in vec2 vL; flat in vec4 vB; flat in vec4 vC; out vec4 o;
uniform float uT;
${RUIS}
void main() {
  int soort = int(vB.y + 0.5); float sterk = vB.z, zaad = vB.w, buig = vC.x, t = uT, ping = floor(t * 10.0);
  vec2 p = vL * 1.35; if (vC.y < 0.0) p.x = -p.x; // de kop naar +x; de vis loopt van p.x = -1 (staart) tot +1 (neus)
  float rafel = 1.0, dicht;
  // de rand golft mee met de tijd (op Bobs opname verandert de vorm per 0,3 s: oppervlak ± 15–25 %), en per ping een beetje
  float n = vruis(p * vec2(4.0, 2.6) + zaad * 17.0 + vec2(t * 2.6, t * 1.7)), nf = vruis(p * vec2(9.0, 6.0) + zaad * 5.0 + ping * vec2(3.7, 1.3));
  if (soort == 1) { // meerval, naar het gemiddelde van 203 echo's uit ref/livescope-echt.mp4 (/root/wt/livescope-analyse.md): een stompe kop met een kleine
    // felle kern op 25–35 % van de neus, het dikst op 30–40 % van voren, daarachter een lange staart (geel-groen-cyaan) die dunner en zwakker wordt
    float u = p.x;
    float sy = p.y - buig * pow(max(0.0, 0.2 - u), 2.0) * 0.2 - sin(t * 2.4 + zaad * 9.0 + u * 2.2) * 0.07 * max(0.0, -u);
    float w = u > 0.32 ? sqrt(max(0.0, 1.0 - pow((u - 0.32) / 0.7, 2.0))) : mix(1.0, 0.36, smoothstep(0.32, -1.0, u));
    float vorm = (1.0 - abs(sy) / max(0.05, w)) * smoothstep(-1.12, -0.88, u) * (0.8 + 0.2 * smoothstep(-1.0, 0.0, u));
    float n3 = vruis(p * vec2(15.0, 9.0) + zaad * 11.0 + ping * vec2(1.7, 2.9));   // fijne rafels per ping (op de opname: omtrek 1,16 × een gladde ellips)
    float e = vorm + (n - 0.5) * 0.75 + (nf - 0.5) * 0.5 + (n3 - 0.5) * 0.95;
    // de kern valt soms in twee, drie vlekken uiteen; hoe fel hij is, wisselt per 0,3 s (oppervlak ± 15–25 % op de opname)
    float binnen = vruis(p * vec2(3.4, 2.2) + zaad * 3.0 + vec2(t * 1.8, -t * 1.2)), kernU = exp(-pow((u - 0.38) / 0.26, 2.0)) * (0.55 + 0.6 * binnen);
    float niveau = min(0.92, 0.44 + 0.1 * smoothstep(-0.9, 0.3, u) + 0.38 * kernU * smoothstep(0.15, 0.6, e) + 0.06 * (nf - 0.5));
    // de aanbeet: hij slaat om zich heen, een dikke, ronde, felle vlek
    if (vC.z > 0.0) { float r = 1.0 - length(p / vec2(0.85, 0.95)) + (n - 0.5) * 0.5; e = mix(e, r * 1.3, vC.z); niveau = mix(niveau, 0.62 + 0.4 * smoothstep(0.1, 0.6, r) * binnen, vC.z); }
    float rand = 1.0 - smoothstep(0.75, 1.0, max(abs(vL.x), abs(vL.y))), dek = smoothstep(0.0, 0.12, e), gloed = exp(-max(0.0, -e) * 6.0) * 0.26 * rand;
    o = vec4((dek * niveau + gloed * (1.0 - dek)) * sterk * rand, 0.0, 0.0, 0.0); return;
  } else if (soort == 5) { // een wolk: na de aanbeet wazig met streepjes naar beneden (vC.w = 0), boven bij de dril korrelig (vC.w = korrels per eenheid)
    vec2 q = p * vec2(1.0, vC.z), r1 = mat2(0.8, -0.6, 0.6, 0.8) * q, r2 = mat2(0.6, 0.8, -0.8, 0.6) * q;   // vC.z = hoogte/breedte: ronde korrels
    float vorm = 1.0 - length(p) + (vruis(r1 * 1.7 + zaad) * 0.6 + vruis(r2 * 3.1 + zaad * 2.0 + t * 0.15) * 0.4 - 0.5) * 1.1;
    float dek = smoothstep(-0.05, 0.55, vorm);
    if (vC.w > 0.5) { // korrelig: losse, ronde korrels (op de opname 30–80 % gevuld), die langzaam rondwiegen
      vec2 g = r1 * vC.w, i = floor(g), f = fract(g); float sp = 0.0;
      for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 c = vec2(float(a), float(b)), h = vec2(hash(i + c + zaad), hash(i + c + zaad + 3.1)), off = h + 0.22 * sin(t * 0.7 + 6.28 * h.yx);
        vec2 dd = (c + off - f) * vec2(0.8, 1.25); sp += smoothstep(0.62, 0.1, length(dd) + (vruis(g * 3.0 + h * 9.0) - 0.5) * 0.35) * step(0.15, hash(i + c + 7.7)) * (0.45 + 0.55 * h.x); }
      o = vec4(smoothstep(0.0, 0.35, vorm) * (0.18 + min(1.0, sp) * 0.5) * sterk, 0.0, 0.0, 0.0); }
    else { float streep = vruis(vec2(p.x * 7.0 + zaad, p.y * 0.9 - t * 0.15)), korrel = hash(floor(gl_FragCoord.xy * 0.5) + vec2(ping * 7.0, zaad)), fijn = vruis(r1 * 9.0 + zaad + vec2(0.0, t * 0.4));
      o = vec4(dek * (0.5 + 0.18 * streep + 0.25 * fijn + 0.3 * (korrel - 0.5)) * sterk * 0.9, 0.0, 0.0, 0.0); }
    return;
  } else if (soort == 3) { dicht = 1.0 - length(p); rafel = 0.35; } // stip: visje, school, plant, aas
  else if (soort == 4) { dicht = (1.0 - abs(p.y) / 0.6) * smoothstep(1.4, 1.0, abs(p.x)); rafel = 0.6; } // tak: een harde, dunne lijn
  else { // andere vis: op de livescope een vage spoel, het dikst in het midden (ref/livescope-muur.mp4, ref/livescope-meerval-aanbeet.mp4)
    float w = sqrt(max(0.0, 1.0 - p.x * p.x)); dicht = (1.0 - abs(p.y) / max(0.05, w)) * smoothstep(1.05, 0.6, abs(p.x)) * 0.85 + 0.15 * (1.0 - length(p));
  }
  float n3 = vruis(p * vec2(15.0, 9.0) + zaad * 11.0 + ping * vec2(1.7, 2.9));
  float e = dicht + (n - 0.5) * 0.6 * rafel + (nf - 0.5) * 0.3 * rafel + (n3 - 0.5) * 0.75 * rafel;
  // de kern (rood) met vlekken, een rafelige rand (geel-groen) en een zachte gloed (lichtblauw) die naar de rand van het vlakje uitdooft
  float rand = 1.0 - smoothstep(0.75, 1.0, max(abs(vL.x), abs(vL.y))), kern = smoothstep(0.0, 0.5, e), gloed = exp(-max(0.0, -e) * 5.0) * 0.3 * rand;
  float vlek = 1.0;
  o = vec4((kern * 0.95 * vlek + gloed * (1.0 - kern)) * sterk * (0.88 + 0.24 * nf) * rand, 0.0, 0.0, 0.0);
}`;

// stap 2: sporen (nagloeien)
const FS_SPOOR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uE, uOud; uniform float uDoof;
void main() { vec4 e = texture(uE, vec2(vUv.x, 1.0 - vUv.y)); float oud = texture(uOud, vec2(vUv.x, 1.0 - vUv.y)).r * uDoof; o = vec4(max(e.r, oud), e.g, e.b, 1.0); }`;
// stap 3: kleur
const FS_KLEUR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uS, uPal; uniform float uVersterk, uCg, uSchema, uSchemas, uVullen, uNacht;
void main() { vec4 e = texture(uS, vec2(vUv.x, 1.0 - vUv.y));
  if (e.b > 0.5) { o = vec4(vec3(6.0 / 255.0), 1.0); return; }   // buiten de bundel: zwart
  float s = e.r; if (s > 0.08) s *= uVersterk; s = clamp(0.04 + (s - 0.04) * uCg, 0.0, 1.0);
  vec3 c = texture(uPal, vec2(s * 255.0 / 256.0 + 0.5 / 256.0, (uSchema + 0.5) / uSchemas)).rgb;
  // 's nachts (Bobs nachtopname, 21:42): het water is donker marineblauw (RGB 2, 1, 70 tot 6, 15, 190), de echo's houden hun kleur
  if (uNacht > 0.0 && uSchema < 0.5) c = mix(c, mix(vec3(2.0, 1.0, 62.0) / 255.0, c, smoothstep(0.0, 0.16, s)), uNacht);
  if (uVullen > 0.5 && e.g > 0.5) c = mix(vec3(70.0, 42.0, 18.0) / 255.0, vec3(160.0, 97.0, 43.0) / 255.0, s);   // Bodem vullen: bruin
  o = vec4(c, 1.0); }`;

export const VELDEN = 12;   // getallen per echo: cx, cy, hx, hy | hoek, soort, sterkte, zaad | buig, kop, schud (meerval) of 0, korrels (wolk) of 0

export class EchoGL {
  constructor(paletten) { const c = (this.c = document.createElement("canvas")); c.width = c.height = 4;
    const gl = (this.gl = c.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" }));
    if (!gl) throw new Error("geen WebGL2");
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
      gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pAchter = prog(VS_VLAK, FS_ACHTER); this.pEcho = prog(VS_ECHO, FS_ECHO); this.pSpoor = prog(VS_VLAK, FS_SPOOR); this.pKleur = prog(VS_VLAK, FS_KLEUR);
    // het vlak (twee driehoeken) voor de volle-schermstappen en als hoeken van elk echovlakje
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vaoE = gl.createVertexArray(); gl.bindVertexArray(this.vaoE); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); const L = (n) => gl.getAttribLocation(this.pEcho.p, n);
    [["aA", 0], ["aB", 16], ["aC", 32]].forEach(([n, off]) => { const l = L(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, VELDEN * 4, off); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null);
    const tex = (w, h, intern, fmt, type, data, filter = gl.NEAREST) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, intern, w, h, 0, fmt, type, data); return t; };
    this.tex = tex;
    this.tBodem = tex(1024, 1, gl.R32F, gl.RED, gl.FLOAT, null); this.tBodem2 = tex(96, 96, gl.R32F, gl.RED, gl.FLOAT, null);
    const pal = new Uint8Array(256 * paletten.length * 4); paletten.forEach((p, j) => { for (let i = 0; i < 256; i++) { const o = (j * 256 + i) * 4; pal[o] = p[i * 3]; pal[o + 1] = p[i * 3 + 1]; pal[o + 2] = p[i * 3 + 2]; pal[o + 3] = 255; } });
    this.nPal = paletten.length; this.tPal = tex(256, paletten.length, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pal, gl.LINEAR);
    this.rt = {}; this.wissel = 0; this.echo = new Float32Array(VELDEN * 64); }
  /** Een doel om in te tekenen (textuur + framebuffer) van w × h. */
  doel(naam, w, h) { const gl = this.gl, o = this.rt[naam]; if (o && o.w === w && o.h === h) return o; if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); }
    const t = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return (this.rt[naam] = { t, f, w, h, nieuw: true }); }
  /**
   * Teken één beeld van w × h pixels in this.c (linksboven). p = { rect: [x0, x1, y0, y1] (meters), stand 0|1|2, wig, t (s), bodem (Float32Array), bodemAB,
   * bodem2 (Float32Array 96×96), b2 [l0, l1, f0, f1], bereik, echo (Float32Array), n, ruis, ghost, tvg, zenden, versterk, cg, schema, vullen, doof (0..1), spoor (true: sporen bijhouden) }.
   */
  teken(w, h, p) { const gl = this.gl;
    if (this.c.width < w || this.c.height < h) { this.c.width = Math.max(this.c.width, w); this.c.height = Math.max(this.c.height, h); }
    const naam = p.spoor ? "" : "i", E = this.doel("e" + naam, w, h);
    // 1a: achtergrond
    gl.bindFramebuffer(gl.FRAMEBUFFER, E.f); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
    const A = this.pAchter; gl.useProgram(A.p); gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tBodem); if (p.bodem) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, p.bodem.length, 1, gl.RED, gl.FLOAT, p.bodem);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tBodem2); if (p.bodem2) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 96, 96, gl.RED, gl.FLOAT, p.bodem2);
    gl.uniform1i(A.u.uBodem, 0); gl.uniform1i(A.u.uBodem2, 1);
    gl.uniform4f(A.u.uRect, ...p.rect); gl.uniform1i(A.u.uStand, p.stand); gl.uniform1f(A.u.uWig, p.wig ?? 1); gl.uniform1f(A.u.uT, p.t); gl.uniform1f(A.u.uRuis, p.ruis); gl.uniform1f(A.u.uGhost, p.ghost); gl.uniform1f(A.u.uTvg, p.tvg);
    gl.uniform1f(A.u.uZenden, p.zenden ? 1 : 0); gl.uniform1f(A.u.uSpik, 0.03 + 0.41 * (p.nacht ?? 0)); gl.uniform1f(A.u.uBereik, p.bereik ?? 1); gl.uniform2f(A.u.uBodemAB, ...(p.bodemAB ?? [0, 1])); gl.uniform4f(A.u.uB2, ...(p.b2 ?? [0, 1, 0, 1]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 1b: de echo's, optellend
    if (p.n > 0) { const P = this.pEcho; gl.useProgram(P.p); gl.uniform4f(P.u.uRect, ...p.rect); gl.uniform1f(P.u.uT, p.t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD);
      gl.bindVertexArray(this.vaoE); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, p.echo.subarray(0, p.n * VELDEN), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.n); gl.disable(gl.BLEND); }
    // 2: sporen
    let bron = E;
    if (p.spoor) { const S0 = this.doel("s0", w, h), S1 = this.doel("s1", w, h), oud = this.wissel ? S1 : S0, nieuw = this.wissel ? S0 : S1; this.wissel ^= 1;
      const doof = oud.nieuw ? 0 : p.doof; oud.nieuw = false; nieuw.nieuw = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, nieuw.f); gl.viewport(0, 0, w, h); const S = this.pSpoor; gl.useProgram(S.p); gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, E.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, oud.t); gl.uniform1i(S.u.uE, 0); gl.uniform1i(S.u.uOud, 1); gl.uniform1f(S.u.uDoof, doof);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bron = nieuw; }
    // 3: kleur, naar het canvas
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, this.c.height - h, w, h); const K = this.pKleur; gl.useProgram(K.p); gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bron.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPal); gl.uniform1i(K.u.uS, 0); gl.uniform1i(K.u.uPal, 1);
    gl.uniform1f(K.u.uVersterk, p.versterk); gl.uniform1f(K.u.uNacht, p.nacht ?? 0); gl.uniform1f(K.u.uCg, p.cg); gl.uniform1f(K.u.uSchema, p.schema); gl.uniform1f(K.u.uSchemas, this.nPal); gl.uniform1f(K.u.uVullen, p.vullen ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); }
}
