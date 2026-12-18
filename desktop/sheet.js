'use strict';
// ---------- sheet ----------
let SF = Object.assign({ f: 'upcoming', cls: [], q: '', sort: 'due', dir: 1, out: false }, store.get('desk-sf', {}));
const saveSF = () => store.set('desk-sf', SF);
function classOptions(sel) {
  const cs = courseList().map(c => c.code).concat(EXTRA); if (sel && !cs.includes(sel)) cs.push(sel);
  return [...new Set(cs)].map(c => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${esc(spaceCode(c))}</option>`).join('');
}
function dateCell(ms, attrs) {
  const ok = ms != null && !isNaN(ms), k = (/data-k="([^"]*)"/.exec(attrs) || [])[1];
  return `<div class="dcell"><button class="calbtn" data-act="pick" tabindex="-1" aria-label="pick a date">${CAL}</button>` +
    `<input class="dtxt dtin" data-dtin${k ? ` data-k="${k}x"` : ''} value="${ok ? esc(dayLabel(ms)) : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="due date">` +
    `<input class="cell due dpick" data-act="pick" type="date" ${attrs} value="${ok ? ymd(ms) : ''}"></div>`;
}
// type a date by hand: 11/4 · 11/4/26 · nov 4 · wed 11/4
function parseDateText(s) {
  s = String(s).toLowerCase().replace(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?/g, '').trim(); if (!s) return null;
  const MN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']; let m, mo, dd, y = new Date().getFullYear();
  if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/))) { mo = +m[1]; dd = +m[2]; if (m[3]) { y = +m[3]; if (y < 100) y += 2000; } }
  else if ((m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s*(\d{2,4}))?$/)) && MN.includes(m[1])) { mo = MN.indexOf(m[1]) + 1; dd = +m[2]; if (m[3]) { y = +m[3]; if (y < 100) y += 2000; } }
  else return null;
  const dt = new Date(y, mo - 1, dd); if (dt.getMonth() !== mo - 1 || dt.getDate() !== dd) return null;
  return ymd(dt.getTime());
}
const gsEmbed = () => sheetUrl() + '?rm=minimal#gid=' + (termSheetId() === FALL26_ID ? '1498365095' : '772812577') + '&range=A1';   // Assignments tab (new terms keep the template's tab id)
const sheetHead = () => `<div class="head"><h1>sheet</h1><div class="tools">${SF.gs ? '<button class="btn on" data-act="gs">back to the app’s sheet</button>' : `<input class="txt search" id="sq" data-k="sq" aria-label="search the sheet" placeholder="search" value="${esc(SF.q)}" autocomplete="off">`}<button class="btn" data-act="sheetmore" aria-label="more sheet options" title="more">${IC.more}</button>${data.historyOnly ? '' : '<button class="btn" data-act="paste">import</button><button class="btn tint" data-act="add">add assignment</button>'}</div></div>`;   // D7: the rarely used switches live under •••
function sheetMoreBody() {
  const sw = (on, act, label, sub) => `<button class="smrow" data-act="${act}"><span class="grow"><b>${label}</b><span class="muted">${sub}</span></span><label class="sw" aria-hidden="true"><input type="checkbox"${on ? ' checked' : ''} tabindex="-1"><i></i></label></button>`;
  return sw(SF.out, 'outof', 'points column', 'show what each assignment is out of') +
    (data.historyOnly || !isOwner() ? '' : sw(SF.gs, 'gs', 'google sheet view', 'edit the real sheet inside the app') +
      `<a class="smrow" href="${sheetUrl()}" target="_blank" rel="noopener"><span class="grow"><b>open in google sheets</b><span class="muted">in a new tab</span></span>${IC.ext}</a>`);
}
// embed view: the page itself stops scrolling and the sheet fills everything below the header
// the sheet frame lives outside the page views and loads once, in the background, so showing it is instant
function gsHost() {
  let h = $('gshost');
  if (!h) { h = document.createElement('div'); h.id = 'gshost'; h.className = 'gsw'; h.innerHTML = `<iframe id="gsframe" src="${gsEmbed()}" title="google sheet"></iframe>`; $('main').appendChild(h); }
  else { const f = $('gsframe'), u = gsEmbed(); if (f && f.getAttribute('src') !== u) f.setAttribute('src', u); }   // switched semesters
  return h;
}
function fitGs() {
  const m = $('main'), on = VIEW === 'sheet' && SF.gs; m.classList.toggle('gsmode', on);
  const h = $('gshost'); if (h) h.classList.toggle('on', on); if (!on) return;
  m.scrollTop = 0; const w = gsHost(); w.classList.add('on');
  w.style.height = Math.max(240, innerHeight - w.getBoundingClientRect().top - 20) + 'px';
}
addEventListener('resize', () => { if (VIEW === 'sheet' && SF.gs) fitGs(); });
// moodle and canvas links on tracker rows: a small drawn mark (lmsMark) by the name; ctrl/cmd+click or right-click › open link opens it in moodle
let MDURL = null, MDURLAT = null;
function mdUrlOf(a) {
  if (!MD) { if (!MDLOAD && !MDERR) setTimeout(loadMoodle, 0); return ''; }
  if (MDURLAT !== MD) { MDURLAT = MD; MDURL = {}; const d = mdData(); if (d) d.items.forEach(it => { const l = mdSt('i:' + it.key).link; if (l && it.url) MDURL[l.c + '|' + l.n] = it.url; }); }
  return MDURL[a.c + '|' + a.n] || '';
}
function rowUrl(el) { const tr = el.closest && el.closest('tr.row[data-i]'); if (!tr) return ''; const a = data.assignments[+tr.dataset.i]; return a ? mdUrlOf(a) : ''; }
function ctxClose() { const m = $('ctxm'); if (m) m.remove(); }
document.addEventListener('contextmenu', e => {
  const day = VIEW === 'dash' && !data.historyOnly && e.target.closest && e.target.closest('.day[data-day]');
  if (day) { ctxClose(); e.preventDefault(); const m = document.createElement('div'); m.id = 'ctxm'; m.className = 'ctxm';
    m.innerHTML = `<button data-addday="${day.dataset.day}">${IC.plus}<span>add assignment</span></button>`; document.body.appendChild(m); const r = m.getBoundingClientRect();
    m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px'; return; }
  const gt = VIEW === 'dash' && !GEDIT && e.target.closest && !e.target.closest('a, input, textarea, .mdr') && e.target.closest('.gt[data-t]');
  if (gt) { ctxClose(); e.preventDefault(); const T = gTile(gt.dataset.t); if (!T) return; const w = gCur(T), m = document.createElement('div'); m.id = 'ctxm'; m.className = 'ctxm'; m.dataset.t = T.id;   // right-click a widget: the options, like holding one on an iphone
    m.innerHTML = `<button data-gm="edit">${GPENIC}<span>edit ${esc(wName(w))}</span></button>` + (T.ws.length > 1 ? `<button data-gm="stack">${GSTACKIC}<span>edit stack</span></button>` : '') + `<button data-gm="arrange">${GARRIC}<span>arrange widgets</span></button><div class="ctxsep"></div><button data-gm="remove" class="danger"><span>${T.ws.length > 1 ? 'remove ' + esc(wName(w)) : 'remove widget'}</span></button>`;
    document.body.appendChild(m); const r = m.getBoundingClientRect(); m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px'; return; }
  const mr = e.target.closest && e.target.closest('.mdr[data-k]');
  if (mr) { ctxClose(); e.preventDefault(); const m = document.createElement('div'); m.id = 'ctxm'; m.className = 'ctxm';
    m.innerHTML = (mr.dataset.url ? `<button data-u="${esc(mr.dataset.url)}">${MI.ext}<span>open in ${p.src}</span></button>` : '') + `<button data-march="${esc(mr.dataset.k)}">${MI.arch}<span>archive</span></button>`;
    document.body.appendChild(m); const r = m.getBoundingClientRect(); m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px'; return; }
  const u = VIEW === 'sheet' ? rowUrl(e.target) : ''; ctxClose(); if (!u) return;
  e.preventDefault(); const m = document.createElement('div'); m.id = 'ctxm'; m.className = 'ctxm';
  m.innerHTML = `<button data-u="${esc(u)}">${MI.ext}<span>open link</span></button>`;
  document.body.appendChild(m); const r = m.getBoundingClientRect();
  m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px';
});
document.addEventListener('mousedown', e => {
  const b = e.target.closest && e.target.closest('#ctxm button'); if (b && b.dataset.gm) { e.preventDefault(); const id = b.closest('#ctxm').dataset.t, T = gTile(id); ctxClose(); if (!T) return; GSEL = id;
    GWI = null; if (b.dataset.gm === 'edit') openPop('wedit'); else if (b.dataset.gm === 'stack') openPop('sedit'); else if (b.dataset.gm === 'arrange') { GEDIT = true; renderAll(); }
    else { const nm = wName(gCur(T)), snap = JSON.stringify(GRID); if (T.ws.length > 1) { T.ws.splice(T.at || 0, 1); T.at = Math.min(T.at || 0, T.ws.length - 1); } else GRID.tiles = GRID.tiles.filter(x => x !== T); gsave(); renderAll(); toast('removed ' + nm, () => { GRID = JSON.parse(snap); gsave(); renderAll(); }); }
    return; }
  if (b) { e.preventDefault(); if (b.dataset.march) { const id = 'i:' + b.dataset.march; ctxClose(); mdSet(id, Object.assign({}, mdSt(id), { arch: 1 })); toast('archived', () => mdSet(id, Object.assign({}, mdSt(id), { arch: 0 }))); return; } if (b.dataset.addday) { const day = +b.dataset.addday, el = document.querySelector(`.day[data-day="${day}"]`); ctxClose(); openAdd(day, el); return; } window.open(b.dataset.u, '_blank', 'noopener'); ctxClose(); return; }
  if (!(e.target.closest && e.target.closest('#ctxm'))) ctxClose();
  if ((e.ctrlKey || e.metaKey) && e.button === 0) { const mr = e.target.closest && e.target.closest('.mdr[data-url]'); if (mr && mr.dataset.url) { e.preventDefault(); e.stopPropagation(); window.open(mr.dataset.url, '_blank', 'noopener'); return; } }
  if ((e.ctrlKey || e.metaKey) && e.button === 0 && VIEW === 'sheet') { const u = rowUrl(e.target); if (u) { e.preventDefault(); window.open(u, '_blank', 'noopener'); } }
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') ctxClose(); }); addEventListener('scroll', ctxClose, true);
// the sheet's rows stop at the bottom of the sticky header: with a see-through background they used to show above it while scrolling (sam, 12/17)
let SHEETGEN = 0, SHEET_OK = false, SHEET_DAY = 0, SHEET_ALL = false;   // SHEET_OK: the drawn sheet still matches the data, so switching back to it reuses it
const SHEET_FIRST = 40, SHEET_STEP = 30;   // rows drawn at first, and per top-up as you scroll (every row in the page slows switching to the sheet)
function sheetMode() { const m = $('main'), v = $('v-sheet'), w = (m.offsetWidth - m.clientWidth) + 'px'; if (v) v.classList.toggle('rows', !SF.gs); if (m.style.getPropertyValue('--sbw') !== w) m.style.setProperty('--sbw', w); }   // the sheet's rows scroll in their own box under the header, so they never slide behind it
function scroller() { return (VIEW === 'sheet' && !SF.gs && document.querySelector('#v-sheet .sbody')) || $('main'); }
function sheetClip() { if (VIEW !== 'sheet' || !SF.gs) return; const st = document.querySelector('#main .stick'), b = document.querySelector('#main .grid.b'); if (!st || !b) return;
  const cut = Math.max(0, st.getBoundingClientRect().bottom - b.getBoundingClientRect().top); b.style.clipPath = cut > 0 ? `inset(${cut}px -40px 0 -40px)` : ''; }
// drop a picture (a file, or an image dragged from another tab) on settings › appearance to make it the background
const bgDropOk = () => VIEW === 'settings' && SSEC === 'appearance';
document.addEventListener('dragover', e => { if (!bgDropOk()) return; const dt = e.dataTransfer; if (!dt || ![...dt.types].some(t => t === 'Files' || t === 'text/uri-list')) return; e.preventDefault(); dt.dropEffect = 'copy'; const z = $('bgdrop'); if (z) z.classList.add('drag'); });
document.addEventListener('dragleave', e => { if (e.relatedTarget && document.documentElement.contains(e.relatedTarget)) return; const z = $('bgdrop'); if (z) z.classList.remove('drag'); });
document.addEventListener('drop', e => { if (!bgDropOk()) return; const dt = e.dataTransfer; if (!dt) return; e.preventDefault(); const z = $('bgdrop'); if (z) z.classList.remove('drag');
  const f = [...(dt.files || [])].find(x => /^image\//.test(x.type)); if (f) { Bg.upload(f).then(renderAll, x => toast(String(x.message || x))); return; }
  const u = (dt.getData('text/uri-list') || dt.getData('text/plain') || '').split('\n')[0].trim(); if (/^https:\/\//.test(u)) Bg.fromUrl(u).then(renderAll, x => toast(String(x.message || x))); });
function renderSheet(v) {
  const A = data.assignments, T = today(), ws = weekStart(Date.now()), nws = addDays(ws, 7);
  if (SF.f === 'done') SF.f = 'all';   // "done" folded into "all" (12/13)
  const F = [['upcoming', 'upcoming'], ['week', 'this week'], ['grade', 'to grade'], ['all', 'all']];
  let list = A.filter(a => !blankCls(a.c) || a.c === '').filter(a => STAY.has(kOf(a)) || (SF.f === 'upcoming' ? !a.d : SF.f === 'done' ? a.d : SF.f === 'grade' ? (a.d && (a.g == null || a.g === '') && !isExtra(a.c)) : SF.f === 'week' ? (a.t >= ws && a.t < nws) : true));
  if (SF.cls.length) list = list.filter(a => SF.cls.includes(a.c));
  if (SF.q) { const q = SF.q.toLowerCase(); list = list.filter(a => (a.n + ' ' + a.c + ' ' + a.y).toLowerCase().includes(q)); }
  const key = { due: a => a.t, name: a => a.n.toLowerCase(), cls: a => a.c, type: a => a.y, grade: a => a.g === '' || a.g == null ? -Infinity : (typeof a.g === 'number' ? a.g : (Engine.parseGrade({ grade: a.g, possible: a.o }).pct || 0)), out: a => a.o == null ? -Infinity : a.o }[SF.sort] || (a => a.t);
  const byCls = SF.f === 'grade' && SF.sort === 'due' && SF.dir > 0;   // to grade: grouped by class like the phone
  list.sort((x, y) => { if (byCls) return String(x.c).localeCompare(String(y.c)) || (x.t - y.t); const p = key(x), q = key(y); return (p < q ? -1 : p > q ? 1 : 0) * SF.dir || (x.t - y.t) || String(x.c).localeCompare(y.c); });
  const classes = [...new Set(A.map(a => a.c).filter(c => c && !isExtra(c)))].sort();
  const L = live(), tst = testing(), nTest = tst ? A.filter(a => TEST[kOf(a)] != null).length : 0;
  const B = nTest ? liveBase() : L;
  const chip = c => { const g = L && L.courses.find(x => x.code === c), b = B && B.courses.find(x => x.code === c), typing = nTest && A.some(a => a.c === c && TEST[kOf(a)] != null);
    const dir = typing && g && b && g.raw != null && b.raw != null ? (g.raw > b.raw + 0.005 ? ' up' : g.raw < b.raw - 0.005 ? ' down' : '') : '';
    return `<button class="fchip${SF.cls.includes(c) ? ' on' : ''}" style="--c:${colorFor(c)};--ci:${ink(colorFor(c))}" data-act="scls" data-c="${esc(c)}"><span class="a"><b></b>${esc(c)}</span><span class="g${typing ? ' test' : ''}${dir}">${g ? (g.raw != null ? gapj(cnt('chip-' + c, g.raw, 2), esc(g.letter || '–')) : 'no grades') : ''}</span></button>`; };
  const cols = [['done', '', 44], ['due', 'due', 136], ['name', 'name', null], ['cls', 'course', 96], ['type', 'type', 92], ['grade', 'grade', 124]].concat(SF.out ? [['out', 'out of', 80]] : [], [['del', '', 40]]);
  const colg = '<colgroup>' + cols.map(c => `<col${c[2] ? ` style="width:${c[2]}px"` : ''}>`).join('') + '</colgroup>';
  const th = cols.map(c => `<th class="${c[1] ? 's' : ''}${SF.sort === c[0] && c[1] ? ' on' : ''}${c[0] === 'done' ? ' w36' : ''}" ${c[1] ? `data-act="sort" data-s="${c[0]}"` : ''}>${c[1] || `<span class="vh">${c[0] === 'done' ? 'done' : 'delete'}</span>`}${SF.sort === c[0] && c[1] ? (SF.dir > 0 ? ' ↑' : ' ↓') : ''}</th>`).join('');
  const ncol = cols.length;
  const draftRow = d => `<tr class="draft" data-draft-row="${d.id}">
    <td class="w36"><button class="addok" data-act="draft-ok" data-draft="${d.id}" aria-label="add assignment">${IC.plus}</button></td>
    <td>${dateCell(d.f.t ? fromYmd(d.f.t) : null, `data-draft="${d.id}" data-df="t" data-k="d${d.id}t"`)}</td>
    <td><input class="cell nm" data-draft="${d.id}" data-df="n" data-k="d${d.id}n" value="${esc(d.f.n)}"  autocomplete="off"></td>
    <td><select class="cell cl" data-draft="${d.id}" data-df="c" data-k="d${d.id}c" style="--c:${colorFor(d.f.c)};--ci:${ink(colorFor(d.f.c))}">${classOptions(d.f.c)}</select></td>
    <td><input class="cell ty" data-draft="${d.id}" data-df="y" data-k="d${d.id}y" value="${esc(d.f.y)}" autocomplete="off" spellcheck="false"></td>
    <td><input class="cell num" data-draft="${d.id}" data-df="g" data-k="d${d.id}g" value="${esc(d.f.g)}" autocomplete="off"></td>
    ${SF.out ? `<td><input class="cell num" data-draft="${d.id}" data-df="o" data-k="d${d.id}o" value="${esc(d.f.o)}" autocomplete="off"></td>` : ''}<td class="delc"><button class="delbtn" data-act="draft-x" data-draft="${d.id}" aria-label="cancel">${IC.x}</button></td></tr>`;
  let rows = DRAFTS.filter(d => d.after == null || !list.includes(byIdx(d.after))).map(draftRow).join('');
  let lastW = null;
  const parts = [];   // one entry per assignment (its week header + row), built when drawn so a long sheet opens at once
  list.forEach(a => { let hd = '';
    if (byCls) { if (a.c !== lastW) { lastW = a.c; hd += `<tr class="wkh"><td colspan="${ncol}" style="color:${ink(colorFor(a.c))}">${gapj(esc(spaceCode(a.c)), courseName(a.c) ? '<span class="muted">' + esc(courseName(a.c)) + '</span>' : '')}</td></tr>`; } }
    else if (SF.sort === 'due') { const w = weekStart(a.t); if (w !== lastW) { lastW = w; const n = weekNo(w); hd += `<tr class="wkh"><td colspan="${ncol}">${n < 1 ? 'before the semester' : 'week ' + n}${w === ws ? '<span style="margin-left:.6em;font-weight:500">this week</span>' : ''}</td></tr>`; } }
    parts.push(() => { let r = hd;
    const i = data.assignments.indexOf(a), col = colorFor(a.c), late = !a.d && a.t < T, k = 'r' + i + '|';
      r += `<tr class="row${a.d ? ' done' : ''}${late ? ' late' : ''}${bigType(a.y) ? ' xp' : ''}" style="--c:${col};--ci:${ink(col)}" data-i="${i}">
        <td class="w36"><button class="ins" data-act="insert" data-i="${i}" aria-label="add a row below">${IC.plus}</button><button class="chk${a.d ? ' on' : ''}" data-act="done">${CHECK}</button></td>
        <td>${dateCell(a.t, `data-f="t" data-k="${k}t"`)}</td>
        <td class="nmtd">${(u => u ? `<span class="mmk" title="linked to ${/instructure|canvas/.test(u) ? 'canvas' : 'moodle'} · ctrl+click or right-click to open">${lmsMark(/instructure|canvas/.test(u) ? 'canvas' : 'moodle')}</span>` : '')(mdUrlOf(a))}<input class="cell nm" data-f="n" data-k="${k}n" value="${esc(a.n)}" title="${esc(a.n)}" autocomplete="off"></td>
        <td><select class="cell cl" data-f="c" data-k="${k}c">${classOptions(a.c)}</select></td>
        <td><input class="cell ty" data-f="y" data-k="${k}y" value="${esc(a.y)}" autocomplete="off" spellcheck="false"></td>
        <td class="gtd">${(() => { const tg = tst ? TEST[kOf(a)] : null, none = a.g == null || a.g === '', full = !none && Number(a.g) === fullOf(a);
          return `<input class="cell num" data-f="g" data-k="${k}g" value="${esc(fmtG(tg != null ? tg : a.g))}" placeholder="–" autocomplete="off">` +
            (!isExtra(a.c) && none ? `<button class="g100" data-act="g100" tabindex="-1" aria-label="full marks" title="full marks">${TICK}</button>` : ''); })()}</td>
        ${SF.out ? `<td><input class="cell num" data-f="o" data-k="${k}o" value="${a.o == null ? '' : esc(a.o)}" autocomplete="off"></td>` : ''}<td class="delc"><button class="delbtn" data-act="del" aria-label="delete assignment" title="delete">${IC.x}</button></td></tr>`;
      DRAFTS.filter(d => d.after === i).forEach(d => { r += draftRow(d); });
      return r; });
  });
  const top = `${sheetHead()}
    <div class="toolbar"><div class="seg">${F.map(f => `<button class="${SF.f === f[0] ? 'on' : ''}" data-act="sf" data-f="${f[0]}">${f[1]}</button>`).join('')}</div>
      <div class="cchips">${classes.map(chip).join('')}</div></div>`;   // search lives in the header now, so six course chips fit on one line
  if (SF.gs) { sheetMode();   // the real sheet (Assignments, columns A–G) under the same header; the frame is built once so refreshes don't reload it
    const st = v.querySelector('.stick.gs');
    if (st) st.innerHTML = top; else v.innerHTML = `<div class="stick gs">${top}</div>`;
    gsHost(); fitGs(); return;
  }
  sheetMode(); const gen = ++SHEETGEN, live0 = v.isConnected && !SHEET_ALL && !justAdded;   // drawing into a detached copy (typing) or after adding a row: draw everything
  const first = live0 ? SHEET_FIRST : parts.length; SHEET_ALL = false;
  rows += parts.slice(0, first).map(f => f()).join('');
  v.innerHTML = `<div class="stick">${top}
    <table class="grid h">${colg}<thead><tr>${th}</tr></thead></table></div>
    <div class="sbody"><table class="grid b">${colg}<tbody>${rows}${list.length || DRAFTS.length ? '' : `<tr><td colspan="${ncol}" class="empty">${!data.assignments.length ? (data.historyOnly ? 'no assignments' : firstHtml('nothing on the sheet yet', 'bring in the whole semester at once: paste a list, or have an ai read your syllabus. you can also add them one at a time.', 'paste', 'import your assignments')) : ({ upcoming: 'all caught up', grade: 'everything is graded', done: 'nothing done yet', week: 'nothing due this week' }[SF.f] || 'nothing here')}</td></tr>`}</tbody></table></div>
    `;
  SHEET_OK = true; SHEET_DAY = T;
  if (first < parts.length) { const tb = v.querySelector('.grid.b tbody'), sb = v.querySelector('.sbody'); let at = first;
    const more = n => { if (gen !== SHEETGEN || !tb.isConnected || at >= parts.length) return false; tb.insertAdjacentHTML('beforeend', parts.slice(at, at += n).map(f => f()).join('')); return at < parts.length; };
    const near = () => { while (sb && sb.scrollTop + sb.clientHeight * 2.5 > sb.scrollHeight && more(SHEET_STEP)); };   // keep ~2 screens drawn below what you can see; the rest only when you get near it
    if (sb) { sb.addEventListener('scroll', near, { passive: true }); requestAnimationFrame(near); } }
  if (justAdded) { const i = data.assignments.indexOf(justAdded); justAdded = null; const r = v.querySelector(`tr[data-i="${i}"]`); if (r) { r.querySelectorAll('td').forEach(td => { td.style.transition = 'background 1.2s'; td.style.background = 'var(--fill)'; }); setTimeout(() => r.querySelectorAll('td').forEach(td => td.style.background = ''), 900); } }
}
