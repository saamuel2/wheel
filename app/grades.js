    // --- GRADES TAB + CLASS OVERVIEW ---
    const OPS = [1, .8, .62, .48, .38, .3, .24, .2];
    const f2 = n => (n == null || isNaN(n)) ? '' : fmt2(n);
    const fp = n => (n == null || isNaN(n)) ? '' : String(Math.round(n * 1000) / 1000);   // grade points: 4.333 × 3 = 12.999, not 13
    const CHEV = '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l6 6-6 6"/></svg>';
    const cname = c => String(c.name || '').toLowerCase();
    let gpaShown = !TOKEN;   // friends see their gpa; sam keeps his behind the eye
    // serif digits sit differently in the 46px line box; nudge them so the ink is centred (dark/light untouched)
    function fixGv() {
      document.querySelectorAll('#gpa-card .gv').forEach(el => {
        el.style.transform = '';
        if (THEME !== 'elegant' && THEME !== 'moody') return;
        if (el.querySelector('svg')) return;
        const cs = getComputedStyle(el), cx = document.createElement('canvas').getContext('2d');
        cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        const m = cx.measureText('H'); if (!m.fontBoundingBoxAscent) return;
        const L = parseFloat(cs.lineHeight), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent, base = (L - (A + D)) / 2 + A, ctr = base - m.actualBoundingBoxAscent / 2;
        el.style.transform = 'translateY(' + (L / 2 - ctr).toFixed(2) + 'px)';
      });
    }
    function gpaHow(g) {
      return '';   // the gpa's working is left out on the phone too, like the computer (course grades keep theirs)
      if (!gpaShown) return '';
      const lg = g.courses.filter(c => c.gp != null && c.credits > 0), pf = g.courses.filter(c => c.passFail); if (!lg.length) return '';
      const pts = lg.reduce((s, c) => s + c.gp * c.credits, 0), cr = lg.reduce((s, c) => s + c.credits, 0);
      return '<div class="grp">how it was calculated</div><div class="group"><ol class="trace">' + lg.map(c => `<li>${esc(spaceCode(c.code))}: ${esc(c.letter)} = ${c.gp} × ${c.credits} cr = ${fp(c.gp * c.credits)}</li>`).join('') +
        (pf.length ? `<li>${esc(pf.map(c => spaceCode(c.code)).join(', '))}: pass/fail, not in gpa</li>` : '') + `<li>${fp(pts)} grade points ÷ ${cr} credits = ${cr ? (pts / cr).toFixed(3) : '–'}</li></ol></div>`;
    }
    // class grades + GPA are recalculated here with the sheet's own engine so a grade typed in the app shows up at once
    function localGrades(d) {
      try {
        const g = d && d.grades; if (!g || typeof Engine === 'undefined' || !g.courses.some(c => c.rule)) return;
        const pad = n => String(n).padStart(2, '0'), ymd = ms => { const x = new Date(ms); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
        const items = (d.assignments || []).map(a => ({ name: a.n, cls: a.c, type: a.y, due: ymd(a.t), grade: a.g === '' ? null : a.g, possible: a.o }));
        const ab = {}; (d.attendance || []).forEach(x => ab[String(x.code).toLowerCase()] = x.dates.length);
        const rv = o => JSON.parse(JSON.stringify(o), (k, v) => v === '-inf' ? -Infinity : v === 'inf' ? Infinity : v);
        g.courses = g.courses.map(c => {
          if (!c.rule) return c;
          let rule, r; try { rule = c._rule || (c._rule = rv(c.rule)); r = Engine.grade(rule, items, { absences: ab }); } catch (e) { console.error('grading ' + c.code, e); return Object.assign({}, c, { raw: null, letter: '', gp: null, cats: [] }); }   // one course failing shows – for that course only
          const cnt = r.cats.filter(k => k.kind === 'normal'), tot = cnt.reduce((s, k) => s + (k.weight || 0), 0);
          return Object.assign({}, c, { raw: r.value, letter: r.letter || '', gp: r.gp, trace: r.trace,
            cats: r.cats.map(k => ({ name: k.name, abbr: k.abbr, kind: k.kind, w: k.weight, poss: k.count, graded: k.graded, pct: k.pct, share: k.kind === 'normal' && tot ? (k.weight || 0) / tot : 0, notes: k.notes, att: k.att || null })) });
        });
        g.gpa = Engine.gpa(g.courses);
      } catch (e) { console.error('localGrades', e); }
    }
    function renderGrades() {
      localGrades(appData);
      const box = $('grades-box'), g = appData && appData.grades;
      if (!g) { box.innerHTML = appData ? NOCOURSE() : '<div class="empty">loading…</div>'; return; }
      box.innerHTML = `<div class="group gpa" id="gpa-card"><div><div class="tl">gpa</div><div class="gv${gpaShown ? '' : ' eyebox'}">${gpaShown ? (g.gpa != null ? Number(g.gpa).toFixed(3) : '–') : '<svg class="eye" viewBox="2 9 20 11" width="46" height="25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c2.2 3.6 5.4 5.4 9 5.4s6.8-1.8 9-5.4"/><path d="M5.2 14.6 3.5 16.6M9.2 16.4l-.9 2.4M14.8 16.4l.9 2.4M18.8 14.6l1.7 2"/></svg>'}</div></div>${gpaShown ? `<div class="r"><div class="tl">credit hours</div><div class="gv sm">${(cr => cr ? cr : '–')(g.credits != null ? g.credits : g.courses.reduce((n, c) => n + (Number(c.credits) || 0), 0))}</div></div>` : ''}</div>` +
        gpaHow(g) +
        '<div class="grp">courses</div><div class="group">' + (g.courses.length ? '' : NOCOURSE()) + g.courses.map(c => {
          const col = colorFor(c.code);
          return `<div class="task pad" data-code="${esc(c.code)}"><div class="tmain"><div class="tname"><b style="color:${ink(col)}">${esc(c.code)}</b> ${esc(cname(c))}</div>` +
            `<div class="tsub">${c.credits} cr</div></div>` +
            `<span class="gr gcols"><span class="gn">${c.raw != null ? f2(c.raw) : '–'}</span><span class="gl">${c.raw != null && c.letter ? esc(c.letter) : ''}</span></span>${CHEV}</div>`;
        }).join('') + '</div>';
      fixGv();
    }
    // shaded edge = chevron pointing clockwise (set CHEVRON = false to go back to the plain arc)
    const CHEVRON = true;
    function chev(off, len, col, op) {
      const R = 76, C = 2 * Math.PI * R, r1 = R - 11, r2 = R + 11, k = 2 * Math.PI / C;
      const t0 = off * k, t1 = t0 + len * k, tc = t1 - Math.min(9 / R, (t1 - t0) * .6), big = (tc - t0) > Math.PI ? 1 : 0;
      const P = (r, t) => (100 + r * Math.sin(t)).toFixed(2) + ' ' + (100 - r * Math.cos(t)).toFixed(2);
      return `<path d="M${P(r2, t0)}A${r2} ${r2} 0 ${big} 1 ${P(r2, tc)}L${P(R, t1)}L${P(r1, tc)}A${r1} ${r1} 0 ${big} 0 ${P(r1, t0)}Z" fill="${col}" fill-opacity="${op}"/>`;
    }
    function donut(c, col) {
      const cats = c.cats.filter(k => k.share > 0), R = 76, C = 2 * Math.PI * R; let off = 0, h = '';
      cats.forEach((k, i) => {
        const len = k.share * C, seg = Math.max(len - 3, 1), fill = k.poss ? Math.min(k.graded / k.poss, 1) : 0;
        const ring = (d, stroke, extra) => `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${stroke}" stroke-width="22" stroke-dasharray="${d} ${C - d}" stroke-dashoffset="${-off}" transform="rotate(-90 100 100)" ${extra || ''}/>`;
        h += ring(seg, 'rgba(255,255,255,.1)', 'class="dtr"');
        if (fill > 0) h += (CHEVRON && fill < 0.999) ? chev(off, seg * fill, col, OPS[i % OPS.length]) : ring(seg * fill, col, `stroke-opacity="${OPS[i % OPS.length]}"`);
        off += len;
      });
      return `<svg viewBox="0 0 200 200">${h}</svg><div class="c"><div class="cl" style="color:${ink(col)}">${esc(c.letter || '–')}</div><div class="cp">${c.raw != null ? f2(c.raw) : ''}</div></div>`;
    }
    let csT = null;
    function openClass(code) {
      const c = appData && appData.grades && appData.grades.courses.find(x => x.code === code); if (!c) return;
      const col = colorFor(c.code); let i = 0;
      const cats = c.cats.map(k => {
        const w = k.share > 0, op = w ? OPS[i++ % OPS.length] : 1;
        const right = k.extra != null ? '+' + f2(k.extra) : (k.pct != null ? f2(k.pct) : '–');
        return `<div class="task pad static"><i class="dot" style="background:${col};opacity:${w ? op : .3}"></i><div class="tmain"><div class="tname">${esc(String(k.name).toLowerCase())}</div>` +
          `<div class="tsub"><span>${w ? Math.round(k.share * 100) + '% of grade' : (k.kind && k.kind !== 'normal' ? esc(k.kind === 'bonus' ? 'bonus' : k.kind === 'flat' ? '± final' : 'extra credit') : 'extra credit')}</span><span class="gp">${k.att ? 'from attendance' : k.graded + ' of ' + k.poss + ' graded'}</span></div>${(k.notes || []).length ? `<div class="tnote">${esc(k.notes.join('; '))}</div>` : ''}</div><span class="tg">${right}</span></div>`;
      }).join('');
      const left = appData.assignments.filter(a => !a.d && a.c === c.code).sort((x, y) => (x.t - y.t) || (x.r - y.r));
      const rest = left.length ? left.map(a => `<div class="task pad static"><div class="tmain"><div class="tname">${esc(a.n)}</div><div class="tsub">${[a.y ? esc(a.y) : '', dayLabel(a.t)].filter(Boolean).map(x => '<span class="gp">' + x + '</span>').join('')}</div></div></div>`).join('')
        : '<div class="empty-row">nothing left</div>';
      $('c-title').textContent = c.code + ' ' + cname(c);
      $('c-body').innerHTML = `<div class="dn">${donut(c, col)}</div>` +
        '<div class="grp">categories</div><div class="group">' + cats + '</div>' +
        ((c.trace || []).length ? '<div class="grp">how it was calculated</div><div class="group"><ol class="trace">' + c.trace.map(t => `<li>${esc(t)}</li>`).join('') + '</ol></div>' : '') +
        `<div class="grp">${left.length} still to do</div><div class="group">` + rest + '</div>';
      $('c-body').scrollTop = 0; clearTimeout(csT);
      $('scrim').style.display = 'block'; $('csheet').style.display = 'flex'; void $('csheet').offsetHeight;
      $('scrim').classList.add('show'); $('csheet').classList.add('show');
    }
    function closeClass() {
      $('csheet').style.transform = ''; $('csheet').classList.remove('show'); $('scrim').classList.remove('show');
      csT = setTimeout(() => { $('csheet').style.display = 'none'; $('scrim').style.display = 'none'; }, 460);
    }
    $('grades-box').addEventListener('click', e => {
      if (e.target.closest('#gpa-card')) { gpaShown = !gpaShown; renderGrades(); return; }
      const r = e.target.closest('[data-code]'); if (r) openClass(r.dataset.code);
    });
    $('c-done').addEventListener('click', closeClass);
    $('c-body').addEventListener('click', e => { const b = e.target.closest('[data-cal]'); if (b) toggleCal(b.dataset.cal); });
    // sheets close like iOS ones: pull down from the grabber, or from the content once it's scrolled to the top;
    // past 110px or a quick flick closes it (with a tap you can feel), otherwise it springs back
    function dragDismiss(sh, close) {
      let y0 = null, t0 = 0, dy = 0, lastY = 0, lastT = 0, v = 0, body = null, armed = false, buzzed = false;
      sh.addEventListener('touchstart', e => { body = e.target.closest('.sh-body, .wbody, #w-body, #r-body');
        if (body && body.scrollTop > 0) { y0 = null; return; } if (e.target.closest('input, textarea, select, .sw, .padw')) { y0 = null; return; }
        y0 = lastY = e.touches[0].clientY; t0 = lastT = performance.now(); dy = 0; v = 0; armed = !body; buzzed = false; }, { passive: true });
      sh.addEventListener('touchmove', e => { if (y0 === null) return; const y = e.touches[0].clientY, now = performance.now(), d = y - y0;
        if (!armed) { if (Math.abs(d) < 6) return; if (d < 0 || (body && body.scrollTop > 0)) { y0 = null; return; } armed = true; }   // pulling up inside the content scrolls it
        if (e.cancelable) e.preventDefault(); dy = Math.max(0, d); v = (y - lastY) / Math.max(1, now - lastT); lastY = y; lastT = now;
        sh.style.transition = 'none'; sh.style.transform = 'translateY(' + (dy > 0 ? dy : 0) + 'px)';
        if (dy > 110 && !buzzed) { buzzed = true; haptic(); } else if (dy < 100) buzzed = false; }, { passive: false });
      sh.addEventListener('touchend', () => { if (y0 === null) return; y0 = null; if (!armed) return;
        if (dy > 110 || (v > .55 && dy > 30)) { if (!buzzed) haptic(); sh.style.transition = 'transform .26s cubic-bezier(.4,0,1,1)'; sh.style.transform = 'translateY(110%)'; close(); setTimeout(() => { sh.style.transition = ''; sh.style.transform = ''; }, 480); }
        else { sh.style.transition = 'transform .5s var(--spring, cubic-bezier(.2,1.3,.35,1))'; sh.style.transform = ''; } });
    }
    dragDismiss($('wsheet'), closeWpop);   // (not the grading-rules sheet: closing it drops unsaved edits)
    (function () {
      const sh = $('csheet'); dragDismiss(sh, closeClass);
    })();

    // --- greeting (2am-12pm morning, 12-5pm afternoon, 5pm-2am evening) ---
    let ISSDRAFT = ''; try { ISSDRAFT = localStorage.getItem('wheel-issdraft') || ''; } catch (e) {}
    let ISS = []; try { ISS = JSON.parse(localStorage.getItem('wheel-issues') || '[]'); } catch (e) {}
    const saveISS = () => { try { localStorage.setItem('wheel-issues', JSON.stringify(ISS)); } catch (e) {} };
    function syncIss() {
      if (DEMO) return;
      ISS.filter(i => !i.s && !i.p).forEach(i => { i.p = 1; apiSend({ term: termQ(), action: 'note_add', text: i.x, ts: i.t })
        .then(j => { i.p = 0; if (j && j.ok) { i.s = 1; saveISS(); } }).catch(() => { i.p = 0; }); });
    }
    // the list is shared with the desktop through the sheet's Notes tab: server notes + any not sent yet; removing one resolves it there
    let ISSRM = []; try { ISSRM = JSON.parse(localStorage.getItem('wheel-issues-rm') || '[]'); } catch (e) {}
    const saveRM = () => { try { localStorage.setItem('wheel-issues-rm', JSON.stringify(ISSRM)); } catch (e) {} };
    const issKey = i => Math.round(i.t / 1000) + '|' + i.x;
    function mergeIss(notes) {
      if (!Array.isArray(notes)) return;
      const onServer = new Set(notes.map(issKey)); ISSRM = ISSRM.filter(k => onServer.has(k)); saveRM();
      const server = notes.filter(n => !ISSRM.includes(issKey(n))).sort((a, b) => a.t - b.t).map(n => ({ x: n.x, t: n.t, s: 1 }));
      ISS = server.concat(ISS.filter(i => !i.s && !onServer.has(issKey(i)))); saveISS();
      const ae = document.activeElement; if (!(ae && ae.id === 'iss-in')) renderSettings();
    }
    // send the open feedback to Claude: a scheduled Claude task picks it up within a few hours
    function askRow() {
      const a = appData && appData.claude && appData.claude.asked;
      return a ? `<div class="task srow iss-row"><span class="iss" style="color:var(--sub)">sent to claude ${esc(dayShort(a))} ${esc(fmtT(a))}</span><button class="rm" id="ask-cancel">cancel</button></div>`
        : '<button class="lrow" id="ask-claude">send to claude</button>';
    }
    function askClaude(cancel) {
      appData.claude = Object.assign({}, appData.claude, { asked: cancel ? null : Date.now() }); renderSettings(); if (DEMO) return;
      const body = { token: TOKEN, term: termQ(), action: 'claude_ask', cancel: !!cancel };
      apiSend(body, null, true)
        .then(j => { if (!j || !j.ok) throw 0; appData.claude = j.claude; renderSettings(); })
        .catch(() => { appData.claude = Object.assign({}, appData.claude, { asked: cancel ? Date.now() : null }); renderSettings(); showUndo('couldn’t reach the sheet', false); setTimeout(hideUndo, 2600); });
    }
    const dayShort = ms => new Date(ms).toLocaleDateString([], { weekday: 'short' }).toLowerCase();
    function resolveIss(it) {
      ISSRM.push(issKey(it)); saveRM(); if (DEMO) return;
      apiSend({ term: termQ(), action: 'note_done', text: it.x, ts: it.t }).catch(() => {});
    }
    const GR = { rand: false };   // name: what you typed; until then, the first name on your google account
    const grName = () => String(((appData && appData.profile && appData.profile.name) || '').split(/\s+/)[0]).trim().toLowerCase();   // the first name the app already has (12/18: no separate greeting name)
    try { Object.assign(GR, JSON.parse(localStorage.getItem('wheel-greet') || '{}')); } catch (e) {}
    const saveGR = () => { try { localStorage.setItem('wheel-greet', JSON.stringify(GR)); } catch (e) {} };
    const DOTW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    let GP = { key: '', text: '' }, demoG = null, demoI = -1;
    // demo only: tap the greeting to flip through every possible saying (like tapping the weather)
    $('dash-title').addEventListener('click', () => {
      if (!DEMO) return;
      const h = new Date().getHours(), part = h >= 2 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening', g = 'good ' + part, nm = grName() || 'friend';
      const all = [g + '!', g, g + ', ' + nm];
      if (part === 'morning') DOTW.forEach(d => { if (d === 'monday') all.push('happy ' + d + '!', 'happy ' + d, 'happy ' + d + ', ' + nm); });
      all.push('happy thanksgiving!', 'merry christmas!', 'happy new year!', 'happy halloween!');
      demoI = (demoI + 1) % all.length; demoG = all[demoI]; $('dash-title').textContent = demoG;
    });
    function setGreeting() {
      if (DEMO && demoG != null) { $('dash-title').textContent = demoG; return; }
      const now = new Date(), h = now.getHours(), part = h >= 2 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening', g = 'good ' + part;
      if (!GR.rand) { $('dash-title').textContent = g; return; }
      const name = grName(), key = part + '|' + now.toDateString() + '|' + name;
      if (GP.key !== key) {
        const hol = holidayOf(now), dw = DOTW[now.getDay()];
        let opts = [g + '!', g];
        if (name) opts.push(g + ', ' + name);
        if (part === 'morning') { opts.push('happy ' + dw + '!', 'happy ' + dw); if (name) opts.push('happy ' + dw + ', ' + name); }
        GP = { key, text: hol || opts[Math.floor(Math.random() * opts.length)] };
      }
      $('dash-title').textContent = GP.text;
    }
    // a fresh greeting each time the app is opened
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 30000) { GP.key = ''; setGreeting(); } });
    // --- EDIT / ADD / GRADE SHEET ---
    let editing = null, shT = null;
    const p2 = n => String(n).padStart(2, '0');
    const toStr = ms => { const d = new Date(ms); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const toMs = str => { const q = str.split('-'); return new Date(q[0], q[1] - 1, q[2]).getTime(); };
    const dueTxt = ms => { const y = new Date(ms).getFullYear(); return dayLabel(ms) + (y !== new Date().getFullYear() ? ' ' + y : ''); };
    function updDue() { const v = $('f-due').value; $('f-due-txt').textContent = v ? dueTxt(toMs(v)) : ''; }
    function formOk() { $('sh-save').disabled = !($('f-name').value.trim() && $('f-class').value && $('f-due').value); }
    function openSheet(a) {
      if (!appData || !appData.assignments) return;
      editing = a || null;
      const names = {};
      (appData.courses || []).forEach(c => { const w = String(c).split(' '); names[w[0]] = String(c); });
      appData.assignments.forEach(x => { if (x.c && !names[x.c]) names[x.c] = x.c; });
      $('f-class').innerHTML = '<option value=""></option>' + Object.keys(names).sort().map(k => `<option value="${esc(k)}">${esc(names[k])}</option>`).join('');
      $('sh-title').textContent = a ? 'edit assignment' : 'new assignment'; $('sh-save').textContent = a ? 'save' : 'add';
      $('f-name').value = a ? a.n : ''; $('f-class').value = a ? a.c : ''; $('f-type').value = a ? (a.y || '') : '';
      $('f-delg').hidden = !a; $('f-impg').hidden = !!a; $('f-due').value = a ? toStr(a.t) : ''; updDue(); $('f-grade').value = a && a.g != null && a.g !== '' ? fmtG(a.g) : ''; $('f-done').checked = a ? !!a.d : false;
      { const u = a ? mdUrlOf(a) : ''; $('f-mdg').hidden = !u; if (u) { $('f-md').href = u; $('f-md').textContent = 'open in ' + (/instructure|canvas/.test(u) ? 'canvas' : 'moodle'); } }
      formOk(); clearTimeout(shT);
      $('scrim').style.display = 'block'; $('sheet').style.display = 'flex'; void $('sheet').offsetHeight;
      $('scrim').classList.add('show'); $('sheet').classList.add('show');
      if (!a) $('f-name').focus(); else if (filter === 'grade') $('f-grade').focus();
    }
    function closeSheet() {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      $('sheet').style.transform = ''; $('sheet').classList.remove('show'); $('scrim').classList.remove('show');
      shT = setTimeout(() => { $('sheet').style.display = 'none'; $('scrim').style.display = 'none'; }, 460);
    }
    function saveSheet() {
      if ($('sh-save').disabled) return;
      if (pending) commit(pending);
      const g = $('f-grade').value.trim(), gn = g === '' ? null : (isNaN(Number(g)) ? g : Number(g));
      const vals = { n: $('f-name').value.trim(), c: $('f-class').value, y: $('f-type').value.trim().toUpperCase(), t: toMs($('f-due').value), d: $('f-done').checked, g: gn };
      closeSheet(); applySheet(editing, vals, $('f-due').value, gn);
    }
    function applySheet(a, vals, due, gn) {
      if (a && !appData.assignments.includes(a)) return;
      const snap = a ? Object.assign({}, a) : null; let item = a;
      const k0 = a ? kOf(a) : null;
      if (a) { Object.assign(a, vals); setOv(k0, snapOf(snap), vals); } else { item = Object.assign({ r: Math.max(2, ...appData.assignments.map(x => x.r)) + 1 }, vals); appData.assignments.push(item); setOv(kOf(item), snapOf(item), {}, true); }
      saveCache();
      renderTasks(); renderDash(); drawWheel(false);
      showUndo(a ? 'saved' : 'added', false); setTimeout(hideUndo, 1800);
      if (DEMO) return;
      const body = { token: TOKEN, term: termQ(), action: a ? 'edit' : 'add', row: a ? snap.r : null, match: snap ? { n: snap.n, c: snap.c } : null,
        fields: { done: vals.d, due: due, name: vals.n, className: vals.c, type: vals.y, grade: gn == null ? '' : gn } };
      // a retry tells the sheet to look for its own earlier try first (renamed row / already-added row), so nothing lands twice
      post(body, Object.assign({}, body, a ? { alt: { n: vals.n, c: vals.c } } : { retry: true }))
        .then(j => { if (!a && j.row) item.r = j.row; })
        .catch(() => {
          if (a) { Object.keys(a).forEach(k => delete a[k]); Object.assign(a, snap); delete OV[k0]; } else { const i = appData.assignments.indexOf(item); if (i >= 0) appData.assignments.splice(i, 1); delete OV[kOf(item)]; }
          saveCache();
          renderTasks(); renderDash(); drawWheel(false); showFail('couldn’t save', () => applySheet(a, vals, due, gn));
        });
    }
    $('f-imp').addEventListener('click', () => { closeSheet(); setTimeout(openImport, 300); });
    $('fab').addEventListener('click', () => $('topbar').dataset.v === 'view-attendance' ? openAbs(null) : openSheet(null));
    // course filter: a pull-down menu like the filter in messages; the button fills in while a course is picked
    function setCF(c) { CF = c || ''; try { localStorage.setItem('wheel-cfilter', CF); } catch (e) {} $('ffab').classList.toggle('on', !!CF); }
    function renderFmenu() {
      const cs = [...new Set(((appData && appData.assignments) || []).map(a => a.c).filter(Boolean))].sort((x, y) => String(x).localeCompare(String(y)));
      const ck = on => '<span class="ck">' + (on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' : '') + '</span>';
      $('fmenu').innerHTML = `<button data-cf="">${ck(!CF)}all courses</button>` + (cs.length ? '<hr>' : '') +
        cs.map(c => `<button data-cf="${esc(c)}">${ck(CF === c)}${esc(c)}<span class="dot" style="background:${colorFor(c)}"></span></button>`).join('');
    }
    function closeFmenu() { $('fmenu').classList.remove('show'); }
    $('ffab').addEventListener('click', e => { e.stopPropagation(); const m = $('fmenu'); if (m.classList.contains('show')) return closeFmenu(); renderFmenu(); m.classList.add('show'); });
    $('fmenu').addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if (!b) return; e.stopPropagation(); setCF(b.dataset.cf); gradeHold.clear(); renderTasks(); closeFmenu(); });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#fmenu, #ffab')) closeFmenu(); }, true);
    $('scroll-container').addEventListener('scroll', closeFmenu, { passive: true });
    setCF(CF);
    $('sh-cancel').addEventListener('click', closeSheet); $('f-del').addEventListener('click', () => { const a = editing; if (!a) return; closeSheet(); deleteAssignment(a); }); $('scrim').addEventListener('click', () => $('wsheet').classList.contains('show') ? closeWpop() : $('rsheet').classList.contains('show') ? closeRules() : $('asheet').classList.contains('show') ? closeAbs() : $('csheet').classList.contains('show') ? closeClass() : closeSheet()); $('sh-save').addEventListener('click', saveSheet);
    ['f-name', 'f-class', 'f-due'].forEach(id => { $(id).addEventListener('input', formOk); $(id).addEventListener('change', formOk); });
    $('f-due').addEventListener('input', updDue); $('f-due').addEventListener('change', updDue);
    $('task-list').addEventListener('change', e => { const i = e.target.closest('.gin'); if (!i) return; const a = rowOf(i); if (a) setGrade(a, i.value, i); });
    $('task-list').addEventListener('focusin', e => { const i = e.target.closest && e.target.closest('.gin'); if (!i) return; const a = rowOf(i); if (a && a.g != null && a.g !== '' && i.value !== String(a.g)) i.value = String(a.g); });   // editing shows every decimal
    $('task-list').addEventListener('click', e => { const b = e.target.closest('.g100'); if (!b) return; const a = rowOf(b), i = b.previousElementSibling; if (a && i) { const f = String(fullOf(a)); i.value = f; setGrade(a, f, i); } });
    // a plain tap on a row does nothing: the circle checks it off, a hold edits it
    // swipe the sheet down to dismiss; lift it above the keyboard
    (function () {
      const sh = $('sheet'); dragDismiss(sh, closeSheet);
      if (window.visualViewport) {
        const f = () => { const r = document.documentElement.style; r.setProperty('--vvh', visualViewport.height + 'px'); r.setProperty('--kb', Math.max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px'); };   // on the page, so every sheet (widget sheets too) sits above the keyboard
        f(); visualViewport.addEventListener('resize', f); visualViewport.addEventListener('scroll', f);
      }
    })();

