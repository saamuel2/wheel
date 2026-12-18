'use strict';
// ---------- new course: course → credits and color → how it's graded → review ----------
const NC_TPL = [
  ['exams', 'exams + homework', { 'grade by': 'weights' }, [['exams', 'EX', 60, '', ''], ['homework', 'HW', 40, '', '']]],
  ['final', 'exams, homework + final', { 'grade by': 'weights' }, [['exams', 'EX', 50, '', ''], ['homework', 'HW', 25, '', ''], ['final exam', 'FI', 25, 1, '']]],
  ['drop', 'drop the lowest exam', { 'grade by': 'weights' }, [['exams', 'EX', 60, '', 1], ['homework', 'HW', 40, '', '']]],
  ['points', 'total points', { 'grade by': 'points', 'entered as': 'points' }, [['assignments', 'AS', '', '', '']]],
  ['pf', 'pass / fail', { 'grade by': 'weights', 'pass at': 70 }, [['coursework', 'CW', 100, '', '']]],
  ['blank', 'blank', { 'grade by': 'weights' }, []],
  ['later', 'set up later', null, null]];
// course photos live in img/courses (fetched once from Unsplash by .github/workflows/fetch-assets.yml; ids kept for re-fetching)
// bch351 pipette, bio240 heart model, bsc494 chalkboard, gn427 blue dna render, gn521 glowing dna, pb421 lavender buds, phi325 gold statue, e115 code
const COURSE_PHOTOS = { bch351: '1748261348213-62f4c399bb72', bio240: '1460672985063-6764ac8b9c74', bsc494: '1758685848204-a170e78f1507', gn427: '1681911046053-1d2fdce39ea0',
  gn521: '1641903202531-bfa6bf0c6419', pb421: '1665105649738-66da1f93c2ad', phi325: '1676208563682-634bf0875649', e115: '1584949091598-c31daaaa4aa9' };
// friends' courses: a photo by subject theme (img/courses/pool, fetched by .github/workflows/fetch-assets.yml). the name's words
// win over the subject letters; no two courses in a semester share a photo (the theme's next one, then a near theme, then any).
const POOL = { dna: ['gn427', 'gn521', 'p:dna-1', 'p:dna-2'], chem: ['bch351', 'p:chem-1', 'p:chem-2'], lab: ['p:lab-1', 'p:lab-2', 'bch351'], bio: ['bio240', 'p:bio-1', 'p:bio-2', 'p:micro-1'], micro: ['p:micro-1', 'p:bio-2', 'p:bio-1'],
  plant: ['pb421', 'p:plant-1', 'p:env-1'], math: ['p:math-1', 'p:math-2'], stats: ['p:stats-1', 'p:stats-2'], physics: ['p:physics-1', 'p:physics-2'], code: ['e115', 'p:code-1', 'p:code-2'], eng: ['p:eng-1', 'p:eng-2'],
  books: ['p:books-1', 'p:books-2', 'p:books-3'], phil: ['phi325', 'p:books-2'], psych: ['p:psych-1', 'p:psych-2'], history: ['p:history-1', 'p:history-2'], econ: ['p:econ-1', 'p:econ-2'], music: ['p:music-1', 'p:music-2'],
  art: ['p:art-1', 'p:art-2'], env: ['p:env-1', 'p:env-2', 'p:plant-1'], animal: ['p:animal-1', 'p:animal-2'], food: ['p:food-1', 'p:food-2'], comm: ['p:comm-1'], astro: ['p:astro-1', 'p:astro-2'], geo: ['p:geo-1', 'p:geo-2'],
  arch: ['p:arch-2'], health: ['p:health-1', 'p:health-2'], sport: ['p:sport-1', 'p:sport-2'], edu: ['p:edu-1', 'p:edu-2', 'bsc494'] };
const NEAR = { dna: ['bio', 'lab'], chem: ['lab'], lab: ['chem', 'bio'], bio: ['micro', 'lab'], micro: ['bio', 'lab'], plant: ['env'], math: ['stats', 'physics'], stats: ['math', 'code'], physics: ['math', 'eng'], code: ['eng', 'stats'], eng: ['code', 'physics'],
  books: ['phil', 'history', 'edu'], phil: ['books'], psych: ['health'], history: ['books'], econ: ['stats'], music: ['art'], art: ['arch', 'music'], env: ['plant', 'geo'], animal: ['bio'], food: ['health'], comm: ['books'], astro: ['physics'], geo: ['env'], arch: ['art'], health: ['bio', 'food'], sport: ['health'], edu: ['books'] };
const PHOTO_WORDS = [[/genet|genom|dna|heredit/, 'dna'], [/biochem|molecular|biotech/, 'lab'], [/chem/, 'chem'], [/microb|bacter|virol|immun/, 'micro'], [/plant|botan|horticult|crop|soil/, 'plant'], [/statist|data analy/, 'stats'],
  [/calcul|algebra|math|geometr|differential/, 'math'], [/physic|mechanics/, 'physics'], [/program|comput|software|bioinform|coding|data struct/, 'code'], [/engineer|circuit|electr|robot/, 'eng'], [/psycho|cognit|neuro/, 'psych'],
  [/ethic|philos|logic|religio/, 'phil'], [/histor/, 'history'], [/econ|business|financ|account|market|manag/, 'econ'], [/music|band|choir|orchestra/, 'music'], [/art\b|design|drawing|paint|sculpt/, 'art'],
  [/forest|environ|ecolog|natural resour|climate|ocean|marine/, 'env'], [/animal|zoolog|poultry|veterin|wildlife/, 'animal'], [/nutrit|food/, 'food'], [/communic|speech|media|journal/, 'comm'], [/astro|space/, 'astro'], [/geolog|earth/, 'geo'],
  [/architect/, 'arch'], [/health|nurs|anatom|physiol|medic|pharm/, 'health'], [/fitness|exercise|sport|running|swim|yoga|wellness/, 'sport'], [/educat|teach/, 'edu'], [/writ|engl|literat|composit|rhetor|spanish|french|german|japanese|chinese|latin|language/, 'books'],
  [/biolog|cell|organism|life sci/, 'bio']];
