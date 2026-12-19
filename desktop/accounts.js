'use strict';
// ---------- accounts: friends sign in with google (cloud.js keeps their data in their own drive); Sam keeps an invite list ----------
let SIGNERR = '', INVITED = false;
let SIUNC = null;   // is unc on (public "schools" answer)? asked once, on the sign-in screen
function signinHtml() {
  const e = window.Cloud && Cloud.lastError(), err = SIGNERR || (e && !e.silent ? (e.e === 'access_denied' ? 'google sign-in was cancelled' : 'google sign-in didn’t finish: ' + e.e) : '');
  if (SIUNC == null) { SIUNC = false; fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({ action: 'schools' }) }).then(r => r.json()).then(j => { if (j && j.unc) { SIUNC = true; renderAll(); } }).catch(() => {}); }
  const sc = SCHOOL(), pick = SIUNC || sc.id !== 'ncsu';   // the school line shows once unc is on, or for anyone who came from a unc invite link
  return `<div class="signin"><div class="card"><h1>sign in</h1>${pick ? `<p class="muted sischool">signing in for <b>${esc(sc.name)}</b> · <button class="link" data-act="si-school">${sc.id === 'ncsu' ? 'unc instead' : 'nc state instead'}</button></p>` : ''}<p class="muted">sign in with ${esc(sc.google)}. your assignments and grades are kept in your own google drive, where only this app can see them.</p><p class="muted sihint">google will ask you to pick your account and to let the app keep its file in your drive. that’s all it asks for.</p>
    ${err ? `<div class="loaderr">${esc(err)}</div>` : ''}
    ${window.Cloud && Cloud.configured() ? '<button class="btn tint gbtn" data-act="gsignin">sign in with google</button>' : '<span class="muted">google sign-in is almost ready</span>'}
    <div class="aeft"><a class="link" href="?demo=1">try the demo instead</a></div>
    <details class="sikey"><summary>have a connection key?</summary><div class="row"><input class="grow txt" id="key-in" autocomplete="off" spellcheck="false" aria-label="connection key"><button class="btn" data-act="savekey">connect</button></div></details></div></div>`;
}
// invite-only: once per day, Sam's backend says whether this google account is on his list
// Sam signed in with google once (settings › account › photo): his profile photo follows his google one
let PHSYNC = false;
// settings › account › photo: upload your own (friends see it in the race and letters) or use your google one
function myPhotoRow(gu) { const p = Social.myPhoto() || gu.picture || '', mine = Social.mine();
  return `<div class="row"><span class="grow">photo<span class="blurb">what friends see beside your name in the race and letters.</span></span><span class="phrow"><span class="fav">${p ? `<img src="${esc(p)}" alt="" referrerpolicy="no-referrer">` : `<b style="background:${colorFor(gu.email || 'you')}">${esc(((gu.name || gu.email || 'y')[0] || 'y').toUpperCase())}</b>`}</span>
    <label class="btn sm">upload<input type="file" id="my-photo" accept="image/*" hidden></label>${mine ? `<button class="btn sm" data-act="myph-x">${gu.picture ? 'use my google photo' : 'remove'}</button>` : !gu.picture && isOwner() ? '<button class="btn sm" data-act="gsignin">use my google photo</button>' : ''}</span></div>`; }
