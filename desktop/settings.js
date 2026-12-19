'use strict';
// ---------- settings ----------
// settings: laid out like mac system settings: a section list on the left, one section at a time on the right
const SI = {   // section icons, same line style as the rest
  friends: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.2c2.6.1 4.1 1.6 4.5 4.3"/>',
  appearance: '<path d="M12 3a9 9 0 1 0 0 18z" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
  motion: '<path d="M4 12c2.5-5 5.5-5 8 0s5.5 5 8 0"/><path d="M4 18h4M16 6h4"/>',
  widgets: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  courses: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
  feedback: '<path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
  shortcuts: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h1M11 11h1M15 11h1M8 15h8"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  semesters: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  moodle: '<path d="M4 13.5L6.6 6h10.8l2.6 7.5V18H4z"/><path d="M4 13.5h4.6l1.2 2.2h4.4l1.2-2.2H20"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  account: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/>'
};
const SECS = [['account', 'account', '#a9cfe8'], ['friends', 'friends', '#fbe0a3'], ['appearance', 'appearance', '#c2c7f8'], ['widgets', 'widgets', '#91e3d6'],
  ['semesters', 'semesters', '#bfe6ef'], ['moodle', 'integrations', '#e2d5f8'], ['courses', 'courses', '#b2e2b6'], ['feedback', 'feedback', '#f6b8c9'], ['about', 'about', '#e4b39b']];   // same order as the phone   // course colors, toned per theme like the courses are
const themed = c => (TMAP[THEME] && TMAP[THEME][c]) || c;
const inkOn = c => { const n = parseInt(c.slice(1), 16), l = (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; return l > .62 ? 'rgba(0,0,0,.72)' : '#fff'; };
const sicon = (k, sz) => `<svg viewBox="0 0 24 24" width="${sz || 15}" height="${sz || 15}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SI[k]}</svg>`;
// every tile has a white icon: a colour too light for that is deepened just enough (same hue)
const deepen = c => { let n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; for (let i = 0; i < 12 && (.299 * r + .587 * g + .114 * b) / 255 > .62; i++) { r *= .9; g *= .9; b *= .9; } return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };
const stile = k => { const x = SECS.find(y => y[0] === k), c = deepen(themed(x ? x[2] : '#A6A6B1')); return `<span class="stile" style="background:${c};color:#fff">${sicon(k)}</span>`; };
let RCSEL = null, FIN = null;   // FIN: the finish-semester page while it's open   // the semester shown in the report card (null = the open one)
let SSEC = store.get('desk-setsec', 'appearance'), SQ = '', MOX = false, REPORT = null, NEWT = null, NEWC = null;   // NEWC: the new-course steps while they're open   // NEWT: the new-semester form while it's open
if (SSEC === 'motion') SSEC = 'appearance'; if (SSEC === 'shortcuts') SSEC = 'about'; if (!SECS.some(x => x[0] === SSEC)) SSEC = 'appearance';
// accent: the tint color, on top of whichever theme is on
const ACCENTS = [['#3B82F6', 'blue'], ['#3FA66B', 'green'], ['#E08A3C', 'orange'], ['#D2587E', 'pink'], ['#8B6FD6', 'purple']];
let ACC = store.get('desk-accent', '');
function applyAccent() { const h = document.documentElement; if (ACC) h.style.setProperty('--tint', ACC); else h.style.removeProperty('--tint'); h.classList.toggle('hasacc', !!ACC); if (typeof brandColor === 'function') brandColor(); }
// the gpa chart's first line takes the accent, unless it would look like one of the other two lines
function chartCols(C) { if (!ACC) return C; const hue = x => { const [r, g, b] = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -99; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
  const near = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d) < 35; }; return near(ACC, C[1]) || near(ACC, C[2]) ? C : [ACC, C[1], C[2]]; }
