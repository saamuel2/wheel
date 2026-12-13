#!/usr/bin/env bash
# Static checks (T5, T8): every script parses, inline <script> blocks parse, and a release that changes the
# app shell also bumps the service worker's cache name (otherwise installed phones keep the old build).
set -euo pipefail
for f in *.js backend/*.gs; do [ -f "$f" ] || continue; cp "$f" /tmp/chk.js; node --check /tmp/chk.js || { echo "::error file=$f::does not parse"; exit 1; }; done
for f in *.html; do node -e '
  const s = require("fs").readFileSync(process.argv[1], "utf8"); let i = 0;
  for (const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) { i++; try { new (require("vm").Script)(m[1]); } catch (e) { console.log(`::error file=${process.argv[1]}::inline script ${i}: ${e.message}`); process.exit(1); } }' "$f"; done
if git rev-parse HEAD~1 >/dev/null 2>&1; then
  shell=$(git diff --name-only HEAD~1 HEAD -- '*.html' '*.js' '*.webmanifest' ':!tests/*' ':!sw.js' ':!changelog.js' | wc -l)
  if [ "$shell" -gt 0 ] && ! git diff HEAD~1 HEAD -- sw.js | grep -q "^+const CACHE"; then
    echo "::error file=sw.js::app files changed but the service worker's CACHE name didn't — bump wheel-shell-vN so phones pick up the new build"; exit 1; fi
fi
echo "static checks passed"
