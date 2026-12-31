#!/usr/bin/env bash
# One-time setup of every secret the app-release workflows need.
# Run on your own computer (needs: gh logged in as a repo admin, openssl):
#   bash scripts/setup-secrets.sh
# Press Enter to skip a platform. Nothing is printed or written to the repo.
set -euo pipefail
REPO="${REPO:-sbonholo/pedro-lickety-swing}"
put() { printf '%s' "$2" | gh secret set "$1" -R "$REPO" >/dev/null && echo "  set $1"; }

echo "== Apple (App Store Connect > Users and Access > Integrations > Team Keys, role: Admin)"
read -rp "Path to AuthKey_XXXX.p8 (Enter to skip iOS): " P8
if [ -n "$P8" ]; then
  read -rp "Key ID: " KID; read -rp "Issuer ID: " IID
  read -rp "Team ID of Arborium App LLC (developer.apple.com > Membership): " TEAM
  read -rp "App Review contact first name: " FN; read -rp "last name: " LN
  read -rp "TestFlight tester e-mails, separated by spaces: " TE; put TESTER_EMAILS "$TE"
  read -rp "phone, with country code (e.g. +1 555 123 4567): " PH
  put ASC_KEY_P8 "$(cat "$P8")"; put ASC_KEY_ID "$KID"; put ASC_ISSUER_ID "$IID"; put APPLE_TEAM_ID "$TEAM"
  put REVIEW_FIRST_NAME "$FN"; put REVIEW_LAST_NAME "$LN"; put REVIEW_PHONE "$PH"
fi

echo "== Google Play (service-account JSON with access to the app in Play Console)"
read -rp "Path to service-account .json (Enter to skip Play upload): " PJ
[ -n "$PJ" ] && put PLAY_SERVICE_ACCOUNT_JSON "$(cat "$PJ")"

echo "== Android upload key"
if gh secret list -R "$REPO" | grep -q '^ANDROID_KEYSTORE_BASE64'; then
  echo "  upload key already set - keeping it"
else
  read -rp "Create a new Android upload key now? [Y/n] " OK
  if [ "${OK:-Y}" != "n" ]; then
    T=$(mktemp -d); PASS=$(openssl rand -hex 24)
    openssl req -x509 -newkey rsa:4096 -nodes -keyout "$T/k.pem" -out "$T/c.pem" -days 10950 \
      -subj "/CN=Arborium App LLC/O=Arborium App LLC" 2>/dev/null
    openssl pkcs12 -export -inkey "$T/k.pem" -in "$T/c.pem" -name upload -out upload-key.p12 -passout "pass:$PASS"
    rm -rf "$T"
    put ANDROID_KEYSTORE_BASE64 "$(base64 < upload-key.p12 | tr -d '\n')"
    put ANDROID_KEYSTORE_PASSWORD "$PASS"; put ANDROID_KEY_PASSWORD "$PASS"; put ANDROID_KEY_ALIAS "upload"
    printf '%s\n' "$PASS" > upload-key-password.txt
    echo "  Saved upload-key.p12 + upload-key-password.txt here: move both into your password manager, then delete them."
  fi
fi
echo "Done. Re-run the 'Android app' and 'iOS app' workflows (Actions tab) to build, sign and upload."
