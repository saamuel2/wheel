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
  // chatgpt opens with ?q= filled in; gemini has no such link, so its button copies the prompt for pasting
  const aiUrl = w => 'https://chatgpt.com/?q=' + encodeURIComponent(Import.syllabusPrompt(term(), courses().map(c => c.code)));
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
      <p>it takes about ten minutes. have your <b>syllabi</b> handy (pdfs, or photos of them): an ai reads each one and fills in the course, how it’s graded and every due date, so you don’t type them in.</p>
      <div class="card"><div class="row"><span>what should we call you?</span><input data-su="name" value="${esc(first)}" placeholder="first name" autocomplete="given-name"></div></div>
      <p class="hint" style="font-size:14px">everything you add is saved in your own google drive, where only this app can see it.</p>
      <div class="btns"><button class="b" data-go="name">let’s go</button></div>`;
  }
  function semester() {
    const t = term();
    if (t) return `${bar()}<div class="kick">step 1 of 3</div><h1>your semester</h1><p><b>${esc(t.name)}</b> runs ${esc(t.start)} to ${esc(t.ldoc || '–')}. you can change it later in settings › semesters.</p><div class="btns"><button class="b" data-go="courses">next: your courses</button></div>`;
    S.term = S.term || { name: nextName(), start: '', ldoc: '', exams: '' };
    const f = (k, l, ty, hint) => `<div class="row"><span>${l}${hint ? `<br><span class="hint">${hint}</span>` : ''}</span><input ${ty ? `type="${ty}"` : ''} data-sut="${k}" value="${esc(S.term[k])}"></div>`;
    return `${bar()}<div class="kick">step 1 of 3</div><h1>when is your semester?</h1>
      <p>the app uses these dates for the week view, countdowns and when the semester wraps up. they’re on the <a class="lk" href="https://registrar.ncsu.edu/calendars/" target="_blank" rel="noopener">academic calendar ↗</a>.</p>
      <div class="card">${f('name', 'semester', '', '')}${f('start', 'first day of classes', 'date')}${f('ldoc', 'last day of classes', 'date')}${f('exams', 'last exam day', 'date', 'optional')}</div>
      ${errH()}<div class="btns"><button class="b2" data-go="welcome">back</button><span class="grow"></span><button class="b" data-go="term"${S.busy ? ' disabled' : ''}>${S.busy ? 'saving…' : 'next: your courses'}</button></div>`;
  }
  function coursesStep() {
    const cs = courses(), by = counts(), P = S.parsed;
    const list = cs.length ? `<div class="card">${cs.map((c, i) => `<div class="row"><i class="dot" style="background:${(D().colors || {})[c.code] || COLORS[i % 8]}"></i><span style="width:auto" class="grow"><b>${esc(c.code)}</b> ${esc(c.name)}</span><span class="hint">${c.cats ? c.cats + ' grading part' + (c.cats === 1 ? '' : 's') : 'no grading yet'} · ${by[c.code] || 0} due</span></div>`).join('')}</div>` : '';
    let prev = '';
    if (P) {
      const have = P.course && cs.find(c => c.code === P.course.code), twin = P.course && !have && cs.find(c => Import.sameName(c.name, P.course.name));
      Import.dedupe(P.items, D().assignments || [], P.course && P.course.code); const fresh = P.items.filter(i => !i.dup).length, dups = P.items.length - fresh;
      P.merge = !!have; P.twin = twin ? twin.code : '';
      const sum = P.cats.reduce((a, x) => a + (Number(x.weight) || 0), 0);
      prev = `<div class="card"><div class="row"><span style="width:auto" class="grow"><b>${esc(P.course ? P.course.code : '?')}</b> ${esc(P.course ? P.course.name : '')}${P.course && P.course.full ? `<br><span class="hint">${esc(P.course.full)}</span>` : ''}</span><span class="hint">${P.course && P.course.credits !== '' ? esc(P.course.credits) + ' credits' : ''}</span></div>
        <div class="row" style="display:block"><table>${P.cats.map(c => `<tr><td>${esc(c.name)} <span class="chip">${esc(c.type)}</span>${c.drop ? ' <span class="hint">drop ' + c.drop + '</span>' : ''}${c.att ? ` <span class="hint">· from your attendance tab: ${c.att.free} free, then −${c.att.per} each</span>` : ''}</td><td>${esc(c.weight)}${P.head['grade by'] === 'points' ? ' pts' : '%'}</td></tr>`).join('')}${P.head['grade by'] === 'weights' ? `<tr><td><b>total</b></td><td>${Math.round(sum * 10) / 10}%</td></tr>` : ''}</table></div>
        <div class="row"><span style="width:auto" class="grow">${fresh} due date${fresh === 1 ? '' : 's'}${dups ? ` <span class="hint">· ${dups} already on your sheet, skipped</span>` : ''}</span><span class="hint">${P.items.filter(i => !i.dup).slice(0, 3).map(i => esc(i.name)).join(', ')}${fresh > 3 ? '…' : ''}</span></div>${(n => n ? `<div class="row" style="display:block;line-height:1.45"><span class="hint">${n} without a date in the syllabus ${n === 1 ? 'goes' : 'go'} on the last day of the semester, so you can still enter ${n === 1 ? 'its grade' : 'their grades'}. change the date any time.</span></div>` : '')(P.items.filter(i => i.nodate && !i.dup).length)}</div>
        ${P.merge ? `<p class="hint" style="font-size:14px;margin-top:8px"><b>${esc(P.course.code)}</b> is already added, so only its new due dates go in; its grading stays as it is.</p>` : ''}
        ${P.twin ? `<div class="err">this looks like <b>${esc(P.twin)}</b>, which you already added. if it’s the same course, ask the ai to use the code ${esc(P.twin)}.</div>` : ''}
        ${P.problems.length ? `<div class="err">${P.problems.map(esc).join('<br>')}</div><p class="hint" style="font-size:14px;margin-top:8px">fix it in the box above, or ask the ai to fix it and paste its new answer.</p>` : ''}`;
    }
    const manual = S.manual ? `<h2>add a course by hand</h2><div class="card">
        <div class="row"><span>course code</span><input data-sum="code" value="${esc(S.manual.code)}" placeholder="like ch201" autocapitalize="off"></div>
        <div class="row"><span>name</span><input data-sum="name" value="${esc(S.manual.name)}" placeholder="like organic chemistry"></div>
        <div class="row"><span>credit hours</span><input data-sum="credits" value="${esc(S.manual.credits)}" inputmode="decimal"></div>
        <div class="row top"><span>how it’s graded</span><div class="pre">${PRESETS.map(p => `<button data-preset="${p[0]}" class="${S.manual.preset === p[0] ? 'on' : ''}">${p[1]}</button>`).join('')}</div></div></div>
        <p class="hint" style="font-size:14px">you can fine-tune the weights later in settings › courses.</p>${errH()}
        <div class="btns"><button class="b2" data-go="nomanual">cancel</button><span class="grow"></span><button class="b" data-go="addmanual"${S.busy ? ' disabled' : ''}>${S.busy ? 'adding…' : 'add this course'}</button></div>` : '';
    return `${O.only ? '' : bar() + '<div class="kick">step 2 of 3</div>'}<h1>${O.only ? 'add a course' : cs.length ? 'add your next course' : 'now, your courses'}</h1>
      <p>one syllabus at a time. an ai reads it and writes the course out for you, then you paste that here.</p>${list}
      ${S.manual ? manual : `<div class="stp"><span class="num">1</span>open an ai with the instructions ready</div>
      <p>chatgpt opens with the instructions already typed in. gemini can’t do that, so the button copies them and you paste them into gemini’s message box.</p>
      <div class="ind"><a class="b" style="display:inline-grid;place-items:center;text-decoration:none" data-go="ai" href="${aiUrl('chatgpt')}" target="_blank" rel="noopener">open chatgpt</a> &nbsp; <a class="b2" style="display:inline-grid;place-items:center;text-decoration:none" data-go="ai" data-ai="gemini" href="https://gemini.google.com/app" target="_blank" rel="noopener">copy, then open gemini</a>
        ${S.gem ? `<div class="note">the instructions are copied. in gemini, click the message box and paste (${/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘V' : 'ctrl+V'}), then attach the syllabus.</div>` : ''}
        <div style="margin-top:8px"><button class="lk" data-go="show">${S.show ? 'hide the prompt' : 'see the prompt'}</button>${S.copied ? ' <span class="ok">copied ✓</span>' : ''}</div>${S.show ? `<textarea readonly style="margin-top:6px">${esc(Import.syllabusPrompt(term(), cs.map(c => c.code)))}</textarea><button class="lk" data-go="copy">copy it</button>` : ''}</div>
      <div class="stp"><span class="num">2</span>attach one syllabus and send</div>
      <p>add the syllabus (the pdf, or photos of it) to that message and send it. one course at a time works best.</p>
      <div class="stp"><span class="num">3</span>paste its whole answer here</div>
      <div class="ind"><textarea data-su="answer" placeholder="course | ch201 | organic chemistry i | organic chem | 4&#10;grade by | weights&#10;category | exams | EX | 45 | drop 1&#10;…">${esc(S.answer || '')}</textarea></div>
      <div class="ind">${prev}${errH()}</div>
      <div class="btns ind"><button class="b" data-go="addai"${P && !P.problems.length && !P.twin && !S.busy && (!P.merge || P.items.some(i => !i.dup)) ? '' : ' disabled'}>${S.busy ? 'adding…' : P && P.merge ? 'add the new due dates' : P && P.course ? 'add ' + esc(P.course.code) : 'add this course'}</button><button class="lk" data-go="manual">no syllabus? add it by hand</button></div>`}
      <div class="btns" style="margin-top:34px">${O.only ? '<button class="b2" data-go="extras">close</button>' : '<button class="b2" data-go="semester">back</button>'}<span class="grow"></span><button class="b" data-go="extras"${cs.length ? '' : ' disabled'}>${cs.length ? (O.only ? 'done' : 'done adding courses') : 'add a course to go on'}</button></div>`;
  }
  function extras() {
    const here = location.origin + location.pathname.replace(/[^/]*$/, '');
    return `${bar()}<div class="kick">step 3 of 3</div><h1>a few extras</h1>
      <h2>on your ${O.phone ? 'computer' : 'phone'}</h2>
      ${O.phone ? `<p>open <b>${esc(here.replace(/^https:\/\//, ''))}</b> on your computer and sign in with the same google account: everything you add shows up on both.</p>`
        : `<p>open <b>${esc(here.replace(/^https:\/\//, ''))}</b> on your phone and sign in with the same google account. then tap <b>share</b> › <b>add to home screen</b> so it opens like an app.</p>`}
      ${O.phone ? `<h2>on this phone</h2><p>tap <b>share</b> (the square with an arrow) › <b>add to home screen</b>, so the app opens full screen with one tap.</p>` : ''}
      <h2>moodle</h2><p>if your courses use moodle, the app can bring in announcements and new grades on its own. it only ever reads moodle. ${O.phone ? 'connect it on a computer, in settings › moodle.' : 'connect it any time in settings › moodle, which walks you through getting your key.'}</p>
      <h2>earlier semesters</h2><p>partway through college? add your past semesters in settings › semesters › earlier semesters, straight from your mypack transcript, so your overall gpa is right.</p>
      <h2>how grades work</h2><p>type a grade on any assignment (like <b>18/20</b>) and your course grade and gpa update on their own, using the rules from each syllabus.</p>
      <h2>feedback about the app</h2><p>something confusing, broken or missing in the app? write it in settings › feedback. that’s also where you’ll see what changed.</p>
      <div class="btns"><button class="b2" data-go="courses">back</button><span class="grow"></span><button class="b" data-go="finish">finish</button></div>`;
  }
  function done() {
    const cs = courses(), n = (D().assignments || []).length;
    return `<div class="kick">all set</div><h1>you’re ready${S.name ? ', ' + esc(S.name) : ''}.</h1><p>${cs.length} course${cs.length === 1 ? '' : 's'} and ${n} due date${n === 1 ? '' : 's'} are in. your week is on the dashboard; the sheet lists everything; grades update as you go.</p>
      <div class="btns"><button class="b" data-go="close">open my dashboard</button></div>`;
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
    if (k === 'copy') { const txt = Import.syllabusPrompt(term(), courses().map(c => c.code)); try { await navigator.clipboard.writeText(txt); } catch (e) { S.show = true; } S.copied = true; draw(); setTimeout(() => { S.copied = false; if (S.step === 'courses') draw(); }, 2500); return; }
    if (k === 'ai') { if (t && t.dataset.ai === 'gemini') S.gem = true; try { await navigator.clipboard.writeText(Import.syllabusPrompt(term(), courses().map(c => c.code))); S.copied = true; } catch (e) { S.show = true; } setTimeout(draw, 50); return; }
    if (k === 'show') { S.show = !S.show; return draw(); }
    if (k === 'manual') { S.manual = { code: '', name: '', credits: '3', preset: 'exams' }; return draw(); }
    if (k === 'nomanual') { S.manual = null; return draw(); }
    if (k === 'addai' || k === 'addmanual') {
      let course, head = { 'grade by': 'weights' }, cats, items = [];
      if (k === 'addai') { const P = S.parsed; if (!P || P.problems.length || P.twin) return; course = P.course; head = P.head; cats = P.cats; Import.dedupe(P.items, D().assignments || [], course.code); items = P.items.filter(i => !i.dup);
        if (P.merge) { S.busy = true; draw(); try { if (items.length) await post({ action: 'add_many', rows: items.map(i => ({ name: i.name, className: course.code, type: i.type, due: i.due, outOf: i.out == null ? '' : i.out })) }); await O.reload(); S.busy = false; S.answer = ''; S.parsed = null; draw(); } catch (e) { S.busy = false; S.err = 'couldn’t add them: ' + (e.message || e); draw(); } return; } }
      else { const M = S.manual, code = Import.codeFix(M.code); if (!code) { S.err = 'add the course code, like ch201'; return draw(); } if (!Import.codeOk(code)) { S.err = 'the course code “' + M.code.trim() + '” should be the subject letters, then the number, like ch201'; return draw(); } if (!M.name.trim()) { S.err = 'give the course a name'; return draw(); }
        course = { code, name: M.name.trim().toLowerCase(), credits: M.credits === '' ? '' : Number(M.credits) }; cats = (PRESETS.find(p => p[0] === M.preset) || PRESETS[0])[2].map(([n, ty, w]) => ({ name: n, type: ty, weight: w, items: '', drop: '', combine: 'average' })); }
      if (courses().some(c => c.code === course.code)) { S.err = course.code + ' is already added'; return draw(); }
      if (courses().some(c => Import.sameName(c.name, course.name))) { S.err = 'you already have a course called ' + course.name; return draw(); }
      S.busy = true; S.err = ''; draw();
      try {
        await post({ action: 'course_add', code: course.code, name: course.name, full: course.full || '', credits: course.credits, color: COLORS[courses().length % 8], head, cats: cats.map(({ att, ...x }) => x) });
        if (items.length) await post({ action: 'add_many', rows: items.map(i => ({ name: i.name, className: course.code, type: i.type, due: i.due, outOf: i.out == null ? '' : i.out })) });
        await O.reload(); S.busy = false; S.answer = ''; S.parsed = null; S.manual = null; S.copied = false; S.show = false; draw();
      } catch (e) { S.busy = false; S.err = 'couldn’t add it: ' + (e.message || e); draw(); }
      return;
    }
    if (k === 'finish') { S.done = true; return go('done'); }
    if (k === 'close') { close(); return O.onDone && O.onDone(); }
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
      else if (t.dataset.su === 'answer') { S.answer = t.value; S.parsed = t.value.trim() ? Import.parseSyllabus(t.value, term()) : null; clearTimeout(S.tm); S.tm = setTimeout(draw, 350); }
      else if (t.dataset.sut) S.term[t.dataset.sut] = t.value;
      else if (t.dataset.sum) S.manual[t.dataset.sum] = t.value; });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const b = el.querySelector('.btns .b:not([disabled])'); if (b) b.click(); } });
    draw();
  }
  // a new account (no semester, or no courses yet) that hasn't finished the walkthrough
  const needed = d => !ls.get().done && !!d && (d.needsTerm || !(d.setup || []).length);
  root.Setup = { open, close, needed, isOpen: () => !!el, reset: () => { ls.set({}); S = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
