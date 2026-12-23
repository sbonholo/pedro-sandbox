# Ink Boss

Run your own tattoo studio. Customers walk in with wishes, you design the tattoo, then ink it without making them yell.

Play: https://claude.ai/artifact/ARD5CYnortx9MViiZKYRgs

## How to play
New players do their first tattoo with a 3-step tutorial. The **?** button on the first screen plays it again.
1. A customer tells you what they want (the chips in the speech bubble). Tap **Design it**.
2. Build the tattoo:
   - **Stamps**: tap one to add it. Drag to move. Pull the gold dot to resize and spin. Two fingers also work.
   - **Draw**: Line, Shade or Dots brush, any size.
   - **Words**: type a word. It looks great on the Banner stamp.
   - **Mirror** copies a piece to the other side. **Layers** moves a piece in front or behind.
   - Gold rings and the hint line always show the next thing to do.
3. Tap **Start inking** and rub over the purple stencil. Watch the customer's face and the Pain bar. Lift your finger before it fills up.
4. Stars: up to 3 for wishes, +1 for gentle hands, +1 for extra detail. A missed wish caps you at 3 stars.
5. Spend money in **Supplies** on new stamps, inks, a wider needle and a comfier chair.

**Free design** unlocks every stamp and ink, lets you pick the body part and skin color, and saves to **My tattoos**.

## What is inside
- 21 stamps, 10 inks, 3 brushes, 10 customers, 5 body parts.
- Works on phones (upright and sideways), tablets and computers. Pauses when the tab is hidden. Progress saves on the device.
- No downloads at run time: both fonts are inside the page.

## Files
| File | What it is |
|---|---|
| `index.html` | The finished game. Open it in any browser. |
| `src.html` | The source you edit. |
| `tutorial-kit.js` | Shows the 3-step tutorial (the steps are in `teach()` in `src.html`). |
| `build.py` | Puts the fonts and `tutorial-kit.js` into the page and writes `index.html`. |
| `fonts/` | Rye and Nunito (SIL Open Font License). |
| `tests/e2e.py` | A robot plays the whole game and checks 37 things. |
| `tutorial.test.mjs` | A robot plays the tutorial on phone, tablet and computer sizes. |

## Change the game
1. Edit `src.html`.
2. Run `python3 build.py`.
3. Open `index.html`.

To test: `python3 build.py --debug && python3 tests/e2e.py`

## History
- 0.3: a new player learns by doing a first tattoo in 3 steps (pick the stamp, start inking, rub gently). The first customer has easy wishes. New ? button.
- 0.2: full audit. New wide studio room, 5 new stamps (Banner, Diamond, Sun, Wings, Shark), redrawn Rose and Snake, Shade and Dots brushes, layers button, wish chips with pictures, live hints, customer face reacts while inking, gold rings on missed spots, reveal shine, confetti, sideways phone layout, drafts are kept when you go back, lighter inking code for phones.
- 0.1: first playable.
