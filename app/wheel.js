    // --- TAB SWITCHING ---
    const navBar = document.getElementById('nav-bar');
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navItems.forEach(nav => nav.classList.remove('active'));
        views.forEach(view => view.classList.remove('active'));
        item.classList.add('active');
        document.getElementById(item.getAttribute('data-target')).classList.add('active');
        navBar.style.setProperty('--active-index', item.getAttribute('data-index'));
      });
    });

    // --- WHEEL LOGIC (Migrated from combo.html) ---
    // draw each part on its own: one failing leaves the others working
    function each(...fns) { fns.forEach(f => { try { f(); } catch (e) { console.error(f.name || 'render', e); } }); }
    const API = 'https://script.google.com/macros/s/AKfycbyE5xal4egIeVobrupwSZYgtbmTQL781t3pHox0GeEMQCsSQe7T65qXm1P4pBzDonN5/exec';
    let SIUNC = null;   // is unc on (public "schools" answer)? asked once, on the sign-in screen
    // the connection key lives on this device only (typed once in settings); it is never written into the app's code
    let TOKEN = (() => { try { return localStorage.getItem('wheel-key') || JSON.parse(localStorage.getItem('wheel-token') || '""') || ''; } catch (e) { return ''; } })();
    // a friend signs in with google; their data lives in their own google drive and never reaches the backend (cloud.js). TOKEN is Sam's own key.
    const CLOUD = () => !TOKEN && !/[?&]demo/.test(location.search) && /github\.io$/.test(location.hostname) && !!(window.Cloud && Cloud.user()), authed = () => !!(TOKEN || CLOUD()), isOwner = () => !!TOKEN, authOf = () => ({ token: TOKEN });
   // one key for both apps on this browser
    let appData = null;
    const VOPTS = [['weather', 'weather'], ['budget', 'food budget'], ['completion', 'completion']];
    let SLOT2 = 'weather'; try { const v = localStorage.getItem('wheel-slot'); if (VOPTS.some(o => o[0] === v)) SLOT2 = v; } catch (e) {}   // the "variable" tile: weather, food budget or completion
    let WPOP = null, REPID = null;
    let weekOffset = 0;
    
    // Core parameters for SVG Drawing
    const R = 96; const CUTOUT = 0.4; const MAX_THICK = 26; const GAP = 2.5;
    
    const COLORS = {
      'bch351':'#b2e2b6','biochem':'#b2e2b6','bio240':'#9ed2f6','anat+phys':'#9ed2f6',
      'bsc494':'#e4b39b','teaching':'#e4b39b','gn427':'#d3f1bf','bioinformatics':'#d3f1bf',
      'gn521':'#91e3d6','molgen':'#91e3d6','pb421':'#c2c7f8','plant phys':'#c2c7f8',
      'phi325':'#fbe0a3','bioethics':'#fbe0a3','e115':'#e2d5f8','computing':'#e2d5f8'
    };

    let THEME = document.documentElement.getAttribute('data-theme') || 'default';
    const TMAP = {
      light: { '#b2e2b6':'#2FA84F','#9ed2f6':'#2F8FD8','#e4b39b':'#D9714A','#d3f1bf':'#6BB33A','#91e3d6':'#14A89A','#c2c7f8':'#6670D8','#fbe0a3':'#E09A14','#e2d5f8':'#9A62D8','#A6A6B1':'#8E8E93' },
      elegant: { '#b2e2b6':'#426345','#9ed2f6':'#4F7F86','#e4b39b':'#8C5A7A','#d3f1bf':'#5E9A5A','#91e3d6':'#3F7A5C','#c2c7f8':'#6A5A8C','#fbe0a3':'#A0627A','#e2d5f8':'#5E7A56','#A6A6B1':'#7A8478' }
    };
    TMAP.moody = TMAP.elegant;
    function colorFor(name) {
      let n = String(name || '').toLowerCase(), c = '#A6A6B1';
      const SC = (typeof appData !== 'undefined' && appData && appData.colors) || {};   // colors saved with courses added in the app
      if (COLORS[n]) c = COLORS[n]; else if (SC[n]) c = SC[n]; else { let hit = false; for (let k in COLORS) if (n.includes(k)) { c = COLORS[k]; hit = true; break; } if (!hit) for (let k in SC) if (n.includes(k)) { c = SC[k]; break; } }
      const m = TMAP[THEME]; return (m && m[c]) || c;
    }
    function applyTheme(t) {
      THEME = t; try { localStorage.setItem('wheel-theme', t); } catch (e) {}
      if (t === 'default') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
      const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = ({ light: '#F2F2F7', elegant: '#E5E3DF', moody: '#111111' })[t] || '#000000';
      each(() => drawWheel(false), renderTasks, renderGrades, renderAtt, renderSettings, renderSide);
    }

    // X6: accent colour and motion on the phone
    let PACC = (() => { try { return localStorage.getItem('wheel-accent') || ''; } catch (e) { return ''; } })();
    let PMOTION = (() => { try { return localStorage.getItem('wheel-motion') !== 'off'; } catch (e) { return true; } })();
    function applyPAcc() { const h = document.documentElement; if (PACC) h.style.setProperty('--tint', PACC); else h.style.removeProperty('--tint'); h.classList.toggle('hasacc', !!PACC); }
    // the gpa chart's first line takes the accent, unless it would look like one of the other two lines (same rule as the computer)
    function pChartCols(C) { if (!PACC) return C; const hue = x => { const [r, g, b] = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -99; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
      const near = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d) < 35; }; return near(PACC, C[1]) || near(PACC, C[2]) ? C : [PACC, C[1], C[2]]; }
    function applyPMotion() { document.documentElement.classList.toggle('no-mo', !PMOTION); }
    applyPAcc(); applyPMotion();
    document.addEventListener('change', e => { if (e.target.id === 'inv-school') { ACCT.school = e.target.value; return renderSettings(); } if (e.target.id === 'p-ts') { a11ySet('text', Number(e.target.value) || 1); return; } if (e.target.dataset && e.target.dataset.pa11y) { a11ySet(e.target.dataset.pa11y, e.target.checked); try { renderDash(); renderSettings(); } catch (x) {} return; } if (e.target.id === 'p-help') { try { localStorage.setItem('wheel-help', e.target.checked ? '1' : '0'); } catch (x) {} helpOn(e.target.checked); return; } if (e.target.id === 'p-motion') { PMOTION = e.target.checked; try { localStorage.setItem('wheel-motion', PMOTION ? 'on' : 'off'); } catch (x) {} applyPMotion(); } });

    function getWeekRange() {
      let now = new Date(); now.setDate(now.getDate() + (weekOffset * 7));
      let s = new Date(now); s.setDate(now.getDate() - now.getDay()); s.setHours(0,0,0,0);
      let e = new Date(s);   e.setDate(s.getDate() + 6);              e.setHours(23,59,59,999);
      return { s: s.getTime(), e: e.getTime() };
    }

    function updateWeekLabel() {
      if (typeof renderDash === "function") renderDash();
      const lbl = document.getElementById('week-label');
      if (weekOffset === 0) lbl.textContent = 'this week';
      else if (weekOffset === -1) lbl.textContent = 'last week';
      else if (weekOffset === 1) lbl.textContent = 'next week';
      else if (weekOffset > 1) lbl.textContent = `in ${weekOffset} wks`;
      else lbl.textContent = `${Math.abs(weekOffset)} wks ago`;
    }

    let wheelTok = 0, wheelPrev = null;
    function drawWheel(animate = false) {
      updateWeekLabel();
      const svg = document.getElementById('wheel-svg');
      
      if (!appData || !appData.assignments) {
        svg.innerHTML = `<circle cx="100" cy="100" r="${R-9}" fill="none" stroke-width="18" style="stroke:var(--track)"/>`;
        document.getElementById('wheel-pct').textContent = '–';
        document.getElementById('wheel-frac').textContent = 'loading…';
        return;
      }

      const rg = getWeekRange();
      const weekTasks = appData.assignments.filter(a => a.t >= rg.s && a.t <= rg.e);
      const doneTasks = weekTasks.filter(a => a.d);
      
      // Find classes that actually have assignments this week
      const belongs = (c, a) => a.c && c.toLowerCase().includes(String(a.c).toLowerCase());
      const activeCourses = appData.courses.filter(c => weekTasks.some(a => belongs(c, a)));

      let html = '', rings = [];
      if (activeCourses.length === 0) {
        html = `<circle cx="100" cy="100" r="${R-9}" fill="none" stroke-width="18" style="stroke:var(--track)"/>`;
      } else {
        const thick = Math.min(MAX_THICK, (R * (1 - CUTOUT)) / activeCourses.length);
        activeCourses.forEach((c, i) => {
          const mine = weekTasks.filter(a => belongs(c, a));
          const pct = mine.length ? (mine.filter(a => a.d).length / mine.length) : 0;
          const rad = R - (i * thick) - (thick / 2), w = Math.max(thick - GAP, 2);
          html += `<circle cx="100" cy="100" r="${rad}" fill="none" stroke-width="${w}" style="stroke:var(--track)"/>`;
          rings.push({ rad, w, pct, col: colorFor(c) });
        });
      }
      // coloured arcs end in a chevron (same shape as the grade summary); drawn as paths so they can animate
      const arc = (g, p) => {
        const t1 = p * 2 * Math.PI; if (t1 <= 0.001) return '';
        if (p >= 0.999) return `<circle cx="100" cy="100" r="${g.rad}" fill="none" stroke="${g.col}" stroke-width="${g.w}"/>`;
        const r1 = g.rad - g.w / 2, r2 = g.rad + g.w / 2, tc = Math.max(t1 - Math.min(.41 * g.w / g.rad, t1 * .6), 0), big = tc > Math.PI ? 1 : 0;
        const P = (r, t) => (100 + r * Math.sin(t)).toFixed(2) + ' ' + (100 - r * Math.cos(t)).toFixed(2);
        return `<path d="M${P(r2, 0)}A${r2} ${r2} 0 ${big} 1 ${P(r2, tc)}L${P(g.rad, t1)}L${P(r1, tc)}A${r1} ${r1} 0 ${big} 0 ${P(r1, 0)}Z" fill="${g.col}"/>`;
      };
      const arcs = ps => rings.map((g, i) => arc(g, ps[i])).join('');
      const to = rings.map(g => g.pct);
      // same week and same rings as last time → only the rings that changed move (e.g. 4/6 → 5/6), from where they were
      const geo = weekOffset + '|' + rings.map(g => g.rad.toFixed(2) + g.col).join(',');
      const from = !animate && wheelPrev && wheelPrev.geo === geo && wheelPrev.pcts.some((p, i) => Math.abs(p - to[i]) > 1e-6) ? wheelPrev.shown.slice() : null;
      wheelPrev = { geo, pcts: to, shown: to.slice() };
      const tok = ++wheelTok;
      svg.innerHTML = html + '<g id="wg"></g>';
      const wg = svg.querySelector('#wg');
      const pctEl = document.getElementById('wheel-pct'), tot = weekTasks.length, dn = doneTasks.length;
      const tween = (a0, ms, ease) => {
        const t0 = performance.now(), d0 = a0 === null ? 0 : null;
        const step = now => { if (tok !== wheelTok) return; const q = Math.min((now - t0) / ms, 1), e = ease(q), ps = to.map((t, i) => (a0 ? a0[i] : 0) + (t - (a0 ? a0[i] : 0)) * e);
          wg.innerHTML = arcs(ps); wheelPrev.shown = ps; if (q < 1) requestAnimationFrame(step); else wheelPrev.shown = to.slice(); };
        requestAnimationFrame(step);
      };
      if (animate && rings.length) tween(null, 800, q => 1 - Math.pow(1 - q, 4));
      else if (from) { wg.innerHTML = arcs(from); tween(from, 650, q => 1 - Math.pow(1 - q, 3)); }
      else wg.innerHTML = arcs(to);
      const wpv = weekTasks.length ? Math.round((doneTasks.length / weekTasks.length) * 100) : 0, wpe = document.getElementById('wheel-pct');
      wpe.textContent = weekTasks.length ? wpv + '%' : '–'; wpe.classList.toggle('full', wpv >= 100);   // three digits: a size smaller so it sits inside the rings
      document.getElementById('wheel-frac').textContent = weekTasks.length ? `${doneTasks.length}/${weekTasks.length}` : '';
    }

    // now = true (pull to refresh, opening the app): wait for any fetch already on its way, never use a cached response,
    // and put what comes back on screen right away instead of waiting for undo windows to close
    // every request is a POST with the key in its body, so the key never sits in a URL, browser history or Google's request logs.
    // a POST that a browser drops ("load failed") is tried once more after a moment.
    function apiSend(body, ctl, retry) {
      if (CLOUD()) return Cloud.call(Object.assign({}, body));
      const go = () => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined, body: JSON.stringify(Object.assign({}, body, authOf())) }).then(r => r.json());
      return go().catch(e => { if (!retry || (e && (e.name === 'SyntaxError' || e.name === 'AbortError'))) throw e; return new Promise(r => setTimeout(r, 900)).then(go); });
    }
    const apiGet = (q, ctl) => apiSend(Object.assign({ action: 'read' }, q), ctl, true);   // reads: safe to repeat
    let fetchP = null, fetchNow = false;
    function fetchData(silent, now) {
      if (DEMO) { if (!silent) { appData = demoData(); synced(); } return Promise.resolve(); }
      if (!authed()) { gate('signin'); return Promise.resolve(); }
      if (CLOUD() && !INVITED) return checkInvite().then(ok => ok ? fetchData(silent, now) : null);
      if (now) fetchNow = true;
      if (fetchP && Date.now() - fetchT0 < 25000) return fetchP;   // a request cut off when the phone slept never answers: start over after 25 s
      const me = fetchT0 = Date.now(); fetching = true;
      const ctl = typeof AbortController === 'function' ? new AbortController() : null; setTimeout(() => { if (ctl) ctl.abort(); }, 20000);
      return fetchP = apiGet({ term: TERM }, ctl)
        .then(data => {
          if (me !== fetchT0) return; fetching = false; fetchP = null; const asap = fetchNow; fetchNow = false;
          if (asap && pending) commit(pending);
          if (data.error) { const e = new Error(data.error); e.app = true; throw e; }
          if (CLOUD() && Setup.needed(data)) setTimeout(() => Setup.open({ phone: true, post, data: () => appData, color: code => ink(colorFor(code)), user: () => Cloud.user() || {}, reload: () => fetchData(false, true), onDone: () => { try { document.querySelector('.nav-item[data-target="view-dashboard"]').click(); } catch (e) {} } }), 0);   // a new account: the welcome walkthrough (setup.js)
          setTimeout(photoSync, 0);
          if (EVT) { data.events = EVT.events; data.calendars = EVT.calendars; }
          ['assignments', 'attendance', 'courses'].forEach(k => { if (!Array.isArray(data[k])) data[k] = []; });   // a history-only semester: empty lists, not missing ones
          applyOv(data); stash = data; saveCache(data); mergeIss(data.notes);
          document.getElementById('error-msg').style.display = 'none';
          flushStash(asap);
          loadEvents();
        })
        .catch(err => {
          if (me !== fetchT0) return; fetching = false; fetchP = null; fetchNow = false; console.error(err);
          if (silent && appData) return;
          document.getElementById('wheel-frac').textContent = '';
          const errBox = document.getElementById('error-msg'), m = String(err && err.message || '');
          const why = !TOKEN ? 'no connection key' : /bad token/.test(m) ? 'wrong connection key' : err && err.app ? 'couldn’t load the sheet: ' + m : 'couldn’t reach the sheet';
          errBox.innerHTML = `<span>${esc(why)}</span>${TOKEN ? '<button class="btn sm retry" type="button">try again</button>' : ''}`;
          const rb = errBox.querySelector('.retry'); if (rb) rb.onclick = () => { errBox.style.display = 'none'; document.getElementById('wheel-frac').textContent = 'loading…'; fetchData(false, true); };
          errBox.style.display = 'block';
        });
    }
    let fetching = false, stash = null, fetchT0 = 0;
    let EVT = null; try { EVT = JSON.parse(localStorage.getItem('wheel-ev') || 'null'); } catch (e) {}
    let evFetching = false;
    // calendar comes from its own (cached) request so a slow calendar never holds up the sheet
    function loadEvents(fresh) {
      if (DEMO || evFetching) return; evFetching = true;
      apiGet({ part: 'events', fresh: fresh ? 1 : 0 }).then(r => {
        evFetching = false; if (!r || r.error || !r.events) return;
        EVT = { events: r.events, calendars: r.calendars }; try { localStorage.setItem('wheel-ev', JSON.stringify(EVT)); } catch (e) {}
        if (appData) { appData.events = r.events; appData.calendars = r.calendars; saveCache(); try { renderDash(); renderSide(); } catch (e) {} }
      }).catch(() => { evFetching = false; });
    }
    let RESUME = null;
    function smoothReload() {
      try { localStorage.setItem('wheel-resume', JSON.stringify({ v: scrollView, s: $('scroll-container').scrollTop, f: filter, p: scrollPos, t: Date.now() })); } catch (e) {}
      document.body.style.transition = 'opacity .22s ease'; document.body.style.opacity = '0';
      setTimeout(() => location.reload(), 230);
    }
    // fetch the newest app.html straight from the server; if its build differs from ours, reload into it
    function checkUpdate() {
      if (DEMO || !/github\.io$/.test(location.hostname)) return Promise.resolve(false);
      return fetch(location.origin + location.pathname + '?v=' + Date.now(), { cache: 'reload' }).then(r => r.text()).then(t => {
        const m = /const BUILD = '([a-z]?\d[^']*)'/.exec(t);
        if (m && m[1] !== BUILD && !busy()) { smoothReload(); return true; }
        return false;
      }).catch(() => false);
    }
    // pull down at the top of any tab to refresh
    (function () {
      const sc = document.getElementById('scroll-container'), ind = document.getElementById('ptr'); let y0 = null, x0 = 0, lock = null, pull = 0, busyP = false;
      const view = () => document.querySelector('.view.active');
      const set = (px, anim) => { const v = view(); if (v) { v.style.transition = anim ? 'transform .3s var(--spring)' : 'none'; v.style.transform = px ? 'translateY(' + px + 'px)' : ''; }
        ind.style.transition = anim ? 'opacity .25s, transform .3s var(--spring)' : 'none'; ind.style.opacity = Math.min(px / 50, 1); ind.style.transform = 'translate(-50%,' + (px * .5 - 7) + 'px) rotate(' + (px * 4) + 'deg)'; };
      sc.addEventListener('touchstart', e => { const inEdit = typeof PEDIT !== 'undefined' && PEDIT && e.target.closest && e.target.closest('#pgrid');
        y0 = (!busyP && !inEdit && sc.scrollTop <= 0 && e.touches.length === 1) ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; lock = null; pull = 0; }, { passive: true });
      sc.addEventListener('touchmove', e => {
        if (y0 === null) return; const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
        if (!lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; lock = Math.abs(dy) > Math.abs(dx) * 1.6 ? 'y' : 'x'; }   // decide once per touch: a sideways swipe (flipping a stack) never pulls to refresh
        if (lock === 'x') { if (pull) set(pull = 0, true); return; }
        if (dy <= 0 || sc.scrollTop > 0) { if (pull) set(pull = 0, true); return; }
        if (e.cancelable) e.preventDefault(); pull = Math.min(dy * .5, 90); set(pull);
      }, { passive: false });
      sc.addEventListener('touchend', () => {
        if (y0 === null) return; y0 = null;
        if (pull < 60) { set(pull = 0, true); return; }
        busyP = true; set(56, true); ind.classList.add('spin');
        Promise.all([checkUpdate(), fetchData(false, true), DEMO ? new Promise(r => setTimeout(r, 700)) : Promise.resolve(), (loadWx(), Promise.resolve())])
          .catch(() => {}).then(() => { setTimeout(() => { ind.classList.remove('spin'); set(pull = 0, true); busyP = false; }, 250); });
      }, { passive: true });
    })();
    function busy() {
      const ae = document.activeElement, ed = ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && !/checkbox|radio|color|range/.test(ae.type) && ae.value !== ae.defaultValue;   // a box that's only focused doesn't hold back new data
      return !!(pending || hold || ed || ['sheet', 'csheet', 'asheet'].some(id => $(id).classList.contains('show')));
    }
    function flushStash(asap) {
      if (!stash) return;
      if (asap && hold) hold = false;   // a refresh you asked for doesn't wait on row animations
      if (busy()) { setTimeout(flushStash, asap ? 400 : 2000); return; }
      applyOv(stash); appData = stash; stash = null; synced();
    }
    function saveCache(d) { try { localStorage.setItem('wheel-cache', JSON.stringify({ ts: Date.now(), data: d || appData })); } catch (e) {} }

    // Local changes stay on screen until the sheet shows the same thing (or 90 s pass), so a slow save never makes things pop back.
    const OV = {}, gradeHold = new Set(), DEL = {};   // DEL: deleted here, hidden until the sheet agrees (90 s)
    const kOf = a => a.c + '|' + a.n + '|' + a.t;
    const snapOf = a => ({ r: a.r, n: a.n, c: a.c, y: a.y, t: a.t, d: a.d, g: a.g });
    function setOv(key, base, fields, add) {
      const o = OV[key] || (OV[key] = { base: base, f: {}, add: !!add });
      Object.assign(o.f, fields); o.exp = Date.now() + 90000;
    }
    const same = (x, y) => String(x == null ? '' : x) === String(y == null ? '' : y);
    function applyOv(data) {
      const now = Date.now(); if (data.assignments) data.assignments = data.assignments.filter(x => !(DEL[kOf(x)] > now));
      const L = data.assignments || [];
      Object.keys(OV).forEach(k => {
        const o = OV[k]; if (now > o.exp) { delete OV[k]; return; }
        const nk = kOf(Object.assign({}, o.base, o.f));
        if (L.some(x => kOf(x) === nk && Object.keys(o.f).every(p => same(x[p], o.f[p])))) { delete OV[k]; return; }   // sheet caught up
        const old = L.find(x => kOf(x) === k);
        if (old) Object.assign(old, o.f); else if (o.add) L.push(Object.assign({}, o.base, o.f));
      });
    }

    // Week Nav Listeners
    document.getElementById('btn-prev').addEventListener('click', (e) => { e.preventDefault(); weekOffset--; drawWheel(true); });
    document.getElementById('btn-next').addEventListener('click', (e) => { e.preventDefault(); weekOffset++; drawWheel(true); });

