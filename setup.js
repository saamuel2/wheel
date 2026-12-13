// The welcome walkthrough a new account sees, on the computer or the phone: name → semester dates → each course from
// its syllabus (an ai reads the syllabus; the answer becomes the course, its grading rules and every due date) →
// a few extras → done. It sits over the app; each step saves as it goes, so closing it and coming back picks up there.
// Setup.open({ phone, post, reload, data: () => appData, user, onDone }) — post/reload are the app's own.
(function (root) {
  const LS = 'wheel-setup', ls = { get: () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } }, set: v => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) {} } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLORS = ['#b2e2b6', '#9ed2f6', '#91e3d6', '#fbe0a3', '#c2c7f8', '#f6b8c8', '#f8c99c', '#d4c2f5'];
  const PRESETS = [['exams', 'exams + homework', [['exams', 'EX', 60], ['homework', 'HW', 40]]], ['final', 'exams, homework + a final', [['exams', 'EX', 50], ['homework', 'HW', 25], ['final exam', 'FI', 25]]], ['quizzes', 'exams, quizzes + homework', [['exams', 'EX', 50], ['quizzes', 'QZ', 20], ['homework', 'HW', 30]]], ['papers', 'papers + participation', [['papers', 'ES', 70], ['participation', 'PA', 30]]]];
  const STEPS = ['welcome', 'semester', 'courses', 'extras', 'done'];
  // nc state's own academic calendar (studentservices.ncsu.edu/calendars/academic-calendar): filled in, still editable
  const NCSU = { 'spring 2027': { start: '2027-01-11', ldoc: '2027-04-27', exams: '2027-05-05' } };
  // chatgpt opens with ?q= filled in; gemini has no such link, so its button copies the prompt for pasting
  const promptText = () => Import.syllabusPrompt(term(), courses().map(c => c.code), true);
  const aiUrl = () => 'https://chatgpt.com/?q=' + encodeURIComponent(promptText());
  let O = null, S = null, el = null;
  const nextName = () => { const d = new Date(), m = d.getMonth(), y = d.getFullYear(); return m === 11 ? 'spring ' + (y + 1) : m < 4 ? 'spring ' + y : m < 7 ? 'summer ' + y : 'fall ' + y; };
  const D = () => (O && O.data()) || {}, courses = () => (D().setup || []).map(x => ({ code: x.code, name: (x.cfg && x.cfg.name) || '', cats: (x.cats || []).length }));
  const term = () => { const d = D(), t = (d.terms || []).find(x => x.id === d.term); return t || null; };
  const counts = () => { const a = D().assignments || []; const by = {}; a.forEach(x => by[x.c] = (by[x.c] || 0) + 1); return by; };

  function css() {
    if (document.getElementById('su-css')) return;
    const st = document.createElement('style'); st.id = 'su-css';
    st.textContent = `
#su { position: fixed; inset: 0; z-index: 2000; background: var(--bg); color: var(--text); overflow-y: auto; -webkit-overflow-scrolling: touch; }
#su .w { max-width: 640px; margin: 0 auto; padding: calc(env(safe-area-inset-top) + 28px) 22px calc(env(safe-area-inset-bottom) + 48px); }
#su .bar { display: flex; gap: 6px; margin-bottom: 26px; } #su .bar i { flex: 1; height: 4px; border-radius: 2px; background: var(--sep, rgba(128,128,128,.25)); } #su .bar i.on { background: var(--tint); }
#su .kick { color: var(--sub); font-size: 14px; letter-spacing: .02em; margin-bottom: 6px; }
#su h1 { font-size: 34px; line-height: 1.1; margin: 0 0 10px; font-weight: 700; letter-spacing: -.01em; }
:is(html[data-theme=elegant], html[data-theme=moody]) #su h1, :is(html[data-theme=elegant], html[data-theme=moody]) #su h2 { font-family: var(--serif, "Newsreader", Georgia, serif); font-weight: 500; }
#su h2 { font-size: 21px; margin: 26px 0 8px; font-weight: 600; }
#su p { color: var(--sub); line-height: 1.5; margin: 0 0 14px; font-size: 16px; } #su p b { color: var(--text); font-weight: 600; }
#su .card { background: var(--card); border-radius: 16px; padding: 4px 16px; margin: 10px 0; }
#su .row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--sep, rgba(128,128,128,.18)); min-height: 24px; } #su .card > .row:first-child { border-top: 0; }
#su .row > span:first-child { flex: none; width: 170px; color: var(--text); } #su .row > span.grow:first-child { flex: 1; min-width: 0; } #su .row .hint { color: var(--sub); font-size: 13px; }
#su input:not([type=checkbox]), #su select, #su textarea { flex: 1; min-width: 0; font: inherit; font-size: 16px; color: var(--text); background: var(--fill, rgba(128,128,128,.12)); border: 0; border-radius: 10px; padding: 9px 11px; }
#su ::placeholder { color: var(--sub); opacity: .6; }
#su textarea { width: 100%; box-sizing: border-box; min-height: 130px; font-size: 13px; line-height: 1.45; font-family: ui-monospace, Menlo, monospace; }
#su .btns { display: flex; gap: 10px; align-items: center; margin-top: 22px; flex-wrap: wrap; } #su .grow { flex: 1; }
#su button { font: inherit; cursor: pointer; } #su .b { min-height: 46px; padding: 0 22px; border-radius: 23px; border: 0; background: var(--tint); color: #fff; font-weight: 600; font-size: 16px; }
#su .b[disabled] { opacity: .45; cursor: default; } #su .b2 { min-height: 46px; padding: 0 18px; border-radius: 23px; border: 1px solid var(--sep, rgba(128,128,128,.3)); background: none; color: var(--text); font-size: 15px; }
#su .lk { background: none; border: 0; color: var(--tint); padding: 6px 0; font-size: 15px; } #su a.lk { text-decoration: none; display: inline-block; }
#su .num { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 12px; background: var(--tint); color: #fff; font-size: 13px; font-weight: 700; margin-right: 10px; flex: none; }
#su .stp { display: flex; align-items: flex-start; margin: 18px 0 8px; font-weight: 600; } #su .stp + p { margin-left: 34px; }
#su .ind { margin-left: 34px; }
#su .err { color: var(--red, #d33); font-size: 14px; margin-top: 10px; } #su .ok { color: var(--tint); }
#su .av { width: 64px; height: 64px; border-radius: 32px; overflow: hidden; background: var(--tint); color: #fff; display: grid; place-items: center; font-size: 26px; font-weight: 600; margin-bottom: 18px; } #su .av img { width: 100%; height: 100%; object-fit: cover; }
#su table { width: 100%; border-collapse: collapse; font-size: 14px; } #su td { padding: 7px 0; border-top: 1px solid var(--sep, rgba(128,128,128,.18)); } #su td:last-child { text-align: right; color: var(--sub); }
#su .chip { display: inline-block; padding: 2px 9px; border-radius: 10px; background: var(--fill, rgba(128,128,128,.15)); font-size: 13px; margin: 2px 4px 2px 0; }
#su .dot { width: 10px; height: 10px; border-radius: 5px; flex: none; } #su .x { position: absolute; top: calc(env(safe-area-inset-top) + 14px); right: 16px; }
#su .pre { display: flex; gap: 6px; flex-wrap: wrap; flex: 1; min-width: 0; } #su .pre button { border: 1px solid var(--sep, rgba(128,128,128,.3)); background: none; color: var(--text); border-radius: 16px; padding: 6px 12px; font-size: 14px; } #su .pre button.on { background: var(--tint); color: #fff; border-color: var(--tint); }
#su .row.top { align-items: flex-start; } #su .row.top > span:first-child { padding-top: 6px; }
#su .note { background: color-mix(in srgb, var(--tint) 10%, var(--card)); border-radius: 12px; padding: 10px 14px; font-size: 14px; line-height: 1.45; color: var(--text); margin-top: 10px; }
#su .cc { background: var(--card); border-radius: 16px; padding: 4px 16px 6px; margin: 10px 0; border: 1.5px solid transparent; } #su .cc.on { border-color: color-mix(in srgb, var(--tint) 55%, transparent); } #su .cc.bad { opacity: .92; }
#su .cc .hd { display: flex; align-items: center; gap: 12px; padding: 12px 0 8px; } #su .cc .hd label { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; cursor: pointer; }
#su .cc input[type=checkbox] { width: 20px; height: 20px; accent-color: var(--tint); flex: none; margin: 0; }
#su .cc .sm { color: var(--sub); font-size: 13px; line-height: 1.5; padding: 0 0 8px 32px; } #su .cc .err { margin: 0 0 8px 32px; font-size: 13px; }
#su .steps3 { display: grid; gap: 14px; margin: 18px 0 10px; } #su .steps3 > div { display: flex; align-items: flex-start; gap: 0; font-size: 15px; line-height: 1.45; } #su .steps3 b { color: var(--text); }
#su .xc { background: var(--card); border-radius: 16px; padding: 16px; margin: 10px 0; display: grid; grid-template-columns: 36px 1fr auto; gap: 4px 14px; align-items: center; }
#su .xc .ic { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; color: #fff; grid-row: span 2; } #su .xc .ic svg { width: 20px; height: 20px; }
#su .xc h3 { margin: 0; font-size: 17px; font-weight: 600; } #su .xc .d { color: var(--sub); font-size: 14px; line-height: 1.45; grid-column: 2; }
#su .xc .act { grid-row: 1 / span 2; grid-column: 3; } #su .xc .more { grid-column: 2 / span 2; margin-top: 8px; } #su .xc .more input { width: 100%; box-sizing: border-box; }
#su .xc .b, #su .xc .b2 { min-height: 38px; padding: 0 16px; font-size: 14px; } #su .xc .on { color: var(--tint); font-weight: 600; font-size: 14px; white-space: nowrap; }
#su .lst { display: grid; gap: 0; } #su .lst .row span:first-child { width: auto; }
@media (max-width: 600px) { #su .xc { grid-template-columns: 36px 1fr; } #su .xc .act { grid-row: auto; grid-column: 2; justify-self: start; margin-top: 8px; } }
@media (max-width: 600px) { #su .row { flex-wrap: wrap; } #su .row > span:first-child { width: 100%; } #su h1 { font-size: 30px; } }`;
    document.head.appendChild(st);
  }
  const save = () => ls.set({ step: S.step, done: S.done });
  function go(step) { S.step = step; S.err = ''; save(); draw(); if (el) el.scrollTop = 0; }
  function bar() { const at = ['semester', 'courses', 'extras'].indexOf(S.step); return at < 0 ? '' : '<div class="bar">' + [0, 1, 2].map(i => `<i class="${i <= at ? 'on' : ''}"></i>`).join('') + '</div>'; }
  const errH = () => S.err ? `<div class="err">${esc(S.err)}</div>` : '';

  function welcome() {
    const u = O.user() || {}, first = (S.name || u.given || '').toLowerCase();
    return `${bar()}<div class="av">${u.picture ? `<img src="${esc(u.picture)}" alt="" data-i="${esc((first || '?')[0])}" referrerpolicy="no-referrer">` : esc((first || '?')[0])}</div>
      <div class="kick">welcome</div><h1>hi${first ? ' ' + esc(first) : ''}. let’s set up your semester.</h1>
      <p>it takes about ten minutes. have your <b>syllabi</b> handy (pdfs, or photos of them): an ai reads them and fills in each course, how it’s graded and every due date, so you don’t type them in.</p>
      <div class="card"><div class="row"><span>what should we call you?</span><input data-su="name" value="${esc(first)}" placeholder="first name" autocomplete="given-name"></div></div>
      <div class="btns"><button class="b" data-go="name">let’s go</button></div>`;
  }
  function semester() {
    const t = term();
    if (t) return `${bar()}<div class="kick">step 1 of 3</div><h1>your semester</h1><p><b>${esc(t.name)}</b> runs ${esc(t.start)} to ${esc(t.ldoc || '–')}. you can change it later in settings › semesters.</p><div class="btns"><button class="b" data-go="courses">next: your courses</button></div>`;
    if (!S.term) { const n = nextName(), k = NCSU[n]; S.term = Object.assign({ name: n, start: '', ldoc: '', exams: '' }, k || {}); S.term.pre = !!k; }
    const T = S.term, f = (k, l, ty, hint) => `<div class="row"><span>${l}${hint ? `<br><span class="hint">${hint}</span>` : ''}</span><input ${ty ? `type="${ty}"` : ''} data-sut="${k}" value="${esc(T[k])}"></div>`;
    return `${bar()}<div class="kick">step 1 of 3</div><h1>${T.pre ? 'your semester' : 'when is your semester?'}</h1>
      <p>${T.pre ? `we filled in <b>${esc(T.name)}</b> from nc state’s <a class="lk" href="https://studentservices.ncsu.edu/calendars/academic-calendar/" target="_blank" rel="noopener">academic calendar ↗</a>. check it and go on; change a date if yours is different.`
        : `the app uses these dates for the week view, countdowns and when the semester wraps up. they’re on nc state’s <a class="lk" href="https://studentservices.ncsu.edu/calendars/academic-calendar/" target="_blank" rel="noopener">academic calendar ↗</a>.`}</p>
      <div class="card">${f('name', 'semester', '', '')}${f('start', 'first day of classes', 'date')}${f('ldoc', 'last day of classes', 'date')}${f('exams', 'last exam day', 'date', 'optional')}</div>

      ${errH()}<div class="btns"><button class="b2" data-go="welcome">back</button><span class="grow"></span><button class="b" data-go="term"${S.busy ? ' disabled' : ''}>${S.busy ? 'saving…' : 'next: your courses'}</button></div>`;
  }
  // the answer may hold one course or all of them: each becomes a card you can untick before adding
  function check(list) {
    const cs = courses(), seen = {};
    list.forEach((P, i) => {
      const code = P.course && P.course.code, have = code && cs.find(c => c.code === code);
      const twin = code && !have && cs.find(c => Import.sameName(c.name, P.course.name));
      Import.dedupe(P.items, D().assignments || [], code);
      P.merge = !!have; P.twin = twin ? twin.code : ''; P.again = code && seen[code] != null ? true : false; if (code && seen[code] == null) seen[code] = i;
      P.fresh = P.items.filter(x => !x.dup).length;
      P.bad = P.problems.length ? P.problems[0] : P.again ? 'this course is in the answer twice; only the first one is added' : P.twin ? `this looks like ${P.twin}, which you already added. if it’s the same course, ask the ai to use the code ${P.twin}.` : P.merge && !P.fresh ? `${code} is already added, with all of these due dates` : '';
      if (P.on == null) P.on = true; if (P.bad) P.on = false;
    });
  }
  function card(P, i) {
    const c = P.course || {}, sum = P.cats.reduce((a, x) => a + (Number(x.weight) || 0), 0), pts = P.head['grade by'] === 'points';
    const nod = P.items.filter(x => x.nodate && !x.dup).length, dups = P.items.length - P.fresh;
    const cats = P.cats.map(x => `${esc(x.name)} ${esc(x.weight)}${pts ? ' pts' : '%'}${x.drop ? ' (drop ' + x.drop + ')' : ''}${x.att ? ' (from attendance)' : ''}`).join(' · ');
    return `<div class="cc${P.on ? ' on' : ''}${P.bad ? ' bad' : ''}"><div class="hd"><label><input type="checkbox" data-pon="${i}"${P.on ? ' checked' : ''}${P.bad ? ' disabled' : ''}>
        <span class="grow" style="min-width:0"><b>${esc(c.code || '?')}</b> ${esc(c.name || '')}${c.full ? `<br><span class="hint">${esc(c.full)}</span>` : ''}</span></label>
        <span class="hint">${c.credits !== '' && c.credits != null ? esc(c.credits) + ' credits' : ''}</span></div>
      ${P.cats.length ? `<div class="sm">${cats}${!pts && Math.abs(sum - 100) > .5 ? '' : ''}</div>` : ''}
      <div class="sm">${P.merge ? `already added: <b>${P.fresh}</b> new due date${P.fresh === 1 ? '' : 's'} go in, grading stays` : `<b>${P.fresh}</b> due date${P.fresh === 1 ? '' : 's'}`}${dups && !P.merge ? ` · ${dups} already on your sheet, skipped` : ''}${nod ? ` · ${nod} without a date go on the last day; change them any time` : ''}</div>
      ${P.bad ? `<div class="err">${esc(P.bad)}</div>` : ''}</div>`;
  }
  function coursesStep() {
    const cs = courses(), by = counts(), L = S.parsed || [];
    const list = cs.length ? `<div class="card">${cs.map((c, i) => `<div class="row"><i class="dot" style="background:${(D().colors || {})[c.code] || COLORS[i % 8]}"></i><span style="width:auto" class="grow"><b>${esc(c.code)}</b> ${esc(c.name)}</span><span class="hint">${c.cats ? c.cats + ' grading part' + (c.cats === 1 ? '' : 's') : 'no grading yet'} · ${by[c.code] || 0} due</span></div>`).join('')}</div>` : '';
    if (L.length) check(L);
    const pick = L.filter(P => P.on && !P.bad), anyBad = L.some(P => P.problems.length);
    const manual = S.manual ? `<h2>add a course by hand</h2><div class="card">
        <div class="row"><span>course code</span><input data-sum="code" value="${esc(S.manual.code)}" placeholder="like ch201" autocapitalize="off"></div>
        <div class="row"><span>name</span><input data-sum="name" value="${esc(S.manual.name)}" placeholder="like organic chemistry"></div>
        <div class="row"><span>credit hours</span><input data-sum="credits" value="${esc(S.manual.credits)}" inputmode="decimal"></div>
        <div class="row top"><span>how it’s graded</span><div class="pre">${PRESETS.map(p => `<button data-preset="${p[0]}" class="${S.manual.preset === p[0] ? 'on' : ''}">${p[1]}</button>`).join('')}</div></div></div>
        <p class="hint" style="font-size:14px">you can fine-tune the weights later in settings › courses.</p>${errH()}
        <div class="btns"><button class="b2" data-go="nomanual">cancel</button><span class="grow"></span><button class="b" data-go="addmanual"${S.busy ? ' disabled' : ''}>${S.busy ? 'adding…' : 'add this course'}</button></div>` : '';
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    return `${O.only ? '' : bar() + '<div class="kick">step 2 of 3</div>'}<h1>${O.only ? 'add courses' : cs.length ? 'any more courses?' : 'now, your courses'}</h1>
      <p>${cs.length ? 'add another syllabus the same way, or go on.' : 'put all your syllabi in one ai chat. it writes out every course, with its grading and due dates, and you paste its answer here.'}</p>${list}
      ${S.manual ? manual : `<div class="steps3">
        <div><span class="num">1</span><span style="flex:1;min-width:0"><b>open an ai.</b> chatgpt opens with the instructions typed in. for gemini they’re copied: paste them (${mac ? '⌘V' : 'ctrl+V'}) into its message box.
          <span style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px"><a class="b" style="display:inline-grid;place-items:center;text-decoration:none" data-go="ai" href="${aiUrl()}" target="_blank" rel="noopener">open chatgpt</a><a class="b2" style="display:inline-grid;place-items:center;text-decoration:none" data-go="ai" data-ai="gemini" href="https://gemini.google.com/app" target="_blank" rel="noopener">copy, then open gemini</a><button class="lk" data-go="show">${S.show ? 'hide the instructions' : 'see the instructions'}</button>${S.copied && !S.gem ? '<span class="ok">copied ✓</span>' : ''}</span>
          ${S.gem ? `<span class="note" style="display:block">copied. in gemini, click the message box, paste (${mac ? '⌘V' : 'ctrl+V'}), attach your syllabi and send.</span>` : ''}${S.show ? `<textarea readonly style="margin-top:8px">${esc(promptText())}</textarea><button class="lk" data-go="copy">copy them</button>` : ''}</span></div>
        <div><span class="num">2</span><span><b>attach your syllabi and send.</b> pdfs or photos, all in the same message.</span></div>
        <div><span class="num">3</span><span style="flex:1;min-width:0"><b>paste its whole answer here.</b></span></div></div>
      <textarea data-su="answer" aria-label="the ai’s answer" style="margin-top:4px" placeholder="paste the ai’s whole answer here&#10;&#10;course | ch201 | organic chemistry i | organic chem | 4&#10;grade by | weights&#10;category | exams | EX | 45 | drop 1&#10;…">${esc(S.answer || '')}</textarea>
      ${L.length ? `<h2>${L.length === 1 ? 'found 1 course' : 'found ' + L.length + ' courses'}</h2>${L.map(card).join('')}${anyBad ? `<p class="hint" style="font-size:14px">fix a course in the box above, or ask the ai to fix it and paste its new answer.</p>` : ''}` : ''}
      ${errH()}
      <div class="btns"><button class="b" data-go="addai"${pick.length && !S.busy ? '' : ' disabled'}>${S.busy ? 'adding…' : pick.length > 1 ? 'add ' + pick.length + ' courses' : pick.length ? (pick[0].merge ? 'add the new due dates' : 'add ' + esc(pick[0].course.code)) : 'add courses'}</button><button class="lk" data-go="manual">no syllabus? add one by hand</button></div>`}
      <div class="btns" style="margin-top:34px">${O.only ? '<button class="b2" data-go="extras">close</button>' : '<button class="b2" data-go="semester">back</button>'}<span class="grow"></span><button class="b" data-go="extras"${cs.length ? '' : ' disabled'}>${cs.length ? (O.only ? 'done' : 'next: a few extras') : 'add a course to go on'}</button></div>`;
  }
  // extras: each one connects right here, and each can be skipped (they're all in settings later)
  const XI = {
    moodle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
    past: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>'
  };
  function xc(ic, col, title, d, act, more) { return `<div class="xc"><span class="ic" style="background:${col}">${XI[ic]}</span><h3>${title}</h3><div class="d">${d}</div><div class="act">${act}</div>${more ? `<div class="more">${more}</div>` : ''}</div>`; }
  function extras() {
    const X = O.extras || {}, md = X.moodle, cal = X.cal, past = X.past, on = t => `<span class="on">${t} ✓</span>`;
    const mdOn = md && md.has(), calOn = cal && cal.has(), pastOn = past && past.has();
    const mdMore = md && !mdOn && S.mdOpen ? `<div class="steps3" style="margin:4px 0 10px">
        <div><span class="num">1</span><span><b>get your key.</b> moodle opens and asks you to sign in with your unity id. it ends on a page that says <b>click here if the app does not open</b>.</span></div>
        <div><span class="num">2</span><span><b>copy that link</b> (right-click › copy link), or the 32-letter key if you have it.</span></div>
        <div><span class="num">3</span><span><b>paste it here.</b></span></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b2" data-go="md-launch">open moodle sign-in ↗</button><input data-su="mdkey" value="${esc(S.mdkey || '')}" placeholder="paste the link or key" autocapitalize="off" spellcheck="false" style="min-width:200px"><button class="b" data-go="md-connect"${S.busy ? ' disabled' : ''}>${S.busy ? 'connecting…' : 'connect'}</button></div>${S.mdErr ? `<div class="err">${esc(S.mdErr)}</div>` : ''}` : '';
    return `${bar()}<div class="kick">step 3 of 3</div><h1>a few extras</h1>
      <p>all optional, and all in settings later.</p>
      ${md ? xc('moodle', '#c56b26', 'moodle', 'new grades and announcements come in on their own, and the app notices when you turn something in. it only ever reads moodle.',
          mdOn ? on('connected') : S.mdOpen ? '' : `<button class="b" data-go="md-open">connect</button>`, mdMore)
        : xc('moodle', '#c56b26', 'moodle', 'connect it on your computer, in settings › moodle. it brings in new grades and announcements.', '')}
      ${cal ? xc('cal', '#3a7bd5', 'google calendar', 'your events show beside your due dates in “next up”. the app only reads your calendar.',
          calOn ? on('connected') : `<button class="b" data-go="cal-on">connect</button>`, calOn ? '' : `<span class="hint" style="font-size:13px">google asks you to allow it, then brings you back here.</span>`) : ''}
      ${past ? xc('past', '#7a5bb5', 'earlier semesters', 'not your first semester? add your past grades from your mypack transcript, so your overall gpa is right.',
          pastOn ? on('added') : `<button class="b" data-go="past">add them</button>`) : ''}
      <div class="btns"><button class="b2" data-go="courses">back</button><span class="grow"></span><button class="b" data-go="finish">finish</button></div>`;
  }
  function done() {
    const cs = courses(), by = counts(), n = (D().assignments || []).length, tour = !!O.tour;
    return `<div class="kick">all set</div><h1>you’re ready${S.name ? ', ' + esc(S.name) : ''}.</h1>
      <p>${cs.length} course${cs.length === 1 ? '' : 's'} and ${n} due date${n === 1 ? '' : 's'} are in.</p>
      <div class="card">${cs.map((c, i) => `<div class="row"><i class="dot" style="background:${(D().colors || {})[c.code] || COLORS[i % 8]}"></i><span style="width:auto" class="grow"><b>${esc(c.code)}</b> ${esc(c.name)}</span><span class="hint">${by[c.code] || 0} due</span></div>`).join('')}</div>
      <p style="margin-top:18px">${tour ? 'next, a one-minute tour of the app. it ends with putting it on your phone.' : O.phone ? 'your week is on the dashboard. on your computer, open the same link and sign in with the same google account: it’s all there.' : 'your week is on the dashboard; the sheet lists everything; grades update as you go.'}</p>
      <div class="btns">${tour ? '<button class="b" data-go="tour">take the tour</button><button class="lk" data-go="close">skip to my dashboard</button>' : '<button class="b" data-go="close">open my dashboard</button>'}</div>`;
  }
  function draw() {
    if (!el) return;
    const v = { welcome, semester, courses: coursesStep, extras, done }[S.step] || welcome;
    const a = document.activeElement, keep = a && el.contains(a) && (a.dataset.su || a.dataset.sut || a.dataset.sum) ? { k: a.dataset.su ? 'su' : a.dataset.sut ? 'sut' : 'sum', v: a.dataset.su || a.dataset.sut || a.dataset.sum, p: a.selectionStart } : null;
    el.innerHTML = `<div class="w">${v()}</div>`;
    if (keep) { const x = el.querySelector(`[data-${keep.k}="${keep.v}"]`); if (x) { x.focus(); try { x.setSelectionRange(keep.p, keep.p); } catch (e) {} } }
  }
  async function act(k, t) {
    const post = O.post;
    if (k === 'name') { const n = String(S.name == null ? ((O.user() || {}).given || '') : S.name).trim().toLowerCase(); S.name = n; if (n) post({ action: 'name_set', name: n }).catch(() => {}); return go(term() ? 'courses' : 'semester'); }
    if (k === 'term') {
      const T = S.term; S.err = '';
      if (!T.name.trim()) S.err = 'give it a name, like spring 2027'; else if (!T.start || !T.ldoc) S.err = 'add the first and last day of classes'; else if (T.ldoc <= T.start) S.err = 'the last day of classes comes after the first'; else if (T.exams && T.exams < T.ldoc) S.err = 'the last exam day comes after classes end';
      if (S.err) return draw();
      S.busy = true; draw();
      try { await post({ action: 'term_new', name: T.name.trim().toLowerCase(), start: T.start, ldoc: T.ldoc, exams: T.exams }); await O.reload(); S.busy = false; return go('courses'); }
      catch (e) { S.busy = false; S.err = 'couldn’t save the semester: ' + (e.message || e); return draw(); }
    }
    if (k === 'copy') { const txt = promptText(); try { await navigator.clipboard.writeText(txt); } catch (e) { S.show = true; } S.copied = true; draw(); setTimeout(() => { S.copied = false; if (S.step === 'courses') draw(); }, 2500); return; }
    if (k === 'ai') { if (t && t.dataset.ai === 'gemini') S.gem = true; try { await navigator.clipboard.writeText(promptText()); S.copied = true; } catch (e) { S.show = true; } setTimeout(draw, 50); return; }
    if (k === 'show') { S.show = !S.show; return draw(); }
    if (k === 'manual') { S.manual = { code: '', name: '', credits: '3', preset: 'exams' }; return draw(); }
    if (k === 'nomanual') { S.manual = null; return draw(); }
    const rowsOf = (code, items) => items.map(i => ({ name: i.name, className: code, type: i.type, due: i.due, outOf: i.out == null ? '' : i.out }));
    if (k === 'addai') {
      const L = (S.parsed || []).filter(P => P.on && !P.bad); if (!L.length) return;
      S.busy = true; S.err = ''; draw(); const done = [], n0 = courses().length;
      try {
        for (const P of L) {
          const c = P.course, items = P.items.filter(i => !i.dup);
          if (!P.merge) await post({ action: 'course_add', code: c.code, name: c.name, full: c.full || '', credits: c.credits, color: COLORS[(n0 + done.length) % 8], head: P.head, cats: P.cats.map(({ att, ...x }) => x) });
          if (items.length) await post({ action: 'add_many', rows: rowsOf(c.code, items) });
          done.push(P);
        }
        await O.reload(); S.busy = false; S.answer = ''; S.parsed = null; S.copied = false; S.show = false; S.gem = false; draw(); if (el) el.scrollTop = 0;
      } catch (e) { await O.reload().catch(() => {}); S.busy = false; S.parsed = (S.parsed || []).filter(P => !done.includes(P)); S.err = 'couldn’t add ' + (S.parsed[0] && S.parsed[0].course ? S.parsed[0].course.code : 'it') + ': ' + (e.message || e) + '. the others are in; try again.'; draw(); }
      return;
    }
    if (k === 'addmanual') {
      const M = S.manual, code = Import.codeFix(M.code); if (!code) { S.err = 'add the course code, like ch201'; return draw(); } if (!Import.codeOk(code)) { S.err = 'the course code “' + M.code.trim() + '” should be the subject letters, then the number, like ch201'; return draw(); } if (!M.name.trim()) { S.err = 'give the course a name'; return draw(); }
      const course = { code, name: M.name.trim().toLowerCase(), credits: M.credits === '' ? '' : Number(M.credits) }, cats = (PRESETS.find(p => p[0] === M.preset) || PRESETS[0])[2].map(([n, ty, w]) => ({ name: n, type: ty, weight: w, items: '', drop: '', combine: 'average' }));
      if (courses().some(c => c.code === course.code)) { S.err = course.code + ' is already added'; return draw(); }
      if (courses().some(c => Import.sameName(c.name, course.name))) { S.err = 'you already have a course called ' + course.name; return draw(); }
      S.busy = true; S.err = ''; draw();
      try { await post({ action: 'course_add', code: course.code, name: course.name, full: '', credits: course.credits, color: COLORS[courses().length % 8], head: { 'grade by': 'weights' }, cats });
        await O.reload(); S.busy = false; S.manual = null; draw(); }
      catch (e) { S.busy = false; S.err = 'couldn’t add it: ' + (e.message || e); draw(); }
      return;
    }
    if (k === 'finish') { S.done = true; return go('done'); }
    if (k === 'close' || k === 'tour') { close(); return O.onDone && O.onDone({ tour: k === 'tour' }); }
    const X = O.extras || {};
    if (k === 'md-open') { S.mdOpen = true; return draw(); }
    if (k === 'md-launch') { X.moodle && X.moodle.launch(); return; }
    if (k === 'md-connect') { const key = Import && root.mdKeyFrom ? root.mdKeyFrom(S.mdkey || '') : '';
      if (!key) { S.mdErr = 'that isn’t the link or the key yet. copy the “click here” link from the moodle page and paste it.'; return draw(); }
      S.busy = true; S.mdErr = ''; draw();
      try { await X.moodle.connect(key); S.busy = false; S.mdkey = ''; S.mdOpen = false; draw(); }
      catch (e) { S.busy = false; S.mdErr = 'moodle didn’t accept it: ' + ((e && e.message) || 'no answer') + '. get a new link and try again.'; draw(); }
      return; }
    if (k === 'cal-on') { X.cal && X.cal.on(); return; }
    if (k === 'past') { X.past && X.past.open(() => draw()); return; }
    if (k === 'extras' && O.only) { close(); return O.onDone && O.onDone(); }   // opened from settings to add courses: done is done
    if (STEPS.includes(k)) return go(k);
  }
  function close() { if (el) el.remove(); el = null; document.documentElement.style.overflow = ''; }
  function open(opts) {
    O = opts; const saved = ls.get(); css();
    if (opts.only) S = null;
    S = S || { step: saved.step && STEPS.includes(saved.step) ? saved.step : 'welcome', done: !!saved.done, name: null, answer: '', parsed: null, busy: false, err: '' };
    if (opts.only) S.step = opts.only;
    if (!term() && S.step !== 'welcome') S.step = 'semester';
    if (el) return draw();
    el = document.createElement('div'); el.id = 'su'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'set up your semester'); document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
    el.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-preset]'); if (!b || b.disabled) return; if (b.dataset.preset) { S.manual.preset = b.dataset.preset; return draw(); } if (b.tagName !== 'A') e.preventDefault(); act(b.dataset.go, b); });
    el.addEventListener('input', e => { const t = e.target;
      if (t.dataset.su === 'name') S.name = t.value;
      else if (t.dataset.su === 'mdkey') S.mdkey = t.value;
      else if (t.dataset.su === 'answer') { S.answer = t.value; S.parsed = t.value.trim() ? Import.parseSyllabi(t.value, term()) : null; clearTimeout(S.tm); S.tm = setTimeout(draw, 350); }
      else if (t.dataset.sut) { const T = S.term; T[t.dataset.sut] = t.value;
        if (t.dataset.sut === 'name') { const k = NCSU[t.value.trim().toLowerCase()]; if (k && (T.pre || (!T.start && !T.ldoc))) { Object.assign(T, k); T.pre = true; clearTimeout(S.tm); S.tm = setTimeout(draw, 300); } }
        else T.pre = false; }
      else if (t.dataset.sum) S.manual[t.dataset.sum] = t.value; });
    el.addEventListener('change', e => { const t = e.target; if (t.dataset.pon != null && S.parsed) { const P = S.parsed[+t.dataset.pon]; if (P) { P.on = t.checked; draw(); } } });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const b = el.querySelector('.btns .b:not([disabled])'); if (b) b.click(); } });
    draw();
  }
  // a new account (no semester, or no courses yet) that hasn't finished the walkthrough
  // (or one that left partway, e.g. to let google connect the calendar: it comes back to the same step)
  const needed = d => { const g = ls.get(); return !g.done && !!d && (d.needsTerm || !(d.setup || []).length || (!!g.step && g.step !== 'welcome')); };
  root.Setup = { open, close, needed, isOpen: () => !!el, reset: () => { ls.set({}); S = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
