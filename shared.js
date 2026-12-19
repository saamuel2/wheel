// Code both apps share, word for word: weather drawings, countdown dots, coin pile, holidays, course codes,
// readable ink on a course colour, small text helpers, and the moodle queue. Loaded before each app's own script;
// these read the app's globals (THEME, MD, …) only when they're called.

// ---------- weather ----------
const wxKind = c => c === 0 ? 'clear' : c < 3 ? 'partly' : c === 3 ? 'cloudy' : c < 50 ? 'fog' : c < 70 ? 'rain' : c < 80 ? 'snow' : c < 85 ? 'rain' : c < 90 ? 'snow' : 'storm';
function wxArt(k, day) {   // colors come from the theme (--wx-*); motion is CSS, off when the system asks for less
  const cloud = (x, y, sc, c, d) => `<g class="drift${d ? ' b' : ''}"><g transform="translate(${x} ${y}) scale(${sc})" class="${c}"><circle cx="18" cy="26" r="11"/><circle cx="32" cy="18" r="15"/><circle cx="46" cy="27" r="10"/><rect x="18" y="26" width="28" height="11"/></g></g>`;
  const sun = (x, y, r) => `<g class="rays" style="transform-origin:${x}px ${y}px">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line class="wray" x1="${x}" y1="${y - r - 5}" x2="${x}" y2="${y - r - 11}" stroke-width="3" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g><circle class="wsun" cx="${x}" cy="${y}" r="${r}"/>`;
  const moon = (x, y, r) => `<mask id="mn"><rect width="100" height="80" fill="#fff"/><circle cx="${x + r * .45}" cy="${y - r * .35}" r="${r * .82}" fill="#000"/></mask><g class="bob"><circle class="wmoon" cx="${x}" cy="${y}" r="${r}" mask="url(#mn)"/></g>`;
  const P = [[36, 60], [50, 67], [64, 60]], drop = (p, i) => `<g class="drop" style="animation-delay:${-i * .37}s"><line class="wrain" x1="${p[0]}" y1="${p[1]}" x2="${p[0] - 4}" y2="${p[1] + 8}" stroke-width="3" stroke-linecap="round"/></g>`,
    flake = (p, i) => `<g class="flake" style="animation-delay:${-i * .8}s"><circle class="wsnow" cx="${p[0] - 2}" cy="${p[1] + 4}" r="2.8"/></g>`, big = c => cloud(10.6, 6, 1.25, c);
  return k === 'clear' ? (day ? sun(50, 40, 17) : moon(50, 40, 22)) : k === 'partly' ? (day ? sun(66, 26, 11) : moon(70, 22, 13)) + cloud(10.6, 26, 1.25, 'wcl') : k === 'cloudy' ? cloud(26, 12, 1, 'wcd', 1) + cloud(10.6, 28, 1.25, 'wcl')
    : k === 'rain' ? P.map(drop).join('') + big('wcl') : k === 'snow' ? P.map(flake).join('') + big('wcl') : k === 'storm' ? drop([30, 58], 0) + drop([72, 58], 1) + big('wcd') + '<path class="bolt" d="M53 42L42 60H50L46 76L62 54H54Z"/>'
    : cloud(10.6, 4, 1.25, 'wcl') + [22, 17, 12].map((hw, i) => `<g class="drift${i % 2 ? ' b' : ''}"><line class="wfog" x1="${50 - hw}" x2="${50 + hw}" y1="${58 + i * 7}" y2="${58 + i * 7}" stroke-width="4" stroke-linecap="round"/></g>`).join('');
}
function wxScene(k, day) {
  const SK = { clear: day ? ['#8FB4D6', '#C9DCEA'] : ['#25324A', '#4D5A72'], partly: day ? ['#9DB8D2', '#D3DFE8'] : ['#2C374C', '#525D72'], cloudy: day ? ['#9AA2AB', '#C6CBD0'] : ['#3A414C', '#5C636E'],
    rain: day ? ['#8A939C', '#B8BEC4'] : ['#323944', '#545B66'], snow: day ? ['#B4BEC8', '#DDE3E8'] : ['#3E4757', '#69727F'], storm: day ? ['#5E6670', '#858C95'] : ['#262B33', '#454C57'], fog: day ? ['#A9ADB1', '#CDD0D2'] : ['#454A50', '#6A6F74'] }[k] || ['#9AA2AB', '#C6CBD0'];
  const id = 'sk' + Math.random().toString(36).slice(2, 7), night = !day;
  const cloud = (x, y, s, c, cls) => `<g class="${cls || 'sdrift'}"><g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="18" cy="26" r="11"/><circle cx="32" cy="18" r="15"/><circle cx="46" cy="27" r="10"/><rect x="18" y="26" width="28" height="11"/></g></g>`;
  const lightC = night ? '#6B7386' : '#EEF0F2', darkC = night ? '#4A5160' : '#9A9FA6';
  const sun = `<circle cx="122" cy="40" r="22" fill="#F3D9A0" opacity=".35"/><circle cx="122" cy="40" r="13" fill="#F1C76E"/>`;
  const moon = `<mask id="${id}m"><rect width="160" height="138" fill="#fff"/><circle cx="129" cy="33" r="11" fill="#000"/></mask><circle cx="122" cy="40" r="13" fill="#ECE4CF" mask="url(#${id}m)"/>`;
  const stars = night ? [[70, 18], [98, 12], [148, 22], [88, 46], [142, 62], [60, 40], [110, 70]].map(([x, y], i) => `<circle class="stw" style="animation-delay:${-i * .7}s" cx="${x}" cy="${y}" r="${i % 3 ? .8 : 1.1}" fill="#EDE6D3"/>`).join('') : '';
  const drops = (n, c) => Array.from({ length: n }, (_, i) => { const x = 70 + (i * 37) % 86, y = 58 + (i * 23) % 26; return `<g class="sdrop" style="animation-delay:${-i * .29}s"><line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 8}" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/></g>`; }).join('');
  const flakes = n => Array.from({ length: n }, (_, i) => { const x = 66 + (i * 31) % 90, y = 54 + (i * 19) % 30; return `<g class="sflake" style="animation-delay:${-i * .6}s"><circle cx="${x}" cy="${y}" r="1.6" fill="#F4F6F8"/></g>`; }).join('');
  let mid = '';
  if (k === 'clear') mid = (day ? sun : moon) + stars;
  else if (k === 'partly') mid = (day ? sun : moon) + stars + cloud(82, 30, 1.05, lightC);
  else if (k === 'cloudy') mid = cloud(96, 10, 1.1, darkC, 'sdrift b') + cloud(66, 28, 1.25, lightC);
  else if (k === 'rain') mid = drops(9, night ? '#9DB3C4' : '#6E8FA0') + cloud(96, 8, 1.1, darkC, 'sdrift b') + cloud(64, 22, 1.2, lightC);
  else if (k === 'snow') mid = flakes(10) + cloud(70, 16, 1.25, lightC);
  else if (k === 'storm') mid = drops(7, '#8FA6B4') + cloud(70, 14, 1.35, night ? '#3A404B' : '#6E747C') + `<path class="sbolt" d="M112 58L104 72H110L106 86L119 67H112Z" fill="#F1C76E"/>`;
  else mid = cloud(76, 12, 1.15, lightC) + [60, 70, 80].map((y, i) => `<g class="sdrift${i % 2 ? ' b' : ''}"><line x1="${60 + i * 6}" x2="158" y1="${y}" y2="${y}" stroke="#E8EAEB" stroke-width="5" stroke-linecap="round" opacity=".55"/></g>`).join('');
  const h1 = night ? '#3D4A46' : '#8FA08A', h2 = night ? '#2C3834' : '#73866F';
  return `<svg class="wxscene" viewBox="0 0 160 138" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SK[0]}"/><stop offset="1" stop-color="${SK[1]}"/></linearGradient></defs>
    <rect width="160" height="138" fill="url(#${id})"/>${mid}<path d="M0 108 Q34 94 66 103 T128 97 T160 100 V138 H0Z" fill="${h1}"/><path d="M0 121 Q44 109 88 117 T160 114 V138 H0Z" fill="${h2}"/></svg>`;
}

// ---------- widgets ----------
function cdDots(start, target, cols, rows) {   // every day from the start to the target as a dot: filled = gone, hollow = left (a dot is several days when it's a long stretch)
  const T = new Date().setHours(0, 0, 0, 0), D = Math.round((target - start) / 864e5); if (!(D > 0)) return '';
  const per = Math.max(1, Math.ceil(D / (cols * rows))), n = Math.ceil(D / per), gone = Math.max(0, Math.min(n, Math.floor((T - start) / 864e5 / per)));
  return `<div class="cdots" style="--cols:${Math.min(cols, n)}" title="${per > 1 ? 'each dot is ' + per + ' days' : 'each dot is a day'}">${Array.from({ length: n }, (_, i) => `<i${i < gone ? ' class="on"' : ''}></i>`).join('')}</div>`;
}
function coinPile(f) {   // the money left as a pile of coins: up to 15, in three stacks
  const n = Math.max(f > 0 ? 1 : 0, Math.round(Math.min(1, Math.max(0, f)) * 15)), st = [0, 0, 0], order = [1, 0, 2];
  for (let i = 0; i < n; i++) st[order[i % 3]]++;
  const coin = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-13" y="0" width="26" height="4.5" fill="var(--coin2)"/><ellipse cx="0" cy="4.5" rx="13" ry="4.2" fill="var(--coin2)"/><ellipse cx="0" cy="0" rx="13" ry="4.2" fill="var(--coin)"/><ellipse cx="0" cy="0" rx="8.5" ry="2.6" fill="none" stroke="var(--coin2)" stroke-width=".9" opacity=".7"/></g>`;
  let g = ''; [[22, 0], [50, 1], [78, 2]].forEach(([x, k]) => { for (let j = 0; j < st[k]; j++) g += coin(x + (j % 2 ? 1 : -1) * .8, 86 - j * 5.2); });
  return `<svg class="coins" viewBox="6 34 88 62" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${g}</svg>`;
}
function holidayOf(d) {
  const m = d.getMonth(), n = d.getDate(), w = d.getDay();
  if (m === 0 && n === 1) return 'happy new year!'; if (m === 1 && n === 14) return 'happy valentine’s day!'; if (m === 2 && n === 17) return 'happy st. patrick’s day!';
  if (m === 6 && n === 4) return 'happy 4th of july!'; if (m === 9 && n === 31) return 'happy halloween!'; if (m === 10 && w === 4 && n >= 22 && n <= 28) return 'happy thanksgiving!';
  if (m === 11 && n === 24) return 'happy christmas eve!'; if (m === 11 && n === 25) return 'merry christmas!'; if (m === 11 && n === 31) return 'happy new year’s eve!';
  return null;
}

// ---------- text and colour ----------
const spaceCode = c => String(c || '').replace(/\s+/g, '').toLowerCase();
const fmtT = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const kvParse = t => { const o = {}; String(t || '').split(';').forEach(p => { const m = p.match(/^\s*([^:]+):\s*(.*)$/); if (m) o[m[1].trim().toLowerCase()] = m[2].trim(); }); return o; };
const kvJoin = o => Object.keys(o).filter(k => String(o[k]).trim() !== '').map(k => k + ': ' + String(o[k]).trim()).join('; ');
function ink(c) {
  if (!c) return c;
  const card = getComputedStyle(document.documentElement).getPropertyValue('--card').trim() || '#1C1C1E', key = c + '|' + card;
  if (INK[key]) return INK[key];
  const rgb = s => { const el = document.createElement('i'); el.style.color = s; document.body.appendChild(el); const v = getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number); el.remove(); return v; };
  const lum = v => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const base = rgb(c), bg = rgb(card), to = lum(bg) < .2 ? [255, 255, 255] : [0, 0, 0];
  let out = base;
  for (let t = 0; t <= 1.0001 && ratio(out, bg) < 5.6; t += .05) out = base.map((v, i) => Math.round(v + (to[i] - v) * t));
  return (INK[key] = `rgb(${out.join(',')})`);
}

// ---------- moodle ----------
const mdSt = k => (MD && MD.state && MD.state[k]) || {};
const mdNums = s => (String(s || '').match(/\d+/g) || []).map(Number);
const mdPct = it => it.pct != null ? it.pct : it.grade != null && it.max ? it.grade / it.max * 100 : null;
function mdLinked() { const s = new Set(); Object.entries((MD && MD.state) || {}).forEach(([k, v]) => { if (k.startsWith('i:') && v && v.link) s.add(v.link.c + '|' + v.link.n); }); return s; }
function mdQueue() {
  const d = mdData(); if (!d) return [];
  const grades = [], fresh = [], turned = [], taken = mdLinked();
  d.items.forEach(it => { if (!mdCourseOk(it.code)) return; const st = mdSt('i:' + it.key); if (st.arch) return;
    const row = st.link ? findRow(st.link) : null;
    // just turned in on moodle, still open on the sheet: ask once whether to mark it done
    if (row && !row.d && it.sub === 'submitted' && !st.subAsk) turned.push({ it, st, kind: 'turned', row });
    if (!row) fresh.push({ it, st, kind: 'new', guess: mdGuess(it, taken) });
    else if (it.grade != null && st.seen !== it.grade && !mdSame(row, it)) grades.push({ it, st, kind: 'grade', row }); });
  grades.sort((x, y) => (y.it.gtime || 0) - (x.it.gtime || 0));
  fresh.sort((x, y) => (y.it.gtime || y.it.due || 0) - (x.it.gtime || x.it.due || 0));
  turned.sort((x, y) => (y.it.subAt || 0) - (x.it.subAt || 0));
  return turned.concat(grades, fresh);
}

// ---------- schools (12/14): everything that differs between nc state and unc lives here. nc state's entry is exactly what
// the app did before. a person's school comes from their invite (backend Invited tab), and before sign-in from the invite link
// (?s=unc) or the sign-in screen; it's kept on this device as wheel-school. sam (connection key) is always nc state. ----------
const SCHOOLS = {
  ncsu: { id: 'ncsu', name: 'nc state', client: '574487352148-1ea865tc37so0davdahq9k3qldg8bkb9.apps.googleusercontent.com',
    google: 'your ncsu google account', login: 'unity id', example: 'unityid@ncsu.edu', domain: 'ncsu.edu',
    moodle: 'https://moodle-courses2527.wolfware.ncsu.edu', canvas: 'https://ncsu.instructure.com',
    terms: { 'spring 2027': { start: '2027-01-11', ldoc: '2027-04-27', exams: '2027-05-05' } },   // studentservices.ncsu.edu academic calendar
    cal: { name: 'nc state’s academic calendar', url: 'https://studentservices.ncsu.edu/calendars/academic-calendar' },
    aplus: true, scale: null, portal: { name: 'mypack', url: 'https://mypack.ncsu.edu' }, transcript: 'mypack' },
  unc: { id: 'unc', name: 'unc', client: '876778802103-cu47m1s4snp06j708vck6c6h680gvnfr.apps.googleusercontent.com',   // google project "assignments app schools"
    google: 'the gmail you were invited with', login: 'onyen', example: 'onyen@unc.edu', domain: 'unc.edu',
    moodle: '', canvas: 'https://canvas.unc.edu',
    terms: { 'fall 2026': { start: '2026-08-17', ldoc: '2026-12-02', exams: '2026-12-11' }, 'spring 2027': { start: '2027-01-06', ldoc: '2027-04-26', exams: '2027-05-06' } },   // catalog.unc.edu/academic-calendar
    cal: { name: 'unc’s academic calendar', url: 'https://catalog.unc.edu/academic-calendar/' },
    aplus: false,   // registrar.unc.edu, explanation of grading system: no A+, A- 3.7, B+ 3.3 …
    scale: { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, F: 0 },
    portal: { name: 'connectcarolina', url: 'https://connectcarolina.unc.edu' }, transcript: 'connectcarolina' }   // read from the pdf itself (import.js uncTranscriptPdf)
};
function schoolId() {
  try { if (localStorage.getItem('wheel-token') || localStorage.getItem('wheel-key')) return 'ncsu'; const s = localStorage.getItem('wheel-school'); return SCHOOLS[s] ? s : 'ncsu'; } catch (e) { return 'ncsu'; }
}
const SCHOOL = () => SCHOOLS[schoolId()];
function schoolSet(id) { try { if (SCHOOLS[id]) localStorage.setItem('wheel-school', id); } catch (e) {} }
// grade points for a letter at this school (nc state: the engine's own scale, A+ 4.333)
const ENGINE_GP = { 'A+': 4.333, A: 4, 'A-': 3.667, 'B+': 3.333, B: 3, 'B-': 2.667, 'C+': 2.333, C: 2, 'C-': 1.667, 'D+': 1.333, D: 1, 'D-': .667, F: 0 };
const schoolGP = (L, sc) => { const s = sc || SCHOOL(), k = String(L || '').toUpperCase(); return s.scale ? (k === 'A+' ? s.scale.A : k === 'D-' ? s.scale.D : s.scale[k]) : ENGINE_GP[k]; };
// a course's rule for this school: unc has no A+ or D- (an A+ cutoff becomes A; D- folds into D) and its own grade points
function schoolRule(r, sc) {
  const s = sc || SCHOOL(); if (!r || !s.scale || (r.cutoffs && 'S' in r.cutoffs)) return r;   // pass/fail courses stay as they are
  const c = Object.assign({}, r.cutoffs || (typeof Engine !== 'undefined' ? Engine.STD_CUTOFFS : {})); if ('D-' in c) { if (c.D == null || c['D-'] < c.D) c.D = c['D-']; delete c['D-']; } if ('A+' in c) { if (c.A == null) c.A = c['A+']; delete c['A+']; }
  return Object.assign({}, r, { cutoffs: c, scale: Object.assign({}, s.scale) });
}
(function () {   // ?s=unc on an invite link: remember the school before sign-in
  if (typeof location === 'undefined') return; try { const s = new URLSearchParams(location.search).get('s'); if (SCHOOLS[s]) schoolSet(s); } catch (e) {}
})();

