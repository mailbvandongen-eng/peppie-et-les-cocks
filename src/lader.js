// Eén lader voor alle modellen (.glb) van het spel en de greepbank (opruimen, 2-12). Tot nu toe zette elk bestand zijn eigen GLTFLoader op
// (27 keer in src/, 6 keer in de greepbank, testbank en model.html), op één na met meshopt. Nu staat het hier, één keer.
//  - meshopt (EXT_meshopt_compression): aan, voor elk bestand.
//  - KTX2 (KHR_texture_basisu): regelt lib/three-addons.js zelf. Daar krijgt elke GLTFLoader de ene gedeelde KTX2Loader, maar pas
//    wanneer een bestand echt KTX2 bevat (tools/ktx2/bouw-addons.mjs). Daarom hoeft hier niets bij.
//  - draco: niet nodig. Geen enkel model in assets/ gebruikt KHR_draco_mesh_compression.
//  - tel: de lichte telefoonversie <naam>.tel.glb. Die bestaat maar voor een paar modellen; wie hem wil, vraagt erom ({ tel: true }).
import { GLTFLoader } from "../lib/three-addons.js";
import { MeshoptDecoder } from "../lib/meshopt_decoder.mjs";
import { DefaultLoadingManager } from "three";

// (Bob 5-12, sneller laden) Elke three.js-lader (ook TextureLoader voor .jpg/.png, die niet via fetch gaat) vraagt zijn adres aan
// DefaultLoadingManager: daar komt het eigen kenmerk van het bestand op (window.vv uit src/opstart.js; zonder opstart.js, bv. in tools/, niets).
if (typeof window !== "undefined" && window.vv) DefaultLoadingManager.setURLModifier(window.vv);

/** De gedeelde GLTFLoader (meshopt aan; KTX2 komt vanzelf uit three-addons.js). Voor een eigen adres (de greepbank, tools/): glbLader.loadAsync(url). */
export const glbLader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Laadt assets/<pad> met ?v=<kenmerk van het bestand> (src/opstart.js; een nieuwe versie komt dan niet uit de cache). Met { tel: true } de lichte <naam>.tel.glb. */
export const laadGlb = (pad, { tel = false } = {}) => glbLader.loadAsync(`assets/${tel ? pad.replace(/\.glb$/, ".tel.glb") : pad}?v=${window.VERSIE ?? ""}`).then((g) => { g.scene.userData.pad = pad; return g; });
// userData.pad (issue #44): wie het model ook plaatst of kloont, het spel weet welk asset het is, en zoekt in assets/catalogus.json op of het hard is (botsing).
