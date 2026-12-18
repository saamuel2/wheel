'use strict';
// ---------- the front page's words: edited here, previewed live in a small copy of the page, saved for everyone (backend Accounts.gs landingSet_) ----------
let LPE = { v: null, busy: false };
const LPF = [['h', 'headline', 60], ['i', 'intro', 300, 2], ['f1h', 'feature 1', 60], ['f1p', '', 300, 2], ['f2h', 'feature 2', 60], ['f2p', '', 300, 2], ['f3h', 'feature 3', 60], ['f3p', '', 300, 2], ['wh', 'why i built it', 120], ['wl', 'the letter', 2400, 7]];
function lpEditor() { const v = LPE.v || {};
  const f = ([k, l, max, rows]) => `<div class="lprow${l ? '' : ' sub'}"><span class="lpl">${l}</span>${rows ? `<textarea class="txt" rows="${rows}" maxlength="${max}" data-lpk="${k}"${LPE.v ? '' : ' disabled'}>${esc(v[k] || '')}</textarea>` : `<input class="txt" maxlength="${max}" data-lpk="${k}" value="${esc(v[k] || '')}"${LPE.v ? '' : ' disabled'}>`}</div>`;
  return `<div class="lped"><div class="lpprev"><iframe id="lp-frame" src="index.html?preview=1" title="front page preview" tabindex="-1" loading="lazy"></iframe></div><div class="lpfields">${LPF.map(f).join('')}
    <div class="lpbtns"><button class="btn sm" data-act="lp-reset"${LPE.busy ? ' disabled' : ''}>back to the original words</button><button class="btn sm tint" data-act="lp-save"${LPE.busy || !LPE.v ? ' disabled' : ''}>save</button></div></div></div>`; }
function lpHook() {}
addEventListener('message', e => { const fr = $('lp-frame'); if (e.origin !== location.origin || !e.data || !e.data.lpready || !fr || e.source !== fr.contentWindow) return;   // the preview finished loading
  try { if (!LPE.v) { LPE.v = fr.contentWindow.LPread(); renderAll(); } else fr.contentWindow.postMessage({ lp: LPE.v }, location.origin); } catch (x) {} });
