# Beast Forge

Build your own beast and fight rival beasts in a stone arena deep in a forest at sunset.

Play: https://claude.ai/artifact/7W8KZ1XNUeMRs9ij6ikmFt

## How to play
- You start with a random beast and 100 gems.
- Change its **Body, Legs, Head, Tail and Skin** in the garage. Heavy parts make it strong and hard to push, but slower. Long legs make it fast but lighter.
- Press **Fight!** to battle a rival. **Win = +100 gems.** Spend gems to unlock new parts (Hippo Barrel, Rhino Horn, Sprinter Legs, Club Tail, Lava Obsidian skin and more).
- Rivals get tougher the more you win.

## Controls
| Action | Keyboard / mouse | Phone | Controller |
|---|---|---|---|
| Move | WASD or arrows | Joystick | Left stick or D-pad |
| Light attack (combo 3, Scrapper 4) | J or left click | Light | X |
| Heavy attack (depends on head) | K or right click | Heavy | Y |
| Block (hold) | L | Block (hold) | LB, RB or LT |
| Dodge | Space | Dodge | A |
| Charge | Shift | Charge | B |
| Special (depends on tail) | E | Special | RT |

## Combat
- **Stamina** (gold bar): heavy, dodge, charge and special cost stamina. It refills when you stop.
- **Directional lights**: hold forward for a lunge, sideways for a wide sweep, back for a quick snap.
- **Block** stops 80% of damage from the front. Run out of stamina while blocking = **Guard Break**.
- **Parry**: start blocking just before a hit lands. The attacker is stunned and your next attack is a **Counter** (1.8x damage).
- **Perfect dodge**: dodge right as a hit lands for slow motion and a counter.
- Hits stagger, knock back and can launch. Knock a rival into the wall for a **Wall Slam**.
- Heavy attacks by head: Lunge Bite (bleed), Tusk Toss, Chomp Grab, Gore Launch, Antler Ram, Death Roll.
- Specials by tail: Ground Stomp, Whip Spin, Club Slam, Spike Sweep (bleed).
- Body and leg traits: Scrapper 4-hit combos, Streak long dodge and fast stamina, Hippo Barrel hard to knock back, Bison Hump charge +25%, Ironback strong guard, Raptor extra claw hit, Titan super armor against light hits.
- Rivals have a fighting style (Aggressive, Defensive, Trickster, Brute), read your attacks, and adapt: they block more if you spam lights, use heavies if you block a lot, and bait dodgers.

## How it is made
Everything is generated on the device, no image or model files.
- Beasts: signed-distance shapes turned into smooth meshes (marching cubes). Legs use two-bone IK with walk, trot and gallop foot patterns, so feet plant on the ground. Flexible spine, weight shift into turns, breathing, blinking, eyes and head that track the rival, ears that twitch and flatten, and poses for every attack, block, dodge, stagger, launch and knock-out. Real fur using shell rendering. Skins: hide, wolf, tiger, leopard, zebra, croc scales, gold, lava obsidian.
- Arena: GPU-baked sand, stone, moss and bark textures, mossy megaliths, fire braziers with flickering light, forest with a sun gap, volumetric sunbeams, SSAO, depth of field, bloom.
- Smooth: tested on an Apple M1 laptop at 60 fps. Speed comes from a pixel budget (not the full Retina resolution), FXAA instead of slow MSAA, a baked shadow map for the arena and forest (only the beasts cast live shadows), a baked sky, beast-only reflections, and automatic resolution scaling with sharpening.
- Picks Balanced or High by itself on first run. The bottom-left corner shows fps and render size.

## Tutorial
New players get three steps while they play: press Fight, walk up to the rival, bite. The rival stands still and the clock waits until it is over (`tutorial()` in `src/main.js`, drawn by the shared `src/tutorial-kit.js`, which is not edited here). The Help button in the garage plays it again. Test: `tools/tutorial.test.mjs`.

## Build
```
npm install
node build.mjs   # writes dist/index.html
cp dist/index.html index.html
```
