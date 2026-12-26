# App Store and Google Play version

The phone apps (app ID `com.arborium.zerogravityracing`, publisher Arborium App LLC) are built in **sbonholo/formigo**, folder `zero-gravity-racing/`, because the App Store key lives there. Pedro's project may not write to that repo, so a parent, or a Claude session that is allowed to, does the last step.

## Ready now: app version 1.3.0 (game 0.23.0)

`zero-gravity-racing-1.3.0.patch` holds the whole update: the game, version numbers, App Store and Google Play text, "what's new" text, review notes, and new iPhone, iPad and Google Play pictures. It was made from formigo commit b430c23.

In sbonholo/formigo:

    git apply --index zero-gravity-racing-1.3.0.patch
    git commit -m "Zero Gravity Racing 1.3.0: loops, jumps, track builder, new look"
    git push

1. Pushing to `main` starts **Zero Gravity Racing iOS**, which builds the app and uploads it to TestFlight. The Android workflow starts too.
2. Play the TestFlight build on a real iPhone. Nobody has yet.
3. Run the **Zero Gravity Racing listing** workflow (store: apple). It sends the new text and pictures for 1.3.0; it never submits.
4. In App Store Connect, answer the age rating questions again: players can now throw asteroids at rival ships (mild cartoon action).
5. Submit the version for review in App Store Connect.

## Later updates

`node tools/make-store.mjs` in `zero-gravity-racing/` writes the store version to `dist/store-www/`. Copy it over `www/` in formigo. `store/www/` has the two files only the store version uses (sharing).
