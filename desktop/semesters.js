'use strict';
// ---------- looking back ----------
const termIdx = t => termList().indexOf(t);
function isPastTerm(t) { const c = termCur(); if (!t.sheet) return true; if (t.status === 'finished') return true; return !!(c && t.start && c.start && t.start < c.start); }
const REPDATA = {}, RCOPEN = {};
function loadReport(t) {
  if (!t.sheet || REPDATA[t.id] || t.id === (data && data.term)) return;
  if (DEMO) { REPDATA[t.id] = Object.assign(demoData(), { term: t.id }); return; }
  REPDATA[t.id] = { loading: true };
  apiGet({ term: t.id })
    .then(d => { REPDATA[t.id] = d.error ? { error: d.error } : d; if (RCSEL === t.id) renderAll(); })
    .catch(() => { REPDATA[t.id] = { error: 'couldn’t reach the sheet' }; if (RCSEL === t.id) renderAll(); });
}
// grades for another semester's data, worked out the same way as the open one
function liveFor(d) { const keepD = data, keepL = LIVE, keepT = TEST; data = d; LIVE = null; TEST = {}; let L = null; try { L = live(); } catch (e) { L = null; } data = keepD; LIVE = keepL; TEST = keepT; return L; }
function sheetReportHtml(t) {
  const d = REPDATA[t.id]; if (!d || d.loading) return '<div class="muted sxnone">loading…</div>'; if (d.error) return `<div class="muted sxnone">${esc(d.error)}</div>`;
  return reportFromL(t, liveFor(d));
}
function reportFromL(t, L) {
  if (!L) return '<div class="muted sxnone">–</div>';
  const off = {}; termReport(t).rows.forEach(r => { if (r.letter) off[String(r.code).replace(/\s+/g, '').toLowerCase()] = r.letter; });   // official letters, once a term is finished
  const C = L.courses, cr = C.reduce((a, c) => a + (+c.credits > 0 ? +c.credits : 0), 0);
  return `<div class="card sgrp">${C.map(c => { const k = t.id + ':' + c.code, o = RCOPEN[k], col = colorFor(c.code), let_ = off[c.code] || c.letter || '–';
      return `<button class="row prow" data-act="rc-x" data-k="${esc(k)}"><b class="rcode" style="color:${ink(col)}">${esc(spaceCode(c.code))}</b><span class="grow">${esc(c.name || '')}</span><span class="muted">${c.raw != null ? f2(c.raw) : '–'}</span><b class="rlet">${esc(let_)}</b><span class="chev${o ? ' dn' : ''}">${IC.r}</span></button>` +
        (o ? `<div class="rcats">${(c.cats || []).filter(x => x.kind === 'normal' || x.pct != null).map(x => `<div class="row"><span class="grow">${esc(x.name)}</span><span class="muted">${x.share ? Math.round(x.share * 100) + '%' : ''}</span><span class="muted">${x.att ? esc(attTxt(x.att)) : x.graded != null ? x.graded + (x.poss ? ' of ' + x.poss : '') : ''}</span><b class="rlet">${x.pct != null ? f2(x.pct) : '–'}</b></div>`).join('') || '<div class="row"><span class="muted">–</span></div>'}</div>` : ''); }).join('')}</div>`;
}
// term gpa and overall gpa, oldest term first: finished terms from GPA history, the open term live
function gpaSeries() {
  const out = []; let P = 0, H = 0, P2 = 0; const L = live();   // P2: the same with A+ counted as 4.00
  termList().forEach(t => {
    let pts = 0, hrs = 0, pts2 = 0;
    if (t.id === (data && data.term) && L && !data.historyOnly && t.status !== 'finished') L.courses.forEach(c => { const cr = +c.credits; if (cr > 0 && c.gp != null && !c.passFail) { pts += c.gp * cr; pts2 += Math.min(c.gp, 4) * cr; hrs += cr; } });
    else termReport(t).rows.forEach(r => { if (r.hours > 0 && r.gp != null && r.gp !== '') { pts += r.gp * r.hours; pts2 += Math.min(r.gp, 4) * r.hours; hrs += r.hours; } });
    if (!hrs) return; P += pts; H += hrs; P2 += pts2; out.push({ hours: H, name: t.name, id: t.id, term: pts / hrs, overall: P / H, unw: P2 / H, live: t.id === (data && data.term) });
  });
  return out;
}
const CHART_COLS = { default: ['#0A84FF', '#D9714A', '#9A62D8'], light: ['#007AFF', '#D9714A', '#8A5AC8'], elegant: ['#2E7D52', '#5A62B8', '#B8608F'], moody: ['#78A04A', '#CC5C7C', '#6C8BDA'] };   // checked for colorblind separation per theme
function gpaWidget() {
  const S = gpaSeries(), C = chartCols(CHART_COLS[THEME] || CHART_COLS.default);
  const ser = [['term', 'term gpa', C[0], gpaDash('term')], ['overall', 'overall gpa', C[1], gpaDash('overall')], ['unw', 'unweighted', C[2], gpaDash('unw')]].filter(x => x[0] !== 'unw' || SCHOOL().aplus);   // no a+ (unc): "unweighted" would be the same line   // patterns on: own dash + marker each
  const head = `<div class="sgl">gpa</div>`;
  if (S.length < 1) return head + '<div class="card sgrp wcard"><div class="row"><span class="muted">–</span></div></div>';
  const W = 500, Hh = 290, l = 34, r = 52, top = 14, bot = 30, vals = S.flatMap(x => [x.term, x.overall, x.unw]);
  const lo = Math.min(3.6, Math.floor((Math.min(...vals) - .05) * 5) / 5), hi = Math.max(4.4, Math.ceil((Math.max(...vals) + .05) * 5) / 5), n = S.length, X = i => n === 1 ? (l + W - r) / 2 : l + i * (W - l - r) / (n - 1), Y = v => top + (hi - v) / (hi - lo) * (Hh - top - bot);
  const gs = hi - lo > 1.2 ? .4 : .2, grid = []; for (let g = Math.ceil(lo / gs - 1e-9) * gs; g <= hi + 1e-9; g += gs) grid.push(`<line x1="${l}" x2="${W - r}" y1="${Y(g)}" y2="${Y(g)}" class="tgrid"/><text x="${l - 8}" y="${Y(g) + 4}" class="tax" text-anchor="end">${g.toFixed(1)}</text>`);
  const lines = ser.map(([k, , c, dash]) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''} points="${S.map((x, i) => X(i) + ',' + Y(x[k])).join(' ')}"/>` +
    S.map((x, i) => gpaMark(k, X(i), Y(x[k]), 4.5, c, ` class="tdot" data-i="${i}" stroke="var(--card)" stroke-width="2"`)).join('')).join('');
  const last = S[n - 1], labs = ser.map(([k, , c]) => ({ v: last[k], y: Y(last[k]), c })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 14) labs[i].y = labs[i - 1].y + 14;
  const step = n > 1 ? (W - l - r) / (n - 1) : W - l - r;
  const hits = S.map((x, i) => `<rect class="thit" x="${X(i) - step / 2}" y="${top}" width="${step}" height="${Hh - top - bot}" data-i="${i}" data-x="${X(i)}" data-tt="${esc([x.name + (x.live ? ' (so far)' : ''), x.term.toFixed(3), x.overall.toFixed(3), x.unw.toFixed(3)].join('|'))}"/>`).join('');
  return head + `<div class="card sgrp wcard tchart"><div class="tleg">${ser.map(([k, lab, c, dash]) => `<span>${a11yOn('pat') ? gpaKey(k, c) : `<i class="${dash ? 'dash' : ''}" style="--c:${c};--ci:${ink(c)}"></i>`}${lab}</span>`).join('')}</div>
    <div class="twrap"><svg viewBox="0 0 ${W} ${Hh}" class="tsvg" role="img" aria-label="term, overall and unweighted gpa by semester">${grid.join('')}
      ${S.map((x, i) => `<text x="${X(i)}" y="${Hh - 8}" class="tax" text-anchor="middle">${esc(x.name)}</text>`).join('')}
      <line class="tcross" x1="0" x2="0" y1="${top}" y2="${Hh - bot}"/>${lines}
      ${labs.map(o => `<text x="${W - r + 10}" y="${o.y + 4}" class="tval">${o.v.toFixed(2)}</text>`).join('')}${hits}</svg>
      <div class="ttip"></div></div>
    <div class="gkeys">${[['overall', last.overall.toFixed(3)]].concat(SCHOOL().aplus ? [['unweighted', last.unw.toFixed(3)]] : []).concat([['hours', String(last.hours)], [last.live ? 'this term' : last.name, last.term.toFixed(3)]]).map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div></div>`;
}
function reportWidget() {
  const T = termList(), on = data && data.term, t = T.find(x => x.id === (RCSEL || on)) || T.find(x => x.id === on);
  const head = `<div class="sgl">report card</div>`;
  if (!t) return head + '<div class="card sgrp wcard"><div class="row"><span class="muted">–</span></div></div>';
  const isOpen = t.id === on && !(data && data.historyOnly);
  const body = isOpen ? reportFromL(t, live()) : t.sheet ? sheetReportHtml(t) : reportHtml(t);
  return head + `<div class="card sgrp wcard rcw"><div class="row rchd"><b class="rcname">${esc(t.name)}</b><span class="grow"></span>${t.id !== on && t.sheet ? `<button class="btn sm" data-act="term-open" data-id="${esc(t.id)}">open semester</button>` : isOpen ? `<button class="btn sm${t.status !== 'finished' && (t.exams || t.ldoc) && fromYmd(t.exams || t.ldoc) < today() ? ' tint' : ''}" data-act="fin-open" title="confirm each course’s final letter for your gpa">${t.status === 'finished' ? 'update finals' : 'finish semester'}</button>` : ''}</div>${body}</div>`;
}
function semCards() {
  const T = termList(), S = gpaSeries(), on = data && data.term, sel = RCSEL || on, md2 = y => y ? md(fromYmd(y)) : '';
  return `<div class="sgl">semesters</div><div class="semcards">${T.slice().reverse().map(t => { const g = S.find(x => x.id === t.id), st = t.id === on ? 'open' : t.status === 'current' ? 'current' : t.status === 'finished' || !t.sheet ? 'finished' : 'upcoming';
      const cr = t.id === on ? ((data && data.setup) || []).reduce((a, x) => a + (x.cfg && +x.cfg.credits || 0), 0) : termReport(t).total;
      return `<button class="card semcard${t.id === sel ? ' on' : ''}" data-act="term" data-id="${esc(t.id)}"><span class="smn">${esc(t.name)}</span><span class="sms">${t.start && st === 'upcoming' ? 'starts ' + md2(t.start) : st}</span>
        <span class="smg"><b>${g ? g.term.toFixed(2) : '–'}</b><i>${cr ? cr + ' hours' : ''}</i></span></button>`; }).join('')}
    ${data ? `<button class="card semcard semnew" data-act="nt-open"><span class="stile">${IC.plus}</span><span class="smn">new semester</span></button>` : ''}${data && (CLOUD() || DEMO) ? `<button class="card semcard semnew" data-act="past-open"><span class="stile">${IC.plus}</span><span class="smn">earlier semesters</span></button>` : ''}</div>`;
}
// ---------- earlier semesters: from an nc state unofficial transcript, or just the totals ----------
let PAST = { mode: 'tr', text: '', hours: '', points: '', gpa: '', res: null, busy: false, err: '' };
function pastPrev() {
  const R = PAST.res; if (!R) return '<p class="muted">the semesters it finds show up here before anything is added.</p>';
  const have = new Set(termList().map(t => (t.gpaTerm || '').toUpperCase()));
  return (R.terms.length ? `<div class="pastl">${R.terms.map(t => `<div class="row"><span><b>${esc(t.name)}</b><span class="muted" style="margin-left:8px">${t.rows.length} course${t.rows.length === 1 ? '' : 's'} · ${t.hours} hours${have.has(t.key) ? ' · already here, will be updated' : ''}</span></span><span>${(t.points / t.hours).toFixed(3)}</span></div>`).join('')}</div>` : '') +
    (R.cum ? `<p class="muted">transcript total: ${R.cum.hours} gpa hours, ${R.cum.gpa.toFixed(3)} gpa</p>` : '') + R.problems.map(p => `<p class="reerr">${esc(p)}</p>`).join('');
}
function pastBody() {
  const sc = SCHOOL();
  if (sc.transcript === 'connectcarolina') {   // unc: the transcript pdf itself (two columns don't survive copy and paste), or the totals
    const tabs = `<div class="seg" style="margin-bottom:12px">${[['tr', 'your transcript (pdf)'], ['tot', 'just the totals']].map(([k, l]) => `<button class="${PAST.mode === k ? 'on' : ''}" data-act="past-mode" data-m="${k}">${l}</button>`).join('')}</div>`;
    const howto = `<p class="pasth">already partway through college? your overall gpa needs your earlier semesters. in <a href="${esc(sc.portal.url)}" target="_blank" rel="noopener">connectcarolina</a>, open your <b>unofficial transcript</b> and save it as a pdf.</p>`;
    const body = PAST.mode === 'tr'
      ? `${howto}<p class="pasth">choose that pdf. the app reads each semester’s courses, hours and grades on this computer (it isn’t uploaded anywhere), and checks them against the transcript’s own totals.</p>
         <label class="btn sm tint pastpick">${PAST.busy ? 'reading…' : PAST.res ? 'choose a different pdf' : 'choose the pdf'}<input type="file" id="past-pdf" accept="application/pdf,.pdf" hidden></label><div id="past-prev">${pastPrev()}</div>`
      : `${howto}<p class="pasth">near the end it lists your cumulative totals: gpa hours and quality points (or your cumulative gpa). enter them here. use this <i>or</i> the pdf, not both, or those semesters count twice.</p>
         <div class="row"><span>gpa hours</span><input class="txt" id="past-hours" inputmode="decimal" value="${esc(PAST.hours)}" placeholder="like 64"></div>
         <div class="row"><span>quality points</span><input class="txt" id="past-points" inputmode="decimal" value="${esc(PAST.points)}" placeholder="like 236.5"></div>
         <div class="row"><span>or cum gpa</span><input class="txt" id="past-gpa" inputmode="decimal" value="${esc(PAST.gpa)}" placeholder="like 3.695"></div>`;
    const ok = PAST.mode === 'tr' ? PAST.res && PAST.res.terms.length : +PAST.hours > 0 && (+PAST.points > 0 || +PAST.gpa > 0);
    return tabs + body + `<div class="sxact">${PAST.err ? `<span class="reerr" style="margin-right:auto">${esc(PAST.err)}</span>` : ''}<button class="btn tint" data-act="past-go"${ok && !PAST.busy ? '' : ' disabled'}>${PAST.busy && PAST.res ? 'adding…' : PAST.mode === 'tr' && PAST.res && PAST.res.terms.length ? 'add ' + PAST.res.terms.length + ' semester' + (PAST.res.terms.length === 1 ? '' : 's') : 'add'}</button></div>`;
  }
  const tabs = `<div class="seg" style="margin-bottom:12px">${[['tr', 'paste your transcript'], ['tot', 'just the totals']].map(([k, l]) => `<button class="${PAST.mode === k ? 'on' : ''}" data-act="past-mode" data-m="${k}">${l}</button>`).join('')}</div>`;
  const howto = `<p class="pasth">already partway through college? your overall gpa needs your earlier semesters. in <a href="https://mypack.ncsu.edu" target="_blank" rel="noopener">mypack</a>, open <b>academic records › view unofficial transcript</b>. it opens as a pdf.</p>`;
  const body = PAST.mode === 'tr'
    ? `${howto}<ol class="pasto"><li>click in the pdf, select all (${/Mac/.test(navigator.platform) ? '⌘A' : 'ctrl+A'}) and copy.</li><li>paste it here. the app finds each semester’s courses, hours and grades, and checks them against the transcript’s own gpa.</li></ol>
       <textarea class="txt pastt" id="past-text" placeholder="paste the whole transcript" spellcheck="false">${esc(PAST.text)}</textarea><div id="past-prev">${pastPrev()}</div>`
    : `${howto}<p class="pasth">the last line of the transcript, <b>cum totals</b>, lists four numbers: attempted, earned, gpa hours and points. enter the last two. (or the gpa hours and the cum gpa.) use this <i>or</i> the transcript, not both, or those semesters count twice.</p>
       <div class="row"><span>gpa hours</span><input class="txt" id="past-hours" inputmode="decimal" value="${esc(PAST.hours)}" placeholder="like 64"></div>
       <div class="row"><span>points</span><input class="txt" id="past-points" inputmode="decimal" value="${esc(PAST.points)}" placeholder="like 251.33"></div>
       <div class="row"><span>or cum gpa</span><input class="txt" id="past-gpa" inputmode="decimal" value="${esc(PAST.gpa)}" placeholder="like 3.927"></div>`;
  const ok = PAST.mode === 'tr' ? PAST.res && PAST.res.terms.length : +PAST.hours > 0 && (+PAST.points > 0 || +PAST.gpa > 0);
  return tabs + body + `<p class="blurb muted pasth">mypack shows gpa capped at 4.000. the app shows that as “unweighted”, next to the gpa with a+ counted as 4.333.</p>
    <div class="sxact">${PAST.err ? `<span class="reerr" style="margin-right:auto">${esc(PAST.err)}</span>` : ''}<button class="btn tint" data-act="past-go"${ok && !PAST.busy ? '' : ' disabled'}>${PAST.busy ? 'adding…' : PAST.mode === 'tr' && PAST.res && PAST.res.terms.length ? 'add ' + PAST.res.terms.length + ' semester' + (PAST.res.terms.length === 1 ? '' : 's') : 'add'}</button></div>`;
}
async function pastGo() {
  let terms;
  if (PAST.mode === 'tr') terms = PAST.res.terms.map(t => ({ key: t.key, name: t.name, start: t.start, rows: t.rows }));
  else { const h = +PAST.hours, gp = +PAST.points > 0 ? +PAST.points / h : +PAST.gpa; terms = [{ key: 'EARLY', name: 'before this app', start: '1900-01-01', rows: [{ code: 'earlier', name: 'earlier semesters', hours: h, gp: Math.round(gp * 1000) / 1000 }] }]; }
  PAST.busy = true; PAST.err = ''; renderPop();
  try { const r = await apiSend({ action: 'history_import', terms }); if (!r || !r.ok) throw new Error((r && r.error) || 'couldn’t add them'); PAST = { mode: 'tr', text: '', hours: '', points: '', gpa: '', res: null, busy: false, err: '' }; closePop(); if (PAST_CB) { const cb = PAST_CB; PAST_CB = null; load(true).then(cb).catch(cb); } toast('added: your overall gpa now includes them'); load(true); }
  catch (e) { PAST.busy = false; PAST.err = e.message; renderPop(); }
}
// ---------- finish semester: confirm each course's official letter, then it goes to the gpa record ----------
const LETTERS_ALL = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'];
function finOpen() {
  const t = termNow(), L = live(); if (!t || !L) return;
  const done = {}; termReport(t).rows.forEach(r => { if (r.letter) done[String(r.code).replace(/\s+/g, '').toLowerCase()] = r; });
  const full = c => { const x = ((data && data.setup) || []).find(y => y.code === c.code); return (x && x.cfg && x.cfg.full) || c.name || ''; };
  FIN = { term: t.id, rows: L.courses.filter(c => +c.credits > 0).map(c => { const d = done[c.code];
    return { code: c.code, name: full(c), hours: +c.credits, pf: !!c.passFail, raw: c.raw, calc: c.letter || '', letter: d ? d.letter : (c.letter || ''), grade: d && d.grade != null && d.grade !== '' ? d.grade : c.raw != null ? +Number(c.raw).toFixed(2) : '' }; }) };
}
function finGpa(rows) { let p = 0, h = 0; rows.forEach(r => { const g = GP_OF[r.letter]; if (g != null && r.hours > 0) { p += g * r.hours; h += r.hours; } }); return { p, h, gpa: h ? p / h : null }; }
const GP_OF = Object.fromEntries(LETTER_GP);   // letter → grade points
function finishHtml() {
  const t = termList().find(x => x.id === FIN.term) || {}, calc = finGpa(FIN.rows.map(r => Object.assign({}, r, { letter: r.calc }))), off = finGpa(FIN.rows);
  let P = 0, H = 0; termList().forEach(x => { if (x.id === FIN.term) return; termReport(x).rows.forEach(r => { if (r.hours > 0 && r.gp != null && r.gp !== '') { P += r.gp * r.hours; H += r.hours; } }); });
  const ov = (a) => H + a.h ? ((P + a.p) / (H + a.h)).toFixed(3) : '–', f3 = v => v == null ? '–' : v.toFixed(3), ch = (a, b) => a === b ? 'same' : (+b > +a ? 'up' : 'down');
  return `<div class="rehd2"><button class="iconbtn" data-act="fin-x" aria-label="back">${IC.l}</button><span class="muted" style="font-size: var(--fs-body)">${gapj(esc(t.name || ''), t.ldoc ? 'last day of classes ' + esc(md(fromYmd(t.ldoc))) : '')}</span></div>
    <div class="card stab fintab"><table><thead><tr><th>code</th><th>course</th><th class="l hrs">credit hours</th><th class="n">calculated</th><th class="l">official</th><th class="n">grade</th></tr></thead><tbody>${FIN.rows.map((r, i) => `<tr class="${r.letter !== r.calc ? 'chg' : ''}">
      <td><b style="color:${ink(colorFor(r.code))}">${esc(spaceCode(r.code))}</b></td><td>${esc(r.name)}</td><td class="l hrs"><span class="hrn">${r.hours}</span></td>
      <td class="n muted">${gapj(r.raw != null ? f2(r.raw) : '–', esc(r.calc || '–'))}</td>
      <td class="l"><select class="txt finsel" data-fin="${i}.letter" aria-label="official letter for ${esc(r.code)}">${(r.pf ? ['S', 'U'] : LETTERS_ALL).map(L => `<option${L === r.letter ? ' selected' : ''}>${L}</option>`).join('')}</select></td>
      <td class="n"><input class="txt fingr" data-fin="${i}.grade" value="${esc(r.grade)}" inputmode="decimal" aria-label="grade for ${esc(r.code)}"></td></tr>`).join('')}</tbody></table></div>
    <div class="finsum"><div><span>term gpa</span><b>${f3(calc.gpa)} → ${f3(off.gpa)}</b><i class="${ch(f3(calc.gpa), f3(off.gpa))}"></i></div><div><span>overall gpa</span><b>${ov(calc)} → ${ov(off)}</b><i class="${ch(ov(calc), ov(off))}"></i></div><div><span>hours</span><b>${off.h + FIN.rows.filter(r => r.pf).reduce((a, r) => a + r.hours, 0)}</b></div>
      <span class="grow"></span>${FIN.err ? `<span class="reerr">${esc(FIN.err)}</span>` : ''}<button class="btn tint" data-act="fin-go"${FIN.busy ? ' disabled' : ''}>${FIN.busy ? 'saving…' : t.status === 'finished' ? 'save finals' : 'finish ' + esc(t.name || 'semester')}</button></div>`;
}
function finGo() {
  if (!FIN || FIN.busy) return; const rows = FIN.rows.map(r => ({ code: r.code, name: r.name, hours: r.hours, grade: r.grade, letter: r.letter }));
  FIN.busy = true; FIN.err = ''; renderAll();
  const done = j => { const t = termList().find(x => x.id === FIN.term); if (j && j.history) data.history = j.history; if (j && j.terms) data.terms = j.terms; else if (t) t.status = 'finished'; toast((t ? t.name : 'semester') + ' finished'); FIN = null; LIVE = null; renderAll(); };
  if (DEMO) { const t = termList().find(x => x.id === FIN.term), key = (t.gpaTerm || t.id).toUpperCase(); data.history = (data.history || []).filter(h => String(h.term).toUpperCase() !== key).concat(rows.map(r => ({ code: r.code, name: r.name, term: key, hours: r.hours, grade: r.grade, letter: r.letter, gp: GP_OF[r.letter] ?? '' }))); return done(null); }
  post({ action: 'term_finish', term: FIN.term, rows }).then(done).catch(e => { if (FIN) { FIN.busy = false; FIN.err = String(e.message || e); } renderAll(); });
}
// Config holds 10 rows: the week divider, wv, and 8 courses
const courseCount = () => ((data && data.setup) || []).filter(x => x.code && x.code !== 'wv').length;
function semTable() {
  const T = termList().slice().reverse(), on = data && data.term, L = live(), rows = [];
  T.forEach(t => {
    const full = c => { const x = ((data && data.setup) || []).find(y => y.code === c.code); return (x && x.cfg && x.cfg.full) || c.name || ''; };
    if (t.id === on && L && !data.historyOnly) L.courses.forEach(c => rows.push([t.name, c.code, full(c), c.credits, c.raw, c.letter]));
    else termReport(t).rows.forEach(r => rows.push([t.name, r.code, r.name, r.hours, r.grade, r.letter]));
  });
  if (!rows.length) return '';
  const n = v => v == null || v === '' ? '–' : esc(String(v));
  return `<div class="sgl">courses</div><div class="card stab"><table><thead><tr><th>semester</th><th>code</th><th>course</th><th class="l hrs">credit hours</th><th class="n">grade</th><th class="l">letter</th></tr></thead><tbody>${rows.map(r => `<tr><td class="muted">${esc(r[0])}</td><td><b style="color:${ink(colorFor(r[1]))}">${esc(spaceCode(r[1]))}</b></td><td>${esc(r[2])}</td><td class="l hrs">${r[3] > 0 ? `<span class="hrn">${esc(String(r[3]))}</span><span class="hrq" aria-hidden="true">${('<i style="background:' + colorFor(r[1]) + '"></i>').repeat(Math.min(8, Math.round(+r[3])))}</span>` : '–'}</td><td class="n">${r[4] != null && r[4] !== '' && !isNaN(r[4]) ? f2(+r[4]) : '–'}</td><td class="l"><b>${n(r[5])}</b></td></tr>`).join('')}</tbody></table></div>`;
}
document.addEventListener('mouseover', e => {
  const wrap = e.target.closest && e.target.closest('.twrap'); if (!wrap) return;
  const h = e.target.closest('.thit'), tip = wrap.querySelector('.ttip'), cross = wrap.querySelector('.tcross');
  if (!h) return;
  const p = h.dataset.tt.split('|'), svg = wrap.querySelector('svg'), k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width, x = +h.dataset.x;
  wrap.querySelectorAll('.tdot').forEach(d => d.classList.toggle('on', d.dataset.i === h.dataset.i));
  cross.style.transform = `translateX(${x}px)`; wrap.classList.add('hov');
  tip.innerHTML = `<b>${p[0]}</b><span>term gpa <em>${p[1]}</em></span><span>overall gpa <em>${p[2]}</em></span>${SCHOOL().aplus ? `<span>unweighted <em>${p[3]}</em></span>` : ''}`;
  tip.style.left = Math.min(Math.max(x * k - tip.offsetWidth / 2, 0), svg.getBoundingClientRect().width - tip.offsetWidth) + 'px';
});
document.addEventListener('mouseout', e => { const wrap = e.target.closest && e.target.closest('.twrap'); if (!wrap || wrap.contains(e.relatedTarget)) return; wrap.classList.remove('hov'); wrap.querySelectorAll('.tdot.on').forEach(d => d.classList.remove('on')); });
function reportHtml(t) {
  const R = termReport(t);
  return (R.rows.length ? `<div class="card sgrp">${R.rows.map(r => `<div class="row"><b class="rcode" style="color:${ink(colorFor(r.code))}">${esc(spaceCode(r.code))}</b><span class="grow">${esc(r.name)}</span><span class="muted">${r.hours > 0 ? r.hours + ' cr' : ''}</span><b class="rlet">${esc(r.letter || '–')}</b></div>`).join('')}</div>` : '');
}
