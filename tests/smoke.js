// Smoke test for every push (T8): loads both apps in demo mode, visits each page,
// and fails on a script error, a Content-Security-Policy refusal, or a serious/critical accessibility problem.
// Run locally: python3 -m http.server 8765 & node tests/smoke.js
const { chromium, devices } = require('playwright'); const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'), BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const fail = [];
  const watch = (p, tag) => { p.on('pageerror', e => fail.push(`${tag}: script error: ${e.message}`)); p.on('console', m => { if (/Content Security Policy|Refused to (load|execute|connect)/i.test(m.text())) fail.push(`${tag}: ${m.text().slice(0, 160)}`); }); };
  const axe = async (p, tag) => { await p.addScriptTag({ content: AXE }).catch(() => {}); const v = await p.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'], rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })).violations.filter(x => x.impact === 'critical' || x.impact === 'serious').map(x => x.id + ' ×' + x.nodes.length + ' ' + x.nodes[0].target.join(' '))); v.forEach(x => fail.push(`${tag}: a11y ${x}`)); };
  for (const th of ['elegant', 'default']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); await ctx.addInitScript(t => localStorage.setItem('wheel-theme', t), th);
    const d = await ctx.newPage(); watch(d, 'desktop/' + th); await d.goto(BASE + 'desktop.html?demo=1'); await d.waitForTimeout(1500);
    for (const v of ['dash', 'sheet', 'grades', 'att', 'settings']) { await d.evaluate(v => go(v), v); await d.waitForTimeout(250); await axe(d, `desktop/${th}/${v}`); }
    await ctx.close();
    const mc = await b.newContext({ ...devices['iPhone 13'] }); await mc.addInitScript(t => localStorage.setItem('wheel-theme', t), th);
    const m = await mc.newPage(); watch(m, 'phone/' + th); await m.goto(BASE + 'app.html?demo=1'); await m.waitForTimeout(1500);
    for (const t of ['view-dashboard', 'view-assignments', 'view-grades', 'view-attendance', 'view-settings']) { await m.evaluate(t => document.querySelector(`.nav-item[data-target="${t}"]`).click(), t); await m.waitForTimeout(250); await axe(m, `phone/${th}/${t}`); }
    await mc.close();
  }
  for (const u of ['index.html', 'privacy.html']) { const p = await b.newPage(); watch(p, u); await p.goto(BASE + u); await p.waitForTimeout(500); await p.close(); }
  await b.close();
  if (fail.length) { console.error([...new Set(fail)].join('\n')); process.exit(1); } console.log('smoke test passed');
})();
