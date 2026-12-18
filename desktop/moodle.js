'use strict';
// ———————————————————————— moodle ————————————————————————
// a read-only copy of NC State Moodle (pulled once for now) and Sam's choices about it, both on the home sheet.
// the tracker stays the source of truth: a Moodle grade only lands in a row when approved here.
let MD_SITE = 'https://moodle-courses2527.wolfware.ncsu.edu'; store.set('wheel-md-site', MD_SITE);   // NC State's moodle this school year unless changed   // your school's moodle address: a setting, also kept by the backend with the key
const mdTake = j => { MD = j; MD.state = MD.state || {}; if (j.site && j.site !== MD_SITE) { MD_SITE = j.site; store.set('wheel-md-site', MD_SITE); } };
let MD = null, MDLOAD = false, MDERR = '', MDPULL = null, MDX = new Set();   // MDX: announcements expanded in the widget   // MDPULL: progress text while a pull runs
let UPSLOT = store.get('desk-upslot', 'next'), upEdit = false;
const UPOPTS = [['next', 'next up'], ['ann', 'announcements'], ['moodle', 'integrations']];
const MI = {   // small line icons for the moodle cards
  ext: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  open: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  unread: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2" fill="currentColor" fill-opacity=".18"/><path d="M4 7l8 6 8-6"/></svg>',   // closed envelope: unread
  read: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3.5 10.5L12 4.5l8.5 6V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M4 11l8 5.5 8-5.5"/></svg>',   // open envelope: read
  pick: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="5.5"/><path d="M20 20l-5.2-5.2"/></svg>',
  add: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  arch: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="4.5" rx="1"/><path d="M5.5 9v9.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9M10 13h4"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/></svg>' };

function loadMoodle() {
  if (MDLOAD) return; MDLOAD = true; MDERR = '';
  if (DEMO) { MD = demoMoodle(); MDLOAD = false; return renderAll(); }
  apiGet({ part: 'moodle' }).then(j => { if (j.error) throw new Error(j.error); mdTake(j); mdReadOld(); })
    .catch(e => { MDERR = 'couldn’t load moodle'; console.error(e); }).finally(() => { MDLOAD = false; renderAll(); setTimeout(mdStale, 800); });
}
// check moodle right now (the clock in the widget header, or opening the app with old data); the hourly timer keeps going on its own
let MDSYNC = false, MDSYNCAT = 0;
const CLOCK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><g class="hands"><path d="M12 7.5V12l3 2"/></g></svg>';
const mdWhen = () => !MD || !MD.pulled ? '–' : (D0(MD.pulled) === today() ? '' : DAYS[new Date(MD.pulled).getDay()] + ' ') + fmtT(MD.pulled);
function mdSync(auto) {
  if (MDSYNC) return; MDSYNC = true; MDSYNCAT = Date.now(); renderAll();
  const done = () => { MDSYNC = false; renderAll(); };
  if (DEMO) { setTimeout(() => { if (MD) MD.pulled = Date.now(); done(); }, 1200); return; }
  if (Helper && Helper.has()) { Helper.sync(courseList().map(c => c.code)); setTimeout(() => { if (MDSYNC) done(); }, 90e3); return; }   // the helper checks moodle and canvas and hands both back (onData)
  post({ action: 'moodle_pull' }).then(r => { if (r && r.error) throw new Error(r.error); return apiGet({ part: 'moodle' }); })
    .then(j => { if (j.error) throw new Error(j.error); mdTake(j); })
    .catch(e => { if (MD) MD.err = String(e && e.message || e); if (!auto) toast('couldn’t check moodle'); }).finally(done);
}
function mdStale() { if (MD && !MDSYNC && authed() && Date.now() - (MD.pulled || 0) > 15 * 60000 && Date.now() - MDSYNCAT > 10 * 60000) mdSync(true); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(mdStale, 1500); });
function mdRefresh() {   // quietly swap in a newer snapshot if the hourly check has made one
  if (DEMO || !authed() || MDLOAD || !MD || document.visibilityState !== 'visible') return;
  apiGet({ part: 'moodle' }).then(j => { const cp = x => (x && x.canvas && x.canvas.pulled) || 0; if (j.error || ((!j.pulled || j.pulled === MD.pulled) && cp(j) === cp(MD))) return; mdTake(j); renderAll(); }).catch(() => {});
}
setInterval(mdRefresh, 10 * 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mdRefresh(); });
// once: announcements more than a week old start out read (Sam asked on 12/7); new ones arrive unread
function mdReadOld() {
  if (!MD || MD.state['m:readold'] || !(MD.rows || []).length) return;
  const cut = Date.now() - 7 * 864e5, items = (MD.rows || []).filter(r => r.kind === 'post' && Number(r.time) && Number(r.time) < cut && !(MD.state['p:' + r.key] || {}).r).map(r => ({ key: 'p:' + r.key, value: { r: 1 } }));
  items.forEach(x => MD.state[x.key] = x.value); MD.state['m:readold'] = { at: Date.now() }; items.push({ key: 'm:readold', value: MD.state['m:readold'] });
  if (!DEMO) post({ action: 'moodle_states', items }).catch(() => toast('couldn’t mark old announcements read'));
}
// the snapshot's rows, sorted into courses, forums, posts and graded items (worked out once per load)
function mdData() {
  if (!MD) return null; if (MD._b) return MD._b;
  const C = {}, F = [], P = [], I = [], num = x => x === '' || x == null ? null : Number(x);
  (MD.rows || []).forEach(r => {
    if (r.kind === 'course') C[r.key] = { id: r.key, code: r.code, title: r.title, mapped: !!(r.data && r.data.mapped) };
    else if (r.kind === 'forum') F.push({ id: r.key, course: r.course, code: r.code, title: r.title, type: r.who });
    else if (r.kind === 'post') P.push({ src: (r.data && r.data.src) || 'moodle', id: r.key, forum: r.parent, course: r.course, code: r.code, title: r.title, who: r.who, time: num(r.time), url: r.url, msg: (r.data && r.data.msg) || '', replies: (r.data && r.data.replies) || [], n: (r.data && r.data.n) || 0 });
    else if (r.kind === 'item') I.push({ src: (r.data && r.data.src) || 'moodle', key: r.key, course: r.course, code: r.code, title: r.title, mod: r.who, gtime: num(r.time), due: num(r.due), grade: num(r.grade), max: num(r.max), pct: num(r.pct), url: r.url, fb: (r.data && r.data.fb) || '', sub: (r.data && r.data.sub) || '', subAt: num(r.data && r.data.subAt) });
  });
  return (MD._b = { courses: C, forums: F, posts: P, items: I });
}
function mdSet(k, v, quiet) {
  if (!MD) return; MD.state = MD.state || {};
  if (v == null) delete MD.state[k]; else MD.state[k] = v;
  if (!quiet) renderAll(); const dr = $('drawer'); if (dr && dr.classList.contains('on') && dr.dataset.md) mdDrawer(dr.dataset.md, true);
  if (DEMO) return;
  post({ action: 'moodle_state', key: k, value: v == null ? null : v }).catch(() => toast('couldn’t save that moodle change'));
}
const mdCourseOk = code => courseList().some(c => c.code === code);   // only courses that are in this semester's tracker
const forumOn = f => { const s = mdSt('f:' + f.id); return s.on != null ? !!s.on : f.type === 'news' && mdCourseOk(f.code); };   // announcements forums on by default, the rest off