// ---------- the chrome helper (helper/): its content script marks the page and carries messages both ways ----------
// Helper.has(): installed in this chrome. Helper.status(): how moodle and canvas stand (no keys). Helper.hello(codes) tells it
// who's signed in and the course codes; Helper.sync() asks for a check now. Helper.onData(fn): fn(payload) saves what it found
// and resolves true once saved. HELPER_STORE: the chrome web store page, once it's listed ('' until then: install by hand).
const HELPER_STORE = '', HELPER_ZIP = 'helper.zip';
const Helper = (function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  let st = null, fn = null; const subs = [];
  const has = () => document.documentElement.hasAttribute('data-helper');
  const say = m => window.postMessage(Object.assign({ to: 'wheel-helper' }, m), location.origin);
  window.addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || e.data.from !== 'wheel-helper') return; const m = e.data;
    if (m.type === 'status') { st = m.status; subs.forEach(f => { try { f(st); } catch (x) {} }); }
    if (m.type === 'lms') { let ok = false; try { ok = fn ? !!(await fn(m.payload || {})) : false; } catch (x) { console.error(x); } say({ type: 'lms-ack', id: m.id, ok }); }
  });
  return { has, status: () => st, on: f => subs.push(f), onData: f => { fn = f; }, hello: codes => { if (has()) say({ type: 'hello', codes: codes || [] }); }, sync: codes => { if (has()) say({ type: 'sync', codes: codes || [] }); } };
})();
// ---------- moodle and canvas, applied on their own (Sam, 12/14): on linked rows a posted score fills an empty grade and a
// changed due date moves the row; an unlinked item that clearly matches a row gets linked; an assignment that appears after
// the first check, with no row like it, gets added. Everything else waits in the widget as before.
// md: the snapshot ({rows, state}); A: this semester's assignments ({n, c, t, g, o, y}); codes: its course codes;
// guess(it, taken): the app's best row for an item, or null; cats(code): [{abbr, name}]. → a list of things to do.
function lmsAuto(md, A, codes, guess, cats) {
  if (!md || !Array.isArray(md.rows)) return [];
  const st = md.state || {}, out = [], day = ms => { const d = new Date(Number(ms)); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const num = x => x === '' || x == null || isNaN(Number(x)) ? null : Number(x), norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, '');
  const items = md.rows.filter(r => r.kind === 'item' && codes.includes(r.code)).map(r => ({ key: String(r.key), code: r.code, title: r.title, mod: r.who, due: num(r.due), grade: num(r.grade), max: num(r.max), pct: num(r.pct), src: (r.data && r.data.src) || 'moodle' }));
  const taken = new Set(); Object.entries(st).forEach(([k, v]) => { if (k.startsWith('i:') && v && v.link) taken.add(v.link.c + '|' + v.link.n); });
  const rowOf = l => l && A.find(a => a.c === l.c && a.n === l.n);
  // the first check of each course (per source) only sets the starting point, so a semester of items isn't added at once
  const base = {}; ['moodle', 'canvas'].forEach(src => { const b = st['m:base:' + src] || { keys: [], codes: [] }, mine = items.filter(i => i.src === src), newC = [...new Set(mine.map(i => i.code))].filter(c => !(b.codes || []).includes(c));
    base[src] = b; if (newC.length) out.push({ kind: 'base', src, value: { keys: [...new Set((b.keys || []).concat(mine.filter(i => newC.includes(i.code)).map(i => i.key)))], codes: (b.codes || []).concat(newC) } }); });
  const typeFor = it => { const w = norm(it.title + ' ' + (it.mod === 'quiz' ? 'quiz' : '')), stem = s => norm(s).replace(/(zes|es|s)$/, '');
    const c = (cats(it.code) || []).find(x => { const s = stem(x.name); return s.length > 2 && w.includes(s); }); return c ? String(c.abbr || '') : ''; };
  items.forEach(it => { const s = st['i:' + it.key] || {}; if (s.arch) return;
    const row = s.link ? rowOf(s.link) : null;
    if (row) {
      // a date only moves when moodle or canvas changes it; links made before this (s.due unknown) just remember today's
      if (it.due && s.due != null && s.due !== it.due && (!row.t || day(row.t) !== day(it.due))) out.push({ kind: 'due', it, row });
      else if (it.due && s.due !== it.due) out.push({ kind: 'seen-due', it });
      if (it.grade != null && (row.g === '' || row.g == null) && s.seen !== it.grade) out.push({ kind: 'grade', it, row });
      return; }
    if (s.link) return;   // linked to a row that's gone: leave it to sam
    const g = guess(it, taken);
    if (g && (norm(g.n) === norm(it.title) || (it.due && g.t && Math.abs(day(g.t) - day(it.due)) <= 1))) { taken.add(g.c + '|' + g.n); out.push({ kind: 'link', it, row: g });
      if (it.due && (!g.t || day(g.t) !== day(it.due))) out.push({ kind: 'due', it, row: g });   // a new link takes the posted date
      if (it.grade != null && (g.g === '' || g.g == null)) out.push({ kind: 'grade', it, row: g });
      return; }
    const b = base[it.src]; if (!(b.codes || []).includes(it.code) || (b.keys || []).includes(it.key) || g || !it.due) return;
    if (A.some(a => a.c === it.code && norm(a.n) === norm(it.title))) return;
    out.push({ kind: 'add', it, type: typeFor(it) }); });
  return out;
}
const lmsSay = done => { const n = k => done.filter(x => x.kind === k).length, p = (k, one, many) => n(k) ? n(k) + ' ' + (n(k) === 1 ? one : many) : '';
  return [p('grade', 'score filled in', 'scores filled in'), p('due', 'due date moved', 'due dates moved'), p('add', 'assignment added', 'assignments added'), p('link', 'assignment linked', 'assignments linked')].filter(Boolean).join(', '); };

// what to call the moodle widget: whichever of moodle and canvas has something in it
const lmsName = () => 'integrations';   // the widget's name, whatever it brings in (sam, 12/14)

// ---------- accessibility (settings › appearance › accessibility): separate switches, saved on this device, both apps.
// higher contrast starts from the device's own "increase contrast"; text size scales the type tokens (tokens.css). ----------
const a11yDef = () => ({ text: 1, contrast: !!(window.matchMedia && matchMedia('(prefers-contrast: more)').matches), focus: false, pat: false });
function a11yGet() { try { return Object.assign(a11yDef(), JSON.parse(localStorage.getItem('wheel-a11y') || '{}')); } catch (e) { return a11yDef(); } }
function a11yApply() { const a = a11yGet(), h = document.documentElement; h.dataset.ts = String(a.text || 1); h.classList.toggle('a-contrast', !!a.contrast); h.classList.toggle('a-focus', !!a.focus); h.classList.toggle('a-pat', !!a.pat); }
// budget: the last three amounts typed by hand for spending and for adding (this device), shown under the quick amounts
const BudRecent = { get: k => { try { const o = JSON.parse(localStorage.getItem('wheel-budrecent') || '{}'); return (o[k] || []).slice(0, 3); } catch (e) { return []; } },
  add: (k, v) => { try { const o = JSON.parse(localStorage.getItem('wheel-budrecent') || '{}'), L = [v].concat((o[k] || []).filter(x => x !== v)).slice(0, 3); o[k] = L; localStorage.setItem('wheel-budrecent', JSON.stringify(o)); } catch (e) {} },
  quick: k => k === 'added' ? [10, 20, 50] : [3, 5, 10] };
