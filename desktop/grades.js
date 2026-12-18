'use strict';
// ---------- grades ----------
const OPS = [1, .8, .62, .48, .38, .3, .24, .2];
// a filled arc from angle a0 to a1 (radians, clockwise from 12 o'clock) ending in the wheel's chevron tip
function tipArc(rad, w, a0, a1, col, op) {
  const r1 = rad - w / 2, r2 = rad + w / 2, span = a1 - a0, tc = a0 + Math.max(span - Math.min(.41 * w / rad, span * .6), 0), big = tc - a0 > Math.PI ? 1 : 0;
  const P = (r, t) => (100 + r * Math.sin(t)).toFixed(2) + ' ' + (100 - r * Math.cos(t)).toFixed(2);
  return `<path d="M${P(r2, a0)}A${r2} ${r2} 0 ${big} 1 ${P(r2, tc)}L${P(rad, a1)}L${P(r1, tc)}A${r1} ${r1} 0 ${big} 0 ${P(r1, a0)}Z" fill="${col}"${op != null ? ` fill-opacity="${op}"` : ''}/>`;
}
// q: how far each category has swept in (0 → 1), for the draw-in when the grades page opens
function donutSvg(c, col, q) {
  const cats = (c.cats || []).filter(k => k.share > 0), R = 76, Cc = 2 * Math.PI * R; let off = 0, h = '';
  cats.forEach((k, i) => {
    const len = k.share * Cc, seg = Math.max(len - 3, 1), fill = (k.poss ? Math.min(k.graded / k.poss, 1) : 0) * (q ? q(i, cats.length) : 1);
    const ring = (d, stroke, op) => `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${stroke}" stroke-width="22" stroke-dasharray="${d} ${Cc - d}" stroke-dashoffset="${-off}" transform="rotate(-90 100 100)"${op != null ? ` stroke-opacity="${op}"` : ''}/>`;
    h += ring(seg, 'var(--dtrack)');
    if (fill >= .999) h += ring(seg, col, OPS[i % OPS.length]);
    else if (fill > 0) h += tipArc(R, 22, off / R, (off + seg * fill) / R, col, OPS[i % OPS.length]);
    off += len;
  });
  return `<svg viewBox="0 0 200 200">${h}</svg>`;
}
// each category's segment sweeps from its own start to how much of it is graded, one after another
function drawDonuts() {
  const cards = Array.from(document.querySelectorAll('#v-grades .cc[data-code]')), t0 = performance.now(), DUR = 700, LAG = 120;
  const ease = x => 1 - Math.pow(1 - x, 3);
  const step = now => {
    const t = now - t0; let more = false;
    cards.forEach(cc => { const c = gradeOf(cc.dataset.code), box = cc.querySelector('.donut svg'); if (!c || !box || !cc.isConnected) return;
      const q = i => { const x = Math.min(Math.max((t - i * LAG) / DUR, 0), 1); if (x < 1) more = true; return ease(x); };
      box.outerHTML = donutSvg(c, colorFor(c.code), q); });
    if (more && VIEW === 'grades') requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function gpaCard(act, title, shown, val, how) {
  return `<div class="card gpa${shown ? '' : ' hid'}" data-act="${act}"><div class="ct">${title}<span class="r"><button class="eyebtn" data-act="${act}" aria-label="${shown ? 'hide' : 'show'}">${shown ? EYE_OPEN : EYE_SHUT}</button></span></div>${shown ? `<div class="big">${val != null ? cnt('gpa-' + act, Number(val), 3) : '–'}</div>${how ? `<div class="sec"><div class="ct">how it was calculated</div>${how}</div>` : ''}` : `<div class="masked big">${val != null ? Number(val).toFixed(3) : '–'}</div>`}</div>`;
}
// overall NCSU GPA: finished terms from the GPA Tracker + this term's live letters
function overallGpa(L) {
  const H = data && data.history; if (!H || !H.length) return null;
  const norm = c => String(c || '').replace(/\s+/g, '').toLowerCase(), mine = new Set(L.courses.map(c => norm(c.code)));
  const hits = {}; H.forEach(h => { if (mine.has(norm(h.code))) hits[h.term] = (hits[h.term] || 0) + 1; });   // this term = the one listing the most of this sheet's courses
  const top = Object.keys(hits).sort((x, y) => hits[y] - hits[x])[0], fin = (termNow() || {}).status === 'finished', cur = new Set(top && !fin ? [top] : []), by = {}, order = [];   // once finished, the official letters count
  H.forEach(h => { if (cur.has(h.term) || !(h.hours > 0) || h.gp == null || h.gp === '') return; if (!by[h.term]) { by[h.term] = { term: h.term, pts: 0, hrs: 0 }; order.push(h.term); } by[h.term].pts += h.gp * h.hours; by[h.term].hrs += h.hours; });
  const terms = order.map(t => by[t]), lg = L.courses.filter(c => c.gp != null && c.credits > 0);
  if (lg.length && !fin) terms.push({ term: [...cur][0] || 'this term', live: true, pts: lg.reduce((s, c) => s + c.gp * c.credits, 0), hrs: lg.reduce((s, c) => s + c.credits, 0) });
  const pts = terms.reduce((s, t) => s + t.pts, 0), hrs = terms.reduce((s, t) => s + t.hrs, 0);
  return hrs ? { terms, pts, hrs, gpa: pts / hrs } : null;
}
function renderGrades(v) {
  const L = live();
  if (!L) { v.innerHTML = `<div class="head"><h1>grades</h1></div><div class="ccards"><div class="card">${firstHtml('no courses yet', 'add your courses and how each one is graded; grades work themselves out from there.', data && !data.historyOnly ? 'add-course' : '', 'add a course')}</div></div>`; return; }
  const lg = L.courses.filter(c => c.gp != null && c.credits > 0), pf = L.courses.filter(c => c.passFail);
  const pts = lg.reduce((s, c) => s + c.gp * c.credits, 0), cr = lg.reduce((s, c) => s + c.credits, 0);
  const how = c => !(c.cats || []).length ? '' : `<div class="how">${c.cats.filter(k => k.share > 0 || k.kind !== 'normal').map(k => `<div${k.att ? ` title="${esc(attTxt(k.att))}"` : ''}><span class="k">${esc(k.name)}${k.att ? `<span class="attn">${esc(attTxt(k.att))}</span>` : ''}</span><span class="w">${k.share > 0 ? Math.round(k.share * 1000) / 10 + '%' : esc(k.kind === 'bonus' ? 'bonus' : k.kind === 'flat' ? '± final' : 'extra')}</span><span class="s">${k.pct != null ? f2(k.pct) : '–'}</span></div>`).join('')}</div>`;
  v.innerHTML = `<div class="head"><h1>grades</h1></div>
    <div class="ccards">${L.courses.length ? '' : `<div class="card">${firstHtml('no courses yet', 'add your courses and how each one is graded; grades work themselves out from there.', 'add-course', 'add a course')}</div>`}${L.courses.map(c => { const col = colorFor(c.code); return `<button class="cc" style="--c:${col};--ci:${ink(col)}" data-act="course" data-code="${esc(c.code)}">
      <div class="top"><span class="code">${esc(spaceCode(c.code))}</span><span class="nmx">${esc(c.name)}</span>${c.passFail ? '<span class="pf">S/U</span>' : `<span class="pf">${c.credits} cr</span>`}</div>
      <div class="donut">${donutSvg(c, col)}<div class="c"><div class="dl" style="color:${ink(col)}">${esc(c.letter || '–')}</div><div class="cp">${c.raw != null ? cnt('cp-' + c.code, c.raw, 2) + (c._rule && c._rule.binCutoffs ? ' pts' : '%') : ''}</div></div></div>
      ${how(c)}</button>`; }).join('')}${L.courses.length ? gpaCard('gpa', 'term gpa', showGpa, L.gpa, '') + (O => O ? gpaCard('gpa2', 'overall gpa', showGpa2, O.gpa, '') : '')(overallGpa(L)) : ''}</div>`;   // gpas after the courses
}
// ---------- grade inspector + what-if ----------
let WI = null;
function openCourse(code) {
  const c = gradeOf(code); if (!c) return;
  const col = colorFor(code), items = engineItems(data.assignments.filter(a => a.c === code).sort((x, y) => x.t - y.t)).map(it => Object.assign(it, { real: it.grade, realOut: it.possible }));
  WI = { code, items, rule: c.rule ? (c._rule || revive(c.rule)) : null, ctx: { absences: absences() } };
  const cats = c.cats.map(k => `<tr><td><b>${esc(k.name)}</b> <span class="muted">${esc(k.abbr)}</span>${(k.notes || []).length ? `<div class="note">${esc(k.notes.join('; '))}</div>` : ''}</td>
    <td class="n">${k.kind === 'normal' || !k.kind ? Math.round((k.share || 0) * 1000) / 10 + '%' : esc(k.kind)}</td><td class="n">${k.att ? esc(attTxt(k.att)) : k.graded + (k.poss ? ' / ' + k.poss : '')}</td><td class="n">${k.pct != null ? f2(k.pct) : '–'}</td></tr>`).join('');
  $('drawer').innerHTML = `<div class="dhd"><h2 style="color:${ink(col)}">${esc(spaceCode(code))}</h2><span class="muted">${esc(c.name)}</span><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div>
    <div class="kv"><div class="card"><div class="k">grade</div><div class="v">${c.raw != null ? f2(c.raw) : '–'}</div></div><div class="card"><div class="k">letter</div><div class="v" style="color:${ink(col)}">${esc(c.letter || '–')}</div></div>
      <div class="card"><div class="k">${c.passFail ? 'grading' : 'grade points'}</div><div class="v">${c.passFail ? 'S/U' : c.gp != null ? c.gp : '–'}</div></div></div>
    <div class="card"><div class="ct">categories</div><table class="cats"><thead><tr><th>category</th><th class="n">weight</th><th class="n">graded</th><th class="n">score</th></tr></thead><tbody>${cats}</tbody></table></div>
    ${c.trace ? `<div class="card sec"><div class="ct">how it was calculated</div><ol class="trace">${c.trace.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
`;
  $('scrim').classList.add('on'); $('drawer').classList.add('on');
}
function whatIf() {
  const out = $('wi-out'); if (!out || !WI || !WI.rule) return;
  const c = gradeOf(WI.code), g = Engine.grade(WI.rule, WI.items, WI.ctx), touched = WI.items.some(it => !same(it.grade, it.real) || !same(it.possible, it.realOut));
  const d = g.value != null && c.raw != null ? g.value - c.raw : null;
  out.innerHTML = `<div class="kv" style="margin:0"><div class="card"><div class="k">what-if grade</div><div class="v">${g.value != null ? f2(g.value) : '–'}</div></div><div class="card"><div class="k">letter</div><div class="v" style="color:${ink(colorFor(WI.code))}">${esc(g.letter || '–')}</div></div>
    <div class="card"><div class="k">change</div><div class="v delta ${touched && d > 1e-9 ? 'up' : touched && d < -1e-9 ? 'dn' : ''}">${touched && d != null ? (d > 0 ? '+' : '') + f2(d) : '–'}</div></div></div>`;
}
function closeDrawer() {
  const ae = document.activeElement; if (ae && ae.closest && ae.closest('.drawer')) ae.blur();
  $('drawer').classList.remove('on'); $('scrim').classList.remove('on'); WI = null; delete $('drawer').dataset.md;
  if (pendingData) { const d = pendingData; pendingData = null; applyOv(d); setData(d); }
}

// ---------- course settings: name + credits (Config) and the course's block on the grades tab ----------
// Edit freely; the preview recomputes this course from your real assignments; Save writes it all at once.
let RE = null;
const RL = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'];
const COMBINE = ['average', 'points', 'each own share', 'attendance', 'extra → final grade', 'extra → category', 'extra → items', 'extra → extra items'];
const OPTS = { 'extra → final grade': ['up to'], 'extra → category': ['to', 'up to'], 'extra → items': ['to', 'which', 'up to'], 'extra → extra items': ['to'], attendance: ['free absences', 'per absence'] };
const optsFor = comb => OPTS[comb] || ['replaced by', 'round to'];
function cutParse(t) { const c = SheetRules.parseCutoffs(t) || {}, o = {}; RL.forEach(L => o[L] = c[L] != null ? c[L] : ''); return o; }
const cutJoin = o => RL.filter(L => String(o[L]).trim() !== '').map(L => L + ' ' + String(o[L]).trim()).join(', ');
function reState() {
  const head = Object.assign({}, RE.head); head.cutoffs = cutJoin(RE.cut);
  return { cfg: RE.cfg, head, cats: RE.cats.map(c => { const o = Object.assign({}, c.opt), keep = optsFor(c.combine);
    Object.keys(o).forEach(k => { if (['to', 'which', 'up to', 'replaced by', 'round to', 'free absences', 'per absence'].includes(k) && !keep.includes(k)) delete o[k]; });
    return { name: c.name, type: c.type, weight: c.weight, items: c.items, combine: c.combine, drop: c.drop, map: c.map, until: c.until, other: kvJoin(o) }; }) };
}
// a course is its own page under settings: sidebar lists the courses beneath settings while you're in there
let COURSE = store.get('desk-course', null);
function reFrom(code) {
  const x = (data && data.setup || []).find(y => y.code === code); if (!x || x.layout !== 'blocks') return null;
  const R = { code, cfg: { name: x.cfg ? x.cfg.name : '', full: x.cfg ? x.cfg.full || '' : '', credits: x.cfg ? x.cfg.credits : '' }, head: Object.assign({}, x.head), cut: cutParse(x.head.cutoffs),
    cats: x.cats.map(c => Object.assign({}, c, { opt: kvParse(c.other), combine: String(c.combine || 'average').toLowerCase() })), saving: false, err: '' };
  ['grade by', 'entered as'].forEach(k => { R.head[k] = String(R.head[k] || (k === 'grade by' ? 'weights' : 'percent')).toLowerCase(); });
  const keep = RE; RE = R; R.orig = JSON.stringify(reState()); RE = keep; return R;
}
function openRules(code) { COURSE = code; store.set('desk-course', code); if (!RE || RE.code !== code) RE = reFrom(code); go('course'); }
const reDirty = () => !!RE && JSON.stringify(reState()) !== RE.orig;
function setRe(path, v) {
  const i = path.indexOf('.'), a = path.slice(0, i), rest = path.slice(i + 1);
  if (a === 'cfg') RE.cfg[rest] = v; else if (a === 'head') RE.head[rest] = rest === 'final from' && v === 'percent' ? '' : v; else if (a === 'cut') RE.cut[rest] = v;
  else { const j = rest.indexOf('.'), k = +rest.slice(0, j), f = rest.slice(j + 1); if (a === 'cat') RE.cats[k][f] = f === 'type' ? v.toUpperCase() : v; else RE.cats[k].opt[f] = v; }
  RE.err = '';
  if (/^cat\.\d+\.combine$/.test(path)) renderRules(); else rulesPreview();
}
function coursePreview() {
  if (!RE) return null;
  try { const st = reState(), t = SheetRules.tables([{ code: RE.code, head: st.head, cats: st.cats }]), r = SheetRules.fromSheet(t.courses, t.cats)[0];
    return { g: r ? Engine.grade(r, engineItems(data.assignments), { absences: absences() }) : null };
  } catch (x) { return { err: String(x.message || x) }; }
}
// a category scored from the attendance tab: "3 absences, 3 free" in place of a graded count
const attTxt = a => a.absences + ' absence' + (a.absences === 1 ? '' : 's') + ', ' + a.free + ' free';
function catScore(g, c) {
  const k = g && g.cats.find(x => String(x.abbr).toLowerCase() === String(c.type).toLowerCase()); if (!k) return ['–', '–'];
  const extra = /^extra/.test(c.combine), n = k.graded + (k.dropped || []).length;
  let sc = k.pct != null ? f2(k.pct) : '–';
  if (extra) { let add = 0, hit = false; (k.notes || []).join('; ').replace(/\+(-?[\d.]+)/g, (_, v) => { add += +v; hit = true; });
    if (!hit && k.kind === 'flat') { data.assignments.filter(a => a.c === RE.code && String(a.y).toLowerCase() === String(c.type).toLowerCase() && a.g !== '' && a.g != null).forEach(a => { const v = parseFloat(a.g); if (isFinite(v)) { add += v; hit = true; } }); }
    sc = hit ? '+' + f2(add) : '–'; }
  if (k.att) return [sc, attTxt(k.att)];
  return [sc, c.items !== '' && c.items != null ? n + ' of ' + c.items : String(n)];
}
function rulesPreview() {
  if (!RE || VIEW !== 'course') return;
  const P = coursePreview(), g = P && P.g, now = gradeOf(RE.code), box = $('re-prev'), pl = $('re-plain');
  if (pl) pl.textContent = rulesPlain({ head: RE.head, cats: RE.cats }) || 'add a category below to say how the course is graded.';
  if (box) box.innerHTML = P && P.err ? `<div class="card" style="grid-column:1/-1"><div class="k">with these rules</div><div class="v" style="font-size: var(--fs-callout);color:var(--red)">doesn’t compute: ${esc(P.err)}</div></div>`
    : `<div class="card"><div class="k">grade</div><div class="v">${now && now.raw != null ? gapj(f2(now.raw), esc(now.letter || '–')) : '–'}</div></div>
       <div class="card"><div class="k">with these rules</div><div class="v${reDirty() ? '' : ' muted'}">${g && g.value != null ? gapj(f2(g.value), esc(g.letter || '–')) : '–'}</div></div>
       <div class="card"><div class="k">${now && now.passFail ? 'grading' : 'grade points'}</div><div class="v">${now && now.passFail ? 'S/U' : g && g.gp != null ? g.gp : '–'}</div></div>`;
  RE.cats.forEach((c, k) => { const [sc, gr] = catScore(g, c), a = document.querySelector(`[data-sc="${k}"]`), b = document.querySelector(`[data-gr="${k}"]`); if (a) a.textContent = sc; if (b) b.textContent = gr; });
  const tr = $('re-trace'); if (tr) tr.innerHTML = g && g.trace.length ? g.trace.map(t => `<li>${esc(t)}</li>`).join('') : '<li>–</li>';
  const dirty = reDirty();
  const sv = $('re-save'); if (sv) { sv.disabled = !dirty || RE.saving; sv.textContent = RE.saving ? 'saving…' : 'save'; }
  const rv = $('re-revert'); if (rv) rv.hidden = !dirty;
  const er = $('re-err'); if (er) er.textContent = RE.err || '';
}
function renderRules() { if (VIEW === 'course') renderAll(); }
function renderCourse(v) {
  if (!RE || RE.code !== COURSE) RE = reFrom(COURSE);
  if (!RE) { v.innerHTML = '<div class="empty" style="padding-top:20vh">–</div>'; return; }
  const R = RE, col = colorFor(R.code);
  const sel = (path, cur, opts) => `<select class="txt" data-re="${esc(path)}" data-k="${esc(path)}">${opts.map(o => `<option value="${esc(o)}"${String(cur).toLowerCase() === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}${opts.includes(String(cur).toLowerCase()) || cur === '' ? '' : `<option selected>${esc(cur)}</option>`}</select>`;
  const inp = (path, cur, cls) => `<input class="txt${cls ? ' ' + cls : ''}" data-re="${esc(path)}" data-k="${esc(path)}" value="${esc(cur == null ? '' : cur)}" autocomplete="off" spellcheck="false">`;
  const f = (label, ctl) => `<label class="ref"><span>${label}</span>${ctl}</label>`;
  const rows = R.cats.map((c, k) => { const q = x => `cat.${k}.${x}`, extra = /^extra/.test(c.combine);
    const opts = optsFor(c.combine).map(o => `<label class="opt"><span>${o}</span>${o === 'which' ? sel(`opt.${k}.which`, c.opt.which || 'next', ['next', 'lowest']) : inp(`opt.${k}.${o}`, c.opt[o], o === 'to' ? 'w2' : 'w1')}</label>`).join('');
    return `<tr class="${extra ? 'ec' : ''}"><td>${inp(q('name'), c.name, 'nm')}</td><td class="n sc" data-sc="${k}">–</td><td class="n sc" data-gr="${k}">–</td><td>${inp(q('type'), c.type, 'up w1')}</td>
      <td>${extra ? '' : inp(q('weight'), c.weight, 'w1 num')}</td><td>${extra ? '' : inp(q('items'), c.items, 'w1 num')}</td><td>${sel(q('combine'), c.combine, COMBINE)}</td>
      <td>${extra ? '' : inp(q('drop'), c.drop, 'w1 num')}</td><td>${extra ? '' : inp(q('map'), c.map, 'map')}</td><td>${extra ? '' : inp(q('until'), c.until, 'w1 num')}</td>
      <td><div class="opts">${opts}</div></td><td><button class="iconbtn x" data-act="re-rm" data-k="${k}" aria-label="remove">${IC.x}</button></td></tr>`; }).join('');
  v.innerHTML = `<div class="head"><h1 class="crumbs">${crumb(['settings', 'courses', `<span style="color:${ink(col)}">${esc(spaceCode(R.code))}</span>`])}</h1></div><div class="sx wide"><div class="sxside">${setSideHtml()}</div><div class="sxpane"><div class="rehd2"><span class="muted" style="font-size: var(--fs-body)">${esc(R.cfg.name || '')}</span>
      <div class="tools"><span id="re-err" class="reerr"></span><button class="btn" id="re-revert" data-act="re-revert" hidden>revert</button><button class="btn tint" id="re-save" data-act="re-save" disabled>save</button></div></div>
    <div class="kv re-prev" id="re-prev"></div>
    <div class="card sec replain"><div class="ct">in plain words</div><p id="re-plain"></p></div>
    <div class="cgrid">
      <div class="card"><div class="ct">basics</div><div class="regrid">${f('name', inp('cfg.name', R.cfg.name))}${f('full name', inp('cfg.full', R.cfg.full))}${f('credit hours', inp('cfg.credits', R.cfg.credits))}${f('course code', `<span class="muted" style="padding:8px 0">${esc(R.code)}</span>`)}</div></div>
      <div class="card"><div class="ct">grading</div><div class="regrid">${f('grade by', sel('head.grade by', R.head['grade by'], ['weights', 'points']))}${f('entered as', sel('head.entered as', R.head['entered as'], ['percent', 'points']))}${f('final from', sel('head.final from', R.head['final from'] || 'percent', ['percent', 'grade points']))}
        ${f('round to', inp('head.round to', R.head['round to']))}${f('pass at', inp('head.pass at', R.head['pass at']))}${f('drop lowest across', inp('head.drop lowest across', R.head['drop lowest across']))}</div></div>
    </div>
    <div class="card sec"><div class="ct">cutoffs</div><div class="recut r12">${RL.map(L => f(L, inp('cut.' + L, R.cut[L]).replace('<input ', `<input placeholder="${({ 'A+': 97, A: 93, 'A-': 90, 'B+': 87, B: 83, 'B-': 80, 'C+': 77, C: 73, 'C-': 70, 'D+': 67, D: 63, 'D-': 60 })[L] || ''}" `))).join('')}</div><p class="blurb muted" style="margin:8px 0 0;font-size:var(--fs-sub)">empty boxes use the usual scale shown in grey. type a number only if the syllabus says otherwise.</p></div>
    <div class="card sec"><div class="ct">categories</div><div class="tscroll"><table class="cats ctab"><thead><tr><th>category</th><th class="n">score</th><th class="n">graded</th><th>type</th><th>weight</th><th>items</th><th>combine by</th><th>drop</th><th>score map</th><th>until graded</th><th>options</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="readd"><button class="btn" data-act="re-add" data-k="cat">${IC.plus} category</button><button class="btn" data-act="re-add" data-k="extra">${IC.plus} extra credit</button></div></div>
    <div class="card sec"><div class="ct">how it’s calculated</div><ol class="trace" id="re-trace"></ol></div></div></div>`;
  rulesPreview();
}
function saveRules() {
  if (!RE || RE.saving) return;
  const R = RE, st = reState(); R.saving = true; R.err = ''; rulesPreview();
  post({ action: 'course_save', code: R.code, cfg: st.cfg, head: st.head, cats: st.cats })
    .then(() => { const x = (data.setup || []).find(y => y.code === R.code);
      if (x) { x.head = st.head; x.cats = st.cats; if (x.cfg) { x.cfg.name = R.cfg.name; x.cfg.credits = R.cfg.credits; } }
      R.saving = false; R.orig = JSON.stringify(st); if (RE === R) rulesPreview(); toast('saved ' + spaceCode(R.code)); load(true); })
    .catch(err => { R.saving = false; R.err = String(err.message || err); rulesPreview(); });
}
// wheel2 (sidebar): always this week's rings, no numbers or labels; rings grow when something is checked off and spin when you scroll or change pages
let SIDE = store.get('desk-side', 'wheel'),   // the plain wheel unless you pick another; a fresh start gets it too
    LAMP = null, NAT = null, NATK = '', SIDEOFF = 0, SIDEFRESH = false;
// the sidebar picker shows each scene as it really looks: drawn once per theme, off screen, with a sample week, then kept as a picture
const SIDESHOT = {};
function sidePic(k) { const lamp = k === 'lamp'; if (k === 'wheel' || (lamp ? !window.Lamp : !window.Nature)) return SIDE_PIC[k]; const key = k + ':' + THEME;
  if (SIDESHOT[key]) return `<img src="${SIDESHOT[key]}" alt="">`;
  if (SIDESHOT[key] !== 0) { SIDESHOT[key] = 0; setTimeout(() => { try { const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:-2000px;top:0;width:170px;height:272px'; document.body.appendChild(cv);
    const n = lamp ? Lamp.create(cv) : Nature.create(cv, k), wk = [['a', 4, 3, '#4F7F86'], ['b', 5, 4, '#8C5A7A'], ['c', 3, 2, '#A0742F'], ['d', 2, 1, '#5E7A56']].map(([c, n2, d, color]) => ({ c, n: n2, d, color }));
    n.setTheme(THEME); n.setStill(true); n.setWeek(wk, true, 7);
    requestAnimationFrame(() => requestAnimationFrame(() => { try { n.setWeek(wk, false, 7); SIDESHOT[key] = cv.toDataURL('image/png'); } catch (e) {} cv.remove(); const el = document.querySelector(`.sdt[data-s="${k}"] .sdv`); if (el && SIDESHOT[key]) el.innerHTML = `<img src="${SIDESHOT[key]}" alt="">`; })); } catch (e) {} }, 0); }
  return SIDE_PIC[k]; }
const SIDES = [['wheel', 'wheel'], ['lamp', 'lamp'], ['fireflies', 'fireflies'], ['pond', 'pond'], ['tree', 'tree'], ['frog', 'frog'], ['pebbles', 'pebbles']];
if (!SIDES.some(x => x[0] === SIDE)) SIDE = 'wheel';   // what sits under the logo: the wheel or the lamp; SIDEOFF: which week it shows (0 = this one), set by its invisible corners
function sideWheel() {
  const el = $('swheel'); if (!el) return;
  const A = (data && data.assignments) || [], ws = addDays(weekStart(Date.now()), 7 * SIDEOFF), we = addDays(ws, 7), wk = A.filter(a => a.t >= ws && a.t < we), cs = wheelCourses(wk);
  const lp = $('slamp'), wrap = $('swwrap');
  if (lp) { const on = SIDE !== 'wheel' && (SIDE === 'lamp' ? !!window.Lamp : !!window.Nature); lp.hidden = !on; lp.dataset.k = SIDE;
    if (on) { if (wrap) wrap.hidden = true;
      if (SIDE !== 'lamp') {   // fireflies, pond, tree: one scene at a time on a fresh canvas
        const g = cs.filter(c => !EXTRA.includes(c)).map(c => { const mine = wk.filter(a => a.c === c); return { c, n: mine.length, d: mine.filter(a => a.d).length, color: colorFor(c) }; });
        if (!NAT || NATK !== SIDE) { const old = lp.querySelector('canvas.nat'), nc = document.createElement('canvas'); nc.className = 'nat'; nc.setAttribute('aria-hidden', 'true'); old.replaceWith(nc); NAT = Nature.create(nc, SIDE); NATK = SIDE; SIDEFRESH = true; }
        NAT.setTheme(THEME); NAT.setStill(!MO.all); NAT.setCalm(matchMedia('(prefers-reduced-motion: reduce)').matches); NAT.setWeek(g, SIDEFRESH, Math.round(ws / 6048e5)); SIDEFRESH = false; return; }
      if (!LAMP) LAMP = Lamp.create(lp.querySelector('canvas.lmp'));
      // this week's graded courses only: one cell per assignment, coloured once it's done
      const g = cs.filter(c => !EXTRA.includes(c)).map(c => { const mine = wk.filter(a => a.c === c); return { c, n: mine.length, d: mine.filter(a => a.d).length, color: colorFor(c) }; });
      LAMP.setTheme(THEME); LAMP.setStill(!MO.all); LAMP.setCalm(matchMedia('(prefers-reduced-motion: reduce)').matches); LAMP.setWeek(g, SIDEFRESH); SIDEFRESH = false; return; } }
  if (wrap) wrap.hidden = false;   // an empty week still shows the wheel, just empty (sam, 12/17)
  if (!cs.length) { if (el.dataset.geo !== 'empty') { el.dataset.geo = 'empty'; el.innerHTML = [43, 31, 19].map(r => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--track)" stroke-width="9"/>`).join(''); } return; }
  const R = 49, IN = 7, GAP = 1.3, th = (R - IN) / cs.length, w = Math.max(th - GAP, 1.5);
  const bg = (getComputedStyle(document.documentElement).getPropertyValue('--bg') || '').trim();
  const rings = cs.map((c, i) => { const mine = wk.filter(a => a.c === c); return { c, rad: R - i * th - th / 2, w, col: colorFor(c), p: mine.filter(a => a.d).length / mine.length }; });
  const geo = rings.map(g => g.c + g.rad.toFixed(2) + g.col).join(',') + '|' + w.toFixed(2) + bg;
  if (el.dataset.geo !== geo) {
    el.dataset.geo = geo; SW.shown = {};
    el.innerHTML = rings.map((g, i) => `<circle cx="50" cy="50" r="${g.rad.toFixed(2)}" fill="none" stroke="var(--track)" stroke-width="${w.toFixed(2)}"/>` +
      `<g class="sw-rot" data-i="${i}" transform="rotate(${(SPIN.ang[i] || 0).toFixed(2)} 50 50)"></g>`).join('');
  }
  rings.forEach((g, i) => {
    const gEl = el.querySelector(`.sw-rot[data-i="${i}"]`); if (!gEl) return;
    const from = SW.shown[g.c], to = g.p;
    if (from == null || Math.abs(from - to) < 1e-6) { SW.shown[g.c] = to; gEl.innerHTML = ringArc(g, to, bg); return; }
    const tok = (SW.tok[g.c] = (SW.tok[g.c] || 0) + 1), t0 = performance.now();
    const step = now => { if (SW.tok[g.c] !== tok || !gEl.isConnected) return;
      const q = Math.min((now - t0) / 650, 1), e = 1 - Math.pow(1 - q, 3), p = from + (to - from) * e;
      SW.shown[g.c] = p; gEl.innerHTML = ringArc(g, p, bg); if (q < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const SW = { shown: {}, tok: {} };
// one ring of wheel2: brightens from its start to its chevron tip, so even a full ring shows which way it's turning
function hexRgb(h) { h = String(h).trim().replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function ringArc(g, p, bg) {
  if (p <= .001) return '';
  const full = p >= .999, a1 = (full ? 1 : p) * 2 * Math.PI, r1 = g.rad - g.w / 2, r2 = g.rad + g.w / 2;
  const tip = full ? 0 : Math.min(.41 * g.w / g.rad, a1 * .6), tc = a1 - tip;
  const P = (r, t) => (50 + r * Math.sin(t)).toFixed(2) + ' ' + (50 - r * Math.cos(t)).toFixed(2);
  const c1 = hexRgb(g.col), c0 = hexRgb(bg), mix = t => { if (!c1 || !c0) return g.col; const k = .5 + .5 * t; return 'rgb(' + c1.map((v, i) => Math.round(c0[i] + (v - c0[i]) * k)).join(',') + ')'; };
  const N = Math.max(2, Math.ceil(tc / (Math.PI / 40))); let h = '';
  for (let k = 0; k < N; k++) {
    const a = k * tc / N, b = Math.min((k + 1) * tc / N + (k < N - 1 ? .012 : 0), tc), big = b - a > Math.PI ? 1 : 0;
    h += `<path d="M${P(r2, a)}A${r2} ${r2} 0 ${big} 1 ${P(r2, b)}L${P(r1, b)}A${r1} ${r1} 0 ${big} 0 ${P(r1, a)}Z" fill="${mix((k + .5) / N * (tc / a1))}"/>`;
  }
  if (!full) h += `<path d="M${P(r2, tc - .004)}L${P(r2, tc)}L${P(g.rad, a1)}L${P(r1, tc)}L${P(r1, tc - .004)}Z" fill="${mix(1)}"/>`;
  return h;
}
// each ring has its own speed and direction; scrolling feeds them momentum, which then eases off
const SPIN = { ang: [], vel: 0, raf: 0, speeds: [1, -1.6, 1.3, -0.8, 1.9, -1.2, 0.7, -2.1, 1.5, -1] };
function spinWheel2(kick) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  SPIN.vel = Math.max(-12, Math.min(12, SPIN.vel + kick));
  if (SPIN.raf) return;
  let last = performance.now();
  const step = now => {
    const dt = Math.min((now - last) / 16.7, 3); last = now;
    const rots = document.querySelectorAll('#swheel .sw-rot');
    rots.forEach((r, i) => { const a = (SPIN.ang[i] || 0) + SPIN.vel * SPIN.speeds[i % SPIN.speeds.length] * dt; SPIN.ang[i] = a % 360; r.setAttribute('transform', `rotate(${SPIN.ang[i].toFixed(2)} 50 50)`); });
    SPIN.vel *= Math.pow(.93, dt);
    if (Math.abs(SPIN.vel) > .02) SPIN.raf = requestAnimationFrame(step); else { SPIN.vel = 0; SPIN.raf = 0; }
  };
  SPIN.raf = requestAnimationFrame(step);
}
(() => { let y = 0; const m = $('main'); if (!m) return; y = m.scrollTop;
  m.addEventListener('scroll', sheetClip, { passive: true });
  const kick = e => { const t = e.target === document ? m : e.target; if (t !== m && !(t.classList && t.classList.contains('sbody'))) return; const d = t.scrollTop - y; y = t.scrollTop; if (Math.abs(d) < 200) { const k = Math.min(Math.abs(d), 120) / 300; if (SIDE === 'lamp' && LAMP) LAMP.kick(k); else if (SIDE !== 'wheel' && NAT) NAT.kick(k); else spinWheel2(d * .022); } };
  document.addEventListener('scroll', kick, { capture: true, passive: true });   // the page, or the sheet's own row box
  m.addEventListener('wheel', e => { if (!m.classList.contains('sheetmode') || e.target.closest('.sbody')) return; const sb = document.querySelector('#v-sheet .sbody'); if (sb) sb.scrollTop += e.deltaY; }, { passive: true }); })();   // wheel over the sheet's header still scrolls the rows
;(() => { let d = null;   // the sidebar wheel: drag sideways to spin its rings, click to give them a push
  document.addEventListener('pointerdown', e => { const w = e.target.closest && e.target.closest('#swheel'); if (!w) return; d = { x: e.clientX, lx: e.clientX, moved: false }; w.setPointerCapture(e.pointerId); w.style.cursor = 'grabbing'; });
  document.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.lx; d.lx = e.clientX; if (Math.abs(e.clientX - d.x) > 4) d.moved = true; if (d.moved) spinWheel2(dx * .12); });
  document.addEventListener('pointerup', () => { if (!d) return; if (!d.moved) spinWheel2(7); d = null; const w = $('swheel'); if (w) w.style.cursor = ''; });
})();
function brandColor() { const l = $('logo'); if (l) l.style.color = ACC || colorFor('gn427'); }   // the tab icon stays the google sheets one
// completion bars grow from where they were, like the wheel's rings
function growBars() {
  const bars = document.querySelectorAll('.cbt i[data-c]'), go = [];
  bars.forEach(i => { const c = i.dataset.c, p = +i.dataset.p, was = CBP[c]; CBP[c] = p; if (was != null && was !== p) go.push([i, p]); });
  if (!go.length) return;
  requestAnimationFrame(() => requestAnimationFrame(() => go.forEach(([i, p]) => { i.style.height = p + '%'; })));
}
function subnav() {
  const sn = $('subnav'); if (!sn) return;
  const on = false;   // courses are listed inside settings now
  sn.innerHTML = on ? data.setup.map(x => `<button class="nav sub${VIEW === 'course' && COURSE === x.code ? ' on' : ''}" data-act="rules" data-code="${esc(x.code)}"><i style="background:${colorFor(x.code)}"></i>${esc(spaceCode(x.code))}</button>`).join('') : '';
  if (VIEW === 'course') document.querySelector('.nav[data-view=settings]').classList.add('on');
}

// ---------- attendance ----------
function renderAtt(v) {
  const at = data.attendance || [];
  v.innerHTML = `<div class="head"><h1>attendance</h1></div><div class="acards">${at.length ? '' : `<div class="card">${firstHtml('no courses yet', 'once you add courses, each one gets a card here for logging absences against its attendance rule.', data.historyOnly ? '' : 'add-course', 'add a course')}</div>`}` +
    at.map(x => { const col = colorFor(x.code), g = gradeOf(x.code), linked = g && g.cats.some(k => (k.notes || []).some(n => /absence/.test(n)));
      return `<div class="card ac"><div class="ct"><b style="color:${ink(col)}">${esc(spaceCode(x.code))}</b><span style="text-transform:none;letter-spacing:0">${esc(courseName(x.code))}</span>${linked ? '<span class="r muted">graded</span>' : ''}</div>
      <div class="n">${x.dates.length}</div><div class="rule">${esc(x.rule || '–')}</div>
      <div class="dates">${x.dates.slice().sort((a, b) => a - b).map(d => `<span class="dchip">${dayLabel(d)}<button data-act="abs-rm" data-code="${esc(x.code)}" data-d="${ymd(d)}" aria-label="remove">${IC.x}</button></span>`).join('')}</div>
      <div class="bottom"><input type="date" class="txt" id="abs-${esc(x.code)}" value="${ymd(Date.now())}"><button class="btn" style="white-space:nowrap" data-act="abs-add" data-code="${esc(x.code)}">add absence</button></div></div>`; }).join('') + '</div>';
}

// ---------- tasks ----------