// ———— linking: the best guess at which tracker row a moodle item is ————
const mdWords = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !['the', 'a', 'an', 'of', 'and', 'for', 'to', 'in', 'on'].includes(w) && !/^\d+$/.test(w));   // numbers are compared on their own (below)
const MDSEC = /\d+(?:\.\d+)+[a-z]?/gi, mdSec = s => (String(s || '').toLowerCase().match(MDSEC) || []), mdNoSec = s => String(s || '').replace(MDSEC, ' ');   // section codes like 3.1B compare as one unit
const findRow = l => l && (data.assignments || []).find(a => a.c === l.c && a.n === l.n);
function mdGuess(it, taken) {
  const rows = (data.assignments || []).filter(a => a.c === it.code && !taken.has(a.c + '|' + a.n)); if (!rows.length) return null;
  const w1 = mdWords(mdNoSec(it.title)), n1 = mdNums(mdNoSec(it.title)), s1 = mdSec(it.title);
  let best = null, bs = 0;
  rows.forEach(a => { const w2 = mdWords(mdNoSec(a.n)), n2 = mdNums(mdNoSec(a.n)), s2 = mdSec(a.n), inter = w1.filter(w => w2.includes(w)).length, uni = new Set(w1.concat(w2)).size || 1;
    if (!inter) return;   // a shared number or date alone isn't a match
    let s = inter / uni;
    if (s1.length && s2.length) { if (s1.some(x => s2.includes(x))) s += .5; else if (s1.some(x => s2.some(y => (x.startsWith(y) && /\d$/.test(y)) || (y.startsWith(x) && /\d$/.test(x))))) s += .1; else return; }   // 3.1B is never 1.1B; 3.1 can hold 3.1B
    if (n1.length && n2.length) s += n1.some(x => n2.includes(x)) ? .35 : -.6;   // "quiz 5" is never "quiz 6"
    if (it.due && a.t) { const dd = Math.abs(D0(it.due) - D0(a.t)) / 864e5; s += dd < 1.5 ? .35 : dd < 4 ? .15 : 0; }
    if (s > bs) { bs = s; best = a; } });
  return bs >= .45 ? best : null;
}
// how an approved grade goes in: points + out of where the category counts points, otherwise a percent
function mdPoints(a) {
  const g = data.grades && data.grades.courses && data.grades.courses.find(c => c.code === a.c), rule = g && g.rule; if (!rule) return a.o != null && a.o !== '';
  if (rule.method === 'points') return true;
  const ab = String(a.y || '').replace(/\d+$/, '').toUpperCase(), cat = (rule.categories || []).find(c => String(c.abbr || '').toUpperCase() === ab);
  return !!(cat && cat.within === 'points');
}
function mdSame(a, it) {   // does the tracker already hold this grade (as points or as a percent)?
  if (a.g === '' || a.g == null || it.grade == null) return false; const g = Number(a.g); if (isNaN(g)) return false;
  const p = mdPct(it); return Math.abs(g - it.grade) < .01 || (p != null && Math.abs(g - p) < .01) || (a.o && p != null && Math.abs(g / a.o * 100 - p) < .01);
}
// the moodle widget's queue: changed grades on linked rows first, then items not yet linked (newest first); archived items never show
const fmtNum = x => x == null ? '–' : String(Math.round(x * 100) / 100);
const mdGradeTxt = it => it.grade == null ? '' : it.max ? fmtNum(it.grade) + '/' + fmtNum(it.max) : it.pct != null ? fmtNum(it.pct) + '%' : fmtNum(it.grade);   // points when moodle has a total, else its percent
const mdBtn = (act, ic, label, extra) => `<button class="iconbtn sm mib" data-act="${act}" ${extra || ''} aria-label="${label}" title="${label}">${ic}</button>`;
const mdExt = (url, label) => url ? `<a class="iconbtn sm mib" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${MI.ext}</a>` : '';
const mdCode = code => `<span class="mc" style="--ci:${ink(colorFor(code))}">${esc(code)}</span>`;

