'use strict';
// ———— each widget, at each size ————
function wHtml(w, s, ctx) {
  const k = w.w;
  if (k === 'wheel') return wheelCard(ctx);
  if (k === 'grades') return dashGradesHtml();
  if (k === 'next') return s === 'B' ? nextDayHtml() : s === 'M' ? nextUpHtml('', 2) : nextSmallHtml(s);
  if (k === 'ann' || k === 'moodle') return mdBigHtml(k, s);
  if (k === 'completion') return completionHtml('');
  if (k === 'budget') return budgetW(w, s);
  if (k === 'weather') return weatherSized(s);
  if (k === 'countdown') return countdownHtml(w, s);
  if (k === 'race') return raceHtml(s, w);
  if (k === 'letters') return padHtml(s, w);
  if (k === 'att') { const at = (data && data.attendance) || [], td = D0(Date.now()), L = at.map(x => ({ code: x.code, label: esc(spaceCode(x.code)), n: x.dates.length, today: x.dates.some(z => D0(z) === td), color: colorFor(x.code), ink: ink(colorFor(x.code)) }));
    return `<div class="card attcard">${s === 'S' ? '' : '<div class="ct">attendance</div>'}${L.length ? AttW.html(L, s, 'data-act="att-today" data-code') : '<div class="muted">–</div>'}</div>`; }
  if (k === 'news') return newsHtml2(s);
  return '<div class="card"><span class="muted">–</span></div>';
}
function wheelCard(ctx) {
  const { wk, done, rel } = ctx;
  return `<div class="card"><div class="wk"><button class="iconbtn" data-act="wk-" aria-label="previous week">${IC.l}</button><span class="lbl">${rel}</span><button class="iconbtn" data-act="wk+" aria-label="next week">${IC.r}</button></div>
    <div class="wheel"><svg viewBox="0 0 200 200">${wheelSvg(wk)}</svg><div class="c">${wk.length ? `<div class="wpct${done === wk.length ? ' full' : ''}">${cnt('wk' + weekOff, Math.round(done / wk.length * 100), 0)}%</div><div class="wfrac">${done}/${wk.length}</div>` : '<div class="wpct">–</div>'}</div></div>
    <div class="legend">${wheelCourses(wk).map(c => `<span><b style="background:${colorFor(c)}"></b>${esc(c)}</span>`).join('')}</div></div>`;
}
// next up: calendar events, or (no calendar, as for friends) what's due, so the widget is never empty
const nextSrc = () => { const evs = data.events ? shownEv() : []; return evs.length ? evs : (data.assignments || []).filter(a => !a.d && a.t >= today()).sort((x, y) => x.t - y.t).slice(0, 12).map(a => ({ n: a.n, t: a.t + 86399e3, e: a.t + 86399e3, col: colorFor(a.c), due: a.c })); };
const evWhen = (e, now) => e.due ? 'due ' + (D0(e.t) === today() ? 'today' : dayLabel(e.t)) + ' · ' + e.due : e.a ? 'all day' : e.t <= now ? 'now until ' + fmtT(e.e) : (D0(e.t) === today() ? '' : dayLabel(e.t) + ', ') + fmtT(e.t);
function nextSmallHtml(s) {
  const ev = true, now = Date.now(), up = nextSrc().filter(e => (e.e || e.t) > now && !e.a).slice(0, s === 'S' ? 1 : 2);
  const dot = e => `<i class="cdot" style="background:${esc(e.col || '#8E8E93')}"></i>`;
  return `<div class="card up wsm" data-act="upcoming"><div class="ct">next up</div>` + (!ev ? '<div class="muted">–</div>' : !up.length ? '<div class="muted">nothing coming up</div>'
    : up.map(e => `<div class="ev"><div class="n">${dot(e)}${esc(e.n)}</div><div class="w">${evWhen(e, now) || fmtT(e.t)}</div></div>`).join('')) + '</div>';
}
function nextDayHtml() {   // big: day by day like the ios calendar widget — today mon 7, tomorrow tue 8, wed 9 …
  const now = Date.now(), T = today(), evs = data.events ? shownEv() : [];
  // no calendar (friends): next up lists what's due instead, so the widget is never empty
  const src = evs.length ? evs : (data.assignments || []).filter(a => !a.d && a.t >= T).sort((x, y) => x.t - y.t).slice(0, 12).map(a => ({ n: a.n, t: a.t + 86399e3, e: a.t + 86399e3, col: colorFor(a.c), due: a.c }));
  const all = src.filter(e => (e.e || e.t) > now).sort((a, b) => a.t - b.t);
  const row = e => `<div class="nev" style="--c:${esc(e.col || '#8E8E93')}"><div class="n">${esc(e.n)}</div><div class="w">${e.due ? 'due · ' + esc(e.due) : e.a ? 'all day' : e.t <= now ? 'now until ' + fmtT(e.e) : fmtT(e.t) + ' – ' + fmtT(e.e)}</div></div>`;
  const head = d0 => { const d = new Date(d0), lbl = d0 === T ? 'today ' : d0 === T + 864e5 ? 'tomorrow ' : ''; return `<div class="nhd">${lbl ? `<b>${lbl.trim()}</b> ` : ''}<span>${DAYS[d.getDay()]} ${d.getDate()}</span></div>`; };
  let html = '', room = 11, shown = 0;   // a day header takes 1, an event 2
  const todayList = all.filter(e => D0(Math.max(e.t, T)) === T);
  if (todayList.length) { html += head(T); room--; }   // nothing left today: start straight at tomorrow
  todayList.forEach(e => { if (room >= 2) { html += row(e); room -= 2; shown++; } });
  for (let d0 = T + 864e5; room >= 3 && d0 < T + (evs.length ? 14 : 120) * 864e5; d0 += 864e5) {   // what's due can be weeks away (before the semester)
    const list = all.filter(e => D0(e.t) === d0); if (!list.length) continue;
    html += head(d0); room--; list.forEach(e => { if (room >= 2) { html += row(e); room -= 2; shown++; } });
  }
  return `<div class="card up wday" data-act="upcoming"><div class="ct">next up</div><div class="nlist">${html || '<div class="muted nnone">nothing coming up</div>'}</div></div>`;   // ends at the last day that fits; no count
}
// a friend who hasn't connected moodle yet: the widget says what it does and connects in one click
const mdNone = () => !DEMO && !KEY && CLOUD() && !MDLOAD && !(MD && (MD.pulled || (MD.canvas || {}).pulled));
const mdNudge = k => `<div class="mdnudge"><p class="muted">${k === 'ann' ? 'announcements from your integrations show up here.' : 'new grades from your integrations show up here, and it notices what you’ve turned in.'}</p><button class="btn tint" data-act="md-setup">connect integrations</button></div>`;
function mdBigHtml(k, s) {
  const body = mdNone() ? mdNudge(k) : MDERR ? `<div class="muted">${esc(MDERR)}</div>` : !MD ? '<div class="muted">–</div>' : k === 'ann' ? annList() : mdList();
  const n = !MD ? 0 : k === 'ann' ? annPosts().filter(p => !mdSt('p:' + p.id).r).length : mdQueue().filter(q => !q.st.r).length;
  return `<div class="card mdw${s === 'M' ? ' wmed' : ''}"><div class="ct mdh"><span>${k === 'ann' ? 'announcements' : lmsName(MD && MD.rows)}</span>${mdNone() ? '' : `<span class="mdt">${MDSYNC ? 'checking…' : mdWhen()}</span><button class="mdsync${MDSYNC ? ' spin' : ''}" data-act="md-sync" aria-label="check now" title="${MD && MD.err ? 'last check failed — click to try again' : 'check now'}">${CLOCK}</button>`}</div><div class="mdl">${body}</div></div>`;
}
function mdMedHtml(k) {   // medium: the newest two, one line each; tap for the full thing
  const n = !MD ? 0 : k === 'ann' ? annPosts().filter(p => !mdSt('p:' + p.id).r).length : mdQueue().filter(q => !q.st.r).length;
  let rows = '<div class="muted">–</div>';
  if (mdNone()) rows = mdNudge(k);
  else if (MDERR) rows = `<div class="muted">${esc(MDERR)}</div>`;
  else if (MD && k === 'ann') { const ps = annPosts().slice(0, 2); rows = ps.length ? ps.map(p => `<button class="mdc${mdSt('p:' + p.id).r ? '' : ' unread'}" data-act="md-exp" data-p="${esc(p.id)}">${mdCode(p.code)}<span class="t">${esc(p.title)}</span></button>`).join('') : '<div class="muted">no announcements</div>'; }
  else if (MD) { const q = mdQueue().slice(0, 2); rows = q.length ? q.map(x => `<button class="mdc${x.st.r ? '' : ' unread'}" data-act="md-all">${mdCode(x.it.code)}<span class="t">${esc(x.it.title)}</span><span class="k">${x.kind === 'turned' ? 'turned in' : x.kind === 'grade' ? 'grade' : 'link'}</span></button>`).join('') : '<div class="muted">all caught up</div>'; }
  return `<div class="card mdw wmed"><div class="ct">${k === 'ann' ? 'announcements' : lmsName(MD && MD.rows)}${n ? `<span class="mdn">${n} new</span>` : ''}</div><div class="mdcs">${rows}</div></div>`;
}
function completionMed() {
  const A = data.assignments || [], codes = courseList().map(c => c.code).filter(c => !isExtra(c));
  const rows = codes.map(c => { const m = A.filter(a => a.c === c); return { c, n: m.length, d: m.filter(a => a.d).length }; }).filter(r => r.n);
  const all = rows.reduce((s, r) => s + r.n, 0), done = rows.reduce((s, r) => s + r.d, 0);
  return `<div class="card vcard"><div class="ct">completion</div><div class="cmrow"><span class="big">${all ? Math.round(done / all * 100) : '–'}${all ? '%' : ''}</span><span class="muted">${done} of ${all} done</span></div>
    <div class="cmbar">${rows.map(r => `<i style="flex:${r.n};--c:${colorFor(r.c)}" title="${esc(spaceCode(r.c))}: ${r.d} of ${r.n} done"><b style="width:${Math.round(r.d / r.n * 100)}%"></b></i>`).join('')}</div></div>`;
}
function budgetSmall() {
  const W = data.weeks || [], T = today(), next = W.find(w => w.t >= T && w.budget != null);
  const top = Math.max(...W.filter(w => w.budget != null).map(w => +w.budget)) || 1, f = next ? Math.max(.08, Math.min(1, next.budget / top)) : 0, y = 138 - f * 70;
  return `<div class="card wsm bgc">${next ? `<svg class="wline" viewBox="0 0 125 138" preserveAspectRatio="none" style="height:100%"><path d="M0 ${y} Q31 ${y - 5} 62 ${y} T125 ${y - 2} V138 H0Z"/></svg>` : ''}<div class="ct">budget</div>${next ? `<div class="big">$${cnt('budget', next.budget, 0)}</div><div class="muted">by ${dayLabel(next.t)}</div>` : (KEY ? '<div class="muted">–</div>' : '<button class="lk" data-act="bud-set">set amount</button>')}</div>`;
}
function weatherSized(s) {
  if (s === 'M') return weatherHtml('');
  loadWx();
  if (!WX) return `<div class="card wsm"><div class="ct">weather</div><div class="muted">loading…</div></div>`;
  if (s === 'S') return `<div class="card wsm wxw"><div class="ct">weather</div><div class="wxbox"><div class="wxtx"><div class="big">${WX.t}°</div></div>${wxScene(WX.k, WX.day)}</div></div>`;
  return `<div class="card vcard wxw wxb"><div class="ct">weather</div><div class="wxbox"><div class="wxtx"><div class="big huge">${WX.t}°</div><div class="wxd"><b>${esc(WXL[WX.k])}</b><span>${WX.hi}° / ${WX.lo}°</span></div></div>${wxScene(WX.k, WX.day)}</div></div>`;
}

