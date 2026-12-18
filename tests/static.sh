#!/usr/bin/env bash
# Static checks (T5, T8): every script parses, inline <script> blocks parse, and a release that changes the
# app shell also bumps the service worker's cache name (otherwise installed phones keep the old build).
set -euo pipefail
for f in *.js desktop/*.js app/*.js backend/*.gs; do [ -f "$f" ] || continue; cp "$f" /tmp/chk.js; node --check /tmp/chk.js || { echo "::error file=$f::does not parse"; exit 1; }; done
for f in *.html; do node -e '
  const s = require("fs").readFileSync(process.argv[1], "utf8"); let i = 0;
  for (const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) { i++; try { new (require("vm").Script)(m[1]); } catch (e) { console.log(`::error file=${process.argv[1]}::inline script ${i}: ${e.message}`); process.exit(1); } }' "$f"; done
# the chrome helper: helper/*.js parse, its lms.js is the app's, and helper.zip holds exactly what's in helper/ (helper/build.sh)
for f in helper/*.js; do cp "$f" /tmp/chk.js; node --check /tmp/chk.js || { echo "::error file=$f::does not parse"; exit 1; }; done
cmp -s lms.js helper/lms.js || { echo "::error file=helper/lms.js::differs from lms.js — run helper/build.sh"; exit 1; }
node -e 'JSON.parse(require("fs").readFileSync("helper/manifest.json","utf8"))' || { echo "::error file=helper/manifest.json::not json"; exit 1; }
rm -rf /tmp/hz && mkdir /tmp/hz && unzip -q helper.zip -d /tmp/hz
for f in helper/manifest.json helper/*.js helper/*.html helper/*.png; do cmp -s "$f" "/tmp/hz/assignments-helper/$(basename "$f")" || { echo "::error file=helper.zip::out of date ($f) — run helper/build.sh"; exit 1; }; done
if git rev-parse HEAD~1 >/dev/null 2>&1; then
  shell=$(git diff --name-only HEAD~1 HEAD -- '*.html' '*.js' '*.webmanifest' ':!tests/*' ':!sw.js' ':!changelog.js' | wc -l)
  if [ "$shell" -gt 0 ] && ! git diff HEAD~1 HEAD -- sw.js | grep -q "^+const CACHE"; then
    echo "::error file=sw.js::app files changed but the service worker's CACHE name didn't — bump wheel-shell-vN so phones pick up the new build"; exit 1; fi
fi
echo "static checks passed"

# every local script and stylesheet in a page carries ?v=<that page's build>, so a new page never runs old files (run tools/release.py)
for page in desktop.html app.html; do
  v=$(grep -oE "const BUILD = '[a-z]?[0-9.]+" "$page" | sed "s/.*'//")
  bad=$(grep -oE '(src|href)="[^"h/][^"]*\.(js|css)[^"]*"' "$page" | grep -v "?v=$v\"" || true)
  [ -z "$bad" ] || { echo "::error file=$page::files not stamped with ?v=$v (run python3 tools/release.py): $bad"; exit 1; }
done
