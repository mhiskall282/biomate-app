#!/bin/bash
# Builds a debug APK you can install straight onto a test device/emulator.
# Run from the project root: ./scripts/build-debug-apk.sh
set -e
cd "$(dirname "$0")/.."

echo "Building debug APK..."
./gradlew assembleDebug

APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
if [ -f "$APK_PATH" ]; then
  echo ""
  echo "Done: $APK_PATH"
  echo "Install on a connected device/emulator with:"
  echo "  adb install -r $APK_PATH"
else
  echo "Build finished but the expected APK wasn't found at $APK_PATH -- check the Gradle output above."
  exit 1
fi