const PHOTO_SUBJ = { gn: 'dna', bch: 'lab', bit: 'lab', bte: 'lab', ch: 'chem', cbe: 'chem', bio: 'bio', zo: 'animal', bsc: 'bio', lsc: 'bio', mb: 'micro', pb: 'plant', hs: 'plant', cs: 'plant', ss: 'plant', ma: 'math', st: 'stats', py: 'physics', csc: 'code', e: 'eng', ece: 'eng', mae: 'eng', ce: 'eng', ise: 'eng', bme: 'eng', ie: 'eng',
  eng: 'books', fl: 'books', spa: 'books', fre: 'books', ger: 'books', jpn: 'books', chi: 'books', phi: 'phil', rel: 'phil', psy: 'psych', hi: 'history', ec: 'econ', bus: 'econ', acc: 'econ', mus: 'music', ads: 'art', ad: 'art', art: 'art', arc: 'arch',
  for: 'env', nr: 'env', es: 'env', mea: 'geo', ms: 'env', ans: 'animal', pou: 'animal', nts: 'food', fs: 'food', com: 'comm', hesf: 'sport', hesr: 'sport', hesm: 'sport', hesa: 'sport', ed: 'edu', eci: 'edu', elm: 'edu', nur: 'health', pa: 'health', soc: 'books', pol: 'history', hon: 'books', usc: 'edu', wv: 'edu' };
const photoTheme = (code, name) => { const n = String(name || '').toLowerCase(), hit = PHOTO_WORDS.find(([re]) => re.test(n)); if (hit) return hit[1]; return PHOTO_SUBJ[(/^[a-z]+/.exec(String(code || '').toLowerCase()) || [''])[0]] || 'books'; };
const photoSrc = k => k.startsWith('p:') ? `img/courses/pool/${k.slice(2)}.webp` : `img/courses/${k}.webp`;
let PHOTOS = null;   // { key: course list, at: { code: photo } }
function coursePhoto(code) {
  const list = ((data && data.setup) || []).map(x => ({ code: x.code, name: (x.cfg && x.cfg.name) || '' })), sig = list.map(c => c.code + ':' + c.name).join('|');
  if (!PHOTOS || PHOTOS.key !== sig) {
    const used = new Set(), at = {};
    list.forEach(c => { if (COURSE_PHOTOS[c.code]) { at[c.code] = c.code; used.add(c.code); } });   // sam's own courses keep the photos picked for them
    list.forEach(c => { if (at[c.code]) return; const th = photoTheme(c.code, c.name), tries = [th].concat(NEAR[th] || []).concat(Object.keys(POOL));
      for (const t of tries) { const k = (POOL[t] || []).find(x => !used.has(x)); if (k) { at[c.code] = k; used.add(k); break; } } });
    PHOTOS = { key: sig, at };
  }
  const k = PHOTOS.at[String(code || '').toLowerCase()]; return k ? photoSrc(k) : '';
}
const CSTYLE = 'c';   // photo across the card, the card color washing over it from the left
const PIC_WORDS = [[/teach/, '🍎'], [/anat|phys(iol)?\b/, '🫀'], [/plant|bot/, '🌱'], [/bioinf|comput|program|cod/, '💻'], [/ethic|phil/, '⚖️'], [/gene|molgen/, '🧬'], [/biochem/, '🧪'], [/micro/, '🦠'], [/stat/, '📊'], [/calc|math/, '📐'], [/writ|engl|essay/, '✍️'], [/music|band/, '🎵'], [/chem/, '⚗️'], [/lab/, '🔬'], [/well|resil/, '🧘'], [/honor|forum/, '🎓'], [/wolf|village|ra\b/, '🏠'], [/neuro|psych/, '🧠'], [/eco|enviro/, '🌍'], [/hist/, '🏛️']];
const PIC_SUBJ = { bch: '🧪', ch: '⚗️', bio: '🧫', gn: '🧬', pb: '🌱', phi: '⚖️', e: '💻', csc: '💻', ma: '📐', st: '📊', eng: '✍️', mus: '🎵', hon: '🎓', psy: '🧠', mb: '🦠', bsc: '🍎', lsc: '🔬', hesf: '🧘', wv: '🏠' };
function coursePic(code, name) {
  const n = String(name || '').toLowerCase(), hit = PIC_WORDS.find(([re]) => re.test(n)); if (hit) return hit[1];
  const subj = (/^[a-z]+/.exec(String(code || '').toLowerCase()) || [''])[0]; return PIC_SUBJ[subj] || '📘';
}
const picTile = (code, name, cls) => { const c = colorFor(code); return `<span class="ptile${cls ? ' ' + cls : ''}" style="--pc:${c}">${coursePic(code, name)}</span>`; };
function nextColor() { const used = new Set(((data && data.setup) || []).map(x => colorFor(x.code))); return SPARE.find(c => !used.has(themed(c))) || SPARE[0]; }
function ncValid(st) { const N = NEWC;
  if (st === 1) return Import.codeOk(N.code) && !!N.name.trim() && !((data && data.setup) || []).some(x => x.code === N.code);
  if (st === 2) return N.credits === '' || !isNaN(Number(N.credits));
  if (st === 3) return !!N.tpl;
  return N.tpl === 'later' || (N.cats.length > 0 && N.cats.every(c => c.name.trim() && c.type.trim()) && new Set(N.cats.map(c => c.type.trim().toUpperCase())).size === N.cats.length); }