applyAccent();
const THEMES = [['light', 'light', '#F2F2F7', '#fff', '#007AFF'], ['default', 'dark', '#000', '#1C1C1E', '#0A84FF'], ['elegant', 'elegant', '#E5E3DF', '#F4F3F0', '#2F6B4A'], ['moody', 'moody', '#111', '#1B1B1B', '#9DB27F']];
const semLabel = () => { const t = termNow(); if (t) return t.name; return semLabel0(); };
const semLabel0 = () => { const d = new Date(SEM_START + 3 * 864e5), m = d.getMonth(); return (m >= 7 ? 'fall' : m <= 4 ? 'spring' : 'summer') + ' ' + d.getFullYear(); };
const isMac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const kb = (...k) => k.map(x => `<kbd>${x === 'mod' ? (isMac ? '⌘' : 'ctrl') : x === 'shift' ? (isMac ? '⇧' : 'shift') : x}</kbd>`).join('');
const SHORTCUTS = [['anywhere', [[kb('1'), '–', kb('5')], 'switch pages'], [[kb('n'), ' or ', kb('enter')], 'new assignment'], [[kb('/')], 'search the sheet'],
    [[kb('mod', 'z')], 'undo'], [[kb('mod', 'shift', 'z')], 'redo'], [[kb('esc')], 'close or cancel']],
  ['dashboard', [[kb('←'), kb('→')], 'previous or next week'], [[kb('e')], 'arrange widgets'], [['hold a widget'], 'arrange widgets'], [['right-click a day'], 'add an assignment that day']],
  ['sheet', [[kb('↑'), kb('↓'), kb('←'), kb('→')], 'move between cells'], [[kb('tab'), ' ', kb('shift', 'tab')], 'next or previous cell'], [[kb('enter')], 'edit, then move down'],
    [[kb('F2')], 'edit inside a cell'], [[kb('esc')], 'put back what was there'], [[kb('mod', 'c'), kb('mod', 'v')], 'copy and paste cells']]];
