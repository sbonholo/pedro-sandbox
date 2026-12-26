# MakeHuman files used by the bake

These files come from MakeHuman (https://github.com/makehumancommunity/makehuman) and are released under CC0 1.0
(see LICENSE.ASSETS.md in this folder; the rig and weights files also say so inside).

- `base.obj` — the base body (and helper shapes; only the `body` and eye groups are used)
- `default.mhskel`, `default_weights.mhw` — the default skeleton and its skin weights
- `targets-male.bin` — seven body-shape targets (listed in `targets-male.txt`), 19158 points x 3 x int16, in 1/1000 of a
  MakeHuman unit, taken from the `makehuman-data` npm package (a binary copy of MakeHuman's own targets)

`tools/human.mjs` reads them; `tools/bake.mjs` turns them into the game's operators and first-person hands.