// ———— widget settings: the same rows show in settings › widgets and in the edit-mode popup ————
function cdRows(w) {
  const c = cdCfg(w), id = w ? w.id : 'cd0', a = `data-cdw="${esc(id)}"`, opt = (v, l) => `<option value="${v}"${c.mode === v ? ' selected' : ''}>${l}</option>`;
  return `<div class="row"><span>show</span><select class="txt" data-cd="mode" ${a}>${CDOPTS(opt)}</select></div>` +
    (c.mode === 'ldoc' ? `<div class="row"><span>date</span><input class="txt" type="date" data-cd="ldoc" ${a} value="${esc(c.ldoc || '')}"></div>` : '') +
    (c.mode === 'custom' ? `<div class="row"><span>name</span><input class="txt" data-cd="title" ${a} maxlength="40" value="${esc(c.title || '')}"></div><div class="row"><span>date</span><input class="txt" type="date" data-cd="date" ${a} value="${esc(c.date || '')}"></div>` : '');
}
function mdForumRows() {
  const d = mdData(); if (!d) return '<div class="row"><span class="muted">–</span></div>';
  const byC = {}, counts = {}; d.forums.forEach(f => (byC[f.code] = byC[f.code] || []).push(f)); d.posts.forEach(p => counts[p.forum] = (counts[p.forum] || 0) + 1);
  return Object.keys(byC).sort((a, b) => (mdCourseOk(b) - mdCourseOk(a)) || a.localeCompare(b)).map(code => byC[code].map(f =>
    `<div class="row"><span>${mdCode(code)} ${esc(f.title)} <span class="muted">${counts[f.id] || 0}</span></span><label class="sw"><input type="checkbox" data-mdf="${esc(f.id)}"${forumOn(f) ? ' checked' : ''}><i></i></label></div>`).join('')).join('');
}
function mdArchRows() {
  const d = mdData(), arch = !d ? [] : d.items.filter(it => mdSt('i:' + it.key).arch);
  return arch.length ? arch.map(it => `<div class="row"><span>${mdCode(it.code)} ${esc(it.title)}</span><button class="btn sm" data-act="md-unarch" data-key="${esc(it.key)}">restore</button></div>`).join('') : '<div class="row"><span class="muted">–</span></div>';
}
function wSettings(w) {   // '' when a widget has nothing to set
  const k = w.w;
  if (k === 'countdown') return cdRows(w);
  if (k === 'news') return newsSettings();
  if (k === 'budget') return budSettings(w);
  if (k === 'letters') { const F = Social.friends(), cur = padFriend(w); return F.length ? `<div class="sgl">shared with</div>${F.map(f => `<button class="row prow wfrow" data-act="pad-pick" data-e="${esc(f.email)}"><span class="fname">${RaceArt.av(f)}${esc(f.name)}</span><span class="tick">${cur && cur.email === f.email ? TICK : ''}</span></button>`).join('')}<div class="row"><span>friends</span><button class="btn sm" data-act="friends-go">settings › friends</button></div>` : '<div class="row"><span>no friends yet</span><button class="btn sm" data-act="friends-go">add friends</button></div>'; }
  if (k === 'race') { const F = ((Social.data() || {}).friends || []).filter(f => f.state === 'ok'), off = Social.raceOff();
    return `<div class="row"><span>look</span><span class="seg">${RaceArt.styles.map(([v, l]) => `<button class="${(w.rstyle || 'track') === v ? 'on' : ''}" data-act="race-style" data-v="${v}">${l}</button>`).join('')}</span></div>` +
      (F.length ? `<div class="sgl">who’s in it</div>${F.map(f => `<div class="row wfrow"><span class="fname">${RaceArt.av(f)}${esc(f.name)}</span><label class="sw"><input type="checkbox" data-race="${esc(f.email)}"${off.includes(f.email) ? '' : ' checked'} aria-label="${esc(f.name)} in the race"><i></i></label></div>`).join('')}` : '<div class="row"><span>no friends yet</span><button class="btn sm" data-act="friends-go">add friends</button></div>'); }
  if (k === 'next') return calList().length > 1 ? popBody('cal') : '';
  if (k === 'ann' || k === 'moodle') return `<div class="row"><span>${k === 'ann' ? 'forums' : 'links and archive'}</span><button class="btn sm" data-act="go-mdset">settings › moodle</button></div>`;
  if (k === 'grades') return `<div class="row"><span>show grades</span><label class="sw"><input type="checkbox" data-gs="1"${showGrades ? ' checked' : ''}><i></i></label></div>`;
  if (k === 'weather') return `<div class="row"><span>location</span><span class="muted" title="${LOC.lat.toFixed(2)}, ${LOC.lon.toFixed(2)}">${LOC.lat === 35.78 && LOC.lon === -78.64 ? 'raleigh (nc state)' : 'where you were when you last pressed update'}</span></div><div class="row"><span>use where i am</span><button class="btn sm" data-act="wx-here">update</button></div>`;
  return '';
}
const wSetLabel = { countdown: '', next: 'calendars', ann: 'settings', moodle: 'settings', grades: '', weather: '' };

