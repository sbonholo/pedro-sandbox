# Lickety Swing phone apps (App Store and Google Play)

A complete Capacitor project: app ID `com.arborium.licketyswing`, publisher Arborium App LLC, version 1.0.0, iPhone + iPad + Android. Offline, free, no ads, no purchases, no account, no data collected.

## Status
Not uploaded to any store. Nothing here contains keys or passwords.

## What a parent does, once
1. Create a private repo `sbonholo/pedro-lickety-swing` and put the contents of this `store/` folder at its top level (including `.github`).
2. App Store Connect: Apps > + > New App. iOS, name "Lickety Swing", English (U.S.), bundle ID `com.arborium.licketyswing` (register it first under Certificates, Identifiers & Profiles), SKU `licketyswing`.
3. Play Console: Create app "Lickety Swing: Frog Jump", Game, Free. Give the existing upload service account access to it. Google wants the first bundle uploaded by hand if the API refuses it.
4. On a computer signed in to GitHub: `bash scripts/setup-secrets.sh`. Use the App Store Connect key and Play service account that already exist; do not make new ones.
5. Actions > iOS app > beta, and Android app > internal. That sends TestFlight and Play internal test builds.
6. Play it on a real iPhone and a real Android phone.
7. Fill in the answers below, then run iOS app > release and Android app > production. Apple release is set to manual: after approval, press Release.

## Answers for the forms
- Age: cartoon or fantasy violence, infrequent or mild (bees bump the frog; a cartoon fish gulps it; nobody is hurt). Everything else: none. Not Made for Kids category; general audience. Could it appeal to children: yes.
- Privacy: data not collected, no tracking. Ads: no. Purchases: no. Encryption: none beyond exempt.
- Category: Games, Casual. Leave China mainland out of the countries, like the other games.
- Check first: the shared privacy page (sbonholo.github.io/ArboriumApp/privacy.html) describes the Arborium app and its map requests. Lickety Swing sends nothing anywhere, so that page should name the games or say so.

## Updating the game
In `lickety-swing/`: `npm install`, `node build.mjs`, `node make-store.mjs`, raise `version` in `store/package.json`. Store pictures (icon, loading screen, screenshots, banner): `node test/store-shots.mjs <folder>`, `node test/store-feature.mjs <folder>`, then `python3 test/store-art.py <folder>`.
