'use strict';
// ===================== courses + live grades =====================
function courseList() {
  const out = [], seen = new Set();
  ((data && data.courses) || []).forEach(s => { const code = s.split(' ')[0]; if (!seen.has(code)) { seen.add(code); out.push({ code, name: s.slice(code.length + 1) }); } });
  return out;
}
const courseName = code => (courseList().find(c => c.code === code) || {}).name || ({ wv: 'wolf village' })[code] || '';
function revive(o) { return JSON.parse(JSON.stringify(o), (k, v) => v === '-inf' ? -Infinity : v === 'inf' ? Infinity : v); }
// Grades are recalculated here with the same engine as the sheet, so a grade typed in the app shows up right away.
let LIVE = null;
function engineItems(list) { return list.map(a => ({ name: a.n, cls: a.c, type: a.y, due: ymd(a.t), grade: a.g === '' ? null : a.g, possible: a.o })); }
function absences() { const o = {}; ((data && data.attendance) || []).forEach(x => o[String(x.code).toLowerCase()] = x.dates.length); return o; }
// grade testing: grades typed in the sheet's "to grade" view are only "what if" until you save them
const fullOf = a => (a.o != null && a.o !== '' && Number(a.o) > 0) ? Number(a.o) : 100;   // full marks: the out-of points, or 100 (same as the phone)
let TEST = {}, STAY = new Set();   // TEST: grade being typed (preview) · STAY: graded here, keep listed until you leave "to grade"
const testing = () => VIEW === 'sheet';
function live() {
  const tk = testing() ? JSON.stringify(TEST) : '';
  if (LIVE && LIVE._tk === tk) return LIVE;
  const g = data && data.grades; if (!g) return null;
  const items = engineItems(tk ? data.assignments.map(a => TEST[kOf(a)] != null ? Object.assign({}, a, { g: TEST[kOf(a)] }) : a) : data.assignments), ctx = { absences: absences() };
  const courses = g.courses.map(c => {
    if (!c.rule) return c;
    let rule, r; try { rule = c._rule || (c._rule = revive(c.rule)); r = Engine.grade(rule, items, ctx); } catch (e) { console.error('grading ' + c.code, e); return Object.assign({}, c, { raw: null, letter: '', gp: null, cats: [], trace: ['couldn’t grade: ' + (e.message || e)] }); }
    const counted = r.cats.filter(k => k.kind === 'normal'), tot = counted.reduce((s, k) => s + (k.weight || 0), 0);
    return Object.assign({}, c, { raw: r.value, letter: r.letter || '', gp: r.gp, trace: r.trace,
      cats: r.cats.map(k => ({ name: k.name, abbr: k.abbr, kind: k.kind, w: k.weight, poss: k.count, graded: k.graded, pct: k.pct, share: k.kind === 'normal' && tot ? (k.weight || 0) / tot : 0, notes: k.notes, att: k.att || null })) });
  });
  return (LIVE = { courses, gpa: g.courses.some(c => c.rule) ? Engine.gpa(courses) : g.gpa, engine: g.engine, _tk: tk });
}
const gradeOf = code => { const L = live(); return L && L.courses.find(c => c.code === code); };
// the same grades without anything still being typed, to tell whether a typed grade helps or hurts
let LIVE0 = null;
function liveBase() {
  if (!testing() || !Object.keys(TEST).length) return live();
  const key = JSON.stringify(data.assignments.map(a => a.g)); if (LIVE0 && LIVE0._k === key) return LIVE0;
  const keep = TEST, keepL = LIVE; TEST = {}; LIVE = null; const L = live(); TEST = keep; LIVE = keepL; return (LIVE0 = Object.assign({}, L, { _k: key }));
}

