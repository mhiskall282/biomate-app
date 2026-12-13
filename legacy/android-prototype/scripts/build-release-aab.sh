#!/bin/bash
# Builds a signed release Android App Bundle (.aab) -- the format Google
# Play requires for publishing. Needs signing.properties set up first;
# see SETUP.md "Release build & signing" for how to generate a keystore.
set -e
cd "$(dirname "$0")/.."

if [ ! -f "signing.properties" ]; then
  echo "signing.properties not found. Copy signing.properties.example to"
  echo "signing.properties and fill in your keystore details first --"
  echo "see SETUP.md 'Release build & signing'."
  exit 1
fi

echo "Building signed release AAB..."
./gradlew bundleRelease

AAB_PATH="app/build/outputs/bundle/release/app-release.aab"
if [ -f "$AAB_PATH" ]; then
  echo ""
  echo "Done: $AAB_PATH"
  echo "This is the file you upload to Google Play Console."
else
  echo "Build finished but the expected AAB wasn't found at $AAB_PATH -- check the Gradle output above."
  exit 1
fi
