#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf build
APP=build/Payload/NetWorld.app
mkdir -p "$APP"
cp iOS/Info.plist "$APP/Info.plist"
cp -R Game "$APP/Game"
python3 iOS/icon.py "$APP"
SDK="$(xcrun --sdk iphoneos --show-sdk-path)"
xcrun --sdk iphoneos swiftc -parse-as-library -target arm64-apple-ios15.0 -sdk "$SDK" -module-name NetWorld -O -whole-module-optimization -framework UIKit -framework WebKit -framework Foundation iOS/Main.swift -o "$APP/NetWorld"
plutil -lint "$APP/Info.plist"
file "$APP/NetWorld"
codesign --force --sign - --timestamp=none "$APP"
codesign --verify --verbose "$APP"
(cd build && zip -q -r NetWorld.ipa Payload)
python3 tests/verify_ipa.py build/NetWorld.ipa
