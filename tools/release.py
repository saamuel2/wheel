#!/usr/bin/env python3
"""Release: python3 tools/release.py [d10.4] [m9.4]
Sets BUILD in desktop.html / app.html (only the ones you name), bumps CACHE in sw.js, and stamps every
local <script src> and stylesheet <link href> in both pages with ?v=<that page's build>. The stamp makes
the browser fetch the new file instead of its saved copy, so a new page never runs old scripts."""
import re, sys, datetime, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
today = datetime.date.today(); day = f"{today.month}/{today.day}"
args = sys.argv[1:]
for page, pre in (('desktop.html', 'd'), ('app.html', 'm')):
    p = root / page; s = p.read_text()
    new = next((a for a in args if a.startswith(pre)), None)
    if new: s = re.sub(r"const BUILD = '[^']*'", f"const BUILD = '{new} ({day})'", s, count=1)
    v = re.search(r"const BUILD = '([a-z]?[\d.]+)", s).group(1)
    s = re.sub(r'((?:src|href)="(?!https?:|//|data:)[^"?]+\.(?:js|css))(?:\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', s)
    p.write_text(s); print(page, v)
sw = root / 'sw.js'; t = sw.read_text()
n = int(re.search(r"wheel-shell-v(\d+)", t).group(1)) + (1 if args else 0)
sw.write_text(re.sub(r"wheel-shell-v\d+", f"wheel-shell-v{n}", t, count=1)); print('sw.js', f'wheel-shell-v{n}')