function newCourseHtml() {
  const N = NEWC, st = N.step, sw = SPARE.map(c => `<button class="acc${N.color === c ? ' on' : ''}" data-act="nc-color" data-c="${c}" style="background:${themed(c)}" aria-label="color"></button>`).join('');
  const f = (k, label, extra) => `<div class="row"><span>${label}</span><input class="txt" data-nc="${k}" data-k="nc-${k}" value="${esc(N[k])}" autocomplete="off" spellcheck="false" ${extra || ''}></div>`;
  let body = '';
  if (st === 1) body = `<div class="sgl">course</div><div class="card sgrp">${f('code', 'code', 'maxlength="10"')}${f('name', 'name', 'maxlength="40"')}${f('full', 'full name', 'maxlength="80"')}</div>` + (N.code && ((data && data.setup) || []).some(x => x.code === N.code) ? `<div class="muted ncnote">${esc(N.code)} is already a course</div>` : '');
  else if (st === 2) body = `<div class="sgl">credit hours and color</div><div class="card sgrp">${f('credit hours', 'credits', 'inputmode="decimal" maxlength="4"')}<div class="row"><span>color</span><div class="accs">${sw}</div></div></div>`;
  else if (st === 3) body = `<div class="sgl">how is it graded?</div><div class="card sgrp">${NC_TPL.map(([k, l]) => `<button class="row prow" data-act="nc-tpl" data-t="${k}"><span class="grow">${l}</span><span class="tick">${N.tpl === k ? TICK : ''}</span></button>`).join('')}</div>`;
  else {
    const col = themed(N.color), cats = N.tpl === 'later' ? '<div class="row"><span>grading</span><span class="muted">–</span></div>'
      : `<table class="nctab"><thead><tr><th>category</th><th>type</th><th>${N.head['grade by'] === 'points' ? 'points' : 'weight'}</th><th>items</th><th>drop</th><th></th></tr></thead><tbody>${N.cats.map((c, i) => `<tr>
          <td><input class="txt" data-ncc="${i}.name" data-k="ncc${i}n" value="${esc(c.name)}" maxlength="40"></td><td><input class="txt up" data-ncc="${i}.type" data-k="ncc${i}t" value="${esc(c.type)}" maxlength="6"></td>
          <td><input class="txt" data-ncc="${i}.weight" data-k="ncc${i}w" value="${esc(c.weight)}" inputmode="decimal"></td><td><input class="txt" data-ncc="${i}.items" data-k="ncc${i}i" value="${esc(c.items)}" inputmode="numeric"></td>
          <td><input class="txt" data-ncc="${i}.drop" data-k="ncc${i}d" value="${esc(c.drop)}" inputmode="numeric"></td><td><button class="iconbtn x" data-act="nc-rm" data-i="${i}" aria-label="remove">${IC.x}</button></td></tr>`).join('')}</tbody></table>
        <div class="row"><button class="btn sm" data-act="nc-add">${IC.plus} category</button>${N.head['pass at'] != null ? `<span class="grow"></span><span class="muted">pass at</span><input class="txt ncpass" data-nh="pass at" data-k="nc-pass" value="${esc(N.head['pass at'])}" inputmode="decimal">` : ''}</div>`;
    body = `<div class="sgl">review</div><div class="card sgrp"><div class="row"><i class="sxdot" style="background:${col}"></i><b style="color:${ink(col)}">${esc(N.code)}</b><span class="grow">${esc(N.name)}</span><span class="muted">${N.credits !== '' ? esc(N.credits) + ' cr' : ''}</span></div></div>
      <div class="sgl">${esc((NC_TPL.find(t => t[0] === N.tpl) || [])[1] || '')}</div><div class="card sgrp ncats">${cats}</div>`;
  }
  const ok = ncValid(st);
  return `<div class="rehd2"><button class="iconbtn" data-act="nc-x" aria-label="close">${IC.x}</button><span class="muted ncstep">${st} of 4</span></div>${body}
    <div class="ncfoot">${N.err ? `<span class="reerr">${esc(N.err)}</span>` : '<span class="grow"></span>'}${st > 1 ? '<button class="btn" data-act="nc-back">back</button>' : ''}<button class="btn tint" id="nc-next" data-act="${st < 4 ? 'nc-next' : 'nc-go'}"${ok && !N.busy ? '' : ' disabled'}>${st < 4 ? 'next' : N.busy ? 'adding…' : 'add course'}</button></div>`;
}
function ncRefresh() { const p = $('sxpane'); if (p && SSEC === 'courses' && NEWC) { const n = $('nc-next'); if (n) n.disabled = !ncValid(NEWC.step) || NEWC.busy; } }
function addCourse() {
  const N = NEWC; if (!N || N.busy || !ncValid(4)) return;
  const cats = N.tpl === 'later' ? [] : N.cats.map(c => ({ name: c.name.trim(), type: c.type.trim().toUpperCase(), weight: c.weight, items: c.items, combine: N.head['grade by'] === 'points' ? 'points' : 'average', drop: c.drop }));
  const body = { action: 'course_add', code: N.code, name: N.name.trim(), full: N.full.trim(), credits: N.credits, color: N.color, head: N.head || {}, cats };
  N.busy = true; N.err = ''; renderAll();
  const done = () => { NEWC = null; toast('added ' + body.code); renderAll(); };
  if (DEMO) { data.setup.push({ code: body.code, layout: 'blocks', cfg: { name: body.name, credits: body.credits }, head: body.head, cats, bare: !cats.length }); (data.colors = data.colors || {})[body.code] = body.color; return done(); }
  post(body).then(() => { (data.colors = data.colors || {})[body.code] = body.color; done(); load(true); })
    .catch(e => { if (NEWC) { NEWC.busy = false; NEWC.err = String(e.message || e); } renderAll(); });
}
function crumb(parts) { return parts.map((x, i) => i ? `<span class="crs">›</span><span class="crl">${x}</span>` : `<span class="cr0">${x}</span>`).join(''); }
function setCrumbs() { const n = SECS.find(x => x[0] === SSEC); return crumb(['settings', n ? n[1] : ''].concat(NEWC && SSEC === 'courses' ? ['new course'] : NEWT && SSEC === 'semesters' ? ['new semester'] : FIN && SSEC === 'semesters' ? ['finish ' + ((termList().find(x => x.id === FIN.term) || {}).name || '')] : [])); }
function renderSettings(v) {
  const ae = document.activeElement; if (ae && ae.closest && ae.closest('#v-settings') && ae.tagName === 'INPUT' && !/checkbox|date|color/.test(ae.type) && v.innerHTML) return;
  v.innerHTML = `<div class="head"><h1 class="crumbs">${setCrumbs()}</h1></div><div class="sx"><div class="sxside">${setSideHtml()}</div><div class="sxpane set" id="sxpane">${setPaneHtml()}</div></div>`;
}
// feedback: one list with the phone, kept on the sheet's Notes tab
let NOTE_NEW = [], NOTE_RM = new Set();
const noteKey = n => Math.round(n.t / 1000) + '|' + n.x;
function notesList() { const srv = ((data && data.notes) || []).filter(n => !NOTE_RM.has(noteKey(n))), keys = new Set(srv.map(noteKey)); return srv.sort((a, b) => a.t - b.t).concat(NOTE_NEW.filter(n => !keys.has(noteKey(n)))); }
function addNote() {
  const inp = $('note-in'), x = inp && inp.value.trim(); if (!x) return;
  const n = { x, t: Date.now() }; NOTE_NEW.push(n); inp.value = ''; renderAll(); setTimeout(() => $('note-in') && $('note-in').focus(), 0);
  post({ action: 'note_add', text: x, ts: n.t, from: 'desktop' }).then(() => { if (DEMO) return; data.notes = (data.notes || []).concat([{ x, t: n.t }]); NOTE_NEW = NOTE_NEW.filter(y => y !== n); })
    .catch(() => { NOTE_NEW = NOTE_NEW.filter(y => y !== n); renderAll(); toast('couldn’t save the note'); });
}
// send the open feedback to Claude: a scheduled Claude task picks it up within a few hours
function askRow() {
  const a = data && data.claude && data.claude.asked;
  return a ? `<div class="row"><span class="grow muted">sent to claude ${esc(new Date(a).toLocaleDateString([], { weekday: 'short' }).toLowerCase())} ${esc(fmtT(a))}</span><button class="btn sm" data-act="ask-cancel">cancel</button></div>`
    : '<div class="row"><span class="grow"></span><button class="btn tint" data-act="ask-claude">send to claude</button></div>';
}
function askClaude(cancel) {
  const prev = data.claude; data.claude = Object.assign({}, prev, { asked: cancel ? null : Date.now() }); renderAll();
  post({ action: 'claude_ask', cancel: !!cancel }).then(j => { if (j && j.claude) { data.claude = j.claude; renderAll(); } })
    .catch(() => { data.claude = prev; renderAll(); toast('couldn’t reach the sheet'); });
}
function rmNote(k) {
  const n = notesList().find(y => noteKey(y) === k); if (!n) return;
  if (NOTE_NEW.includes(n)) { NOTE_NEW = NOTE_NEW.filter(y => y !== n); return renderAll(); }
  NOTE_RM.add(k); renderAll(); post({ action: 'note_done', text: n.x, ts: n.t }).catch(() => { NOTE_RM.delete(k); renderAll(); toast('couldn’t remove the note'); });
}
// small popups for the widget settings (greeting, calendars, countdown)
let POP = null, HOLDT = 0;   // HOLDT: when a touch hold last opened something
function openPop(k, from) { POP = k; let w = $('popw'); if (!w) { w = document.createElement('div'); w.id = 'popw'; w.className = 'popw'; w.innerHTML = '<div class="pop" id="pop"></div>'; document.body.appendChild(w); w.addEventListener('mousedown', e => { if (e.target === w && Date.now() - HOLDT > 700) closePop(); }); }   // not the lift that ends a hold
  renderPop(); w.classList.add('on');
  // sit just under (or above, if there's no room) the row that opened it, right-aligned with it
  const pop = $('pop'), r = from && k !== 'past' ? from.getBoundingClientRect() : null;   // big panels sit centred near the top, so they can grow
  if (r && k === 'asg') { const W = pop.offsetWidth, H = pop.offsetHeight, x = r.right + 10 + W < innerWidth - 12 ? r.right + 10 : Math.max(12, r.left - 10 - W), y = Math.max(12, Math.min(r.top - 8, innerHeight - H - 12));
    pop.style.left = x + 'px'; pop.style.top = y + 'px'; pop.style.setProperty('--ox', '0px'); pop.style.setProperty('--oy', '0'); }
  else if (r) { const W = pop.offsetWidth, H = pop.offsetHeight, below = r.bottom + 6 + H < innerHeight - 12, x = Math.max(12, Math.min(r.right - W, innerWidth - W - 12)), y = below ? r.bottom + 6 : Math.max(12, r.top - 6 - H);
    pop.style.left = x + 'px'; pop.style.top = y + 'px'; pop.style.setProperty('--ox', (r.right - x - 24) + 'px'); pop.style.setProperty('--oy', below ? '0' : '100%'); }
  else { pop.style.left = (innerWidth - pop.offsetWidth) / 2 + 'px'; pop.style.top = k === 'past' ? '6vh' : k === 'wedit' || k === 'sedit' ? Math.max(24, (innerHeight - pop.offsetHeight) / 2 - 40) + 'px' : '18vh'; }
  w.classList.toggle('dim', k === 'wedit' || k === 'sedit');
  pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = ''; }
