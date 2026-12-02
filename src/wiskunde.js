// Kleine rekenhulpjes die bijna elk bestand nodig heeft (opruimen, 2-12). Ze stonden in tot 30 bestanden opnieuw, soms net iets anders.
// Nu staan ze hier, één keer, en importeert iedereen ze van hier (src/ en tools/greepbank).
import * as THREE from "three";

/** Een nieuwe vector. Zonder getallen: (0, 0, 0). */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Een willekeurig getal tussen a en b. */
export const tussen = (a, b) => a + Math.random() * (b - a);
/** Een waarde uit gedrag.json: een getal, of een bereik [a, b] (dan willekeurig ertussen). Ontbreekt hij, dan std. */
export const bereik = (r, std) => (Array.isArray(r) ? tussen(r[0], r[1]) : r ?? std);
/** Een willekeurig element uit een lijst. */
export const kies = (l) => l[Math.floor(Math.random() * l.length)];

/** x begrensd tot a..b (standaard 0..1). */
export const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Zachte overgang (smoothstep) van 0 naar 1; t wordt eerst begrensd tot 0..1. */
export const glad = (t) => { t = klem(t); return t * t * (3 - 2 * t); };
/** Zachte overgang van 0 (bij x = a) naar 1 (bij x = b). */
export const gladTussen = (a, b, x) => glad((x - a) / (b - a));

/** Een hoek teruggebracht tot -π..π: de kortste draai. */
export const kortsteHoek = (d) => Math.atan2(Math.sin(d), Math.cos(d));
/** Het kortste verschil a - b tussen twee hoeken (-π..π). */
export const hoekVerschil = (a, b) => kortsteHoek(a - b);
/** De kijkrichting (yaw, om de y-as) van punt van naar punt naar. */
export const hoekNaar = (van, naar) => Math.atan2(naar.x - van.x, naar.z - van.z);

/** De afstand tussen a en b in het platte vlak (x en z; de hoogte telt niet). */
export const afstandXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
