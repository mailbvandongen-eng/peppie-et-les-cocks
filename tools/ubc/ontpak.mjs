// node tools/ubc/ontpak.mjs <in.glb> <uit.glb> — haalt de meshopt-compressie van een glb af (Blender kan die niet lezen).
// Gebruikt door tools/ubc/bouw.sh om het skelet uit assets/mensen/bewegingen.glb te halen.
import { NodeIO } from "/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js";
import { ALL_EXTENSIONS } from "/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js";
import { MeshoptDecoder } from "/root/tools/homo-assets/node_modules/meshoptimizer/index.js";
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const d = await io.read(process.argv[2]);
for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt|quantiz/.test(e.extensionName)) e.dispose();
await io.write(process.argv[3], d);
