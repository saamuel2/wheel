    // --- Dashboard side tiles: animated weather + next event ---
    let LOC = { lat: 35.78, lon: -78.64 };   // fallback: Raleigh, NC (used until your phone shares its location)
    let locSaved = false, locAsked = false;
    try { const c = JSON.parse(localStorage.getItem('wheel-loc') || 'null'); if (c && isFinite(c.lat) && isFinite(c.lon)) { LOC = c; locSaved = true; } } catch (e) {}
    function withLoc(cb, force) {
      let before = false; try { before = localStorage.getItem('wheel-loc-asked') === '1'; } catch (e) {}
      if (DEMO || !navigator.geolocation || locAsked || (!force && (locSaved || before))) return cb();
      locAsked = true; try { localStorage.setItem('wheel-loc-asked', '1'); } catch (e) {}
      navigator.geolocation.getCurrentPosition(p => {
        LOC = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; locSaved = true;
        try { localStorage.setItem('wheel-loc', JSON.stringify(LOC)); } catch (e) {}
        cb();
      }, () => cb(), { timeout: 8000, maximumAge: 30 * 60000 });
    }
    const sheetUrlOf = () => { const t = termNow(); return 'https://docs.google.com/spreadsheets/d/' + (t && t.sheet && t.sheet !== 'demo' ? t.sheet : '1qtYm2XQwOKEK4u-cE_PcxbEWTcJYpa8EZ-6ceO_hwJ0') + '/edit'; };   // the open semester's sheet
    let WX = null, EV = null, wxi = 1, WXFAIL = false;
    const WXL = { clear: 'clear', partly: 'partly cloudy', cloudy: 'cloudy', fog: 'foggy', rain: 'rain', snow: 'snow', storm: 'storms' };
    const WXD = [['clear',1,64,69,48],['partly',1,62,68,51],['cloudy',1,57,60,49],['rain',1,52,56,47],['snow',1,28,33,22],['storm',1,71,76,63],['fog',1,45,58,41],['clear',0,50,69,48],['partly',0,54,68,51]];
    const setDemoWx = i => { const d = WXD[i % WXD.length]; WX = { k: d[0], day: d[1], t: d[2], hi: d[3], lo: d[4] }; };
    const untilTxt = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? 'in ' + m + 'm' : m < 1440 ? 'in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : 'later'; };
    // One icon family: same cloud shape, same sun/moon, same precipitation strokes, one palette, shared 100x80 grid
    function fitWx() {   // trim each weather icon's viewBox to what's drawn, so the icon fills its space instead of floating in padding
      document.querySelectorAll('svg.wxart:not([data-fit])').forEach(sv => { try { const b = sv.getBBox(); if (!b.width || !b.height) return; const p = 3;
        sv.setAttribute('viewBox', `${b.x - p} ${b.y - p} ${b.width + p * 2} ${b.height + p * 2}`); sv.dataset.fit = '1'; } catch (e) {} });
    }
    // weather scene: a small landscape window on the right of the weather widget; faded long into the card so it's a suggestion, not a picture
    // drawn in a 160 × 138 box anchored to the right edge; sky follows the condition and day/night; motion is CSS (off with reduced motion)
    function loadWx() { withLoc(loadWx2); setTimeout(() => { if (!WX && !WXFAIL) { WXFAIL = true; renderSide(); } }, 12000); }   // no weather after 12 s: show – (it still fills in if it arrives)
    function loadWx2() {
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + LOC.lat + '&longitude=' + LOC.lon + '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto&forecast_days=1')
        .then(r => r.json()).then(j => { WX = { t: Math.round(j.current.temperature_2m), k: wxKind(j.current.weather_code), day: !!j.current.is_day, hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) }; WXFAIL = false; renderSide(); }).catch(() => { WXFAIL = true; renderSide(); });
    }
    // countdown settings (2.23)
    const CD = { mode: 'ldoc', ldoc: '', title: '', date: '' };
    const termLdoc = () => (termCur() || termNow() || {}).ldoc || '';   // the semester's own last day of classes
    try { Object.assign(CD, JSON.parse(localStorage.getItem('wheel-cd') || '{}')); } catch (e) {}
    const saveCD = () => { try { localStorage.setItem('wheel-cd', JSON.stringify(CD)); } catch (e) {} };
    const pd = s => { const p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2]).getTime() : NaN; };
    // within the next week the weekday is enough ("tue, 8:45 am"); further out it's the date
    const whenTxt = (e, now) => { const d0 = new Date(e.t).setHours(0, 0, 0, 0), t0 = new Date(now).setHours(0, 0, 0, 0);
      return e.t <= now ? 'now until ' + fmtT(e.e) : d0 === t0 ? fmtT(e.t) + ', ' + untilTxt(e.t - now) : (d0 - t0 < 7 * 864e5 ? new Date(e.t).toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase() : dayLabel(e.t)) + ', ' + fmtT(e.t); };
    // calendars: which ones show in "next up" (per device); default = the ones checked in Google Calendar
    let CALS = {}; try { CALS = JSON.parse(localStorage.getItem('wheel-cals') || '{}'); } catch (e) {}
    const saveCals = () => { try { localStorage.setItem('wheel-cals', JSON.stringify(CALS)); } catch (e) {} };
    function calList() {
      if (DEMO) return [{ name: 'personal', col: '#4F8EF7', sel: true }, { name: 'work', col: '#34A853', sel: true }, { name: 'classes', col: '#9B6BD3', sel: true }, { name: 'US holidays', col: '#E67C73', sel: false }];
      const a = appData && appData.calendars; if (a && a.length) return a;
      const m = {}, out = []; (EV || []).forEach(e => { if (e.cal && !m[e.cal]) { m[e.cal] = 1; out.push({ name: e.cal, col: e.col, sel: true }); } }); return out;
    }
    const calOn = name => { if (name == null || name === '') return true; if (name in CALS) return !!CALS[name]; const c = calList().find(x => x.name === name); return !c || c.sel !== false; };
    // a calendar's label: your main calendar (or any email-named one) reads "personal"; the rest lowercase
    const calName = n => { const L = (appData && appData.calendars) || [], m = L.find(c => c.main); return (m && n === m.name) || /@/.test(String(n || '')) ? 'personal' : String(n || '').toLowerCase(); };
    function shownEv() { const seen = {}; return (EV || []).filter(e => { if (!calOn(e.cal)) return false; const k = e.n + '|' + e.t; if (seen[k]) return false; seen[k] = 1; return true; }); }
    const demoEvents = () => DemoData().events;   // demo.js: the same made-up calendar the desktop shows
    function upcomingHtml() {
      const now = Date.now(), T = new Date().setHours(0, 0, 0, 0), list = shownEv().filter(e => (e.e || e.t) > now);
      const chips = calList().length > 1 ? '<div class="chips">' + calList().map(c => `<button class="chip${calOn(c.name) ? '' : ' off'}" style="--c:${esc(c.col || '#8E8E93')};--ci:${ink(esc(c.col || '#8E8E93'))}" data-cal="${esc(calName(c.name))}"><i></i>${esc(calName(c.name))}</button>`).join('') + '</div>' : '';
      let html = chips, last = null;
      list.forEach(e => { const dk = Math.max(new Date(e.t).setHours(0, 0, 0, 0), T);
        if (dk !== last) { if (last !== null) html += '</div>'; html += `<div class="grp">${dk === T ? 'today' : dk === T + 864e5 ? 'tomorrow' : dayLabel(dk)}</div><div class="group">`; last = dk; }
        const when = e.a ? 'all day' : e.t <= now ? 'now until ' + fmtT(e.e) : fmtT(e.t) + ' – ' + fmtT(e.e);
        html += `<div class="task pad static evr"><i class="ci" style="background:${esc(e.col || '#8E8E93')}"></i><div class="tmain"><div class="tname">${esc(e.n)}</div><div class="tsub"><span>${when}</span>${e.cal && calList().length > 1 ? '<span class="gp">' + esc(calName(e.cal)) + '</span>' : ''}</div></div></div>`; });
      return html + (last !== null ? '</div>' : '<div class="empty-row">nothing on the calendar</div>');
    }
    function openUpcoming() {
      if (!EV) return; $('c-title').textContent = 'upcoming'; $('c-body').innerHTML = upcomingHtml(); $('c-body').scrollTop = 0; clearTimeout(csT);
      $('scrim').style.display = 'block'; $('csheet').style.display = 'flex'; void $('csheet').offsetHeight;
      $('scrim').classList.add('show'); $('csheet').classList.add('show');
    }
    function toggleCal(name) {
      CALS[name] = !calOn(name); saveCals(); renderSide(); renderSettings();
      if ($('csheet').classList.contains('show') && $('c-title').textContent === 'upcoming') { const st = $('c-body').scrollTop; $('c-body').innerHTML = upcomingHtml(); $('c-body').scrollTop = st; }
    }
    // completion: assignments done ÷ all of a class's assignments this semester
    function completionRows() {
      const A = (appData && appData.assignments) || [], codes = ((appData && appData.grades && appData.grades.courses) || []).map(c => c.code);
      return codes.map(c => { const m = A.filter(a => a.c === c); return { c, n: m.length, d: m.filter(a => a.d).length, p: m.length ? Math.round(100 * m.filter(a => a.d).length / m.length) : 0 }; }).filter(r => r.n);
    }
    function openCompletion() {
      const rows = completionRows(); $('c-title').textContent = 'completion';
      $('c-body').innerHTML = '<div class="group">' + rows.map(r => `<div class="task pad static"><i class="dot" style="background:${colorFor(r.c)}"></i><div class="tmain"><div class="tname">${esc(spaceCode(r.c))}</div><div class="cbar"><i style="width:${r.p}%;background:${colorFor(r.c)}"></i></div></div><span class="tg">${r.p}%</span></div>`).join('') + '</div>';
      $('c-body').scrollTop = 0; clearTimeout(csT);
      $('scrim').style.display = 'block'; $('csheet').style.display = 'flex'; void $('csheet').offsetHeight;
      $('scrim').classList.add('show'); $('csheet').classList.add('show');
    }
    function renderSide() {
      const W = (appData && appData.weeks) || [], T0 = new Date().setHours(0, 0, 0, 0), nb = W.find(x => x.t >= T0 && x.budget != null), bd = nb ? Math.round((nb.t - T0) / 864e5) : 0;
      const comp = completionRows(), w = SLOT2 === 'completion' ? `<div class="tile wx cpt" data-slot="1" data-comp="1"><div class="mbars">${comp.map(r => `<i style="--h:${r.p}%;--c:${colorFor(r.c)};--ci:${ink(colorFor(r.c))}"></i>`).join('')}</div></div>`
        : SLOT2 === 'budget' ? `<div class="tile wx" data-slot="1"><div class="wtxt">${nb ? `<div class="tv">$${nb.budget % 1 ? Number(nb.budget).toFixed(2) : nb.budget}</div><div class="ts">left ${byDay(nb.t, dayLabel)}${bd > 1 ? ', in ' + bd + '\u00a0days' : ''}</div>` : '<div class="tl">food budget</div><div class="ts">no targets on the sheet</div>'}</div></div>`
        : WX ? `<div class="tile wx" data-slot="1"><div class="wtxt"><div class="tv">${WX.t}°</div><div class="ts">${WXL[WX.k]}</div><div class="ts">h ${WX.hi}°  l ${WX.lo}°</div></div><div class="wxart"><svg viewBox="0 0 100 80">${wxArt(WX.k, WX.day)}</svg></div></div>`
        : `<div class="tile wx" data-slot="1"><div class="ts">${WXFAIL ? '–' : 'loading…'}</div></div>`;
      const now = Date.now(), up = EV ? shownEv().filter(e => !e.a && (e.t > now || (e.e || 0) > now)).sort((x, y) => x.t - y.t).slice(0, 2) : [];
      const c = EV === null ? '<div class="tl">next up</div><div class="ts">–</div>'
        : up.length ? '<div class="tl">next up</div>' + up.map(e => `<div class="ev"><div class="tn">${esc(e.n)}</div><div class="ts">${whenTxt(e, now)}</div></div>`).join('')
        : '<div class="tl">next up</div><div class="ts">nothing coming up</div>';
      const moreN = EV ? shownEv().filter(e => (e.e || e.t) > now).length - up.length : 0;
      const today = new Date().setHours(0, 0, 0, 0), A = appData && appData.assignments;
      let target = NaN, lab = '';
      if (CD.mode === 'exam') {
        const ex = A ? A.filter(a => !a.d && /^ex$/i.test(a.y) && a.t >= today).sort((x, y) => x.t - y.t)[0] : null;
        if (ex) { target = ex.t; lab = esc(spaceCode(ex.c) + ' ' + ex.n); } else lab = A ? 'no exams ahead' : 'loading…';
      } else if (CD.mode === 'custom') { target = pd(CD.date); lab = esc(CD.title || 'countdown'); }
      else {
        const R = cdRoll(CD.ldoc, termsOf(), pd, today); target = R.target;
        if (R.kind !== 'ldoc') lab = esc(R.title); else {
        const togo = A ? A.filter(a => !a.d && a.t < target + 864e5).length : null;
        lab = togo == null ? 'last day of classes' : togo ? togo + ' assignment' + (togo === 1 ? '' : 's') + ' to\u00a0go' : A && A.length ? 'all done' : 'last day of classes'; }
      }
      const d = Math.round((target - today) / 864e5);
      const cd = `<div class="tl wrap">${lab}</div><div class="tv">${isNaN(d) ? '–' : d > 1 ? d + ' days' : d === 1 ? '1 day' : d === 0 ? 'today' : 'done'}</div>`;
      setTimeout(renderPG, 0);
      $('side').innerHTML = w + `<div class="tile big" data-up="1">${c}${EV && moreN > 0 ? `<div class="more">+${moreN} more ${IC.r}</div>` : ''}</div><div class="tile" data-cdhold="1">${cd}</div>`;
    }
    $('side').addEventListener('click', e => { if (e.target.closest('[data-up]')) { openUpcoming(); return; } if (e.target.closest('[data-comp]')) { openCompletion(); return; } if (DEMO && e.target.closest('.wx')) { wxi = (wxi + 1) % WXD.length; setDemoWx(wxi); renderSide(); } });  // demo: tap weather to preview conditions

    function renderSettings() {
      const r = (k, v) => `<div class="task srow"><span>${k}</span><span class="tg">${v}</span></div>`;
      const ae = document.activeElement; if (ae && ae.closest && ae.closest('#settings-card') && /INPUT|SELECT/.test(ae.tagName)) return;
      const th = '<div class="grp" style="margin-top:0">theme</div><div class="group">' + [['default', 'dark'], ['light', 'light'], ['elegant', 'elegant'], ['moody', 'moody']].map(([k, l]) =>
        `<button class="lrow throw" data-theme-set="${k}">${l}<span class="tick">${THEME === k ? TICK : ''}</span></button>`).join('') + '</div>' +
        // X6: accent and motion, like the desktop (the desktop's effect switches stay desktop-only)
        '<div class="grp">accent</div><div class="group"><div class="task srow pacc">' + [['', 'theme'], ['#3B82F6', 'blue'], ['#3FA66B', 'green'], ['#E08A3C', 'orange'], ['#D2587E', 'pink'], ['#8B6FD6', 'purple']].map(([c, l]) =>
          `<button class="accd${PACC === c ? ' on' : ''}" data-pacc="${c}" aria-label="${l}" title="${l}" style="--a:${c || 'var(--tint0)'}"></button>`).join('') + '</div></div>' +
        (b => { const pic = b.kind === 'pic', has = !!b.kind, cu = b.kind === 'color' && !b.preset, pct = (v, mx) => `--p:${Math.round(v / mx * 100)}%`, tile = (cs, st) => { const P = Bg.paint(cs, st); return `background-color:${P.color};background-image:${P.image === 'none' ? 'none' : P.image}`; };
          const live = [b.colors[0], b.colors[1] || '', b.colors[2] || ''], thbg = ({ light: '#F2F2F7', elegant: '#E5E3DF', moody: '#111111' })[THEME] || '#000000';
          const sw = `<button class="${!has ? 'on' : ''}" id="pbg-clear" aria-label="the theme’s own background" style="background:${thbg}"></button>` + Bg.presets().map(([id, cs, st]) => `<button class="${b.kind === 'color' && b.preset === id ? 'on' : ''}" data-pbgp="${id}" aria-label="${id}" style="${tile(cs, st)}"></button>`).join('');
          setTimeout(() => { const t = $('pbgthumb'), i = $('bgimg'); if (t && i) t.style.backgroundImage = i.style.backgroundImage;
            Bg.recent().then(r => { const el = $('pbgrec'); if (el) el.innerHTML = r.slice().sort((a, c) => c.on - a.on).map(x => `<span class="pbgit">${x.on ? '' : `<button class="pbgthumb pbgold" data-pbgu="${x.stamp}" aria-label="use an earlier picture"><span style="background-image:url('${x.url}')"></span></button>`}<button class="pbgdel" data-pbgrm="${x.stamp}" aria-label="remove ${x.on ? 'this' : 'that'} picture">×</button></span>`).join(''); }); }, 0);   // your other recent uploads, beside the current one
          return `<div class="grp">background</div><div class="group">
          <div class="task srow" style="height:auto;padding-top:10px;padding-bottom:10px"><span class="bgsw" style="flex:1">${sw}<button class="${cu ? 'on' : ''}" data-pbgc="1" aria-label="your own colors" style="background:conic-gradient(#E0675A, #E8C24A, #6DBF7B, #5B9BD8, #9A78D8, #E0675A)"></button></span></div>
          ${cu ? `<div class="task srow" style="height:auto;padding-top:10px;padding-bottom:10px;gap:10px;flex-wrap:wrap">${[0, 1, 2].map(i => `<label class="pbgslot"><input type="color" class="bgcol" data-pbgcol="${i}" value="${live[i] || '#ffffff'}" aria-label="color ${i + 1}"${i && !live[i] ? ' style="opacity:.35"' : ''}><span class="tg">${i && !live[i] ? '+ ' : ''}color ${i + 1}</span></label>`).join('')}<span style="display:flex;gap:6px;margin-left:auto">${['solid', 'fade', 'glow'].map(v => `<button class="pbgbl${b.style === v ? ' on' : ''}" data-pbgst="${v}"><i style="${tile(v === 'solid' ? live : live[1] ? live : [live[0], '#ffffff'], v)}"></i><span class="tg">${v}</span></button>`).join('')}</span></div>` : ''}
          <div class="task srow">${pic ? `<button class="pbgthumb" id="pbg-crop" aria-label="edit the picture"><span id="pbgthumb"></span><b>${IC.pen || '✎'}</b></button>` : ''}<span id="pbgrec" style="display:contents"></span><input class="sin" id="pbg-url" placeholder="paste an image link" value="${esc(b.url || '')}" autocapitalize="off" spellcheck="false" style="flex:1;text-align:left"><label class="rm" style="color:var(--tint)">upload<input type="file" id="pbg-file" accept="image/*" hidden></label>${DrivePick.ready() ? '<button class="rm" id="pbg-drive" style="color:var(--tint)">drive</button>' : ''}</div>
          ${pic ? `<div class="task srow"><span class="tg fx">blur</span><input type="range" class="bgr" id="pbg-blur" min="0" max="24" step="1" value="${b.blur || 0}" style="flex:1;${pct(b.blur || 0, 24)}" aria-label="blur"></div>` : ''}
          ${has ? `<div class="task srow"><span class="tg fx">glass</span><input type="range" class="bgr" id="pbg-glass" min="0" max="100" step="1" value="${b.glass || 0}" style="flex:1;${pct(b.glass || 0, 100)}" aria-label="glass"></div>` : ''}</div><div class="foot blurb" style="margin:6px 16px 0">a picture or colors behind the whole app, on this phone only. glass makes widgets and cards see-through.</div>`; })(Bg.get()) +
        `<div class="grp">motion</div><div class="group"><div class="task srow"><span class="tg fx" style="flex:1">animations</span><label class="sw"><input type="checkbox" id="p-motion"${PMOTION ? ' checked' : ''}><i></i></label></div><div class="task srow"><span class="tg" style="flex:1">help bubbles (?)</span><label class="sw"><input type="checkbox" id="p-help"${document.documentElement.classList.contains('helpon') ? ' checked' : ''}><i></i></label></div></div><div class="foot blurb" style="margin:6px 16px 0">turning animations off also follows your phone’s reduce motion setting.</div>` +
        (a => `<div class="grp">accessibility</div><div class="group">
          <div class="task srow"><span class="tg fx" style="flex:1">text size</span><select id="p-ts" class="psel" aria-label="text size">${[[1, 'normal'], [2, 'large'], [3, 'larger']].map(([v, l]) => `<option value="${v}"${(a.text || 1) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
          ${[['contrast', 'higher contrast'], ['focus', 'focus rings and underlines'], ['pat', 'patterns on charts']].map(([k, l]) => `<div class="task srow"><span class="tg fx" style="flex:1">${l}</span><label class="sw"><input type="checkbox" data-pa11y="${k}"${a[k] ? ' checked' : ''}><i></i></label></div>`).join('')}</div>`)(a11yGet());
      const opt = (v, l) => `<option value="${v}"${CD.mode === v ? ' selected' : ''}>${l}</option>`;
      const row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      const cl = calList(), on = cl.filter(c => calOn(c.name)).length, pd2 = v => { const p = String(v || '').split('-'); return p.length === 3 ? dayLabel(new Date(+p[0], p[1] - 1, +p[2]).getTime()) : ''; };
      const prow = (k, sum, key) => `<button class="lrow" data-wpop="${key}" style="color:var(--text)">${k}<span class="push tg">${esc(sum)} ${IC.r}</span></button>`;
      const wg = '<div class="grp">widgets</div><div class="group">' + prow('greeting', (GR.rand ? 'random' : 'plain') + (grName() ? ', ' + grName() : ''), 'greet') +
        (cl.length > 1 ? prow('calendars', on + ' of ' + cl.length, 'cal') : '') +
        prow('countdown', CD.mode === 'exam' ? 'next exam' : CD.mode === 'custom' ? (CD.title || 'custom day') : (t => t.kind === 'ldoc' ? 'last day ' + (isNaN(t.target) ? '–' : dayLabel(t.target)) : t.title)(cdRoll(CD.ldoc, termsOf(), pd, new Date().setHours(0, 0, 0, 0))), 'cd') +
        '</div>';
      const iss = '<div class="grp">' + (isOwner() ? 'notes' : 'your feedback') + '</div><div class="group">' + (ISS.length ? '' : '<div class="task srow"><span class="tg" style="white-space:normal;color:var(--sub)">' + (isOwner() ? 'no notes yet' : 'nothing sent yet. type below and tap add.') + '</span></div>') + ISS.map((i, n) => `<div class="task srow iss-row"><span class="iss">${esc(i.x)}</span><button class="rm" data-rmi="${n}">remove</button></div>`).join('') +
        '<div class="task srow iss-row"><input class="sin iss-in" id="iss-in" autocomplete="off" maxlength="300" aria-label="new feedback" placeholder="' + (isOwner() ? 'a note for the morning task' : 'what’s confusing or broken?') + '" value="' + esc(ISSDRAFT) + '"><button class="iss-add" id="iss-add">add</button></div>' +
        (ISS.length ? '<button class="lrow" id="iss-copy">copy list</button>' : '') + '</div>';
      const cs = appData && appData.setup ? '<div class="grp">courses</div><div class="group">' + appData.setup.map(x => `<button class="lrow" data-rules="${esc(x.code)}" style="color:var(--text)"><b style="color:${ink(colorFor(x.code))};margin-right:8px">${esc(x.code)}</b>${esc(x.cfg ? x.cfg.name : '')}<span class="push tg">${x.cfg && x.cfg.credits !== '' ? esc(x.cfg.credits) + ' cr' : ''} ${IC.r}</span></button>`).join('') + '</div>' : '';
      const T = termsOf(), sem = T.length ? '<div class="grp">semesters</div><div class="group">' + T.slice().reverse().map(t => `<button class="lrow" data-term="${esc(t.id)}" style="color:var(--text)">${esc(t.name)}<span class="push tg">${t.status === 'current' ? 'current' : t.status === 'finished' ? 'finished' : ''}${t.id === (appData && appData.term) ? ' ' + TICK : !t.sheet ? ' ' + IC.r : ''}</span></button>`).join('') + '</div>' : '';
      const info = '<div class="grp">app info</div><div class="group">' + (window.newsFor && window.newsFor(isOwner()).length ? prow('what’s new', window.newsFor(isOwner())[0][0], 'new') : '') + r('build', BUILD) + r('privacy', '<a href="privacy.html" target="_blank" rel="noopener" style="color:var(--tint);text-decoration:none">privacy and terms ' + IC.ext + '</a>') +
        r('last synced', lastSync ? lastSync.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—') +
        (DEMO || !isOwner() ? '' : '<div class="task srow iss-row"><span style="flex:none;margin-right:12px">connection key</span><input class="sin iss-in" id="key-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-1p-ignore data-lpignore="true" style="-webkit-text-security: disc; text-align: right" value="' + esc(TOKEN) + '"><button class="iss-add" id="key-save">save</button></div>') +
        (DEMO || !isOwner() || !TOKEN ? '' : '<div class="task srow"><span>phone widget</span><button class="iss-add" id="wlink-copy" style="margin-left:auto">copy link</button></div>') +   // the Widget Web link, key included
        '</div>';
      $('settings-card').innerHTML = setPage({ th, cs, wg, iss, info });
    }

    $('seg').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { filter = b.dataset.f; gradeHold.clear(); renderTasks(); } });
    document.addEventListener('click', e => { const b = e.target.closest('.task .chk'); if (b) toggle(b.closest('.task')); });
    document.addEventListener('change', e => { if (e.target.closest && e.target.closest('.sw')) haptic(); });   // every switch taps back
    $('ug-btn').addEventListener('click', () => { if (UG && UG.open) saveGradeForm(); else openGradeForm(); });
    ['ug-g', 'ug-o'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveGradeForm(); } if (e.key === 'Escape') { UG = null; if (pending) commit(pending); else hideUndo(); } }));
    $('undo-btn').addEventListener('click', () => { if (again) { const fn = again; again = null; clearTimeout(failT); hideUndo(); fn(); } else undo(); });
    const addIss = () => { const inp = $('iss-in'), t = inp ? inp.value.trim() : ''; if (!t) return; ISS.push({ x: t, t: Date.now() }); saveISS(); ISSDRAFT = ''; try { localStorage.removeItem('wheel-issdraft'); } catch (e) {} inp.value = ''; inp.blur(); renderSettings(); syncIss(); };
    $('settings-card').addEventListener('input', e => { if (e.target.id === 'iss-in') { ISSDRAFT = e.target.value; try { localStorage.setItem('wheel-issdraft', ISSDRAFT); } catch (x) {} } });
    $('settings-card').addEventListener('click', e => {
      if (e.target.closest('#iss-add')) addIss();
      if (e.target.closest('#key-save')) { const v = ($('key-in').value || '').trim(); TOKEN = v; try { localStorage.setItem('wheel-key', v); localStorage.setItem('wheel-token', JSON.stringify(v)); } catch (x) {} const b = $('key-save'); b.textContent = 'saved'; setTimeout(() => { if (b.isConnected) b.textContent = 'save'; }, 1200); fetchData(false, true); }
      if (e.target.closest('#ask-claude')) askClaude(false); if (e.target.closest('#ask-cancel')) askClaude(true);
      const rm = e.target.closest('[data-rmi]'); if (rm) { const it = ISS.splice(+rm.dataset.rmi, 1)[0]; saveISS(); renderSettings(); if (it && it.s) resolveIss(it); }
      if (e.target.closest('#wlink-copy')) { const u = new URL('combo.html', location.href).href + '?key=' + encodeURIComponent(TOKEN), b = $('wlink-copy'); try { navigator.clipboard.writeText(u); } catch (x) {} b.textContent = 'copied'; setTimeout(() => { if (b.isConnected) b.textContent = 'copy link'; }, 1200); }
      if (e.target.closest('#iss-copy')) { const txt = ISS.map(i => '• ' + i.x).join('\n'); try { navigator.clipboard.writeText(txt); } catch (x) {} const b = $('iss-copy'); b.textContent = 'copied'; setTimeout(() => { if (b.isConnected) b.textContent = 'copy list'; }, 1200); }
    });
    $('settings-card').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'iss-in') { e.preventDefault(); addIss(); } });
    $('settings-card').addEventListener('click', e => { const tb = e.target.closest('[data-term]'); if (tb) { const t = termsOf().find(x => x.id === tb.dataset.term); if (t && t.id !== (appData && appData.term) && isPastTerm(t)) { REPID = t.id; loadRep(t); openWpop('rep'); } else if (t && t.id !== (appData && appData.term)) switchTerm(t.id); return; } });
    $('settings-card').addEventListener('click', e => { const ac = e.target.closest('[data-pacc]'); if (ac) { PACC = ac.dataset.pacc; try { localStorage.setItem('wheel-accent', PACC); } catch (x) {} applyPAcc(); renderSettings(); return; }
      const b = e.target.closest('[data-theme-set]'); if (b) applyTheme(b.dataset.themeSet); const r = e.target.closest('[data-rules]'); if (r) openRules(r.dataset.rules); const w = e.target.closest('[data-wpop]'); if (w) openWpop(w.dataset.wpop); });
    $('settings-card').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.slot2) setSlot2(e.target.checked ? 'budget' : 'weather'); });

    // ---------- widget popups (greeting, calendars, countdown) and the weather ↔ food budget picker ----------
    let wsT = null;
    function setSlot2(v) { SLOT2 = VOPTS.some(o => o[0] === v) ? v : 'weather'; try { localStorage.setItem('wheel-slot', SLOT2); } catch (e) {} renderSide(); renderSettings(); if (WPOP === 'slot') renderWpop(); }
    function openWpop(k) {
      WPOP = k; renderWpop(); $('w-body').scrollTop = 0; clearTimeout(wsT);
      $('scrim').style.display = 'block'; $('wsheet').style.display = 'flex'; void $('wsheet').offsetHeight;
      $('scrim').classList.add('show'); $('wsheet').classList.add('show');
    }
    function closeWpop() {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      $('wsheet').classList.remove('show'); $('scrim').classList.remove('show'); WPOP = null; renderSettings();
      wsT = setTimeout(() => { $('wsheet').style.display = 'none'; $('scrim').style.display = 'none'; }, 460);
    }
    function renderWpop() {
      if (WPOP && /^p(race|let|news)$/.test(WPOP) && pSocialSheet($('w-body'))) return;
      if (WPOP && WPOP[0] === 'p' && pgWpop()) return;
      const row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`, opt = (v, l) => `<option value="${v}"${CD.mode === v ? ' selected' : ''}>${l}</option>`;
      $('w-title').textContent = ({ greet: 'greeting', cal: 'calendars', cd: 'countdown', slot: 'variable', new: 'what’s new' })[WPOP] || '';
      if (WPOP === 'rep' && REPID && (termsOf().find(x => x.id === REPID) || {}).sheet) { const t = termsOf().find(x => x.id === REPID), d = REPD[t.id]; $('w-title').textContent = t.name;
        if (!d || d.loading || d.error) { $('w-body').innerHTML = `<div class="group"><div class="task srow"><span class="tg">${d && d.error ? esc(d.error) : 'loading…'}</span></div></div>`; return; }
        const G = d.grades || { courses: [] }, C = G.courses || [], cr = C.reduce((a, c) => a + (+c.credits > 0 ? +c.credits : 0), 0);
        $('w-body').innerHTML = `<div class="group">${[['term gpa', G.gpa != null ? Number(G.gpa).toFixed(3) : '–'], ['credit hours', cr || '–'], ['courses', C.length || '–']].map(([k, v]) => `<div class="task srow"><span>${k}</span><span class="tg" style="color:var(--text);font-weight:700">${v}</span></div>`).join('')}</div>` +
          (C.length ? '<div class="grp">courses</div><div class="group">' + C.map(c => `<div class="task srow"><span><b style="color:${ink(colorFor(c.code))};margin-right:8px">${esc(c.code)}</b>${esc(c.name || '')}</span><span class="push tg">${c.raw != null ? Number(c.raw).toFixed(2) : '–'}</span><span class="tg" style="color:var(--text);font-weight:700;min-width:28px;text-align:left;margin-left:12px">${esc(c.letter || '–')}</span></div>`).join('') + '</div>' : '') +
          `<div class="group"><button class="lrow" id="rep-open" style="color:var(--tint)">open semester</button></div>`;
        return; }
      if (WPOP === 'rep') { const t = termsOf().find(x => x.id === REPID); $('w-title').textContent = t ? t.name : ''; if (!t) return; const R = termReport(t);
        $('w-body').innerHTML = `<div class="group">${[['term gpa', R.gpa != null ? R.gpa.toFixed(3) : '–'], ['credit hours', R.total || '–'], ['courses', R.rows.length || '–']].map(([k, v]) => `<div class="task srow"><span>${k}</span><span class="tg" style="color:var(--text);font-weight:700">${v}</span></div>`).join('')}</div>` +
          (R.rows.length ? '<div class="grp">courses</div><div class="group">' + R.rows.map(r => `<div class="task srow"><span><b style="color:${ink(colorFor(r.code))};margin-right:8px">${esc(String(r.code).replace(/\s+/g, '').toLowerCase())}</b>${esc(r.name || '')}</span><span class="tg" style="color:var(--text);font-weight:700;min-width:28px;text-align:left">${esc(r.letter || '–')}</span></div>`).join('') + '</div>' : ''); return; }
      if (WPOP === 'new') { const own = isOwner(); $('w-body').innerHTML = window.newsFor(own).map(([d, xs]) => `<div class="grp">${esc(d)}</div><div class="group">` + xs.map(x => `<div class="task srow"><span style="white-space:normal">${esc(x.t)}${window.newsTag(x, own).map(g => ` <span class="ntag">${esc(g)}</span>`).join('')}</span></div>`).join('') + '</div>').join('') || '<div class="group"><div class="task srow"><span class="tg">nothing yet</span></div></div>'; return; }
      $('w-body').innerHTML = '<div class="group">' + (WPOP === 'greet' ? row('randomize', `<label class="sw"><input type="checkbox" data-gr="rand"${GR.rand ? ' checked' : ''}><i></i></label>`) + row('name', `<input class="sin" type="text" data-gr="name" maxlength="20" autocomplete="off" value="${esc(GR.name || '')}" placeholder="${esc(GR.name == null ? grName() : '')}">`)
        : WPOP === 'cal' ? calList().map(c => row(`<span style="display:flex;align-items:center"><i class="ci" style="background:${esc(c.col || '#8E8E93')}"></i>${esc(calName(c.name))}</span>`, `<label class="sw"><input type="checkbox" data-cal="${esc(calName(c.name))}"${calOn(c.name) ? ' checked' : ''}><i></i></label>`)).join('')
        : WPOP === 'slot' ? VOPTS.map(([k, l]) => `<button class="lrow throw" data-pick="${k}">${l}<span class="tick">${SLOT2 === k ? TICK : ''}</span></button>`).join('')
        : row('show', `<select class="sel" data-cd="mode">${opt('ldoc', 'last day of classes')}${opt('exam', 'next exam')}${opt('custom', 'custom day')}</select>`) +
          (CD.mode === 'ldoc' ? row('date', `<input class="sin" type="date" data-cd="ldoc" value="${esc(CD.ldoc)}">`) : '') +
          (CD.mode === 'custom' ? row('title', `<input class="sin" type="text" data-cd="title" maxlength="40" value="${esc(CD.title)}">`) + row('date', `<input class="sin" type="date" data-cd="date" value="${esc(CD.date)}">`) : '')) + '</div>';
    }
    $('w-done').addEventListener('click', closeWpop);
    $('w-body').addEventListener('click', e => { const t = e.target;
      const lt = t.closest('[data-plt]'); if (lt && WPOP === 'plet') { PLT = { id: lt.dataset.plt, to: '', text: '', busy: false, err: '' }; const l = pLetters().find(x => x.id === PLT.id); if (l && !l.read) Social.read([l.id]); renderWpop(); $('w-body').scrollTop = 0; return; }
      if (t.closest('[data-plt-back]')) { PLT = { id: '', to: '', text: '', busy: false, err: '' }; renderWpop(); return; }
      if (t.closest('[data-pfr]')) { closeWpop(); const it = document.querySelector('.nav-item[data-target="view-settings"]'); if (it) it.click(); setTimeout(() => pushPage('friends'), 120); return; }
      const sd = t.closest('#plt-send'); if (sd) { const to = sd.dataset.to || ($('plt-to') || {}).value, text = (($('plt-text') || {}).value || '').trim(); if (!to || !text) return; PLT.busy = true; PLT.text = text; renderWpop();
        Social.send(to, text).then(() => { PLT.text = ''; PLT.err = ''; ptoast('sent'); }).catch(x => { PLT.err = String(x.message || x); }).finally(() => { PLT.busy = false; if (WPOP === 'plet') renderWpop(); renderPG(); }); return; } });
    $('w-body').addEventListener('input', e => { if (e.target.id === 'plt-text') PLT.text = e.target.value; });
    $('w-body').addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-prst]'); if (!b) return; const t = pgTile(PSEL), w = t && pgCur(t); if (w && w.w === 'race') { w.rstyle = b.dataset.prst; pgSave(); renderPG(); renderWpop(); } });
    $('w-body').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.ppadw) { const t = pgTile(PSEL), w = t && pgCur(t); if (w && w.w === 'letters') { w.with = e.target.value; pgSave(); renderPG(); } return; } if (!e.target.dataset || !e.target.dataset.ptkw) return; const t = pgTile(PSEL), w = t && pgCur(t); if (w && w.w === 'tracker') { w.tid = e.target.value; pgSave(); renderPG(); } });
    $('w-body').addEventListener('change', e => { const t = e.target; if (t.id === 'plt-to') PLT.to = t.value; if (t.dataset && t.dataset.pnws) { const on = Social.newsOn().filter(x => x !== t.dataset.pnws); if (t.checked) on.push(t.dataset.pnws); Social.setNews(on); renderWpop(); } });
    $('w-body').addEventListener('click', e => { if (e.target.closest('#rep-open')) { const id = REPID; closeWpop(); switchTerm(id); } });
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#term-back')) { const c = termCur(); if (c) switchTerm(c.id); } });
    $('w-body').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { setSlot2(b.dataset.pick); setTimeout(closeWpop, 180); } });
    $('w-body').addEventListener('change', e => {
      const t = e.target, d = t.dataset || {};
      if (d.cal) { toggleCal(d.cal); return; }
      if (d.gr) { GR[d.gr] = d.gr === 'rand' ? t.checked : t.value; saveGR(); GP.key = ''; setGreeting(); return; }
      if (d.cd) { CD[d.cd] = t.value; saveCD(); if (t.blur) t.blur(); renderSide(); if (d.cd === 'mode') renderWpop(); }
    });
    $('w-body').addEventListener('input', e => { const d = e.target.dataset || {}; if (d.gr === 'name') { GR.name = e.target.value; saveGR(); GP.key = ''; setGreeting(); } });
    // the top tile: hold to choose, swipe sideways to step through weather → food budget → completion. The countdown tile: hold to set it up.
    (() => { let lpT = null, sx = 0, sy = 0, swiping = false; window.__lpFired = false;
      const held = t => { window.__lpFired = true; t.classList.add('held'); setTimeout(() => t.classList.remove('held'), 200); };
      $('side').addEventListener('pointerdown', e => { window.__lpFired = false; swiping = false; const t = e.target.closest('[data-slot], [data-cdhold]'); if (!t) return; sx = e.clientX; sy = e.clientY; clearTimeout(lpT);
        lpT = setTimeout(() => { held(t); openWpop(t.dataset.cdhold ? 'cd' : 'slot'); }, 480); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $('side').addEventListener(k, () => clearTimeout(lpT)));
      $('side').addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clearTimeout(lpT); });
      $('side').addEventListener('contextmenu', e => { if (e.target.closest('[data-slot], [data-cdhold]')) e.preventDefault(); });
      $('side').addEventListener('click', e => { if (window.__lpFired) { window.__lpFired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
      // swipe: the tile follows your finger, then the next one slides in from the side you swiped toward
      let tx0 = null, ty0 = 0, tdx = 0, tt = null;
      $('side').addEventListener('touchstart', e => { tt = e.target.closest('[data-slot]'); if (!tt || e.touches.length !== 1) { tt = null; return; } tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; tdx = 0; swiping = false; }, { passive: true });
      $('side').addEventListener('touchmove', e => { if (!tt) return; const dx = e.touches[0].clientX - tx0, dy = e.touches[0].clientY - ty0;
        if (!swiping && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiping = true; clearTimeout(lpT); }
        if (swiping) { if (e.cancelable) e.preventDefault(); tdx = dx; tt.style.transition = 'none'; tt.style.transform = `translateX(${dx * .55}px)`; tt.style.opacity = String(1 - Math.min(Math.abs(dx) / 220, .5)); } }, { passive: false });
      $('side').addEventListener('touchend', () => { if (!tt) return; const t = tt; tt = null; if (!swiping) return; window.__lpFired = true;
        if (Math.abs(tdx) < 45) { t.style.transition = 'transform .3s var(--spring), opacity .3s'; t.style.transform = ''; t.style.opacity = ''; return; }
        const i = VOPTS.findIndex(o => o[0] === SLOT2), dir = tdx < 0 ? 1 : -1, next = VOPTS[(i + dir + VOPTS.length) % VOPTS.length][0];
        setSlot2(next); const n = $('side').querySelector('[data-slot]'); if (n) { n.classList.add(dir > 0 ? 'in-r' : 'in-l'); setTimeout(() => n.classList.remove('in-r', 'in-l'), 400); } }, { passive: true });
    })();

    // ---------- course settings: name + credits (Config) and the course's block on the grades tab; save writes it all at once ----------