function a11ySet(k, v) { const a = a11yGet(); a[k] = v; try { localStorage.setItem('wheel-a11y', JSON.stringify(a)); } catch (e) {} a11yApply(); }
const a11yOn = k => !!a11yGet()[k];
// gpa chart: with patterns on, each line has its own dash and marker shape (term ●, overall ■, unweighted ▲), not just a colour
const gpaDash = k => a11yOn('pat') ? ({ term: '', overall: '9 5', unw: '2 4' })[k] || '' : (k === 'unw' ? '5 4' : '');
// the legend's key: with patterns on, a little line in the series' own dash with its marker in the middle
const gpaKey = (k, c) => `<svg width="24" height="10" viewBox="0 0 24 10" aria-hidden="true" style="vertical-align:-1px;margin-right:6px;overflow:visible"><line x1="1" x2="23" y1="5" y2="5" stroke="${c}" stroke-width="2" stroke-linecap="round"${gpaDash(k) ? ` stroke-dasharray="${gpaDash(k).split(' ').map(n => n * .6).join(' ')}"` : ''}/>${gpaMark(k, 12, 5, 3.4, c)}</svg>`;
function gpaMark(k, x, y, r, fill, extra) {
  const e = extra || '';
  if (!a11yOn('pat') || k === 'term') return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${e}/>`;
  if (k === 'overall') return `<rect x="${x - r * .9}" y="${y - r * .9}" width="${r * 1.8}" height="${r * 1.8}" rx="1" fill="${fill}"${e}/>`;
  return `<path d="M${x} ${y - r * 1.15}L${x + r * 1.1} ${y + r * .8}L${x - r * 1.1} ${y + r * .8}Z" fill="${fill}"${e}/>`;
}
(function () {
  if (typeof document === 'undefined') return; a11yApply();
  const css = `
html.a-contrast { --sub: color-mix(in srgb, var(--text) 80%, var(--bg)) !important; --sep: color-mix(in srgb, var(--text) 32%, transparent) !important; --fill: color-mix(in srgb, var(--text) 13%, transparent) !important; }
html.a-contrast :is(.card, .group, .gt, .cc, .xc, .tip) { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 24%, transparent); }
html.a-focus :focus-visible { outline: 3px solid var(--tint) !important; outline-offset: 2px !important; border-radius: 6px; }
html.a-focus :is(a, .link, .lk):not(.btn):not(.b):not(.b2):not(.lrow):not(.nav):not(.brand) { text-decoration: underline !important; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
html.a-pat :is(.cbt i, .pb4 i) { background-image: var(--pat) !important; }   /* over the bar's own colour, even when it's set inline */
html.a-pat :is(.cb, .pb4):nth-child(4n+1) { --pat: repeating-linear-gradient(45deg, rgba(255,255,255,.38) 0 3px, transparent 3px 8px); }
html.a-pat :is(.cb, .pb4):nth-child(4n+2) { --pat: radial-gradient(rgba(255,255,255,.5) 1.6px, transparent 1.9px) 0 0 / 7px 7px; }
html.a-pat :is(.cb, .pb4):nth-child(4n+3) { --pat: repeating-linear-gradient(-45deg, rgba(255,255,255,.38) 0 3px, transparent 3px 8px); }
html.a-pat :is(.cb, .pb4):nth-child(4n+4) { --pat: repeating-linear-gradient(0deg, rgba(255,255,255,.4) 0 2px, transparent 2px 6px); }`;
  const add = () => { if (document.getElementById('a11y-css')) return; const s = document.createElement('style'); s.id = 'a11y-css'; s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
})();

// ---------- start over: forget every setting on this device too (layout, theme, walkthrough progress, calendar…),
// keeping only the google sign-in and the local copy of the (now empty) drive file, then reload fresh ----------
function wipeLocal() {
  const keep = new Set(['wheel-gtoken', 'wheel-guser', 'wheel-gstate', 'wheel-ginv', 'wheel-token', 'wheel-local-doc', 'wheel-local-meta', 'wheel-local-ops']);
  try { Object.keys(localStorage).filter(k => !keep.has(k)).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch (e) {}
  setTimeout(() => location.replace(location.pathname), 150);
}

// ---------- a light tap you can feel: android vibrates; iphone safari (18+) gives one when a switch input flips ----------
const haptic = (() => { let lb = null; return () => { try {
  if (navigator.vibrate) { navigator.vibrate(8); return; }
  if (!/iPhone|iPad/.test(navigator.userAgent)) return;
  if (!lb) { lb = document.createElement('label'); lb.setAttribute('aria-hidden', 'true'); lb.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; lb.appendChild(i); document.body.appendChild(lb); }
  lb.click(); } catch (e) {} }; })();

// ---------- demo mode: a small "exit demo" pill, both apps ----------
function demoBar(phone) {
  if (document.getElementById('demobar')) return;
  const a = document.createElement('a'); a.id = 'demobar'; a.href = /github\.io$/.test(location.hostname) ? './' : 'index.html';
  a.innerHTML = '<span>you’re in the demo</span><b>exit</b>'; a.title = 'leave the demo';
  a.style.cssText = 'position:fixed;z-index:1400;display:flex;gap:10px;align-items:center;padding:8px 14px;border-radius:20px;background:var(--text);color:var(--bg);font:600 13px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.18);' +
    (phone ? 'left:0;right:0;top:0;border-radius:0;justify-content:center;padding:calc(env(safe-area-inset-top) + 5px) 14px 6px;font-size:12.5px;white-space:nowrap;' : 'bottom:18px;left:20px;');
  a.firstChild.style.cssText = 'font-weight:500;opacity:.75'; const nv = document.createElement('nav'); nv.setAttribute('aria-label', 'demo'); nv.appendChild(a); document.body.appendChild(nv); document.body.classList.add('demo-on');
}

// D4/M6: the "last day of classes" countdown once that day has passed.
// picked = a date the user chose (or ''), terms = the semester list, parse = ymd → ms.
// Rolls forward: classes end → last exam day → the next semester's first day → "classes are over".
function cdRoll(picked, terms, parse, today) {
  terms = terms || []; const P = s => (s ? parse(s) : NaN), T = today;
  const cur = terms.find(t => t.status === 'current') || terms.find(t => P(t.start) <= T && T <= P(t.exams || t.ldoc)) || null;
  let target = P(picked); if (isNaN(target) || target < T) { const tl = cur ? P(cur.ldoc) : NaN; if (!isNaN(tl) && (tl >= T || isNaN(target))) target = tl; }
  if (!isNaN(target) && target >= T) return { target, title: 'last day of classes', kind: 'ldoc' };
  const ex = cur ? P(cur.exams) : NaN; if (!isNaN(ex) && ex >= T) return { target: ex, title: 'last exam day', kind: 'exams', from: target };
  const next = terms.filter(t => P(t.start) > T).sort((a, b) => P(a.start) - P(b.start))[0];
  if (next) return { target: P(next.start), title: (next.name || next.id || 'next semester') + ' starts', kind: 'next', from: target, term: next };
  return { target: NaN, title: 'classes are over', kind: 'over', ended: isNaN(target) ? (cur ? P(cur.ldoc) : NaN) : target };
}

// D5: "by tonight" / "by tomorrow" instead of repeating today's date.
function byDay(ms, dayLabel) {
  const t = new Date().setHours(0, 0, 0, 0), d = Math.round((new Date(ms).setHours(0, 0, 0, 0) - t) / 864e5);
  return d === 0 ? 'by tonight' : d === 1 ? 'by tomorrow' : 'by ' + dayLabel(ms);
}

// X3 / D16: every visible date field shows the app's own short date ("sun 12/20") instead of the
// browser's "mm/dd/yyyy". The real input stays on top (invisible), so tapping still opens the
// system picker and every existing handler keeps working.
(function () {
  if (typeof document === 'undefined') return;
  const DN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const label = v => {
    const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!p) return '';
    const d = new Date(+p[1], p[2] - 1, +p[3]), now = new Date(), far = Math.abs(d - now) > 270 * 864e5;
    return DN[d.getDay()] + ' ' + (d.getMonth() + 1) + '/' + d.getDate() + (far || d.getFullYear() !== now.getFullYear() && Math.abs(d - now) > 120 * 864e5 ? '/' + String(d.getFullYear()).slice(2) : '');
  };
  const sync = inp => { const w = inp.parentNode, l = w && w.querySelector(':scope > .dcl'); if (!l) return; const t = label(inp.value); l.textContent = t || 'pick a date'; w.classList.toggle('empty', !t); };
  function wrap(inp) {
    if (inp.dataset.dchip || inp.closest('.dchip') || inp.hasAttribute('data-native')) return;
    const cs = getComputedStyle(inp); if (cs.display === 'none' || cs.visibility === 'hidden' || inp.offsetWidth < 24 || +cs.opacity < .1) return;
    inp.dataset.dchip = '1';
    const w = document.createElement('span'); w.className = 'dchip';
    for (const k of ['backgroundColor', 'borderRadius', 'fontSize', 'fontWeight', 'color', 'height', 'paddingLeft', 'paddingRight', 'marginLeft', 'marginRight', 'flexGrow', 'flexShrink', 'alignSelf']) w.style[k] = cs[k];
    if (cs.backgroundColor === 'rgba(0, 0, 0, 0)') w.style.backgroundColor = 'var(--fill)';
    w.style.minWidth = Math.max(96, Math.min(inp.offsetWidth, 160)) + 'px'; if (inp.style.width === '100%' || cs.width === inp.parentNode.clientWidth + 'px') w.style.width = '100%';
    const l = document.createElement('span'); l.className = 'dcl';
    inp.parentNode.insertBefore(w, inp); w.appendChild(l); w.appendChild(inp);
    w.insertAdjacentHTML('beforeend', '<svg class="dci" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>');
    sync(inp);
  }
  const css = '.dchip{position:relative;display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;cursor:pointer;line-height:1.2;white-space:nowrap;min-height:28px;justify-content:space-between}' +
    '.dchip>input{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;opacity:0!important;margin:0!important;padding:0!important;border:0!important;cursor:pointer;z-index:1;min-width:0!important}' +
    '.dchip.empty .dcl{opacity:.8}.dchip .dci{opacity:.5;flex:none}.dchip:focus-within{outline:2px solid var(--tint);outline-offset:1px}.dchip>input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}';
  function run() {
    if (!document.getElementById('dchip-css')) { const s = document.createElement('style'); s.id = 'dchip-css'; s.textContent = css; document.head.appendChild(s); }
    document.querySelectorAll('input[type=date]:not([data-dchip])').forEach(wrap);
  }
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; run(); }); };
  const start = () => { run(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); };
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('input[type=date][data-dchip]')) sync(e.target); }, true);
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('input[type=date][data-dchip]')) sync(e.target); }, true);
  document.addEventListener('click', e => { const w = e.target.closest && e.target.closest('.dchip'); if (!w) return; const inp = w.querySelector('input'); if (inp && inp.showPicker) try { inp.showPicker(); } catch (x) {} }, true);
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

// M5 / A1: text drawn on top of a course colour: white, or near-black on a light colour.
function onFill(hex) {
  const h = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!h) return '#fff';
  const n = parseInt(h[1], 16), f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); };
  const L = .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255), w = 1.05 / (L + .05), k = (L + .05) / (.0103 + .05);
  return w >= k ? '#fff' : '#1a1a1a';   // whichever reads better (WCAG contrast)
}

// A2 / A3: give every field, switch and icon button a name a screen reader can say.
// Only fills in what's missing; an existing aria-label, <label for> or wrapping label text wins.
(function () {
  if (typeof document === 'undefined') return;
  const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  const named = el => el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || (el.closest('label') && txt(el.closest('label'))) || (el.tagName === 'BUTTON' && txt(el)) || (el.tagName === 'BUTTON' && el.querySelector('img[alt]:not([alt=""])'));
  function guess(el) {
    const tr = el.closest('tr');   // a sheet cell: "<column>, <assignment>"
    if (tr && tr.closest('table')) {
      const td = el.closest('td, th'), tbl = tr.closest('table'), i = td ? [...tr.children].indexOf(td) : -1, th = i >= 0 && tbl.querySelector('thead tr') ? tbl.querySelector('thead tr').children[i] : null;
      const nm = tr.querySelector('input[data-k$="|n"]'), who = nm ? nm.value : txt(tr.querySelector('.nm, .name'));
      if (el.matches('.chk, [data-act=done]')) return (tr.classList.contains('done') || el.classList.contains('on') ? 'mark not done' : 'mark done') + (who ? ', ' + who : '');
      const col = th ? txt(th).replace(/[↑↓]/g, '').trim() : ''; if (col || who) return [col || 'cell', who].filter(Boolean).join(', ');
    }
    if (el.matches('.chk, [data-act=done], [data-act=todo]')) { const row = el.closest('.chip, .xi, .task, .row, li'); const n = row && txt(row.querySelector('.nm, .t, .tname, .n')); return (el.classList.contains('on') || (row && row.classList.contains('done')) ? 'mark not done' : 'mark done') + (n ? ', ' + n : ''); }
    if (el.placeholder) return el.placeholder;
    const row = el.closest('.row, .frow, .task, .srow, .lrow'); if (row) { const lab = row.querySelector(':scope > span, :scope > label, :scope > .tg, :scope > b'); const t = lab && lab !== el && !lab.contains(el) ? txt(lab) : ''; if (t) return t; }
    if (el.type === 'date') return 'date'; if (el.title) return el.title;
    return '';
  }
  function run() {
    document.querySelectorAll('input:not([type=hidden]):not([aria-label]), select:not([aria-label]), textarea:not([aria-label]), button:not([aria-label])').forEach(el => {
      if (named(el)) return; const g = guess(el); if (g) el.setAttribute('aria-label', g.slice(0, 80));
    });
    // A6: boxes that scroll on their own can be reached and scrolled with the keyboard
    document.querySelectorAll('.news, .mdl, .mdpl, .mdpick, .fbrow .scell.scroll > .card, .tscroll').forEach(el => { if (!el.hasAttribute('tabindex') && el.scrollHeight > el.clientHeight + 4) { el.tabIndex = 0; if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.classList.contains('news') ? 'what’s new' : 'scrolling list'); } });
  }
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; run(); }); };
  const start = () => { run(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

// "in plain words": one or two sentences that say how a course is graded, from its rules
// R = { head: { 'grade by', 'drop lowest across', 'pass at' }, cats: [{ name, weight, drop, combine, opt|other }] }
function rulesPlain(R) {
  if (!R || !(R.cats || []).length) return '';
  const pts = String((R.head || {})['grade by'] || 'weights').toLowerCase() === 'points', parts = [], extras = [];
  R.cats.forEach(c => {
    const nm = String(c.name || c.type || 'a category').toLowerCase(), comb = String(c.combine || 'average').toLowerCase(), o = c.opt || kvParse(c.other || '');
    if (/^extra/.test(comb)) { extras.push(nm); return; }
    const w = c.weight === '' || c.weight == null ? '' : pts ? c.weight + ' points' : c.weight + '%';
    let s = nm + (w ? ' ' + w : '');
    const bits = [];
    if (Number(c.drop) > 0) bits.push('lowest ' + (Number(c.drop) === 1 ? 'one' : c.drop) + ' dropped');
    if (comb === 'attendance') bits.push('from the attendance tab: ' + (o['free absences'] || 0) + ' free absences, then −' + (o['per absence'] || 0) + ' each');
    if (comb === 'points') bits.push('points added up');
    if (comb === 'each own share') bits.push('each item counts on its own');
    if (bits.length) s += ' (' + bits.join(', ') + ')';
    parts.push(s);
  });
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
  let out = pts ? 'your grade is the points you’ve earned out of the points possible: ' + list + '.' : 'your grade is a weighted average: ' + list + '.';
  if (extras.length) out += ' extra credit: ' + extras.join(', ') + '.';
  const dl = (R.head || {})['drop lowest across']; if (dl) out += ' the lowest ' + dl + ' across categories ' + (Number(dl) === 1 ? 'is' : 'are') + ' dropped.';
  out += ' only graded work counts until more is graded; the cutoffs turn the number into a letter.';
  return out;
}

// "?" help: a small explanation beside a heading or field name, for friends (and the demo).
// Matches the visible text of headings, table headers and field labels against HELP; a "?" button follows each match.
const HELP = {
  // pages and cards
  'this week': 'each ring is one course. it fills in as you finish this week’s assignments. the arrows look at other weeks.',
  'next up': 'what’s coming from your calendars. choose which calendars in settings › widgets.',
  'completion': 'how much of each course’s work you’ve finished this semester, as a bar per course.',
  'grades': 'your grade in each course right now, worked out from the grading rules in settings › courses. only graded work counts so far.',
  'last day of classes': 'counts down to the last day of classes. after that it moves on to exams, then next semester.',
  'to-do': 'quick personal to-dos that aren’t assignments.',
  'sheet': 'every assignment in one list. click a cell to change it. type a grade like 18/20 and your course grade updates.',
  'attendance': 'log an absence with +. for a course that grades attendance, each absence past the free ones takes points off that part of your grade.',
  'term gpa': 'this semester’s gpa from your current letters: each letter’s points × credit hours, divided by the credit hours.',
  'overall gpa': 'all your semesters together, including this one as it stands now.',
  'semesters': 'your semesters. finish one at the end of term to lock its letters into your gpa. started using the app partway through? “earlier semesters” brings in your past ones from mypack.',
  'moodle': 'brings in new assignments, grades and announcements from moodle. it only reads moodle; nothing here changes it.',
  'connection': 'your moodle address and key. the steps below show how to get the key.',
  'feedback': 'tell sam about anything confusing, broken or missing in the app.',
  'your feedback': 'notes you’ve sent about the app. sam reads every one; what changed because of them shows in what’s new.',
  'what’s new': 'recent changes to the app.',
  'cutoffs': 'the lowest score for each letter. a 90 here means 90 and up is that letter. leave a box empty if the course doesn’t use that letter.',
  'categories': 'the parts of the course grade, like exams or homework. each row says how much it counts and how its assignments combine.',
  'how it’s calculated': 'the math behind your current grade, step by step.',
  // course rules: grading
  'grade by': 'weights: each category is a percent of the grade (exams 40%). points: your grade is points earned ÷ points possible across the whole course.',
  'entered as': 'how you type grades: percent (92) or points (18/20).',
  'final from': 'percent: the letter comes from your final percent. grade points: rare; the course averages letter points instead.',
  'round to': 'decimal places the final grade is rounded to before picking a letter. blank = no rounding.',
  'pass at': 'for pass/fail (s/u) courses: the score you need to pass.',
  'drop lowest across': 'drops your lowest scores across all categories (rare; most syllabi drop inside one category, which is the drop column below).',
  'credit hours': 'how many credits the course is worth; used for gpa.',
  'full name': 'the course’s official title. the app uses the short name everywhere else.',
  // course rules: category columns
  'category': 'the name of this part of the grade, as the syllabus calls it.',
  'score': 'your current score in this category.',
  'graded': 'how many of its assignments have a grade so far.',
  'type': 'a short code (like HW or EX) that ties assignments to this category. an assignment’s type on the sheet must match.',
  'weight': 'with weights: the percent of the final grade. with points: the total points the category is worth.',
  'items': 'how many assignments the category will have in all. leave it blank to count only the ones on your sheet.',
  'combine by': 'average: assignments are averaged. points: their points are added up. attendance: scored from the attendance tab. extra →: extra credit added to a grade, a category or items.',
  'drop': 'how many of your lowest scores in this category don’t count.',
  'score map': 'turns special entries into numbers, like ✓=100, ✓-=80. most courses don’t need it.',
  'until graded': 'a score to assume for assignments that aren’t graded yet. blank = they don’t count until graded.',
  'options': 'extra settings for some kinds of category, like free absences for attendance.',
  // phone group titles
  'theme': 'the app’s colours. elegant is the default.',
  'accent': 'the colour used for buttons and highlights.',
  'motion': 'turn animations off if you’d rather things just appear.',
  // animations (settings › appearance › effects; phone: appearance › motion)
  'effects': 'the small animations around the app. they’re all on to start; turn off any you don’t like.',
  'all motion': 'one switch for every animation below. off means things just appear.',
  'animations': 'motion around the app: pages and sheets sliding in, rows tidying away when you check them off, numbers counting up. off means things just appear.',
  'cards lift': 'cards on the dashboard, grades and attendance rise slightly and cast a shadow when your pointer is over them.',
  'wheel ring focus': 'point at a course in the wheel and its ring stays bright while the others fade back.',
  'press squish': 'buttons and cards shrink a little while you press them, like a real button.',
  'check burst': 'a small burst around the circle when you check an assignment off.',
  'numbers count up': 'grades, percents and countdowns count up to their value when they appear.',
  'page transitions': 'each page fades and rises in a little when you switch to it.',
  'donuts draw in': 'the grade rings on the grades page draw themselves in when the page opens.',
  '100% week confetti': 'confetti when you’ve finished everything due this week.',
  'sheet row hover': 'the sheet highlights the row under your pointer and shows its delete button.',
  // accessibility
  'accessibility': 'ways to make the app easier to see. each one is separate, and they’re saved on this device.',
  'text size': 'makes the text bigger across the app. small text grows the most.',
  'higher contrast': 'darker secondary text and clearer lines and card edges. it starts on if your device asks for more contrast.',
  'focus rings and underlines': 'a thick ring around whatever the keyboard is on, and every link underlined, so neither relies on colour.',
  'patterns on charts': 'completion bars get a stripe or dot pattern per course, and the gpa chart’s lines get their own dash and marker shape, so you can tell them apart without colour.',
  'courses': 'your courses and how each one is graded. tap one to change its rules.'
};
(function () {
  if (typeof document === 'undefined') return;
  const on = () => document.documentElement.classList.contains('helpon');
  const SEL = '.ct, .sgl, .grp, .sxh, h1:not(.crumbs), th, label.ref > span:first-child, .tl, .k, .fx, .hlab';
  // a .blurb (an explanation written into a page) becomes the "?" of the label it explains, and is hidden: the app reads without them (sam, 12/17)
  const labelFor = el => { const p = el.parentElement; if (p && [...p.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return p;
    for (let x = el; x && x !== document.body; x = x.parentElement) { let s = x.previousElementSibling; while (s) { if (s.matches('.sgl, .grp, h1, .ct, .pophd')) return s.matches('.pophd') ? s.querySelector('span') || s : s; const q = s.querySelector && s.querySelector('.sgl, .grp'); if (q && s.matches('.sgl, .grp')) return q; s = s.previousElementSibling; } } return null; };
  function blurbs() { document.querySelectorAll('.blurb:not([data-bl])').forEach(el => { el.dataset.bl = '1'; const lab = labelFor(el), txt = el.textContent.replace(/\s+/g, ' ').trim(); el.style.display = 'none'; const row = el.parentElement; if (row && row.classList.contains('row') && row.children.length === 1 && !row.textContent.replace(txt, '').trim()) row.style.display = 'none'; if (!lab || !txt) return;
    const k = norm([...lab.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('button, .hq, input, select, .blurb, .badge'))).map(n => n.textContent).join(' ')); if (!k) return;
    if (!HELP[k] || HELP[k].indexOf(txt) < 0) HELP[k] = HELP[k] ? HELP[k] + ' ' + txt : txt; lab.classList.add('hlab'); delete lab.dataset.hq; const old = lab.querySelector(':scope > .hq'); if (old) old.remove(); }); }
  const norm = s => String(s || '').toLowerCase().replace(/[\s ]+/g, ' ').replace(/[?:]/g, '').trim();
  function run() {
    blurbs(); if (!on()) return;
    document.querySelectorAll(SEL).forEach(el => {
      if (el.dataset.hq || el.closest('#su, .pop, .hqpop, #demobar, nav')) return;
      const t = norm([...el.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('button, .hq, input, select, .r, .badge'))).map(n => n.textContent).join(' '));
      const k = HELP[t] ? t : null; el.dataset.hq = k ? '1' : '0'; if (!k) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hq'; b.dataset.hk = k; b.textContent = '?'; b.setAttribute('aria-label', 'what is ' + k + '?');
      el.appendChild(b);
    });
  }
  let pop = null;
  const close = () => { if (pop) { pop.remove(); pop = null; } };
  function show(b) {
    close(); const k = b.dataset.hk; pop = document.createElement('div'); pop.className = 'hqpop'; pop.setAttribute('role', 'tooltip');
    pop.innerHTML = '<b></b><span></span>'; pop.firstChild.textContent = k; pop.lastChild.textContent = HELP[k]; document.body.appendChild(pop);
    const r = b.getBoundingClientRect(), w = Math.min(300, innerWidth - 24); pop.style.width = w + 'px';
    let x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12), y = r.bottom + 8;
    if (y + pop.offsetHeight > innerHeight - 12) y = Math.max(12, r.top - pop.offsetHeight - 8);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.hq'); if (b) { e.preventDefault(); e.stopPropagation(); if (pop && pop.dataset.k === b.dataset.hk) return close(); show(b); pop.dataset.k = b.dataset.hk; return; } if (pop && !e.target.closest('.hqpop')) close(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('scroll', close, true);
  const css = '.hq{display:inline-grid;place-items:center;width:17px;height:17px;margin-left:6px;padding:0;border:0;border-radius:50%;background:var(--fill);color:var(--sub);font:700 11px/1 -apple-system,system-ui,sans-serif;vertical-align:1px;cursor:pointer;position:relative;text-transform:none;letter-spacing:0;flex:none}' +
    '.hq::after{content:"";position:absolute;inset:-8px}.hq:hover,.hq:focus-visible{background:var(--tint);color:#fff}' +
    'h1 .hq{vertical-align:middle;width:20px;height:20px;font-size:12px}' +
    '.hqpop{position:fixed;z-index:3000;background:var(--cardo,var(--card));color:var(--text);border-radius:12px;padding:10px 12px;box-shadow:0 10px 32px rgba(0,0,0,.22),0 0 0 .5px var(--sep);font:14px/1.45 -apple-system,system-ui,sans-serif}' +
    '.hqpop b{display:block;font-weight:600;margin-bottom:2px;color:var(--tint)}';
  const start = () => { if (!document.getElementById('hq-css')) { const s = document.createElement('style'); s.id = 'hq-css'; s.textContent = css; document.head.appendChild(s); } run();
    let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; run(); }); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.helpOn = v => { document.documentElement.classList.toggle('helpon', !!v); if (!v) document.querySelectorAll('.hq').forEach(b => b.remove()); document.querySelectorAll('[data-hq]').forEach(e => delete e.dataset.hq); run(); };
})();

// a profile photo that won't load (offline, expired link) shows the first initial instead of an empty circle
if (typeof document !== 'undefined') document.addEventListener('error', e => { const im = e.target; if (im && im.tagName === 'IMG' && im.hasAttribute('data-i')) im.replaceWith(document.createTextNode(im.dataset.i || '•')); }, true);

// the little mark on a row linked to canvas or moodle: one drawn badge (a ring with a c or an m), the same size for both, in the text's colour
function lmsMark(kind) { const c = kind === 'canvas';
  return `<svg class="lmk" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="5.25" fill="none" stroke="currentColor" stroke-width="1.1"/>` +
    (c ? '<path d="M7.9 4.4A2.3 2.3 0 1 0 7.9 7.6" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>'
       : '<path d="M3.3 8.1V5.3M3.3 5.9c0-.9.5-1.4 1.2-1.4s1.2.5 1.2 1.4v2.2M5.7 5.9c0-.9.5-1.4 1.2-1.4s1.2.5 1.2 1.4v2.2" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/>') + '</svg>'; }

// ---------- your own background: a picture (from a link or an upload, croppable), or colours and easy 2-3 colour blends; a blur; and how see-through cards are ("glass") ----------
// kept on this device only: the settings in localStorage, an uploaded picture (shrunk) in IndexedDB. Bg.apply() runs on load and whenever the theme changes.
const Bg = (() => {
  const KEY = 'wheel-bg', D0 = { kind: '', url: '', up: false, stamp: 0, blur: 0, glass: 0, colors: ['#E9E2D3', '#C9D6C3', ''], style: 'solid', preset: '', crop: { x: 50, y: 50, z: 1 } };
  const get = () => { let o; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { o = {}; } o = Object.assign({}, D0, o);
    if (!o.kind && (o.url || o.up)) o.kind = 'pic'; if (o.blur > 0 && o.blur <= 2 && !o.bpx) { o.blur = o.blur > 1 ? 18 : 7; } o.bpx = 1; o.crop = Object.assign({}, D0.crop, o.crop); return o; };   // older settings: blur was off/gentle/more
  const put = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const PRESETS = [['sand', ['#E9E2D3'], 'solid'], ['sage', ['#C9D6C3'], 'solid'], ['mist', ['#CFDCE6'], 'solid'], ['blush', ['#EBD3D3'], 'solid'], ['ink', ['#1E2430'], 'solid'], ['moss', ['#2E3B2F'], 'solid'],
    ['dawn', ['#F6D5C3', '#E9B7C9', '#B9C3EC'], 'fade'], ['sea', ['#BFE3E0', '#8FB8DE'], 'fade'], ['meadow', ['#DDE8C9', '#A8CFA3', '#F3E3B5'], 'glow'], ['citrus', ['#FFF1C9', '#FFC48C', '#F7A3A3'], 'glow'], ['forest', ['#1F3A2E', '#3F6B4A'], 'fade'], ['dusk', ['#2B2D52', '#7A4E7E', '#D98E6A'], 'glow']];
  const paint = (cs, style) => { const c = cs.filter(x => /^#[0-9a-f]{6}$/i.test(x || '')); if (!c.length) return { color: '', image: '' };
    if (style === 'solid' || c.length < 2) return { color: c[0], image: 'none' };
    if (style === 'glow') return { color: c[0], image: `radial-gradient(circle at 18% 16%, ${c[1]} 0, transparent 55%), radial-gradient(circle at 86% 88%, ${c[2] || c[1]} 0, transparent 52%)` };
    return { color: c[0], image: `linear-gradient(160deg, ${c.join(', ')})` }; };
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('wheel-bg', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idb = (mode, fn) => db().then(d => new Promise((ok, no) => { const tx = d.transaction('img', mode), q = fn(tx.objectStore('img')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => no(tx.error); }));
  const URLS = {};   // stamp → the uploaded picture's address, made once per picture (making a new one on every change reloaded the picture: the white flash)
  const MAXR = 3, blobKey = st => 'u' + st;
  async function migrate(o) { if (!o.up || (o.recent && o.recent.length)) return o; try { const b = await idb('readonly', x => x.get('bg')); if (b) { await idb('readwrite', x => { x.put(b, blobKey(o.stamp)); x.delete('bg'); }); o.recent = [o.stamp]; put(o); } } catch (e) {} return o; }   // older saves kept one picture under 'bg'
  async function urlOf(st) { if (URLS[st]) return URLS[st]; try { const b = await idb('readonly', x => x.get(blobKey(st))); if (b) URLS[st] = URL.createObjectURL(b); } catch (e) {} return URLS[st] || ''; }
  function keepCrop(o) { if (o.kind === 'pic' && o.up) { o.crops = Object.assign({}, o.crops); o.crops[o.stamp] = o.crop; } }
  // your last three uploads, newest first: [{ stamp, url, on }]
  async function recent() { const o = await migrate(get()); const r = []; for (const st of (o.recent || [])) { const u = await urlOf(st); if (u) r.push({ stamp: st, url: u, on: o.kind === 'pic' && o.up && o.stamp === st }); } return r; }
  async function remove(st) { const o = await migrate(get()); o.recent = (o.recent || []).filter(x => x !== st); o.crops = Object.assign({}, o.crops); delete o.crops[st];
    if (URLS[st]) { URL.revokeObjectURL(URLS[st]); delete URLS[st]; } idb('readwrite', x => x.delete(blobKey(st))).catch(() => {});
    if (o.kind === 'pic' && o.up && o.stamp === st) Object.assign(o, { kind: '', up: false, url: '', preset: '' });   // it was the one showing: back to the theme
    put(o); return apply(); }
  async function use(st) { const o = await migrate(get()); if (!(o.recent || []).includes(st)) return apply(); keepCrop(o); Object.assign(o, { kind: 'pic', up: true, url: '', stamp: st, preset: '', crop: Object.assign({}, D0.crop, (o.crops || {})[st]) }); put(o); return apply(); }
  function upload(file) { return new Promise((ok, no) => { if (!file || !/^image\//.test(file.type)) return no(new Error('that isn’t a picture'));
    const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => { if (!b) return no(new Error('couldn’t read that picture')); const st = Date.now(); migrate(get()).then(() => idb('readwrite', s => s.put(b, blobKey(st)))).then(() => { const o = get(); keepCrop(o); const r = [st].concat((o.recent || []).filter(x => x !== st)), drop = r.slice(MAXR);
        o.recent = r.slice(0, MAXR); o.crops = Object.assign({}, o.crops); drop.forEach(x => { delete o.crops[x]; if (URLS[x]) { URL.revokeObjectURL(URLS[x]); delete URLS[x]; } }); if (drop.length) idb('readwrite', s => drop.forEach(x => s.delete(blobKey(x)))).catch(() => {});
        Object.assign(o, { kind: 'pic', up: true, url: '', stamp: st, preset: '', crop: Object.assign({}, D0.crop) }); put(o); return apply(); }).then(ok, no); }, 'image/jpeg', .86); };
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('couldn’t read that picture')); }; img.src = u; }); }
  function fromUrl(url) { url = String(url || '').trim(); if (!/^https:\/\/\S+$/i.test(url)) return Promise.reject(new Error('paste a link that starts with https://'));
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => { const o = get(); keepCrop(o); Object.assign(o, { kind: 'pic', url, up: false, crop: Object.assign({}, D0.crop) }); put(o); apply().then(ok); }; im.onerror = () => no(new Error('that link didn’t open as a picture')); im.src = url; }); }
  function clear() { const o = get(); keepCrop(o); Object.assign(o, { kind: '', url: '', up: false, preset: '' }); put(o); return apply(); }   // your uploads stay in recent()
  function set(k, v) { const o = get(); o[k] = v; if (k === 'crop') keepCrop(o); put(o); return apply(); }
  function preset(id) { const p = PRESETS.find(x => x[0] === id); if (!p) return apply(); const o = get(); keepCrop(o); Object.assign(o, { kind: 'color', preset: id, colors: [p[1][0], p[1][1] || '', p[1][2] || ''], style: p[2] }); put(o); return apply(); }
  function colors(cs, style) { const o = get(); keepCrop(o); Object.assign(o, { kind: 'color', preset: '', colors: cs, style: style || o.style }); put(o); return apply(); }
  const rgb = s => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(s || ''); if (m) return [+m[1], +m[2], +m[3]]; let h = /#([0-9a-f]{6})\b/i.exec(s || ''); if (!h) { const t = /#([0-9a-f]{3})\b/i.exec(s || ''); if (t) h = [0, t[1].replace(/./g, c => c + c)]; } return h ? [1, 3, 5].map(i => parseInt(h[1].slice(i - 1, i + 1), 16)) : null; };   // #fff as well as #ffffff (the light theme's cards are #fff: glass did nothing there)
  let THEMEC = null, THEMEK = '';   // the theme's own colours, read once per theme (reading them meant briefly removing ours)
  function themeCols() { const h = document.documentElement, k = h.getAttribute('data-theme') || 'dark'; if (THEMEC && THEMEK === k) return THEMEC; const st = h.style, keep = {};
    ['--bg', '--bgo', '--card', '--cardo', '--card2', '--glassb'].forEach(x => { keep[x] = st.getPropertyValue(x); st.removeProperty(x); });
    const cs = getComputedStyle(h); THEMEC = { bg: rgb(cs.getPropertyValue('--bg')), card: rgb(cs.getPropertyValue('--card')), card2: rgb(cs.getPropertyValue('--card2')) }; THEMEK = k;
    Object.keys(keep).forEach(x => { if (keep[x]) st.setProperty(x, keep[x]); }); return THEMEC; }
  const pos = c => ({ position: `${c.x}% ${c.y}%`, transform: c.z > 1.001 ? `scale(${c.z})` : '', origin: `${c.x}% ${c.y}%` });
  let busy = null, toneSrc = '', toneAvg = null;
  async function apply() { const o = get(), h = document.documentElement, st = h.style;
    let src = '';
    if (o.kind === 'pic') { src = o.url; if (o.up) { await migrate(o); src = await urlOf(o.stamp); } }
    const pnt = o.kind === 'color' ? paint(o.colors, o.style) : null, has = !!(src || (pnt && pnt.color));
    let el = document.getElementById('bgimg'); if (has && !el && document.body) { el = document.createElement('div'); el.id = 'bgimg'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
    const T = themeCols(), g = has ? Math.max(0, Math.min(100, +o.glass || 0)) / 100 : 0;
    h.classList.toggle('hasbg', has); h.classList.toggle('glass', g > 0); h.classList.toggle('bgpic', !!src);
    if (el) { const want = src ? `url("${src.replace(/"/g, '%22')}")` : pnt ? pnt.image : '';
      if (el.style.backgroundImage !== want) el.style.backgroundImage = want;   // unchanged: left alone, so nothing reloads
      el.style.backgroundColor = pnt ? pnt.color : ''; const P = src ? pos(o.crop) : { position: '', transform: '', origin: '' };
      el.style.backgroundPosition = P.position; el.style.transform = P.transform; el.style.transformOrigin = P.origin;
      el.style.filter = src && o.blur > 0 ? `blur(${Math.round(o.blur)}px)` : ''; }
    const veil = src ? .4 : .12;
    // how bright the background looks behind page titles: light text on a dark one, dark text on a light one (no outlines)
    const lumOf = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const setTone = avg => { if (!avg || !T.bg) { h.classList.remove('bgdark', 'bglight'); return; } const mix = avg.map((v, i) => v * (1 - veil) + T.bg[i] * veil), L = lumOf(mix); h.classList.toggle('bgdark', L < .3); h.classList.toggle('bglight', L >= .3); };
    if (pnt && pnt.color) { const cs = o.colors.filter(x => /^#[0-9a-f]{6}$/i.test(x || '')).map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16))), use = o.style === 'solid' ? cs.slice(0, 1) : cs; setTone([0, 1, 2].map(k => use.reduce((a, c) => a + c[k], 0) / use.length)); }
    else if (src) { if (toneSrc !== src) { toneSrc = src; const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g2 = 0, b2 = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g2 += d[i + 1]; b2 += d[i + 2]; } toneAvg = [r, g2, b2].map(v => v / (d.length / 4)); } catch (e) { toneAvg = null; } setTone(toneAvg); }; im.onerror = () => { toneAvg = null; setTone(null); }; im.src = src; } else setTone(toneAvg); }
    else setTone(null);   // colours you picked show nearly as they are; a picture gets a light veil so page text stays readable
    if (has && T.bg) { st.setProperty('--bg', `rgba(${T.bg.join(',')},${veil})`); st.setProperty('--bgo', `rgb(${T.bg.join(',')})`); } else { st.removeProperty('--bg'); st.removeProperty('--bgo'); }
    if (g && T.card) st.setProperty('--card', `rgba(${T.card.join(',')},${(1 - .66 * g).toFixed(3)})`); else st.removeProperty('--card');
    if (T.card) st.setProperty('--cardo', `rgb(${T.card.join(',')})`);   // the solid card colour, for panels that slide in or pop up
    if (g && T.card2) st.setProperty('--card2', `rgba(${T.card2.join(',')},${(1 - .55 * g).toFixed(3)})`); else st.removeProperty('--card2');
    if (g) st.setProperty('--glassb', `blur(${Math.round(10 + 18 * g)}px) saturate(${(1 + .7 * g).toFixed(2)})`); else st.removeProperty('--glassb');
  }
  // crop: pan and zoom the picture in a frame shaped like this screen
  function cropper(done) { const o = get(); if (o.kind !== 'pic') return; const c = Object.assign({}, o.crop), src = (document.getElementById('bgimg') || {}).style ? document.getElementById('bgimg').style.backgroundImage : '';
    const W = Math.min(560, innerWidth * .86), Hh = W * innerHeight / innerWidth > innerHeight * .6 ? innerHeight * .6 : W * innerHeight / innerWidth, Ww = Hh * innerWidth / innerHeight;
    const ov = document.createElement('div'); ov.className = 'bgcrop'; ov.innerHTML = `<div class="bgcp" role="dialog" aria-label="crop the background"><div class="bgct">drag to move · slide to zoom</div><div class="bgcf" style="width:${Ww}px;height:${Hh}px"><div class="bgci"></div></div>
      <input type="range" class="bgr" min="1" max="3" step="0.01" value="${c.z}" aria-label="zoom"><div class="bgcb"><button type="button" data-x="0">cancel</button><button type="button" data-x="1" class="on">done</button></div></div>`;
    document.body.appendChild(ov); const im = ov.querySelector('.bgci'), fr = ov.querySelector('.bgcf'), z = ov.querySelector('input'); im.style.backgroundImage = src;
    const draw = () => { const P = pos(c); im.style.backgroundPosition = P.position; im.style.transform = P.transform || 'none'; im.style.transformOrigin = P.origin; }; draw();
    let d = null; fr.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y }; fr.setPointerCapture(e.pointerId); });
    fr.addEventListener('pointermove', e => { if (!d) return; c.x = Math.max(0, Math.min(100, d.cx - (e.clientX - d.x) / Ww * 100 / c.z)); c.y = Math.max(0, Math.min(100, d.cy - (e.clientY - d.y) / Hh * 100 / c.z)); draw(); });
    fr.addEventListener('pointerup', () => { d = null; }); z.addEventListener('input', () => { c.z = +z.value; draw(); });
    ov.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b && e.target !== ov) return; if (b && b.dataset.x === '1') { set('crop', c).then(() => done && done()); } ov.remove(); }); }
  new MutationObserver(() => apply()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return { get, set, upload, fromUrl, clear, apply, preset, colors, cropper, recent, use, remove, presets: () => PRESETS, paint };
})();
if (document.body) Bg.apply(); else document.addEventListener('DOMContentLoaded', () => Bg.apply());

