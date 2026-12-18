# Working on this repo (keep token use low)

- Read FILEMAP.md first. Don't explore the repo.
- If you can't tell which screen, element or behaviour I mean, or what done should look like, ask me 1-3 short questions before changing anything. Never guess.
- Grep before reading. Read only the line ranges you need, never whole files.
- Don't re-read a file you already read in this chat unless it changed.
- Every release: bump `const BUILD` in desktop.html and/or app.html (it stays in the html; the update check reads it there), and bump `CACHE` in sw.js. Add any new file to sw.js's SHELL list and to FILEMAP.md.
- Desktop scripts load in order, and a function only hoists inside its own file. Code that runs at load must only call functions from the same or an earlier file.
- Check with `bash tests/static.sh` and `node tests/smoke.js` (serve first: `python3 -m http.server 8765 &`; set `CHROME=/usr/bin/google-chrome` if Playwright's browser isn't installed). Report the text results.
- Screenshot only the screens you changed, at one width and in one theme, unless asked for a full visual pass.
- Reply briefly: what changed, the build number, anything to test.
