#!/usr/bin/env bash
# Tests a packed ember-remodal the way an app gets it: copies a fixture app to
# a clean directory, installs the tarball there, and runs the app's acceptance
# tests in headless Chrome.
#
#   scripts/test-consumer.sh floor ember-remodal-2.19.0.tgz
#   scripts/test-consumer.sh 2.18  ember-remodal-2.19.0.tgz
#   scripts/test-consumer.sh 3.28  ember-remodal-2.19.0.tgz
#   scripts/test-consumer.sh upgrade ember-remodal-2.19.0.tgz
#
#   floor  Ember CLI 2.18.2 app running the Ember 2.3.2 runtime, its template
#          compiler and jQuery 2.2.4
#   2.18   the same app with its original runtime: Ember 2.18.2 and jQuery 3.3.1
#   upgrade  The same Ember 2.18.2 app on Node 9, upgrading from published 2.18.0
#   3.28   Ember CLI 3.28.6 app: Ember 3.28.12, @ember/jquery with jQuery 3.8.0
#          and the jquery-integration optional feature
#
# Needs yarn 1, curl and Chrome. CI runs floor and 2.18 on Node 8.17.0 and 3.28
# on Node 24.21.0. Each run creates a fresh temp directory under $CONSUMER_DIR or $TMPDIR.
# Set $TEST_PORT to run two of these at once.
#
# Block-trigger hosts explicitly install ember-wormhole. The upgrade host uses
# the built-in opener and has no wormhole dependency or engine override.
set -euo pipefail

USAGE="usage: scripts/test-consumer.sh <floor|2.18|upgrade|3.28> <tarball>"
CONSUMER="${1:?$USAGE}"
TARBALL_ARG="${2:?$USAGE}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARBALL="$(cd "$(dirname "$TARBALL_ARG")" && pwd)/$(basename "$TARBALL_ARG")"
PORT="${TEST_PORT:-7357}"

# FIXTURE is the app to copy. CLI and SOURCE are the versions its lockfile pins
# in node_modules. EMBER and JQUERY are what the browser must report.
case "$CONSUMER" in
  floor)
    FIXTURE=classic; CLI=2.18.2; SOURCE=2.18.2; EMBER=2.3.2; JQUERY=2.2.4
    INSTALL_FLAGS=(--ignore-optional --non-interactive) ;;
  2.18|upgrade)
    FIXTURE=classic; CLI=2.18.2; SOURCE=2.18.2; EMBER=2.18.2; JQUERY=3.3.1
    INSTALL_FLAGS=(--ignore-optional --non-interactive) ;;
  3.28)
    FIXTURE=ember-3.28; CLI=3.28.6; SOURCE=3.28.12; EMBER=3.28.12; JQUERY=3.8.0
    INSTALL_FLAGS=(--non-interactive) ;;
  *)
    echo "$USAGE" >&2; exit 2 ;;
esac

# Ember 2.3.2 is not on npm (ember-source starts at 2.11), so the floor takes
# the builds published to this repository at tag 2.3.2.
EMBER_FLOOR_COMMIT=98e3bff9dbbbb7907b8e5ada7483ba0c16c18481
EMBER_FLOOR_URL="https://raw.githubusercontent.com/components/ember/$EMBER_FLOOR_COMMIT"
EMBER_FLOOR_FILES=(ember.debug.js ember.prod.js ember.min.js ember-runtime.js ember-template-compiler.js ember-testing.js)
JQUERY_FLOOR_URL=https://registry.npmjs.org/jquery/-/jquery-2.2.4.tgz

check_sha256() {
  if command -v sha256sum > /dev/null; then sha256sum -c "$1"; else shasum -a 256 -c "$1"; fi
}

integrity() {
  echo "sha512-$(openssl dgst -sha512 -binary "$1" | openssl base64 -A)"
}

# A module that fails to load can leave the test run waiting forever.
limit() { if command -v timeout > /dev/null; then timeout 600 "$@"; else "$@"; fi; }

# Replaces the installed Ember and jQuery builds with the floor versions. Both
# package.json files keep reporting what yarn installed, so the versions the
# browser reports in the acceptance test are the proof of what ran.
swap_floor_runtime() {
  local downloads="$WORK/floor-runtime" file jquery_dir
  mkdir -p "$downloads"
  for file in "${EMBER_FLOOR_FILES[@]}"; do
    curl -fsSL --retry 3 -o "$downloads/$file" "$EMBER_FLOOR_URL/$file"
  done
  curl -fsSL --retry 3 -o "$downloads/jquery-2.2.4.tgz" "$JQUERY_FLOOR_URL"
  (cd "$downloads" && check_sha256 "$ROOT/scripts/consumers/floor-runtime.sha256")

  for file in "${EMBER_FLOOR_FILES[@]}"; do
    cp "$downloads/$file" "node_modules/ember-source/dist/$file"
  done

  # ember-source takes jquery.js from the copy of jquery the app resolves.
  jquery_dir="$(node -p "require('path').dirname(require.resolve('jquery/package.json'))")"
  tar -xzf "$downloads/jquery-2.2.4.tgz" -C "$downloads"
  cp "$downloads/package/dist/jquery.js" "$downloads/package/dist/jquery.min.js" "$jquery_dir/dist/"
}

[ -f "$TARBALL" ] || { echo "No tarball at $TARBALL" >&2; exit 2; }
WORK_PARENT="${CONSUMER_DIR:-${TMPDIR:-/tmp}}"
mkdir -p "$WORK_PARENT"
WORK_PARENT="$(cd "$WORK_PARENT" && pwd -P)"
WORK="$(mktemp -d "$WORK_PARENT/ember-remodal-consumer.XXXXXXXX")"
APP="$WORK/app"
mkdir "$WORK/unpacked"
tar -xzf "$TARBALL" -C "$WORK/unpacked"
PACKED="$(node -p 'require(process.argv[1]).version' "$WORK/unpacked/package/package.json")"

