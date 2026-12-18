    // --- PHASE 2.3: ASSIGNMENTS, DASHBOARD LIST, UNDO, SETTINGS ---
    const IC = { r: '<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>', l: '<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>', p: '<svg class="ic" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>', ext: '<svg class="ic" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16L16 8M9 8h7v7"/></svg>' };   // one icon family (line, rounded, same stroke) instead of text glyphs
    const DEMO = /[?&]demo/.test(location.search) || !/github\.io$/.test(location.hostname);
    if (DEMO) setTimeout(() => demoBar(true), 0);
    const helpPref = () => { try { const v = localStorage.getItem('wheel-help'); return v == null ? null : v === '1'; } catch (e) { return null; } };
    setTimeout(() => helpOn(helpPref() == null ? !isOwner() : helpPref()), 0);   // "?" help: on for friends and the demo
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});   // opens offline from the saved copy
    let TERM = localStorage.getItem('wheel-term') || '';   // the semester you picked ('' = whichever is current)
    const termQ = () => (appData && appData.term) || TERM;
    let SEM_START = new Date(2026, 7, 16).getTime();   // Sunday of week 1 (classes began Wed Aug 19, 2026)
    let filter = 'upcoming', lastSync = null, pending = null, hold = false;
    let CF = ''; try { CF = localStorage.getItem('wheel-cfilter') || ''; } catch (e) {}   // sheet tab: show just one course ('' = all)
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
    const DAYS = ['sun','mon','tue','wed','thu','fri','sat'], MONS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const dayLabel = ms => { const d = new Date(ms); return DAYS[d.getDay()] + ' ' + (d.getMonth() + 1) + '/' + d.getDate(); };   // "sun 11/22", same as desktop
    const CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#1C1C1E" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    // readable course color for text: the course color, nudged toward white (dark themes) or black (light themes) until it
    // reaches 4.5:1 against the card. Fills (rings, bars, dots) keep the course color itself.
    const INK = {};

    // demo (?demo or anywhere but the live site): made-up classes only, the same set as the desktop demo, dated around today
    // an empty state: what this place is for, and the one thing to do next (act: data-first value, or '' for none)
    const firstHtml = (title, line, act, label) => `<div class="first"><b>${title}</b><span>${line}</span>${act ? `<button type="button" data-first="${act}">${label}</button>` : ''}</div>`;
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-first]'); if (!b) return; if (b.dataset.first === 'add') openSheet(null); if (b.dataset.first === 'import') openImport(); });
    const NOCOURSE = () => firstHtml('no courses yet', 'add your courses and how each one is graded on the computer, in settings › courses. they show up here right after.', '', '');
    function demoData() {   // demo.js: the same made-up semester the desktop shows
      const d = DemoData(); d.grades.gpa = null; d.grades.credits = d.grades.courses.reduce((a, c) => a + (c.credits || 0), 0);
      localGrades(d); return d;
    }
    let wheelDone = false, wxLoaded = false;
    function termsOf() { return (appData && appData.terms) || []; }
    function termNow() { return termsOf().find(t => t.id === (appData && appData.term)) || null; }
    function termCur() { return termsOf().find(t => t.status === 'current') || null; }
    function termPill() { const el = $('termpill'); if (!el) return; const t = termNow(), c = termCur(), on = !!(t && c && t.id !== c.id); el.hidden = !on; if (on) el.innerHTML = `viewing <b>${esc(t.name)}</b><button id="term-back">back</button>`; }
    function switchTerm(id) { const c = termCur(); TERM = c && c.id === id ? '' : id; try { localStorage.setItem('wheel-term', TERM); } catch (e) {}
      if (DEMO) { appData.term = id; synced(); return; } fetchData(false, true); }
    function isPastTerm(t) { const c = termCur(); return !t.sheet || t.status === 'finished' || !!(c && t.start && c.start && t.start < c.start); }
    const REPD = {};
    function loadRep(t) {   // a past semester's own grades, for its report card
      if (!t.sheet || REPD[t.id]) return; if (DEMO) { REPD[t.id] = demoData(); return; }
      REPD[t.id] = { loading: true };
      apiGet({ term: t.id })
        .then(d => { REPD[t.id] = d.error ? { error: d.error } : d; if (WPOP === 'rep' && REPID === t.id) renderWpop(); })
        .catch(() => { REPD[t.id] = { error: 'couldn’t reach the sheet' }; if (WPOP === 'rep' && REPID === t.id) renderWpop(); });
    }
    function termReport(t) {
      const key = (t.gpaTerm || t.id).toUpperCase(), rows = ((appData && appData.history) || []).filter(h => String(h.term).toUpperCase() === key);
      const g = rows.filter(r => r.hours > 0 && r.gp != null && r.gp !== ''), hrs = g.reduce((a, r) => a + r.hours, 0), pts = g.reduce((a, r) => a + r.gp * r.hours, 0);
      return { rows, gpa: hrs ? pts / hrs : null, total: rows.reduce((a, r) => a + (r.hours > 0 ? r.hours : 0), 0) };
    }
    // after google's consent screen: finish what was asked (connect the calendar, make the sheets copy)
    let AFTER_DONE = false;
    function afterGrant() { if (AFTER_DONE || !CLOUD()) return; AFTER_DONE = true; const a = Cloud.takeAfter();
      if (a === 'cal-on') { if (Cloud.has('cal')) { ptoast('google calendar connected'); setTimeout(() => loadEvents(true), 0); } else ptoast('google didn’t allow calendar access'); }
      if (a === 'sheets-copy') { if (Cloud.has('file')) setTimeout(() => exportAll('gsheet'), 300); else ptoast('google didn’t allow making the sheet'); } }
    function synced() { setTimeout(afterGrant, 0); if (CLOUD() && Cloud.has('cal') && appData && !(appData.events && appData.events.length)) setTimeout(() => loadEvents(), 0);
      lastSync = new Date(); setGreeting(); try { const t = termNow(); if (t && t.start) { const p = t.start.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); d.setDate(d.getDate() - d.getDay()); SEM_START = d.getTime(); } termPill(); } catch (e) {}
      if (DEMO) { if (!WX) setDemoWx(wxi); EV = EV || demoEvents(); }
      else { if (appData.events) EV = appData.events; if (!wxLoaded) { wxLoaded = true; loadWx(); } }
      drawWheel(!wheelDone && !RESUME); wheelDone = true; syncIss();
      if (RESUME) { const rs = RESUME; RESUME = null; requestAnimationFrame(() => requestAnimationFrame(() => { const sc = $('scroll-container'); sc.scrollTop = rs.s; $('topbar').classList.toggle('show', sc.scrollTop > 34);
        document.body.style.transition = 'opacity .3s ease'; document.body.style.opacity = ''; })); } each(renderTasks, renderGrades, renderAtt, renderSettings, renderSide);
    }

    const fmt2 = n => { const t = Number(n).toFixed(2); return t === '100.00' ? '100' : t; };
    const fmtG = g => { if (g == null || g === '') return ''; const n = Number(g); return isNaN(n) ? esc(g) : fmt2(n); };
    const bigType = y => /^(EX|PR|ES|FI)/i.test(String(y || ''));   // exams, finals, projects and essays stand out, like on the sheet and the desktop
    function miniRowHtml(a) {
      return `<div class="task mini${a.d ? ' done' : ''}${bigType(a.y) ? ' xp' : ''}" data-r="${a.r}" data-n="${esc(a.n)}" data-c="${esc(a.c)}"><button class="chk" style="--c:${colorFor(a.c)};--ci:${ink(colorFor(a.c))}"><i>${CHECK}</i></button><div class="tmain"><div class="tname">${esc(a.n)}</div></div></div>`;
    }
    function rowHtml(a, sub) {
      const col = colorFor(a.c), parts = [a.y ? esc(a.y) : '', fmtG(a.g), sub || ''].filter(Boolean);
      return `<div class="task${a.d ? ' done' : ''}${bigType(a.y) ? ' xp' : ''}" data-r="${a.r}" data-n="${esc(a.n)}" data-c="${esc(a.c)}">` +
        `<button class="chk" style="--c:${col};--ci:${ink(col)}"><i>${CHECK}</i></button>` +
        `<div class="tmain"><div class="tname">${esc(a.n)}</div><div class="tsub"><b style="color:${ink(col)}">${esc(a.c)}</b>${parts.map(x => '<span class="gp">' + x + '</span>').join('')}${(u => u ? `<span class="gp mmk" title="linked to ${/instructure|canvas/.test(u) ? 'canvas' : 'moodle'}">${lmsMark(/instructure|canvas/.test(u) ? 'canvas' : 'moodle')}</span>` : '')(mdUrlOf(a))}</div></div></div>`;
    }
    function listHtml(list, flat) {
      const T = new Date().setHours(0,0,0,0); let html = '', last = null;
      list.forEach(a => {
        const late = !a.d && a.t < T, g = flat ? '' : (late ? 'overdue' : dayLabel(a.t));
        if (g !== last) { if (last !== null) html += '</div>'; html += (g ? `<div class="grp${late ? ' late' : ''}">${g}</div>` : '') + '<div class="group">'; last = g; }
        html += rowHtml(a, flat ? dayLabel(a.t) : '');
      });
      return html + '</div>';
    }

    function renderDash() {
      if (hold) return;
      const box = $('dash-list');
      if (!appData || !appData.assignments) { box.innerHTML = ''; return; }
      const rg = getWeekRange();
      // this week: what's left first (with its day), then what's done, compact (checkbox + title), oldest first — still there to uncheck
      const wk = appData.assignments.filter(a => a.t >= rg.s && a.t <= rg.e).sort((x, y) => (x.t - y.t) || (x.r - y.r));
      const open = wk.filter(a => !a.d), done = wk.filter(a => a.d), T0 = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); })();
      const late = appData.assignments.filter(a => !a.d && a.t < T0 && a.t < rg.s).sort((x, y) => x.t - y.t);   // overdue from before this week, like the desktop
      box.innerHTML = (late.length ? '<div class="grp" style="color:var(--red)">' + late.length + ' overdue</div><div class="group">' + late.map(a => rowHtml(a, dayLabel(a.t))).join('') + '</div>' : '') + '<div class="grp">still to do</div><div class="group">' + (open.length ? open.map(a => rowHtml(a, dayLabel(a.t))).join('') : (appData.assignments.length ? (nx => nx.length ? '<div class="empty-row" style="padding-bottom:4px">nothing left this week. coming up:</div>' + nx.map(a => rowHtml(a, dayLabel(a.t))).join('') : '<div class="empty-row">all caught up</div>')(appData.assignments.filter(a => !a.d && a.t > rg.e).sort((x, y) => x.t - y.t).slice(0, 3)) : ((appData.setup || []).length ? firstHtml('nothing here yet', 'import what’s due from your syllabi and it shows up here, on the wheel and in the sheet.', appData.historyOnly ? '' : 'import', 'import your assignments') : firstHtml('nothing here yet', 'add your courses on a computer first (settings › courses), then import what’s due.', '', '')))) + '</div>' +
        (done.length ? '<div class="grp">done</div><div class="group mini">' + done.map(miniRowHtml).join('') + '</div>' : '');
    }

    const TICK = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    function gradeRowHtml(a) {
      const col = colorFor(a.c), has = a.g != null && a.g !== '', parts = [a.y ? esc(a.y) : '', dayLabel(a.t)].filter(Boolean);
      return `<div class="task gr-row${bigType(a.y) ? ' xp' : ''}" data-r="${a.r}" data-n="${esc(a.n)}" data-c="${esc(a.c)}"><div class="tmain"><div class="tname">${esc(a.n)}</div><div class="tsub"><b style="color:${ink(col)}">${esc(a.c)}</b>${parts.map(x => '<span class="gp">' + x + '</span>').join('')}</div></div>` +
        `<input class="gin" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="–" value="${has ? fmtG(a.g) : ''}"><button class="g100${has && Number(a.g) === fullOf(a) ? ' on' : ''}" aria-label="full marks">${TICK}</button></div>`;
    }
    const fullOf = a => (a.o != null && a.o !== '' && Number(a.o) > 0) ? Number(a.o) : 100;   // the check fills the out-of points, or 100
    function rowOf(el) { const row = el.closest('.task'); return row && appData ? appData.assignments.find(x => String(x.r) === row.dataset.r && x.n === row.dataset.n && x.c === row.dataset.c) : null; }
    function setGrade(a, raw, input) {
      const t = String(raw).trim(), prev = a.g == null ? '' : a.g; let g = t === '' ? '' : Number(t);
      const show = v => { input.value = v === '' || v == null ? '' : fmtG(v); input.nextElementSibling.classList.toggle('on', v !== '' && v != null && Number(v) === fullOf(a)); };
      if (t !== '' && isNaN(g)) { show(prev); return; }
      if (same(prev, g)) { show(prev); return; }
      const k = kOf(a); a.g = g; gradeHold.add(k); setOv(k, snapOf(a), { g: g }); localGrades(appData); saveCache(); show(g); renderGrades(); try { renderDash(); } catch (e) {}
      if (DEMO) return;
      post({ token: TOKEN, term: termQ(), action: 'edit', row: a.r, match: { n: a.n, c: a.c }, fields: { grade: g } })
        .catch(() => { a.g = prev; setOv(k, snapOf(a), { g: prev }); localGrades(appData); saveCache(); renderGrades(); if (input.isConnected) show(prev);
          showFail('couldn’t save', () => { const cur = (appData.assignments || []).find(x => kOf(x) === k); if (!cur) return;
            const live = Array.from(document.querySelectorAll('.gr-row')).find(r => r.dataset.r === String(cur.r) && r.dataset.n === cur.n && r.dataset.c === cur.c);
            setGrade(cur, g, live ? live.querySelector('.gin') : input); }); });
    }
    function renderTasks() {
      const hasG = !!(appData && appData.assignments && appData.assignments.some(a => a.g !== undefined));
      const F = [['upcoming','upcoming']].concat(hasG ? [['grade','to grade']] : [], [['all','all']]);   // "this week" lives on the dashboard
      if (!F.some(f => f[0] === filter)) filter = 'upcoming';
      const seg = $('seg'), key = F.map(f => f[0]).join();
      if (seg.dataset.k !== key) { seg.dataset.k = key; seg.innerHTML = '<i></i>' + F.map(f => `<button data-f="${f[0]}">${f[1]}</button>`).join(''); }
      seg.style.setProperty('--n', F.length); seg.style.setProperty('--i', F.findIndex(f => f[0] === filter));
      const box = $('task-list');
      if (!appData || !appData.assignments) { box.innerHTML = '<div class="empty">loading…</div>'; return; }
      const today = new Date(); today.setHours(0,0,0,0);
      const ws = new Date(today); ws.setDate(ws.getDate() - ws.getDay()); const we = new Date(ws); we.setDate(ws.getDate() + 7);
      let list = appData.assignments.filter(a => (
        filter === 'upcoming' ? !a.d : filter === 'done' ? a.d : filter === 'grade' ? (a.d && (a.g == null || a.g === '')) : filter === 'all' ? true : (a.t >= ws.getTime() && a.t < we.getTime())) || gradeHold.has(kOf(a)));
      if (CF && !appData.assignments.some(x => x.c === CF)) setCF('');
      if (CF) list = list.filter(x => x.c === CF);
      list.sort((x, y) => (x.t - y.t) || (x.r - y.r));
      if (filter === 'done') list.reverse();
      const groupBy = (arr, keyFn, headFn, rowFn) => { let h = '', last = null; arr.forEach(a => { const k = keyFn(a); if (k !== last) { if (last !== null) h += '</div>'; h += headFn(a) + '<div class="group">'; last = k; } h += rowFn(a); }); return h + '</div>'; };
      const wkStart = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
      const wkLabel = ms => { const n = Math.round((ms - SEM_START) / 6048e5) + 1; return '<span>' + (n < 1 ? 'before the semester' : 'week ' + n) + '</span>' + (ms === ws.getTime() ? '<span class="gp">this week</span>' : ''); };
      const cName = c => { const f = (appData.courses || []).find(x => x.toLowerCase().startsWith(String(c).toLowerCase() + ' ')); return f ? esc(f.slice(String(c).length + 1).toLowerCase()) : ''; };
      if (filter === 'grade') list.sort((x, y) => String(x.c).localeCompare(String(y.c)) || (x.t - y.t) || (x.r - y.r));
      box.innerHTML = list.length ? (filter === 'grade' ? groupBy(list, a => a.c, a => `<div class="grp"><b style="color:${ink(colorFor(a.c))}">${esc(a.c)}</b> ${cName(a.c)}</div>`, gradeRowHtml)
          : filter === 'done' || filter === 'all' ? groupBy(list, a => wkStart(a.t), a => `<div class="grp">${wkLabel(wkStart(a.t))}</div>`, a => rowHtml(a, dayLabel(a.t)))
          : listHtml(list, false))
        : !appData.assignments.length ? firstHtml('nothing on the sheet yet', 'bring in the whole semester at once: paste a list, or have an ai read your syllabus. the + button adds one at a time.', appData.historyOnly ? '' : 'import', 'import your assignments')
        : '<div class="empty">' + ({done:'nothing done yet', grade:'everything is graded', week:'nothing due this week'}[filter] || 'all caught up') + '</div>';
    }

    let again = null, failT = null;
    function showUndo(msg, withBtn) { again = null; clearTimeout(failT); UG = null; $('ug-btn').hidden = true; $('ugf').hidden = true; $('undo-msg').hidden = false; $('undo').classList.remove('ugon'); $('undo-msg').textContent = msg; $('undo-btn').textContent = 'undo'; $('undo-btn').style.display = withBtn ? '' : 'none'; $('undo').classList.add('show'); }
    // a save that gave up: the toast offers to send the exact same change again
    function showFail(msg, fn) { showUndo(msg, true); again = fn; $('undo-btn').textContent = 'try again'; failT = setTimeout(() => { if (again === fn) { again = null; hideUndo(); } }, 7000); }
    // Saves keep trying through dead spots (elevators, stairwells) for up to ~75 s, jumping ahead when the connection comes back.
    // Only a missing / garbled reply is retried; a real "no" from the sheet is not.
    const RETRY_MS = [1000, 2000, 3500, 5000, 8000, 12000, 15000];
    function post(body, retryBody) {
      const start = Date.now(); let n = 0;
      const once = b => { if (CLOUD()) return Cloud.call(Object.assign({}, b)); const ac = typeof AbortController === 'function' ? new AbortController() : null, to = ac && setTimeout(() => ac.abort(), 15000);
        return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify(Object.assign({}, b, authOf())), signal: ac ? ac.signal : undefined })
          .then(r => r.json()).finally(() => clearTimeout(to)); };
      const wait = ms => new Promise(res => { let t; const go = () => { clearTimeout(t); window.removeEventListener('online', go); res(); }; t = setTimeout(go, ms); window.addEventListener('online', go); });
      const attempt = () => once(n && retryBody ? retryBody : body).then(j => { if (!j || !j.ok) throw Object.assign(new Error((j && j.error) || 'couldn’t save'), { final: true }); return j; },
        err => { if (Date.now() - start > 75000) throw err; const ms = RETRY_MS[Math.min(n, RETRY_MS.length - 1)]; n++; return wait(ms).then(attempt); });
      return attempt();
    }
    function hideUndo() { $('undo').classList.remove('show'); }
    // "marked done · undo · grade": grade turns the popup into grade / out of / save for that assignment
    let UG = null, ugT = null;
    const gradable = a => { const c = appData && appData.grades && (appData.grades.courses || []).find(x => x.code === a.c); return !!(c && (c.cats || []).some(k => String(k.abbr).toLowerCase() === String(a.y || '').toLowerCase())); };
    function offerGrade(a) { if (!gradable(a)) return; UG = { a }; $('ug-btn').textContent = 'grade'; $('ug-btn').hidden = false; }
    function openGradeForm() {
      if (!UG) return; const a = UG.a; clearTimeout(ugT); if (pending) { clearTimeout(pending.timer); pending.timer = setTimeout(() => commit(pending), 60000); }
      $('undo-msg').hidden = true; $('undo-btn').style.display = 'none'; $('ugf').hidden = false; $('undo').classList.add('ugon');
      $('ug-n').textContent = a.n; $('ug-g').value = a.g == null || a.g === '' ? '' : String(a.g); $('ug-o').value = a.o == null ? '' : a.o; $('ug-btn').textContent = 'save'; UG.open = true;
      setTimeout(() => { $('ug-g').focus(); $('ug-g').select(); }, 30);
    }
    function saveGradeForm() {
      if (!UG) return; const a = UG.a, gv = $('ug-g').value.trim(), ov = $('ug-o').value.trim();
      if ((gv !== '' && isNaN(Number(gv))) || (ov !== '' && isNaN(Number(ov)))) { $('undo').classList.add('bad'); setTimeout(() => $('undo').classList.remove('bad'), 400); return; }
      const g = gv === '' ? '' : Number(gv), o = ov === '' ? null : Number(ov), prev = { g: a.g, o: a.o }, k = kOf(a);
      UG = null; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (pending && pending.a === a) commit(pending); else hideUndo();
      if (same(prev.g, g) && same(prev.o, o)) return;
      a.g = g; a.o = o; gradeHold.add(k); setOv(k, snapOf(a), { g: g, o: o }); localGrades(appData); saveCache(); renderGrades(); renderTasks(); try { renderDash(); } catch (e) {}
      if (DEMO) return;
      const send = () => post({ token: TOKEN, term: termQ(), action: 'edit', row: a.r, match: { n: a.n, c: a.c }, fields: { grade: g, outOf: o == null ? '' : o } })
        .catch(() => { a.g = prev.g; a.o = prev.o; setOv(k, snapOf(a), { g: prev.g, o: prev.o }); localGrades(appData); saveCache(); renderGrades(); renderTasks();
          showFail('couldn’t save the grade', () => { a.g = g; a.o = o; setOv(k, snapOf(a), { g: g, o: o }); localGrades(appData); saveCache(); renderGrades(); renderTasks(); send(); }); });
      send();
    }
    function release() { hold = false; renderTasks(); renderDash(); }

    // Tap a circle to check OR uncheck. Rows that leave the current list collapse away; 4-second undo, then the save is sent.
    function toggle(el) {
      if (pending) commit(pending);
      const a = appData.assignments.find(x => String(x.r) === el.dataset.r && x.n === el.dataset.n && x.c === el.dataset.c);
      if (!a) return;
      const to = !a.d, leaves = !!el.closest('#dash-list');   // dashboard: the row slides out and comes back in the other list
      if (!el.closest('#dash-list')) gradeHold.add(kOf(a));   // sheet tab: rows stay put until you press another sort button
      hold = true; setOv(kOf(a), snapOf(a), { d: to }); a.d = to; drawWheel(false); saveCache(); if (to) haptic();
      el.classList.toggle('done', to); const ck = el.querySelector('.chk'); if (ck && to) { ck.classList.remove('ckpop'); void ck.offsetWidth; ck.classList.add('ckpop'); }
      if (leaves) setTimeout(() => el.classList.add('out'), 280);
      setTimeout(release, leaves ? 720 : 450);
      const p = { a: a, to: to, timer: setTimeout(() => commit(p), to && gradable(a) ? 6000 : 3000) };
      pending = p; showUndo(to ? 'marked done' : 'marked not done', true); if (to) offerGrade(a);
    }
    // mark a row done from elsewhere (the moodle "turned in" question): same undo and save as tapping its circle
    function setDoneP(row) {
      const a = appData.assignments.find(x => kOf(x) === kOf(row)) || row; if (a.d) return; if (pending) commit(pending);
      setOv(kOf(a), snapOf(a), { d: true }); a.d = true; drawWheel(false); saveCache(); try { renderDash(); } catch (e) {}
      const p = { a, to: true, timer: setTimeout(() => commit(p), 3000) }; pending = p; showUndo('marked done', true);
    }
    // hold a row in the sheet tab to delete it
    // in-app confirm (instead of the browser's dialog): resolves true for the action, false for cancel
    function ask(q, okLabel) {
      return new Promise(res => {
        const el = document.createElement('div'); el.className = 'ask-scrim';
        el.innerHTML = `<div class="ask" role="alertdialog" aria-modal="true" aria-label="${esc(q)}"><div class="ask-q">${esc(q)}</div><div class="ask-b"><button class="btn" data-ask="0">cancel</button><button class="btn danger" data-ask="1">${esc(okLabel)}</button></div></div>`;
        const done = v => { document.removeEventListener('keydown', key, true); el.classList.remove('on'); setTimeout(() => el.remove(), 200); res(v); };
        const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); } else if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); done(true); } };
        el.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) done(b.dataset.ask === '1'); else if (e.target === el) done(false); });
        document.addEventListener('keydown', key, true); document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
        setTimeout(() => { const b = el.querySelector('[data-ask="1"]'); if (b) b.focus(); }, 0);
      });
    }
    function deleteAssignment(a, again) {
      if (!again) return ask('delete ' + a.n + '?', 'delete').then(ok => { if (ok) deleteAssignment(a, true); });
      const k = kOf(a), i = appData.assignments.indexOf(a); if (i < 0) return;
      if (pending) commit(pending);
      DEL[k] = Date.now() + 90000; delete OV[k]; gradeHold.delete(k); appData.assignments.splice(i, 1); localGrades(appData); saveCache(); drawWheel(false); renderTasks(); renderGrades(); try { renderDash(); } catch (e) {}
      if (DEMO) return;
      apiSend({ term: termQ(), action: 'delete', row: a.r, match: { n: a.n, c: a.c } })
        .then(j => { if (!j || !j.ok) throw new Error('x'); setTimeout(() => fetchData(true), 1500); })
        .catch(() => { delete DEL[k]; appData.assignments.splice(Math.min(i, appData.assignments.length), 0, a); localGrades(appData); saveCache(); drawWheel(false); renderTasks(); renderGrades(); showFail('couldn’t delete ' + a.n, () => deleteAssignment(a, true)); });
    }
    (function () {
      let timer = null, sx = 0, sy = 0, fired = false;
      const root = document.body;   // dashboard and sheet tab alike
      const stop = () => { clearTimeout(timer); timer = null; };
      root.addEventListener('touchstart', e => {
        const row = e.target.closest('.task[data-r]'); if (!row || e.target.closest('input, .chk')) return;
        fired = false; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        timer = setTimeout(() => { fired = true; haptic();   // hold to edit; delete lives in the editor
          const a = appData.assignments.find(x => String(x.r) === row.dataset.r && x.n === row.dataset.n && x.c === row.dataset.c); if (a) openSheet(a); }, 500);
      }, { passive: true });
      root.addEventListener('touchmove', e => { const t = e.touches[0]; if (Math.abs(t.clientX - sx) > 8 || Math.abs(t.clientY - sy) > 8) stop(); }, { passive: true });
      root.addEventListener('touchend', e => { stop(); if (fired) { e.preventDefault(); fired = false; } });
      root.addEventListener('touchcancel', stop);
      root.addEventListener('contextmenu', e => { if (e.target.closest('.task[data-r]')) e.preventDefault(); });
    })();
    function undo() {
      if (!pending) return;
      clearTimeout(pending.timer); pending.a.d = !pending.to; setOv(kOf(pending.a), snapOf(pending.a), { d: !pending.to }); saveCache(); pending = null;
      hideUndo(); release(); drawWheel(false);
    }
    function commit(p) {
      clearTimeout(p.timer);
      if (pending === p) { pending = null; hideUndo(); }
      if (DEMO) return;
      post({ token: TOKEN, term: termQ(), action: p.to ? 'done' : 'undone', row: p.a.r, n: p.a.n, c: p.a.c })
        .catch(() => { const cur = appData.assignments.find(x => kOf(x) === kOf(p.a)) || p.a; cur.d = !p.to; setOv(kOf(cur), snapOf(cur), { d: !p.to }); saveCache(); release(); drawWheel(false);
          showFail('couldn’t save', () => { const c2 = appData.assignments.find(x => kOf(x) === kOf(cur)); if (!c2) return;
            c2.d = p.to; setOv(kOf(c2), snapOf(c2), { d: p.to }); saveCache(); release(); drawWheel(false); commit({ a: c2, to: p.to }); }); });
    }

