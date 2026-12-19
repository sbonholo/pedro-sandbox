# Beast Forge

Build your own beast and fight rival beasts in a stone arena deep in a forest at sunset.

Play: https://claude.ai/artifact/7W8KZ1XNUeMRs9ij6ikmFt

## How to play
- You start with a random beast and 100 gems.
- Change its **Body, Legs, Head, Tail and Skin** in the garage. Heavy parts make it strong and hard to push, but slower. Long legs make it fast but lighter.
- Press **Fight!** to battle a rival. **Win = +100 gems.** Spend gems to unlock new parts (Hippo Barrel, Rhino Horn, Sprinter Legs, Club Tail, Lava Obsidian skin and more).
- Rivals get tougher the more you win.

## Controls
- Move: WASD or arrows (phone: joystick)
- Attack (bite, gore, chomp): J, Space or click
- Charge: K or Shift
- Special (tail spin, or ground stomp with a stub tail): L or E
- Slam enemies into the stone wall for extra damage.

## How it is made
Everything is generated on the device, no image or model files.
- Beasts: signed-distance shapes turned into smooth meshes (marching cubes), a procedural skeleton with walk, gallop, bite, charge, tail spin and knock-out animation. Real fur using shell rendering. Skins: hide, wolf, tiger, leopard, zebra, croc scales, gold, lava obsidian.
- Arena: GPU-baked sand, stone, moss and bark textures, mossy megaliths, fire braziers with flickering light, forest with a sun gap, volumetric sunbeams, SSAO, depth of field, bloom.
- Smooth: automatic resolution scaling keeps the frame rate up.

## Build
```
npm install
node build.mjs   # writes dist/index.html
```
