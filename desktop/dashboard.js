'use strict';
// ---------- dashboard ----------
// one widget failing shows – in its own spot; the rest of the page still draws
function safe(f, ...a) { try { return f(...a); } catch (e) { console.error(f.name, e); return '<div class="card wfail"><span class="muted">–</span></div>'; } }
function renderDash(v) {
  const A = data.assignments, ws = addDays(weekStart(Date.now()), weekOff * 7), we = addDays(ws, 7), T = today();
  const wk = A.filter(a => a.t >= ws && a.t < we), done = wk.filter(a => a.d).length;
  { const k = 'w' + ws, now = wk.length ? done / wk.length : 0; if (WKP[k] != null && WKP[k] < 1 && wk.length && now >= 1) setTimeout(confetti, 200); WKP[k] = now; }   // the week's wheel just hit 100%
  const late = A.filter(a => !a.d && a.t < T && !isExtra(a.c)).sort((x, y) => x.t - y.t);
  const rel = weekOff === 0 ? 'this week' : weekOff === -1 ? 'last week' : weekOff === 1 ? 'next week' : weekOff > 0 ? 'in ' + weekOff + ' weeks' : -weekOff + ' weeks ago';
  let days = '';
  for (let i = 0; i < 7; i++) {
    const d0 = addDays(ws, i), list = wk.filter(a => D0(a.t) === d0).sort((x, y) => (x.d - y.d) || String(x.c).localeCompare(y.c));
    const left = list.filter(a => !a.d).length;
    days += `<div class="day${d0 === T ? ' today' : d0 < T ? ' past' : ''}" data-day="${d0}"><div class="dh"><span class="dn">${DAYS[new Date(d0).getDay()]}</span><span class="dd">${md(d0)}</span>${list.length ? `<span class="dc">${left ? left + ' left' : 'done'}</span>` : ''}</div>` +
      list.map(a => chipHtml(a)).join('') + '</div>';
  }
  const wn = weekNo(ws);
  v.innerHTML = `<div class="head"><h1>${esc(greet())}</h1><div class="tools">${GEDIT ? `<button class="btn gpen${GPLACE ? ' on' : ''}" data-act="gplus" title="add a widget">add</button><button class="btn tint" data-act="gedit">done</button>` : `<button class="btn" data-act="gedit" title="arrange widgets (e)">arrange</button><button class="btn tint" data-act="gnew" title="add an assignment (n)">add assignment</button>`}</div></div>
    ${gridHtml({ wk, done, rel })}
    ${!data.assignments.length && !data.historyOnly ? `<div class="card wkfirst">${firstHtml('your week fills in as you add assignments', ((data.setup || []).length ? 'import your syllabus dates and each one lands on its due day here; the wheel tracks how much of the week is done.' : 'start with your courses, then bring in what’s due.'), (data.setup || []).length ? 'paste' : 'add-course', (data.setup || []).length ? 'import your assignments' : 'add a course')}</div>` : ''}
    ${late.length ? `<div class="overdue"><div class="weekbar"><span class="t late">${late.length} overdue</span></div><div class="row">${late.map(a => chipHtml(a, true)).join('')}</div></div>` : ''}
    <div class="weekbar"><span class="t">${wn < 1 ? 'before the semester' : 'week ' + wn}</span>${weekOff ? '<button class="btn sm" data-act="wk0">this week</button>' : ''}
      <span class="r">${wk.length - done} to do<button class="iconbtn" data-act="wk-" aria-label="previous week">${IC.l}</button><button class="iconbtn" data-act="wk+" aria-label="next week">${IC.r}</button></span></div>
    <div class="days">${days}</div>
    <div class="pair">${Array.isArray(data.ra) ? safe(raHtml, raAll ? 0 : 8) : ''}${isOwner() ? safe(todoHtml, tdAll ? 0 : 8) : ''}</div>`;   // ra tasks only for a sheet with an RA tab
}
function wheelCourses(wk) { const seen = []; wk.forEach(a => { if (!seen.includes(a.c) && a.c && !blankCls(a.c)) seen.push(a.c); }); return seen.sort(); }
// week wheel. When the same week's rings re-render with a different count (e.g. 4/6 → 5/6), only the changed ring moves, from where it was.
let DW = null, dwTok = 0;
function wheelSvg(wk) {
  const R = 96, CUT = .4, MAXT = 26, GAP = 2.5, cs = wheelCourses(wk);
  if (!cs.length) { DW = null; return `<circle cx="100" cy="100" r="${R - 9}" fill="none" stroke-width="18" stroke="var(--track)"/>`; }
  const th = Math.min(MAXT, R * (1 - CUT) / cs.length);
  const rings = cs.map((c, i) => { const mine = wk.filter(a => a.c === c); return { rad: R - i * th - th / 2, w: Math.max(th - GAP, 2), col: colorFor(c), pct: mine.filter(a => a.d).length / mine.length }; });
  const arc = (g, p) => {
    if (p >= .999) return `<circle cx="100" cy="100" r="${g.rad}" fill="none" stroke="${g.col}" stroke-width="${g.w}"/>`;
    if (p <= .001) return '';
    const t1 = p * 2 * Math.PI, r1 = g.rad - g.w / 2, r2 = g.rad + g.w / 2, tc = Math.max(t1 - Math.min(.41 * g.w / g.rad, t1 * .6), 0), big = tc > Math.PI ? 1 : 0;
    const P = (r, t) => (100 + r * Math.sin(t)).toFixed(2) + ' ' + (100 - r * Math.cos(t)).toFixed(2);
    return `<path d="M${P(r2, 0)}A${r2} ${r2} 0 ${big} 1 ${P(r2, tc)}L${P(g.rad, t1)}L${P(r1, tc)}A${r1} ${r1} 0 ${big} 0 ${P(r1, 0)}Z" fill="${g.col}"/>`;
  };
  const arcs = ps => rings.map((g, i) => `<g data-ri="${i}">${arc(g, ps[i])}</g>`).join(''), to = rings.map(g => g.pct);
  const geo = weekOff + '|' + rings.map(g => g.rad.toFixed(2) + g.col).join(',');
  const from = DW && DW.geo === geo && DW.pcts.some((p, i) => Math.abs(p - to[i]) > 1e-6) ? DW.shown.slice() : null;
  DW = { geo, pcts: to, shown: from || to.slice() };
  if (from) { const tok = ++dwTok, t0 = performance.now();
    const step = now => { const g = document.getElementById('dwg'); if (tok !== dwTok || !g) return; const q = Math.min((now - t0) / 650, 1), e = 1 - Math.pow(1 - q, 3), ps = to.map((t, i) => from[i] + (t - from[i]) * e);
      g.innerHTML = arcs(ps); DW.shown = ps; if (q < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); }
  return rings.map((g, i) => `<circle data-ri="${i}" cx="100" cy="100" r="${g.rad}" fill="none" stroke-width="${g.w}" stroke="var(--track)"/>`).join('') + `<g id="dwg">${arcs(from || to)}</g>`;
}
