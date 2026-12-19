'use strict';
// ===================== events =====================
function mdAdd(it) {   // the add-assignment row, filled in from moodle; the type is left for Sam
  const d = newDraft(); Object.assign(d.f, { n: it.title, c: it.code, y: '' }); if (it.due) d.f.t = ymd(D0(it.due)); d.md = it.key;
  if (VIEW !== 'sheet') go('sheet'); else renderAll(); scroller().scrollTop = 0;
  setTimeout(() => { const n = document.querySelector(`[data-draft="${d.id}"][data-df="y"]`) || document.querySelector(`[data-draft="${d.id}"][data-df="n"]`); if (n) n.focus(); }, 60);
}
function mdApprove(a, it, quiet) {   // the moodle grade, written the way that category counts (quiet: filled in on its own, said all at once)
  const pts = mdPoints(a) && it.max != null;
  if (pts) { if (String(a.o == null ? '' : a.o) !== String(it.max)) saveCell(a, 'o', String(it.max), document.createElement('input')); saveCell(a, 'g', String(it.grade), document.createElement('input')); }
  else { const p = mdPct(it); if (p == null) { if (!quiet) toast('moodle has no percent for this'); return false; } saveCell(a, 'g', String(Math.round(p * 100) / 100), document.createElement('input')); }
  if (quiet) return true;
  mdSet('i:' + it.key, Object.assign({}, mdSt('i:' + it.key), { seen: it.grade, r: 1 })); toast('grade added to ' + a.n); return true;
}
// the chrome helper (shared.js Helper; helper/): told who's signed in and the course codes; what it finds is saved here,
// through the same requests as everything else, so the phone sees it on its next open
let HST = null, HHELLO = '';
function helperHello() { if (!Helper || !Helper.has() || DEMO || !authed() || !data) return; const codes = courseList().map(c => c.code), k = codes.join(',') + '|' + (KEY ? 's' : 'f'); if (k === HHELLO) return; HHELLO = k; Helper.hello(codes); }
if (Helper) {
  Helper.on(s => { const was = HST; HST = s; if (was && was.busy && !s.busy) { MDSYNC = false; } if (VIEW === 'settings' || (was && was.busy) !== s.busy) renderAll(); });
  Helper.onData(async p => {
    if (DEMO || !authed()) return false;
    if (p.moodle && p.moodle.rows.length) { if (p.moodle.key && !KEY) await post({ action: 'moodle_key', key: p.moodle.key, site: p.moodle.site }); const r = await post({ action: 'moodle_save', rows: p.moodle.rows, pulled: p.pulled }); if (r && r.ok === false) return false; }
    if (p.canvas) { const r = await post({ action: 'canvas_save', rows: p.canvas.rows, pulled: p.pulled, site: p.canvas.site }); if (r && r.ok === false) return false; }
    MD = null; MDSYNC = false; loadMoodle(); return true;
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { HHELLO = ''; helperHello(); } });
}
// moodle and canvas, applied on their own (lmsAuto: shared.js); runs once per new snapshot or sheet change
let LMSRUN = '';
function lmsRun() {
  if (DEMO || !MD || !data || !Array.isArray(data.assignments) || data.historyOnly || DRAFTS.length || editing()) return;
  const sig = (MD.pulled || 0) + '|' + ((MD.canvas || {}).pulled || 0) + '|' + (MD.rows || []).length + '|' + data.assignments.length + '|' + (data.term || ''); if (sig === LMSRUN) return; LMSRUN = sig;
  const cats = code => { const g = data.grades && data.grades.courses && data.grades.courses.find(c => c.code === code); return g && g.rule ? (g.rule.categories || []).map(c => ({ abbr: c.abbr, name: c.name || '' })) : []; };
  const todo = lmsAuto(MD, data.assignments, courseList().map(c => c.code), mdGuess, cats); if (!todo.length) return;
  const done = [], items = [], put = (k, v) => { MD.state[k] = v; const i = items.findIndex(x => x.key === k); if (i >= 0) items[i].value = v; else items.push({ key: k, value: v }); };
  let added = 0;
  todo.forEach(x => { const id = x.it ? 'i:' + x.it.key : '', was = () => Object.assign({}, MD.state[id] || {});
    if (x.kind === 'base') put('m:base:' + x.src, x.value);
    else if (x.kind === 'seen-due') put(id, Object.assign(was(), { due: x.it.due }));
    else if (x.kind === 'link') { put(id, Object.assign(was(), { link: { c: x.row.c, n: x.row.n }, due: x.it.due || null })); done.push(x); }
    else if (x.kind === 'due') { saveCell(x.row, 't', ymd(D0(x.it.due)), document.createElement('input')); put(id, Object.assign(was(), { due: x.it.due })); done.push(x); }
    else if (x.kind === 'grade') { if (mdApprove(x.row, x.it, true)) { put(id, Object.assign(was(), { seen: x.it.grade })); done.push(x); } }
    else if (x.kind === 'add') { const fields = { name: x.it.title, due: ymd(D0(x.it.due)), className: x.it.code, type: x.type || '', grade: x.it.grade == null ? '' : String(x.it.grade), outOf: x.it.max == null ? '' : String(x.it.max) };
      data.assignments.push({ r: 0, n: fields.name, c: fields.className, y: fields.type, t: D0(x.it.due), d: false, g: fields.grade === '' ? '' : Number(fields.grade), o: x.it.max });
      put(id, Object.assign(was(), { link: { c: fields.className, n: fields.name }, due: x.it.due, seen: x.it.grade == null ? undefined : x.it.grade }));
      added++; done.push(x); post({ action: 'add', fields, retry: true }).catch(() => {}); } });
  LMSRUN = (MD.pulled || 0) + '|' + ((MD.canvas || {}).pulled || 0) + '|' + (MD.rows || []).length + '|' + data.assignments.length + '|' + (data.term || '');
  if (items.length) post({ action: 'moodle_states', items }).catch(() => {});
  if (added) setTimeout(() => load(true), 2500);
  const said = lmsSay(done); if (said) toast(said); renderAll();
}
function startAdd(after) {
  const d = newDraft(after);
  if (VIEW !== 'sheet') go('sheet'); else renderAll();
  if (after == null) scroller().scrollTop = 0;
  setTimeout(() => { const n = document.querySelector(`[data-draft="${d.id}"][data-df="n"]`); if (n) { n.focus(); if (after != null) n.scrollIntoView({ block: 'center' }); } }, 30);
}
// back from google with drive permission for a background: open the picker where they left off
setTimeout(() => { if (!DrivePick.resume()) return; SSEC = 'appearance'; go('settings'); renderAll(); DrivePick.pick().then(f => Bg.upload(f)).then(() => { renderAll(); toast('background from google drive'); }, e => { if (e) toast(String(e.message || e)); }); }, 1200);
// arranging widgets: a click on the empty background finishes, like tapping the wallpaper on an iphone ("done" still works)
document.addEventListener('click', e => { if (!GEDIT || VIEW !== 'dash' || POP) return; const x = e.target; if (!x.closest || x.closest('.gt, .gcell, .head, button, a, input, select, .pop, #ctxm, .side')) return; if (!x.closest('#main')) return; GEDIT = false; GPLACE = null; renderAll(); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-view]'); if (!t) return;
  { const ae = document.activeElement; if (ae && ae.tagName === 'INPUT' && ae !== t && ae.closest && ae.closest('#v-settings') && t.closest('#v-settings')) ae.blur(); }   // Safari keeps focus in the box on a button click, which would hold back the settings re-render
  const act = t.dataset.act;
  if (!act && t.dataset.view) return go(t.dataset.view);
  const holder = t.closest('[data-i]');
  if (act && (act[0] === 'g' || act === 'wx-here') && gAct(act, t)) return;
  if (act && /^(fr-|lt-|friends-go)/.test(act) && socialAct(t, act)) return;
  switch (act) {
    case 'go': return go(t.dataset.view);
    case 'del': { const a = byIdx(holder && holder.dataset.i); if (a) deleteAssignment(a); return; }
    case 'done': { const a = byIdx(t.dataset.i != null ? t.dataset.i : holder && holder.dataset.i); if (a) toggleDone(a); return; }
    case 'wk-': weekOff--; return renderAll();
    case 'wk+': weekOff++; return renderAll();
    case 'wk0': weekOff = 0; return renderAll();
    case 'eye': showGrades = !showGrades; return renderAll();
    case 'cdedit': cdEdit = !cdEdit; return renderAll();
    case 'gedit-go': GEDIT = true; return go('dash');
    case 'go-mdset': closePop(); GEDIT = false; SSEC = 'moodle'; store.set('desk-setsec', SSEC); return go('settings');
    case 'md-repick': MDQ = ''; return mdPicker(t.dataset.key);
    case 'md-unlink': { const id = 'i:' + t.dataset.key, old = mdSt(id); mdSet(id, Object.assign({}, old, { link: null })); toast('unlinked', () => mdSet(id, old)); return; }
    case 'md-arch2': { const id = 'i:' + t.dataset.key, old = mdSt(id); mdSet(id, Object.assign({}, old, { arch: 1 })); toast('archived', () => mdSet(id, old)); return; }
    case 'md-all': return mdDrawer('all');
    case 'md-sync': return mdSync(false);
    case 'hx-copy': { (navigator.clipboard ? navigator.clipboard.writeText('chrome://extensions') : Promise.reject()).then(() => toast('copied: paste it into a new tab'), () => toast('type chrome://extensions into a new tab')); return; }
    case 'ad-save': return addSave();
    case 'ad-cancel': return closePop();
    case 'gpa': showGpa = !showGpa; return renderAll();
    case 'course': if (VIEW === 'dash' && !showGrades) { showGrades = true; return renderAll(); } return openCourse(t.dataset.code);
    case 'eye-card': showGrades = !showGrades; return renderAll();
    case 'close': return closeDrawer();
    case 'pop': return openPop(t.dataset.p, t);
    case 'popdone': return closePop();
    case 'pv-ai': if (PASTE) { PASTE.ai = !PASTE.ai; renderPop(); } return;
    case 'pv-copy': { const x = $('pv-prompt'); if (x) { try { navigator.clipboard.writeText(x.value); } catch (e) { x.select(); document.execCommand('copy'); } t.textContent = 'copied'; setTimeout(() => { if (t.isConnected) t.textContent = 'copy'; }, 1400); } return; }
    case 'paste': { if (VIEW !== 'sheet') go('sheet'); PASTE = PASTE || { cls: '', text: '', rows: [] }; openPop('paste'); setTimeout(() => { const x = $('pv-text'); if (x) x.focus(); }, 30); return; }
    case 'pv-go': return pasteAdd();
    case 'asg': { if (DRAGGED || !t.classList.contains('done')) return; const a = byIdx(t.dataset.i); if (a) { AEA = a; openPop('asg', t); } return; }   // open cards: the split buttons do it; a completed card opens its editor (for grades)
    case 'asgedit': { if (DRAGGED) return; const chipEl = t.closest('.chip'); const a = chipEl && byIdx(chipEl.dataset.i); if (!a) return; AEA = a; openPop('asg', chipEl); const g = document.querySelector('#pop [data-ae="g"]'); if (g) { g.focus(); g.select(); } return; }
    case 'ae-del': { const a = asgCur(); if (!a) return; closePop(); return deleteAssignment(a); }
    case 'setsec': REPORT = null; NEWT = null; NEWC = null; FIN = null; SSEC = t.dataset.s; store.set('desk-setsec', SSEC); SQ = ''; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (VIEW !== 'settings') return go('settings', false); renderAll(); $('main').scrollTop = 0; return;
    case 'mox': MOX = !MOX; return renderAll();
    case 'term': { const tm = termList().find(x => x.id === t.dataset.id); if (!tm) return; RCSEL = tm.id === (data && data.term) ? null : tm.id; loadReport(tm); return renderAll(); }
    case 'term-open': REPORT = null; RCSEL = null; return switchTerm(t.dataset.id);
    case 'rc-x': { const k = t.dataset.k; RCOPEN[k] = !RCOPEN[k]; return renderAll(); }
    case 'report-x': REPORT = null; return renderAll();
    case 'cal-on': Cloud.grant('cal', 'cal-on'); return;
    case 'cal-off': Cloud.revoke('cal'); Cloud.clearCal(); EVT = null; store.set('desk-ev', null); if (data) { data.events = []; data.calendars = []; } toast('calendar disconnected. to remove the permission completely: your google account › security › third-party access'); return renderAll();
    case 'past-open': return openPop('past', t);
    case 'past-mode': PAST.mode = t.dataset.m; return renderPop();
    case 'past-go': pastGo(); return;
    case 'nt-open': SSEC = 'semesters'; NEWT = { name: guessTermName(), start: '', ldoc: '', exams: '' }; return renderAll();
    case 'nt-x': NEWT = null; return renderAll();
    case 'nt-go': return newTerm();
    case 'reload': return location.reload();
    case 'retry': LOADERR = ''; renderAll(); return load();
    case 'fin-open': finOpen(); renderAll(); $('main').scrollTop = 0; return;
    case 'fin-x': FIN = null; return renderAll();
    case 'fin-go': return finGo();
    case 'gsignin': return Cloud.connect(false);
    case 'si-school': schoolSet(SCHOOL().id === 'ncsu' ? 'unc' : 'ncsu'); return renderAll();
    case 'export': return exportAll(t.dataset.f || 'xlsx');
    case 'acct-wipe': if (!ACCT.wipe) { ACCT.wipe = true; renderAll(); setTimeout(() => { if (ACCT.wipe) { ACCT.wipe = false; renderAll(); } }, 5000); return; }
      ACCT.wipe = false; post({ action: 'start_over' }).then(() => (window.Cloud && CLOUD() ? Cloud.sync().catch(() => {}) : null)).then(() => { if (window.Setup) Setup.reset(); wipeLocal(); }).catch(x => toast('couldn’t: ' + (x.message || x))); return;
    case 'acct-signout': Cloud.signOut(); INVITED = false; store.set('desk-cache', null); data = null; LIVE = null; SIGNERR = ''; renderAll(); return;
    case 'invite': { const i = $('inv-email'), e = i && i.value.trim().toLowerCase(), nm = (($('inv-name') || {}).value || '').trim().toLowerCase(), sc = (($('inv-school') || {}).value) || 'ncsu'; if (!e) return; ACCT.busy = true; ACCT.err = ''; renderAll();
      post({ action: 'invite', email: e, school: sc, name: nm }).then(j => { ACCT.invite = Object.assign({}, j, { name: nm, school: j.school || sc }); ACCT.users = null; }).catch(x => { ACCT.err = String(x.message || x); }).finally(() => { ACCT.busy = false; renderAll(); }); return; }
    case 'a11y-ts': a11ySet('text', Number(t.dataset.v) || 1); renderAll(); return;
    case 'rq-yes': { const e = t.dataset.e, sc = t.dataset.s || 'ncsu', who = sc === 'unc' ? t.dataset.g : e, nm = String(t.dataset.n || '').trim().split(/\s+/)[0].toLowerCase(); ACCT.busy = true; ACCT.err = ''; renderAll();   // unc: the gmail they'll sign in with, their unc.edu kept as a note
      post({ action: 'invite', email: who, school: sc, note: sc === 'unc' ? e : '', name: String(t.dataset.n || '').trim().toLowerCase() }).then(j => { ACCT.invite = Object.assign({}, j, { name: nm, school: sc }); ACCT.users = null; ACCT.reqs = (ACCT.reqs || []).filter(q => q.email !== e); }).catch(x => { ACCT.err = String(x.message || x); }).finally(() => { ACCT.busy = false; renderAll(); }); return; }
    case 'rq-no': { const e = t.dataset.e; ACCT.reqs = (ACCT.reqs || []).filter(q => q.email !== e); renderAll(); post({ action: 'request_dismiss', email: e }).catch(() => toast('couldn’t dismiss that')); return; }

    case 'bg-clear': Bg.clear().then(renderAll); return;
    case 'bg-preset': Bg.preset(t.dataset.id).then(renderAll); return;
    case 'bg-cdel': { const b = Bg.get(), cs = b.colors.slice(), k = +t.dataset.i; cs[k] = ''; if (k === 1 && cs[2]) { cs[1] = cs[2]; cs[2] = ''; } Bg.colors(cs).then(renderAll); return; }
    case 'bg-custom': { const b = Bg.get(); Bg.colors(b.kind === 'color' ? b.colors.slice() : ['#E9E2D3', '#C9D6C3', ''], b.kind === 'color' ? b.style : 'fade').then(renderAll); return; }
    case 'bg-style': { const b = Bg.get(); Bg.colors(b.colors, t.dataset.v).then(renderAll); return; }
    case 'bg-crop': Bg.cropper(renderAll); return;
    case 'myph-x': Social.setPhoto(null).then(() => { renderAll(); toast('back to your google photo'); }, e => toast(String(e.message || e))); return;
    case 'bg-rm': Bg.remove(+t.dataset.s).then(renderAll); return;
    case 'bg-use': Bg.use(+t.dataset.s).then(renderAll); return;
    case 'acct-pause': { const e = t.dataset.e, p = !!t.dataset.p, u = (ACCT.users || []).find(x => x.email === e); if (u) u.paused = p; renderAll();
      post({ action: 'user_pause', email: e, paused: p }).then(() => toast(p ? 'paused. they can’t open the app until you resume them.' : 'resumed')).catch(x => { if (u) u.paused = !p; toast(String(x.message || x)); renderAll(); }); return; }
    case 'news-open': if (!GEDIT && newsDrawer(t.dataset.link)) e.preventDefault(); return;
    case 'pad-pick': { const x = wOf(t); if (x && x.w === 'letters') { x.with = t.dataset.e; gsave(); renderAll(); if (POP) renderPop(); } return; }
    case 'race-style': { const x = wOf(t); if (x && x.w === 'race') { x.rstyle = t.dataset.v; gsave(); renderAll(); if (POP) renderPop(); } return; }

    case 'bud-step': { const x = trkList().find(y => y.id === t.dataset.id); if (!x) return; if (!budUSD(x)) return budStep(x.id, +t.dataset.d); BUDQ = { id: x.id, d: +t.dataset.d }; openPop('budq', t); return; }
    case 'bud-type': { if (GEDIT) return; const x = trkList().find(y => y.id === t.dataset.id); if (!x) return; BUDQ = { id: x.id, d: -1, type: true }; openPop('budq', t); setTimeout(() => { const i = $('budq'); if (i) i.focus(); }, 30); return; }
    case 'bud-q1': if (BUDQ) { budStep(BUDQ.id, (BUDQ.d > 0 ? 1 : -1) * Number(t.dataset.v)); BUDQ = null; closePop(); } return;
    case 'bud-own': if (BUDQ) { BUDQ.type = true; BUDQ.fixed = true; renderPop(); setTimeout(() => { const i = $('budq'); if (i) i.focus(); }, 30); } return;
    case 'bud-apply': { const v = Number(String(($('budq') || {}).value || '').replace(/[$,\s]/g, '')); if (!(v > 0) || !BUDQ) { toast('type an amount'); return; } const d = +t.dataset.d || BUDQ.d, amt = Math.round(v * 100) / 100; BudRecent.add(d > 0 ? 'added' : 'spent', amt); budStep(BUDQ.id, d * amt); BUDQ = null; closePop(); return; }
    case 'bud-unit': budEdit(wOf(t), x => { x.unit = t.dataset.v === '$' ? '$' : 'n'; }); if (POP) renderPop(); return;
    case 'bud-show': { const w = wOf(t); if (w && w.w === 'budget') { w.show = t.dataset.v || undefined; gsave(); renderAll(); if (POP) renderPop(); } return; }
    case 'bud-setup': { const T2 = gTile(t.dataset.wt); if (!T2) return; GSEL = T2.id; GWI = +t.dataset.wi || 0; GEDIT = true; renderAll(); openPop('wedit'); return; }
    case 'trk-go': closePop(); SSEC = 'widgets'; go('settings'); renderAll(); return;
    case 'trk-add': { const id = t.dataset.id, d = +t.dataset.d, T = trkList(), x = T.find(y => y.id === id); if (!x) return; x.left = Math.max(0, Math.round((x.left + d) * 100) / 100); renderAll();
      post({ action: 'tracker_add', id, delta: d }).catch(e => { x.left = Math.max(0, x.left - d); toast(String(e.message || e)); renderAll(); }); return; }
    case 'trk-new': { const n = t.dataset.n, v = +t.dataset.v; trkSave(trkList().concat([{ id: Math.random().toString(36).slice(2, 10), name: n || 'tracker', start: v, left: v }])); return; }
    case 'trk-rm': { const L = trkList().slice(); L.splice(+t.dataset.i, 1); trkSave(L); return; }
    case 'inv-send': { const e = t.dataset.e, x = Invite.text(e, t.dataset.n, t.dataset.s); ACCT.sent = Object.assign({}, ACCT.sent, { [e]: 'busy' }); renderAll();
      post({ action: 'invite_send', to: e, subject: x.subject, text: x.body, html: Invite.html(e, t.dataset.n, t.dataset.s) })
        .then(j => { if (!j.ok) throw new Error(j.error); ACCT.sent[e] = 'ok'; const u = (ACCT.users || []).find(y => y.email === e); if (u) u.emailed = j.emailed || Date.now(); })
        .catch(err => { delete ACCT.sent[e]; if (/not-yet|needs-auth/.test(String(err.message))) { ACCT.send = false; window.open(Invite.gmail(e, t.dataset.n, t.dataset.s), '_blank', 'noopener'); } else toast('couldn’t send: ' + String(err.message || err).slice(0, 80)); })
        .finally(() => { if (VIEW === 'settings' && SSEC === 'account') renderAll(); }); break; }
    case 'inv-copy': Invite.copy(t.dataset.e, t.dataset.n, t.dataset.s).then(ok => { t.textContent = ok ? 'copied · paste into any email' : 'couldn’t copy'; setTimeout(() => { if (t.isConnected) t.textContent = 'copy the email'; }, 2500); }); return;
    case 'acct-del': { const e = t.dataset.e; if (ACCT.del !== e) { ACCT.del = e; renderAll(); setTimeout(() => { if (ACCT.del === e) { ACCT.del = null; renderAll(); } }, 5000); return; }
      ACCT.del = null; post({ action: 'user_remove', email: e }).then(() => { toast('removed ' + e); ACCT.users = null; renderAll(); }).catch(x => toast('couldn’t: ' + (x.message || x))); return; }
    case 'add-course': SSEC = 'courses'; store.set('desk-setsec', SSEC); SQ = ''; REPORT = null; NEWT = null; FIN = null;
      NEWC = { step: 1, code: '', name: '', full: '', credits: '3', color: nextColor(), tpl: '', head: {}, cats: [] }; if (VIEW !== 'settings') go('settings', false); else renderAll();
      setTimeout(() => { const i = document.querySelector('[data-nc=code]'); if (i) i.focus(); }, 60); return;
    case 'nc-syl': Setup.open(Object.assign(setupOpts(), { only: 'courses', onDone: () => renderAll() })); return;
    case 'nc-open': NEWC = { step: 1, code: '', name: '', full: '', credits: '3', color: nextColor(), tpl: '', head: {}, cats: [] }; renderAll(); setTimeout(() => { const i = document.querySelector('[data-nc=code]'); if (i) i.focus(); }, 30); return;
    case 'nc-x': NEWC = null; return renderAll();
    case 'nc-back': NEWC.step--; NEWC.err = ''; return renderAll();
    case 'nc-next': if (ncValid(NEWC.step)) { NEWC.step++; renderAll(); setTimeout(() => { const i = document.querySelector('#sxpane input'); if (i && NEWC && NEWC.step === 2) i.focus(); }, 30); } return;
    case 'nc-go': return addCourse();
    case 'nc-color': NEWC.color = t.dataset.c; return renderAll();
    case 'nc-tpl': { const tp = NC_TPL.find(x => x[0] === t.dataset.t); NEWC.tpl = tp[0]; NEWC.head = tp[2] ? Object.assign({}, tp[2]) : {}; NEWC.cats = (tp[3] || []).map(c => ({ name: c[0], type: c[1], weight: c[2], items: c[3], drop: c[4] })); return renderAll(); }
    case 'nc-add': NEWC.cats.push({ name: '', type: '', weight: '', items: '', drop: '' }); renderAll(); setTimeout(() => { const r = document.querySelectorAll('.nctab tbody tr'); const i = r.length && r[r.length - 1].querySelector('input'); if (i) i.focus(); }, 30); return;
    case 'nc-rm': NEWC.cats.splice(+t.dataset.i, 1); return renderAll();
    case 'term-back': { const c = termCur(); if (c) switchTerm(c.id); return; }
    case 'sidewk': { SIDEOFF += +t.dataset.d || 0; SIDEFRESH = true; const box = SIDE === 'wheel' ? $('swwrap') : $('slamp'); if (box) box.classList.add('fade');
      setTimeout(() => { sideWheel(); if (box) box.classList.remove('fade'); }, 180); return; }
    case 'side': SIDE = SIDES.some(x => x[0] === t.dataset.s) ? t.dataset.s : 'wheel'; store.set('desk-side', SIDE); return renderAll();
    case 'accent': ACC = t.dataset.c || ''; store.set('desk-accent', ACC); applyAccent(); return renderAll();
    case 'upedit': upEdit = !upEdit; return renderAll();
    case 'setupslot': UPSLOT = t.dataset.v; store.set('desk-upslot', UPSLOT); renderPop(); return renderAll();
    case 'md-read': { const p = t.closest('[data-p]'), c = t.closest('.mdi[data-k]');
      if (p) { const id = 'p:' + p.dataset.p; mdSet(id, mdSt(id).r ? null : { r: 1 }); } else if (c) { const id = 'i:' + c.dataset.k, st = mdSt(id); mdSet(id, Object.assign({}, st, { r: st.r ? 0 : 1 })); } return; }
    case 'md-open': { const p = t.closest('[data-p]'); if (p) mdDrawer(p.dataset.p); return; }
    case 'md-exp': { const p = t.closest('[data-p]'); if (p) mdDrawer(p.dataset.p); return; }   // opens big, like a course from the grades widget
    case 'md-accept': { const c = t.closest('.mdi[data-k], .mdr[data-k]'), a = byIdx(t.dataset.i); if (!c || !a) return; const id = 'i:' + c.dataset.k;
      mdSet(id, Object.assign({}, mdSt(id), { link: { n: a.n, c: a.c }, r: 1 })); toast('linked to ' + a.n, () => mdSet(id, Object.assign({}, mdSt(id), { link: null }))); return; }
    case 'md-pick': { const c = t.closest('.mdi[data-k], .mdr[data-k]'); if (c) { MDQ = ''; MDPK = c.dataset.k; openPop('mdpick', c); setTimeout(() => { const i = $('mdp-q'); if (i) i.focus(); }, 30); } return; }
    case 'md-both': { const c = t.closest('.mdr[data-k]'), a = byIdx(t.dataset.i), d = mdData(), it = c && d && d.items.find(x => x.key === c.dataset.k); if (!a || !it) return; const id = 'i:' + it.key;
      mdSet(id, Object.assign({}, mdSt(id), { link: { n: a.n, c: a.c }, r: 1 }), true); mdApprove(a, it); return; }
    case 'mdp-link': { const a = byIdx(t.dataset.i), id = 'i:' + MDPK; if (!a) return; closePop(); mdSet(id, Object.assign({}, mdSt(id), { link: { n: a.n, c: a.c }, r: 1 })); toast('linked to ' + a.n, () => mdSet(id, Object.assign({}, mdSt(id), { link: null }))); return; }
    case 'mdp-add': { const d = mdData(), it = d && d.items.find(x => x.key === MDPK); closePop(); if (it) mdAdd(it); return; }
    case 'md-link': { const id = 'i:' + t.dataset.key, a = byIdx(t.dataset.i); if (!a) return; closeDrawer();
      mdSet(id, Object.assign({}, mdSt(id), { link: { n: a.n, c: a.c }, r: 1 })); toast('linked to ' + a.n, () => mdSet(id, Object.assign({}, mdSt(id), { link: null }))); return; }
    case 'md-add': { const c = t.closest('.mdi[data-k], .mdr[data-k]'), d = mdData(), it = c && d && d.items.find(x => x.key === c.dataset.k); if (it) mdAdd(it); return; }
    case 'md-arch': { const c = t.closest('.mdi[data-k], .mdr[data-k]'); if (!c) return; const id = 'i:' + c.dataset.k;
      mdSet(id, Object.assign({}, mdSt(id), { arch: 1 })); toast('archived', () => mdSet(id, Object.assign({}, mdSt(id), { arch: 0 }))); return; }
    case 'md-unarch': { const id = 'i:' + t.dataset.key; mdSet(id, Object.assign({}, mdSt(id), { arch: 0 })); return; }
    case 'md-tyes': case 'md-tno': { const c = t.closest('.mdr[data-k]'), q = c && mdQueue().find(x => x.it.key === c.dataset.k); if (!q) return; const id = 'i:' + q.it.key, yes = act === 'md-tyes';
      mdSet(id, Object.assign({}, mdSt(id), { subAsk: yes ? 'done' : 'no', r: 1 }), true); if (yes && q.row && !q.row.d) toggleDone(q.row); else renderAll(); return; }   // asked once: either answer stops the question
    case 'tour': return Tour.start(tourOpts());
    case 'md-setup': SSEC = 'moodle'; store.set('desk-setsec', SSEC); return go('settings');
    case 'md-approve': { const c = t.closest('.mdi[data-k], .mdr[data-k]'), q = c && mdQueue().find(x => x.it.key === c.dataset.k); if (q && q.row) mdApprove(q.row, q.it); return; }
    case 'md-mine': { const c = t.closest('.mdi[data-k], .mdr[data-k]'), q = c && mdQueue().find(x => x.it.key === c.dataset.k); if (!q || !q.row) return;
      AEA = q.row; openPop('asg', c); mdSet('i:' + q.it.key, Object.assign({}, q.st, { seen: q.it.grade, r: 1 }), true);
      setTimeout(() => { const g = document.querySelector('#pop [data-ae="g"]'); if (g) { g.focus(); g.select(); } }, 40); return; }   // open from the card first, then save without redrawing it away
    case 'md-launch': { const si = $('md-site'), site = String(si ? si.value : MD_SITE).trim().replace(/\/+$/, '').replace(/^(?!https?:\/\/)/, 'https://'), u = mdLaunchUrl(site);
      if (!u || !/\./.test(site)) { toast('add your school’s moodle address first'); if (si) si.focus(); return; }
      MD_SITE = site; store.set('wheel-md-site', site); window.open(u, '_blank'); return; }
    case 'md-pull': { const i = $('md-key'), key = i && i.value.trim(), si = $('md-site'), site = String(si ? si.value : MD_SITE).trim().replace(/\/+$/, '').replace(/^(?!https?:\/\/)/, 'https://');
      if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w.~-]+)*$/i.test(site)) { toast('add your school’s moodle address first'); if (si) si.focus(); return; }
      const key2 = mdKeyFrom(key); if (!key2) { toast('that isn’t a moodle key or a moodlemobile:// link'); return; }
      MD_SITE = site; store.set('wheel-md-site', site);
      i.value = ''; MDPULL = 'starting'; renderAll();
      moodlePull(key2).then(n => toast('pulled ' + n + ' things from moodle')).catch(e => { MDPULL = null; toast('couldn’t pull: ' + ((e && e.message) || 'moodle didn’t answer')); renderAll(); }); return; }
    case 'setslot': SLOT = t.dataset.v; store.set('desk-slot', SLOT); renderPop(); return renderAll();
    case 'note-add': return addNote();
    case 'note-rm': return rmNote(t.dataset.k);
    case 'ask-claude': return askClaude(false);
    case 'ask-cancel': return askClaude(true);
    case 'note-copy': { try { navigator.clipboard.writeText(notesList().map(n => '• ' + n.x).join('\n')); } catch (x) {} t.textContent = 'copied'; setTimeout(() => { if (t.isConnected) t.textContent = 'copy list'; }, 1200); return; }
    case 'slotedit': slotEdit = !slotEdit; return renderAll();
    case 'gpa2': showGpa2 = !showGpa2; return renderAll();
    case 'rules': return openRules(t.dataset.code);
    case 're-rm': RE.cats.splice(+t.dataset.k, 1); return renderRules();
    case 're-add': RE.cats.push({ name: '', type: '', weight: '', items: '', combine: t.dataset.k === 'extra' ? 'extra → final grade' : 'average', drop: '', map: '', until: '', opt: {} }); renderRules(); $('drawer').scrollTop = $('drawer').scrollHeight; return;
    case 're-save': return saveRules();
    case 're-revert': RE = reFrom(RE.code); return renderAll();
    case 'upcoming': return openUpcoming();
    case 'calchip': return toggleCal(t.dataset.cal);
    case 'sheetmore': return POP === 'sheetmore' ? closePop() : openPop('sheetmore', t);
    case 'gs': if (POP === 'sheetmore') closePop(); SF.gs = !SF.gs; saveSF(); $('v-sheet').innerHTML = ''; fitGs(); return renderAll();
    case 'add': if (VIEW === 'sheet' && SF.gs) { SF.gs = false; saveSF(); $('v-sheet').innerHTML = ''; fitGs(); } return startAdd();
    case 'g100': { const tr = t.closest('tr.row'), a = tr && byIdx(tr.dataset.i), inp = tr && tr.querySelector('[data-f="g"]'); if (!a || !inp) return;   // full marks in one click; the row stays until you change tabs
      const f = String(fullOf(a)); STAY.add(kOf(a)); delete TEST[kOf(a)]; inp.value = f; saveCell(a, 'g', f, inp); return; }
    case 'sf': STAY.clear(); TEST = {}; SF.f = t.dataset.f; SF.sort = 'due'; SF.dir = 1; saveSF();
      if (SF.gs) post({ action: 'sheet_sort', mode: SF.f }).catch(() => toast('couldn’t sort the sheet'));   // embed: sort the real sheet the same way
      return renderAll();
    case 'scls': { STAY.clear(); const c = t.dataset.c, i = SF.cls.indexOf(c); if (i > -1) SF.cls.splice(i, 1); else SF.cls.push(c); SF.sort = 'due'; SF.dir = 1; saveSF(); return renderAll(); }
    case 'insert': return startAdd(+t.dataset.i);
    case 'draft-ok': return saveDraft(+t.dataset.draft);
    case 'draft-x': DRAFTS = DRAFTS.filter(d => d.id !== +t.dataset.draft); return renderAll();
    case 'sort': { STAY.clear(); const s = t.dataset.s; if (SF.sort === s) SF.dir = -SF.dir; else { SF.sort = s; SF.dir = 1; } saveSF(); return renderAll(); }
    case 'outof': if (POP === 'sheetmore') setTimeout(renderPop, 0); SF.out = !SF.out; if (SF.gs) { SF.gs = false; $('v-sheet').innerHTML = ''; fitGs(); } saveSF(); return renderAll();
    case 'wi-reset': return openCourse(WI.code);
    case 'bg-drive': { DrivePick.pick().then(f => Bg.upload(f)).then(() => { renderAll(); toast('background from google drive'); }, e => { if (e) toast(String(e.message || e)); }); return; }
    case 'lp-save': { LPE.busy = true; renderAll(); post({ action: 'landing_set', landing: LPE.v }).then(() => { LPE.busy = false; renderAll(); toast('front page saved'); }).catch(() => { LPE.busy = false; renderAll(); toast('couldn’t save the front page'); }); return; }
    case 'lp-reset': { ask('put back the front page’s original words?', 'put back').then(ok => { if (!ok) return; LPE.busy = true; renderAll(); post({ action: 'landing_set', landing: {} }).then(() => { try { localStorage.removeItem('wheel-landing'); } catch (e) {} LPE = { v: null, busy: false }; const fr = $('lp-frame'); renderAll(); if (fr) fr.contentWindow.location.reload(); toast('the original words are back'); }).catch(() => { LPE.busy = false; renderAll(); }); }); return; }
    case 'att-today': { const code = t.dataset.code, x = data.attendance.find(y => y.code === code); if (!x) return; const td = D0(Date.now()), d = ymd(td), i = x.dates.findIndex(z => D0(z) === td);   // the widget: one tap logs today, a second takes it back
      if (i >= 0) { const ms = x.dates.splice(i, 1)[0]; changed(); absPost(x, code, d, ms, false); toast(spaceCode(code) + ' absence taken back'); return; }
      x.dates.push(td); changed(); absPost(x, code, d, td, true); const b = document.querySelector(`.attc[data-code="${CSS.escape(code)}"]`); if (b) b.classList.add('attp');
      toast(spaceCode(code) + ' absence added for today', () => { const j = x.dates.indexOf(td); if (j >= 0) { x.dates.splice(j, 1); changed(); absPost(x, code, d, td, false); } }); return; }
    case 'abs-add': { const code = t.dataset.code, d = $('abs-' + code).value; if (!d) return; const x = data.attendance.find(y => y.code === code), ms = fromYmd(d); if (x.dates.some(z => D0(z) === ms)) return; x.dates.push(ms); changed();
      absPost(x, code, d, ms, true); return; }
    case 'abs-rm': { const code = t.dataset.code, d = t.dataset.d, x = data.attendance.find(y => y.code === code), i = x.dates.findIndex(z => D0(z) === fromYmd(d)); if (i < 0) return; const ms = x.dates.splice(i, 1)[0]; changed();
      absPost(x, code, d, ms, false); return; }
    case 'ra': { const x = (data.ra || []).find(y => String(y.r) === t.dataset.r && y.n === t.dataset.n); if (!x) return;
      return checkOff(x, () => post({ action: 'ra_done', row: x.r, n: x.n, done: x.d }), x.d ? 'done: ' + x.n : 'reopened ' + x.n); }
    case 'radone': showRaDone = !showRaDone; return renderAll();
    case 'ra-all': raAll = true; return renderAll();
    case 'td-all': tdAll = true; return renderAll();
    case 'todo': { const x = (data.todo || []).find(y => y.id === t.dataset.id); if (!x) return;
      return checkOff(x, () => post({ action: 'task_done', id: x.id, done: x.d }), 'done: ' + x.n); }
    case 'theme': THEME = t.dataset.t; try { localStorage.setItem('wheel-theme', THEME); } catch (x) {} if (THEME === 'default') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', THEME); return renderAll();
    case 'savekey': { KEY = $('key-in').value.trim(); store.set('wheel-token', KEY); try { localStorage.setItem('wheel-key', KEY); } catch (e) {} data = null; LIVE = null; return load(); }
    case 'sync': return load();
    case 'pick': { const inp = t.parentNode.querySelector('input[type=date]'); if (inp) { try { inp.showPicker(); } catch (x) { inp.focus(); inp.click(); } } return; }
  }
});
// an absence added or removed here (already changed on screen); a failed save puts it back and offers try again
