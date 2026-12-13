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
  for (let t = 0; t <= 1.0001 && ratio(out, bg) < 5; t += .05) out = base.map((v, i) => Math.round(v + (to[i] - v) * t));
  return (INK[key] = `rgb(${out.join(',')})`);
}

// ---------- moodle ----------
const mdSt = k => (MD && MD.state && MD.state[k]) || {};
const mdNums = s => (String(s || '').match(/\d+/g) || []).map(Number);
const mdPct = it => it.pct != null ? it.pct : it.grade != null && it.max ? it.grade / it.max * 100 : null;
function mdLinked() { const s = new Set(); Object.entries((MD && MD.state) || {}).forEach(([k, v]) => { if (k.startsWith('i:') && v && v.link) s.add(v.link.c + '|' + v.link.n); }); return s; }
function mdQueue() {
  const d = mdData(); if (!d) return [];
  const grades = [], fresh = [], taken = mdLinked();
  d.items.forEach(it => { if (!mdCourseOk(it.code)) return; const st = mdSt('i:' + it.key); if (st.arch) return;
    const row = st.link ? findRow(st.link) : null;
    if (!row) fresh.push({ it, st, kind: 'new', guess: mdGuess(it, taken) });
    else if (it.grade != null && st.seen !== it.grade && !mdSame(row, it)) grades.push({ it, st, kind: 'grade', row }); });
  grades.sort((x, y) => (y.it.gtime || 0) - (x.it.gtime || 0));
  fresh.sort((x, y) => (y.it.gtime || y.it.due || 0) - (x.it.gtime || x.it.due || 0));
  return grades.concat(fresh);
}
