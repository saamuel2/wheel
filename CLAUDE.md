# Working on this repo (keep token use low)

- Read FILEMAP.md first. Don't explore the repo.
- If you can't tell which screen, element or behaviour I mean, or what done should look like, ask me 1-3 short questions before changing anything. Never guess.
- Grep before reading. Read only the line ranges you need, never whole files.
- Don't re-read a file you already read in this chat unless it changed.
- Every release: run `python3 tools/release.py d10.4 m9.4` (name only the apps that changed). It sets `const BUILD`, bumps `CACHE` in sw.js and stamps every script/stylesheet tag with `?v=<build>` so browsers never mix a new page with old files. Never edit BUILD by hand. Add any new file to sw.js's SHELL list and to FILEMAP.md; new script tags get stamped by the release script.
- After pushing, check the live site serves the new build (`gh run list` for the pages deploy, then the live desktop.html's BUILD) before telling me it's live.
- Push to GitHub (main) after every build that passes the checks.
- Desktop scripts load in order, and a function only hoists inside its own file. Code that runs at load must only call functions from the same or an earlier file.
- Check with `bash tests/static.sh` and `node tests/smoke.js` (serve first: `python3 -m http.server 8765 &`; set `CHROME=/usr/bin/google-chrome` if Playwright's browser isn't installed). Report the text results.
- Screenshot only the screens you changed, at one width and in one theme, unless asked for a full visual pass.
- Reply briefly: what changed, the build number, anything to test.
