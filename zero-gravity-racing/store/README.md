# App Store and Google Play version

The phone apps (app ID `com.arborium.zerogravityracing`, publisher Arborium App LLC) are built in **sbonholo/formigo**, folder `zero-gravity-racing/`, because the App Store key lives there. Pedro's project may not write to that repo, so a parent, or a Claude session that is allowed to, does the last step.

## Ready now: app version 1.3.0 (game 0.8.1)

`zero-gravity-racing-1.3.0.patch` holds the whole update: the game, version numbers, App Store and Google Play text, "what's new" text and review notes. It was made from formigo commit b430c23.

In sbonholo/formigo:

    git apply --index zero-gravity-racing-1.3.0.patch
    git commit -m "Zero Gravity Racing 1.3.0: levels, Grand Prix, jumps, track builder, new look"
    git push

1. Pushing to `main` starts **Zero Gravity Racing iOS**, which builds the app and uploads it to TestFlight. The Android workflow starts too.
2. Play the TestFlight build on a real iPhone. Nobody has yet.
3. New App Store screenshots are needed: the ones in `fastlane/screenshots` show the old look.
4. The listing workflow has `--app_version 1.0.0` written in it. Set it to 1.3.0 before running it.
5. Submit the version for review in App Store Connect.

## Later updates

`node tools/make-store.mjs` in `zero-gravity-racing/` writes the store version to `dist/store-www/`. Copy it over `www/` in formigo. `store/www/` has the two files only the store version uses (sharing).
