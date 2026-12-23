# Click Racer (v1.0)

A 3D race clicker: tap to build speed, race rivals, grab stars, hatch pets, buy trails, rebirth through 10 worlds.

## Run it
Serve this folder with any static web server (the game uses ES modules, so opening the file directly will not work):

    npx serve .

Files: `index.html` (the whole game) and `vendor/` (Three.js 0.170 and RoundedBoxGeometry, stored locally; no CDN at runtime).

## First play
A new player learns the first race by doing it, in 3 steps: walk to START, tap fast, steer for stars. Shop, Settings, Tutorial plays it again. The steps are in `startTut()`; the helper that draws them (TutorialKit) is the first script in the page. `tutorial.test.mjs` plays it on phone, tablet and computer sizes.

## What is tested
Automated play-through (Playwright, headless): new-player flow, joystick and keyboard movement, tap/race/result loop, stars, pets, trails, skins, settings, auto race, rebirth, world travel, save/reload, daily reward, corrupt-save recovery, all 10 worlds, and layouts at 320x568, 390x844, 844x390, 820x1180 and 1440x900.

Not yet tested: real phones and tablets (frame rate, touch feel, audio), Safari/iOS, long play sessions past World 5 by hand.

## Third-party
- Three.js 0.170 (MIT)
- Lilita One font (SIL Open Font License 1.1), embedded in `index.html`

## Before selling it
- Original name and branding check (trademark search). The genre is common; the name and art must be ours.
- Cloud saves and accounts (progress is stored in the browser only).
- Real-device performance pass and Safari/iOS pass.
- A privacy policy and children's-privacy review (COPPA/GDPR-K) before adding ads, purchases, analytics or leaderboards.
- Analytics for retention (day 1 / day 7) and a store or platform to ship on.
