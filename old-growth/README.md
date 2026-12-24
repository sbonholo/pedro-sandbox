# Old Growth

A real-time, photoreal 3D forest that runs in the browser. Ancient oaks and beeches, ferns, wildflowers, mushrooms, fallen mossy logs and a clear stream, with sunbeams cutting through the canopy.

Play: https://claude.ai/artifact/LxhE37WKuAPR9Qru2HpmWq

## Controls
- **Cinematic** (default): the camera glides along the riverbank.
- **Explore**: drag to look, WASD or arrow keys to walk, Shift to run. On phones, hold **Walk**.
- Click or tap to focus the lens there. Double-click for auto focus.
- **H** hides the interface (photo mode).
- Quality: Ultra, High, Balanced. It drops one step by itself if the frame rate stays low.

On a first visit a two-step tutorial (look, walk) plays: `tutorial()` in `src/main.js`, bubbles in `src/tutorial-kit.js`.

## How it is made
Everything is generated on your device when the page loads. No image files are downloaded.
- **Textures**: the GPU bakes 2048px PBR maps (colour, normal, roughness, AO, height) for leaf litter, bark, moss, rock and riverbed stones.
- **Trees**: recursive branches, buttress roots, root flare and leaf-cluster cards. 12 tree shapes, 3 detail levels, about 3,000 trees plus understory bushes.
- **Ground cover**: grass tufts, ferns, flowers, mushrooms, sticks and single fallen leaves, re-scattered around you as you walk.
- **Light**: sun shadows (up to 8192px) plus a long-range canopy shadow map, height fog, volumetric light shafts raymarched through the shadow map, translucent leaves, sky lighting.
- **Water**: planar reflection and refraction, flowing normals, depth colour, shadowed sun glints.
- **Camera**: MSAA, SSAO, depth of field with auto focus, bloom, ACES tone mapping and colour grading.

Three.js 0.170 is bundled into `index.html` (no CDNs at runtime).

## Build
```
npm install
node build.mjs   # writes dist/index.html
```
`index.html` in this folder is the built game.