// one flat list of every setting, for search
function settingsIndex() {
  const out = [['moodle', 'moodle key'], ['moodle', 'forums'], ['moodle', 'archived'], ['appearance', 'theme'], ['appearance', 'accent color'], ['appearance', 'sidebar'], ['account', 'account'], ['account', 'export'], ['account', 'invite a friend'], ['account', 'another device'], ['appearance', 'lamp'], ...(isOwner() ? [['appearance', 'google sheets tab icon']] : []), ['motion', 'motion'], ['motion', 'all motion']].concat(MOTION_LIST.map(([, l]) => ['motion', l]),
    [['widgets', 'greeting'], ['widgets', 'calendars'], ['widgets', 'countdown'], ['widgets', 'layout'], ['widgets', 'weather'], ['widgets', 'forums'], ['feedback', 'notes'], ['semesters', 'semesters'], ['semesters', 'new semester'], ['semesters', 'report card'], ['about', 'what’s new'], ['about', 'build'], ['about', 'privacy'], ['about', 'source'], ['about', 'last synced'], ['about', 'connection key']],
    ((data && data.setup) || []).map(x => ['courses', spaceCode(x.code) + ' ' + (x.cfg ? x.cfg.name : '')]),
    SHORTCUTS.flatMap(([, ...rows]) => rows.map(r => ['shortcuts', r[1]])));
  return out;
}
function setSearchHtml() {
  const q = SQ.trim().toLowerCase(), secName = k => SECS.find(x => x[0] === k)[1];
  const hits = settingsIndex().filter(([k, l]) => l.toLowerCase().includes(q) || secName(k).includes(q));
  return `<h2 class="sxh">results</h2>` + (hits.length ? `<div class="card sgrp">${hits.slice(0, 30).map(([k, l]) => `<button class="row prow" data-act="setsec" data-s="${k}">${stile(k)}<span class="grow">${esc(l)}</span><span class="muted">${secName(k)}</span><span class="chev">${IC.r}</span></button>`).join('')}</div>` : '<div class="muted sxnone">no results</div>');
}
function setPaneHtml() {
  if (SQ.trim()) return setSearchHtml();
  const grp = (label, inner) => `${label ? `<div class="sgl">${label}</div>` : ''}<div class="card sgrp">${inner}</div>`;
  const sw = (attr, on) => `<label class="sw"><input type="checkbox" ${attr}${on ? ' checked' : ''}><i></i></label>`;
  const cols = (...c) => `<div class="scols">${c.filter(Boolean).map(x => `<div class="scol">${x}</div>`).join('')}</div>`;
  const rw = (tpl, ...c) => `<div class="srw" style="grid-template-columns:${tpl}">${c.filter(Boolean).map(x => `<div class="scell">${x}</div>`).join('')}</div>`;
  let h = '';
  if (SSEC === 'appearance') {
    h = rw('minmax(0,2fr) minmax(0,1fr)', grp('theme', `<div class="thms">${THEMES.map(([k, l, bg, card, tint]) => `<button class="thm${THEME === k ? ' on' : ''}" data-act="theme" data-t="${k}" aria-label="${l}">
        <span class="thv" style="background:${bg}"><i class="ts" style="background:${card}"></i><i class="tc" style="background:${card}"><b style="background:${ACC || tint}"></b></i><i class="tc t2" style="background:${card}"></i></span><span class="thl">${l}</span></button>`).join('')}</div>`), grp('accent and motion', `<div class="row"><span>accent</span><div class="accs"><button class="acc${!ACC ? ' on' : ''}" data-act="accent" data-c="" title="theme" aria-label="theme color" style="background:${THEMES.find(x => x[0] === THEME)[4]}"></button><i class="accsep"></i>${ACCENTS.map(([c, l]) => `<button class="acc${ACC === c ? ' on' : ''}" data-act="accent" data-c="${c}" title="${l}" aria-label="${l}" style="background:${c}"></button>`).join('')}
        <label class="acc any${ACC && !ACCENTS.some(x => x[0] === ACC) ? ' on' : ''}" title="any color" style="${ACC && !ACCENTS.some(x => x[0] === ACC) ? '--acc:' + ACC : ''}"><input type="color" id="acc-any" value="${ACC || '#3B82F6'}" aria-label="any color"></label></div></div><div class="row"><span>motion</span>${sw('data-mo="all"', MO.all)}</div><div class="row"><span>help bubbles (?)</span>${sw('data-helpq="1"', document.documentElement.classList.contains('helpon'))}</div>${isOwner() ? `<div class="row"><span>google sheets tab icon</span>${sw('data-fav="1"', FAV === 'sheets')}</div>` : ''}`)) + rw('1fr', grp('sidebar', `<div class="sdts">${SIDES.map(([k, l]) => `<button class="sdt${SIDE === k ? ' on' : ''}" data-act="side" data-s="${k}" aria-pressed="${SIDE === k}" aria-label="${l}"><span class="sdv">${sidePic(k)}</span><span class="thl">${l}</span></button>`).join('')}</div>`)) + bgHtml() + motionHtml() + a11yHtml();
  }
  function a11yHtml() { const a = a11yGet();
    return rw('1fr', grp('accessibility', `<div class="egrid">
      <div class="row" style="grid-column:1/-1"><span class="fx">text size</span><span class="seg" style="margin-left:auto">${[[5, 'smallest'], [4, 'small'], [1, 'normal'], [2, 'large'], [3, 'larger']].map(([v, l]) => `<button class="${(a.text || 1) === v ? 'on' : ''}" data-act="a11y-ts" data-v="${v}" aria-pressed="${(a.text || 1) === v}">${l}</button>`).join('')}</span></div>
      <div class="row"><span class="fx">higher contrast</span>${sw('data-a11y="contrast"', a.contrast)}</div>
      <div class="row"><span class="fx">focus rings and underlines</span>${sw('data-a11y="focus"', a.focus)}</div>
      <div class="row"><span class="fx">patterns on charts</span>${sw('data-a11y="pat"', a.pat)}</div></div>`)); }
  function bgHtml() { const b = Bg.get(), pic = b.kind === 'pic', has = !!b.kind, cu = b.kind === 'color' && !b.preset, pct = (v, mx) => `--p:${Math.round(v / mx * 100)}%`, th = THEMES.find(x => x[0] === THEME);
    setTimeout(() => { const t = $('bgthumb'), i = $('bgimg'); if (t && i) t.style.backgroundImage = i.style.backgroundImage;
      Bg.recent().then(r => { const el = $('bgrec'), x = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg>', cur = r.find(q => q.on), ct = $('bgthumb');
        if (cur && ct && !ct.parentNode.classList.contains('bgit')) { const w = document.createElement('span'); w.className = 'bgit'; ct.before(w); w.append(ct); w.insertAdjacentHTML('beforeend', `<button class="bgdel" data-act="bg-rm" data-s="${cur.stamp}" title="remove this picture" aria-label="remove this picture">${x}</button>`); }
        if (el) el.innerHTML = r.filter(q => !q.on).map(q => `<span class="bgit"><button class="bgthumb bgold" data-act="bg-use" data-s="${q.stamp}" style="background-image:url('${q.url}')" title="use this picture again" aria-label="use an earlier picture"></button><button class="bgdel" data-act="bg-rm" data-s="${q.stamp}" title="remove this picture" aria-label="remove this picture">${x}</button></span>`).join(''); }); }, 0);   // your other recent uploads, beside the current one
    const tile = (cs, st) => { const P = Bg.paint(cs, st); return `background-color:${P.color};background-image:${P.image === 'none' ? 'none' : P.image}`; };
    const sw = `<button class="${!has ? 'on' : ''}" data-act="bg-clear" title="theme" aria-label="the theme’s own background" style="background:${th ? th[2] : 'var(--bg)'}"></button><i class="accsep"></i>` +
      Bg.presets().map(([id, cs, st]) => `<button class="${b.kind === 'color' && b.preset === id ? 'on' : ''}" data-act="bg-preset" data-id="${id}" title="${id}" aria-label="${id}" style="${tile(cs, st)}"></button>`).join('') +
      `<button class="${cu ? 'on' : ''}" data-act="bg-custom" title="your own" aria-label="your own colors" style="background:conic-gradient(#E0675A, #E8C24A, #6DBF7B, #5B9BD8, #9A78D8, #E0675A)"></button>`;
    const cs = b.colors.slice(); const live = [cs[0], cs[1] || '', cs[2] || ''];
    const editor = cu ? `<div class="row bged"><span class="bgprev" style="${tile(live, b.style)}"></span><span class="bgslots">${[0, 1, 2].map(i => `<label class="bgslot${i && !live[i] ? ' off' : ''}"><input type="color" class="bgcol" data-bgc="${i}" value="${live[i] || '#ffffff'}" aria-label="color ${i + 1}"><span>${i ? (live[i] ? `color ${i + 1}` : `+ color ${i + 1}`) : 'color 1'}</span>${i && live[i] ? `<button class="bgx" data-act="bg-cdel" data-i="${i}" aria-label="remove color ${i + 1}">×</button>` : ''}</label>`).join('')}</span>
      <span class="bgblends">${[['solid', 'solid'], ['fade', 'fade'], ['glow', 'glow']].map(([v, l]) => `<button class="bgbl${b.style === v ? ' on' : ''}" data-act="bg-style" data-v="${v}" aria-pressed="${b.style === v}"><i style="${tile(v === 'solid' ? live : live[1] ? live : [live[0], '#ffffff'], v)}"></i><span>${l}</span></button>`).join('')}</span></div>` : '';
    return rw('1fr', grp('background', `<div class="row"><span class="grow hlab">colors</span><span class="bgsw">${sw}</span></div>${editor}
      <div class="row bgdrop" id="bgdrop"><span class="grow hlab">picture</span><span class="bgrow">${pic ? `<button class="bgthumb" id="bgthumb" data-act="bg-crop" title="move or zoom the picture" aria-label="edit the picture"><span class="bgpen">${GPENIC}</span></button>` : ''}<span class="bgrec" id="bgrec"></span><input class="txt" id="bg-url" placeholder="paste an image link, or drop one here" value="${esc(b.url || '')}" autocomplete="off" spellcheck="false" style="width:240px"><label class="btn sm">upload<input type="file" id="bg-file" accept="image/*" hidden></label>${DrivePick.ready() || isOwner() ? `<button class="btn sm" data-act="bg-drive" title="choose a picture from google drive">google drive</button>` : ''}</span></div>
      ${pic ? `<div class="row"><span class="grow">blur</span><input type="range" class="bgr" id="bg-blur" min="0" max="24" step="1" value="${b.blur || 0}" style="${pct(b.blur || 0, 24)}" aria-label="blur"></div>` : ''}
      ${has ? `<div class="row"><span class="grow">glass<span class="blurb">widgets, cards and the sheet, from solid to see-through.</span></span><input type="range" class="bgr" id="bg-glass" min="0" max="100" step="1" value="${b.glass || 0}" style="${pct(b.glass || 0, 100)}" aria-label="glass"></div>` : ''}`)); }
  function motionHtml() { return rw('1fr', grp('effects', `<div class="egrid">${MOTION_LIST.map(([k, l]) => `<div class="row${MO.all ? '' : ' mo-sub'}"><span class="fx">${l}</span>${sw(`data-mo="${k}"`, MO[k])}</div>`).join('')}</div>`)); }
  if (SSEC === 'appearance') { /* built above */ } else if (SSEC === 'widgets') {
    const cl = calList();
    const cds = []; GRID.tiles.forEach(t => t.ws.forEach(w => { if (w.w === 'countdown') cds.push(w); })); if (!cds.length) cds.push({ w: 'countdown', id: 'cd0' });
    const lay = `<div class="row"><span>arrange widgets</span><button class="btn sm" data-act="gedit-go">edit</button></div><div class="row"><span class="grow">arrows on stacks<span class="blurb">always show the arrows and dots on stacked widgets, not just when you point at them.</span></span>${sw('data-garon="1"', GARON)}</div><div class="row"><span>start over</span><button class="btn sm" data-act="greset">reset layout</button></div>`;
    const gs = [grp('greeting', popBody('greet')), grp('layout', lay)].concat(cds.map(w => grp(cds.length > 1 ? 'countdown · ' + esc(cdTitle(cdCfg(w))) : 'countdown', cdRows(w))),
      CLOUD() ? [grp('google calendar', Cloud.has('cal') ? `<div class="row"><span>connected<span class="blurb">next up shows your events. the app only reads them.</span></span><button class="btn sm" data-act="cal-off">disconnect</button></div>`
        : `<div class="row"><span class="grow" style="display:block;line-height:1.5">${Cloud.wanted('cal') ? 'google needs you to allow the calendar again: press connect.' : 'show your google calendar events in next up. google asks you to allow it, then brings you back. the app only reads your calendar.'}</span><button class="btn sm tint" data-act="cal-on">connect</button></div>`)] : [],
      cl.length > 1 ? [grp('next up · calendars', popBody('cal'))] : [], [grp('weather', wSettings({ w: 'weather' })), grp('grades', wSettings({ w: 'grades' }))],
      // every budget, race and letters widget on the dashboard, with the same controls as its popup (edits show up in both places)
      ...['budget', 'race', 'letters'].map(k => { const L = wAll(k); return L.map((x, n) => grp(WDEF[k][0] + (L.length > 1 ? ' · ' + (n + 1) : ''), wBox(x, wSettings(x.w)))); }),
      gHas('news') ? [grp('campus news', newsSettings())] : []);
    h = ''; for (let i = 0; i < gs.length; i += 2) h += rw('1fr 1fr', gs[i], gs[i + 1] || '');
  } else if (SSEC === 'moodle') {
    if (!MD && !MDLOAD && !MDERR) setTimeout(loadMoodle, 0);
    const d = mdData(), byC = {};
    if (d) d.forums.forEach(f => (byC[f.code] = byC[f.code] || []).push(f));
    const hs = HST, hrow = (name, x, url) => { const ok = x && (x.ok || x.server) && !x.err, need = x && x.err === 'signin';
        return `<div class="row"><span>${name}</span><span class="muted">${ok ? (x.server ? 'checked by your sheet every hour' : (x.n ? x.n + (x.n === 1 ? ' assignment · ' : ' assignments · ') : '') + 'checked ' + (x.at ? (D0(x.at) === today() ? '' : dayLabel(D0(x.at)) + ' ') + fmtT(x.at) : '–')) : need ? `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">sign in to ${name} ↗</a> once; the helper picks it up` : hs && hs.busy ? 'checking…' : x && x.err ? 'couldn’t check: ' + esc(x.err) : '–'}</span></div>`; };
    const noMd = !CLOUD() ? false : !SCHOOL().moodle;   // unc: canvas only
    const helperG = DEMO ? '' : Helper && Helper.has() ? grp('chrome helper', (noMd ? '' : hrow('moodle', hs && hs.moodle, hs && hs.moodleUrl)) + hrow('canvas', hs && hs.canvas, hs && hs.canvasUrl) + `<div class="row"><span>checks</span><span class="muted">every hour while chrome is open, and when the app opens</span></div><div class="row"><span>check now</span><button class="btn sm tint" data-act="md-sync"${hs && hs.busy ? ' disabled' : ''}>${hs && hs.busy ? 'checking…' : 'check'}</button></div>`)
      : grp('chrome helper', `<div class="row mdhelp"><div class="mdsteps"><b>add the helper to bring in your integrations by themselves</b>${HELPER_STORE ? `<ol><li><a class="link" href="${esc(HELPER_STORE)}" target="_blank" rel="noopener">add it from the chrome web store ↗</a>, then come back here.</li></ol>` : `<ol>
        <li><a class="link" href="${HELPER_ZIP}" download>download the helper</a>, then open the file so it unzips into a folder.</li>
        <li>paste <b>chrome://extensions</b> into a new tab. <button class="link" data-act="hx-copy">copy it</button></li>
        <li>turn on <b>developer mode</b>, top right, then click <b>load unpacked</b> and choose the <b>assignments-helper</b> folder.</li></ol>`}
        <span class="muted">it uses the sign-ins already in chrome, and only reads them.</span></div></div>`);
    const conn = noMd ? '' : Helper && Helper.has() && !KEY && !DEMO ? (MD && (MD.pulled || (MD.canvas || {}).pulled) ? grp('last saved', `<div class="row"><span>moodle</span><span class="muted">${MD.pulled ? dayLabel(D0(MD.pulled)) + ' ' + fmtT(MD.pulled) : '–'}</span></div><div class="row"><span>canvas</span><span class="muted">${(MD.canvas || {}).pulled ? dayLabel(D0(MD.canvas.pulled)) + ' ' + fmtT(MD.canvas.pulled) : '–'}</span></div>`) : '')   // with the helper, no key to paste
      : grp('connection', `<div class="row"><span>last pulled</span><span class="muted">${MD && MD.pulled ? dayLabel(D0(MD.pulled)) + ' ' + fmtT(MD.pulled) : MDERR ? esc(MDERR) : 'not connected yet'}</span></div><div class="row"><span>checks</span><span class="muted">${MD && MD.err && !/isn.t connected|not connected/i.test(MD.err) ? 'last check failed: ' + esc(MD.err) : !(MD && MD.pulled) ? 'once you’re connected' : (CLOUD() || DEMO ? 'whenever the app is open' : 'every hour, 6am to midnight')}</span></div>` +
      (MDPULL ? `<div class="row"><span>pulling</span><span class="muted">${esc(MDPULL)}</span></div>` : `<div class="row"><span>moodle link</span><span class="mdkey"><input class="txt" type="password" id="md-key" data-k="md-key" autocomplete="off" spellcheck="false" placeholder="paste the link" aria-label="moodle link or key"><button class="btn sm tint" data-act="md-pull">connect</button></span></div><div class="row mdhelp"><div class="mdsteps"><b>connecting moodle</b><ol>
        <li><b>sign in to moodle:</b> <button class="link" data-act="md-launch">open moodle ↗</button>. it ends on a page that says <b>click here if the app does not open</b>.</li>
        <li><b>copy that link:</b> right-click it, then copy link address. (if your browser asks to open an app, press cancel.)</li>
        <li><b>paste it above</b> and press connect. (the 32-letter key works too.)</li></ol>
        <span class="blurb muted">moodle stays read-only: nothing here ever changes it. stuck? say so in settings › feedback.</span></div></div>`));
    const counts = {}; if (d) d.posts.forEach(p => counts[p.forum] = (counts[p.forum] || 0) + 1);
    const forums = !d ? '<div class="row"><span class="muted">–</span></div>' : Object.keys(byC).sort((a, b) => (mdCourseOk(b) - mdCourseOk(a)) || a.localeCompare(b)).map(code => byC[code].map(f =>
      `<div class="row"><span>${mdCode(code)} ${esc(f.title)} <span class="muted">${counts[f.id] || 0}</span></span><label class="sw"><input type="checkbox" data-mdf="${esc(f.id)}"${forumOn(f) ? ' checked' : ''}><i></i></label></div>`).join('')).join('');
    const arch = !d ? [] : d.items.filter(it => mdSt('i:' + it.key).arch);
    const linked = !d ? [] : d.items.filter(it => mdSt('i:' + it.key).link && !mdSt('i:' + it.key).arch).sort((a, b) => a.code.localeCompare(b.code) || a.title.localeCompare(b.title));
    const lrows = linked.length ? linked.map(it => { const l = mdSt('i:' + it.key).link, row = findRow(l);
      return `<div class="row mdlk"><span class="mdlkt">${mdCode(it.code)} <span>${esc(it.title)}</span><span class="muted">→ ${row ? esc(row.n) : esc(l.n) + ' (row not found)'}</span></span><span class="mdlkb"><button class="btn sm" data-act="md-repick" data-key="${esc(it.key)}">change</button><button class="btn sm" data-act="md-unlink" data-key="${esc(it.key)}">unlink</button><button class="btn sm" data-act="md-arch2" data-key="${esc(it.key)}">archive</button></span></div>`; }).join('') : '<div class="row"><span class="muted">–</span></div>';
    h = helperG + (!(MD && (MD.pulled || (MD.canvas || {}).pulled)) ? conn : conn + grp('linked assignments <span class="muted">' + linked.length + '</span>', lrows) + rw('1fr 1fr', grp('forums in announcements', forums), grp('archived', arch.length ? arch.map(it => `<div class="row"><span>${mdCode(it.code)} ${esc(it.title)}</span><button class="btn sm" data-act="md-unarch" data-key="${esc(it.key)}">restore</button></div>`).join('') : '<div class="row"><span class="muted">–</span></div>')));
  } else if (SSEC === 'courses') {
    if (NEWC) return newCourseHtml();
    h = data && data.setup ? `<div class="scards sc-${CSTYLE}">${data.setup.map(x => { const col = colorFor(x.code), cats = (x.cats || []).filter(c => !/^extra/i.test(String(c.combine || ''))), cr = x.cfg && x.cfg.credits !== '' ? x.cfg.credits : '';
        return `<button class="card scard ph-${CSTYLE}" data-act="rules" data-code="${esc(x.code)}" style="--c:${col};--ci:${ink(col)}">${coursePhoto(x.code) ? `<img class="scimg" src="${coursePhoto(x.code)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
          <span class="sccode">${esc(spaceCode(x.code))}</span><span class="scname">${esc(x.cfg ? x.cfg.name : '') || '–'}</span>
          <span class="scmeta">${gapj(cr !== '' ? cr + ' cr' : '', x.bare ? 'no grading rules' : cats.length ? cats.length + (cats.length === 1 ? ' category' : ' categories') : '') || '–'}</span><span class="chev">${IC.r}</span></button>`; }).join('')}
          ${data.historyOnly ? '' : courseCount() >= 8 ? `<div class="card scard scnew full ph-${CSTYLE}" title="a semester holds 8 courses"><span class="sccode">full</span><span class="scname">8 of 8 courses</span></div>` : `<button class="card scard scnew ph-${CSTYLE}" data-act="nc-open"><span class="stile">${IC.plus}</span><span class="sccode">new course</span></button>${DEMO ? '' : `<button class="card scard scnew ph-${CSTYLE}" data-act="nc-syl"><span class="stile">${IC.plus}</span><span class="sccode">from a syllabus</span></button>`}`}</div>`
      : grp('', '<div class="row"><span class="muted">–</span></div>');
  } else if (SSEC === 'semesters') {
    if (FIN) return finishHtml();
    if (NEWT) { const f = (k, label, type) => `<div class="row"><span>${label}</span><input class="txt" ${type === 'date' ? 'type="date"' : 'maxlength="30" autocomplete="off" spellcheck="false"'} data-nt="${k}" data-k="nt-${k}" value="${esc(NEWT[k] || '')}"></div>`;
      const ready = NEWT.name && NEWT.start && NEWT.ldoc && !NEWT.busy;
      return `<div class="rehd2"><button class="iconbtn" data-act="nt-x" aria-label="back">${IC.l}</button></div>` +
        grp('', f('name', 'name') + f('start', 'first day', 'date') + f('ldoc', 'last day of classes', 'date') + f('exams', 'last exam day', 'date')) +
        `<div class="sxact" style="margin-top:0">${NEWT.err ? `<span class="reerr" style="margin-right:auto">${esc(NEWT.err)}</span>` : ''}<button class="btn tint" data-act="nt-go" id="nt-go"${ready ? '' : ' disabled'}>${NEWT.busy ? 'creating…' : 'create'}</button></div>`; }
    h = `<div class="sxtwo"><div class="scol">${gpaWidget()}</div><div class="scol">${reportWidget()}</div></div>` + semCards() + semTable();
  } else if (SSEC === 'feedback') {
    const ns = notesList();
    h = `<div class="srw fbrow" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="scell">${grp(isOwner() ? 'notes' : 'your feedback', (ns.length ? '' : `<div class="row"><span class="muted">${isOwner() ? 'no notes yet' : 'nothing sent yet. write a note below and press add; it goes straight to the person who builds the app.'}</span></div>`) + ns.map(n => `<div class="row"><span class="ntx">${esc(n.x)}</span><button class="btn sm" data-act="note-rm" data-k="${esc(noteKey(n))}">remove</button></div>`).join('') +
        `<div class="row nnew"><input class="grow txt" id="note-in" data-k="note-in" maxlength="300" autocomplete="off" aria-label="new note" placeholder="${isOwner() ? 'a note for the morning task' : 'what’s confusing, broken or missing?'}"><button class="btn tint" data-act="note-add">add</button>${ns.length ? '<button class="btn" data-act="note-copy">copy list</button>' : ''}</div>`)}</div>` +
      (window.newsFor && window.newsFor(isOwner()).length ? `<div class="scell scroll">${grp('what’s new', `<div class="news">${newsHtml()}</div>`)}</div>` : '') + '</div>';
    if (CLOUD()) h = `<p class="blurb muted fbnote">feedback about the app goes here: anything confusing, broken or missing, or an idea. (for notes about your classes, add a to-do or an assignment instead.)</p>` + h;
    if (isOwner() && !DEMO) h += friendFbHtml(grp);
  } else if (SSEC === 'account') {
    h = accountHtml(grp, rw);
  } else if (SSEC === 'friends') {
    h = friendsHtml(grp, rw);
  } else if (SSEC === 'shortcuts') {
    h = '';
  } else {
    const kb = () => cols(...SHORTCUTS.map(([g, ...rows]) => grp(g, rows.map(([keys, l]) => `<div class="row"><span>${l}</span><span class="keys">${keys.join('')}</span></div>`).join(''))));
    h = rw('1fr 1fr', grp('app', `<div class="row"><span>build</span><span class="muted">${BUILD}</span></div>
<div class="row"><span>privacy</span><a href="privacy.html" target="_blank" rel="noopener">privacy and terms ${IC.ext}</a></div>
      <div class="row"><span>a quick tour</span><button class="btn sm" data-act="tour">take the tour</button></div>
      <div class="row"><span>last synced</span><span class="muted">${lastSync ? fmtT(lastSync) : '–'}</span><button class="btn sm" data-act="sync">refresh</button></div>`), isOwner() && grp('connection', `<div class="row"><span>connection key</span><input class="txt" id="key-in" type="text" spellcheck="false" autocapitalize="off" data-1p-ignore data-lpignore="true" style="-webkit-text-security: disc" value="${esc(KEY)}" autocomplete="off"><button class="btn" data-act="savekey">save</button></div>`)) + rw('1fr 1fr 1fr', ...SHORTCUTS.map(([g, ...rows]) => grp(g === 'anywhere' ? 'keyboard shortcuts' : g, rows.map(([keys, l]) => `<div class="row"><span>${l}</span><span class="keys">${keys.join('')}</span></div>`).join(''))));
  }
  return h;
}
function setSideHtml() {
  const cs = (data && data.setup) || [], cr = cs.reduce((t, x) => t + (x.cfg && +x.cfg.credits || 0), 0), nm = String(GR.name || '').trim(), inCourse = VIEW === 'course';
  const cur = k => !SQ.trim() && (inCourse ? k === 'courses' && false : SSEC === k);
  const P = data && data.profile, full = String((P && P.name) || nm).toLowerCase();
  return `<div class="card sxme"><span class="av">${P && P.photo ? `<img src="${esc(P.photo)}" alt="" data-i="${esc(full ? full[0] : '')}" referrerpolicy="no-referrer">` : full ? esc(full[0]) : sicon('about', 20)}</span><span class="who"><b>${esc(full || '–')}</b><span>${gapj(esc(semLabel()), cr ? cr + ' hours' : '')}</span></span></div>
      <div class="card sxnav">${SECS.map(([k, l]) => `<button class="${cur(k) ? 'on' : ''}" data-act="setsec" data-s="${k}">${stile(k)}<span>${l}</span>${k === 'feedback' && notesList().length ? `<span class="badge">${notesList().length}</span>` : ''}</button>` +
        (k === 'courses' ? cs.map(x => `<button class="sxsub${inCourse && COURSE === x.code ? ' on' : ''}" data-act="rules" data-code="${esc(x.code)}"><i class="sxdot" style="background:${colorFor(x.code)}"></i><span>${esc(spaceCode(x.code))}</span></button>`).join('') : '') + (['account', 'widgets', 'courses'].includes(k) ? '<i class="sxgap" aria-hidden="true"></i>' : '')).join('')}</div>`;
}
