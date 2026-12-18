'use strict';
// ———— dragging in edit mode: move a tile, or drop it on a same-size tile to stack them ————
(() => {
  let d = null;
  const cellAt = (g, px, py) => { const r = g.getBoundingClientRect(), gap = parseFloat(getComputedStyle(g).columnGap) || 20, cw = (r.width - gap * (GW - 1)) / GW, ch = (r.height - gap * (GH - 1)) / GH;
    return { x: Math.round((px - r.left) / (cw + gap)), y: Math.round((py - r.top) / (ch + gap)), cw, ch, gap, r }; };
  const clear = () => { document.querySelectorAll('.gt.stackhit').forEach(n => n.classList.remove('stackhit')); const o = $('gdrop'); if (o) o.remove(); };
  document.addEventListener('pointerdown', e => {
    if (!GEDIT || e.button) return; const el = e.target.closest && e.target.closest('.wgrid.edit .gt'); if (!el || e.target.closest('.gar')) return;
    const r = el.getBoundingClientRect(), rz = e.target.closest('.grz'); d = { el, id: el.dataset.t, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false, drop: null, rz: rz ? rz.dataset.c : null };
    if (rz) e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!d) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) { d.moved = true; if (!d.rz) d.el.classList.add('drag'); else d.el.classList.add('rsz'); if (POP) closePop(); }
    const t = gTile(d.id), g = $('wgrid'); if (!t || !g) return;
    if (d.rz) {   // resize from a corner: the opposite corner stays put; snap to the nearest size this stack allows
      clear(); const r = g.getBoundingClientRect(), gap = parseFloat(getComputedStyle(g).columnGap) || 20, cw = (r.width - gap * (GW - 1)) / GW, ch = (r.height - gap * (GH - 1)) / GH;
      const px = Math.floor((e.clientX - r.left + gap / 2) / (cw + gap)), py = Math.floor((e.clientY - r.top + gap / 2) / (ch + gap)), [tw, th] = WSZ[t.s];
      const L = d.rz[1] === 'l', U = d.rz[0] === 't', ax = L ? t.x + tw - 1 : t.x, ay = U ? t.y + th - 1 : t.y, dw = Math.abs(px - ax) + 1, dh = Math.abs(py - ay) + 1;
      let best = null; gSizes(t).forEach(s => { const [w, h] = WSZ[s], x = L ? ax - w + 1 : ax, y = U ? ay - h + 1 : ay; if (!gFits(x, y, s, t.id)) return;
        const sc = Math.abs(w - dw) + Math.abs(h - dh); if (!best || sc < best.sc) best = { s, x, y, sc }; });
      d.drop = best ? { size: best.s, x: best.x, y: best.y } : null;
      if (best) { const [w, h] = WSZ[best.s], m = document.createElement('div'); m.id = 'gdrop'; m.className = 'gdrop'; m.style.cssText = `grid-column:${best.x + 1} / span ${w};grid-row:${best.y + 1} / span ${h}`; g.appendChild(m); }
      return;
    }
    d.el.style.transform = `translate(${dx}px, ${dy}px)`; clear();
    const under = document.elementFromPoint(e.clientX, e.clientY), ot = under && under.closest('.gt'), o = ot && ot.dataset.t !== d.id ? gTile(ot.dataset.t) : null;
    const wheel = x => x.ws.some(z => z.w === 'wheel');
    if (o && o.s === t.s && !wheel(o) && !wheel(t)) { ot.classList.add('stackhit'); d.drop = { stack: o.id }; return; }
    const c = cellAt(g, e.clientX - d.ox, e.clientY - d.oy);
    if (gFits(c.x, c.y, t.s, t.id)) { d.drop = { x: c.x, y: c.y }; const [w, h] = WSZ[t.s], m = document.createElement('div'); m.id = 'gdrop'; m.className = 'gdrop'; m.style.cssText = `grid-column:${c.x + 1} / span ${w};grid-row:${c.y + 1} / span ${h}`; g.appendChild(m); }
    else d.drop = null;
  });
  const end = () => {
    if (!d) return; const x = d; d = null; clear(); x.el.classList.remove('drag', 'rsz'); x.el.style.transform = '';
    const t = gTile(x.id); if (!t) return;
    if (!x.moved) { if (GPLACE) { if (!gPlace(t)) toast('it can’t go in that stack'); return; } GSEL = t.id; openPop(t.ws.length > 1 ? 'sedit' : 'wedit'); renderAll(); return; }
    HOLDT = Date.now();   // the click that ends a drag doesn't count
    if (x.drop && x.drop.stack) { const o = gTile(x.drop.stack); o.ws = o.ws.concat(t.ws); o.at = o.ws.length - t.ws.length + (t.at || 0); GRID.tiles = GRID.tiles.filter(z => z !== t); }
    else if (x.drop) { t.x = x.drop.x; t.y = x.drop.y; if (x.drop.size) t.s = x.drop.size; }
    gsave(); renderAll();
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();

function nextUpHtml(pen, max) {
  const ev = true, now = Date.now(), all = nextSrc().filter(e => (e.e || e.t) > now);
  const up = all.filter(e => !e.a).slice(0, max || 4);
  const dot = e => e.col ? `<i class="cdot" style="background:${esc(e.col)}" title="${esc(calName(e.cal))}"></i>` : '';
  const multi = calList().length > 1;
  return `<div class="card up" data-act="upcoming"><div class="ct">next up${pen || ''}</div>` + (!ev ? '<div class="muted">–</div>' : up.length ? up.map(e => `<div class="ev"><div class="n">${dot(e)}${esc(e.n)}</div><div class="w">${e.due ? evWhen(e, now) : e.t <= now ? 'now until ' + fmtT(e.e) : (D0(e.t) === today() ? 'today' : dayLabel(e.t)) + ', ' + fmtT(e.t)}${e.cal && multi ? '<span class="gp"></span><span class="gp">' + esc(calName(e.cal)) + '</span>' : ''}</div></div>`).join('') : '<div class="muted">nothing on the calendar</div>') +
    (ev && all.length > up.length ? `<div class="more">+${all.length - up.length} more ${IC.r}</div>` : '') + '</div>';
}
function upcomingBody() {
  const now = Date.now(), T = today(), list = shownEv().filter(e => (e.e || e.t) > now), cl = calList();
  let html = cl.length > 1 ? '<div class="cchips">' + cl.map(c => `<button class="cchip${calOn(c.name) ? '' : ' off'}" style="--c:${esc(c.col || '#8E8E93')};--ci:${ink(esc(c.col || '#8E8E93'))}" data-act="calchip" data-cal="${esc(calName(c.name))}"><i></i>${esc(calName(c.name))}</button>`).join('') + '</div>' : '';
  let last = null;
  list.forEach(e => { const dk = Math.max(D0(e.t), T);
    if (dk !== last) { html += `<div class="dh">${dk === T ? 'today' : dk === T + 864e5 ? 'tomorrow' : dayLabel(dk)}</div>`; last = dk; }
    const when = e.a ? 'all day' : e.t <= now ? 'now until ' + fmtT(e.e) : fmtT(e.t) + ' – ' + fmtT(e.e);
    html += `<div class="ev"><i class="cdot" style="background:${esc(e.col || '#8E8E93')}"></i><div><div class="n" style="white-space:normal">${esc(e.n)}</div><div class="w">${gapj(when, e.cal && cl.length > 1 ? esc(calName(e.cal)) : '')}</div></div></div>`; });
  return html + (last === null ? '<div class="muted">nothing on the calendar</div>' : '');
}
function openUpcoming() {
  $('drawer').innerHTML = `<div class="dhd"><h2>upcoming</h2><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div><div class="upl" id="upl">${upcomingBody()}</div>`;
  $('scrim').classList.add('on'); $('drawer').classList.add('on');
}
function toggleCal(name) {
  CALS[name] = !calOn(name); store.set('wheel-cals', CALS);
  const u = $('upl'); if (u && $('drawer').classList.contains('on')) { const st = $('drawer').scrollTop; u.innerHTML = upcomingBody(); $('drawer').scrollTop = st; }
  renderAll();
}
const VOPTS = [['weather', 'weather'], ['budget', 'food budget'], ['completion', 'completion']];
const vName = k => (VOPTS.find(o => o[0] === k) || VOPTS[1])[1];
function slotHtml() {
  const pen = `<span class="r"><button class="iconbtn sm" data-act="slotedit" aria-label="${slotEdit ? 'done' : 'change widget'}">${slotEdit ? TICK : PENCIL}</button></span>`;
  if (slotEdit) return `<div class="card vcard"><div class="ct">variable${pen}</div><div class="cdbody cdf"><select class="txt" data-slot="1">${VOPTS.map(([k, l]) => `<option value="${k}"${SLOT === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
  return SLOT === 'completion' ? completionHtml(pen) : SLOT === 'weather' ? weatherHtml(pen) : budgetHtml(pen);
}
// completion: assignments done ÷ all of a class's assignments this semester, one bar per class (like the sheet's chart)
function completionHtml(pen) {
  const A = data.assignments || [], codes = courseList().map(c => c.code).filter(c => !isExtra(c));
  const rows = codes.map(c => { const m = A.filter(a => a.c === c); return { c, n: m.length, d: m.filter(a => a.d).length }; }).filter(r => r.n);
  return `<div class="card vcard"><div class="ct">completion${pen}</div><div class="cbars">${rows.map(r => { const p = Math.round(100 * r.d / r.n), m = String(r.c).match(/^([a-z]+)\s*(\d.*)$/i) || [0, r.c, ''];
    return `<div class="cb" title="${esc(spaceCode(r.c))}: ${r.d} of ${r.n} done"><div class="cbt"><i data-c="${esc(r.c)}" data-p="${p}" style="height:${CBP[r.c] != null ? CBP[r.c] : p}%;background:${colorFor(r.c)};--cd:color-mix(in srgb, ${colorFor(r.c)} 32%, #000)"><b class="${p < 30 ? 'out' : ''}">${p}</b></i></div><span>${esc(m[1])}<br>${esc(m[2])}</span></div>`; }).join('')}</div></div>`;
}
// weather (same source and drawings as the phone): open-meteo at your saved location, Raleigh until the browser shares one
let WX = null, wxAt = 0;
let LOC = { lat: 35.78, lon: -78.64 }; try { const c = JSON.parse(localStorage.getItem('wheel-loc') || 'null'); if (c && isFinite(c.lat) && isFinite(c.lon)) LOC = c; } catch (e) {}
const WXL = { clear: 'clear', partly: 'partly cloudy', cloudy: 'cloudy', fog: 'foggy', rain: 'rain', snow: 'snow', storm: 'storms' };
function fitWx() {   // trim each weather icon's viewBox to what's drawn, so the icon fills its space instead of floating in padding
  document.querySelectorAll('svg.wxart:not([data-fit])').forEach(sv => { try { const b = sv.getBBox(); if (!b.width || !b.height) return; const p = 3;
    sv.setAttribute('viewBox', `${b.x - p} ${b.y - p} ${b.width + p * 2} ${b.height + p * 2}`); sv.dataset.fit = '1'; } catch (e) {} });
}
// weather scene: a small landscape window on the right of the weather widget; faded long into the card so it's a suggestion, not a picture
// drawn in a 160 × 138 box anchored to the right edge; sky follows the condition and day/night; motion is CSS (off with reduced motion)
function loadWx() {
  if (Date.now() - wxAt < 15 * 60000) return; wxAt = Date.now();
  if (DEMO) { WX = { t: 62, k: 'partly', day: true, hi: 68, lo: 51 }; return; }
  const go2 = () => fetch('https://api.open-meteo.com/v1/forecast?latitude=' + LOC.lat + '&longitude=' + LOC.lon + '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto&forecast_days=1')
    .then(r => r.json()).then(j => { WX = { t: Math.round(j.current.temperature_2m), k: wxKind(j.current.weather_code), day: !!j.current.is_day, hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) }; if (VIEW === 'dash') renderAll(); }).catch(() => { wxAt = 0; });
  let asked = false; try { asked = localStorage.getItem('desk-loc-asked') === '1'; } catch (e) {}
  if (navigator.geolocation && !asked) { try { localStorage.setItem('desk-loc-asked', '1'); } catch (e) {}
    navigator.geolocation.getCurrentPosition(p => { LOC = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; try { localStorage.setItem('wheel-loc', JSON.stringify(LOC)); } catch (e) {} go2(); }, go2, { timeout: 8000, maximumAge: 30 * 60000 });
  } else go2();
}
function weatherHtml(pen) {
  loadWx();
  return `<div class="card vcard wxw"><div class="ct">weather${pen}</div>${WX ? `<div class="wxbox"><div class="wxtx"><div class="big">${WX.t}°</div><div class="wxd"><b>${esc(WXL[WX.k])}</b><span>${WX.hi}° / ${WX.lo}°</span></div></div>${wxScene(WX.k, WX.day)}</div>` : '<div class="muted">loading…</div>'}</div>`;
}
function budgetHtml(pen) {
  const W = data.weeks || [], T = today(), next = W.find(w => w.t >= T && w.budget != null);
  if (!next) return `<div class="card vcard"><div class="ct">food budget${pen || ''}</div>${KEY ? '<div class="muted">–</div>' : '<button class="lk" data-act="bud-set">set your semester amount</button>'}</div>`;
  const days = Math.round((next.t - T) / 864e5);
  const top = Math.max(...W.filter(w => w.budget != null).map(w => +w.budget)) || 1;
  return `<div class="card vcard bgc">${coinPile(next.budget / top)}<div class="ct">food budget${pen || ''}</div><div class="big">$${cnt('budget', next.budget, 2)}</div><div class="muted">should be left ${byDay(next.t, dayLabel)}${days > 1 ? ', in ' + days + '\u00a0day' + (days === 1 ? '' : 's') : ''}</div></div>`;
}
let cdEdit = false;
function cdForm() {
  const opt = (v, l) => `<option value="${v}"${CD.mode === v ? ' selected' : ''}>${l}</option>`;
  return `<div class="cdbody cdf"><select class="txt" data-cd="mode">${opt('ldoc', 'last day of classes')}${opt('exam', 'next exam')}${opt('custom', 'custom day')}</select>` +
    (CD.mode === 'ldoc' ? `<input class="txt" type="date" data-cd="ldoc" value="${esc(CD.ldoc)}">` : '') +
    (CD.mode === 'custom' ? `<div class="two"><input class="txt" data-cd="title" maxlength="40" value="${esc(CD.title)}"><input class="txt" type="date" data-cd="date" value="${esc(CD.date)}"></div>` : '') +
    '</div>';
}
function countdownHtml(w, s) {
  const C = cdCfg(w);
  const T = today(), A = data.assignments;
  let target = NaN, title = '', sub = '', bar = '';
  if (C.mode === 'exam') {
    const ahead = A.filter(a => !a.d && /^ex/i.test(a.y) && a.t >= T).sort((x, y) => x.t - y.t);
    title = 'next exam';
    if (ahead.length) { target = ahead[0].t; const same = ahead.filter(a => D0(a.t) === D0(target));
      sub = same.map(a => `<div class="one">${gapj(`<b style="color:${ink(colorFor(a.c))}">${esc(spaceCode(a.c))}</b>`, esc(a.n))}</div>`).join(''); }
    else sub = 'no exams ahead';
  } else if (C.mode === 'custom') { target = fromYmd(C.date); title = C.title || 'countdown'; }
  else {
    const R = cdRoll(C.ldoc || CD.ldoc, termList(), fromYmd, T); target = R.target; title = R.title;   // the semester's own date unless you picked one; after it, rolls on (D4)
    if (R.kind === 'ldoc') { const togo = A.filter(a => !a.d && a.t < target + 864e5 && !isExtra(a.c)).length, all = A.filter(a => !isExtra(a.c)).length;
      sub = !all ? 'no assignments' : togo + ' assignment' + (togo === 1 ? '' : 's') + ' to go'; }
    else if (R.kind === 'exams') sub = 'classes ended ' + dayLabel(R.from);
    else if (R.kind === 'next') sub = 'enjoy the break';
    else sub = isNaN(R.ended) ? 'add next semester in settings' : 'ended ' + dayLabel(R.ended) + ' · add next semester in settings';
  }
  const d = Math.round((target - T) / 864e5), t0 = termNow(), st0 = C.mode === 'custom' && C.from ? fromYmd(C.from) : t0 && t0.start ? fromYmd(t0.start) : target - 120 * 864e5;
  bar = isNaN(target) ? '' : cdDots(Math.min(st0, T), target, s === 'B' ? 20 : 22, s === 'B' ? 7 : 1);
  const num = isNaN(d) ? (title === 'classes are over' ? 'done' : '–') : d > 1 ? d + ' days' : d === 1 ? '1 day' : d === 0 ? 'today' : 'done', subH = C.mode === 'exam' ? sub : `<div class="one">${esc(sub)}</div>`;
  if (s === 'S') return `<div class="card wsm cds"><div class="ct">${esc(title)}</div><div class="big">${isNaN(d) ? (title === 'classes are over' ? '✓' : '–') : d > 0 ? d : d === 0 ? 'today' : 'done'}</div>${d > 0 ? `<div class="muted">${d === 1 ? 'day' : 'days'}</div>` : ''}</div>`;
  if (s === 'B') return `<div class="card vcard cdb"><div class="ct">${esc(title)}</div><div class="cdbody"><div class="big huge">${num}</div><div class="muted cdsub">${subH}</div></div>${bar}</div>`;
  return `<div class="card vcard cdm"><div class="ct">${esc(title)}</div><div class="cdrow"><span class="big">${num}</span><span class="muted cdsub">${subH}</span></div>${bar}</div>`;
}
function dashGradesHtml() {
  const L = live(); if (!L) return '<div class="card"><div class="ct">grades</div><div class="muted">–</div></div>';
  if (!L.courses.length) return `<div class="card"><div class="ct">grades</div><div class="emptyw"><button class="link" data-act="add-course">add a course</button></div></div>`;
  return `<div class="card gcard${showGrades ? '' : ' hid'}" data-act="eye-card"><div class="ct">grades<span class="r"><button class="eyebtn" data-act="eye" aria-label="${showGrades ? 'hide grades' : 'show grades'}">${showGrades ? EYE_OPEN : EYE_SHUT}</button></span></div>
    <div class="glist${showGrades ? '' : ' masked'}">${L.courses.map(c => `<button data-act="course" data-code="${esc(c.code)}"><b style="color:${ink(colorFor(c.code))}">${esc(spaceCode(c.code))}</b><span class="nm">${esc(c.name)}</span><span class="gn">${c.raw != null ? f2(c.raw) : '–'}</span><b class="gl">${c.raw != null ? esc(c.letter || '–') : ''}</b></button>`).join('')}</div></div>`;
}
const raItem = x => `<div class="xi${x.d ? ' done' : ''}"><button class="chk${x.d ? ' on' : ''}" style="--c:${colorFor('wv')};--ci:${ink(colorFor('wv'))}" data-act="ra" data-r="${x.r}" data-n="${esc(x.n)}">${CHECK}</button><span class="t">${esc(x.n)}${x.note ? ` <span class="muted" style="margin-left:.4em">${esc(x.note)}</span>` : ''}</span><span class="d${!x.d && x.t != null && x.t < today() ? ' late' : ''}">${x.t != null ? dayLabel(x.t) : esc(x.due)}</span></div>`;
function raHtml(limit) {
  const ra = data.ra; if (ra === undefined) return '<div class="card"><div class="ct">ra tasks</div><div class="muted">–</div></div>';
  if (ra === null) return '<div class="card"><div class="ct">ra tasks</div><div class="muted">–</div></div>';
  let list = ra.filter(x => (showRaDone || !x.d) && !x._gone).sort((x, y) => (x.d - y.d) || (x.t == null) - (y.t == null) || (x.t || 0) - (y.t || 0));
  const more = limit && list.length > limit ? list.length - limit : 0; if (limit) list = list.slice(0, limit);
  return `<div class="card"><div class="ct">ra tasks<span class="r"><button class="link" data-act="radone">${showRaDone ? 'hide done' : 'show done'}</button></span></div><div class="xlist">${list.map(raItem).join('') || '<div class="empty">no open RA tasks</div>'}</div>${more ? `<div class="muted" style="font-size: var(--fs-footnote);margin-top:6px"><button class="link" data-act="ra-all">${more} more</button></div>` : ''}</div>`;
}
function todoOrder() {
  const td = data.todo || [];
  if (!data._todoOrder) data._todoOrder = td.slice().sort((x, y) => (x.d - y.d) || (x.t == null) - (y.t == null) || (x.t || 0) - (y.t || 0)).map(x => x.id);
  const pos = id => { const i = data._todoOrder.indexOf(id); return i < 0 ? 1e9 : i; };
  return td.slice().sort((x, y) => pos(x.id) - pos(y.id));
}
function todoHtml(limit) {
  const td = data.todo;
  const head = `<div class="ct">to-do<span class="r"><a class="link" href="https://tasks.google.com/" target="_blank" rel="noopener">google tasks ${IC.ext}</a></span></div>`;
  if (td === undefined) return `<div class="card">${head}<div class="muted">–</div></div>`;
  if (td === null) return `<div class="card">${head}<div class="muted">–</div></div>`;
  let list = todoOrder().filter(x => !x.d);
  const more = limit && list.length > limit ? list.length - limit : 0; if (limit) list = list.slice(0, limit);
  return `<div class="card">${head}<div class="xlist">${list.map(x => `<div class="xi${x.d ? ' done' : ''}"><button class="chk${x.d ? ' on' : ''}" style="--c:var(--tint)" data-act="todo" data-id="${esc(x.id)}">${CHECK}</button><span class="t">${esc(x.n)}</span><span class="d${!x.d && x.t != null && x.t < today() ? ' late' : ''}">${x.t != null ? dayLabel(x.t) : ''}</span></div>`).join('') || '<div class="empty">nothing to do</div>'}</div>
    ${more ? `<div class="muted" style="font-size: var(--fs-footnote);margin-top:6px"><button class="link" data-act="td-all">${more} more</button></div>` : ''}
    <div class="addline"><input class="txt" id="td-new" aria-label="new to-do" data-k="td-new" autocomplete="off"><input class="txt" type="date" id="td-due"></div></div>`;
}
