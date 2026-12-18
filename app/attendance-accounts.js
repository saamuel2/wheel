    // --- ATTENDANCE TAB (2.12) ---
    function renderAtt() {
      const box = $('att-box'), at = appData && appData.attendance;
      if (!at) { box.innerHTML = appData ? NOCOURSE() : '<div class="empty">loading…</div>'; return; }
      const nm = {}; ((appData.grades && appData.grades.courses) || []).forEach(c => nm[c.code] = cname(c));
      box.innerHTML = '<div class="group">' + (at.length ? '' : NOCOURSE()) + at.map(a => `<div class="task pad" data-ac="${esc(a.code)}"><div class="tmain"><div class="tname"><b style="color:${ink(colorFor(a.code))}">${esc(a.code)}</b> ${esc(nm[a.code] || '')}</div>` +
        `<div class="tsub">${esc(a.rule || '')}</div></div><button class="iconbtn aplus" data-q="${esc(a.code)}" aria-label="add absence today">${IC.p}</button><span class="tg">${a.dates.length}</span>${CHEV}</div>`).join('') + '</div>';
    }
    let attCode = null;
    function openAtt(code) {
      const a = appData.attendance.find(x => x.code === code); if (!a) return; attCode = code;
      const col = colorFor(code), nm = ((appData.grades && appData.grades.courses) || []).find(c => c.code === code);
      const ds = a.dates.slice().sort((x, y) => y - x);
      $('c-title').textContent = code + (nm ? ' ' + cname(nm) : '');
      $('c-body').innerHTML = `<div class="abig" style="color:${ink(col)}">${ds.length}</div><div class="asub">${ds.length === 1 ? 'absence' : 'absences'}</div>` +
        (a.rule ? `<div class="grp">policy</div><div class="group"><div class="task pad static"><div class="tmain"><div class="tname" style="font-weight:400">${esc(a.rule)}</div></div></div></div>` : '') +
        '<div class="grp">dates</div><div class="group">' + (ds.length ? ds.map(t => `<div class="task pad static"><div class="tmain"><div class="tname">${esc(dueTxt(t))}</div></div><button class="rm" data-t="${t}">remove</button></div>`).join('') : '<div class="empty-row">no absences</div>') +
        '</div><div class="gap-top group"><div class="task pad" id="a-add-here"><div class="tmain"><div class="tname" style="color:var(--tint)">add absence</div></div></div></div>';
      $('c-body').scrollTop = 0; clearTimeout(csT);
      $('scrim').style.display = 'block'; $('csheet').style.display = 'flex'; void $('csheet').offsetHeight;
      $('scrim').classList.add('show'); $('csheet').classList.add('show');
    }
    function postAbs(op, code, ds) {
      if (DEMO) return Promise.resolve();
      return post({ token: TOKEN, term: termQ(), action: op === 'add' ? 'absence_add' : 'absence_remove', className: code, date: ds });
    }
    const csOpen = () => $('csheet').classList.contains('show') && $('c-title').textContent.indexOf(attCode) === 0 && attCode;
    function failAbs(fn, retry) { fn(); renderAtt(); showFail('couldn’t save', retry); }
    function addAbs(code, ds, quiet) { haptic();
      const a = appData.attendance.find(x => x.code === code), t = toMs(ds);
      if (!a) return;
      if (a.dates.includes(t)) { showUndo('already logged', false); setTimeout(hideUndo, 1800); return; }
      a.dates.push(t); renderAtt(); if (!quiet) { showUndo('absence added', false); setTimeout(hideUndo, 1800); }
      if (csOpen() === code) openAtt(code);
      postAbs('add', code, ds).catch(() => failAbs(() => { const i = a.dates.indexOf(t); if (i >= 0) a.dates.splice(i, 1); if (csOpen() === code) openAtt(code); }, () => addAbs(code, ds)));
    }
    function removeAbs(code, t) {
      const a = appData.attendance.find(x => x.code === code); if (!a) return;
      const i = a.dates.indexOf(t); if (i < 0) return; a.dates.splice(i, 1); renderAtt(); if (csOpen() === code) openAtt(code);
      showUndo('absence removed', false); setTimeout(hideUndo, 1800);
      postAbs('remove', code, toStr(t)).catch(() => failAbs(() => { a.dates.push(t); if (csOpen() === code) openAtt(code); }, () => removeAbs(code, t)));
    }
    let asT = null;
    function updAdate() { const v = $('a-date').value; $('a-date-txt').textContent = v ? dueTxt(toMs(v)) : ''; }
    function aOk() { $('a-save').disabled = !($('a-class').value && $('a-date').value); }
    function openAbs(code) {
      if (!appData || !appData.attendance) return;
      $('a-class').innerHTML = '<option value=""></option>' + appData.attendance.map(a => { const g = ((appData.grades && appData.grades.courses) || []).find(c => c.code === a.code); return `<option value="${esc(a.code)}">${esc(a.code + (g ? ' ' + cname(g) : ''))}</option>`; }).join('');
      $('a-class').value = code || ''; $('a-date').value = toStr(Date.now()); updAdate(); aOk(); clearTimeout(asT);
      $('scrim').style.zIndex = '1250'; $('scrim').style.display = 'block'; $('asheet').style.display = 'flex'; void $('asheet').offsetHeight;
      $('scrim').classList.add('show'); $('asheet').classList.add('show');
    }
    function closeAbs() {
      $('asheet').style.transform = ''; $('asheet').classList.remove('show');
      if (!$('csheet').classList.contains('show')) $('scrim').classList.remove('show');
      asT = setTimeout(() => { $('asheet').style.display = 'none'; $('scrim').style.zIndex = ''; if (!$('scrim').classList.contains('show')) $('scrim').style.display = 'none'; }, 460);
    }
    // one tap on a row's plus logs today's absence for that class; the toast offers undo
    function quickAbs(code) {
      const a = appData.attendance.find(x => x.code === code), ds = toStr(Date.now()), t = toMs(ds);
      if (!a) return; if (a.dates.includes(t)) { showUndo('already logged today', false); setTimeout(hideUndo, 1800); return; }
      addAbs(code, ds, true); const fn = () => removeAbs(code, t);
      showUndo(code + ' absence added', true); again = fn; failT = setTimeout(() => { if (again === fn) { again = null; hideUndo(); } }, 4000);
    }
    $('att-box').addEventListener('click', e => { const q = e.target.closest('.aplus'); if (q) { e.stopPropagation(); quickAbs(q.dataset.q); return; } const r = e.target.closest('[data-ac]'); if (r) openAtt(r.dataset.ac); });
    $('c-body').addEventListener('click', e => {
      const b = e.target.closest('.rm'); if (b) { removeAbs(attCode, Number(b.dataset.t)); return; }
      if (e.target.closest('#a-add-here')) openAbs(attCode);
    });
    $('a-cancel').addEventListener('click', closeAbs);
    $('a-save').addEventListener('click', () => { if ($('a-save').disabled) return; const c = $('a-class').value, d = $('a-date').value; closeAbs(); addAbs(c, d); });
    ['input', 'change'].forEach(ev => { $('a-class').addEventListener(ev, aOk); $('a-date').addEventListener(ev, () => { updAdate(); aOk(); }); });
    (function () {
      const sh = $('asheet'); dragDismiss(sh, closeAbs);
    })();

    // Live refresh: clock bits every 30 s, sheet every 60 s, weather every 10 min (only while the app is open on screen)
    if (!DEMO) {
      setInterval(() => { if (!document.hidden) { setGreeting(); renderSide(); } }, 30000);
      setInterval(() => { if (!document.hidden) fetchData(true); }, 30000);
      setInterval(() => { if (!document.hidden) loadWx(); }, 600000);
      window.addEventListener('online', () => fetchData(true));
    } else { setInterval(() => { setGreeting(); renderSide(); }, 30000); }
    // Init
    try { const rs = JSON.parse(localStorage.getItem('wheel-resume') || 'null'); localStorage.removeItem('wheel-resume');
      if (rs && Date.now() - rs.t < 20000) {
        RESUME = rs; filter = rs.f || 'upcoming'; Object.assign(scrollPos, rs.p || {});
        document.body.style.opacity = '0'; setTimeout(() => { document.body.style.transition = 'opacity .3s ease'; document.body.style.opacity = ''; }, 1800);
        const it = document.querySelector('.nav-item[data-target="' + rs.v + '"]'); if (it && rs.v !== 'view-dashboard') it.click();
      } } catch (e) {}
    setGreeting(); drawWheel(); // draw empty skeleton immediately
    each(renderTasks, renderGrades, renderAtt, renderSettings, renderSide);
    if (!DEMO) { try { const c = JSON.parse(localStorage.getItem('wheel-cache') || 'null'); if (c && c.data && c.data.assignments) { appData = c.data; synced(); } } catch (e) {} }
    // ---------- accounts: friends sign in with google (cloud.js keeps their data in their own drive); Sam keeps an invite list ----------
    let GATE = '', GERR = '', GBUSY = false, SU = null, IMP = null, INVITED = false;
    function gate(mode) {
      GATE = mode; const g = $('gate'); g.hidden = !mode; document.body.style.overflow = mode ? 'hidden' : '';
      if (!mode) { g.innerHTML = ''; return; }
      const em = (() => { try { return JSON.parse(localStorage.getItem('wheel-email') || '""'); } catch (e) { return ''; } })();
      const fr = (l, inner) => `<div class="frow"><label>${l}</label>${inner}</div>`;
      if (mode === 'signin') { const ge = window.Cloud && Cloud.lastError(), err = GERR || (ge && !ge.silent ? (ge.e === 'access_denied' ? 'google sign-in was cancelled' : 'google sign-in didn’t finish: ' + ge.e) : '');
        if (SIUNC == null) { SIUNC = false; fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify({ action: 'schools' }) }).then(r => r.json()).then(j => { if (j && j.unc) { SIUNC = true; if (GATE === 'signin') gate('signin'); } }).catch(() => {}); }
        const sc = SCHOOL(), pick = SIUNC || sc.id !== 'ncsu';   // the school line: once unc is on, or for anyone from a unc invite link
        g.innerHTML = `<h1>sign in</h1>${pick ? `<p class="lead" style="margin-bottom:6px">signing in for <b>${esc(sc.name)}</b> · <button class="glink" id="si-school" style="display:inline;padding:0;margin:0">${sc.id === 'ncsu' ? 'unc instead' : 'nc state instead'}</button></p>` : ''}<p class="lead">sign in with ${esc(sc.google)}. your assignments and grades are kept in your own google drive, where only this app can see them.</p><p class="lead" style="font-size:var(--fs-footnote);margin-top:-4px">google will ask you to pick your account and to let the app keep its file in your drive. that’s all it asks for.</p>
        ${err ? `<div class="gerr">${esc(err)}</div>` : ''}${window.Cloud && Cloud.configured() ? '<button class="gbtn" id="g-google">sign in with google</button>' : '<p class="lead">google sign-in is almost ready.</p>'}
        <a class="glink" href="?demo=1">try the demo instead</a><button class="glink" id="si-key">have a connection key?</button>`; }
      else if (mode === 'key') g.innerHTML = `<h1>connection key</h1><div class="group">${fr('key', '<input id="si-keyin" autocomplete="off" autocapitalize="off" spellcheck="false">')}</div><button class="gbtn" id="si-keygo">connect</button><button class="glink" id="si-back">back</button>`;
      else if (mode === 'setup') { SU = SU || { name: (appData && appData.account && appData.account.name) || '', term: nextTermName(), start: '', ldoc: '', exams: '' };
        g.innerHTML = `<h1>welcome</h1><p class="lead">let’s set up your semester: its dates now, then your courses (on a computer, for now), then everything that’s due.</p>
        <div class="group">${!isOwner() ? fr('first name', `<input data-su="name" autocomplete="given-name" value="${esc(SU.name)}" placeholder="for the greeting">`) : ''}${fr('semester', `<input data-su="term" value="${esc(SU.term)}">`)}</div>
        <div class="gap-top group">${fr('first day of classes', `<input type="date" data-su="start" value="${esc(SU.start)}">`)}${fr('last day of classes', `<input type="date" data-su="ldoc" value="${esc(SU.ldoc)}">`)}${fr('last exam day', `<input type="date" data-su="exams" value="${esc(SU.exams)}">`)}</div>
        ${GERR ? `<div class="gerr">${esc(GERR)}</div>` : ''}<button class="gbtn" id="su-go"${GBUSY ? ' disabled' : ''}>${GBUSY ? 'setting up…' : 'make my semester'}</button><button class="glink" id="g-out">sign out</button>`; }
      else if (mode === 'import') g.innerHTML = importHtml();
    }
    const nextTermName = () => { const d = new Date(), m = d.getMonth(), y = d.getFullYear(); return m === 11 ? 'spring ' + (y + 1) : m < 4 ? 'spring ' + y : m < 7 ? 'summer ' + y : 'fall ' + y; };
    // invite-only: once a day, Sam's backend says whether this google account is on his list
    function checkInvite() {
      if (!CLOUD() || INVITED) return Promise.resolve(true);
      return Cloud.invited().then(ok => { if (ok) { INVITED = true; return true; } const em = (Cloud.user() || {}).email, pz = Cloud.paused(); Cloud.signOut(); appData = null; GERR = pz ? 'your access is paused for now. sam can turn it back on.' : (em || 'that account') + ' isn’t invited yet. ask sam to add it, then sign in again.'; gate('signin'); return false; });
    }
    if (window.Cloud) { Cloud.on((k, x) => { if (k === 'remote' && CLOUD() && appData) fetchData(true, true); });
      if (CLOUD() && !Cloud.tokenOk() && !Cloud.lastError() && navigator.onLine) Cloud.connect(true); }   // signed in before, sign-in expired: renew it quietly
    function setupGo() {
      const S = SU; if (!S || GBUSY) return; GERR = '';
      if (!S.term.trim()) GERR = 'give the semester a name, like spring 2027'; else if (!S.start || !S.ldoc) GERR = 'add the first and last day of classes'; else if (S.ldoc <= S.start) GERR = 'the last day comes after the first'; else if (S.exams && S.exams < S.ldoc) GERR = 'the last exam day comes after classes end';
      if (GERR) return gate('setup');
      GBUSY = true; gate('setup');
      const nm = S.name.trim(), first = !isOwner() && nm && nm !== ((appData && appData.account) || {}).name ? post({ action: 'name_set', name: nm }).catch(() => {}) : Promise.resolve();
      first.then(() => post({ action: 'term_new', name: S.term.trim().toLowerCase(), start: S.start, ldoc: S.ldoc, exams: S.exams }))
        .then(() => { GBUSY = false; SU = null; TERM = ''; try { localStorage.setItem('wheel-term', ''); } catch (x) {} gate(''); fetchData(false, true); ptoast('semester ready'); })
        .catch(e => { GBUSY = false; GERR = 'couldn’t make the semester: ' + (e.message || e); gate('setup'); });
    }
    // import a list (import.js): pasted, from a sheet, or from an ai reading a syllabus
    const impCourses = () => ((appData && appData.setup) || []).map(x => ({ code: x.code, name: (x.cfg && x.cfg.name) || '', types: (x.cats || []).filter(k => k.type).map(k => [String(k.type).toUpperCase(), k.name]) }));
    function openImport() { IMP = IMP || { text: '', rows: [], cls: '', ai: false, busy: false }; GERR = ''; gate('import'); }
    function importHtml() {
      const cs = impCourses(), t = termNow(), I = IMP;
      if (!cs.length) return `<div class="gbar"><button id="imp-x">close</button><span></span><span></span></div><h1>import</h1><p class="lead">each assignment belongs to a course, so add your courses first (on a computer, in settings › courses).</p>`;
      const n = I.rows.filter(r => r.on && (r.c || I.cls)).length, sel = (v, attr) => `<select ${attr}><option value="">${attr.includes('imp-cls') ? '–' : esc(I.cls || '–')}</option>${cs.map(c => `<option value="${esc(c.code)}"${v === c.code ? ' selected' : ''}>${esc(c.code)}</option>`).join('')}</select>`;
      return `<div class="gbar"><button id="imp-x">cancel</button><b>import</b><button id="imp-go"${n && !I.busy ? '' : ' disabled'}>${I.busy ? 'adding…' : 'add' + (n ? ' ' + n : '')}</button></div>
        <p class="lead">one assignment per line, with its due date. a list from a sheet, or from an ai reading your syllabus, works too.</p>
        <button class="glink" id="imp-ai" style="margin-top:0">${I.ai ? 'hide the ai prompt' : 'from a syllabus, with ai'}</button>
        ${I.ai ? `<p class="lead" style="margin-top:8px">1. copy this · 2. paste it into gemini or chatgpt with your syllabus attached · 3. paste the answer below</p><textarea id="imp-prompt" readonly>${esc(Import.prompt(cs, t))}</textarea><button class="glink" id="imp-copy">copy the prompt</button>` : ''}
        <div class="grp">your list</div><textarea id="imp-text" spellcheck="false" placeholder="Problem Set 1   1/15">${esc(I.text)}</textarea>
        <div class="gap-top group"><div class="frow"><label>course for the rest</label>${sel(I.cls, 'id="imp-cls"')}</div></div>
        ${I.rows.length ? `<div class="grp">${I.rows.length} found</div><div class="group">${I.rows.map((r, i) => `<div class="irow"><label class="sw"><input type="checkbox" data-ir="${i}"${r.on ? ' checked' : ''}><i></i></label><div class="in"><b>${esc(r.name)}</b><span>${esc(dayLabel(pdI(r.due)))}${r.type ? ' · ' + esc(r.type) : ''}${r.dup ? ' · ' + esc(r.dup) : ''}</span></div>${sel(r.c, `data-irc="${i}"`)}</div>`).join('')}</div>` : ''}
        ${GERR ? `<div class="gerr">${esc(GERR)}</div>` : ''}`;
    }
    const pdI = s => { const p = String(s).split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); };
    function importParse() { const cs = impCourses(); IMP.rows = Import.parse(IMP.text, { codes: cs.map(c => c.code), types: Object.fromEntries(cs.map(c => [c.code, c.types.map(x => x[0])])), term: termNow() }); Import.dedupe(IMP.rows, appData.assignments, IMP.cls); }   // duplicates come in unticked
    function importGo() {
      const I = IMP, rows = I.rows.filter(r => r.on && (r.c || I.cls)).map(r => ({ name: r.name, className: r.c || I.cls, type: r.type, due: r.due, outOf: r.out == null ? '' : r.out }));
      if (!rows.length || I.busy) return; I.busy = true; GERR = ''; gate('import');
      const local = () => rows.forEach(r => appData.assignments.push({ r: 0, n: r.name, c: r.className, y: r.type, t: pdI(r.due), d: false, g: '', o: r.outOf === '' ? null : r.outOf }));
      const done = () => { IMP = null; gate(''); ptoast('added ' + rows.length); try { localGrades(appData); saveCache(); drawWheel(false); renderTasks(); renderGrades(); renderDash(); } catch (e) {} };
      if (DEMO) { local(); return done(); }
      post({ action: 'add_many', term: termQ(), rows }).then(() => { local(); done(); setTimeout(() => fetchData(true), 1500); }).catch(e => { I.busy = false; GERR = 'couldn’t add: ' + (e.message || e); gate('import'); });
    }
    $('gate').addEventListener('click', e => {
      const id = e.target.closest('button') && e.target.closest('button').id;
      if (id === 'si-school') { schoolSet(SCHOOL().id === 'ncsu' ? 'unc' : 'ncsu'); return gate('signin'); }
      if (id === 'g-google') return Cloud.connect(false); if (id === 'si-key') return gate('key'); if (id === 'si-back') return gate('signin');
      if (id === 'si-keygo') { const v = ($('si-keyin').value || '').trim(); if (!v) return; TOKEN = v; try { localStorage.setItem('wheel-key', v); localStorage.setItem('wheel-token', JSON.stringify(v)); } catch (x) {} gate(''); return fetchData(false, true); }
      if (id === 'su-go') return setupGo(); if (id === 'g-out') return acctSignout();
      if (id === 'imp-x') { gate(''); return; } if (id === 'imp-go') return importGo(); if (id === 'imp-ai') { IMP.ai = !IMP.ai; return gate('import'); }
      if (id === 'imp-copy') { const x = $('imp-prompt'); try { navigator.clipboard.writeText(x.value); } catch (er) { x.select(); document.execCommand('copy'); } e.target.textContent = 'copied'; return; }
    });
    $('gate').addEventListener('input', e => { const t = e.target;
      if (t.dataset.su && SU) SU[t.dataset.su] = t.value;
      if (t.id === 'imp-text' && IMP) { IMP.text = t.value; importParse(); clearTimeout(IMP.tm); IMP.tm = setTimeout(() => { const a = document.activeElement, pos = a && a.id === 'imp-text' ? a.selectionStart : null; gate('import'); if (pos != null) { const x = $('imp-text'); x.focus(); x.setSelectionRange(pos, pos); } }, 500); } });
    $('gate').addEventListener('change', e => { const t = e.target; if (!IMP) return;
      if (t.id === 'imp-cls') { IMP.cls = t.value; IMP.rows.forEach(r => { if (r.dup) r.on = true; }); Import.dedupe(IMP.rows, appData.assignments, IMP.cls); gate('import'); } else if (t.dataset.ir != null) { IMP.rows[+t.dataset.ir].on = t.checked; gate('import'); } else if (t.dataset.irc != null) { IMP.rows[+t.dataset.irc].c = t.value; gate('import'); } });
    $('gate').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA') return; if (GATE === 'setup') { e.preventDefault(); setupGo(); } });
    // settings › account
    let ACCT = { users: null, loading: false, invite: null, device: null, busy: false, err: '' };
    function acctPage() {
      if (DEMO) return '<div class="grp" style="margin-top:0">demo</div><div class="group"><div class="task srow"><span class="tg">you’re looking at a made-up semester. nothing here is saved.</span></div><a class="lrow" href="' + (/github\.io$/.test(location.hostname) ? './' : 'index.html') + '" style="color:var(--tint);text-decoration:none">exit the demo</a></div>';
      const A = ACCT, r = (k, v) => `<div class="task srow"><span>${k}</span><span class="tg">${v}</span></div>`, ac = (appData && appData.account) || {};
      const gu = (window.Cloud && Cloud.user()) || {}, ph = Social.myPhoto() || gu.picture || '', mine = Social.mine();   // your photo: upload one (friends see it in the race and letters) or use your google one
      const phRow = `<div class="task srow"><span class="grow">photo</span><span class="pph">${ph ? `<img src="${esc(ph)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc(((gu.name || gu.email || 'y')[0] || 'y').toUpperCase())}</b>`}</span><label class="rm" style="color:var(--tint)">upload<input type="file" id="my-photo" accept="image/*" hidden></label>${mine ? `<button class="rm" id="myph-x" style="color:var(--tint)">${gu.picture ? 'google' : 'remove'}</button>` : ''}</div>`;
      let h = '<div class="grp" style="margin-top:0">you</div><div class="group">' + (isOwner() ? r('signed in with', 'your connection key') + phRow + (gu.picture || mine ? '' : '<button class="lrow" id="g-recon">use my google photo</button>') :
        r('google account', esc(((window.Cloud && Cloud.user()) || {}).email || '')) + `<div class="task srow"><span>first name</span><input class="sin" id="acct-name" maxlength="40" value="${esc(ac.name || '')}" style="text-align:right"></div>` + phRow +
        (Cloud.state() === 'reconnect' ? '<button class="lrow" id="g-recon">reconnect google to save</button>' : '') + '<button class="lrow" id="acct-out" style="color:var(--red)">sign out of this phone</button><button class="lrow" id="acct-wipe" style="color:var(--red)">' + (A.wipe ? 'erase everything? tap again' : 'start over') + '</button>') + '</div>';
      h += '<div class="grp">your data</div><div class="group">' + (CLOUD() ? '<button class="lrow" data-exp="gsheet">make a google sheets copy</button>' : '') + '<button class="lrow" data-exp="xlsx">download .xlsx</button><button class="lrow" data-exp="csv">download .csv</button></div>';
      if (isOwner()) {
        if (!A.users && !A.loading && !DEMO) { A.loading = true; post({ action: 'users' }).then(j => { A.users = j.users || []; A.send = !!j.send; }).catch(e => { A.err = String(e.message || e); A.users = []; }).finally(() => { A.loading = false; if (SPAGE === 'account') renderSettings(); }); }
        h += '<div class="grp">invites</div><div class="group">' + `<div class="task srow"><input class="sin" id="inv-email" type="email" placeholder="${ACCT.school === 'unc' ? 'their gmail' : 'friend@ncsu.edu'}" autocapitalize="off" spellcheck="false" style="flex:1"><select class="psel" id="inv-school" aria-label="school">${Object.values(SCHOOLS).map(x => `<option value="${x.id}"${(ACCT.school || 'ncsu') === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select><button class="rm" id="inv-go" style="color:var(--tint)"${A.busy ? ' disabled' : ''}>invite</button></div>` +
          (A.invite ? `<div class="task srow"><span class="tg" style="flex:1">${esc(A.invite.email)} ${A.invite.already ? 'was already invited' : 'is invited'}</span></div>${A.send ? `<button class="lrow" data-isend="${esc(A.invite.email)}" data-s="${esc(A.invite.school || '')}" style="color:var(--tint)"${(A.sent || {})[A.invite.email] === 'busy' ? ' disabled' : ''}>${{ busy: 'sending…', ok: 'sent ✓' }[(A.sent || {})[A.invite.email]] || 'send the email'}</button>` : `<a class="lrow" href="${Invite.gmail(A.invite.email, '', A.invite.school)}" target="_blank" rel="noopener" style="color:var(--tint);text-decoration:none">write it in gmail</a>`}<button class="lrow" id="inv-copy" data-e="${esc(A.invite.email)}" data-s="${esc(A.invite.school || '')}" style="color:var(--tint)">copy the email</button>` : '') +
          (A.err ? r('<span style="color:var(--red)">' + esc(A.err) + '</span>', '') : '') +
          ((A.users || []).map(u => `<div class="task srow${u.paused ? ' pzr' : ''}"><span class="pfav">${u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc(((u.name || u.email)[0] || '?').toUpperCase())}</b>`}</span><span class="hcn" style="display:flex;flex-direction:column;min-width:0;flex:1"><b style="font-weight:600">${esc(u.name || '–')}${u.paused ? ' <span class="tg">· paused</span>' : ''}</b><span class="tg" style="overflow:hidden;text-overflow:ellipsis">${esc(u.email)}</span><span class="tg">${esc((SCHOOLS[u.school] || SCHOOLS.ncsu).name)}${u.note ? ' · ' + esc(u.note) : ''} · ${u.seen ? 'last here ' + esc(dayLabel(u.seen)) + ', ' + esc(fmtT(u.seen)) : 'not here yet'}</span></span><button class="rm" data-pz="${esc(u.email)}" data-p="${u.paused ? '' : '1'}" style="color:var(--tint)">${u.paused ? 'resume' : 'pause'}</button><button class="rm" data-del="${esc(u.email)}" style="color:var(--red)">${ACCT.del === u.email ? 'remove?' : 'remove'}</button></div>`).join('') || r('<span class="tg">no one yet</span>', '')) + '</div>';
      }
      return h;
    }
    // settings › feedback, for Sam: what friends have sent (the daily "assignments feedback" task also summarizes it)
    let FFB = { items: null, loading: false };
    function ffbPage() {
      if (!FFB.items && !FFB.loading) { FFB.loading = true; post({ action: 'friend_feedback' }).then(j => { FFB.items = j.items || []; }).catch(() => { FFB.items = []; }).finally(() => { FFB.loading = false; if (SPAGE === 'feedback') renderSettings(); }); }
      const it = FFB.items || [];
      return '<div class="grp">from friends</div><div class="group">' + (it.length ? it.map(f => `<div class="task srow"><span class="hcn">${esc(f.x)}<span class="tg"> ${esc(f.from.split('@')[0])} · ${esc(f.device || '')} · ${f.t ? esc(dayLabel(f.t)) : ''}${esc(f.status === 'fixed' ? ' · fixed' + (f.fixed ? ' in ' + f.fixed : '') : f.status && f.status !== 'new' ? ' · ' + f.status : f.summarized ? '' : ' · new')}</span></span></div>`).join('') : '<div class="task srow"><span class="tg">' + (FFB.loading ? '–' : 'nothing from friends yet') + '</span></div>') + '</div>';
    }
    // Sam signed in with google once (settings › account › photo): his profile photo follows his google one
    let PHSYNC = false;
    function photoSync() {
      if (PHSYNC || !isOwner() || DEMO || !appData || !window.Cloud) return; const u = Cloud.user(); if (!u || !u.picture) return;
      PHSYNC = true; if (appData.profile && (appData.profile.google || appData.profile.photo) === u.picture) return;
      post({ action: 'profile_set', photo: u.picture }).then(j => { if (j.profile) { appData.profile = j.profile; try { renderSettings(); } catch (e) {} } }).catch(() => {});
    }
    function acctSignout() { if (window.Cloud) Cloud.signOut(); INVITED = false; try { localStorage.removeItem('wheel-cache'); } catch (x) {} appData = null; GERR = ''; gate('signin'); }
    function exportAll(fmt) {
      const d = appData; if (!d) return; fmt = fmt || 'xlsx';
      if (fmt === 'gsheet' && !Cloud.has('file')) { Cloud.grant('file', 'sheets-copy'); return; }
      const go = async () => { const wb = XLSX.utils.book_new(), add = (n, rows) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), n), ymdS = ms => { const x = new Date(ms); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
        add('assignments', [['due', 'name', 'course', 'type', 'done', 'grade', 'out of']].concat((d.assignments || []).map(a => [a.t ? ymdS(a.t) : '', a.n, a.c, a.y, a.d ? 'yes' : '', a.g == null ? '' : a.g, a.o == null ? '' : a.o])));
        add('grades', [['course', 'name', 'credits', 'grade %', 'letter']].concat(((d.grades && d.grades.courses) || []).map(c => [c.code, c.name || '', c.credits == null ? '' : c.credits, c.raw == null ? '' : Math.round(c.raw * 100) / 100, c.letter || ''])));
        add('grading rules', [['course', 'category', 'type', 'weight', 'items', 'drop', 'combine']].concat((d.setup || []).flatMap(x => (x.cats || []).map(k => [x.code, k.name, k.type, k.weight, k.items, k.drop, k.combine]))));
        add('attendance', [['course', 'rule', 'absences']].concat((d.attendance || []).map(a => [a.code, a.rule || '', (a.dates || []).map(ymdS).join(', ')])));
        add('gpa history', [['course', 'name', 'term', 'hours', 'letter', 'grade points']].concat((d.history || []).map(h => [h.code, h.name || '', h.term, h.hours == null ? '' : h.hours, h.letter || '', h.gp == null ? '' : h.gp])));
        const nm = 'assignments ' + ((termNow() || {}).name || 'export') + ' ' + ymdS(Date.now());
        if (fmt === 'csv') return XLSX.writeFile(wb, nm + '.csv', { bookType: 'csv' });
        if (fmt === 'xlsx') return XLSX.writeFile(wb, nm + '.xlsx');
        ptoast('making your google sheet…');
        try { const f = await Cloud.sheetsCopy(nm, XLSX.write(wb, { type: 'array', bookType: 'xlsx' })); showFail('your google sheet is ready', () => { window.open(f.webViewLink || 'https://docs.google.com/spreadsheets/d/' + f.id, '_blank'); hideUndo(); }); $('undo-btn').textContent = 'open'; }
        catch (e) { ptoast('couldn’t make the sheet'); } };
      if (window.XLSX) return go();
      const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = go; sc.onerror = () => ptoast('couldn’t load the exporter'); document.head.appendChild(sc);
    }
    $('settings-card').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'c-add') Setup.open({ phone: true, only: 'courses', post, data: () => appData, user: () => (window.Cloud && Cloud.user()) || {}, reload: () => fetchData(false, true), onDone: () => renderSettings() });
      else if (b.id === 'g-recon') Cloud.connect(false);
      else if (b.id === 'acct-out') acctSignout();
      else if (b.id === 'acct-wipe') { if (!ACCT.wipe) { ACCT.wipe = true; renderSettings(); setTimeout(() => { ACCT.wipe = false; if (SPAGE === 'account') renderSettings(); }, 5000); return; } ACCT.wipe = false; post({ action: 'start_over' }).then(() => (window.Cloud && CLOUD() ? Cloud.sync().catch(() => {}) : null)).then(() => { if (window.Setup) Setup.reset(); wipeLocal(); }).catch(() => ptoast('couldn’t start over')); }
      else if (b.dataset.exp) exportAll(b.dataset.exp);
      else if (b.id === 'p-cal') { if (Cloud.has('cal')) { Cloud.revoke('cal'); Cloud.clearCal(); EVT = null; try { localStorage.removeItem('wheel-ev'); } catch (x) {} if (appData) { appData.events = []; appData.calendars = []; } ptoast('calendar disconnected'); renderSettings(); renderDash(); } else Cloud.grant('cal', 'cal-on'); }
      else if (b.id === 'inv-go') { const em = ($('inv-email').value || '').trim().toLowerCase(); if (!em) return; ACCT.busy = true; ACCT.err = ''; renderSettings();
        const sc = ($('inv-school') || {}).value || 'ncsu'; post({ action: 'invite', email: em, school: sc }).then(j => { ACCT.invite = Object.assign({}, j, { school: j.school || sc }); ACCT.users = null; }).catch(x => { ACCT.err = String(x.message || x); }).finally(() => { ACCT.busy = false; renderSettings(); }); }
      else if (b.dataset.isend) { const e = b.dataset.isend, sc = b.dataset.s, x = Invite.text(e, '', sc); ACCT.sent = Object.assign({}, ACCT.sent, { [e]: 'busy' }); renderSettings();
        post({ action: 'invite_send', to: e, subject: x.subject, text: x.body, html: Invite.html(e, '', sc) }).then(j => { if (!j.ok) throw new Error(j.error); ACCT.sent[e] = 'ok'; })
          .catch(err => { delete ACCT.sent[e]; if (/not-yet|needs-auth/.test(String(err.message))) { ACCT.send = false; location.href = Invite.gmail(e, '', sc); } else ptoast('couldn’t send: ' + String(err.message || err).slice(0, 80)); })
          .finally(() => { if (SPAGE === 'account') renderSettings(); }); }
      else if (b.dataset.pz) { const e = b.dataset.pz, pz = !!b.dataset.p, u = (ACCT.users || []).find(x => x.email === e); if (u) u.paused = pz; renderSettings(); post({ action: 'user_pause', email: e, paused: pz }).then(() => ptoast(pz ? 'paused' : 'resumed')).catch(x => { if (u) u.paused = !pz; ptoast(String(x.message || x)); renderSettings(); }); }
      else if (b.id === 'inv-copy') Invite.copy(b.dataset.e, '', b.dataset.s).then(ok => { b.textContent = ok ? 'copied · paste into any email' : 'couldn’t copy'; });
      else if (b.dataset.del) { const em = b.dataset.del; if (ACCT.del !== em) { ACCT.del = em; renderSettings(); return; } ACCT.del = null; post({ action: 'user_remove', email: em }).then(() => { ptoast('removed'); ACCT.users = null; renderSettings(); }).catch(() => ptoast('couldn’t')); }
    });
    $('settings-card').addEventListener('click', e => { const t = e.target; if (SPAGE !== 'friends') return;
      if (t.closest('#pfr-add')) { const e2 = (($('pfr-email') || {}).value || '').trim(); if (!e2) return; PFR = { busy: true }; renderSettings(); Social.add(e2).then(j => { PFR = { msg: j.state === 'ok' ? 'you’re friends now.' : 'request sent to ' + e2 + '.' }; }).catch(x => { PFR = { err: String(x.message || x) }; }).finally(renderSettings); return; }
      const ok = t.closest('[data-pfok]'); if (ok) { Social.accept(ok.dataset.pfok).catch(x => ptoast(String(x.message || x))).finally(renderSettings); return; }
      const rm = t.closest('[data-pfrm]'); if (rm) { const em = rm.dataset.pfrm; if (rm.dataset.ask && PFR.del !== em) { PFR.del = em; renderSettings(); return; } PFR.del = ''; Social.remove(em).catch(x => ptoast(String(x.message || x))).finally(renderSettings); } });
    $('settings-card').addEventListener('change', e => { const t = e.target; if (!t.dataset || t.dataset.ptk == null) return; const L = pTrk().map(x => Object.assign({}, x)), x = L[+t.dataset.ptk], f = t.dataset.f; if (!x) return;
      if (f === 'name') x.name = t.value.trim() || 'tracker'; else { const v = Number(String(t.value).replace(/[$,\s]/g, '')); if (!(v >= 0)) { ptoast('that isn’t a number'); renderSettings(); return; } x[f] = v; if (f === 'start' && x.left > v) x.left = v; } pTrkSave(L); });
    $('settings-card').addEventListener('click', e => { const t = e.target; const n = t.closest && t.closest('[data-ptknew]'); if (n) { const v = +n.dataset.v; pTrkSave(pTrk().concat([{ id: Math.random().toString(36).slice(2, 10), name: n.dataset.ptknew || 'tracker', start: v, left: v }])); return; }
      const r = t.closest && t.closest('[data-ptkrm]'); if (r) { const L = pTrk().slice(); L.splice(+r.dataset.ptkrm, 1); pTrkSave(L); } });
    $('settings-card').addEventListener('change', e => { if (e.target.dataset && e.target.dataset.prace) Social.setRace(e.target.dataset.prace, e.target.checked); });
    $('settings-card').addEventListener('change', e => { const id = e.target.id, err = x => ptoast(String(x.message || x));
      if (id === 'my-photo') { const f = e.target.files && e.target.files[0]; if (f) Social.setPhoto(f).then(() => { renderSettings(); ptoast('photo updated'); }, err); }
      if (id === 'pbg-file') { const f = e.target.files && e.target.files[0]; if (f) Bg.upload(f).then(renderSettings, err); }
      else if (id === 'pbg-url') { const v = e.target.value.trim(); (v ? Bg.fromUrl(v) : Bg.clear()).then(renderSettings, err); }
      else if (id === 'pbg-style') { const b = Bg.get(); Bg.colors(b.colors, e.target.value).then(renderSettings); }
      else if (e.target.dataset && e.target.dataset.pbgcol != null) { const b = Bg.get(), cs = b.colors.slice(); cs[+e.target.dataset.pbgcol] = e.target.value; Bg.colors(cs).then(renderSettings); } });
    $('settings-card').addEventListener('input', e => { if (e.target.id === 'pbg-glass') Bg.set('glass', +e.target.value); if (e.target.id === 'pbg-blur') Bg.set('blur', +e.target.value); });
    $('settings-card').addEventListener('click', e => { const t = e.target; if (t.id === 'pbg-clear') Bg.clear().then(renderSettings);
      const cr = t.closest && t.closest('#pbg-crop'); if (cr) Bg.cropper(renderSettings);
      if (t.closest && t.closest('#pbg-drive')) DrivePick.pick().then(f => Bg.upload(f)).then(renderSettings, e2 => { if (e2) ptoast(String(e2.message || e2)); });
      const stb = t.closest && t.closest('[data-pbgst]'); if (stb) { const b = Bg.get(); Bg.colors(b.colors, stb.dataset.pbgst).then(renderSettings); }
      const clr = t.closest && t.closest('#pbg-clear'); if (clr && t.id !== 'pbg-clear') Bg.clear().then(renderSettings);
      const pp = t.closest && t.closest('[data-pbgp]'); if (pp) Bg.preset(pp.dataset.pbgp).then(renderSettings);
      if (t.id === 'myph-x') Social.setPhoto(null).then(() => { renderSettings(); ptoast('back to your google photo'); }, er => ptoast(String(er.message || er)));
      const prm = t.closest && t.closest('[data-pbgrm]'); if (prm) { Bg.remove(+prm.dataset.pbgrm).then(renderSettings); return; }
      const pu = t.closest && t.closest('[data-pbgu]'); if (pu) Bg.use(+pu.dataset.pbgu).then(renderSettings);
      if (t.closest && t.closest('[data-pbgc]')) { const b = Bg.get(); Bg.colors(b.kind === 'color' ? b.colors.slice() : ['#E9E2D3', '#C9D6C3', ''], b.kind === 'color' ? b.style : 'fade').then(renderSettings); } });
    $('settings-card').addEventListener('change', e => { if (e.target.id === 'bud-amt') post({ action: 'budget_set', amount: e.target.value.trim() || 0 }).then(j => { if (!j.ok) throw new Error(j.error); ptoast('saved'); return fetchData && fetchData(true); }).catch(x => ptoast(String(x.message || x))); });
    $('settings-card').addEventListener('change', e => { if (e.target.id !== 'acct-name' || !appData || !appData.account) return; const n = e.target.value.trim().slice(0, 40); appData.account.name = n; if (appData.profile) appData.profile.name = n; GP.key = ''; setGreeting(); post({ action: 'name_set', name: n }).then(() => ptoast('saved')).catch(() => ptoast('couldn’t save your name')); });
    fetchData(false, true); // load data
    window.addEventListener('pageshow', e => { if (e.persisted) fetchData(true, true); });   // reopened from the app switcher