function photoSync() {
  if (PHSYNC || !isOwner() || DEMO || !data || !window.Cloud) return; const u = Cloud.user(); if (!u || !u.picture) return;
  PHSYNC = true; if (data.profile && (data.profile.google || data.profile.photo) === u.picture) return;
  post({ action: 'profile_set', photo: u.picture }).then(j => { if (j.profile) { data.profile = j.profile; renderAll(); } }).catch(() => {});
}
function checkInvite() {
  if (!CLOUD() || INVITED) return Promise.resolve(true);
  return Cloud.invited().then(ok => { if (ok) { INVITED = true; return true; } const em = (Cloud.user() || {}).email, pz = Cloud.paused(); Cloud.signOut(); data = null; SIGNERR = pz ? 'your access is paused for now. sam can turn it back on.' : (em || 'that account') + ' isn’t invited yet. ask sam to add it, then sign in again.'; renderAll(); return false; });
}
function cloudStatus(st) {
  if (!CLOUD()) return;
  if (st === 'reconnect') setSync('off', 'reconnect google to save'); else if (st === 'offline') setSync('off', 'offline: saved on this computer'); else if (st === 'syncing') setSync('busy'); else if (st === 'synced') { lastSync = Date.now(); setSync('ok'); }
}
if (window.Cloud) { Cloud.on((k, x) => { if (k === 'status') cloudStatus(x); if (k === 'remote' && CLOUD() && data) load(true); });
  if (CLOUD() && !Cloud.tokenOk() && !Cloud.lastError() && navigator.onLine) Cloud.connect(true); }   // signed in before, sign-in expired: renew it quietly
// the welcome walkthrough's hooks into this app (setup.js)
// the quick tour (tour.js): after the walkthrough, and from settings › about
function tourOpts() {
  const app = location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html', back = VIEW;
  let qr = ''; try { qr = QR.svg(app, { fg: '#16302b', label: 'a code that opens the app on your phone' }); } catch (e) {}
  // a stack's widget, brought to the top for its stop, and put back afterwards
  const showW = w => { const t = GRID.tiles.find(x => x.ws.some(y => y.w === w)); if (!t) return; if (showW.back == null) showW.back = { t, at: t.at || 0 }; t.at = t.ws.findIndex(y => y.w === w); renderAll(); };
  const restore = () => { if (showW.back) { showW.back.t.at = showW.back.at; showW.back = null; renderAll(); } };
  return { go: v => { if (VIEW !== v || !document.querySelector('#v-' + v + '.on')) go(v); },
    onEnd: () => { restore(); if (VIEW !== 'dash') go('dash'); },
    steps: [
      { view: 'dash', sel: '.gt[data-w=wheel]', title: 'your week', text: 'the wheel fills in as you finish this week’s work, one ring per course. the arrows show other weeks.' },
      { view: 'dash', before: () => restore(), sel: '.gt[data-w=next]', title: 'next up', text: 'what’s coming in the next few days, with your google calendar events beside it if you connect it. the arrows flip through the widgets stacked here.' },
      ...['moodle', 'ann'].filter(w => !GRID.tiles.some(t => t.ws.some(y => y.w === w))).length ? [] : [
      { view: 'dash', before: () => showW('moodle'), sel: '.gt[data-w=moodle]', title: 'integrations', text: 'grades and assignments from your integrations wait here for your approval, connect or adjust any time in settings.' },
      { view: 'dash', before: () => showW('ann'), sel: '.gt[data-w=ann]', title: 'announcements', text: 'your courses’ moodle announcements, newest first. open one to read it here.' }],
      { view: 'sheet', before: () => restore(), sel: '.nav[data-view=sheet]', title: 'the sheet', text: 'every assignment this semester. tick the circle when it’s done; type a grade like <b>18/20</b> and your course grade updates.' },
      { view: 'grades', sel: '.nav[data-view=grades]', title: 'grades', text: 'each course’s grade, worked out with the rules from its syllabus. your term and overall gpa come last.' },
      { view: 'att', sel: '.nav[data-view=att]', title: 'attendance', text: 'mark a class you missed. courses that grade attendance update on their own.' },
      { view: 'settings', sel: '.nav[data-view=settings]', title: 'settings', text: 'courses, semesters, moodle and how it looks. the <b>?</b> bubbles explain anything, and <b>feedback</b> sends a note straight to sam.' },
      { view: 'dash', title: 'now, your phone', html: `<p>it’s the same app on your phone, already set up.</p><div class="qr">${qr}<ol><li>point your phone’s <b>camera</b> at the code.</li><li><b>sign in with google</b> using the same ncsu account.</li><li>tap <b>share</b> › <b>add to home screen</b>.</li></ol></div>` }
    ] };
}
let PAST_CB = null;   // the walkthrough's "earlier semesters" card waits for the import to finish
const setupOpts = () => ({ phone: false, post, data: () => data, user: () => (window.Cloud && Cloud.user()) || {}, reload: () => { LIVE = null; return load(true); },
  color: code => ink(colorFor(code)), tour: true, onDone: o => { go('dash'); renderAll(); if (o && o.tour) setTimeout(() => Tour.start(tourOpts()), 350); },   // go(), not just VIEW: the page itself has to switch
  extras: CLOUD() ? {
    moodle: { has: () => !!(MD && MD.pulled), launch: () => window.open(mdLaunchUrl(MD_SITE), '_blank'), connect: key => moodlePull(key) },
    helper: Helper && { has: () => Helper.has(), status: () => HST, on: f => Helper.on(f) },
    cal: { has: () => Cloud.has('cal'), on: () => Cloud.grant('cal', 'cal-on') },
    past: { has: () => termList().some(t => t.past), open: cb => { PAST_CB = cb; openPop('past'); const w = $('popw'); if (w) w.style.zIndex = 2100; } }
  } : null });