// ===================== actions =====================
let toastT = null, undoFn = null;
function toast(msg, undo, gradeA, label) {   // label: the button's word (default undo; a failed save offers try again)
  TG = gradeA && gradable(gradeA) ? { a: gradeA } : null;
  $('toast-msg').textContent = msg; $('toast-msg').hidden = false; $('tgf').hidden = true; $('toast-btn').style.display = undo ? '' : 'none'; $('toast-btn').textContent = label || 'undo'; undoFn = undo || null;
  $('toast-grade').hidden = !TG; $('toast-grade').textContent = 'grade';
  $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), TG ? 6000 : undo ? 4000 : 2600);
}
// "marked done · undo · grade": grade turns the toast into grade / out of / save for that assignment
let TG = null;
const gradable = a => { const c = gradeOf(a.c); return !!(c && (c.cats || []).some(k => String(k.abbr).toLowerCase() === String(a.y || '').toLowerCase())); };
function openToastGrade() {
  if (!TG) return; const a = TG.a; clearTimeout(toastT); TG.open = true;
  $('toast-msg').hidden = true; $('toast-btn').style.display = 'none'; $('tgf').hidden = false; $('tg-n').textContent = a.n;
  $('tg-g').value = a.g == null || a.g === '' ? '' : String(a.g); $('tg-o').value = a.o == null ? '' : a.o; $('toast-grade').textContent = 'save';
  setTimeout(() => { $('tg-g').focus(); $('tg-g').select(); }, 20);
}
function closeToast() { TG = null; $('toast').classList.remove('on'); }
function saveToastGrade() {
  if (!TG) return; const a = TG.a, gv = $('tg-g').value.trim(), ov = $('tg-o').value.trim();
  if (gv !== '' && !/^-?[\d.]+(\s*\/\s*[\d.]+|\s*%)?$/.test(gv)) { $('tg-g').classList.add('bad'); return; }
  if (ov !== '' && isNaN(Number(ov))) { $('tg-o').classList.add('bad'); return; }
  const g = gv === '' ? '' : isNaN(Number(gv)) ? gv : Number(gv), o = ov === '' ? null : Number(ov);
  closeToast(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (same(a.g, g) && same(a.o, o)) return;
  const prev = Object.assign({}, a), match = { n: a.n, c: a.c };
  a.g = g; a.o = o; setOv(prev, { g, o }); changed();
  HIST.undo.push([{ r: a.r, n: a.n, c: a.c, f: 'g', from: prev.g, to: g }, { r: a.r, n: a.n, c: a.c, f: 'o', from: prev.o, to: o }]); HIST.redo = [];
  post({ action: 'edit', row: a.r, match, fields: { grade: g, outOf: o == null ? '' : o } })
    .catch(() => { Object.assign(a, prev); setOv(prev, { g: prev.g, o: prev.o }); changed(); toast('couldn’t save the grade'); });
}
$('toast-btn').onclick = () => { if (undoFn) undoFn(); closeToast(); };
$('toast-grade').onclick = () => { if (TG && TG.open) saveToastGrade(); else openToastGrade(); };
['tg-g', 'tg-o'].forEach(id => $(id).addEventListener('keydown', e => { $(id).classList.remove('bad'); if (e.key === 'Enter') { e.preventDefault(); saveToastGrade(); } if (e.key === 'Escape') closeToast(); }));
const byIdx = i => data && data.assignments[+i];
function changed() { LIVE = null; renderAll(); }

// in-app confirm (instead of the browser's dialog): resolves true for the action, false for cancel
function ask(q, okLabel) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'ask-scrim';
    el.innerHTML = `<div class="ask" role="alertdialog" aria-modal="true" aria-label="${esc(q)}"><div class="ask-q">${esc(q)}</div><div class="ask-b"><button class="btn" data-ask="0">cancel</button><button class="btn danger" data-ask="1">${esc(okLabel)}</button></div></div>`;
    const done = v => { document.removeEventListener('keydown', key, true); el.classList.remove('on'); setTimeout(() => el.remove(), 200); res(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); } else if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); done(true); } };
    el.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) done(b.dataset.ask === '1'); else if (e.target === el) done(false); });
    document.addEventListener('keydown', key, true); document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { const b = el.querySelector('[data-ask="1"]'); if (b) b.focus(); }, 0);
  });
}
function deleteAssignment(a, again) {
  if (!again) return ask('delete ' + a.n + '?', 'delete').then(ok => { if (ok) deleteAssignment(a, true); });
  const k = kOf(a), i = data.assignments.indexOf(a); if (i < 0) return;
  DEL[k] = Date.now() + 90000; delete OV[k]; data.assignments.splice(i, 1); STAY.delete(k); changed();
  if (DEMO) { toast('deleted ' + a.n); return; }
  post({ action: 'delete', row: a.r, match: { n: a.n, c: a.c } }).then(() => { toast('deleted ' + a.n); setTimeout(() => load(true), 1500); })
    .catch(() => { delete DEL[k]; data.assignments.splice(Math.min(i, data.assignments.length), 0, a); changed(); toast('couldn’t delete ' + a.n, () => deleteAssignment(a, true), null, 'try again'); });
}
function toggleDone(a) {
  const to = !a.d; a.d = to; if (VIEW === 'sheet') STAY.add(kOf(a)); setOv(a, { d: to }); changed();
  histPush({ kind: 'done', r: a.r, n: a.n, c: a.c, from: !to, to });
  if (to) { const i = data.assignments.indexOf(a); document.querySelectorAll(`[data-i="${i}"] .chk, .chk[data-i="${i}"]`).forEach(c => { c.classList.add('ckpop');
      if (mo('burst')) { const b = document.createElement('span'); b.className = 'burst'; b.style.setProperty('--c', colorFor(a.c)); c.appendChild(b); setTimeout(() => b.remove(), 650); } }); }
  let undone = false;
  const t = setTimeout(() => { if (undone) return;
    post({ action: to ? 'done' : 'undone', row: a.r, n: a.n, c: a.c }).catch(() => { a.d = !to; setOv(a, { d: !to }); changed(); toast('couldn’t save ' + a.n, () => toggleDone(a), null, 'try again'); }); }, 2500);
  toast(to ? 'marked done' : 'marked not done', () => { undone = true; clearTimeout(t); a.d = !to; setOv(a, { d: !to }); changed(); }, to ? a : null);
}
// one cell of an assignment, edited in place: n name · t due · c class · y type · g grade · o out of
const FIELD = { n: 'name', t: 'due', c: 'className', y: 'type', g: 'grade', o: 'outOf' };
// plain arithmetic only (numbers, + - * / ( ) and %); anything else (cell references) is left for the sheet to work out
function calcFormula(v) {
  const e = String(v).replace(/^\s*=/, '').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  if (!/^[\d\s.+\-*/()]+$/.test(e)) return null;
  try { const n = Function('"use strict";return (' + e + ')')(); return typeof n === 'number' && isFinite(n) ? Math.round(n * 1e6) / 1e6 : null; } catch (x) { return null; }
}
function saveCell(a, f, raw, el) {
  let v = String(raw).trim();
  if (f === 'g' && testing()) { delete TEST[kOf(a)]; STAY.add(kOf(a)); }
  if (f === 'y') v = v.toUpperCase();
  if (f === 'n' && !v) { el.value = a.n; return; }
  if (f === 'o' && v !== '' && isNaN(Number(v))) { el.classList.add('bad'); return; }
  const fx = f === 'g' && /^=/.test(v);   // a formula, e.g. =0.985*(52/351): the sheet keeps the formula, the app shows its result
  if (fx && v === a.gf) return;
  if (f === 'g' && !fx && v !== '' && !/^-?[\d.]+(\s*\/\s*[\d.]+|\s*%)?$/.test(v)) { el.classList.add('bad'); return; }
  if (fx && !/^=[\d\s.+\-*/()%A-Za-z:$!,]+$/.test(v)) { el.classList.add('bad'); return; }
  let val = f === 't' ? (v ? fromYmd(v) : a.t) : f === 'o' ? (v === '' ? null : Number(v)) : f === 'g' ? (fx ? (calcFormula(v) ?? v) : v === '' ? '' : isNaN(Number(v)) ? v : Number(v)) : v;
  if (!fx && same(a[f], val) && !(f === 'g' && a.gf)) return;
  const prev = Object.assign({}, a), match = { n: a.n, c: a.c };
  a[f] = val; if (f === 'g') a.gf = fx ? v : undefined; setOv(prev, { [f]: val }); el.classList.remove('bad'); el.classList.add('saving');
  histPush({ r: a.r, n: a.n, c: a.c, f, from: f === 'g' && prev.gf ? prev.gf : prev[f], to: fx ? v : val });
  const send = () => post({ action: 'edit', row: a.r, match, fields: { [FIELD[f]]: fx ? v : f === 't' ? ymd(val) : f === 'o' ? (val == null ? '' : val) : val } })
    .then(() => { el.classList.remove('saving'); })
    .catch(() => { Object.assign(a, prev); setOv(prev, { [f]: prev[f] }); changed();
      toast('couldn’t save ' + a.n, () => { a[f] = val; if (f === 'g') a.gf = fx ? v : undefined; setOv(prev, { [f]: val }); changed(); send(); }, null, 'try again'); });
  send();
  changed();
}
// sheet undo / redo (ctrl/cmd+z, ctrl/cmd+shift+z or ctrl+y): one step per cell edit, one step for a whole paste
const HIST = { undo: [], redo: [], group: null, replaying: false };
function histPush(e) {
  if (HIST.replaying) return;
  if (HIST.group) { HIST.group.push(e); return; }
  HIST.undo.push([e]); if (HIST.undo.length > 100) HIST.undo.shift(); HIST.redo = [];
}
const NOEL = { classList: { add() {}, remove() {} }, value: '' };
function cellRaw(f, v) { return f === 't' ? (v == null ? '' : ymd(v)) : v == null ? '' : String(v); }
function histApply(dir) {
  const from = dir === 'undo' ? HIST.undo : HIST.redo, to = dir === 'undo' ? HIST.redo : HIST.undo, g = from.pop(); if (!g) { toast('nothing to ' + dir); return; }
  HIST.replaying = true;
  try {
    (dir === 'undo' ? g.slice().reverse() : g).forEach(e => {
      const A = data.assignments, cur = A.find(x => x.r === e.r && x.n === e.n && x.c === e.c) || A.find(x => x.r === e.r); if (!cur) return;
      const target = dir === 'undo' ? e.from : e.to;
      if (e.kind === 'done') { if (!!cur.d !== !!target) toggleDone(cur); return; }
      saveCell(cur, e.f, cellRaw(e.f, target), NOEL);
      if (e.f === 'n') e.n = cur.n; if (e.f === 'c') e.c = cur.c;
    });
  } finally { HIST.replaying = false; }
  to.push(g); toast(dir === 'undo' ? 'undone' : 'redone');
}
let lastAdd = store.get('desk-lastadd', { c: '', y: '', due: '' }), justAdded = null;
// new rows: "add assignment" opens a fresh one at the top every time; the + at a row's left edge opens one right under it
let DRAFTS = [], draftSeq = 0;
function newDraft(after) {
  const a = after != null ? byIdx(after) : null, T = today();
  const due = a ? ymd(a.t) : (lastAdd.due && fromYmd(lastAdd.due) >= T ? lastAdd.due : ymd(addDays(T, 7)));
  const d = { id: ++draftSeq, after: a ? after : null, f: { n: '', t: due, c: a ? a.c : (lastAdd.c || (courseList()[0] || {}).code || ''), y: a ? a.y : lastAdd.y, g: '', o: '' } };
  DRAFTS.push(d); return d;
}
function saveDraft(id) {
  const d = DRAFTS.find(x => x.id === id); if (!d) return;
  const f = d.f, name = String(f.n).trim();
  const el = n => document.querySelector(`[data-draft="${id}"][data-df="${n}"]`);
  if (!name) { el('n') && el('n').focus(); return; }
  if (!f.t) { el('t') && el('t').focus(); return; }
  const fields = { name, due: f.t, className: f.c, type: String(f.y || '').trim().toUpperCase(), grade: String(f.g || '').trim(), outOf: String(f.o || '').trim() };
  lastAdd = { c: fields.className, y: fields.type, due: fields.due }; store.set('desk-lastadd', lastAdd);
  const a = { r: 0, n: fields.name, c: fields.className, y: fields.type, t: fromYmd(fields.due), d: false, g: fields.grade === '' ? '' : (isNaN(Number(fields.grade)) ? fields.grade : Number(fields.grade)), o: fields.outOf === '' ? null : Number(fields.outOf) };
  data.assignments.push(a); setOv(a, {}, true); justAdded = a;
  if (d.md) mdSet('i:' + d.md, Object.assign({}, mdSt('i:' + d.md), { link: { n: a.n, c: a.c }, r: 1 }));   // added from the moodle widget: linked straight away
  DRAFTS.splice(DRAFTS.indexOf(d), 1);
  post({ action: 'add', fields }).then(() => { if (!DEMO) setTimeout(() => load(true), 1500); }).catch(err => { data.assignments.splice(data.assignments.indexOf(a), 1); delete OV[kOf(a)]; DRAFTS.push(d); changed(); toast('couldn’t add: ' + ((err && err.message) || 'try again')); });
  changed(); toast('added ' + fields.name);
}
// ===================== render =====================
let VIEW = (v => v === 'tasks' || v === 'extra' ? 'dash' : v)(store.get('desk-view', 'dash')), weekOff = 0, showGrades = !KEY, showGpa = !KEY, showGpa2 = !KEY, showRaDone = false;
let SLOT = store.get('desk-slot', 'completion'), slotEdit = false, raAll = false, tdAll = false;
// an empty state: what this place is for, and the one thing to do next
const firstHtml = (title, line, act, label, cls) => `<div class="first${cls ? ' ' + cls : ''}"><b>${title}</b><span>${line}</span>${act ? `<button class="btn tint" data-act="${act}">${label}</button>` : ''}</div>`;
function go(v, fade) {
  if (v !== 'sheet' && Object.keys(TEST).length) { TEST = {}; SHEET_OK = false; }
  if (v === 'extra' || v === 'tasks') v = 'dash';   // the tasks page is gone; RA tasks + to-do live on the dashboard
  if (v === 'course' && typeof data !== 'undefined' && data && !(COURSE && courseList().some(c => c.code === COURSE))) v = 'grades';   // D3: no course picked → grades, not a blank page
  const inSet = x => x === 'settings' || x === 'course', quiet = inSet(v) && inSet(VIEW); if (quiet) fade = false;
  if (v !== VIEW && !quiet) spinWheel2(5);
  VIEW = v; store.set('desk-view', v); document.title = v === 'dash' ? 'assignments' : 'assignments – ' + ({ sheet: 'sheet', grades: 'grades', att: 'attendance', settings: 'settings', course: 'settings' }[v] || v); $('main').classList.remove('gsmode'); if ($('gshost')) $('gshost').classList.remove('on');
  document.querySelectorAll('.nav').forEach(n => n.classList.toggle('on', n.dataset.view === v));
  document.querySelectorAll('.view').forEach(s => { s.classList.toggle('on', s.id === 'v-' + v); s.classList.toggle('fade', fade !== false && s.id === 'v-' + v); });
  Object.keys(CNT).forEach(k => delete CNT[k]); COUNT0 = true; GOING = true; try { renderAll(); } finally { GOING = false; } COUNT0 = false; $('main').scrollTop = 0;
  if (v === 'grades' && mo('donut')) drawDonuts();
  placePill();
}
// next semester's likely name: spring after fall, fall after spring/summer
function guessTermName() {
  const c = termCur() || termNow(), m = c && /^(fall|spring|summer)\s+(\d{4})$/.exec(c.name); if (!m) return '';
  return m[1] === 'fall' ? 'spring ' + (+m[2] + 1) : 'fall ' + m[2];
}
function newTerm() {
  if (!NEWT || NEWT.busy) return; const body = { action: 'term_new', name: NEWT.name.trim(), start: NEWT.start, ldoc: NEWT.ldoc, exams: NEWT.exams };
  if (!body.name || !body.start || !body.ldoc) return;
  NEWT.busy = true; renderAll();
  if (DEMO) { const id = 'demo' + Date.now(); data.terms.push({ id, name: body.name, sheet: 'demo', status: '', start: body.start, ldoc: body.ldoc, gpaTerm: '' }); NEWT = null; toast('created ' + body.name); return switchTerm(id); }
  post(body).then(j => { NEWT = null; if (j.terms) data.terms = j.terms; toast('created ' + body.name); switchTerm(j.term); })
    .catch(e => { if (NEWT) { NEWT.busy = false; NEWT.err = String(e.message || e) === 'dates needed' ? 'first day and last day of classes are needed' : String(e.message || e); } renderAll(); });
}
function termBar() { const b = $('termbar'); if (!b) return; const on = viewingPast(); b.hidden = !on; if (on) b.innerHTML = `<span>viewing <b>${esc(termNow().name)}</b></span><button class="btn sm" data-act="term-back">back to ${esc(termCur().name)}</button>`; }
let GOING = false;   // renderAll called by go(): only the page changed, not the data
function renderAll() {
  const reuse = GOING && VIEW === 'sheet' && SHEET_OK && SHEET_DAY === today() && !SF.gs && document.querySelector('#v-sheet .sbody') && document.querySelector('#v-sheet .grid.b tbody').childElementCount <= 120;   // scrolled far down earlier: start again from a short sheet instead   // switching back to an up-to-date sheet: keep it as it is
  if (!GOING) SHEET_OK = false;
  if (MD && data && !DEMO) setTimeout(lmsRun, 0);
  if (data && Helper && Helper.has()) setTimeout(helperHello, 0);
  if (!DEMO && !authed()) { document.body.classList.add('signedout'); $('v-' + VIEW).innerHTML = signinHtml(); return; }
  document.body.classList.remove('signedout');
  if (CLOUD() && data && Setup.needed(data)) Setup.open(setupOpts());   // a new account: the welcome walkthrough (setup.js)
  if (data && data.needsTerm) { $('v-' + VIEW).innerHTML = ''; return; }
  subnav(); try { sideWheel(); brandColor(); placePill(); termBar(); } catch (x) {}
  try { socialTick(); sheetClip(); } catch (x) {}
  const fn = { dash: renderDash, sheet: renderSheet, grades: renderGrades, att: renderAtt, settings: renderSettings, course: renderCourse }[VIEW];
  const v = $('v-' + VIEW);
  if (VIEW === 'course' && !COURSE) VIEW = 'settings';
  if (!data && VIEW !== 'settings') { v.innerHTML = LOADERR === 'wrong connection key' ? connectHtml(LOADERR) : skeletonHtml(); return; }
  const ae = document.activeElement, keep = ae && ae.dataset && ae.dataset.k ? { k: ae.dataset.k, s: ae.selectionStart, e: ae.selectionEnd } : null;
  if (keep && ae.isConnected && v.contains(ae) && !(VIEW === 'sheet' && SF.gs)) {   // typing: update everything around the focused box without replacing it, so the iPad keyboard doesn't reset
    const tmp = document.createElement('div'); fn(tmp);
    if (morphKeep(v, tmp, ae)) { if (VIEW === 'course') rulesPreview(); growBars(); countUp(); try { Pad.mount(v); } catch (x) {} return; }
    v.replaceChildren(...tmp.childNodes);
  } else if (reuse) { sheetMode(); } else { try { fn(v); } catch (e) { console.error('drawing ' + VIEW, e); v.innerHTML = `<div class="empty pagefail">couldn’t show this page<button class="btn sm" data-act="reload">reload</button></div>`; } }
  if (VIEW === 'course') try { rulesPreview(); } catch (e) { console.error(e); }
  growBars(); countUp(); try { Pad.mount(v); lpHook(); } catch (x) { console.error(x); }
  if (keep) { const el = v.querySelector('[data-k="' + CSS.escape(keep.k) + '"]'); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (x) {} } }
  requestAnimationFrame(fitWx);
}
function morphKeep(o, n, ae) {
  if (o.childNodes.length !== n.childNodes.length) return false;
  const on = Array.from(o.childNodes), nn = Array.from(n.childNodes);
  for (let i = 0; i < on.length; i++) {
    const a = on[i], b = nn[i];
    if (a === ae) { if (a.nodeName !== b.nodeName) return false; continue; }
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
    if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; continue; }
    if (a.nodeType !== 1) continue;
    if (a.contains(ae)) {
      Array.from(b.attributes).forEach(at => { if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); });
      if (!morphKeep(a, b, ae)) return false;
    } else if (a.outerHTML !== b.outerHTML) a.replaceWith(b.cloneNode(true));   // a copy: if this morph gives up later, the fallback still has every piece
  }
  return true;
}
function skeletonHtml() {
  const fail = LOADERR ? `<div class="loadfail"><span>${esc(LOADERR)}</span><button class="btn sm" data-act="retry">try again</button></div>` : '';
  const title = { sheet: 'sheet', grades: 'grades', att: 'attendance', course: 'settings' }[VIEW];
  if (VIEW !== 'dash') return `<div class="head"><h1>${title || ''}</h1></div>${fail || '<div class="card skel"><span class="muted">–</span></div>'}`;
  const card = t => `<div class="card skel"><div class="ct">${t}</div><div class="sk">–</div></div>`, ws = weekStart(Date.now()), T = today();
  return `<div class="head"><h1>${esc(greet())}</h1></div>${fail}
    <div class="glance">${card('this week')}${card('next up')}<div class="col">${card('completion')}${card('last day of classes')}</div>${card('grades')}</div>
    <div class="weekbar"><span class="t">&nbsp;</span></div>
    <div class="days">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d0 = addDays(ws, i); return `<div class="day${d0 === T ? ' today' : d0 < T ? ' past' : ''}"><div class="dh"><span class="dn">${DAYS[new Date(d0).getDay()]}</span><span class="dd">${md(d0)}</span></div></div>`; }).join('')}</div>`;
}
