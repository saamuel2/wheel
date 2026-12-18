// Friends' accounts: "sign in with google", and everything they keep lives in their own Google Drive, in a hidden
// app file (drive.appdata) that only this app can see. Nothing of theirs is stored anywhere else; Sam's own setup
// (connection key + his sheets) doesn't use any of this.
//
// Cloud.call(body) answers the same requests the Apps Script backend does (read, done, edit, add, course_add, term_new,
// moodle_save, …), so both apps work unchanged: it changes the copy in this browser at once, keeps a list of the changes,
// and sends the whole file to Drive a moment later. If the phone and the computer both changed things, the changes not
// sent yet are played again on top of the newer file. Moodle is read straight from the browser with the person's own key.
// Needs engine.js, sheetrules.js and lms.js (moodleFetch) first.
(function (root) {
  // the Google sign-in client: nc state's own project (Internal), or for unc the "assignments app schools" project (shared.js SCHOOLS).
  // Each project has its own hidden Drive folder, so a person's file lives with their school's project. Public ids, not secrets.
  const NCSU_CLIENT = '574487352148-1ea865tc37so0davdahq9k3qldg8bkb9.apps.googleusercontent.com';
  const clientId = () => (typeof SCHOOL === 'function' && SCHOOL().client) || NCSU_CLIENT;
  const BACKEND = 'https://script.google.com/macros/s/AKfycbyE5xal4egIeVobrupwSZYgtbmTQL781t3pHox0GeEMQCsSQe7T65qXm1P4pBzDonN5/exec';   // only asked whether an email is invited, and given feedback notes
  const SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.appdata', FILE = 'assignments.json';
  // extra permissions, asked for only when a feature needs them: a google sheets copy of your data, and reading your calendar
  const EXTRA = { file: 'https://www.googleapis.com/auth/drive.file', cal: 'https://www.googleapis.com/auth/calendar.readonly' };
  const DAY = 864e5, ls = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

  // ---------- who ----------
  const user = () => ls.get('wheel-guser', null), tok = () => ls.get('wheel-gtoken', null);
  const tokenOk = () => { const t = tok(); return !!(t && t.token && t.exp - Date.now() > 60e3); };
  const configured = () => !!clientId();
  // off to Google and back (auth.html); silent = no screens if they've said yes before
  // has(k): did google grant that extra permission? grant(k, after): ask for it (a redirect), then run `after` on the way back
  const has = k => { const t = tok(); return !!(t && t.scopes && t.scopes.indexOf(EXTRA[k]) > -1 && t.exp > Date.now() + 6e4); };
  function grant(k, after) { const x = ls.get('wheel-gextra', []); if (x.indexOf(k) < 0) { x.push(k); ls.set('wheel-gextra', x); } return connect(false, after); }
  function revoke(k) { ls.set('wheel-gextra', ls.get('wheel-gextra', []).filter(y => y !== k)); }
  function wanted(k) { return ls.get('wheel-gextra', []).indexOf(k) > -1; }
  function takeAfter() { const a = ls.get('wheel-after', ''); ls.del('wheel-after'); return a; }
  // their own google calendar, read-only, straight from this browser (same shape as sam's: n, t, e, a, cal, col)
  let CALC = null;
  async function calendar() {
    if (!has('cal')) return { v: 3, events: [], calendars: [], needsCal: wanted('cal') };
    if (CALC && Date.now() - CALC.at < 10 * 6e4) return CALC.v;
    const H = { Authorization: 'Bearer ' + tok().token }, G = u => fetch(u, { headers: H }).then(r => { if (!r.ok) throw new Error('calendar ' + r.status); return r.json(); });
    const list = (await G('https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader')).items || [];
    const cals = list.filter(c => !c.hidden).map(c => ({ id: c.id, name: c.primary ? 'personal' : (c.summaryOverride || c.summary || ''), col: c.backgroundColor || '#8E8E93', sel: !!(c.selected || c.primary), main: !!c.primary }));
    const now = Date.now(), from = new Date(now - 36e5).toISOString(), to = new Date(now + 21 * 864e5).toISOString(), events = [];
    await Promise.all(cals.filter(c => c.sel).map(c => G('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(c.id) + '/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=' + from + '&timeMax=' + to).then(r => (r.items || []).forEach(ev => {
      if (ev.status === 'cancelled' || (ev.attendees || []).some(a => a.self && a.responseStatus === 'declined')) return;
      const all = !!(ev.start && ev.start.date), t = all ? new Date(ev.start.date + 'T00:00').getTime() : Date.parse(ev.start.dateTime), e = all ? new Date(ev.end.date + 'T00:00').getTime() : Date.parse(ev.end.dateTime);
      events.push({ n: ev.summary || '(no title)', t, e, a: all || e - t >= 20 * 36e5, cal: c.name, col: ev.colorId ? c.col : c.col }); })).catch(() => {})));
    events.sort((a, b) => a.t - b.t);
    CALC = { at: Date.now(), v: { v: 3, events: events.slice(0, 300), calendars: cals.map(({ id, ...c }) => c) } }; return CALC.v;
  }
  // a google sheets copy of their data: an .xlsx uploaded and converted, in their own drive (needs drive.file: this file only)
  async function sheetsCopy(name, bytes) {
    const meta = { name, mimeType: 'application/vnd.google-apps.spreadsheet' }, bd = 'wheel' + Date.now();
    const body = new Blob(['--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bd + '\r\nContent-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n', bytes, '\r\n--' + bd + '--']);
    const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', headers: { Authorization: 'Bearer ' + tok().token, 'Content-Type': 'multipart/related; boundary=' + bd }, body });
    if (!r.ok) throw new Error('google drive said ' + r.status); return r.json();
  }
  function connect(silent, after) {
    if (!clientId()) return false;
    const n = Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem('wheel-gstate', n); } catch (e) {}
    const here = location.pathname.split('/').pop() || 'desktop.html', u = user();
    const want = ls.get('wheel-gextra', []).filter(k => EXTRA[k]).map(k => EXTRA[k]).join(' ');
    const p = { client_id: clientId(), redirect_uri: location.origin + location.pathname.replace(/[^/]*$/, '') + 'auth.html', response_type: 'token', scope: SCOPE + (want ? ' ' + want : ''), include_granted_scopes: 'true',
      state: JSON.stringify({ n, to: here, silent: !!silent, after: after || '' }), prompt: silent ? 'none' : u && u.email && after ? 'consent' : 'select_account' };
    if (u && u.email) p.login_hint = u.email;
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams(p));
    return true;
  }
  function signOut() { ['wheel-gextra', 'wheel-after', 'wheel-guser', 'wheel-gtoken', 'wheel-gerr', 'wheel-ginv', 'wheel-local-doc', 'wheel-local-ops', 'wheel-local-meta', 'wheel-setup'].forEach(ls.del); DOC = null; OPS = []; META = {}; }
  const lastError = () => { const e = ls.get('wheel-gerr', null); return e && Date.now() - e.t < 10 * 6e4 ? e : null; };
  // invite-only: Sam's backend says whether this email is on his list (asked once a day; a dead connection keeps the last answer)
  function invited() {
    const u = user(); if (!u) return Promise.resolve(false);
    const c = ls.get('wheel-ginv', null);
    if (c && c.email === u.email && Date.now() - c.t < DAY) {   // the answer is cached for a day, but say hello every half hour so sam's "seen" time stays current
      if (c.ok && Date.now() - (c.hi || c.t) > 30 * 6e4) { c.hi = Date.now(); ls.set('wheel-ginv', c); fetch(BACKEND, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({ action: 'invited', email: u.email, name: u.name || '', photo: u.picture || '' }) }).then(r => r.json())
        .then(j => { if (j && j.ok && j.invited === false) { ls.set('wheel-ginv', Object.assign({}, c, { ok: false, paused: !!j.paused, t: Date.now() })); location.reload(); } }).catch(() => {}); }   // paused or removed meanwhile: the gate shows
      return Promise.resolve(c.ok); }
    return fetch(BACKEND, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({ action: 'invited', email: u.email, name: u.name || '', photo: u.picture || '' }) }).then(r => r.json())
      .then(j => { const ok = !!(j && j.invited), sc = (j && j.school) || '';
        ls.set('wheel-ginv', { email: u.email, ok, t: Date.now(), school: sc, paused: !!(j && j.paused) });
        // invited for another school than the sign-in used (say an nc state friend who opened a unc link): switch, then sign in again
        // with that school's google project; nothing was saved under the wrong one
        if (ok && sc && typeof schoolId === 'function' && sc !== schoolId()) { schoolSet(sc); ['wheel-gtoken', 'wheel-ginv', 'wheel-local-doc', 'wheel-local-ops', 'wheel-local-meta'].forEach(ls.del); DOC = null; OPS = []; META = {}; connect(false); return new Promise(() => {}); }
        return ok; })
      .catch(() => !!(c && c.email === u.email && c.ok));
  }

  // ---------- the file in Drive ----------
  let DOC = ls.get('wheel-local-doc', null), OPS = ls.get('wheel-local-ops', []), META = ls.get('wheel-local-meta', {}), STATE = 'idle', syncing = false, again = false, timer = 0, lastSync = 0;
  const listeners = [], emit = (k, x) => listeners.forEach(f => { try { f(k, x); } catch (e) {} });
  const status = s => { if (STATE !== s) { STATE = s; emit('status', s); } };
  const persist = () => { ls.set('wheel-local-doc', DOC); ls.set('wheel-local-ops', OPS); ls.set('wheel-local-meta', META); };
  const fresh = () => ({ v: 1, profile: { name: ((user() || {}).given || '').toLowerCase() }, terms: [], t: {}, history: [], notes: [], moodle: { pulled: 0, err: '', site: '', key: '', rows: [], state: {} } });
  async function g(url, opt) {
    const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + tok().token }, (opt || {}).headers || {}) }));
    if (r.status === 401 || r.status === 403) { const e = new Error('google sign-in expired'); e.auth = true; throw e; }
    if (!r.ok) throw new Error('google drive said ' + r.status);
    return r;
  }
  const API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  async function upload(doc) {
    const body = JSON.stringify(doc);
    if (!META.id) {
      const b = 'wheel' + Date.now(), multi = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
      const j = await (await g(UP + '?uploadType=multipart&fields=id,version', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: multi })).json();
      META.id = j.id; return j.version;
    }
    const j = await (await g(UP + '/' + META.id + '?uploadType=media&fields=id,version', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body })).json();
    return j.version;
  }
  // bring this browser and Drive into line; resolves true when Drive had something newer
  async function sync() {
    if (!user()) return false;
    if (syncing) { again = true; return false; }
    if (!tokenOk()) { status('reconnect'); return false; }
    syncing = true; status('syncing'); let changed = false;
    try {
      if (!META.id) { const j = await (await g(API + '?spaces=appDataFolder&fields=files(id,version)&q=' + encodeURIComponent("name='" + FILE + "' and trashed=false"))).json(); if (j.files && j.files[0]) { META.id = j.files[0].id; META.v = null; } }
      let remoteV = null;
      if (META.id) remoteV = (await (await g(API + '/' + META.id + '?fields=id,version')).json()).version;
      if (META.id && remoteV !== META.v) {   // Drive has a newer file (another device): start from it, then add this browser's unsent changes
        const remote = await (await g(API + '/' + META.id + '?alt=media')).json();
        const d = JSON.parse(JSON.stringify(remote && remote.v ? remote : fresh())); OPS.forEach(b => { try { apply(d, b); } catch (e) {} });
        DOC = d; META.v = remoteV; changed = true;
      }
      if (!DOC) DOC = fresh();
      if (OPS.length || !META.id) { META.v = await upload(DOC); OPS = []; }
      persist(); lastSync = Date.now(); status('synced');
    } catch (e) { status(e.auth ? 'reconnect' : 'offline'); if (!DOC) DOC = fresh(); persist(); }
    syncing = false;
    if (changed) emit('remote');
    if (again) { again = false; setTimeout(sync, 50); }
    return changed;
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 1200); };
  async function ready() { if (DOC) return; if (tokenOk()) await sync(); if (!DOC) { DOC = fresh(); persist(); } }

  // ---------- reading: the same shape the backend sends ----------
  const ymd = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const msOf = s => { const p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2]).getTime() : null; };
  const safe = o => JSON.parse(JSON.stringify(o, (k, v) => v === -Infinity ? '-inf' : v === Infinity ? 'inf' : v));
  const MCOLS = ['kind', 'key', 'course', 'code', 'parent', 'title', 'who', 'time', 'due', 'grade', 'max', 'pct', 'url', 'data'];
  const hasWork = b => !!b && ((b.assignments || []).length > 0 || (b.setup || []).length > 0);
  function terms(doc) {   // current = the latest semester that has started; before any has, the soonest one
    const today = ymd(Date.now()), out = doc.terms.slice().sort((a, b) => (a.start || '').localeCompare(b.start || '')).map(t => Object.assign({}, t, { sheet: t.past && !hasWork(doc.t && doc.t[t.id]) ? '' : 'drive' }));  let cur = null;   // a transcript semester has grades but no assignments (no sheet): its report card comes from the gpa record.   // terms oldest first, so imported semesters line up
    out.forEach(t => { if (t.start && t.start <= today && t.status !== 'finished' && (!cur || t.start > cur.start)) cur = t; });
    if (!cur) out.forEach(t => { if (t.status !== 'finished' && t.start && (!cur || t.start < cur.start)) cur = t; });
    out.forEach(t => { if (t === cur) t.status = 'current'; else if (t.status === 'current') t.status = ''; });
    return out;
  }
  // the attendance card's sentence, from the course's own grading rules (friends have no hand-written rule like sam's sheet)
  function attRule(x) {
    const c = (x.cats || []).find(k => String(k.combine || '').toLowerCase() === 'attendance'); if (!c) return 'not graded on attendance';
    const o = {}; String(c.other || '').split(';').forEach(p => { const i = p.indexOf(':'); if (i > 0) o[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim(); });
    const pts = /point/i.test((x.head || {})['grade by'] || ''), w = c.weight === '' || c.weight == null ? '' : c.weight + (pts ? ' points' : '%');
    return (o['free absences'] || 0) + ' free, then −' + (o['per absence'] || 0) + ' each' + (w ? ' · ' + w + ' of your grade' : '');
  }
  function ruleOf(x) { try { const t = SheetRules.tables([{ code: x.code, head: x.head || {}, cats: x.cats || [] }]); return SheetRules.fromSheet(t.courses, t.cats)[0] || null; } catch (e) { return null; } }
  function read(q) {
    const doc = DOC, u = user() || {};
    if (q.part === 'events') return { v: 3, events: [], calendars: [] };
    if (q.part === 'moodle') { const m = doc.moodle || {}, cv = doc.canvas || {};   // canvas rows (from the chrome helper) sit beside moodle's and show in the same widgets
      return { pulled: m.pulled || 0, err: m.err || '', site: m.site || '', connected: !!m.key, canvas: { pulled: cv.pulled || 0, site: cv.site || '', err: cv.err || '' }, rows: (m.rows || []).concat(cv.rows || []).map(r => { const o = {}; MCOLS.forEach((c, i) => o[c] = r[i] == null ? '' : r[i]); if (typeof o.data === 'string') { try { o.data = JSON.parse(o.data); } catch (e) { o.data = {}; } } o.data = o.data || {}; return o; }), state: m.state || {} }; }
    const list = terms(doc), t = list.find(x => x.id === q.term) || list.find(x => x.status === 'current') || list[list.length - 1];
    const base = { v: 3, terms: list, history: doc.history || [], notes: (doc.notes || []).filter(n => !n.done), profile: { name: (doc.profile && doc.profile.name) || '', photo: u.picture || '', trackers: (doc.profile && doc.profile.trackers) || [] }, account: { email: u.email || '', name: (doc.profile && doc.profile.name) || '', budget: (doc.profile && doc.profile.budget) || 0 }, errors: {} };
    if (!t) return Object.assign(base, { term: '', assignments: [], courses: [], setup: [], attendance: [], weeks: [], needsTerm: true });
    const b = doc.t[t.id] || (doc.t[t.id] = { assignments: [], setup: [], colors: {}, attendance: [], nextR: 1 });
    const setup = b.setup.map(x => Object.assign({ layout: 'blocks' }, JSON.parse(JSON.stringify(x)), x.cats && x.cats.length ? {} : { bare: true }));
    return Object.assign(base, { term: t.id,
      assignments: b.assignments.map(a => ({ r: a.r, n: a.n, c: a.c, y: a.y || '', t: msOf(a.due), d: !!a.d, g: a.g == null ? '' : a.g, o: a.o == null ? null : a.o })),
      courses: b.setup.map(x => x.code + ' ' + ((x.cfg && x.cfg.name) || '')), setup, colors: Object.assign({}, b.colors),
      grades: { engine: true, gpa: null, courses: b.setup.filter(x => x.cats && x.cats.length).map(x => { const r = typeof schoolRule === 'function' ? schoolRule(ruleOf(x)) : ruleOf(x); return r && { code: x.code, name: (x.cfg && x.cfg.name) || '', credits: Number(x.cfg && x.cfg.credits) || 0, passFail: !!(r.cutoffs && r.cutoffs.S != null), rule: safe(r) }; }).filter(Boolean) },
      attendance: b.setup.map(x => { const a = (b.attendance || []).find(y => y.code === x.code) || {}; return { code: x.code, rule: a.rule || attRule(x), dates: (a.dates || []).map(msOf) }; }),
      weeks: budgetWeeks(t, doc.profile && doc.profile.budget) });
  }
  // the food budget for a friend: their semester amount, spread evenly from the first day to the last exam. each week says what should be left by its saturday (sam's comes from his sheet)
  function budgetWeeks(t, amt) {
    amt = Number(amt); const s = msOf(t.start), e = msOf(t.exams || t.ldoc); if (!(amt > 0) || !s || !e || e <= s) return [];
    const out = []; let d = new Date(s); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));   // the first saturday
    for (; d.getTime() < e; d.setDate(d.getDate() + 7)) out.push({ t: d.getTime(), budget: Math.round(amt * (e - d.getTime()) / (e - s) * 100) / 100 });
    out.push({ t: e, budget: 0 }); return out;
  }

  // ---------- writing: each request changes the document the way the backend changes the sheet ----------
  const bag = (d, id) => { const ts = terms(d), t = ts.find(x => x.id === id) || ts.find(x => x.status === 'current'); if (!t) throw new Error('make a semester first'); return d.t[t.id] || (d.t[t.id] = { assignments: [], setup: [], colors: {}, attendance: [], nextR: 1 }); };
  const val = g => { if (g === '' || g == null) return ''; const s = String(g).trim(); return s !== '' && !isNaN(Number(s)) ? Number(s) : s; };
  const frac = f => { if (f && f.grade != null) { const m = String(f.grade).trim().match(/^(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/); if (m && Number(m[2]) > 0) { f.grade = Number(m[1]); f.outOf = Number(m[2]); } } return f; };
  const find = (b, row, m) => { let a = b.assignments.find(x => x.r === Number(row)); if (m && a && (a.n !== m.n || a.c !== m.c)) a = null; if (!a && m) a = b.assignments.find(x => x.n === m.n && x.c === m.c); return a; };
  const idFor = (name, taken) => { const m = /^(fall|spring|summer|winter)\s*(\d?)\s+(\d{4})$/i.exec(name.trim()); let base = m ? m[1][0].toLowerCase() + (m[2] || '') + m[3].slice(2) : name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'term', id = base, n = 2; while (taken.includes(id)) id = base + '-' + n++; return id; };
  const GPN = { 'A+': 4.333, A: 4, 'A-': 3.667, 'B+': 3.333, B: 3, 'B-': 2.667, 'C+': 2.333, C: 2, 'C-': 1.667, 'D+': 1.333, D: 1, 'D-': .667, F: 0 };
  const gpOf = L => typeof schoolGP === 'function' ? schoolGP(L) : GPN[L];   // the person's school's grade points (shared.js)
  function apply(d, b) {
    switch (b.action) {
      case 'trackers_set': { d.profile = d.profile || {}; d.profile.trackers = (Array.isArray(b.trackers) ? b.trackers : []).slice(0, 12).map(t => { const st = Math.max(0, Math.min(100000, Number(t.start) || 0)); return { id: String(t.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16) || Math.random().toString(36).slice(2, 10), name: String(t.name || '').trim().slice(0, 30) || 'budget', unit: t.unit === '$' ? '$' : 'n', start: st, left: Math.max(0, Math.min(100000, t.left == null ? st : Number(t.left) || 0)) }; }); return { ok: true, trackers: d.profile.trackers }; }
      case 'tracker_add': { const t = ((d.profile || {}).trackers || []).find(x => x.id === String(b.id)); if (!t) return { ok: false, error: 'no such tracker' }; t.left = Math.max(0, Math.min(100000, Math.round((t.left + (Number(b.delta) || 0)) * 100) / 100)); return { ok: true, trackers: d.profile.trackers }; }
      case 'budget_set': { const n = Math.round(Number(String(b.amount || '').replace(/[$,\s]/g, '')) * 100) / 100; if (!(n >= 0 && n <= 100000)) return { ok: false, error: 'that isn’t an amount' }; d.profile = d.profile || {}; d.profile.budget = n; return { ok: true, budget: n }; }
      case 'name_set': d.profile = d.profile || {}; d.profile.name = String(b.name || '').trim().slice(0, 40); return { ok: true, name: d.profile.name };
      case 'term_new': {
        const name = String(b.name || '').trim().toLowerCase(); if (!name) return { ok: false, error: 'name needed' };
        if (!/^\d{4}-\d{2}-\d{2}$/.test(b.start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(b.ldoc || '')) return { ok: false, error: 'dates needed' };
        if (d.terms.some(t => t.name === name)) return { ok: false, error: 'that semester already exists' };
        const id = idFor(name, d.terms.map(t => t.id)), gpaTerm = (/^(fall|spring|summer|winter)/i.test(name) ? name[0].toUpperCase() : name.slice(0, 3).toUpperCase()) + ((/(\d{4})$/.exec(name) || ['', ''])[1].slice(2));
        d.terms.push({ id, name, start: b.start, ldoc: b.ldoc, exams: b.exams || '', status: '', gpaTerm }); d.t[id] = { assignments: [], setup: [], colors: {}, attendance: [], nextR: 1 };
        return { ok: true, term: id, terms: terms(d) };
      }
      // earlier semesters (from a transcript, or one "before this app" line from totals): finished terms + their gpa rows
      case 'history_import': {
        const norm = c => String(c).replace(/\s+/g, '').toLowerCase(); let n = 0;
        (b.terms || []).forEach(x => {
          const key = String(x.key || '').toUpperCase().slice(0, 6); if (!key || !(x.rows || []).length) return;
          let t = d.terms.find(y => (y.gpaTerm || '').toUpperCase() === key);
          if (!t) { const id = idFor(x.name || key, d.terms.map(y => y.id)); t = { id, name: String(x.name || key).toLowerCase(), start: x.start || '', ldoc: x.start || '', exams: '', status: 'finished', gpaTerm: key, past: true }; d.terms.push(t); d.t[id] = { assignments: [], setup: [], colors: {}, attendance: [], nextR: 1 }; }
          x.rows.forEach(r => { const hrs = Number(r.hours), gp = Number(r.gp); if (!(hrs > 0) || !isFinite(gp)) return;
            const row = { code: String(r.code || 'earlier'), name: String(r.name || ''), term: key, hours: hrs, grade: null, letter: String(r.letter || ''), gp, imported: true };
            const i = d.history.findIndex(h => norm(h.code) === norm(row.code) && h.term === key); if (i >= 0) d.history[i] = row; else d.history.push(row); n++; });
        });
        return { ok: true, added: n, history: d.history, terms: terms(d) };
      }
      case 'term_finish': {
        const t = d.terms.find(x => x.id === b.term); if (!t) return { ok: false, error: 'unknown semester' };
        const term = t.gpaTerm || t.id.toUpperCase(), norm = c => String(c).replace(/\s+/g, '').toLowerCase();
        (b.rows || []).forEach(r => { const L = String(r.letter || '').toUpperCase(), gp = gpOf(L), hrs = r.hours === '' || r.hours == null ? '' : Number(r.hours);
          const row = { code: String(r.code).replace(/^([a-z]+)\s*(\d+[a-z]?)$/i, (m, a, n) => a.toUpperCase() + ' ' + n.toUpperCase()), name: r.name || '', term, hours: hrs === '' ? null : hrs, grade: r.grade === '' || r.grade == null ? null : Number(r.grade), letter: L, gp: gp == null ? null : gp };
          const i = d.history.findIndex(h => norm(h.code) === norm(r.code) && h.term === term); if (i >= 0) d.history[i] = row; else d.history.push(row); });
        t.status = 'finished'; return { ok: true, history: d.history, terms: terms(d) };
      }
      case 'note_add': { const x = String(b.text || '').trim(); if (!x) return { ok: false, error: 'empty note' }; d.notes.push({ t: Number(b.ts) || Date.now(), x, from: b.from || '', done: false }); return { ok: true }; }
      case 'note_done': { const n = d.notes.find(y => !y.done && y.x === String(b.text || '').trim() && (!b.ts || Math.abs(y.t - Number(b.ts)) < 2000)) || d.notes.find(y => !y.done && y.x === String(b.text || '').trim()); if (n) n.done = true; return { ok: true }; }
      case 'moodle_save': { if (!Array.isArray(b.rows)) return { ok: false, error: 'no moodle rows' }; d.moodle = d.moodle || {}; d.moodle.rows = b.rows; d.moodle.pulled = Number(b.pulled) || Date.now(); d.moodle.err = ''; return { ok: true, rows: b.rows.length }; }
      case 'moodle_key': { d.moodle = d.moodle || {}; d.moodle.key = String(b.key || ''); d.moodle.site = String(b.site || '').replace(/\/+$/, ''); return { ok: true }; }
      case 'canvas_save': { if (!Array.isArray(b.rows)) return { ok: false, error: 'no canvas rows' }; d.canvas = { rows: b.rows, pulled: Number(b.pulled) || Date.now(), site: String(b.site || '').replace(/\/+$/, ''), err: '' }; return { ok: true, rows: b.rows.length }; }
      case 'moodle_forget': { d.moodle = { pulled: 0, err: '', site: '', key: '', rows: [], state: {} }; return { ok: true }; }
      case 'moodle_err': { d.moodle = d.moodle || {}; d.moodle.err = String(b.err || ''); return { ok: true }; }
      case 'moodle_state': { d.moodle.state = d.moodle.state || {}; if (b.value == null) delete d.moodle.state[b.key]; else d.moodle.state[b.key] = b.value; return { ok: true }; }
      case 'moodle_states': { d.moodle.state = d.moodle.state || {}; (b.items || []).forEach(it => { if (it && it.key && it.value != null) d.moodle.state[it.key] = it.value; }); return { ok: true, n: (b.items || []).length }; }
      case 'sheet_sort': return { ok: true };
      case 'start_over': { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, fresh()); return { ok: true }; }   // truly from scratch: the moodle key goes too
    }
    const B = bag(d, b.term);
    switch (b.action) {
      case 'done': case 'undone': { const a = find(B, b.row, { n: b.n, c: b.c }); if (!a) return { ok: false, error: 'assignment not found' }; a.d = b.action === 'done'; return { ok: true, row: a.r }; }
      case 'edit': { let a = find(B, b.row, b.match); if (!a && b.alt) a = find(B, b.row, b.alt); if (!a) return { ok: false, error: 'assignment not found' };
        const f = frac(Object.assign({}, b.fields)); if (f.done !== undefined) a.d = !!f.done; if (f.due) a.due = f.due; if (f.name !== undefined) a.n = f.name; if (f.className !== undefined) a.c = f.className; if (f.type !== undefined) a.y = f.type;
        if (f.grade !== undefined) a.g = val(f.grade); if (f.outOf !== undefined) { const o = val(f.outOf); a.o = o === '' ? null : o; } return { ok: true, row: a.r }; }
      case 'add': { const f = frac(Object.assign({}, b.fields)); if (!f.name || !f.className || !f.due) return { ok: false, error: 'missing fields' };
        if (b.retry) { const dup = B.assignments.find(x => x.n === f.name && x.c === f.className && x.due === f.due); if (dup) return { ok: true, row: dup.r, dup: true }; }
        const a = { r: B.nextR++, n: f.name, c: f.className, y: f.type || '', due: f.due, d: !!f.done, g: val(f.grade), o: val(f.outOf) === '' ? null : val(f.outOf) }; B.assignments.push(a); return { ok: true, row: a.r }; }
      case 'add_many': { const nm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ''), have = new Set(B.assignments.map(x => x.c + '|' + nm(x.n)));   // never the same course + name twice
        const rows = (b.rows || []).filter(f => f && f.name && f.className && f.due).map(f => frac(Object.assign({}, f))).filter(f => { const k = f.className + '|' + nm(f.name); if (have.has(k)) return false; have.add(k); return true; }); if (!rows.length) return { ok: true, added: 0, skipped: (b.rows || []).length };
        const r0 = B.nextR; rows.forEach(f => B.assignments.push({ r: B.nextR++, n: f.name, c: f.className, y: f.type || '', due: f.due, d: false, g: val(f.grade), o: val(f.outOf) === '' ? null : val(f.outOf) })); return { ok: true, row: r0, added: rows.length, skipped: (b.rows || []).length - rows.length }; }
      case 'delete': { const a = find(B, b.row, b.match); if (!a) return { ok: false, error: 'assignment not found' }; B.assignments.splice(B.assignments.indexOf(a), 1); return { ok: true, row: a.r }; }
      case 'absence_add': case 'absence_remove': {
        if (!B.setup.some(x => x.code === b.className)) return { ok: false, error: 'course not found' };
        let a = B.attendance.find(x => x.code === b.className); if (!a) { a = { code: b.className, rule: '', dates: [] }; B.attendance.push(a); }
        const i = a.dates.indexOf(b.date); if (b.action === 'absence_add') { if (i >= 0) return { ok: true, dup: true }; a.dates.push(b.date); a.dates.sort(); } else if (i >= 0) a.dates.splice(i, 1); return { ok: true }; }
      case 'course_add': {
        const code = String(b.code || '').toLowerCase().replace(/\s+/g, ''), name = String(b.name || '').trim(), cr = b.credits === '' || b.credits == null ? '' : Number(b.credits);
        if (!/^[a-z]{1,8}\d{2,4}[a-z]{0,2}$/.test(code)) return { ok: false, error: 'the course code should be the subject letters, then the number, like bch351' };
        if (!name) return { ok: false, error: 'name needed' }; if (cr !== '' && isNaN(cr)) return { ok: false, error: 'credit hours must be a number' };
        if (B.setup.some(x => x.code === code)) return { ok: false, error: code + ' is already a course' }; if (B.setup.length >= 8) return { ok: false, error: 'this semester is full: 8 courses' };
        const x = { code, cfg: { name, credits: cr, full: String(b.full || '') }, head: b.head || {}, cats: b.cats || [] };
        if (x.cats.length && !ruleOf(x)) return { ok: false, error: 'these rules don’t compute' };
        B.setup.push(x); if (/^#[0-9a-f]{6}$/i.test(b.color || '')) B.colors[code] = b.color.toLowerCase(); return { ok: true, code };
      }
      case 'course_save': {
        const code = String(b.code || '').toLowerCase(), x = B.setup.find(y => y.code === code); if (!x) return { ok: false, error: 'course ' + code + ' not found' };
        const nx = Object.assign({}, x, { head: b.head || x.head, cats: b.cats || x.cats }); if (nx.cats.length && !ruleOf(nx)) return { ok: false, error: 'these rules don’t compute' };
        x.head = nx.head; x.cats = nx.cats; if (b.cfg) { if (b.cfg.name != null && String(b.cfg.name).trim()) x.cfg.name = String(b.cfg.name).trim(); if (b.cfg.credits != null) x.cfg.credits = b.cfg.credits === '' ? '' : Number(b.cfg.credits); }
        if (b.color && /^#[0-9a-f]{6}$/i.test(b.color)) B.colors[code] = b.color.toLowerCase(); return { ok: true };
      }
    }
    return { ok: false, error: 'not available on this account' };
  }

  // ---------- the one door the apps use ----------
  const WRITE_ONLY_LOCAL = new Set(['moodle_err']);
  async function call(body) {
    await ready();
    if (body.action === 'read' && body.part === 'events') return calendar().catch(e => ({ v: 3, events: [], calendars: [], err: String(e.message || e) }));
    if (body.action === 'read') { if (Date.now() - lastSync > 20e3 && !syncing) setTimeout(sync, 0); return read(body); }
    if (body.action === 'moodle_pull') return pullMoodle();
    if (body.action === 'note_add') { const u = user(); if (u) fetch(BACKEND, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({ action: 'feedback', email: u.email, text: body.text, device: /app\.html/.test(location.pathname) ? 'phone' : 'computer' }) }).catch(() => {}); }   // to Sam's "Friend feedback" list
    const res = apply(DOC, body);
    if (res && res.ok !== false && !WRITE_ONLY_LOCAL.has(body.action)) { OPS.push(body); persist(); soon(); }
    return res;
  }
  // moodle, straight from this browser with their own key (moodleFetch: lms.js)
  let pulling = null;
  function pullMoodle() {
    if (pulling) return pulling;
    const m = (DOC && DOC.moodle) || {}; if (!m.key || !m.site) return Promise.resolve({ ok: false, error: 'moodle isn’t connected' });
    const codes = (() => { try { return read({}).setup.map(x => x.code); } catch (e) { return []; } })();
    return pulling = moodleFetch(m.site, m.key, codes).then(rows => call({ action: 'moodle_save', rows, pulled: Date.now() }).then(() => ({ ok: true, pulled: Date.now(), rows: rows.length })))
      .catch(e => { apply(DOC, { action: 'moodle_err', err: String(e && e.message || e).slice(0, 300) }); persist(); return { error: String(e && e.message || e) }; })
      .finally(() => { pulling = null; });
  }

  root.Cloud = { token: () => (tokenOk() && tok().token) || '', paused: () => !!((ls.get('wheel-ginv', null) || {}).paused), has, grant, revoke, wanted, takeAfter, calendar, sheetsCopy, clearCal: () => { CALC = null; }, configured, user, tokenOk, connect, signOut, lastError, invited, call, sync, ready, state: () => STATE, on: f => listeners.push(f), pending: () => OPS.length, _apply: apply, _read: read, _reset: () => { DOC = null; OPS = []; META = {}; } };
  if (user()) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); }); addEventListener('online', () => sync()); }
})(typeof window !== 'undefined' ? window : globalThis);
