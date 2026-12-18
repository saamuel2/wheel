#!/usr/bin/env bash
# Builds the site that GitHub Pages serves, into _site/ (the pages workflow runs this on every push to main).
# The repo keeps the readable source; the site gets minified copies:
#   - every .js file: comments and whitespace gone, local names shortened (global function names are kept,
#     because the desktop scripts call each other's functions across files)
#   - every .css file: minified
#   - html files are copied as they are (their inline scripts stay readable)
# Never served: the backend, tests, tools, the engine's dev scripts, the helper's source (helper.zip is), workflows, notes.
# Run locally: bash tools/build.sh, then serve _site/ and run the checks against it with BASE=http://localhost:8766/
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site && mkdir _site
tar --exclude=./.git --exclude=./.github --exclude=./_site --exclude=./node_modules --exclude=./backend --exclude=./duty/backend \
    --exclude=./tests --exclude=./tools --exclude=./engine --exclude=./helper --exclude='./*.md' -cf - . | tar -xf - -C _site
TERSER="npx --yes terser@5.36.0" CSSO="npx --yes csso-cli@4.0.2"
n=0
while IFS= read -r f; do
  $TERSER "$f" --compress passes=2 --mangle --comments false --ecma 2020 -o "$f.min" && mv "$f.min" "$f"; n=$((n+1))
done < <(find _site -name '*.js' -type f)
while IFS= read -r f; do $CSSO -i "$f" -o "$f.min" && mv "$f.min" "$f"; done < <(find _site -name '*.css' -type f)
touch _site/.nojekyll
echo "built _site: $n scripts minified, $(du -sh _site | cut -f1)"