// ---------- friends, the weekly race, letters and campus news (backend Social.gs). Both apps use this; each draws its own widgets ----------
// who you are: sam by his key (+ his google email so friends can find him), everyone else by their google sign-in token, which the backend checks with google.
// privacy: the only thing about your week that leaves this device is one number, this week's completion %.
const Social = (() => {
  const API = 'https://script.google.com/macros/s/AKfycbyE5xal4egIeVobrupwSZYgtbmTQL781t3pHox0GeEMQCsSQe7T65qXm1P4pBzDonN5/exec';
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const DEMO = () => /[?&]demo/.test(location.search);
  const key = () => { try { return localStorage.getItem('wheel-key') || JSON.parse(localStorage.getItem('wheel-token') || '""') || ''; } catch (e) { return ''; } };
  const gtok = () => { const t = ls.get('wheel-gtoken', null); return t && t.token && t.exp > Date.now() + 30e3 ? t.token : ''; };
  const guser = () => ls.get('wheel-guser', null) || {};
  const auth = () => key() ? { token: key(), me: guser().email || '' } : gtok() ? { gt: gtok() } : null;
  const wkKey = (ms = Date.now()) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };   // sunday, like the week wheel
  const post = body => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify(body) }).then(r => r.json());
  let S = ls.get('wheel-social', null), N = ls.get('wheel-news', null), busy = null, nbusy = null, lastPct = ls.get('wheel-social-pct', null);
  const subs = []; const tell = () => subs.forEach(f => { try { f(); } catch (e) {} });
  // the demo's made-up friends
  const demo = () => { const now = Date.now(); return { ok: true, me: 'you', friends: [{ email: 'jordan@ncsu.edu', name: 'jordan', school: 'ncsu', state: 'ok' }, { email: 'maya.r@gmail.com', name: 'maya', school: 'unc', state: 'ok' }, { email: 'devin@ncsu.edu', name: 'devin', school: 'ncsu', state: 'in' }],
    race: [{ email: 'you', name: 'you', pct: lastPct && lastPct.wk === wkKey() ? lastPct.pct : 40, me: true }, { email: 'jordan@ncsu.edu', name: 'jordan', pct: 100, place: 1, fin: now - 5 * 3600e3 }, { email: 'maya.r@gmail.com', name: 'maya', pct: 50 }],
    letters: [{ id: 'd1', dir: 'in', with: 'maya.r@gmail.com', name: 'maya', text: 'good luck on the chem exam tomorrow!! you’ve got this', at: now - 3 * 3600e3, read: false }, { id: 'd2', dir: 'out', with: 'jordan@ncsu.edu', name: 'jordan', text: 'library at 7?', at: now - 26 * 3600e3, read: true }, { id: 'd3', dir: 'in', with: 'jordan@ncsu.edu', name: 'jordan', text: 'yes. bringing snacks', at: now - 25 * 3600e3, read: true }] }; };
  function load(force) {
    if (DEMO()) { S = S && S.demo ? S : Object.assign(demo(), { demo: true }); tell(); return Promise.resolve(S); }
    const a = auth(); if (!a) return Promise.resolve(S);
    if (busy) return busy; if (!force && S && S.t && Date.now() - S.t < 60e3) return Promise.resolve(S);
    return busy = post(Object.assign({ action: 'social', wk: wkKey() }, a)).then(j => { if (j && j.ok) { S = Object.assign(j, { t: Date.now() }); ls.set('wheel-social', S); } else if (j && j.error) S = Object.assign({}, S, { err: j.error, t: Date.now() }); tell(); return S; })
      .catch(() => S).finally(() => { busy = null; });
  }
  function act(body) { if (DEMO()) return Promise.resolve(demoAct(body)); const a = auth(); if (!a) return Promise.reject(new Error('sign in first'));
    return post(Object.assign(body, a)).then(j => { if (!j || !j.ok) throw new Error((j && j.error) || 'couldn’t reach the app'); return load(true).then(() => j); }); }
  // your profile photo: upload one (shrunk to a small square, so it travels with the race and letters), or null to go back to your google photo
  function shrink(file) { return new Promise((ok, no) => { if (!file || !/^image\//.test(file.type)) return no(new Error('that isn’t a picture')); const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const n = 160, c = document.createElement('canvas'), k = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
      x.drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, n, n); URL.revokeObjectURL(u); let q = .85, d = c.toDataURL('image/jpeg', q); while (d.length > 30000 && q > .4) d = c.toDataURL('image/jpeg', q -= .15); ok(d); };   // the middle square
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('couldn’t read that picture')); }; im.src = u; }); }
  function setPhoto(file) { return (file ? shrink(file) : Promise.resolve('')).then(p => act({ action: 'my_photo', photo: p })); }
  function myPhoto() { const me = S && S.race && S.race.find(r => r.me); return (S && S.photo) || (me && me.photo) || ''; }
  function demoAct(b) {   // the demo answers on its own, nothing leaves the page
    if (b.action === 'letter_read') S.letters.forEach(l => { if ([].concat(b.ids).includes(l.id)) l.read = true; });
    if (b.action === 'my_photo') { S.photo = b.photo; S.mine = !!b.photo; S.race.forEach(r => { if (r.me) r.photo = b.photo; }); }
    if (b.action === 'friend_ok') S.friends.forEach(f => { if (f.email === b.email) f.state = 'ok'; });
    if (b.action === 'friend_remove') S.friends = S.friends.filter(f => f.email !== b.email);
    if (b.action === 'friend_add') S.friends.push({ email: b.to, name: b.to.split('@')[0], school: /unc|gmail/.test(b.to) ? 'unc' : 'ncsu', state: 'out' });
    tell(); return { ok: true }; }
  // this week's completion: sent only when it changes (and at most every couple of minutes)
  function week(done, total) { if (!total) return; const pct = Math.round(done / total * 100), wk = wkKey();
    if (lastPct && lastPct.wk === wk && lastPct.pct === pct && Date.now() - lastPct.t < 6 * 3600e3) return;
    lastPct = { wk, pct, t: Date.now() }; ls.set('wheel-social-pct', lastPct); if (S && S.race) { const m = S.race.find(r => r.me); if (m) m.pct = pct; }
    if (DEMO() || !auth()) return; clearTimeout(week.t); week.t = setTimeout(() => post(Object.assign({ action: 'week_set', wk, pct }, auth())).catch(() => {}), 4000); }
  // campus news
  const SRC = [['technician', 'technician', 'ncsu'], ['nubian', 'the nubian message', 'ncsu'], ['wknc', 'wknc 88.1', 'ncsu'], ['ncsunews', 'nc state news', 'ncsu'], ['dth', 'the daily tar heel', 'unc'], ['thewell', 'the well', 'unc']];
  const school = () => (typeof schoolId === 'function' ? schoolId() : 'ncsu');
  const newsOn = () => { const o = ls.get('wheel-news-src', null); return o || SRC.filter(s => s[2] === school()).map(s => s[0]); };   // your school's sources until you choose
  function news(force) { if (nbusy) return nbusy; if (!force && N && Date.now() - N.t < 20 * 60e3) return Promise.resolve(N);
    return nbusy = post({ action: 'news' }).then(j => { if (j && j.ok) { N = { t: Date.now(), sources: j.sources, items: j.items }; ls.set('wheel-news', N); tell(); } return N; }).catch(() => N).finally(() => { nbusy = null; }); }
  const raceOff = () => ls.get('wheel-race-off', []);
  let timer = null; function start() { if (timer) return; load(); news(); timer = setInterval(() => { if (document.visibilityState === 'visible') { load(); news(); } }, 90e3); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); }); }
  return {
    start, load, news, week, wkKey, on: f => subs.push(f), data: () => S, newsData: () => N, ready: () => !!auth() || DEMO(), sources: () => SRC,
    newsText: link => DEMO() ? Promise.resolve({ ok: true, paras: [] }) : post({ action: 'news_text', link }), newsOn, setNews: ids => { ls.set('wheel-news-src', ids); tell(); }, raceOff, setRace: (email, on) => { const o = raceOff().filter(e => e !== email); if (!on) o.push(email); ls.set('wheel-race-off', o); tell(); },
    add: to => act({ action: 'friend_add', to: String(to || '').trim().toLowerCase() }), accept: email => act({ action: 'friend_ok', email }), remove: email => act({ action: 'friend_remove', email }),
    read: ids => { (S && S.letters || []).forEach(l => { if (ids.includes(l.id)) l.read = true; }); tell(); return act({ action: 'letter_read', ids }).catch(() => {}); },
    seen: () => ls.get('wheel-letters-seen', null), setSeen: ids => ls.set('wheel-letters-seen', ids),
    raw: body => { if (DEMO()) return Promise.resolve({ ok: true, demo: true }); const a = auth(); if (!a) return Promise.reject(new Error('sign in first')); return post(Object.assign(body, a)).then(j => { if (!j || !j.ok) throw new Error((j && j.error) || 'couldn’t reach the app'); return j; }); },   // the pad talks for itself
    demo: DEMO, friends: () => ((S && S.friends) || []).filter(f => f.state === 'ok'),
    setPhoto, myPhoto, mine: () => !!(S && S.mine),   // your own profile photo (upload, or back to google)
  };
})();
// the crop window and the background sliders look the same in both apps
(() => { const css = `
.bgcrop { position: fixed; inset: 0; z-index: 400; background: rgba(0,0,0,.45); display: grid; place-items: center; }
.bgcp { background: var(--bgo, var(--card, #fff)); color: var(--text, #000); border-radius: 18px; padding: 18px; display: grid; gap: 14px; justify-items: center; box-shadow: 0 20px 60px rgba(0,0,0,.3); }
.bgct { font-size: 13px; color: var(--sub, #666); } .bgcf { position: relative; overflow: hidden; border-radius: 12px; cursor: grab; touch-action: none; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.15); } .bgcf:active { cursor: grabbing; }
.bgci { position: absolute; inset: 0; background-size: cover; background-repeat: no-repeat; pointer-events: none; }
.bgcb { display: flex; gap: 10px; justify-self: end; } .bgcb button { border: 0; border-radius: 10px; padding: 8px 14px; font: inherit; font-weight: 600; background: var(--fill, #eee); color: inherit; cursor: pointer; } .bgcb button.on { background: var(--tint, #2F6B4A); color: #fff; }
input.bgr { -webkit-appearance: none; appearance: none; width: 220px; height: 22px; background: transparent; cursor: pointer; }
input.bgr::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(to right, var(--tint, #2F6B4A) var(--p, 0%), var(--track, #ddd) var(--p, 0%)); }
input.bgr::-moz-range-track { height: 6px; border-radius: 3px; background: var(--track, #ddd); } input.bgr::-moz-range-progress { height: 6px; border-radius: 3px; background: var(--tint, #2F6B4A); }
input.bgr::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; margin-top: -8px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.3), 0 0 0 .5px rgba(0,0,0,.08); }
input.bgr::-moz-range-thumb { width: 22px; height: 22px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.3); }
input.bgr:disabled { opacity: .4; cursor: default; }
.bgsw { display: flex; flex-wrap: wrap; gap: 8px; } .bgsw button { width: 30px; height: 30px; border-radius: 50%; border: 0; padding: 0; cursor: pointer; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.18); }
.bgsw button.on { box-shadow: 0 0 0 2px var(--card, #fff), 0 0 0 4px var(--tint, #2F6B4A); }
html.hasbg .side { background: color-mix(in srgb, var(--bgo) 38%, transparent); -webkit-backdrop-filter: blur(22px) saturate(1.2); backdrop-filter: blur(22px) saturate(1.2); }
html.hasbg.bgdark { --ptext: #F7F6F2; --psub: rgba(247,246,242,.8); }
html.hasbg.bgdark .side { background: rgba(0,0,0,.2); } html.hasbg.bgdark .side :is(.brand, .nav:not(.on)) { color: var(--ptext); } html.hasbg.bgdark .side .nav:not(.on) svg { color: var(--psub); }
html.hasbg :is(.head, .stick) .btn:not(.tint) { background: var(--cardo, var(--card)); } html.hasbg.bglight { --ptext: #1C2B2D; --psub: rgba(28,43,45,.72); }`;
  const add = () => { if (document.getElementById('bgcss')) return; const s = document.createElement('style'); s.id = 'bgcss'; s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
  // a range shows its filled part with --p
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('bgr')) { const t = e.target; t.style.setProperty('--p', ((t.value - t.min) / (t.max - t.min) * 100) + '%'); } }, true); })();