let MDPK = null;
function mdPickBody() {
  const d = mdData(), it = d && d.items.find(x => x.key === MDPK); if (!it) return '';
  const q = MDQ.trim().toLowerCase(), taken = mdLinked(), rows = (data.assignments || []).filter(a => (q ? a.n.toLowerCase().includes(q) || a.c.includes(q) : a.c === it.code) && !taken.has(a.c + '|' + a.n)).sort((a, b) => (a.t || 0) - (b.t || 0));
  return `<div class="mdphd"><div class="mdpfrom">${mdCode(it.code)} <b>${esc(it.title)}</b>${it.due ? ' · due ' + dayLabel(D0(it.due)) : ''}${mdGradeTxt(it) ? ' · ' + esc(mdGradeTxt(it)) : ''}</div><input class="txt mdpq" id="mdp-q" value="${esc(MDQ)}" placeholder="search your assignments" autocomplete="off" aria-label="search your assignments"></div><div class="mdpl">${rows.map(a => `<button class="row prow" data-act="mdp-link" data-i="${data.assignments.indexOf(a)}"><span>${esc(a.n)}</span><span class="muted">${a.t ? dayLabel(D0(a.t)) : ''}</span></button>`).join('') || '<div class="row"><span class="muted">–</span></div>'}</div><button class="row prow mdpadd" data-act="mdp-add">${IC.plus}<span>add it as a new assignment</span></button>`;
}
document.addEventListener('input', e => { if (e.target.id === 'mdp-q') { MDQ = e.target.value; const l = document.querySelector('#pop .mdpl'), tmp = document.createElement('div'); tmp.innerHTML = mdPickBody(); const nl = tmp.querySelector('.mdpl'); if (l && nl) l.replaceWith(nl); } });
let ADDD = null;
function openAdd(day, el) { ADDD = newDraft(); if (day) ADDD.f.t = ymd(day); ADDD.f.n = ''; openPop('addasg', el); setTimeout(() => { const n = document.querySelector('#pop [data-ad="n"]'); if (n) n.focus(); }, 40); }
function addBody() {
  const f = ADDD.f, cs = courseList(), types = [...new Set(data.assignments.filter(a => a.c === f.c && a.y).map(a => String(a.y).toUpperCase()))].sort();
  return `<div class="row"><span>name</span><input class="txt" data-ad="n" value="${esc(f.n)}" autocomplete="off" placeholder=""></div>
    <div class="row"><span>course</span><select class="txt" data-ad="c">${cs.map(c => `<option value="${esc(c.code)}"${c.code === f.c ? ' selected' : ''}>${esc(c.code)}</option>`).join('')}</select></div>
    <div class="row"><span>type</span><input class="txt" data-ad="y" list="ad-types" value="${esc(f.y || '')}" autocomplete="off" spellcheck="false"><datalist id="ad-types">${types.map(y => `<option value="${esc(y)}">`).join('')}</datalist></div>
    <div class="row"><span>due</span><input class="txt" type="date" data-ad="t" value="${esc(f.t)}"></div>
    <div class="row grm"><button class="btn sm" data-act="ad-cancel">cancel</button><button class="btn sm tint" data-act="ad-save">add</button></div>`;
}
function addSave() { if (!ADDD) return; if (!String(ADDD.f.n).trim()) { const n = document.querySelector('#pop [data-ad="n"]'); if (n) n.focus(); return; } const id = ADDD.id; ADDD = null; POP = null; const w = $('popw'); if (w) w.classList.remove('on'); saveDraft(id); }
document.addEventListener('input', e => { if (e.target.id === 'bg-glass') Bg.set('glass', +e.target.value); if (e.target.id === 'bg-blur') Bg.set('blur', +e.target.value); if (e.target.id === 'lt-text') { LT.text = e.target.value; const n = $('lt-n'); if (n) n.textContent = (500 - LT.text.length) + ' left'; } });   // glass changes as you drag
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.lpk; if (!k || !LPE.v) return; LPE.v[k] = e.target.value; const fr = $('lp-frame'); if (fr) fr.contentWindow.postMessage({ lp: { [k]: e.target.value }, at: k }, location.origin); });
document.addEventListener('focusin', e => { const k = e.target.dataset && e.target.dataset.lpk, fr = k && $('lp-frame'); if (fr) fr.contentWindow.postMessage({ at: k }, location.origin); });   // the preview follows the box you're in
document.addEventListener('input', e => { const id = e.target.id;
  if (id === 'past-pdf') { const f = e.target.files && e.target.files[0]; if (!f) return; PAST.busy = true; PAST.err = ''; PAST.res = null; renderPop();
    f.arrayBuffer().then(b => Import.uncTranscriptPdf(b)).then(r => { PAST.res = r; }).catch(x => { PAST.err = 'couldn’t read that pdf: ' + String(x && x.message || x); }).finally(() => { PAST.busy = false; renderPop(); }); return; }
  if (id === 'past-text') { PAST.text = e.target.value; PAST.res = PAST.text.trim() ? Import.transcript(PAST.text) : null; const p = $('past-prev'); if (p) p.innerHTML = pastPrev(); const b = document.querySelector('#pop [data-act=past-go]'); if (b) { const n = PAST.res ? PAST.res.terms.length : 0; b.disabled = !n; b.textContent = n ? 'add ' + n + ' semester' + (n === 1 ? '' : 's') : 'add'; } }
  if (id === 'past-hours' || id === 'past-points' || id === 'past-gpa') { PAST[id.slice(5)] = e.target.value; const b = document.querySelector('#pop [data-act=past-go]'); if (b) b.disabled = !(+PAST.hours > 0 && (+PAST.points > 0 || +PAST.gpa > 0)); } });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.ad; if (k && ADDD) ADDD.f[k] = e.target.value; });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.ad; if (k && ADDD) { ADDD.f[k] = e.target.value; if (k === 'c') renderPop(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && POP === 'addasg' && e.target.dataset && e.target.dataset.ad) { e.preventDefault(); addSave(); } });