echo "== consumer $CONSUMER: ember-remodal $PACKED, $(integrity "$TARBALL")"
echo "== node $(node --version), yarn $(yarn --version), work directory $WORK"
cp -R "$ROOT/scripts/consumers/$FIXTURE" "$APP"
cd "$APP"

echo "== installing the app from its lockfile"
yarn install --frozen-lockfile "${INSTALL_FLAGS[@]}" > "$WORK/install.log" 2>&1 \
  || { tail -30 "$WORK/install.log"; exit 1; }

TRIGGER='[id^=open-button-]'
write_expected() {
  mkdir -p tests/helpers
  cat > tests/helpers/expected.js <<EOF
export default {
  ember: '$EMBER',
  jquery: '$JQUERY',
  remodal: '$1',
  trigger: '$TRIGGER'
};
EOF
}

# Compare Yarn Classic's lockfile paragraphs except for the addon being upgraded.
other_locked_packages() {
  awk 'BEGIN { RS=""; ORS="\n\n" } !/^"ember-remodal@file:/ { print }' yarn.lock
}

if [ "$CONSUMER" = upgrade ]; then
  if [ "$(yarn config get ignore-engines)" = true ]; then
    echo 'The upgrade check requires Yarn engine checks to be enabled.' >&2
    exit 1
  fi
  TRIGGER='[data-test-id=openButton]'
  cp "$ROOT/scripts/consumers/upgrade-application.hbs" app/templates/application.hbs
  curl -fsSL --retry 3 https://registry.npmjs.org/ember-remodal/-/ember-remodal-2.18.0.tgz -o baseline-2.18.0.tgz
  echo 'd834f3aa5b21b16bb57474c45f2341dc9fee77e131c8cf04b7f0e0fc689bec52  baseline-2.18.0.tgz' > "$WORK/baseline.sha256"
  check_sha256 "$WORK/baseline.sha256"
  yarn add ember-remodal@file:./baseline-2.18.0.tgz "${INSTALL_FLAGS[@]}"
  other_locked_packages > "$WORK/baseline.lock"
  write_expected 2.18.0
  FILTER='the service opens and closes the modal'
  BROCCOLI_PERSISTENT_FILTER_CACHE_ROOT="$WORK/baseline-cache" limit ./node_modules/.bin/ember test --test-port "$PORT" --filter "$FILTER" | tee "$WORK/baseline.log"
  grep -q "^ok .*Acceptance | packed ember-remodal: $FILTER$" "$WORK/baseline.log"
else
  WORMHOLE=0.5.5
  if [ "$CONSUMER" = 3.28 ]; then WORMHOLE=0.6.1; fi
  yarn add --dev --exact "ember-wormhole@$WORMHOLE" "${INSTALL_FLAGS[@]}"
fi

# A content-specific relative filename keeps Yarn's local cache and the lockfile
# consistent across repacks and fresh installs.
PACK_NAME="ember-remodal-$(openssl dgst -sha256 "$TARBALL" | awk '{print $NF}').tgz"
cp "$TARBALL" "$PACK_NAME"
echo "== installing the tarball"
yarn add "ember-remodal@file:./$PACK_NAME" "${INSTALL_FLAGS[@]}" > "$WORK/add.log" 2>&1 \
  || { tail -30 "$WORK/add.log"; exit 1; }
if [ "$CONSUMER" = upgrade ]; then
  other_locked_packages > "$WORK/upgraded.lock"
  diff -u "$WORK/baseline.lock" "$WORK/upgraded.lock"
  mv node_modules "$WORK/previous-install"
  yarn install --frozen-lockfile "${INSTALL_FLAGS[@]}"
  test ! -d node_modules/ember-wormhole
fi
# yarn caches tarballs, so make sure the app got the code that was just packed.
diff -r -x node_modules "$WORK/unpacked/package" node_modules/ember-remodal \
  || { echo "The installed ember-remodal is not the packed one." >&2; exit 1; }

INSTALLED_CLI="$(node -p "require('ember-cli/package.json').version")"
INSTALLED_SOURCE="$(node -p "require('ember-source/package.json').version")"
if [ "$INSTALLED_CLI" != "$CLI" ] || [ "$INSTALLED_SOURCE" != "$SOURCE" ]; then
  echo "Expected ember-cli $CLI and ember-source $SOURCE, got $INSTALLED_CLI and $INSTALLED_SOURCE." >&2
  exit 1
fi

if [ "$CONSUMER" = floor ]; then
  echo "== swapping in the Ember $EMBER runtime and jQuery $JQUERY"
  swap_floor_runtime
fi

write_expected "$PACKED"

echo "== ember-cli $INSTALLED_CLI, expecting Ember $EMBER and jQuery $JQUERY in the browser"
# A cache from another run could hold templates another compiler produced.
export BROCCOLI_PERSISTENT_FILTER_CACHE_ROOT="$WORK/broccoli-cache"
limit ./node_modules/.bin/ember test --test-port "$PORT" 2>&1 | tee "$WORK/test.log"

# The run has to include every acceptance test, not merely exit clean.
RAN="$(grep -c '^ok .*Acceptance | packed ember-remodal: ' "$WORK/test.log" || true)"
if [ "$RAN" != 4 ]; then
  echo "Expected 4 passing packed ember-remodal tests, saw $RAN." >&2
  exit 1
fi

echo "== passed: consumer $CONSUMER, ember-remodal $PACKED on Ember $EMBER with jQuery $JQUERY"