// ———— the edit-mode popups: a widget's own popup, and the add picker for an empty cell ————
function gTileBody() {
  const t = gTile(GSEL); if (!t) return '<div class="row"><span class="muted">–</span></div>';
  const w = gCur(t), sizes = gSizes(t);
  const seg = sizes.length > 1 ? `<div class="row"><span>size</span><span class="seg gseg">${sizes.map(s => `<button class="${t.s === s ? 'on' : ''}" data-act="gsize" data-s="${s}"${t.s !== s && !gFits(t.x, t.y, s, t.id) ? ' disabled' : ''}>${WSZN[s]}</button>`).join('')}</span></div>` : `<div class="row"><span>size</span><span class="muted">${WSZN[t.s]}</span></div>`;
  const stack = t.ws.length > 1 ? `<div class="sgl">stack</div>` + t.ws.map((x, i) => `<div class="row gsrow${x === w ? ' cur' : ''}"><button class="link" data-act="gshow" data-i="${i}">${esc(wName(x))}</button><span class="gsb">
      <button class="iconbtn sm" data-act="gup" data-i="${i}" aria-label="move up"${i ? '' : ' disabled'}>${GIU}</button><button class="iconbtn sm" data-act="gdn" data-i="${i}" aria-label="move down"${i < t.ws.length - 1 ? '' : ' disabled'}>${GID}</button>
      <button class="btn sm" data-act="gout" data-i="${i}">pull out</button></span></div>`).join('') : '';
  const set = wSettings(w), adds = WORDER.filter(k => gCan(k, t) && (MULTI(k) || !gHas(k)));
  const addRow = adds.length ? `<div class="row"><span>add to ${t.ws.length > 1 ? 'this stack' : 'make a stack'}</span><select class="txt" data-gstackadd="${t.id}" aria-label="add a widget to this stack"><option value="">choose a widget</option>${adds.map(k => `<option value="${k}">${esc(WDEF[k][0])}</option>`).join('')}</select></div>` : '';
  return seg + stack + addRow + (set ? `<div class="sgl">${esc(wSetLabel[w.w] || 'settings')}</div>${set}` : '') +
    `<div class="row grm">${t.ws.length > 1 ? `<button class="btn sm danger" data-act="grm" data-all="0">remove ${esc(wName(w))}</button><button class="btn sm danger" data-act="grm" data-all="1">remove stack</button>` : `<button class="btn sm danger" data-act="grm" data-all="1">remove</button>`}</div>`;
}
const gCan = (k, t) => WDEF[k][1].includes(t.s) && (MULTI(k) || !t.ws.some(z => z.w === k));   // can widget k join stack t?
const wAllowed = () => true;
// ---------- editing one widget, and a stack, the way an iphone does it ----------
const GPENIC = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const GSTACKIC = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="8" width="14" height="12" rx="2.5"/><path d="M7 5h10M9 2.5h6"/></svg>';
const GARRIC = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13.5v6M13.5 16.5h6"/></svg>';
const SZPIC = s => { const [w, h] = WSZ[s]; return `<svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true"><rect x="1" y="1" width="28" height="28" rx="6" fill="none" stroke="currentColor" stroke-opacity=".25"/><rect x="${s === 'S' ? 8 : 4}" y="${s === 'B' ? 4 : 10}" width="${w === 2 ? 22 : 14}" height="${h === 2 ? 22 : 10}" rx="3.5" fill="currentColor"/></svg>`; };
function wThumb(box, w, s, wmax, hmax) {   // a scaled-down copy of a widget drawn fresh, fitted inside wmax × hmax
  const src = document.querySelector(`#wgrid .gt[data-t="${GSEL}"]`); if (!box || !src) return; const W = src.offsetWidth, H = src.offsetHeight;
  const c = document.createElement('div'); c.className = `gt sz-${s}`; c.style.cssText = `width:${W}px;height:${H}px;position:absolute;left:0;top:0`; const T = gTile(GSEL), live = T && gCur(T) === w && src.querySelector(':scope > .card');
  if (live) c.appendChild(live.cloneNode(true)); else try { c.innerHTML = wHtml(w, s, null); } catch (e) { c.innerHTML = '<div class="card"></div>'; }
  const k = Math.min(1, wmax / W, hmax / H); box.style.width = W * k + 'px'; box.style.height = H * k + 'px'; c.style.transform = `scale(${k})`; c.style.transformOrigin = 'top left'; box.innerHTML = ''; box.appendChild(c); }