// settings › feedback, for Sam: what friends have sent (the daily "assignments feedback" task also summarizes it)
let FFB = { items: null, loading: false };
const fbStatus = f => f.status === 'fixed' ? ' · fixed' + (f.fixed ? ' in ' + f.fixed : '') : f.status && f.status !== 'new' ? ' · ' + f.status : f.summarized ? '' : ' · new';   // issue tracking: new → planned → fixed (in a build) / won't fix
function friendFbHtml(grp) {
  if (!FFB.items && !FFB.loading) { FFB.loading = true; post({ action: 'friend_feedback' }).then(j => { FFB.items = j.items || []; }).catch(() => { FFB.items = []; }).finally(() => { FFB.loading = false; if (VIEW === 'settings' && SSEC === 'feedback') renderAll(); }); }
  const it = FFB.items || [];
  return grp('from friends', FFB.loading && !FFB.items ? '<div class="row"><span class="muted">–</span></div>' : it.length ? it.map(f => `<div class="row ffb"><span class="grow"><span class="ntx">${esc(f.x)}</span><span class="muted"> · ${esc(f.from.split('@')[0])} · ${esc(f.device || '')} · ${f.t ? esc(dayLabel(D0(f.t))) : ''}${esc(fbStatus(f))}</span></span></div>`).join('') : '<div class="row"><span class="muted">nothing from friends yet. the daily feedback task sums up anything new.</span></div>');
}
// settings › account: who you are, other devices, friends (for Sam), and exporting everything
let ACCT = { users: null, loading: false, invite: null, device: null, busy: false, err: '' };
function accountHtml(grp, rw) {
  if (DEMO) return grp('demo', `<div class="row"><span class="grow">you’re looking at a made-up semester. nothing here is saved, and nothing is real.</span><a class="btn sm tint" href="${/github\.io$/.test(location.hostname) ? './' : 'index.html'}">exit the demo</a></div>`);
  const A = ACCT, gu = (window.Cloud && Cloud.user()) || {}, you = isOwner() ? grp('you', `<div class="row"><span>signed in with</span><span class="muted">your connection key (owner)</span></div>${myPhotoRow(gu)}`)
    : grp('you', `<div class="row"><span>google account</span><span class="muted">${esc(gu.email || '')}</span></div>
      <div class="row"><span>first name</span><input class="txt" data-acct="name" maxlength="40" autocomplete="off" value="${esc((data && data.account && data.account.name) || '')}"></div>
      ${myPhotoRow(gu)}
      ${Cloud.state() === 'reconnect' ? '<div class="row"><span>google</span><button class="btn sm tint" data-act="gsignin">reconnect google to save</button></div>' : ''}
      <div class="row"><span>this computer</span><button class="btn sm" data-act="acct-signout">sign out</button></div>
      <div class="row"><span class="grow" style="display:flex;flex-direction:column;gap:2px">start over</span><button class="btn sm${A.wipe ? ' danger' : ''}" data-act="acct-wipe">${A.wipe ? 'erase everything?' : 'start over'}</button></div>`);
  const dis = DEMO || !data ? ' disabled' : '';
  const ex = grp('your data', (CLOUD() ? `<div class="row"><span>google sheets</span><button class="btn sm" data-act="export" data-f="gsheet"${dis}>make a copy</button></div>` : '') +
    `<div class="row"><span>excel</span><button class="btn sm" data-act="export" data-f="xlsx"${dis}>download .xlsx</button></div><div class="row"><span>csv</span><button class="btn sm" data-act="export" data-f="csv"${dis}>download .csv</button></div>`);
  let fr = '';
  if (isOwner()) {
    if (!A.reqs && !A.rqLoading && !DEMO) { A.rqLoading = true; post({ action: 'requests' }).then(j => { A.reqs = j.requests || []; }).catch(() => { A.reqs = []; }).finally(() => { A.rqLoading = false; if (VIEW === 'settings' && SSEC === 'account') renderAll(); }); }
    if (!A.users && !A.loading && !DEMO) { A.loading = true; post({ action: 'users' }).then(j => { A.users = j.users || []; A.unc = !!j.unc; A.send = !!j.send; }).catch(e => { A.err = String(e.message || e); A.users = []; }).finally(() => { A.loading = false; if (VIEW === 'settings' && SSEC === 'account') renderAll(); }); }
    const inv = A.invite ? `<div class="row ainv"><span class="grow">${esc(A.invite.email)} ${A.invite.already ? 'was already invited' : 'is invited'}. send them the how-to:</span>${invSend(A.invite.email, A.invite.name, A.invite.school, true)}<button class="btn sm" data-act="inv-copy" data-e="${esc(A.invite.email)}" data-s="${esc(A.invite.school || '')}" data-n="${esc(A.invite.name || '')}">copy the email</button></div>` : '';
    const list = (A.users || []).map(u => { const nm = u.name || u.email.split('@')[0], ini = nm.trim()[0] || '?';
      return `<div class="row frow${u.paused ? ' paused' : ''}"><span class="fav">${u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : `<b style="background:${colorFor(u.email)}">${esc(ini.toUpperCase())}</b>`}</span><span class="frn"><b>${esc(nm)}</b><span class="muted">${esc(u.email)}</span></span><span class="frs"><span class="sctag">${esc((SCHOOLS[u.school] || SCHOOLS.ncsu).name)}</span>${u.note ? `<span class="muted">${esc(u.note)}</span>` : ''}</span><span class="frt muted">${u.paused ? '<span class="pzt">paused</span>' : u.seen ? 'last here ' + dayLabel(D0(u.seen)) + ', ' + fmtT(u.seen) : u.emailed ? 'emailed ' + dayLabel(D0(u.emailed)) + ', not here yet' : 'not here yet'}</span><span class="fra">${invSend(u.email, nm.split(' ')[0], u.school, false)}<button class="btn sm" data-act="acct-pause" data-e="${esc(u.email)}" data-p="${u.paused ? '' : '1'}">${u.paused ? 'resume' : 'pause'}</button><button class="btn sm${A.del === u.email ? ' danger' : ''}" data-act="acct-del" data-e="${esc(u.email)}">${A.del === u.email ? 'remove?' : 'remove'}</button></span></div>`; }).join('');
    fr = grp('invites', `<div class="row frow invrow"><span class="fav"><b class="favadd">${IC.plus}</b></span><input class="txt" id="inv-name" placeholder="first name" autocomplete="off" spellcheck="false"><select class="txt" id="inv-school" data-k="inv-school" aria-label="school">${Object.values(SCHOOLS).map(x => `<option value="${x.id}"${(A.school || 'ncsu') === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select><input class="txt" id="inv-email" type="email" placeholder="${A.school === 'unc' ? 'the gmail they’ll sign in with' : 'friend@ncsu.edu'}" autocomplete="off" spellcheck="false"><span class="fra"><button class="btn tint" data-act="invite"${A.busy ? ' disabled' : ''}>invite</button></span></div>${A.err ? `<div class="loaderr">${esc(A.err)}</div>` : ''}${inv}` +
      (A.loading ? '<div class="row"><span class="muted">–</span></div>' : list || '<div class="row"><span class="muted">no one yet. invite someone by the email of their google account.</span></div>')) +
      grp('landing page', `<div class="row"><span class="grow">unc can ask for an invite on the front page</span><label class="sw"><input type="checkbox" data-unc="1"${A.unc ? ' checked' : ''}${A.unc == null ? ' disabled' : ''}><i></i></label></div><div class="row"><span class="blurb muted">you can invite unc students any time; this only adds unc to the front page’s form and the sign-in screen.</span></div>` + lpEditor());
    // asked from the home page's "ask for an invite" form
    if ((A.reqs || []).length) fr = grp('asked for an invite', A.reqs.map(q => `<div class="row"><span class="grow"><b>${esc(q.name)}</b> <span class="muted">${esc(q.email)}${q.school === 'unc' ? ' · gmail ' + esc(q.gmail) : ''}</span>${q.school === 'unc' ? ' <span class="sctag">unc</span>' : ''}</span><span class="muted">${q.t ? dayLabel(D0(q.t)) : ''}</span><button class="btn sm tint" data-act="rq-yes" data-e="${esc(q.email)}" data-g="${esc(q.gmail || '')}" data-s="${esc(q.school || 'ncsu')}" data-n="${esc(q.name)}"${A.busy ? ' disabled' : ''}>invite</button><button class="btn sm" data-act="rq-no" data-e="${esc(q.email)}">dismiss</button></div>`).join('')) + fr;
  }
  return rw('1fr 1fr', you, ex) + fr;
}
// the invite email: sent from sam's gmail by the backend when it can, otherwise gmail opens with it written
function invSend(email, name, school, main) {
  const k = 'inv-send', st = (ACCT.sent || {})[email];
  if (ACCT.send) return `<button class="btn sm${main ? ' tint' : ''}" data-act="${k}" data-e="${esc(email)}" data-n="${esc(name || '')}" data-s="${esc(school || '')}"${st === 'busy' ? ' disabled' : ''}>${st === 'busy' ? 'sending…' : st === 'ok' ? 'sent ✓' : main ? 'send the email' : 'email'}</button>`;
  return `<a class="btn sm${main ? ' tint' : ''}" href="${Invite.gmail(email, name, school)}" target="_blank" rel="noopener">${main ? 'write it in gmail' : 'email'}</a>`;
}
function exportAll(fmt) {
  if (!data) return; fmt = fmt || 'xlsx';
  if (fmt === 'gsheet' && !Cloud.has('file')) { Cloud.grant('file', 'sheets-copy'); return; }   // asks google for "files this app makes", then comes back and makes it
  const go = async () => {
    const L = (() => { try { return live(); } catch (e) { return null; } })(), wb = XLSX.utils.book_new(), add = (name, rows) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);
    add('assignments', [['due', 'name', 'course', 'type', 'done', 'grade', 'out of']].concat((data.assignments || []).map(a => [a.t ? ymd(a.t) : '', a.n, a.c, a.y, a.d ? 'yes' : '', a.g === '' || a.g == null ? '' : a.g, a.o == null ? '' : a.o])));
    if (L && L.courses) add('grades', [['course', 'name', 'credits', 'grade %', 'letter']].concat(L.courses.map(c => [c.code, courseName(c.code), c.credits == null ? '' : c.credits, c.raw == null ? '' : Math.round(c.raw * 100) / 100, c.letter || ''])));
    add('grading rules', [['course', 'category', 'type', 'weight', 'items', 'drop', 'combine']].concat((data.setup || []).flatMap(x => (x.cats || []).map(k => [x.code, k.name, k.type, k.weight, k.items, k.drop, k.combine]))));
    add('attendance', [['course', 'rule', 'absences']].concat((data.attendance || []).map(a => [a.code, a.rule || '', (a.dates || []).map(d => ymd(d)).join(', ')])));
    add('gpa history', [['course', 'name', 'term', 'hours', 'letter', 'grade points']].concat((data.history || []).map(h => [h.code, h.name || '', h.term, h.hours == null ? '' : h.hours, h.letter || '', h.gp == null ? '' : h.gp])));
    const nm = 'assignments ' + ((termNow() || {}).name || 'export') + ' ' + ymd(Date.now());
    if (fmt === 'csv') return XLSX.writeFile(wb, nm + '.csv', { bookType: 'csv' });   // a csv holds one table: the assignments
    if (fmt === 'xlsx') return XLSX.writeFile(wb, nm + '.xlsx');
    toast('making your google sheet…');
    try { const f = await Cloud.sheetsCopy(nm, XLSX.write(wb, { type: 'array', bookType: 'xlsx' })); toast('your google sheet is ready', () => window.open(f.webViewLink || 'https://docs.google.com/spreadsheets/d/' + f.id, '_blank'), false, 'open'); }
    catch (e) { toast('couldn’t make the sheet: ' + e.message); }
  };
  if (window.XLSX) return go();
  const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = go; sc.onerror = () => toast('couldn’t load the exporter; check your connection'); document.head.appendChild(sc);
}
function connectHtml(msg) {
  return `<div class="connect card"><div class="ct">connection key</div>${msg ? `<div class="loaderr">${esc(msg)}</div>` : ''}
    <div style="display:flex;gap:8px"><input class="grow txt" id="key-in" autocomplete="off"><button class="btn tint" data-act="savekey">connect</button></div>
    </div>`;
}
let FAV = KEY ? store.get('desk-fav', 'sheets') : 'app';   // tab icon: the app's own, or google sheets' (kept for anyone already connected before 12/13/26)
const GR = Object.assign({ rand: false }, store.get('wheel-greet', {}));   // name: what you typed; until then, the first name on your google account
const grName = () => String(((data && data.profile && data.profile.name) || '').split(/\s+/)[0]).trim().toLowerCase();   // the first name the app already has (12/18: no separate greeting name)
const DOTW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
let GP = { key: '', text: '' };
// same greeting as the phone: plain "good morning", or a random one (your name, the weekday, a holiday) when randomize is on
function greet() {
  const now = new Date(), h = now.getHours(), part = h >= 2 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening', g = 'good ' + part;
  if (!GR.rand) return g;
  const name = grName(), key = part + '|' + now.toDateString() + '|' + name;
  if (GP.key !== key) {
    const hol = holidayOf(now), dw = DOTW[now.getDay()], opts = [g + '!', g];
    if (name) opts.push(g + ', ' + name);
    if (part === 'morning') { opts.push('happy ' + dw + '!', 'happy ' + dw); if (name) opts.push('happy ' + dw + ', ' + name); }
    GP = { key, text: hol || opts[Math.floor(Math.random() * opts.length)] };
  }
  return GP.text;
}

const gapj = (...p) => p.filter(x => x != null && x !== '' && x !== false).map(x => `<span class="gp">${x}</span>`).join('');   // meta parts side by side, spaced instead of dotted
// readable course color for text: the course color, nudged toward white (dark themes) or black (light themes) until it
// reaches 4.5:1 against the card. Fills (rings, bars, dots) keep the course color itself.
const INK = {};

function chipHtml(a, showDay) {
  const col = colorFor(a.c), meta = gapj(`<b class="acode">${esc(spaceCode(a.c))}</b>`, esc(a.y || ''), showDay ? esc(dayLabel(a.t)) : '', esc(fmtG(a.g) || ''));
  return `<div class="chip${a.d ? ' done' : ''}" style="--c:${col};--ci:${ink(col)}" data-i="${data.assignments.indexOf(a)}" data-act="asg" draggable="true" title="${esc(a.n)}">` +
    `<button class="chk" data-act="done" aria-label="${a.d ? 'not done' : 'done'}">${CHECK}</button><div class="tx"><div class="nm">${esc(a.n)}</div><div class="mt">${meta}</div></div>` +
    (a.d ? '' : `<div class="split"><button class="sk" data-act="done" aria-label="done" title="done">${CHECK}</button><button class="se" data-act="asgedit" aria-label="edit" title="edit">${PENCIL}</button></div>`) + `</div>`;
}

