# Pedro · Cloud Cheddar
A mouse balances on a rolling cheese wheel and jumps across wooden platforms above the clouds.
Play: https://claude.ai/artifact/L4yXB3sWbJ4XH2yPuD3Hpg

`index.html` is the whole game in one file. To rebuild after changing `src/`: `npm install && python3 build.py`.
- `src/game.js`: course, movement, camera, controls, screens
- `src/art.js`: mouse, cheese, platforms, sky, clouds
- `src/tex.js`: wood, cheese, fur and cloud surfaces, all made in code
- `src/obstacles.js`: logs, lazy Susan, mallet, mousetrap, oranges, fan, cat paw
- `src/fun.js`: rails, power-ups, hats, flying splinters, birds, snow, the giant cat, cheese mountains and the cheese trail
- `src/post.js`: film-style light bloom, speed blur and colour finish
- `src/sound.js`: sounds and music
- `src/page.html`: menus and styles
