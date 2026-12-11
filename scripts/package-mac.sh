#!/bin/sh
# Wraps the universal macOS binary from `neu build --embed-resources` into a double-clickable
# "Ethics of AI.app" and ad-hoc signs it (Apple Silicon kills unsigned patched binaries).
# Runs on macOS only (needs codesign). The bare mac binaries are removed: the .app replaces them.
set -e
cd "$(dirname "$0")/../dist/ethics_of_ai"
APP="Ethics of AI.app"
rm -rf "$APP" ethics_of_ai-mac_*.app
mkdir -p "$APP/Contents/MacOS"
mv ethics_of_ai-mac_universal "$APP/Contents/MacOS/ethics_of_ai"
rm -f ethics_of_ai-mac_arm64 ethics_of_ai-mac_x64
cat > "$APP/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Ethics of AI</string>
  <key>CFBundleDisplayName</key><string>Ethics of AI</string>
  <key>CFBundleIdentifier</key><string>in.logiclegends.ethicsofai</string>
  <key>CFBundleExecutable</key><string>ethics_of_ai</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>LSMinimumSystemVersion</key><string>10.13</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
codesign --force --deep -s - "$APP"
echo "Packaged dist/ethics_of_ai/$APP (ad-hoc signed)"