// ———— the slot where next up sits: next up, announcements or moodle ————
function upSlotHtml() {
  const pen = `<span class="r"><button class="iconbtn sm" data-act="upedit" aria-label="${upEdit ? 'done' : 'change widget'}">${upEdit ? TICK : PENCIL}</button></span>`;
  if (upEdit) return `<div class="card vcard"><div class="ct">next up spot${pen}</div><div class="cdbody cdf"><select class="txt" data-upslot="1">${UPOPTS.map(([k, l]) => `<option value="${k}"${UPSLOT === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
  if (UPSLOT === 'next') return nextUpHtml(pen);
  if (!MD && !MDLOAD && !MDERR) setTimeout(loadMoodle, 0);
  const body = MDERR ? `<div class="muted">${esc(MDERR)}</div>` : !MD ? '<div class="muted">–</div>' : UPSLOT === 'ann' ? annList() : mdList();
  const n = !MD ? 0 : UPSLOT === 'ann' ? annPosts().filter(p => !mdSt('p:' + p.id).r).length : mdQueue().filter(q => !q.st.r).length;
  return `<div class="card mdw"><div class="ct">${UPSLOT === 'ann' ? 'announcements' : lmsName(MD && MD.rows)}${n ? `<span class="mdn">${n} new</span>` : ''}${pen}</div><div class="mdl">${body}</div></div>`;
}
const annPosts = () => { const d = mdData(); if (!d) return []; const rd = p => !!mdSt('p:' + p.id).r; /* an open card stays put until it's closed */ const on = new Set(d.forums.filter(forumOn).map(f => f.id)); return d.posts.filter(p => on.has(p.forum)).sort((a, b) => (rd(a) - rd(b)) || (b.time || 0) - (a.time || 0)); };   // unread first, then read; newest first in each
function annList() {
  const ps = annPosts(); if (!ps.length) return '<div class="muted">no announcements</div>';
  return ps.map(p => { const r = !!mdSt('p:' + p.id).r, open = false;
    return `<div class="mdi ann${r ? '' : ' unread'}${open ? ' open' : ''}" data-p="${esc(p.id)}"><div class="mhit" data-act="md-exp"><div class="mh">${mdCode(p.code)}<span>${esc(p.who)}</span><span>${p.time ? dayLabel(D0(p.time)) : ''}</span></div>
      <div class="mt">${esc(p.title)}</div></div><div class="ma">${mdBtn('md-read', r ? MI.read : MI.unread, r ? 'mark unread' : 'mark read')}</div>
      ${open ? `<div class="mdbody"><div class="mdmsg">${cleanHtml(p.msg)}</div>${p.replies.length ? `<div class="mdreps">${p.replies.map(x => `<div class="mdrep"><div class="mh"><span>${esc(x.who)}</span><span>${x.time ? dayLabel(D0(x.time)) : ''}</span></div><div class="mdmsg">${cleanHtml(x.msg)}</div></div>`).join('')}</div>` : ''}${p.url ? `<a class="mdlink" href="${esc(p.url)}" target="_blank" rel="noopener">${MI.ext}<span>open in ${p.src}</span></a>` : ''}</div>` : ''}</div>`; }).join('');
}
const CK2 = '<svg viewBox="0 0 28 24" width="20" height="17" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12.5l4.5 4.5L14 8.5M11 15.5l1.5 1.5L22 7.5"/></svg>';
function mdList() {   // option A1: one line of facts; pencil, then the green check (or double check) on the far right. ctrl+click or right-click a row to open it in moodle
  const q = mdQueue(); if (!q.length) return '<div class="muted">all caught up</div>';
  const b = (act, icon, label, cls, extra) => `<button class="mib2${cls ? ' ' + cls : ''}" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}"${extra || ''}>${icon}</button>`;
  return q.map(({ it, kind, guess, row }) => { const g = mdGradeTxt(it), col = colorFor(it.code), code = `<b style="color:${ink(col)}">${esc(it.code)}</b>`;
    let name, facts, acts;   // full titles (they wrap); the score on the right; the row it would link to, in full with its date
    if (kind === 'turned') { name = row.n; facts = gapj(code, `<b class="mgv">turned in</b>`, it.subAt ? dayLabel(D0(it.subAt)) + ', ' + fmtT(it.subAt) : '', 'mark it done?');
      acts = b('md-tno', IC.x, 'not yet: keep it open', 'soft') + b('md-tyes', TICK, 'yes, mark it done', 'ok'); }
    else if (kind === 'grade') { name = row.n; facts = gapj(code, 'yours ' + (row.g === '' || row.g == null ? '–' : esc(fmtG(row.g)) + (row.o ? '/' + esc(String(row.o)) : '')));
      acts = b('md-mine', PENCIL, 'edit it — the cursor starts in the grade') + b('md-approve', TICK, 'take this grade', 'ok'); }
    else { name = it.title; const gi = guess ? ` data-i="${data.assignments.indexOf(guess)}"` : '';
      facts = gapj(code, guess ? `<span class="msg">→ ${esc(guess.n)}${guess.t ? ', ' + dayLabel(D0(guess.t)) : ''}</span>` : 'no matching row');
      acts = b('md-pick', PENCIL, 'choose the row') + (g && guess ? b('md-accept', TICK, 'link it (then take the grade here)', 'soft', gi) + b('md-both', CK2, 'link it and take the grade', 'ok wide', gi)
        : b('md-accept', TICK, guess ? 'link it' : 'no suggestion — use the pencil', 'ok' + (guess ? '' : ' off'), gi + (guess ? '' : ' disabled'))); }
    name = `<span class="t">${esc(name)}</span>${g ? `<span class="g">${esc(g)}</span>` : ''}`;
    return `<div class="mdr" data-k="${esc(it.key)}" data-url="${esc(it.url || '')}" style="--c:${col}"><div class="mdrm"><div class="mdrn">${name}</div><div class="mdrs">${facts}</div></div><div class="mdra">${acts}</div></div>`; }).join('');
}

// ———— the drawer: an announcement in full, or the row picker ————
function cleanHtml(h) {   // Moodle's own formatting, minus anything that could run
  const doc = new DOMParser().parseFromString('<div>' + String(h || '') + '</div>', 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(n => n.remove());
  doc.querySelectorAll('*').forEach(n => { [...n.attributes].forEach(at => { if (/^on/i.test(at.name) || (/^(href|src)$/i.test(at.name) && /^\s*javascript:/i.test(at.value))) n.removeAttribute(at.name); }); if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); } });
  return doc.body.firstChild.innerHTML;
}
function mdDrawer(id, keep) {
  const d = mdData(), dr = $('drawer'); if (!d || !dr) return;
  if (id.startsWith('pick:')) return mdPicker(id.slice(5), keep);
  if (id === 'all') { const st = keep ? dr.scrollTop : 0; dr.dataset.md = 'all'; dr.innerHTML = `<div class="dhd"><h2>moodle</h2><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div><div class="mdl mdall">${mdList()}</div>`; $('scrim').classList.add('on'); dr.classList.add('on'); dr.scrollTop = st; return; }
  const p = d.posts.find(x => x.id === id); if (!p) return;
  const f = d.forums.find(x => x.id === p.forum), r = !!mdSt('p:' + p.id).r, st = keep ? dr.scrollTop : 0;
  dr.dataset.md = id;
  dr.innerHTML = `<div class="dhd"><h2>${esc(p.title)}</h2><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div>
    <div class="mdd"><div class="mh">${mdCode(p.code)}<span>${esc(f ? f.title : '')}</span></div><div class="mh"><span>${esc(p.who)}</span><span>${p.time ? dayLabel(D0(p.time)) + ' ' + fmtT(p.time) : ''}</span><span class="grow"></span>
      <span data-p="${esc(p.id)}">${mdBtn('md-read', r ? MI.read : MI.unread, r ? 'mark unread' : 'mark read')}</span>${mdExt(p.url, 'open on ' + p.src)}</div>
      <div class="mdmsg">${cleanHtml(p.msg)}</div>
      ${p.replies.length ? `<div class="mdreps">${p.replies.map(x => `<div class="mdrep"><div class="mh"><span>${esc(x.who)}</span><span>${x.time ? dayLabel(D0(x.time)) : ''}</span></div><div class="mdmsg">${cleanHtml(x.msg)}</div></div>`).join('')}</div>` : ''}${p.url ? `<a class="mdlink" href="${esc(p.url)}" target="_blank" rel="noopener">${MI.ext}<span>open in ${p.src}</span></a>` : ''}</div>`;
  $('scrim').classList.add('on'); dr.classList.add('on'); dr.scrollTop = st;
  if (!r && !keep) mdSet('p:' + p.id, { r: 1 });   // opening it reads it
}
let MDQ = '';
function mdPicker(key, keep) {
  const d = mdData(), it = d && d.items.find(x => x.key === key), dr = $('drawer'); if (!it) return;
  const q = MDQ.trim().toLowerCase(), rows = (data.assignments || []).filter(a => q ? (a.n.toLowerCase().includes(q) || a.c.includes(q)) : a.c === it.code).sort((a, b) => (a.t || 0) - (b.t || 0));
  dr.dataset.md = 'pick:' + key;
  dr.innerHTML = `<div class="dhd"><h2>link ${esc(it.title)}</h2><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div>
    <div class="mdd"><div class="mh">${mdCode(it.code)}<span>${esc(it.mod)}</span>${it.due ? `<span>due ${dayLabel(D0(it.due))}</span>` : ''}</div>
      <input class="txt" id="md-q" data-k="md-q" placeholder="" value="${esc(MDQ)}" autocomplete="off" aria-label="search the tracker">
      <div class="mdpick">${rows.map(a => `<button class="row prow" data-act="md-link" data-key="${esc(key)}" data-i="${data.assignments.indexOf(a)}"><span>${mdCode(a.c)} ${esc(a.n)}</span><span class="muted">${a.t ? dayLabel(D0(a.t)) : ''}</span></button>`).join('') || '<div class="muted">–</div>'}</div></div>`;
  $('scrim').classList.add('on'); dr.classList.add('on');
  if (!keep) setTimeout(() => { const i = $('md-q'); if (i) i.focus(); }, 30);
}