function absPost(x, code, d, ms, add) {
  post({ action: add ? 'absence_add' : 'absence_remove', className: code, date: d }).catch(() => {
    if (add) x.dates.splice(x.dates.indexOf(ms), 1); else x.dates.push(ms); changed();
    toast('couldn’t save the absence', () => { if (add) x.dates.push(ms); else x.dates.splice(x.dates.indexOf(ms), 1); changed(); absPost(x, code, d, ms, add); }, null, 'try again');
  });
}
// tick it → it leaves the list right away; undo within a few seconds puts it back before anything is saved
function checkOff(x, save, msg) {
  x.d = !x.d; renderAll();
  let undone = false;
  const tm = setTimeout(() => { if (undone) return; save().catch(() => { x.d = !x.d; renderAll(); toast('couldn’t save ' + (x.n || ''), () => checkOff(x, save, msg), null, 'try again'); }); }, 3500);
  toast(msg, () => { undone = true; clearTimeout(tm); x.d = !x.d; renderAll(); });
}
function addTodo() {
  const inp = $('td-new'), title = inp && inp.value.trim(); if (!title) return;
  const due = $('td-due').value, x = { id: 'tmp' + Date.now(), n: title, d: false, t: due ? fromYmd(due) : null };
  data.todo.push(x); if (data._todoOrder) data._todoOrder.push(x.id); inp.value = ''; renderAll(); setTimeout(() => $('td-new') && $('td-new').focus(), 0);
  post({ action: 'task_add', title, due }).then(j => { const old = x.id; x.id = j.id || x.id; if (data._todoOrder) data._todoOrder[data._todoOrder.indexOf(old)] = x.id; }).catch(() => { data.todo.splice(data.todo.indexOf(x), 1); renderAll(); toast('couldn’t add ' + title, () => { if (!$('td-new')) go('dash'); $('td-new').value = title; $('td-due').value = due || ''; addTodo(); }, null, 'try again'); });
}
document.addEventListener('input', e => {
  if (e.target.dataset && e.target.dataset.re && RE) { setRe(e.target.dataset.re, e.target.value); return; }
  const t = e.target;
  if (t.id === 'sq') { SF.q = t.value; saveSF(); renderAll(); return; }
  if (t.id === 'md-q') { const dr = $('drawer'), k = dr && dr.dataset.md; MDQ = t.value; if (k && k.startsWith('pick:')) { mdPicker(k.slice(5), true); const i = $('md-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } return; }
  if (t.id === 'acc-any') { ACC = t.value; applyAccent(); return; }
  if (t.dataset.pv === 'text' && PASTE) { PASTE.text = t.value; PASTE.rows = parseSchedule(t.value); Import.dedupe(PASTE.rows, data.assignments, PASTE.cls); return pasteRefresh(true); }   // duplicates come in unticked
  if (t.dataset.pvr && PASTE) { const [i, k] = t.dataset.pvr.split('.'); if (k !== 'on') PASTE.rows[+i][k] = k === 'type' ? t.value.toUpperCase() : t.value; return pasteRefresh(false); }
  if (t.dataset.nc && NEWC) { let v = t.value; if (t.dataset.nc === 'code') { v = v.toLowerCase().replace(/\s+/g, ''); if (v !== t.value) t.value = v; } NEWC[t.dataset.nc] = v; NEWC.err = ''; return ncRefresh(); }
  if (t.dataset.ncc && NEWC) { const [i, k] = t.dataset.ncc.split('.'); NEWC.cats[+i][k] = k === 'type' ? t.value.toUpperCase() : t.value; return ncRefresh(); }
  if (t.dataset.nh && NEWC) { NEWC.head[t.dataset.nh] = t.value; return ncRefresh(); }
  if (t.dataset.fin && FIN) { const [i, k] = t.dataset.fin.split('.'); FIN.rows[+i][k] = t.value; return; }
  if (t.dataset.nt && NEWT) { NEWT[t.dataset.nt] = t.value; NEWT.err = ''; const g = $('nt-go'); if (g) g.disabled = !(NEWT.name.trim() && NEWT.start && NEWT.ldoc); return; }
  if (t.id === 'set-q' && VIEW === 'course') { SQ = t.value; go('settings', false); const q = $('set-q'); if (q) { q.focus(); q.setSelectionRange(SQ.length, SQ.length); } return; }
  if (t.id === 'set-q') { SQ = t.value; const p = $('sxpane'); if (p) p.innerHTML = setPaneHtml(); document.querySelectorAll('.sxnav button').forEach(b => b.classList.toggle('on', !SQ.trim() && b.dataset.s === SSEC)); return; }
  if (t.dataset.draft && t.dataset.df) { const d = DRAFTS.find(x => x.id === +t.dataset.draft); if (d) d.f[t.dataset.df] = t.value; return; }
  if (t.dataset.gr === 'name') { GR.name = t.value; store.set('wheel-greet', GR); GP.key = ''; return; }
  if (t.dataset.wi != null && WI) { const it = WI.items[+t.dataset.wi], v = t.value.trim();
    if (t.dataset.wf === 'grade') it.grade = v === '' ? null : (isNaN(Number(v)) ? v : Number(v)); else it.possible = v === '' ? null : Number(v);
    t.classList.toggle('changed', !same(t.dataset.wf === 'grade' ? it.grade : it.possible, t.dataset.wf === 'grade' ? it.real : it.realOut)); whatIf(); return; }
  if (t.classList.contains('cell')) t.classList.remove('bad');
  if (t.dataset.f === 'g' && testing() && t.closest('tr.row')) {          // class grades follow what you type
    const a = byIdx(t.closest('tr.row').dataset.i), v = t.value.trim(); if (!a) return;
    if (v === '' || !/^-?[\d.]+(\s*\/\s*[\d.]+|\s*%)?$/.test(v)) delete TEST[kOf(a)]; else TEST[kOf(a)] = isNaN(Number(v)) ? v : Number(v);
    changed();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'acc-any') { ACC = t.value; store.set('desk-accent', ACC); applyAccent(); renderAll(); return; }
  if (t.dataset && t.dataset.act === 'pad-with') { const T2 = gTile(GSEL), x = T2 && gW(T2); if (x && x.w === 'letters') { x.with = t.value; gsave(); renderAll(); renderPop(); } return; }
  if (t.dataset && t.dataset.helpq) { store.set('wheel-help', t.checked); helpOn(t.checked); return; }
  if (t.dataset && t.dataset.fav) { FAV = t.checked ? 'sheets' : 'app'; store.set('desk-fav', FAV); $('fav').href = FAV === 'sheets' ? 'https://ssl.gstatic.com/docs/spreadsheets/spreadsheets-2026-v3.ico' : 'favicon-desktop.png?v=5'; return; }
  if (t.dataset && t.dataset.a11y) { a11ySet(t.dataset.a11y, t.checked); renderAll(); return; }
  if (t.id === 'inv-school') { const nm = ($('inv-name') || {}).value || '', em = ($('inv-email') || {}).value || ''; ACCT.school = t.value; renderAll(); const a = $('inv-name'), b = $('inv-email'); if (a) a.value = nm; if (b) b.value = em; return; }   // keeps what's typed
  if (t.dataset && t.dataset.unc) { const on = t.checked; ACCT.unc = on; post({ action: 'schools_set', unc: on }).then(j => { ACCT.unc = !!j.unc; renderAll(); toast(j.unc ? 'unc can ask for invites now' : 'unc requests are off'); }).catch(() => { ACCT.unc = !on; renderAll(); toast('couldn’t change that'); }); return; }
  if (t.dataset && t.dataset.mo) { MO[t.dataset.mo] = t.checked; store.set('desk-motion', MO); applyMotion(); if (t.dataset.mo === 'all') renderAll(); return; }
  if (t.dataset && t.dataset.dtin !== undefined) {
    const dp = t.parentNode.querySelector('input[type=date]'), y = parseDateText(t.value);
    if (!t.value.trim()) { t.classList.remove('bad'); return; }
    if (!y) { t.classList.add('bad'); return; }
    t.classList.remove('bad'); if (dp.value !== y) { dp.value = y; dp.dispatchEvent(new Event('change', { bubbles: true })); }
    t.value = dayLabel(fromYmd(y)); return;
  }
  if (t.dataset.draft && t.dataset.df) { const d = DRAFTS.find(x => x.id === +t.dataset.draft); if (d) d.f[t.dataset.df] = t.value; if (t.dataset.df === 't') { const s = t.parentNode.querySelector('.dtxt'); if (s) s.value = t.value ? dayLabel(fromYmd(t.value)) : ''; } if (t.dataset.df === 'c') t.style.setProperty('--c', colorFor(t.value)); return; }
  if (t.dataset.rc != null) { const tm = termList().find(x => x.id === t.value); if (tm) { RCSEL = tm.id === (data && data.term) ? null : tm.id; loadReport(tm); renderAll(); } return; }
  if (t.dataset.fin && FIN) { const [i, k] = t.dataset.fin.split('.'); FIN.rows[+i][k] = t.value; return renderAll(); }
  if (t.id === 'bg-file') { const f = t.files && t.files[0]; if (f) Bg.upload(f).then(renderAll, e => toast(String(e.message || e))); return; }
  if (t.id === 'bg-url') { const v = t.value.trim(); (v ? Bg.fromUrl(v) : Bg.clear()).then(renderAll, e => toast(String(e.message || e))); return; }
  if (t.id === 'bg-glass' || t.id === 'bg-blur') return;   // already set while sliding
  if (t.dataset.bgc != null) { const b = Bg.get(), cs = b.colors.slice(); cs[+t.dataset.bgc] = t.value; Bg.colors(cs).then(renderAll); return; }
  if (t.dataset.nws) { const on = Social.newsOn().filter(x => x !== t.dataset.nws); if (t.checked) on.push(t.dataset.nws); Social.setNews(on); return; }
  if (t.dataset.race) { Social.setRace(t.dataset.race, t.checked); renderAll(); return; }
  if (t.id === 'lt-to') { LT.to = t.value; return; }
  if (t.dataset.gstackadd != null && t.value) { const T = gTile(t.dataset.gstackadd), k = t.value; if (T && gCan(k, T)) { const w = { w: k }; if (k === 'budget') w.tid = trkNext(); if (k === 'countdown') w.id = 'cd' + Date.now().toString(36); T.ws.push(w); T.at = T.ws.length - 1; gsave(); renderAll(); renderPop(); } return; }
  if (t.dataset.trk != null) { const L = trkList().map(x => Object.assign({}, x)), x = L[+t.dataset.trk], f = t.dataset.f; if (!x) return; if (f === 'name') x.name = t.value.trim() || 'tracker'; else { const v = Number(String(t.value).replace(/[$,\s]/g, '')); if (!(v >= 0)) { toast('that isn’t a number'); renderAll(); return; } if (f === 'start' && (x.left > v || x.left === x.start)) x.left = v; x[f] = v; } trkSave(L); return; }
  if (t.dataset.trkw) { const T2 = gTile(GSEL), w = T2 && gW(T2); if (w && w.w === 'budget') { w.tid = t.value; gsave(); renderAll(); renderPop(); } return; }
  if (t.dataset.garon) { GARON = t.checked; store.set('desk-stackarrows', GARON); document.documentElement.classList.toggle('garon', GARON); return; }
  if (t.dataset.bud && data) { const v = t.value.trim(); post({ action: 'budget_set', amount: v || 0 }).then(j => { if (!j.ok) throw new Error(j.error); return load(); }).catch(e => toast(String(e.message || e))); }
  if (t.dataset.acct === 'name' && data && data.account) { const n = t.value.trim().slice(0, 40); data.account.name = n; if (data.profile) data.profile.name = n; GP.key = ''; post({ action: 'name_set', name: n }).then(() => toast('saved')).catch(() => toast('couldn’t save your name')); return; }
  if (t.dataset.pv === 'cls' && PASTE) { PASTE.cls = t.value; PASTE.rows.forEach(r => { if (r.dup) r.on = true; }); Import.dedupe(PASTE.rows, data.assignments, PASTE.cls); return pasteRefresh(true); }
  if (t.dataset.pvr && PASTE && /\.c$/.test(t.dataset.pvr)) { PASTE.rows[+t.dataset.pvr.split('.')[0]].c = t.value; return pasteRefresh(false); }
  if (t.dataset.pvr && PASTE && t.type === 'checkbox') { const i = +t.dataset.pvr.split('.')[0]; PASTE.rows[i].on = t.checked; t.closest('tr').classList.toggle('off', !t.checked); return pasteRefresh(false); }
  if (t.dataset.ae) { const a = asgCur(); if (!a) return; const f = t.dataset.ae;
    if (f === 'd') { if (!!a.d !== t.checked) toggleDone(a); }
    else saveCell(a, f, t.value, t);
    if (f === 'c' || f === 'd' || f === 't') renderPop(); return; }
  if (t.dataset.cal && t.type === 'checkbox') { toggleCal(t.dataset.cal); return; }
  if (t.dataset.cd) { const w = t.dataset.cdw && t.dataset.cdw !== 'cd0' ? gFindW(t.dataset.cdw) : null, c = w ? cdCfg(w) : CD; c[t.dataset.cd] = t.value; if (t.dataset.cd === 'date') c.from = ymd(today()); if (w) gsave(); else saveCD(); renderAll(); if (POP) renderPop(); return; }
  if (t.dataset.gs) { showGrades = t.checked; renderAll(); return; }
  if (t.dataset.slot) { SLOT = t.value; store.set('desk-slot', SLOT); slotEdit = false; renderAll(); return; }
  if (t.dataset.upslot) { UPSLOT = t.value; store.set('desk-upslot', UPSLOT); upEdit = false; renderAll(); return; }
  if (t.dataset.mdf) { mdSet('f:' + t.dataset.mdf, { on: t.checked }); return; }
  if (t.dataset.gr) { GR[t.dataset.gr] = t.type === 'checkbox' ? t.checked : t.value; store.set('wheel-greet', GR); GP.key = ''; return; }
  if (t.dataset.f && t.closest('tr.row')) { const a = byIdx(t.closest('tr.row').dataset.i); if (a) saveCell(a, t.dataset.f, t.value, t); }
});
