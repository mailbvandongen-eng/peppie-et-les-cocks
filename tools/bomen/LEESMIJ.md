# Bomen uit EZ-Tree

`assets/bomen/eztree-boom.glb` en `eztree-struik.glb` zijn gemaakt met EZ-Tree (Daniel Greenheck, MIT, npm `@dgreenheck/ez-tree` 1.1.0).

Zo maak je ze opnieuw:
1. Pak `@dgreenheck/ez-tree@1.1.0` en `three@0.187.0` uit (`npm pack`).
2. Zet `three.module.js`, `ez-tree.es.js` en `examples/jsm/exporters` en `utils` in een map naast `gen.html`.
3. Draai `node gen.cjs '<lijst [preset, seed, naam]>' '{"eztree-boom":[...namen]}'`.
4. Daarna gaan de bestanden door `gltf-transform`: dedup, resize 512, webp en meshopt.

De precieze instellingen (minder takdelen en grotere, enkele bladgroepjes, zodat een boom ± 4.100 en een struik ± 1.650 driehoekjes heeft, zoals de oude esdoorns) staan in `lijst.json`.

Gebruikte bomen:
- **Boom:** Oak Large (seed 1 en 7), Ash Large (3 en 11), Ash Medium (9) en Oak Medium (2).
- **Struik:** Bush 1 (seed 5 en 15) en Bush 3 (seed 8).