function weditBody() { const T = gTile(GSEL); if (!T) return ''; const w = gW(T), sizes = gSizes(T), set = wSettings(w), inStack = T.ws.length > 1, i = T.ws.indexOf(w);
  setTimeout(() => wThumb($('wprev'), w, T.s, 320, 200), 0);
  return `<div class="wprev" aria-hidden="true"><span id="wprev"></span></div>` +
    (sizes.length > 1 ? `<div class="wszs">${sizes.map(s => `<button class="wsz${T.s === s ? ' on' : ''}" data-act="gsize" data-s="${s}"${T.s !== s && !gFits(T.x, T.y, s, T.id) ? ' disabled title="no room for that size here"' : ''} aria-pressed="${T.s === s}">${SZPIC(s)}<span>${WSZN[s]}</span></button>`).join('')}</div>` : '') +
    (set ? `<div class="wset">${set}</div>` : '') +
    `<div class="wfoot">${inStack ? `<button class="btn sm" data-act="gm-stack">${GWI != null ? IC.l + ' stack' : 'edit stack'}</button>` : ''}<span class="grow"></span><button class="btn sm danger" data-act="${inStack ? 'grmi' : 'grm'}" data-i="${i}" data-all="${inStack ? '0' : '1'}">remove</button></div>`; }