// ---------- the weekly race, drawn three ways (track, podium, mountain), for every widget size, in both apps ----------
// R: people in race order ({ name, photo, pct, me, place }). Positions are percentages, so the drawing fills whatever box it's in.
const RaceArt = (() => {
  const esc2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const PAL = ['#4F7F86', '#8C5A7A', '#6A5A8C', '#A0627A', '#5E7A56', '#4A7480', '#9A6A3C'];
  const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
  const av = (r, cls = '') => `<span class="rav${r.me ? ' me' : ''}${cls ? ' ' + cls : ''}" title="${esc2(r.name)}${r.pct == null ? '' : ' · ' + r.pct + '%'}" style="--c:${hue(r.email || r.name)}">${r.photo ? `<img src="${esc2(r.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<b>${esc2((r.name || '?')[0].toUpperCase())}</b></span>`;
  const MED = ['', '#C9A34A', '#A3A6A8', '#B57A4F'];
  const badge = r => r.place && r.place <= 3 ? `<i class="rmed" style="background:${MED[r.place]}">${r.place}</i>` : '';
  function track(R, size) { const lanes = R.slice(0, size === 'B' ? 6 : 3);   // one lane each; finishers stand past the line
    return `<div class="rart rtrack s${size}">${lanes.map((r, i) => `<div class="rlane" style="top:${(i + .5) / lanes.length * 100}%"><span class="rpos" style="left:${r.place ? 'calc(100% - var(--rs) / 2 - 8px)' : `calc(var(--rs) / 2 + 8px + ${((r.pct || 0) * .72).toFixed(1)}%)`}">${av(r)}${badge(r)}</span></div>`).join('')}<i class="rfin"></i></div>`; }
  function podium(R, size) { const fin = R.filter(r => r.place).sort((a, b) => a.place - b.place).slice(0, 3), rest = R.filter(r => !fin.includes(r)).slice(0, size === 'B' ? 4 : size === 'M' ? 2 : 0);
    const step = p => { const r = fin.find(x => x.place === p); return `<div class="rstep p${p}"><span class="rtop">${r ? av(r) : '<span class="rav rnone"></span>'}</span><div class="rblock" style="background:${MED[p]}"><b>${p}</b></div></div>`; };
    return `<div class="rart rpod s${size}"><div class="rsteps">${step(2)}${step(1)}${step(3)}</div>${rest.length ? `<div class="rbars">${rest.map(r => `<div class="rbar"><i style="height:${Math.max(4, r.pct || 0)}%"></i>${av(r)}</div>`).join('')}</div>` : ''}</div>`; }
  // the hill: a path from bottom left to the summit at 74% across; everyone sits on it by their %
  const HILL = [[0, 92], [16, 87], [30, 73], [44, 61], [58, 42], [74, 24]];
  const on = t => { t = Math.max(0, Math.min(1, t)); const f = t * (HILL.length - 1), k = Math.min(HILL.length - 2, Math.floor(f)), u = f - k; return [HILL[k][0] + (HILL[k + 1][0] - HILL[k][0]) * u, HILL[k][1] + (HILL[k + 1][1] - HILL[k][1]) * u]; };
  function mountain(R, size) { const first = R.find(r => r.place === 1), people = R.slice(0, size === 'S' ? 4 : size === 'M' ? 5 : 7);
    const pts = HILL.map(p => p.join(',')).join(' ');
    return `<div class="rart rmtn s${size}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100 L0 92 L16 87 L30 73 L44 61 L58 42 L74 24 L86 40 L100 58 L100 100 Z" class="rhill"/><path d="M66 33 L74 24 L80 32 L76 31 L72 35 Z" class="rsnow"/><polyline points="${pts}" class="rpath"/></svg>
      ${first ? `<span class="rflag" style="left:74%;top:24%;--c:${hue(first.email || first.name)}"></span>` : ''}${people.map(r => { let [x, y] = on(r.place ? 1 : (r.pct || 0) / 100); if (r.place > 1) { const k = r.place - 1, side = k % 2 ? 1 : -1, step = Math.ceil(k / 2); x += side * step * (size === 'S' ? 13 : 9); y += step * (side > 0 ? 14 : 12); } return `<span class="rpos" style="left:calc(var(--rs) / 2 + 6px + (100% - var(--rs) - 12px) * ${(x / 100).toFixed(3)});top:calc(var(--rs) * .82 + 4px + (100% - var(--rs) - 8px) * ${(y / 100).toFixed(3)})">${av(r)}${badge(r)}</span>`; }).join('')}</div>`; }   // whole avatars stay inside the card, a little in from its edges   // later finishers gather just below the summit, either side
  const css = `
.rart { position: relative; width: 100%; flex: 1; min-height: 0; }
.rav { --sz: 26px; position: relative; display: inline-grid; place-items: center; width: var(--sz); height: var(--sz); border-radius: 50%; background: var(--c); color: #fff; overflow: hidden; flex: none; box-shadow: 0 0 0 2px var(--card); }
.rav b { font: 700 calc(var(--sz) * .45)/1 -apple-system, system-ui, sans-serif; } .rav img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .rav img + b { display: none; }
.rav.rnone { max-height: var(--sz); align-self: center; } .rav.me { box-shadow: 0 0 0 2px var(--card), 0 0 0 4px var(--tint); } .rav.rnone { background: none; box-shadow: inset 0 0 0 1.5px var(--ph); }
.rmed { position: absolute; right: -5px; top: -5px; width: 15px; height: 15px; border-radius: 50%; color: #fff; font: 700 9.5px/15px -apple-system, system-ui, sans-serif; text-align: center; font-style: normal; box-shadow: 0 0 0 1.5px var(--card); }
.rpos { position: absolute; transform: translate(-50%, -50%); transition: left .7s var(--ease, ease), top .7s var(--ease, ease); }
.rtrack .rlane { position: absolute; left: 0; right: 0; height: 0; border-top: 1.5px dashed color-mix(in srgb, var(--sub) 35%, transparent); } .rtrack .rlane .rpos { top: 0; }
.rtrack .rfin { position: absolute; left: 82%; top: 4%; bottom: 4%; width: 6px; border-radius: 2px; background: repeating-conic-gradient(var(--text) 0 25%, transparent 0 50%) 0 0 / 6px 6px; opacity: .65; }
.rtrack, .rmtn { --rs: 26px; } .rtrack.sS, .rmtn.sS { --rs: 20px; } .rtrack.sB { --rs: 28px; }
.rtrack.sS .rav, .rmtn.sS .rav, .rpod.sS .rav { --sz: 20px; } .rtrack.sB .rav { --sz: 28px; }
.rpod { display: flex; align-items: flex-end; gap: 14px; } .rsteps { display: flex; align-items: flex-end; gap: 3px; height: 100%; flex: none; }
.rstep { display: flex; flex-direction: column; align-items: center; gap: 5px; width: 44px; } .rblock { width: 100%; border-radius: 7px 7px 0 0; display: flex; justify-content: center; padding-top: 4px; box-sizing: border-box; color: #fff; font: 700 13px/1 -apple-system, system-ui, sans-serif; }
.rstep.p1 .rblock { height: 46%; min-height: 34px; } .rstep.p2 .rblock { height: 32%; min-height: 24px; } .rstep.p3 .rblock { height: 22%; min-height: 16px; } .rstep { height: 100%; justify-content: flex-end; }
.rpod.sM .rstep { width: 36px; } .rpod.sS .rstep { width: 30px; } .rpod.sS { justify-content: center; }
.rbars { display: flex; align-items: flex-end; gap: 10px; height: 100%; flex: 1; justify-content: flex-start; } .rbar { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 5px; height: 100%; width: 28px; }
.rbar i { width: 10px; border-radius: 5px; background: var(--track); display: block; } .rbar .rav.me ~ i, .rbar:has(.me) i { background: var(--tint); }
.rmtn svg { position: absolute; inset: 0; width: 100%; height: 100%; } .rhill { fill: color-mix(in srgb, var(--tint) 16%, var(--card2, #ddd)); } .rsnow { fill: var(--card); opacity: .9; } .rpath { fill: none; stroke: var(--sub); stroke-opacity: .35; stroke-width: .8; stroke-dasharray: 2 2.5; vector-effect: non-scaling-stroke; }
.rflag { position: absolute; width: 2px; height: 34px; background: var(--text); transform: translate(-50%, -100%); margin-top: -14px; z-index: 0; } .rmtn .rpos { z-index: 1; } .rflag::after { content: ''; position: absolute; left: 2px; top: 0; border-left: 13px solid var(--c); border-top: 5px solid transparent; border-bottom: 5px solid transparent; }
.rmtn .rpos { transform: translate(-50%, -82%); } .rmtn .rflag ~ .rpos:first-of-type { z-index: 2; }
.rtop { display: grid; place-items: center; } .rpod.sM .rav { --sz: 22px; }
.rbars { max-height: 82%; align-self: flex-end; } .rtrack.sS .rlane { left: -4px; right: -4px; }`;
  const add = () => { if (document.getElementById('racecss')) return; const s = document.createElement('style'); s.id = 'racecss'; s.textContent = css; document.head.appendChild(s); };
  if (typeof document !== 'undefined') { if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); }
  return { av, html: (R, style, size) => style === 'podium' ? podium(R, size) : style === 'mountain' ? mountain(R, size) : track(R, size), styles: [['track', 'track'], ['podium', 'podium'], ['mountain', 'mountain']] };
})();

