// node tools/ubc/uitpakken.mjs <in.glb> <uit.glb> — een samengeperst model (meshopt) uitpakken, voor een Blender zonder meshopt (4.x op Linux)
import { createRequire } from "node:module"; import path from "node:path";
const R = createRequire(path.join(process.env.GLTF_TRANSFORM ?? "/root/tools/homo-assets", "x.js"));
const { NodeIO } = R("@gltf-transform/core"), { ALL_EXTENSIONS } = R("@gltf-transform/extensions"), { MeshoptDecoder } = R("meshoptimizer");
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const [, , a, b] = process.argv, d = await io.read(a);
for (const e of d.getRoot().listExtensionsUsed()) if (/meshopt|quantization/i.test(e.extensionName)) e.dispose();
await io.write(b, d); console.log("uitgepakt", b);