function seditBody() { const T = gTile(GSEL); if (!T) return ''; const adds = WORDER.filter(k => gCan(k, T) && (MULTI(k) || !gHas(k)));
  setTimeout(() => T.ws.forEach((w, i) => { const box = document.querySelector(`#sedl [data-si="${i}"] .sthumb > span`); wThumb(box, w, T.s, 64, 40); }), 0);
  return `<div class="sedl" id="sedl">${T.ws.map((w, i) => `<div class="sedr${i === (T.at || 0) ? ' cur' : ''}" data-si="${i}"><span class="sgrip" title="drag to reorder" aria-label="drag to reorder">${SGRIP}</span><button class="sopen" data-act="gopen" data-i="${i}"><span class="sthumb"><span></span></span><span class="sname">${esc(wName(w))}</span>${WSET_HAS(w) ? `<span class="schev">${IC.r}</span>` : ''}</button><button class="sminus" data-act="grmi" data-i="${i}" aria-label="remove ${esc(wName(w))}">−</button></div>`).join('')}</div>` +
    (adds.length ? `<div class="row"><span>add a widget</span><select class="txt" data-gstackadd="${T.id}" aria-label="add a widget to this stack"><option value="">choose</option>${adds.map(k => `<option value="${k}">${esc(WDEF[k][0])}</option>`).join('')}</select></div>` : '') +
    `<div class="row"><span>arrows on stacks</span><label class="sw"><input type="checkbox" data-garon="1"${GARON ? ' checked' : ''}><i></i></label></div>`; }