function closePop() { if (POP === 'addasg' && ADDD) { const i = DRAFTS.indexOf(ADDD); if (i >= 0) DRAFTS.splice(i, 1); ADDD = null; } POP = null; const w = $('popw'); if (w) { w.classList.remove('on'); w.style.zIndex = ''; } renderAll(); }
function popBody(k) {
  if (k === 'asg') return asgBody();
  if (k === 'addasg') return addBody();
  if (k === 'sheetmore') return sheetMoreBody();
  if (k === 'past') return '<div class="pastw">' + pastBody() + '</div>';
  if (k === 'mdpick') return mdPickBody();
  if (k === 'paste') return pasteBody();
  if (k === 'new') return newsHtml();
  if (k === 'gtile') return gTileBody();
  if (k === 'letter' || k === 'write') return letterBody();
  if (k === 'wedit') return weditBody();
  if (k === 'sedit') return seditBody();
  if (k === 'gadd') return gAddBody();
  if (k === 'gplus') return gPlusBody();
  const opt = (val, l) => `<option value="${val}"${CD.mode === val ? ' selected' : ''}>${l}</option>`;
  return k === 'greet' ? `<div class="row"><span>randomize</span><label class="sw"><input type="checkbox" data-gr="rand"${GR.rand ? ' checked' : ''}><i></i></label></div>
      <div class="row"><span>name</span><input class="txt" data-gr="name" maxlength="20" autocomplete="off" value="${esc(GR.name || '')}" placeholder="${esc(GR.name == null ? grName() : '')}"></div>`
    : k === 'up' ? UPOPTS.map(([k, l]) => `<button class="row prow" data-act="setupslot" data-v="${k}"><span>${l}</span><span class="tick">${UPSLOT === k ? TICK : ''}</span></button>`).join('')
    : k === 'var' ? VOPTS.map(([k, l]) => `<button class="row prow" data-act="setslot" data-v="${k}"><span>${l}</span><span class="tick">${SLOT === k ? TICK : ''}</span></button>`).join('')
    : k === 'cal' ? calList().map(c => `<div class="row"><span><i class="cdot" style="background:${esc(c.col || '#8E8E93')}"></i>${esc(calName(c.name))}</span><label class="sw"><input type="checkbox" data-cal="${esc(calName(c.name))}"${calOn(c.name) ? ' checked' : ''}><i></i></label></div>`).join('')
    : `<div class="row"><span>show</span><select class="txt" data-cd="mode">${opt('ldoc', 'last day of classes')}${opt('exam', 'next exam')}${opt('custom', 'custom day')}</select></div>` +
      (CD.mode === 'ldoc' ? `<div class="row"><span>date</span><input class="txt" type="date" data-cd="ldoc" value="${esc(CD.ldoc)}"></div>` : '') +
      (CD.mode === 'custom' ? `<div class="row"><span>title</span><input class="txt" data-cd="title" maxlength="40" value="${esc(CD.title)}"></div><div class="row"><span>date</span><input class="txt" type="date" data-cd="date" value="${esc(CD.date)}"></div>` : '');
}
// ---------- paste a schedule: one assignment per line (or a pasted table), each needs a date ----------
let PASTE = null;
const TYPE_WORDS = [[/\bfinal\b/, 'FI'], [/\b(mid ?term|exam|test)\b/, 'EX'], [/\bquiz/, 'QZ'], [/\blab\b/, 'LB'], [/\b(hw|homework|problem set|pset)\b/, 'HW'], [/\b(essay|paper)\b/, 'ES'], [/\bproject\b/, 'PJ'], [/\b(reading|read)\b/, 'RD'], [/\bpresentation\b/, 'PR']];
function termYearFix(y) {   // pasted dates without a year land inside the open semester
  const t = termNow(); if (!t || !t.start || !y) return y; const s0 = fromYmd(t.start), e0 = t.ldoc ? fromYmd(t.ldoc) : s0 + 150 * 864e5, d = fromYmd(y);
  if (d >= s0 - 30 * 864e5 && d <= e0 + 45 * 864e5) return y;
  for (const k of [-1, 1]) { const x = new Date(d); x.setFullYear(x.getFullYear() + k); if (x.getTime() >= s0 - 30 * 864e5 && x.getTime() <= e0 + 45 * 864e5) return ymd(x.getTime()); }
  return y;
}
// import.js reads the list (any course, type, due date and out of it finds on each line)
const importCourses = () => courseList().map(c => { const st = ((data && data.setup) || []).find(x => x.code === c.code); return { code: c.code, name: (st && st.cfg && st.cfg.name) || c.name, types: ((st && st.cats) || []).filter(k => k.type).map(k => [String(k.type).toUpperCase(), k.name]) }; });
function parseSchedule(text) { const cs = importCourses(); return Import.parse(text, { codes: cs.map(c => c.code), types: Object.fromEntries(cs.map(c => [c.code, c.types.map(t => t[0])])), term: termNow() }); }
function pasteRowsHtml() {
  const R = PASTE.rows; if (!R.length) return '';
  const cs = courseList(), sel = (r, i) => `<select class="txt pvc" data-pvr="${i}.c" aria-label="course"><option value="">${PASTE.cls ? esc(spaceCode(PASTE.cls)) : '–'}</option>${cs.map(c => `<option value="${esc(c.code)}"${r.c === c.code ? ' selected' : ''}>${esc(spaceCode(c.code))}</option>`).join('')}</select>`;
  return `<table class="pvtab">${R.map((r, i) => `<tr class="${r.on ? '' : 'off'}"><td><input type="checkbox" data-pvr="${i}.on"${r.on ? ' checked' : ''} aria-label="include"></td><td><input class="txt" type="date" data-pvr="${i}.due" value="${r.due}" aria-label="due"></td>
    <td><input class="txt" data-pvr="${i}.name" value="${esc(r.name)}" aria-label="name">${r.dup ? `<span class="pvdup">${esc(r.dup)}</span>` : ''}</td><td>${sel(r, i)}</td><td><input class="txt pvty" data-pvr="${i}.type" value="${esc(r.type)}" maxlength="6" aria-label="type"></td></tr>`).join('')}</table>`;
}
function pasteGo() { const R = PASTE.rows.filter(r => r.on && r.name.trim() && r.due), n = R.length; return { n, ok: n > 0 && R.every(r => r.c || PASTE.cls) && !PASTE.busy }; }
function pasteBody() {
  const g = pasteGo();
  if (!courseList().length) return `<div class="first">${'<b>add a course first</b><span>each assignment belongs to a course, so the list needs your courses to land in.</span><button class="btn tint" data-act="add-course">add a course</button>'}</div>`;
  const ai = PASTE.ai ? `<div class="pvai"><ol><li>copy this, and attach your syllabus (pdf or a photo)</li><li>paste both into gemini or chatgpt</li><li>paste its answer into the box below</li></ol><textarea class="txt" id="pv-prompt" readonly rows="7" aria-label="prompt for an ai">${esc(Import.prompt(importCourses(), termNow()))}</textarea><div class="aeft"><span class="muted">one syllabus at a time works best</span><button class="btn sm" data-act="pv-copy">copy</button></div></div>` : '';
  return `<div class="row pvhelp"><span class="muted">one assignment per line, with its due date. a list from a sheet or an ai works too.</span><button class="link" data-act="pv-ai">${PASTE.ai ? 'hide the ai prompt' : 'from a syllabus, with ai'}</button></div>${ai}<div class="row"><span>course</span><select class="txt" data-pv="cls"><option value=""${PASTE.cls ? '' : ' selected'}>${PASTE.rows.some(r => r.c) ? 'from the list' : '–'}</option>${courseList().map(c => `<option value="${esc(c.code)}"${PASTE.cls === c.code ? ' selected' : ''}>${esc(spaceCode(c.code))}</option>`).join('')}</select></div>
    <div class="pvbox"><textarea class="txt" id="pv-text" data-pv="text" rows="6" spellcheck="false" aria-label="schedule">${esc(PASTE.text)}</textarea></div>
    <div id="pv-list">${pasteRowsHtml()}</div>
    <div class="aeft"><span></span><button class="btn tint" id="pv-go" data-act="pv-go"${g.ok ? '' : ' disabled'}>${PASTE.busy ? 'adding…' : g.n ? 'add ' + g.n : 'add'}</button></div>`;
}
function pasteRefresh(list) { if (list) { const l = $('pv-list'); if (l) l.innerHTML = pasteRowsHtml(); } const b = $('pv-go'), g = pasteGo(); if (b) { b.disabled = !g.ok; b.textContent = g.n ? 'add ' + g.n : 'add'; } }
function pasteAdd() {
  const g = pasteGo(); if (!g.ok) return; const cls = PASTE.cls, rows = PASTE.rows.filter(r => r.on && r.name.trim() && r.due).map(r => ({ name: r.name.trim(), className: r.c || cls, type: r.type.trim().toUpperCase(), due: r.due, outOf: r.out == null ? '' : r.out }));
  PASTE.busy = true; renderPop();
  const local = () => rows.forEach((r, i) => { const a = { r: 0, n: r.name, c: r.className, y: r.type, t: fromYmd(r.due), d: false, g: '', o: r.outOf === '' ? null : r.outOf }; data.assignments.push(a); setOv(a, {}, true); });
  if (DEMO) { local(); PASTE = null; closePop(); toast('added ' + rows.length); return changed(); }
  post({ action: 'add_many', rows }).then(() => { local(); PASTE = null; closePop(); toast('added ' + rows.length); changed(); setTimeout(() => load(true), 1500); })
    .catch(e => { if (PASTE) PASTE.busy = false; renderPop(); toast('couldn’t add: ' + (e.message || e)); });
}
function newsHtml() { const own = isOwner(); return window.newsFor(own).map(([d, xs]) => `<div class="nwd">${esc(d)}</div>` + xs.map(x => `<div class="row nwx"><span>${esc(x.t)}${window.newsTag(x, own).map(g => ` <span class="ntag">${esc(g)}</span>`).join('')}</span></div>`).join('')).join('') || '<div class="row"><span class="muted">nothing yet</span></div>'; }
// assignment editor (dashboard): every field saves as you change it, same as the sheet
let AEA = null;
function asgCur() { const A = (data && data.assignments) || []; if (AEA && A.includes(AEA)) return AEA; const x = AEA && A.find(y => y.r === AEA.r); if (x) AEA = x; return x || null; }
function asgBody() {
  const a = asgCur(); if (!a) return '<div class="row"><span class="muted">–</span></div>';
  const cs = courseList().map(c => c.code).concat(EXTRA);
  return `<div class="aefm"><input class="txt aenm" data-ae="n" maxlength="120" autocomplete="off" spellcheck="false" value="${esc(a.n)}" aria-label="name">
    <div class="row"><span>course</span><select class="txt" data-ae="c" style="color:${ink(colorFor(a.c))};font-weight:700">${classOptions(a.c)}</select></div>
    <div class="row"><span>type</span><input class="txt aesm" data-ae="y" maxlength="8" autocomplete="off" value="${esc(a.y || '')}" style="text-transform:uppercase"></div>
    <div class="row"><span>due</span><input class="txt" type="date" data-ae="t" value="${a.t ? ymd(a.t) : ''}"></div>
    <div class="row"><span>grade</span><span class="aeg"><input class="txt aesm" data-ae="g" autocomplete="off" value="${esc(a.gf || (a.g == null ? '' : String(a.g)))}" aria-label="grade"><i>/</i><input class="txt aesm" data-ae="o" autocomplete="off" value="${a.o == null ? '' : esc(String(a.o))}" aria-label="out of"></span></div>
    <div class="row"><span>done</span><label class="sw"><input type="checkbox" data-ae="d"${a.d ? ' checked' : ''}><i></i></label></div>
    <div class="aeft"><button class="btn aedel" data-act="ae-del">delete</button><button class="btn tint" data-act="popdone">done</button></div></div>`;
}
function renderPop() {
  const box = $('pop'); if (!box || !POP) return; box.classList.toggle('wmod', POP === 'wedit' || POP === 'sedit'); box.classList.toggle('asg', POP === 'asg'); box.classList.toggle('paste', POP === 'paste' || POP === 'past'); box.classList.toggle('smore', POP === 'sheetmore'); const body = popBody(POP);
  box.innerHTML = `<div class="pophd"><span>${(POP === 'asg' ? (a => a ? `<b style="color:${ink(colorFor(a.c))}">${esc(spaceCode(a.c))}</b>` : '')(asgCur()) : ({ greet: 'greeting', cal: 'calendars', cd: 'countdown', var: 'variable', new: 'what’s new', paste: 'import assignments', gadd: 'add a widget', gplus: 'add a widget', addasg: 'add assignment', sheetmore: 'sheet', letter: (l => l ? 'letter from ' + esc(l.name) : 'letter')(lettersList().find(x => x.id === LT.id)), wedit: (t => t ? esc(wName(gCur(t))) : '')(gTile(GSEL)), sedit: 'edit stack', write: 'write a letter', past: 'earlier semesters', mdpick: 'link to', gtile: (t => t ? esc(wName(gCur(t))) : '')(gTile(GSEL)) })[POP])}</span>${POP === 'asg' || POP === 'addasg' ? '' : `<button class="link" data-act="popdone">${POP === 'paste' ? 'cancel' : 'done'}</button>`}</div><div class="set popset">${body}</div>`;
}