// ———— the pull: run from the browser with Sam's own Moodle key, saved to the home sheet ————
async function moodlePull(key) {   // moodleFetch: lms.js
  const say = t => { MDPULL = t; if (VIEW === 'course') renderAll(); };
  const rows = await moodleFetch(MD_SITE, key, courseList().map(c => c.code), say);
  say('saving');
  const r = await post({ action: 'moodle_save', rows, pulled: Date.now() }); if (r && r.ok === false) throw new Error(r.error || 'couldn’t save');
  await post({ action: 'moodle_key', key, site: MD_SITE }).catch(() => {});
  MD = null; MDPULL = null; loadMoodle(); return rows.length;
}

// made-up moodle data for demo mode: the demo's own courses, nothing real
function demoMoodle() {
  const T = Date.now(), d = n => T - n * 864e5, rows = [], R = o => rows.push(Object.assign({ course: '', code: '', parent: '', title: '', who: '', time: '', due: '', grade: '', max: '', pct: '', url: '', data: {} }, o));
  const cs = courseList().map(c => c.code).filter(c => !isExtra(c)).slice(0, 4), A = data.assignments || [];
  cs.forEach((c, i) => { R({ kind: 'course', key: 'c' + i, course: 'c' + i, code: c, title: c, data: { mapped: true } }); R({ kind: 'forum', key: 'f' + i, course: 'c' + i, code: c, title: 'announcements', who: 'news' }); R({ kind: 'forum', key: 'q' + i, course: 'c' + i, code: c, title: 'q&a', who: 'general' });
    R({ kind: 'post', key: 'p' + i, course: 'c' + i, code: c, parent: 'f' + i, title: ['exam review session thursday', 'lab moved to room 2104', 'office hours this week', 'project groups posted'][i], who: ['dr. lee', 'dr. patel', 'prof. kim', 'dr. ortiz'][i], time: d(i * 2 + .3), data: { msg: '<p>hi all,</p><p>quick note about <b>this week</b>: details are on the course page. <a href="https://example.com">see the schedule</a>.</p>' } });
    const mine = A.filter(a => a.c === c && !a.d).concat(A.filter(a => a.c === c && a.d));   // upcoming first, so the demo's linked rows show on the sheet
    if (mine[0]) R({ kind: 'item', key: 'g' + i + 'a', course: 'c' + i, code: c, title: mine[0].n, who: 'assign', time: d(1), due: mine[0].t, grade: 18, max: 20, pct: 90, url: 'https://example.com/moodle-demo/assign/' + i });
    R({ kind: 'item', key: 'g' + i + 'b', course: 'c' + i, code: c, title: 'reading check ' + (i + 3), who: 'quiz', due: d(-3 - i) }); });
  const cvc = new Set([cs[1], cs[3]].filter(Boolean)); rows.forEach(r => { if (cvc.has(r.code)) { r.data = Object.assign({}, r.data, { src: 'canvas' }); if (r.url) r.url = String(r.url).replace('moodle-demo', 'canvas-demo'); } });   // the demo shows canvas courses beside moodle ones
  const st = {}; cs.forEach((c, i) => { const m = A.filter(a => a.c === c && !a.d).concat(A.filter(a => a.c === c && a.d))[0]; if (m) st['i:g' + i + 'a'] = { link: { n: m.n, c: m.c } }; });
  return { pulled: T, rows, state: st };
}