const WSET_HAS = w => true;   // every row opens its widget (size, settings, remove)
const SGRIP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
// reorder a stack: drag a row by its grip. Rows are all one height, so the others just slide by one row; the popup scrolls when you hold near its edge.
document.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('#sedl .sgrip'); if (!g) return; e.preventDefault();
  const row = g.closest('.sedr'), list = row.parentElement, T = gTile(GSEL), box = $('pop'); if (!T || !box) return;
  const rows = [...list.children], i0 = rows.indexOf(row), h = row.offsetHeight + (parseFloat(getComputedStyle(list).rowGap) || 8), y0 = e.clientY, s0 = box.scrollTop; let to = i0, lastY = e.clientY, raf = 0;
  try { g.setPointerCapture(e.pointerId); } catch (x) {}
  list.classList.add('dragging'); row.classList.add('drag');
  const place = () => { const dy = lastY - y0 + box.scrollTop - s0; to = Math.max(0, Math.min(rows.length - 1, i0 + Math.round(dy / h)));
    row.style.transform = `translateY(${dy}px)`; rows.forEach((r, j) => { if (r !== row) r.style.transform = j > i0 && j <= to ? `translateY(${-h}px)` : j < i0 && j >= to ? `translateY(${h}px)` : ''; }); };
  const edge = () => { const r = box.getBoundingClientRect(), v = lastY < r.top + 48 ? -8 : lastY > r.bottom - 48 ? 8 : 0; if (v) { box.scrollTop += v; place(); } raf = requestAnimationFrame(edge); };
  const mv = ev => { lastY = ev.clientY; place(); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); cancelAnimationFrame(raf);
    row.style.transform = `translateY(${(to - i0) * h}px)`;
    setTimeout(() => { list.classList.remove('dragging'); rows.forEach(r => { r.style.transform = ''; }); row.classList.remove('drag');
      if (to !== i0) { const cur = gCur(T), [x] = T.ws.splice(i0, 1); T.ws.splice(to, 0, x); T.at = T.ws.indexOf(cur); gsave(); renderAll(); } renderPop(); }, 140); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); raf = requestAnimationFrame(edge); });