// ---------- the shared sketchpad: one per pair of friends. both apps put a <div class="padw" data-with="email"> where it goes and call Pad.mount() after drawing ----------
// the pad is a 1000×1000 square, shown "cover" so every widget size fills (a wide widget shows the middle band).
// marks never carry a colour: you draw in your theme's tint, they draw in its partner hue, and both follow theme changes.
const Pad = (() => {
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const P = {}, V = {};   // P: email -> { marks, v }; V: one view (canvas + tools) per place the pad is shown
  const seen = () => ls.get('wheel-pad-seen', {}); const subs = [];
  const tell = () => subs.forEach(f => { try { f(); } catch (e) {} });
  const st = em => P[em] || (P[em] = Object.assign({ marks: [], v: 0, tool: 'pen' }, ls.get('wheel-pad-' + em, {}), { busy: null }));
  const save = (em) => { const s = st(em); const keep = s.marks.filter(m => m.k !== 'i' || JSON.stringify(s.marks).length < 1.5e6); ls.set('wheel-pad-' + em, { marks: keep, v: s.v, edits: s.edits || {}, gone: s.gone || [] }); };
  // colours: "you" = the theme tint; "them" = the tint turned partway round the colour wheel, at the same strength
  function cols(el) { const cs = getComputedStyle(el || document.documentElement), t = (cs.getPropertyValue('--tint') || '#2F6B4A').trim(), txt = (cs.getPropertyValue('--text') || '#000').trim();
    const c = document.createElement('canvas').getContext('2d'); c.fillStyle = t; const hx = c.fillStyle; if (!/^#/.test(hx)) return { me: t, them: '#B5562F', ink: txt };
    let r = parseInt(hx.slice(1, 3), 16) / 255, g = parseInt(hx.slice(3, 5), 16) / 255, b = parseInt(hx.slice(5, 7), 16) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
    return { me: t, them: `hsl(${Math.round((h + 150) % 360)} ${Math.round(Math.max(s, .45) * 100)}% ${Math.round(Math.min(Math.max(l, .38), .62) * 100)}%)`, ink: txt }; }
  const imgs = {}; const img = src => { if (imgs[src]) return imgs[src]; const i = new Image(); i.onload = () => Object.keys(P).forEach(draw); i.src = src; return imgs[src] = i; };
  function geo(cv) { const W = cv.width, H = cv.height, k = Math.max(W, H) / 1000; return { k, ox: (W - 1000 * k) / 2, oy: (H - 1000 * k) / 2 }; }
  // drawn stickers (campus set): small svgs in earthy colours, drawn onto the pad like a picture
  const SG = '#2F5D45', SL = '#6E9A6B', SA = '#B9CDB0', SC = '#F4EFE3', SB = '#7A5A43', SR = '#B5562F', SK = '#24302A';
  const STICK = {
    wolf: `<path d="M22 30 L32 8 L44 28 L56 28 L68 8 L78 30 L80 58 L50 92 L20 58 Z" fill="#8A8F8C"/><path d="M36 60 L50 84 L64 60 L50 66 Z" fill="${SC}"/><circle cx="38" cy="48" r="5" fill="${SK}"/><circle cx="62" cy="48" r="5" fill="${SK}"/><path d="M45 74 h10 l-5 6 z" fill="${SK}"/><path d="M28 28 L33 14 L40 27 Z M72 28 L67 14 L60 27 Z" fill="#C9B8A6"/>`,
    ram: `<circle cx="50" cy="56" r="26" fill="${SC}" stroke="${SB}" stroke-width="3"/><path d="M36 34 C 22 14, 2 24, 8 42 C 12 56, 30 56, 28 44 C 26 36, 18 38, 18 44" fill="none" stroke="${SB}" stroke-width="8" stroke-linecap="round"/><path d="M64 34 C 78 14, 98 24, 92 42 C 88 56, 70 56, 72 44 C 74 36, 82 38, 82 44" fill="none" stroke="${SB}" stroke-width="8" stroke-linecap="round"/><circle cx="41" cy="54" r="4" fill="${SK}"/><circle cx="59" cy="54" r="4" fill="${SK}"/><ellipse cx="50" cy="70" rx="9" ry="6" fill="#E8C9B8"/>`,
    coffee: `<path d="M18 36 h52 l-6 48 a6 6 0 0 1 -6 5 h-28 a6 6 0 0 1 -6 -5 z" fill="${SC}" stroke="${SB}" stroke-width="3"/><rect x="15" y="28" width="58" height="10" rx="4" fill="${SB}"/><path d="M70 46 a12 12 0 0 1 0 24" fill="none" stroke="${SB}" stroke-width="5"/><rect x="22" y="50" width="44" height="16" fill="${SL}"/><path d="M36 22 q-6 -8 0 -14 M50 22 q-6 -8 0 -14" fill="none" stroke="${SA}" stroke-width="3" stroke-linecap="round"/>`,
    books: `<rect x="14" y="66" width="72" height="16" rx="3" fill="${SG}"/><rect x="20" y="50" width="62" height="16" rx="3" fill="${SR}"/><rect x="16" y="34" width="66" height="16" rx="3" fill="${SL}"/><rect x="24" y="18" width="54" height="16" rx="3" fill="${SB}"/><path d="M22 74 h60 M28 58 h48 M24 42 h52 M32 26 h40" stroke="${SC}" stroke-width="2" opacity=".7"/>`,
    luck: `<path d="M6 34 h88 l-8 16 l8 16 h-88 l8 -16 z" fill="${SG}"/><text x="50" y="56" text-anchor="middle" font-family="Georgia, serif" font-size="17" font-weight="700" fill="${SC}">good luck</text><path d="M50 70 l3 8 l8 1 l-6 5 l2 8 l-7 -4 l-7 4 l2 -8 l-6 -5 l8 -1 z" fill="${SL}"/>`,
    dna: `<path d="M34 8 C 74 30, 26 70, 66 92" fill="none" stroke="${SG}" stroke-width="6" stroke-linecap="round"/><path d="M66 8 C 26 30, 74 70, 34 92" fill="none" stroke="${SL}" stroke-width="6" stroke-linecap="round"/><path d="M40 20 h20 M44 36 h12 M44 64 h12 M40 80 h20 M47 50 h6" stroke="${SB}" stroke-width="4" stroke-linecap="round"/>`,
    leaf: `<path d="M50 90 C 14 70, 14 30, 50 8 C 86 30, 86 70, 50 90 Z" fill="${SL}"/><path d="M50 92 V 20 M50 40 l-14 -10 M50 56 l16 -12 M50 72 l-14 -10" stroke="${SG}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
    corn: `<path d="M50 8 C 68 20, 68 64, 50 80 C 32 64, 32 20, 50 8 Z" fill="#E7C66A"/><path d="M42 24 h16 M40 36 h20 M40 48 h20 M42 60 h16" stroke="#C9A64A" stroke-width="3"/><path d="M50 92 C 30 80, 22 60, 30 40 C 38 60, 44 70, 50 80 Z" fill="${SL}"/><path d="M50 92 C 70 80, 78 60, 70 40 C 62 60, 56 70, 50 80 Z" fill="${SG}"/>`,
    nice: `<path d="M50 6 l12 26 l28 3 l-21 19 l6 28 l-25 -14 l-25 14 l6 -28 l-21 -19 l28 -3 z" fill="${SL}" stroke="${SG}" stroke-width="3" stroke-linejoin="round"/><text x="50" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="700" fill="${SC}">nice!</text>`,
    done: `<circle cx="50" cy="50" r="40" fill="${SG}"/><path d="M30 52 l13 13 l27 -28" fill="none" stroke="${SC}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
    pencil: `<g transform="rotate(-40 50 50)"><rect x="20" y="40" width="54" height="20" fill="${SL}"/><rect x="14" y="40" width="8" height="20" fill="${SR}"/><path d="M74 40 l16 10 l-16 10 z" fill="#E8D6BE"/><path d="M84 46 l6 4 l-6 4 z" fill="${SK}"/></g>`,
    plant: `<path d="M32 62 h36 l-5 28 h-26 z" fill="${SB}"/><rect x="28" y="56" width="44" height="9" rx="3" fill="#8F6B51"/><path d="M50 56 V 30" stroke="${SG}" stroke-width="4"/><path d="M50 40 C 30 40, 24 24, 26 14 C 40 14, 50 24, 50 40 Z" fill="${SL}"/><path d="M50 34 C 70 34, 76 18, 74 8 C 60 8, 50 18, 50 34 Z" fill="${SG}"/>`,
  };
  const stickURI = k => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${STICK[k] || ''}</svg>`);
  const EMOJI = ['😂', '😭', '🥹', '😍', '😎', '🤯', '😴', '🥳', '👀', '🙏', '💪', '👏', '❤️', '💚', '🔥', '✨', '⭐', '🎉', '☕', '📚', '✏️', '🧬', '🌱', '🐺'];
  const EFONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const RAF = {}; function draw(em) { if (RAF[em]) return; RAF[em] = requestAnimationFrame(() => { RAF[em] = 0; Object.values(V).forEach(v => { if (v.em === em) drawV(v); }); }); }   // at most once a frame, however fast the pointer moves
  function drawV(v) { const em = v.em, s = st(em), cv = v.cv; if (!cv || !cv.isConnected) return; const x = cv.getContext('2d'), C = cols(cv), { k, ox, oy } = geo(cv);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, ox, oy); x.lineCap = 'round'; x.lineJoin = 'round';
    [...s.marks, ...(s.live ? [s.live] : [])].forEach(m => { const c = m.by === 'them' ? C.them : C.me;
      if (m.k === 'l') { x.globalCompositeOperation = m.e ? 'destination-out' : 'source-over'; x.strokeStyle = c; x.lineWidth = (m.e ? 44 : 9) * (m.w || 2) / 2; /* pad units: ~3px on a 300px widget */ x.beginPath(); x.moveTo(m.p[0], m.p[1]); for (let i = 2; i < m.p.length; i += 2) x.lineTo(m.p[i], m.p[i + 1]); if (m.p.length === 2) x.lineTo(m.p[0] + .1, m.p[1]); x.stroke(); x.globalCompositeOperation = 'source-over'; }
      else if (m.k === 't') { x.fillStyle = c; x.font = '600 46px -apple-system, system-ui, sans-serif'; x.textBaseline = 'top'; String(m.t).split('\n').forEach((ln, i) => x.fillText(ln, m.x, m.y + i * 56)); }
      else if (m.k === 's') { if (m.v.startsWith('st:')) {} else { x.font = `${Math.round(m.z * .86)}px ${EFONT}`; x.textBaseline = 'top'; x.fillText(m.v, m.x, m.y + m.z * .04); } }
      else if (m.k === 'i') { const i = img(m.s); if (i.complete && i.naturalWidth) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(m.x, m.y, m.w, m.h, 14) : x.rect(m.x, m.y, m.w, m.h); x.clip(); x.drawImage(i, m.x, m.y, m.w, m.h); x.restore(); } } });
    const sel = v.sel ? s.marks.find(m => m === v.sel || (m.id && m.id === v.sel.id)) : null; if (sel) { const b = box(sel); x.save(); x.setLineDash([12, 9]); x.lineWidth = 3; x.strokeStyle = C.me; x.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16); x.setLineDash([]);
      if (sizable(sel)) { x.fillStyle = C.me; x.beginPath(); x.arc(b.x + b.w + 8, b.y + b.h + 8, 24, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(b.x + b.w + 8, b.y + b.h + 8, 10, 0, 7); x.fill(); } x.restore(); } }
  const api = (b) => Social.raw(b);
  // your changes land on the pad at once and are saved together a moment after you stop (adds, moves, erases), so drawing never waits on the network
  const pending = s => s.flushing || s.marks.some(m => m.pend) || Object.keys(s.edits || {}).length || (s.gone || []).length;
  const busyHere = em => Object.values(V).some(v => v.em === em && (v.drag || v.gone)) || !!st(em).live;
  function queue(em) { const s = st(em); s.touch = Date.now(); save(em); clearTimeout(s.qt); s.qt = setTimeout(() => flush(em), 2500); }
  function flush(em) { const s = st(em); if (Social.demo()) { s.marks.forEach(m => { delete m.pend; }); s.edits = {}; s.gone = []; save(em); return; }
    if (busyHere(em) || Date.now() - (s.touch || 0) < 2000) { clearTimeout(s.qt); s.qt = setTimeout(() => flush(em), 1200); return; }
    if (s.flushing || !pending(s)) return; s.flushing = true;
    const adds = s.marks.filter(m => m.pend), eids = Object.keys(s.edits || {}).filter(id => s.marks.some(m => m.id === id && !m.pend)), gone = (s.gone || []).slice(); s.edits = {}; s.gone = [];
    const plain = m => { const o = Object.assign({}, m); ['by', 'tmp', 'at', 'id', 'pend'].forEach(k => delete o[k]); return o; };
    let p = Promise.resolve();
    if (adds.length) p = p.then(() => api({ action: 'pad_add', with: em, marks: adds.map(plain) })).then(j => { adds.forEach((m, i) => { m.id = j.ids[i]; delete m.pend; }); });
    eids.forEach(id => { p = p.then(() => { const m = s.marks.find(x => x.id === id); return m ? api({ action: 'pad_edit', with: em, id, mark: plain(m) }) : null; }); });
    if (gone.length) p = p.then(() => api({ action: 'pad_erase', with: em, ids: gone }));
    p.then(() => { s.flushing = false; s.v = 0; save(em); if (pending(s)) queue(em); else pull(em); })
      .catch(e => { s.flushing = false; eids.forEach(id => { s.edits[id] = 1; }); s.gone = gone.concat(s.gone); save(em); flash(em, 'couldn’t save: ' + (e.message || e)); }); }
  function noStickers(em) { const s = st(em), out = s.marks.filter(m => m.k === 's' && String(m.v).startsWith('st:')); if (!out.length) return; s.marks = s.marks.filter(m => !out.includes(m)); const ids = out.filter(m => !m.pend && m.id).map(m => m.id); s.gone = (s.gone || []).concat(ids); queue(em); }   // stickers were taken out (12/18)
  function pull(em, quiet) { const s = st(em); if (s.busy || Social.demo()) return s.busy || Promise.resolve();
    if (pending(s) || busyHere(em) || Date.now() - (s.touch || 0) < 3000) return Promise.resolve();
    return s.busy = api({ action: 'pad_get', with: em, since: s.v }).then(j => { if (!j.same && !pending(s) && !busyHere(em)) { s.marks = j.marks || []; s.v = j.v; save(em); noStickers(em); draw(em); tell(); } }).catch(() => {}).finally(() => { s.busy = null; }); }
  function push(em, ms) { const s = st(em); ms.forEach(m => { m.by = 'me'; m.pend = true; m.at = Date.now(); m.id = 'L' + Math.random().toString(36).slice(2, 10); s.marks.push(m); }); draw(em); markSeen(em); queue(em); }
  function flash(em, msg) { const w = (Object.values(V).find(v => v.em === em && v.wrap.isConnected) || {}).wrap; if (!w) return; let t = w.querySelector('.padmsg'); if (!t) { t = document.createElement('div'); t.className = 'padmsg'; w.appendChild(t); } t.textContent = msg; clearTimeout(t.t); t.t = setTimeout(() => t.remove(), 3500); }
  function undo(em) { const s = st(em), m = [...s.marks].reverse().find(x => x.by === 'me'); if (!m) return; s.marks = s.marks.filter(x => x !== m); draw(em); if (!m.pend && m.id) { s.gone = (s.gone || []).concat([m.id]); if (s.edits) delete s.edits[m.id]; } queue(em); }
  // the eraser: anything the pointer passes over goes, whole (a stroke, a picture, a line of text), yours or theirs
  function box(m) { if (m.k === 's') return { x: m.x, y: m.y, w: m.z, h: m.z }; if (m.k === 'i') return { x: m.x, y: m.y, w: m.w, h: m.h };
    if (m.k === 't') { const ls = String(m.t).split('\n'); return { x: m.x, y: m.y, w: Math.max(...ls.map(l => l.length)) * 26, h: ls.length * 56 }; }
    const xs = m.p.filter((_, i) => !(i % 2)), ys = m.p.filter((_, i) => i % 2), x0 = Math.min(...xs), y0 = Math.min(...ys); return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 }; }
  const sizable = m => m.k === 's' || m.k === 'i';
  const cl = n => Math.max(0, Math.min(1000, Math.round(n)));
  function moved(o, dx, dy, k) {   // a copy of mark o, moved by dx/dy, or (k) scaled from its top-left corner
    const m = Object.assign({}, o); if (k) { if (m.k === 's') m.z = Math.max(30, Math.min(700, Math.round(o.z * k))); else { const w = Math.max(40, Math.min(1000, o.w * k)), h = o.h * w / o.w; m.w = Math.round(w); m.h = Math.round(Math.min(1000, h)); } return m; }
    const b = box(o), ddx = Math.max(-b.x, Math.min(1000 - b.x - b.w, dx)), ddy = Math.max(-b.y, Math.min(1000 - b.y - b.h, dy));
    if (m.k === 'l') m.p = o.p.map((v, i) => cl(v + (i % 2 ? ddy : ddx))); else { m.x = cl(o.x + ddx); m.y = cl(o.y + ddy); } return m; }
  function editDone(em, o, m) { const s = st(em); if (!m.pend && m.id) (s.edits = s.edits || {})[m.id] = 1; queue(em); }
  function hit(m, x, y) { const r = 22;
    if (m.k === 's') return x >= m.x - r && x <= m.x + m.z + r && y >= m.y - r && y <= m.y + m.z + r;
    if (m.k === 'i') return x >= m.x - r && x <= m.x + m.w + r && y >= m.y - r && y <= m.y + m.h + r;
    if (m.k === 't') { const ls = String(m.t).split('\n'), w = Math.max(...ls.map(l => l.length)) * 26; return x >= m.x - r && x <= m.x + w + r && y >= m.y - r && y <= m.y + ls.length * 56 + r; }
    if (m.k !== 'l' || m.e) return false; const p = m.p, lim = r + 9 * (m.w || 2) / 2;
    for (let i = 0; i < p.length; i += 2) { const ax = p[i], ay = p[i + 1], bx = i + 3 < p.length ? p[i + 2] : ax, by = i + 3 < p.length ? p[i + 3] : ay, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
      if (Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) <= lim) return true; } return false; }
  function eraseAt(em, x, y, gone) { const s = st(em), out = s.marks.filter(m => hit(m, x, y)); if (!out.length) return; out.forEach(m => gone.push(m)); s.marks = s.marks.filter(m => !out.includes(m)); draw(em); }
  function eraseDone(em, gone) { if (!gone.length) return; const s = st(em), ids = gone.filter(m => !m.pend && m.id).map(m => m.id); s.gone = (s.gone || []).concat(ids); ids.forEach(id => { if (s.edits) delete s.edits[id]; }); queue(em); }
  function clear(em) { const s = st(em); s.marks = []; s.edits = {}; s.gone = []; clearTimeout(s.qt); draw(em); save(em); if (!Social.demo()) api({ action: 'pad_clear', with: em }).then(j => { s.v = j.v; }).catch(e => flash(em, e.message)); }
  function markSeen(em) { const o = seen(); o[em] = Date.now(); ls.set('wheel-pad-seen', o); }
  // a picture: shrunk to fit 360px and saved as a small jpeg (the backend keeps pictures under ~45 kB)
  function addPic(em, file) { if (!file || !/^image\//.test(file.type)) return; const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => {
    let q = .78, side = 360, out = ''; for (let n = 0; n < 6; n++) { const sc = Math.min(1, side / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * sc)); c.height = Math.max(1, Math.round(i.height * sc)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length < 44000) break; q -= .1; side -= 50; }
    if (out.length >= 45000) return flash(em, 'that picture is too big'); const ar = i.width / i.height, w = ar >= 1 ? 420 : Math.round(420 * ar), h = ar >= 1 ? Math.round(420 / ar) : 420; push(em, [{ k: 'i', s: out, x: Math.round((1000 - w) / 2), y: Math.round((1000 - h) / 2), w, h }]); }; i.src = r.result; }; r.readAsDataURL(file); }
  const IC = { pen: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
    erase: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20h12M5 15l8-8 5 5-6 6H9z"/></svg>',
    text: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 6h14M12 6v13"/></svg>',
    pic: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4 17l5-5 4 4 3-3 4 4"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4 4 0 007 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.8"/></svg>',
    sticker: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h6.5z"/><path d="M12.5 20c0-4 3.5-7.5 7.5-7.5"/></svg>',
    move: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
    clear: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>' };
  function build(em, vk, mode) { const s = st(em); if (V[vk] && V[vk].em === em) return V[vk].wrap; const v = V[vk] = { em, tool: 'pen', mode: mode || 'full' }; mode = v.mode;
    const F = (Social.friends() || []).find(f => f.email === em) || { name: em, email: em }, TT = { pen: 'pen', erase: 'eraser', stamp: 'emoji', text: 'text', pic: 'add a picture', move: 'move or resize your marks' }, btn = t => `<button data-pt="${t}" class="${v.tool === t ? 'on' : ''}" title="${TT[t]}" aria-label="${TT[t]}">${IC[t]}</button>`;
    const tools = `<div class="padbar">${['pen', 'erase', 'stamp'].map(btn).join('')}<span class="pmorebox">${['text', 'pic', 'move'].map(btn).join('')}</span><button class="pmore" data-pt="more" title="more tools" aria-label="more tools"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button><i></i><button data-pt="undo" title="undo your last mark">${IC.undo}</button><button data-pt="clear" title="clear the pad">${IC.clear}</button></div>`;
    const w = document.createElement('div'); w.className = 'padin pm-' + mode; w.innerHTML = (mode === 'full' ? `<div class="padhd"><span class="padname">${RaceArt.av(F)}<span>${esc(F.name || '')}</span></span>${tools}</div>` : '') +
      `<div class="padcv"><canvas></canvas>${mode === 'mini' ? `<button class="padexp" data-pt="expand" title="open bigger" aria-label="open bigger"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>` : ''}<div class="padpick" hidden></div></div><input type="file" accept="image/*" hidden>`;
    const bar = w.querySelector('.padbar') || w.querySelector('.padexp');
    const cv = w.querySelector('canvas'), fi = w.querySelector('input'); v.cv = cv; v.wrap = w;
    const stop = e => e.stopPropagation(); ['click', 'dblclick', 'contextmenu'].forEach(k => w.addEventListener(k, e => { if (!w.closest('.edit, .pedit')) stop(e); }));
    if (bar) bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const t = b.dataset.pt;
      if (t === 'expand') { (Pad.onExpand || (() => {}))(em); return; }   // the desktop widget opens the big pad
      if (t === 'more') { bar.classList.toggle('open'); return; }   // text, picture and move live behind …
      if (t === 'undo') return undo(em); if (t === 'pic') { return fi.click(); }
      if (t === 'clear') { if (b.classList.contains('sure')) { b.classList.remove('sure'); clear(em); } else { b.classList.add('sure'); setTimeout(() => b.classList.remove('sure'), 2500); } return; }
      v.tool = t; v.sel = null; bar.querySelectorAll('[data-pt]').forEach(x => x.classList.toggle('on', x.dataset.pt === t)); drawV(v);
      if (!['text', 'pic', 'move'].includes(t)) bar.classList.remove('open');
      if (t === 'stamp') { pick.innerHTML = EMOJI.map(e => `<button data-pv="${e}">${e}</button>`).join(''); pick.className = 'padpick stamp'; pick.hidden = false; } else pick.hidden = true; });   // the emoji panel slides down under the toolbar
    const pick = w.querySelector('.padpick');
    pick.addEventListener('click', e => { const b = e.target.closest('button'); e.stopPropagation(); if (!b) return; v.pick = b.dataset.pv; pick.hidden = true; });
    pick.addEventListener('pointerdown', e => e.stopPropagation());
    fi.addEventListener('change', () => { addPic(em, fi.files[0]); fi.value = ''; });
    const pt = e => { const r = cv.getBoundingClientRect(), d = cv.width / r.width, { k, ox, oy } = geo(cv); return [Math.max(0, Math.min(1000, Math.round(((e.clientX - r.left) * d - ox) / k))), Math.max(0, Math.min(1000, Math.round(((e.clientY - r.top) * d - oy) / k)))]; };
    cv.addEventListener('touchmove', e => { if (v.mode !== 'ro') e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerdown', e => { if (w.closest('.edit, .pedit') || e.button) return; e.stopPropagation(); e.preventDefault();
      if (v.tool === 'text') { const [x, y] = pt(e); typeAt(v, x, y, e); return; }
      if (v.mode === 'ro') return;
      if (v.tool === 'stamp') { if (!v.pick) { pick.hidden = false; return; } const [x, y] = pt(e), z = 130; push(em, [{ k: 's', v: v.pick, x: cl(Math.min(1000 - z, x - z / 2)), y: cl(Math.min(1000 - z, y - z / 2)), z }]); save(em); return; }
      if (v.tool === 'move') { const [x, y] = pt(e), mine = s.marks.filter(m => m.by === 'me' && !m.e), cur = v.sel ? mine.find(q => q === v.sel || (q.id && q.id === v.sel.id)) || null : null;
        let rz = false, m = null; if (cur && sizable(cur)) { const b = box(cur); rz = Math.hypot(x - (b.x + b.w + 8), y - (b.y + b.h + 8)) < 34; if (rz) m = cur; }
        if (!m) m = [...mine].reverse().find(q => hit(q, x, y)) || null; v.sel = m; drawV(v); if (!m) return;
        cv.setPointerCapture(e.pointerId); const b = box(m); v.drag = { m, o: Object.assign({}, m, m.p ? { p: m.p.slice() } : {}), x, y, rz, d0: Math.max(1, b.w) }; return; }
      if (v.mode === 'mini') v.tool = 'pen';
      cv.setPointerCapture(e.pointerId); if (v.tool === 'erase') { v.gone = []; const [x, y] = pt(e); eraseAt(em, x, y, v.gone); return; } s.live = { k: 'l', p: pt(e), w: 2, by: 'me' }; draw(em); });
    cv.addEventListener('pointermove', e => { if (v.drag) { e.stopPropagation(); const D = v.drag, [x, y] = pt(e), i = s.marks.indexOf(D.m); if (i < 0) { v.drag = null; return; }
        const n = D.rz ? moved(D.o, 0, 0, Math.max(.2, (D.d0 + (x - D.x)) / D.d0)) : moved(D.o, x - D.x, y - D.y); n.id = D.o.id; n.by = 'me'; if (D.o.pend) n.pend = true; s.marks[i] = n; D.m = n; v.sel = n; draw(em); return; }
      if (v.gone) { e.stopPropagation(); const [x, y] = pt(e); eraseAt(em, x, y, v.gone); return; } if (!s.live) return; e.stopPropagation(); const [x, y] = pt(e), p = s.live.p; if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 4) return; if (p.length < 2400) p.push(x, y); draw(em); });
    const end = () => { if (v.drag) { const D = v.drag; v.drag = null; if (D.m !== D.o && JSON.stringify(D.m) !== JSON.stringify(D.o)) editDone(em, D.o, D.m); return; } if (v.gone) { const g = v.gone; v.gone = null; eraseDone(em, g); return; } if (!s.live) return; const m = s.live; s.live = null; if (m.p.length > 1200) m.p.length = 1200; push(em, [m]); save(em); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    return w; }
  function typeAt(v, x, y, e) { const em = v.em, w = v.wrap, wr = w.getBoundingClientRect();
    const t = document.createElement('input'); t.className = 'padtx'; t.maxLength = 140; t.placeholder = 'type, then return'; t.style.left = (e.clientX - wr.left) + 'px'; t.style.top = (e.clientY - wr.top) + 'px'; w.appendChild(t); t.focus();
    let done = false; const fin = ok => { if (done) return; done = true; const v = t.value.trim(); t.remove(); if (ok && v) push(em, [{ k: 't', t: v, x: Math.min(x, 940), y: Math.min(y, 950) }]); save(em); };
    t.addEventListener('keydown', k => { k.stopPropagation(); if (k.key === 'Enter') fin(true); if (k.key === 'Escape') fin(false); }); t.addEventListener('blur', () => fin(true)); ['pointerdown', 'click'].forEach(k => t.addEventListener(k, ev => ev.stopPropagation())); }
  function size(v) { const cv = v.cv; if (!cv || !cv.isConnected) return; const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, W = Math.round(r.width * d), H = Math.round(r.height * d); if (W && H && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; } if (r.width) v.wrap.classList.toggle('narrow', v.mode !== 'full' && r.width < 330); drawV(v); }
  // demo: maya has already doodled
  function demoSeed(em) { const s = st(em); if (s.seeded) return; s.seeded = true; if (s.marks.length) return; const wave = []; for (let i = 0; i <= 40; i++) wave.push(120 + i * 16, 640 + Math.round(Math.sin(i / 4) * 40));
    s.marks = [{ k: 't', t: 'chem exam: survived', x: 140, y: 250, by: 'them' }, { k: 'l', p: wave, w: 2, by: 'them' }, { k: 'l', p: [700, 380, 760, 330, 820, 380, 760, 450, 700, 380], w: 2, by: 'me' }]; }
  let poll = null; function mount(root) { const els = [...(root || document).querySelectorAll('.padw[data-with]')], live = new Set();
    els.forEach((el, n) => { const em = el.dataset.with; if (!em) return; live.add(em); if (Social.demo()) demoSeed(em); const vk = el.dataset.key || em + '#' + n, w = build(em, vk, el.dataset.mode); if (w.parentNode !== el) el.appendChild(w); size(V[vk]); noStickers(em); if (pending(st(em)) && !st(em).qt) queue(em);
      if (el.offsetParent) markSeen(em); });
    if (!poll && live.size) poll = setInterval(() => { if (document.visibilityState !== 'visible') return; document.querySelectorAll('.padw[data-with]').forEach(el => { if (el.offsetParent) pull(el.dataset.with); }); }, 7000);   // quick while a pad is on screen
    live.forEach(em => pull(em)); }
  // has a friend drawn something you haven't seen?
  const fresh = em => { const S = Social.data(), p = S && S.pads && S.pads[em]; return !!(p && p.by === 'them' && p.at > (seen()[em] || 0)); };
  const css = `
.padcard { display: flex !important; flex-direction: column; } .padcard .padwho { flex: none; } .padcard.wsm .padw { margin: -4px; } .padw { position: relative; flex: 1; margin-top: 8px; min-height: 0; border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--text) 6%, transparent); }
.padin { position: absolute; inset: 0; display: flex; flex-direction: column; } .padcv { position: relative; flex: 1; min-height: 0; }
.padhd { display: flex; align-items: center; gap: 8px; padding: 8px 8px 6px 12px; flex: none; } .padname { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; font-weight: 600; } .padname > span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .padname .rav { --sz: 26px; position: relative; inset: auto; transform: none; flex: none; }
.pm-full .padbar button { display: grid !important; } .pm-full .padbar .pmorebox > button { display: none !important; } .pm-full .padbar.open .pmorebox > button { display: grid !important; } .pm-full .padbar { position: static; opacity: 1 !important; box-shadow: none; background: var(--fill, rgba(0,0,0,.05)); } .pmorebox { display: none; } .padbar.open .pmorebox { display: contents; } .padbar.open .pmore { background: var(--fill, rgba(0,0,0,.06)); }
.padexp { position: absolute; top: 6px; right: 6px; width: 28px; height: 28px; border: 0; border-radius: 9px; display: grid; place-items: center; background: var(--card, #fff); color: var(--sub); box-shadow: 0 1px 4px rgba(0,0,0,.12); cursor: pointer; } .padexp:hover { color: var(--text); }
.pm-full.padin { position: relative; inset: auto; } .pm-full .padcv { flex: none; aspect-ratio: 1; }   /* the big pad: name and tools on top, a square drawing under them */
.pm-ro canvas { pointer-events: none; } .pm-full .padpick { top: 0; bottom: auto; max-height: 60%; } .padin canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.padbar { position: absolute; right: 6px; bottom: 6px; display: flex; gap: 2px; align-items: center; padding: 3px; border-radius: 11px; background: var(--card, #fff); box-shadow: 0 1px 4px rgba(0,0,0,.12); opacity: .0; transition: opacity .2s; }
.padw:hover .padbar, .padw:focus-within .padbar, .padbar:has(.sure), html.touch .padbar { opacity: 1; } @media (hover: none) { .padbar { opacity: 1; } }
.padw .padbar button { width: 26px !important; height: 26px !important; min-width: 0 !important; min-height: 0 !important; margin: 0 !important; display: grid; place-items: center; border: 0; border-radius: 8px; background: none; color: var(--sub); cursor: pointer; padding: 0 !important; box-shadow: none !important; font-size: 0; } .padbar button:hover { color: var(--text); }
.padbar button.on { background: var(--fill, rgba(0,0,0,.06)); color: var(--tint); } .padbar button.sure { background: #C2463C; color: #fff; } .padbar i { width: 1px; height: 16px; background: var(--sep); margin: 0 3px; }
.padpick { position: absolute; left: 6px; right: 6px; bottom: 42px; max-height: calc(100% - 52px); overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(34px, 1fr)); gap: 2px; padding: 6px; border-radius: 12px; background: color-mix(in srgb, var(--card, #fff) 82%, transparent); backdrop-filter: blur(14px) saturate(1.4); -webkit-backdrop-filter: blur(14px) saturate(1.4); box-shadow: 0 2px 10px rgba(0,0,0,.14); z-index: 2; }
.padpick[hidden] { display: none; } .padpick button { height: 34px; border: 0; border-radius: 8px; background: none; cursor: pointer; padding: 2px; font: 20px/1 "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif; display: grid; place-items: center; } .padpick button:hover { background: var(--fill, rgba(0,0,0,.06)); } .padpick.sticker { grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); } .padpick.sticker button { height: 44px; } .padpick img { width: 100%; height: 100%; object-fit: contain; }
.edit .padbar, .pedit .padbar { display: none; } .edit .padin canvas, .pedit .padin canvas { cursor: inherit; pointer-events: none; }
.padtx { position: absolute; transform: translateY(-50%); font: 600 16px -apple-system, system-ui, sans-serif; border: 0; border-bottom: 1.5px solid var(--tint); background: var(--card); color: var(--text); padding: 2px 4px; outline: none; width: 150px; border-radius: 4px 4px 0 0; }
.padmsg { position: absolute; left: 8px; right: 8px; top: 8px; font-size: 12px; background: var(--card); color: var(--text); border-radius: 8px; padding: 5px 8px; box-shadow: 0 1px 4px rgba(0,0,0,.12); }
.padwho { display: flex; align-items: center; gap: 6px; } .padwho .rav { --sz: 18px; } .padkey { display: flex; gap: 10px; font-size: 11.5px; color: var(--sub); margin-left: auto; } .padkey i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; vertical-align: 0; }
.pmore { display: none !important; } @media (hover: none) { .padw .padin:not(.pm-full) .padbar:not(.open) button:not(.on):not(.pmore) { display: none; } .padin:not(.pm-full) .padbar:not(.open) i { display: none; } .padin:not(.pm-full) .padbar:not(.open) .pmore { display: grid !important; } } .wsm .padbar:not(.open) button:not(.on):not(.pmore), .narrow .padbar:not(.open) button:not(.on):not(.pmore) { display: none; } .wsm .padbar:not(.open) i, .narrow .padbar:not(.open) i { display: none; } .wsm .padbar:not(.open) .pmore, .narrow .padbar:not(.open) .pmore { display: grid !important; } .narrow .padbar.open i { display: none; } .padbar.open { flex-wrap: wrap; justify-content: flex-end; max-width: calc(100% - 12px); }`;
  const add = () => { if (document.getElementById('padcss')) return; const s = document.createElement('style'); s.id = 'padcss'; s.textContent = css; document.head.appendChild(s); };
  if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
  window.addEventListener('resize', () => Object.values(V).forEach(size));
  return { mount, fresh, cols, on: f => subs.push(f), markSeen, redraw: () => Object.keys(P).forEach(draw) };
})();

// ---------- the attendance widget: one chip per course with its absence count; a tap logs today. both apps draw it with this ----------
const AttW = (() => {
  const css = `
.attw { display: flex; flex-wrap: wrap; gap: 6px; align-content: flex-start; }
.attc { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 5px 0 10px; border-radius: 15px; border: 0; background: color-mix(in srgb, var(--c) 13%, var(--card2, #eee)); color: var(--ci, var(--text)); font: 600 12.5px/1 -apple-system, system-ui, sans-serif; cursor: pointer; transition: transform .15s; }
.attc:active { transform: scale(.94); } .attc b { min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; border-radius: 10px; background: var(--card, #fff); color: var(--text); font-size: 11.5px; display: grid; place-items: center; font-variant-numeric: tabular-nums; }
.attc.attd b { background: var(--c); color: #fff; } .attc.attp b { animation: attpop .45s var(--ease, ease); } @keyframes attpop { 40% { transform: scale(1.35); } }
.attw.sS { gap: 5px; } .attw.sS .attc { height: 26px; font-size: 11.5px; padding: 0 4px 0 8px; gap: 4px; } .attw.sS .attc b { min-width: 18px; height: 18px; }`;
  const add = () => { if (document.getElementById('attwcss')) return; const e = document.createElement('style'); e.id = 'attwcss'; e.textContent = css; document.head.appendChild(e); };
  if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
  const day = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // list: [{ code, label, n, today, color, ink }]
  return { html: (L, s, attr) => `<div class="attw s${s}">${L.map(x => `<button tabindex="-1" class="attc${x.today ? ' attd' : ''}" ${attr}="${String(x.code).replace(/"/g, '&quot;')}" style="--c:${x.color};--ci:${x.ink}" title="${x.today ? 'absent today · tap to take it back' : 'tap to log an absence today'}">${x.label}<b>${x.n}</b></button>`).join('')}</div>`, day };
})();

// ---------- a background from google drive: google's own file picker. it only ever sees the one picture you pick (drive.file) ----------
// KEY is a browser key locked to this site and to the picker api; APP is the google cloud project's number. both are public by design (set up with sam, 12/17)
const DrivePick = (() => {
  const KEY = '', APP = '';
  const ready = () => !!(KEY && APP && window.Cloud && Cloud.configured());
  let gapiP = null; const loadApi = () => gapiP || (gapiP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://apis.google.com/js/api.js'; s.onload = () => gapi.load('picker', { callback: ok, onerror: no }); s.onerror = () => { gapiP = null; no(new Error('couldn’t reach google drive')); }; document.head.appendChild(s); }));
  // pick → the picture as a File, ready for Bg.upload. no permission yet: off to google to ask, and back here to pick (the "after" flag)
  function pick() { return new Promise((ok, no) => {
    if (!ready()) return no(new Error('google drive isn’t set up yet'));
    const tk = Cloud.has('file') ? Cloud.token() : ''; if (!tk) { try { localStorage.setItem('wheel-bgdrive', '1'); } catch (e) {} Cloud.grant('file', 'bgdrive'); return; }
    loadApi().then(() => { const P = google.picker, view = new P.DocsView(P.ViewId.DOCS_IMAGES).setIncludeFolders(true).setMode(P.DocsViewMode.GRID);
      new P.PickerBuilder().addView(view).setOAuthToken(tk).setDeveloperKey(KEY).setAppId(APP).setTitle('choose a background').setCallback(d => {
        if (d.action === P.Action.CANCEL) return no(null); if (d.action !== P.Action.PICKED) return; const f = d.docs && d.docs[0]; if (!f) return no(null);
        fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(f.id) + '?alt=media', { headers: { Authorization: 'Bearer ' + tk } }).then(r => { if (!r.ok) throw new Error('google drive said ' + r.status); return r.blob(); })
          .then(b => ok(new File([b], f.name || 'background', { type: b.type || f.mimeType || 'image/jpeg' }))).catch(no); }).build().setVisible(true); }).catch(no); }); }
  // back from google with the permission: pick straight away
  const resume = () => { let w = null; try { w = localStorage.getItem('wheel-bgdrive'); } catch (e) {} if (!w || !ready() || !Cloud.has('file')) return false; try { localStorage.removeItem('wheel-bgdrive'); } catch (e) {} return true; };
  return { ready, pick, resume, owner: () => !KEY };
})();
