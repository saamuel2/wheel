    // ———— settings, organised like ios: a list of sections with icons, each opening its own page ————
    let SPAGE = '', SPTOP = 0, SQ = '';   // SQ: what's typed in the settings search
    // settings pages move like an iPhone navigation stack: in from the right, back to the left, and a swipe from the left edge goes back
    function pageAnim(cls) { const v = $('view-settings'); if (!v || !PMOTION) return; v.classList.remove('pg-in', 'pg-back'); void v.offsetWidth; v.classList.add(cls); setTimeout(() => v.classList.remove(cls), 420); }
    function pushPage(k) { const sc = $('scroll-container'); SPTOP = sc ? sc.scrollTop : 0; SPAGE = k; renderSettings(); if (sc) sc.scrollTop = 0; pageAnim('pg-in'); if (window.setBarUpd) setBarUpd(); }
    function popPage(swiped) { SPAGE = ''; renderSettings(); const sc = $('scroll-container'); if (sc) sc.scrollTop = SPTOP; if (!swiped) pageAnim('pg-back'); if (window.setBarUpd) setBarUpd(); }
    (function () {
      let x0 = null, y0 = 0, dx = 0, lock = '', v = 0, lx = 0, lt = 0; const W = () => window.innerWidth;
      document.addEventListener('touchstart', e => { const vw = $('view-settings'); x0 = null;
        if (!SPAGE || !vw || !vw.offsetParent || e.touches.length !== 1 || e.touches[0].clientX > 24) return;
        x0 = lx = e.touches[0].clientX; y0 = e.touches[0].clientY; lt = performance.now(); dx = 0; lock = ''; v = 0; }, { passive: true });
      document.addEventListener('touchmove', e => { if (x0 === null) return; const t = e.touches[0], d = t.clientX - x0, now = performance.now();
        if (!lock) { if (Math.abs(d) < 8 && Math.abs(t.clientY - y0) < 8) return; lock = Math.abs(d) > Math.abs(t.clientY - y0) ? 'x' : 'y'; }
        if (lock !== 'x') { x0 = null; return; } if (e.cancelable) e.preventDefault();
        dx = Math.max(0, d); v = (t.clientX - lx) / Math.max(1, now - lt); lx = t.clientX; lt = now;
        const vw = $('view-settings'); vw.style.transition = 'none'; vw.style.transform = `translateX(${dx}px)`; vw.style.boxShadow = '-12px 0 30px rgba(0,0,0,.08)'; }, { passive: false });
      document.addEventListener('touchend', () => { if (x0 === null) return; x0 = null; if (lock !== 'x') return; const vw = $('view-settings');
        const go = dx > W() * .35 || (v > .5 && dx > 40);
        vw.style.transition = 'transform .32s cubic-bezier(.2,.8,.2,1)'; vw.style.transform = go ? `translateX(${W()}px)` : '';
        setTimeout(() => { vw.style.transition = ''; vw.style.transform = ''; vw.style.boxShadow = ''; if (go) { haptic(); popPage(true); pageAnim('pg-fade'); } }, go ? 300 : 340); });
    })();
    const SI = {
      friends: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.2c2.6.1 4.1 1.6 4.5 4.3"/>',
      account: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/>',
      appearance: '<path d="M12 3a9 9 0 1 0 0 18z" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
      widgets: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
      courses: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
      feedback: '<path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
      about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
      semesters: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
      moodle: '<path d="M4 13.5L6.6 6h10.8l2.6 7.5V18H4z"/><path d="M4 13.5h4.6l1.2 2.2h4.4l1.2-2.2H20"/>' };
    const SPAGES_ALL = [[['account', 'account', '#4E9BD1'], ['friends', 'friends', '#D99A3C']], [['appearance', 'appearance', '#7C83E8'], ['widgets', 'widgets', '#2FB9A4']], [['semesters', 'semesters', '#3AA7C8'], ['moodle', 'integrations', '#9A78D8'], ['courses', 'courses', '#4FAE5B']], [['feedback', 'feedback', '#E06B8B'], ['about', 'about', '#C98557']]];
    const SPAGESf = () => SPAGES_ALL;
    const stile = (k, c) => `<span class="stile" style="background:${c}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SI[k]}</svg></span>`;
    const CHART_COLS = { default: ['#0A84FF', '#D9714A', '#9A62D8'], light: ['#007AFF', '#D9714A', '#8A5AC8'], elegant: ['#2E7D52', '#5A62B8', '#B8608F'], moody: ['#78A04A', '#CC5C7C', '#6C8BDA'] };
    function gpaSeries() {
      const out = []; let P = 0, H = 0, P2 = 0; const L = appData && appData.grades;
      termsOf().forEach(t => { let pts = 0, hrs = 0, pts2 = 0;
        if (t.id === (appData && appData.term) && L && !appData.historyOnly && t.status !== 'finished') (L.courses || []).forEach(c => { const cr = +c.credits; if (cr > 0 && c.gp != null && !c.passFail) { pts += c.gp * cr; pts2 += Math.min(c.gp, 4) * cr; hrs += cr; } });
        else termReport(t).rows.forEach(r => { if (r.hours > 0 && r.gp != null && r.gp !== '') { pts += r.gp * r.hours; pts2 += Math.min(r.gp, 4) * r.hours; hrs += r.hours; } });
        if (!hrs) return; P += pts; H += hrs; P2 += pts2; out.push({ hours: H, termHours: hrs, name: t.name, id: t.id, term: pts / hrs, overall: P / H, unw: P2 / H, live: t.id === (appData && appData.term) }); });
      return out;
    }
    function gpaChart() {
      const S = gpaSeries(), C0 = CHART_COLS[THEME] || CHART_COLS.default, C = pChartCols(C0), ser = [['term', 'term', C[0], gpaDash('term')], ['overall', 'overall', C[1], gpaDash('overall')], ['unw', 'unweighted', C[2], gpaDash('unw')]].filter(x => x[0] !== 'unw' || SCHOOL().aplus);   // no a+ (unc): "unweighted" would be the same line
      if (!S.length) return '<div class="group"><div class="task srow"><span class="tg">–</span></div></div>';
      const W = 340, Hh = 190, l = 30, r = 40, top = 10, bot = 24, vals = S.flatMap(x => [x.term, x.overall, x.unw]);
      const lo = Math.min(3.6, Math.floor((Math.min(...vals) - .05) * 5) / 5), hi = Math.max(4.4, Math.ceil((Math.max(...vals) + .05) * 5) / 5), n = S.length;
      const X = i => n === 1 ? (l + W - r) / 2 : l + i * (W - l - r) / (n - 1), Y = v => top + (hi - v) / (hi - lo) * (Hh - top - bot), gs = hi - lo > 1.2 ? .4 : .2, grid = [];
      for (let g = Math.ceil(lo / gs - 1e-9) * gs; g <= hi + 1e-9; g += gs) grid.push(`<line x1="${l}" x2="${W - r}" y1="${Y(g)}" y2="${Y(g)}" class="cgrid"/><text x="${l - 6}" y="${Y(g) + 3.5}" class="cax" text-anchor="end">${g.toFixed(1)}</text>`);
      const last = S[n - 1], labs = ser.map(([k, , c]) => ({ v: last[k], y: Y(last[k]), c })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 12) labs[i].y = labs[i - 1].y + 12;
      const short = s => String(s).replace(/^(fall|spring|summer|winter)\s*(\d{2})?(\d{2})$/i, (m, a, b, y) => a.slice(0, 2) + ' ' + y);
      return `<div class="group gchart"><div class="cleg">${ser.map(([k, lab, c, dash]) => `<span>${a11yOn('pat') ? gpaKey(k, c) : `<i class="${dash ? 'dash' : ''}" style="--c:${c}"></i>`}${lab}</span>`).join('')}</div>
        <svg viewBox="0 0 ${W} ${Hh}" class="csvg" role="img" aria-label="gpa by semester">${grid.join('')}${S.map((x, i) => `<text x="${X(i)}" y="${Hh - 6}" class="cax" text-anchor="middle">${esc(n > 5 ? short(x.name) : x.name)}</text>`).join('')}
        ${ser.map(([k, , c, dash]) => `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''} points="${S.map((x, i) => X(i) + ',' + Y(x[k])).join(' ')}"/>` + S.map((x, i) => gpaMark(k, X(i), Y(x[k]), 3.5, c, ' stroke="var(--card)" stroke-width="1.5"')).join('')).join('')}
        ${labs.map(o => `<text x="${W - r + 7}" y="${o.y + 3.5}" class="cval" fill="${o.c}">${o.v.toFixed(2)}</text>`).join('')}</svg>
        <div class="gkeys">${[['overall', last.overall.toFixed(3)], ['unweighted', last.unw.toFixed(3)], ['hours', String(last.hours)], [last.live ? 'this term' : last.name, last.term.toFixed(3)]].filter(x => x[0] !== 'unweighted' || SCHOOL().aplus).map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div></div>`;
    }
    function semPage() {
      const T = termsOf().slice().reverse(), S = gpaSeries(), on = appData && appData.term;
      const list = T.length ? '<div class="grp">semesters</div><div class="group">' + T.map(t => { const g = S.find(x => x.id === t.id), st = t.id === on ? 'open' : t.status === 'current' ? 'current' : t.status === 'finished' || !t.sheet ? 'finished' : 'upcoming';
        const hrs = t.id === on ? ((appData.grades && appData.grades.courses) || []).reduce((a, c) => a + (+c.credits > 0 ? +c.credits : 0), 0) : termReport(t).total;
        return `<button class="lrow" data-term="${esc(t.id)}" style="color:var(--text)"><span class="smt"><b>${esc(t.name)}</b><span class="tg">${st}${hrs ? ' · ' + hrs + ' hours' : ''}</span></span><span class="push tg">${g ? g.term.toFixed(2) : '–'} ${IC.r}</span></button>`; }).join('') + '</div>' : '';
      let hist = '';
      T.forEach(t => { const rows = t.id === on && appData.grades && !appData.historyOnly ? (appData.grades.courses || []).map(c => ({ code: c.code, name: cname(c), grade: c.raw, letter: c.letter })) : termReport(t).rows.map(r => ({ code: String(r.code).replace(/\s+/g, '').toLowerCase(), name: r.name, grade: r.grade, letter: r.letter }));
        if (!rows.length) return;
        hist += `<div class="grp">${esc(t.name)}</div><div class="group">` + rows.map(r => `<div class="task srow"><span class="hcn"><b style="color:${ink(colorFor(r.code))}">${esc(r.code)}</b> ${esc(r.name || '')}</span><span class="gcols tg"><span class="gn">${r.grade != null && r.grade !== '' ? (isNaN(+r.grade) ? esc(r.grade) : (+r.grade).toFixed(2)) : '–'}</span><span class="gl">${esc(r.letter || '')}</span></span></div>`).join('') + '</div>'; });
      return '<div class="grp" style="margin-top:0">gpa</div>' + gpaChart() + list + hist;
    }
    function mdPage() {
      if (!MD && !MDLOAD && !MDERR) setTimeout(loadMoodle, 0);
      const d = mdData(), r = (k, v) => `<div class="task srow"><span>${k}</span><span class="tg">${v}</span></div>`;
      let h = '<div class="grp" style="margin-top:0">connection</div><div class="group">' + r('last check', MD && MD.pulled ? dayLabel(MD.pulled) + ' ' + fmtT(MD.pulled) : MDERR ? esc(MDERR) : '–') + r('checks', MD && MD.err ? 'last check failed' : CLOUD() || DEMO ? 'whenever the app is open' : 'hourly, 6am–midnight') + '</div>';
      if (MD && !MD.connected && !(MD.rows || []).length) return h + '<div class="foot">moodle isn’t connected. connect it on the computer, in settings › moodle, with your school’s moodle address and key. nothing here ever changes moodle.</div>';
      if (!d) return h;
      const byC = {}; d.forums.forEach(f => (byC[f.code] = byC[f.code] || []).push(f));
      h += '<div class="grp">forums in announcements</div><div class="group">' + Object.keys(byC).sort((a, b) => (mdCourseOk(b) - mdCourseOk(a)) || a.localeCompare(b)).map(code => byC[code].map(f =>
        `<div class="task srow"><span class="hcn"><i class="cdot2" style="background:${colorFor(code)}"></i>${esc(code)} ${esc(f.title)}</span><label class="sw"><input type="checkbox" data-mdf="${esc(f.id)}"${forumOn(f) ? ' checked' : ''}><i></i></label></div>`).join('')).join('') + '</div>';
      const linked = d.items.filter(it => mdSt('i:' + it.key).link && !mdSt('i:' + it.key).arch);
      h += `<div class="grp">linked assignments · ${linked.length}</div><div class="group">` + (linked.length ? linked.map(it => `<div class="task srow"><span class="hcn"><i class="cdot2" style="background:${colorFor(it.code)}"></i>${esc(it.title)}<span class="tg"> → ${esc(mdSt('i:' + it.key).link.n)}</span></span><button class="rm" data-munlink="${esc(it.key)}">unlink</button></div>`).join('') : r('–', '')) + '</div>';
      const arch = d.items.filter(it => mdSt('i:' + it.key).arch);
      h += `<div class="grp">archived · ${arch.length}</div><div class="group">` + (arch.length ? arch.map(it => `<div class="task srow"><span class="hcn"><i class="cdot2" style="background:${colorFor(it.code)}"></i>${esc(it.title)}</span><button class="rm" data-munarch="${esc(it.key)}" style="color:var(--tint)">restore</button></div>`).join('') : r('–', '')) + '</div>';
      return h;
    }
    function setPage(P) {
      const title = $('set-title'), back = $('set-back');
      const all = SPAGESf().flat(), cur = all.find(x => x[0] === SPAGE);
      if (title) title.textContent = cur ? cur[1] : 'settings'; if (back) back.hidden = !cur;
      if (!cur) {
        const crs = ((appData && appData.grades && appData.grades.courses) || []).reduce((a, c) => a + (+c.credits > 0 ? +c.credits : 0), 0), t = termNow();
        const sum = { appearance: THEME === 'default' ? 'dark' : THEME, widgets: PG.tiles.length + ' on the dashboard', semesters: t ? t.name : '', moodle: MD && MD.pulled ? 'checked ' + fmtT(MD.pulled) : '', courses: appData && appData.setup ? appData.setup.length + '' : '', feedback: ISS.length ? String(ISS.length) : '', about: BUILD.split(' ')[0], account: isOwner() ? 'owner' : ((appData && appData.account && appData.account.email) || '').split('@')[0] };
        const PF = appData && appData.profile, nm = String((PF && PF.name) || GR.name || '').toLowerCase();
        return `<label class="ssearch"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="sset-q" type="search" placeholder="search" autocomplete="off" autocapitalize="off" value="${esc(SQ)}" aria-label="search settings"></label><div id="sset-res">${SQ ? sSearch(SQ) : ''}</div><div id="sset-main"${SQ ? ' hidden' : ''}>` + `<div class="group sme"><span class="av">${PF && PF.photo ? `<img src="${esc(PF.photo)}" alt="" data-i="${esc(nm[0] || '')}" referrerpolicy="no-referrer">` : esc(nm[0] || '–')}</span><span><b>${esc(nm || 'you')}</b><span class="tg">${esc(t ? t.name : '')}${crs ? ' · ' + crs + ' hours' : ''}</span></span></div>` +
          SPAGESf().map(g => '<div class="group sgroup">' + g.map(([k, l, c]) => `<button class="lrow srow2" data-spage="${k}">${stile(k, c)}<span class="sl">${l}</span><span class="push tg">${esc(sum[k] || '')} ${IC.r}</span></button>`).join('') + '</div>').join('') + '</div>';
      }
      if (SPAGE === 'account') return acctPage();
      if (SPAGE === 'friends') return friendsPage();
      if (SPAGE === 'appearance') return P.th;
      if (SPAGE === 'widgets') return '<div class="group" style="margin-top:0"><button class="lrow" data-parr="1">arrange widgets</button></div>' + P.wg + pWidgetRows() +
        (CLOUD() ? '<div class="grp">google calendar</div><div class="group"><button class="lrow" id="p-cal" style="color:' + (Cloud.has('cal') ? 'var(--red)' : 'var(--tint)') + '">' + (Cloud.has('cal') ? 'disconnect google calendar' : 'connect google calendar') + '</button></div><div class="foot" style="margin:6px 16px 0">' +
          (Cloud.has('cal') ? 'next up shows your events. the app only reads them, on this phone.' : 'show your google calendar events in next up. google asks you to allow it, then brings you back. the app only reads your calendar.') + '</div>' : '');
      if (SPAGE === 'semesters') return semPage();
      if (SPAGE === 'moodle') return mdPage();
      if (SPAGE === 'courses') return P.cs.replace('<div class="grp">', '<div class="grp" style="margin-top:0">') + (DEMO || !appData || appData.historyOnly ? '' : '<div class="group gap-top"><button class="lrow" id="c-add">add a course from its syllabus</button></div><div class="foot blurb">an ai reads the syllabus and fills in the course, how it’s graded and its due dates.</div>');
      if (SPAGE === 'feedback') return (CLOUD() ? '<div class="foot blurb" style="margin:0 16px 10px">feedback about the app goes here: anything confusing, broken or missing, or an idea. (for notes about your classes, add an assignment instead.)</div>' : DEMO ? '<div class="foot blurb" style="margin:0 16px 10px">in the real app, notes here reach the person who builds it. in the demo they stay on this device.</div>' : '<div class="foot blurb" style="margin:0 16px 10px">notes go to your notes tab, and the morning feedback task works through them.</div>') + P.iss.replace('<div class="grp">', '<div class="grp" style="margin-top:0">') + (isOwner() && !DEMO ? ffbPage() : '');
      return P.info.replace('<div class="grp">', '<div class="grp" style="margin-top:0">');
    }
    document.addEventListener('click', e => {
      const sp = e.target.closest && e.target.closest('[data-spage]'); if (sp) { return pushPage(sp.dataset.spage); }
      if (e.target.closest && e.target.closest('#set-back')) { return popPage(); }
      if (e.target.closest && e.target.closest('[data-parr]')) { const it = document.querySelector('.nav-item[data-target="view-dashboard"]'); if (it) it.click(); setTimeout(() => pgEdit(true), 250); return; }
      const ul = e.target.closest && e.target.closest('[data-munlink]'); if (ul) { const k = 'i:' + ul.dataset.munlink; mdSet(k, Object.assign({}, mdSt(k), { link: null })); renderSettings(); return; }
      const ua = e.target.closest && e.target.closest('[data-munarch]'); if (ua) { const k = 'i:' + ua.dataset.munarch; mdSet(k, Object.assign({}, mdSt(k), { arch: 0 })); renderSettings(); return; }
    });
    document.addEventListener('change', e => { const f = e.target.dataset && e.target.dataset.mdf; if (f && e.target.closest('#settings-card')) { mdSet('f:' + f, { on: e.target.checked ? 1 : 0 }); } });

    let RE = null, rsT = null;
    const RLET = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'];
    const COMBINE = ['average', 'points', 'each own share', 'attendance', 'extra → final grade', 'extra → category', 'extra → items', 'extra → extra items'];
    const OPTS = { 'extra → final grade': ['up to'], 'extra → category': ['to', 'up to'], 'extra → items': ['to', 'which', 'up to'], 'extra → extra items': ['to'], attendance: ['free absences', 'per absence'] };
    const optsFor = comb => OPTS[comb] || ['replaced by', 'round to'];
    function cutParse(t) { const c = (window.SheetRules && SheetRules.parseCutoffs(t)) || {}; const o = {}; RLET.forEach(L => o[L] = c[L] != null ? c[L] : ''); return o; }
    const cutJoin = o => RLET.filter(L => String(o[L]).trim() !== '').map(L => L + ' ' + String(o[L]).trim()).join(', ');
    function reState() {   // what gets saved: head with cutoffs + other folded back in
      const head = Object.assign({}, RE.head); head.cutoffs = cutJoin(RE.cut);
      return { cfg: RE.cfg, head, cats: RE.cats.map(c => { const o = Object.assign({}, c.opt); const keep = optsFor(c.combine); Object.keys(o).forEach(k => { if (['to', 'which', 'up to', 'replaced by', 'round to', 'free absences', 'per absence'].includes(k) && !keep.includes(k)) delete o[k]; });
        return { name: c.name, type: c.type, weight: c.weight, items: c.items, combine: c.combine, drop: c.drop, map: c.map, until: c.until, other: kvJoin(o) }; }) };
    }
    function openRules(code) {
      const x = appData && (appData.setup || []).find(y => y.code === code); if (!x || x.layout !== 'blocks') return;
      RE = { code, cfg: { name: x.cfg ? x.cfg.name : '', credits: x.cfg ? x.cfg.credits : '' }, head: Object.assign({}, x.head), cut: cutParse(x.head.cutoffs),
        cats: x.cats.map(c => Object.assign({}, c, { opt: kvParse(c.other), combine: String(c.combine || 'average').toLowerCase() })), saving: false, err: '' };
      ['grade by', 'entered as'].forEach(k => { RE.head[k] = String(RE.head[k] || (k === 'grade by' ? 'weights' : 'percent')).toLowerCase(); });
      RE.orig = JSON.stringify(reState());
      $('r-title').textContent = code; renderRules(); $('r-body').scrollTop = 0; clearTimeout(rsT);
      $('scrim').style.display = 'block'; $('rsheet').style.display = 'flex'; void $('rsheet').offsetHeight;
      $('scrim').classList.add('show'); $('rsheet').classList.add('show');
    }
    function closeRules() {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      $('rsheet').classList.remove('show'); $('scrim').classList.remove('show'); RE = null;
      rsT = setTimeout(() => { $('rsheet').style.display = 'none'; $('scrim').style.display = 'none'; }, 460);
    }
    function rulesItems() {
      const pad = n => String(n).padStart(2, '0'), ymd = ms => { const x = new Date(ms); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
      const ab = {}; (appData.attendance || []).forEach(x => ab[String(x.code).toLowerCase()] = x.dates.length);
      return { items: (appData.assignments || []).map(a => ({ name: a.n, cls: a.c, type: a.y, due: ymd(a.t), grade: a.g === '' ? null : a.g, possible: a.o })), ctx: { absences: ab } };
    }
    function rulesPreview() {
      const box = $('r-prev'); if (!box || !RE) return;
      const st = reState();
      try {
        const t = SheetRules.tables([{ code: RE.code, head: st.head, cats: st.cats }]), r = SheetRules.fromSheet(t.courses, t.cats)[0], I = rulesItems(), g = r ? Engine.grade(r, I.items, I.ctx) : null;
        const now = appData.grades && appData.grades.courses.find(c => c.code === RE.code);
        box.innerHTML = `<div><div class="k">with these rules</div><div class="v">${g && g.value != null ? '<span class="gp">' + esc(g.letter || '–') + '</span><span class="gp">' + f2(g.value) + '</span>' : '–'}</div></div><div><div class="k">right now</div><div class="v" style="color:var(--sub)">${now && now.raw != null ? '<span class="gp">' + esc(now.letter || '–') + '</span><span class="gp">' + f2(now.raw) + '</span>' : '–'}</div></div>`;
      } catch (x) { box.innerHTML = `<div><div class="k">with these rules</div><div class="v" style="font-size: var(--fs-body);color:#FF453A">doesn’t compute: ${esc(x.message || x)}</div></div>`; }
      const dirty = JSON.stringify(st) !== RE.orig;
      $('r-save').disabled = !dirty || RE.saving; $('r-save').textContent = RE.saving ? 'saving…' : 'save';
      $('r-err').textContent = RE.err || ''; $('r-err').style.display = RE.err ? '' : 'none';
    }
    function renderRules() {
      const R = RE;
      const inp = (path, cur, mode, cls) => `<input data-re="${esc(path)}" value="${esc(cur == null ? '' : cur)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"${mode ? ` inputmode="${mode}"` : ''}${cls ? ` class="${cls}"` : ''}>`;
      const sel = (path, cur, opts) => `<select data-re="${esc(path)}">${opts.map(o => `<option${String(cur).toLowerCase() === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}${opts.includes(String(cur).toLowerCase()) || cur === '' ? '' : `<option selected>${esc(cur)}</option>`}</select>`;
      const fr = (label, ctl) => `<div class="frow"><label>${label}</label>${ctl}</div>`;
      const cats = R.cats.map((c, k) => { const q = f => `cat.${k}.${f}`, extra = /^extra/.test(c.combine);
        return `<div class="grp" data-gk="${k}">${esc(String(c.name || (extra ? 'new extra credit' : 'new category')).toLowerCase())}</div><div class="group">` +
          fr('name', inp(q('name'), c.name)) + fr('type', inp(q('type'), c.type, '', 'up')) + fr('combine by', sel(q('combine'), c.combine, COMBINE)) +
          (extra ? '' : fr('weight', inp(q('weight'), c.weight, 'decimal')) + fr('items', inp(q('items'), c.items, 'numeric')) + fr('drop lowest', inp(q('drop'), c.drop, 'numeric')) +
            fr('score map', inp(q('map'), c.map)) + fr('until graded', inp(q('until'), c.until, 'decimal'))) +
          optsFor(c.combine).map(o => fr(o, o === 'which' ? sel(`opt.${k}.which`, c.opt.which || 'next', ['next', 'lowest']) : inp(`opt.${k}.${o}`, c.opt[o], /up to|absence|round/.test(o) ? 'decimal' : ''))).join('') +
          `<button class="lrow rm" data-rrm="${k}">remove</button></div>`; }).join('');
      $('r-body').innerHTML = `<div class="group rprev" id="r-prev"></div><div class="rerr" id="r-err" style="display:none"></div>
        <div class="grp">basics</div><div class="group">${fr('name', inp('cfg.name', R.cfg.name))}${fr('credit hours', inp('cfg.credits', R.cfg.credits, 'decimal'))}${fr('course code', `<span class="push tg">${esc(R.code)}</span>`)}</div>
        <div class="grp">grading</div><div class="group">${fr('grade by', sel('head.grade by', R.head['grade by'], ['weights', 'points']))}${fr('entered as', sel('head.entered as', R.head['entered as'], ['percent', 'points']))}${fr('final from', sel('head.final from', R.head['final from'] || 'percent', ['percent', 'grade points']))}
          ${fr('round to', inp('head.round to', R.head['round to'], 'numeric'))}${fr('pass at', inp('head.pass at', R.head['pass at'], 'decimal'))}${fr('drop lowest across', inp('head.drop lowest across', R.head['drop lowest across']))}</div>
        <div class="grp">cutoffs</div><div class="group rcut">${RLET.map(L => `<label>${L}<input data-re="cut.${L}" value="${esc(R.cut[L])}" inputmode="decimal" autocomplete="off"></label>`).join('')}</div>
        ${cats}<div class="gap-top group"><button class="lrow" data-radd="cat">add category</button><button class="lrow" data-radd="extra">add extra credit</button></div>`;
      rulesPreview();
    }
    function reSet(path, v) {
      const i = path.indexOf('.'), a = path.slice(0, i), rest = path.slice(i + 1);
      if (a === 'cfg') RE.cfg[rest] = v; else if (a === 'head') RE.head[rest] = rest === 'final from' && v === 'percent' ? '' : v; else if (a === 'cut') RE.cut[rest] = v;
      else { const j = rest.indexOf('.'), k = +rest.slice(0, j), f = rest.slice(j + 1); if (a === 'cat') RE.cats[k][f] = f === 'type' ? v.toUpperCase() : v; else RE.cats[k].opt[f] = v; }
      RE.err = '';
    }
    $('r-body').addEventListener('input', e => { const t = e.target, path = t.dataset && t.dataset.re; if (!path || !RE) return; reSet(path, t.value); if (/\.combine$/.test(path)) renderRules(); else { const m = path.match(/^cat\.(\d+)\.name$/); if (m) { const h = $('r-body').querySelector(`[data-gk="${m[1]}"]`); if (h) h.textContent = (t.value || 'new category').toLowerCase(); } rulesPreview(); } });
    $('r-body').addEventListener('click', e => {
      if (!RE) return; const rm = e.target.closest('[data-rrm]'), ad = e.target.closest('[data-radd]');
      if (rm) { RE.cats.splice(+rm.dataset.rrm, 1); renderRules(); }
      if (ad) { RE.cats.push({ name: '', type: '', weight: '', items: '', combine: ad.dataset.radd === 'extra' ? 'extra → final grade' : 'average', drop: '', map: '', until: '', opt: {} }); renderRules(); const b = $('r-body'); b.scrollTop = b.scrollHeight; }
    });
    $('r-cancel').addEventListener('click', closeRules);
    $('r-save').addEventListener('click', () => {
      if (!RE || RE.saving) return; const R = RE, st = reState(); R.saving = true; R.err = ''; rulesPreview();
      const body = { token: TOKEN, term: termQ(), action: 'course_save', code: R.code, cfg: st.cfg, head: st.head, cats: st.cats };
      const done = () => { const x = (appData.setup || []).find(y => y.code === R.code);
        if (x) { x.head = st.head; x.cats = st.cats; if (x.cfg) { x.cfg.name = R.cfg.name; x.cfg.credits = R.cfg.credits; } }
        if (RE === R) closeRules(); renderSettings(); showUndo('saved ' + R.code, false); setTimeout(hideUndo, 2600); if (!DEMO) fetchData(true); };
      if (DEMO) { done(); return; }
      apiSend(body, null, true)
        .then(j => { if (!j || !j.ok) throw new Error((j && j.error) || 'couldn’t save'); done(); })
        .catch(err => { R.saving = false; R.err = String(err.message || err); if (RE === R) rulesPreview(); });
    });
    $('settings-card').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.cal) { toggleCal(e.target.dataset.cal); return; } const k = e.target.dataset && e.target.dataset.gr; if (!k) return; GR[k] = k === 'rand' ? e.target.checked : e.target.value; saveGR(); GP.key = ''; setGreeting(); });
    $('settings-card').addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.cd; if (!k) return; CD[k] = e.target.value; saveCD(); if (e.target.blur) e.target.blur(); renderSide(); if (k === 'mode') renderSettings(); });
    $('settings-card').addEventListener('click', e => { if (e.target.id === 'btn-sync') fetchData(); if (e.target.id === 'btn-loc') { locAsked = false; withLoc(loadWx2, true); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { setGreeting(); renderSide(); fetchData(true, true); loadWx(); if (!busy()) checkUpdate(); } });
    addEventListener('pageshow', e => { if (e.persisted) fetchData(true, true); }); addEventListener('online', () => fetchData(true, true));
    // Large title -> inline title when scrolled (iOS navigation bar behavior)
    $('scroll-container').addEventListener('scroll', () => $('topbar').classList.toggle('show', $('scroll-container').scrollTop > 34), { passive: true });
    const scrollPos = {}; let scrollView = 'view-dashboard';
    $('scroll-container').addEventListener('scroll', () => { scrollPos[scrollView] = $('scroll-container').scrollTop; }, { passive: true });
    navItems.forEach(item => item.addEventListener('click', () => {
      if (gpaShown && TOKEN) { gpaShown = false; renderGrades(); }
      const sc = $('scroll-container'), same = scrollView === item.dataset.target;
      scrollView = item.dataset.target;
      if (same) sc.scrollTo({ top: 0, behavior: 'smooth' }); else sc.scrollTop = scrollPos[scrollView] || 0;
      $('topbar').classList.toggle('show', sc.scrollTop > 34);
      $('tb-title').textContent = item.dataset.target === 'view-dashboard' ? 'dashboard' : document.querySelector('#' + item.dataset.target + ' h1').textContent; document.title = item.dataset.target === 'view-dashboard' ? 'assignments' : 'assignments – ' + $('tb-title').textContent; $('topbar').dataset.v = item.dataset.target;
    }));


    // ———— ios touches: search, the bar that appears as you scroll, tap the tab again to go back to the top ————
    const SKEYS = { account: 'account sign in google email invite name photo start over erase sign out', friends: 'friends add friend race letters requests', appearance: 'appearance theme dark light elegant moody accent color background picture glass motion animations help text size contrast accessibility',
      widgets: 'widgets greeting calendars arrange dashboard budget countdown race letters news google calendar', semesters: 'semesters gpa report card finish semester new semester grades history', moodle: 'integrations moodle canvas links archive forums announcements',
      courses: 'courses grading rules weights credit hours colors', feedback: 'feedback notes issues send', about: 'about version build update what’s new' };
    function sSearch(q) { const all = SPAGESf().flat(), w = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const hits = all.filter(([k, l]) => w.every(x => (l + ' ' + (SKEYS[k] || '')).includes(x)));
      return hits.length ? '<div class="group sgroup">' + hits.map(([k, l, c]) => { const m = (SKEYS[k] || '').split(' ').find(x => w.some(y => x.includes(y)) && x !== l); return `<button class="lrow srow2" data-spage="${k}">${stile(k, c)}<span class="sl">${l}${m ? `<span class="tg" style="display:block;font-size:var(--fs-footnote)">${esc(m)}</span>` : ''}</span><span class="push tg">${IC.r}</span></button>`; }).join('') + '</div>' : '<div class="foot" style="margin:18px 16px">no results</div>'; }
    document.addEventListener('input', e => { if (e.target.id !== 'sset-q') return; SQ = e.target.value; const r = $('sset-res'), m = $('sset-main'); if (r) r.innerHTML = SQ.trim() ? sSearch(SQ) : ''; if (m) m.hidden = !!SQ.trim(); });
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#sset-res [data-spage]')) { SQ = ''; } }, true);
    // the bar: inside a page, a round glass ‹ on the left all the time; the page's name fades into the middle once its big title scrolls away
    (() => { const bar = document.createElement('div'); bar.id = 'set-bar'; bar.className = 'setbar'; bar.innerHTML = '<button class="sbk" aria-label="back to settings"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><b></b><span></span>'; document.body.appendChild(bar);
      const sc = $('scroll-container'), upd = () => { const v = $('view-settings'), here = !!(v && v.classList.contains('active')), sub = here && !!SPAGE, scr = here && sc && sc.scrollTop > 48;
        bar.classList.toggle('on', sub || !!scr); bar.classList.toggle('sub', sub); bar.classList.toggle('scr', !!scr); if (v) v.classList.toggle('sub', sub);
        const cur = SPAGESf().flat().find(x => x[0] === SPAGE); bar.querySelector('b').textContent = cur ? cur[1] : 'settings'; };
      if (sc) sc.addEventListener('scroll', upd, { passive: true }); document.addEventListener('click', () => setTimeout(upd, 30)); document.addEventListener('touchend', () => setTimeout(upd, 360));
      const ro = new MutationObserver(() => upd()); const vw = $('view-settings'); if (vw) ro.observe(vw, { attributes: true, attributeFilter: ['class'] });
      bar.querySelector('.sbk').addEventListener('click', () => { if (SPAGE) popPage(); setTimeout(upd, 30); }); window.setBarUpd = upd; })();
    // tapping settings while you're already in it: back to the main list, or up to the top (like any ios tab)
    (() => { const it = document.querySelector('.nav-item[data-target="view-settings"]'); if (!it) return;
      it.addEventListener('click', () => { const v = $('view-settings'); if (!v || !v.classList.contains('active')) return; const sc = $('scroll-container');
        if (SPAGE) popPage(); else if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); }, true); })();
