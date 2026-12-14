#!/bin/bash
# makes helper.zip (unzips to an "assignments-helper" folder) from helper/; run after changing anything in helper/ or lms.js
set -e; cd "$(dirname "$0")/.."
cp lms.js helper/lms.js
rm -rf /tmp/hb && mkdir -p /tmp/hb/assignments-helper && cp helper/manifest.json helper/*.js helper/*.html helper/*.png /tmp/hb/assignments-helper/
rm -f /tmp/hb/assignments-helper/build.sh; (cd /tmp/hb && rm -f helper.zip && TZ=UTC zip -qrX -D helper.zip assignments-helper && touch -d '2026-01-01' assignments-helper/*)
cp /tmp/hb/helper.zip helper.zip; echo "helper.zip: $(unzip -l helper.zip | tail -1)"