function gPlusBody() {
  const ks = WORDER.filter(k => (MULTI(k) || !gHas(k)) && wAllowed(k));
  return ks.length ? ks.map(k => `<button class="row prow" data-act="gpick" data-w="${k}"><span>${esc(WDEF[k][0])}</span><span class="muted">${WDEF[k][1].split('').map(s => WSZN[s]).join(', ')}</span></button>`).join('') : '<div class="row"><span class="muted">every widget is out</span></div>';
}
function gPlace(t) {   // drop the picked widget onto a stack
  const k = GPLACE; if (!k || !gCan(k, t)) return false;
  const w = { w: k }; if (k === 'budget') w.tid = trkNext(); if (k === 'countdown') w.id = GRID.tiles.some(x => x.ws.some(z => z.id === 'cd0')) ? 'cd' + Date.now().toString(36) : 'cd0';
  t.ws.push(w); t.at = t.ws.length - 1; GPLACE = null; gsave(); renderAll(); toast('added to the stack'); return true;
}
function gAddBody() {
  const { x, y } = GADD || {}; if (x == null) return '';
  const rows = WORDER.filter(k => (MULTI(k) || !gHas(k)) && wAllowed(k)).map(k => {
    const ok = WDEF[k][1].split('').filter(s => gFits(x, y, s));
    return ok.length ? `<div class="row"><span>${esc(WDEF[k][0])}</span><span class="seg gseg">${ok.map(s => `<button data-act="gput" data-w="${k}" data-s="${s}">${WSZN[s]}</button>`).join('')}</span></div>` : '';
  }).join('');
  return rows || '<div class="row"><span class="muted">nothing fits here</span></div>';
}
function gPut(k, s) {   // a new tile at the add spot
  const { x, y } = GADD; if (!gFits(x, y, s)) return; GPLACE = null;
  const w = { w: k }; if (k === 'budget') w.tid = trkNext(); if (k === 'countdown') w.id = GRID.tiles.some(t => t.ws.some(z => z.id === 'cd0')) ? 'cd' + Date.now().toString(36) : 'cd0';
  GRID.tiles.push({ id: gNewId(), x, y, s, ws: [w], at: 0 }); gsave(); GADD = null; closePop();
}
function gAct(act, t) {   // edit-mode buttons; true when handled
  const T = gTile(GSEL);
  switch (act) {
    case 'gnew': openAdd(null, t); return true;
    case 'gedit': GEDIT = !GEDIT; GPLACE = null; if (!GEDIT && POP && POP.startsWith('g')) closePop(); else renderAll(); return true;
    case 'gprev': case 'gnext': { const x = gTile(t.dataset.t); if (!x) return true; x.at = ((x.at || 0) + (act === 'gnext' ? 1 : -1) + x.ws.length) % x.ws.length; gsave(); renderAll(); return true; }
    case 'gadd': GADD = { x: +t.dataset.x, y: +t.dataset.y };
      if (GPLACE) { const ok = WDEF[GPLACE][1].split('').filter(s => gFits(GADD.x, GADD.y, s)); if (ok.length) { const k = GPLACE; GPLACE = null; gPut(k, ok[0]); } else toast('it doesn’t fit there'); return true; }
      openPop('gadd', t); return true;
    case 'gplus': if (GPLACE) { GPLACE = null; renderAll(); return true; } openPop('gplus', t); return true;
    case 'gpick': GPLACE = t.dataset.w; closePop(); toast('tap a stack or an empty spot for it'); return true;
    case 'gput': gPut(t.dataset.w, t.dataset.s); return true;
    case 'gsize': if (T && gFits(T.x, T.y, t.dataset.s, T.id) && gSizes(T).includes(t.dataset.s)) { T.s = t.dataset.s; gsave(); renderAll(); renderPop(); } return true;
    case 'gshow': if (T) { T.at = +t.dataset.i; gsave(); renderAll(); renderPop(); } return true;
    case 'gup': case 'gdn': if (T) { const i = +t.dataset.i, j = act === 'gup' ? i - 1 : i + 1; if (j < 0 || j >= T.ws.length) return true; const cur = gCur(T);
      [T.ws[i], T.ws[j]] = [T.ws[j], T.ws[i]]; T.at = T.ws.indexOf(cur); gsave(); renderAll(); renderPop(); } return true;
    case 'gout': if (T) { const i = +t.dataset.i, spot = gFree(T.s, null); if (!spot) { toast('no room for it on the grid'); return true; }
      const [w] = T.ws.splice(i, 1); T.at = Math.min(T.at || 0, T.ws.length - 1); GRID.tiles.push({ id: gNewId(), x: spot.x, y: spot.y, s: T.s, ws: [w], at: 0 }); gsave(); renderAll(); renderPop(); } return true;
    case 'gm-stack': GWI = null; openPop('sedit'); return true;
    case 'gopen': if (T && T.ws[+t.dataset.i]) { GWI = +t.dataset.i; openPop('wedit'); } return true;
    case 'grmi': if (T) { const i = +t.dataset.i, cur = gCur(T), back = GWI != null; GWI = null; T.ws.splice(i, 1); if (!T.ws.length) { GRID.tiles = GRID.tiles.filter(x => x !== T); GSEL = null; gsave(); closePop(); renderAll(); return true; } T.at = Math.max(0, T.ws.indexOf(cur)); if (T.at < 0) T.at = 0; gsave(); renderAll(); if (T.ws.length < 2) openPop('wedit'); else if (back) openPop('sedit'); else renderPop(); } return true;
    case 'grm': if (T) { if (t.dataset.all === '1' || T.ws.length < 2) { GRID.tiles = GRID.tiles.filter(x => x !== T); GSEL = null; gsave(); closePop(); }
      else { T.ws.splice(T.at || 0, 1); T.at = Math.min(T.at || 0, T.ws.length - 1); gsave(); renderAll(); renderPop(); } } return true;
    case 'greset': GRID = gridDefault(); gsave(); renderAll(); toast('widgets back to the start'); return true;
    case 'wx-here': if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { LOC = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; try { localStorage.setItem('wheel-loc', JSON.stringify(LOC)); } catch (e) {} wxAt = 0; WX = null; loadWx(); renderAll(); if (POP) renderPop(); }, () => toast('couldn’t get your location')); return true;
  }
  return false;
}

// ———— hold any widget to start arranging ————
(() => {
  let h = null;
  document.addEventListener('pointerdown', e => { if (GEDIT || e.button || VIEW !== 'dash') return; const el = e.target.closest && e.target.closest('.wgrid .gt'); if (!el) return;
    h = { x: e.clientX, y: e.clientY, t: setTimeout(() => { h = null; GEDIT = true; HOLDT = Date.now(); window.getSelection && getSelection().removeAllRanges(); renderAll(); }, 550) }; });
  document.addEventListener('pointermove', e => { if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 6) { clearTimeout(h.t); h = null; } });
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, () => { if (h) { clearTimeout(h.t); h = null; } }));
  document.addEventListener('click', e => { if (Date.now() - HOLDT < 400 && e.target.closest && e.target.closest('.wgrid')) { e.stopPropagation(); e.preventDefault(); } }, true);   // the click that ends the hold doesn't open anything
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && GEDIT && !POP) { GEDIT = false; renderAll(); } });
})();
