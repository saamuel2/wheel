// The welcome walkthrough a new account sees, on the computer or the phone: name → semester dates → each course from
// its syllabus (an ai reads the syllabus; the answer becomes the course, its grading rules and every due date) →
// a few extras → done. It sits over the app; each step saves as it goes, so closing it and coming back picks up there.
// Setup.open({ phone, post, reload, data: () => appData, user, onDone }) — post/reload are the app's own.
(function (root) {
  const LS = 'wheel-setup', ls = { get: () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } }, set: v => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) {} } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLORS = ['#b2e2b6', '#9ed2f6', '#91e3d6', '#fbe0a3', '#c2c7f8', '#f6b8c8', '#f8c99c', '#d4c2f5'];
  const PRESETS = [['exams', 'exams + homework', [['exams', 'EX', 60], ['homework', 'HW', 40]]], ['final', 'exams, homework + a final', [['exams', 'EX', 50], ['homework', 'HW', 25], ['final exam', 'FI', 25]]], ['quizzes', 'exams, quizzes + homework', [['exams', 'EX', 50], ['quizzes', 'QZ', 20], ['homework', 'HW', 30]]], ['papers', 'papers + participation', [['papers', 'ES', 70], ['participation', 'PA', 30]]]];
  // welcome (name + semester) → courses → moodle (computer only) → done. 'semester' and 'extras' are kept as aliases for saved progress.
  const STEPS = ['welcome', 'semester', 'courses', 'extras', 'done'];
  const flow = () => (O && O.extras && O.extras.moodle) ? ['welcome', 'courses', 'extras'] : ['welcome', 'courses'];
  const fmt = iso => { if (!iso) return '–'; const d = new Date(iso + 'T12:00'); return d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' }).toLowerCase().replace(',', ''); };
  // nc state's own academic calendar (studentservices.ncsu.edu/calendars/academic-calendar): filled in, still editable
  const SC = () => (typeof SCHOOL === 'function' ? SCHOOL() : { id: 'ncsu', name: 'nc state', login: 'unity id', moodle: 'x', terms: { 'spring 2027': { start: '2027-01-11', ldoc: '2027-04-27', exams: '2027-05-05' } }, cal: { name: 'nc state’s academic calendar', url: 'https://studentservices.ncsu.edu/calendars/academic-calendar/' } });   // shared.js SCHOOLS (a global const, not on window)
  const TERMS = () => SC().terms || {};   // the person's school's semester dates (shared.js SCHOOLS), filled in and still editable
  // chatgpt opens with ?q= filled in; gemini has no such link, so its button copies the prompt for pasting
  const promptText = () => Import.syllabusPrompt(term(), courses().map(c => c.code), true);
  const aiUrl = () => 'https://chatgpt.com/?q=' + encodeURIComponent(promptText());
  let O = null, S = null, el = null;
  const nextName = () => { const d = new Date(), m = d.getMonth(), y = d.getFullYear(); return m === 11 ? 'spring ' + (y + 1) : m < 4 ? 'spring ' + y : m < 7 ? 'summer ' + y : 'fall ' + y; };
  const D = () => (O && O.data()) || {}, courses = () => (D().setup || []).map(x => ({ code: x.code, name: (x.cfg && x.cfg.name) || '', cats: (x.cats || []).length }));
  const term = () => { const d = D(), t = (d.terms || []).find(x => x.id === d.term); return t || null; };
  // the dot wears the course's colour as the app shows it (themes deepen the stored pastel)
  const dotCol = (code, i) => { const raw = (D().colors || {})[code] || COLORS[i % 8]; try { return O.color ? O.color(code) : (root.ink ? root.ink(raw) : raw); } catch (e) { return raw; } };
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
#su textarea { width: 100%; box-sizing: border-box; resize: vertical; min-height: 130px; font-size: 13px; line-height: 1.45; font-family: ui-monospace, Menlo, monospace; }
#su .btns { display: flex; gap: 10px; align-items: center; margin-top: 22px; flex-wrap: wrap; } #su .grow { flex: 1; }
#su button { font: inherit; cursor: pointer; }
#su .b, #su .b2 { min-height: 44px; padding: 0 20px; border-radius: 12px; border: 0; font-weight: 600; font-size: 16px; display: inline-grid; place-items: center; text-decoration: none; }
#su .b { background: var(--tint); color: #fff; } #su .b2 { background: var(--fill, rgba(128,128,128,.14)); color: var(--text); }
#su .b[disabled] { opacity: .45; cursor: default; } #su .b:not([disabled]):active, #su .b2:active { transform: scale(.97); }
#su .lk { background: none; border: 0; color: var(--tint); padding: 6px 0; font-size: 15px; } #su a.lk { text-decoration: none; display: inline-block; }
#su .num { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 12px; background: var(--tint); color: #fff; font-size: 13px; font-weight: 700; margin-right: 10px; flex: none; }
#su .stp { display: flex; align-items: flex-start; margin: 18px 0 8px; font-weight: 600; } #su .stp + p { margin-left: 34px; }
#su .ind { margin-left: 34px; }
#su .err { color: var(--red, #d33); font-size: 14px; margin-top: 10px; } #su .ok { color: var(--tint); }
#su .av { width: 64px; height: 64px; border-radius: 32px; overflow: hidden; background: var(--tint); color: #fff; display: grid; place-items: center; font-size: 26px; font-weight: 600; margin-bottom: 18px; } #su .av img { width: 100%; height: 100%; object-fit: cover; }
#su table { width: 100%; border-collapse: collapse; font-size: 14px; } #su td { padding: 7px 0; border-top: 1px solid var(--sep, rgba(128,128,128,.18)); } #su td:last-child { text-align: right; color: var(--sub); }
#su .chip { display: inline-block; padding: 2px 9px; border-radius: 10px; background: var(--fill, rgba(128,128,128,.15)); font-size: 13px; margin: 2px 4px 2px 0; }
#su .dot { width: 10px; height: 10px; border-radius: 5px; flex: none; } #su .x { position: absolute; top: calc(env(safe-area-inset-top) + 14px); right: 16px; }
#su .pre { display: flex; gap: 6px; flex-wrap: wrap; flex: 1; min-width: 0; } #su .pre button { border: 0; background: var(--fill, rgba(128,128,128,.14)); color: var(--text); border-radius: 10px; padding: 7px 12px; font-size: 14px; font-weight: 600; } #su .pre button.on { background: var(--tint); color: #fff; }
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
#su .xc .b, #su .xc .b2 { min-height: 38px; padding: 0 16px; font-size: 15px; border-radius: 10px; } #su .xc .on { color: var(--tint); font-weight: 600; font-size: 14px; white-space: nowrap; }
#su .row.sem { flex-wrap: nowrap; } #su .row.sem > span.t { flex: 1; width: auto; min-width: 0; } #su .row.sem .lk { flex: none; } #su .sem .t b { display: block; color: var(--text); font-weight: 600; } #su .sem .t span { color: var(--sub); font-size: 14px; }
#su .hxgif { display: block; width: 100%; margin: 18px 0 0; border-radius: 12px; box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 6px 20px rgba(0,0,0,.08); }   /* the install steps, animated (helper-steps.gif) */
.steps3.one { width: 100%; grid-template-columns: minmax(0, 1fr); }   /* long steps wrap instead of pushing their button out of view */
.steps3.one > div { align-items: center; min-height: 30px; gap: 10px; } #su .steps3.one .grow { flex: 1; min-width: 0; white-space: normal; overflow-wrap: anywhere; } #su .b2.small, #su .b.small { min-height: 34px; padding: 0 14px; font-size: 14px; border-radius: 10px; flex: none; }
#su .aib { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 10px; }
#su .ex { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 16px 0 6px; } #su .ex .hide { grid-column: 3; justify-self: end; font-size: 13px; color: var(--sub); padding: 0; margin-top: -2px; }
#su .ex figure { margin: 0; } #su .ex figcaption { font-size: 12px; color: var(--sub); margin-top: 6px; line-height: 1.35; }
#su .ex .m { height: 92px; border-radius: 12px; background: var(--card); padding: 9px; box-sizing: border-box; overflow: hidden; font-size: 9.5px; line-height: 1.35; color: var(--sub); }
#su .ex .msg { background: var(--fill, rgba(128,128,128,.14)); border-radius: 8px; padding: 6px 7px; color: var(--text); } #su .ex .att { display: flex; gap: 4px; margin-top: 6px; flex-wrap: wrap; }
#su .ex .pdf { font-style: normal; background: color-mix(in srgb, #c0453a 14%, var(--card)); color: #a8392f; border-radius: 5px; padding: 2px 5px; font-size: 9px; font-weight: 600; }
#su .ex .code { font-family: ui-monospace, Menlo, monospace; font-size: 8.5px; position: relative; } #su .ex .code div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #su .ex .cp { position: absolute; right: 8px; bottom: 7px; background: var(--fill, rgba(128,128,128,.14)); border-radius: 5px; padding: 1px 6px; font-family: inherit; color: var(--text); }
#su .ex .cards { display: grid; gap: 5px; } #su .ex .mc { display: flex; align-items: center; gap: 6px; background: var(--fill, rgba(128,128,128,.12)); border-radius: 6px; padding: 4px 6px; color: var(--text); font-weight: 600; } #su .ex .mc i { width: 9px; height: 9px; border-radius: 3px; background: var(--tint); flex: none; }
#su .cc .ed { display: grid; gap: 8px; padding: 2px 0 10px 32px; } #su .cc .ed label { display: flex; align-items: center; gap: 10px; font-size: 14px; } #su .cc .ed label span { width: 130px; flex: none; color: var(--sub); } #su .cc .ed input { padding: 6px 9px; font-size: 15px; max-width: 220px; } #su .cc .ed em { font-style: normal; color: var(--sub); font-size: 13px; }
#su .cc .ed .tot { font-size: 13px; color: var(--tint); font-weight: 600; } #su .cc .ed .tot.off { color: var(--red, #c0453a); } #su .cc .hd .lk { font-size: 14px; padding: 0; }
@media (max-width: 600px) { #su .ex .msg { display: none; } #su .ex .att { flex-direction: column; margin-top: 0; } #su .ex { grid-template-columns: 1fr 1fr 1fr; gap: 6px; } #su .ex .m { height: 84px; font-size: 8.5px; padding: 7px; } #su .cc .ed { padding-left: 0; } #su .cc .ed label span { width: 100px; } }
#su .lst { display: grid; gap: 0; } #su .lst .row span:first-child { width: auto; }
@media (max-width: 600px) { #su .xc { grid-template-columns: 36px 1fr; } #su .xc .act { grid-row: auto; grid-column: 2; justify-self: start; margin-top: 8px; } }
@media (max-width: 600px) { #su .row { flex-wrap: wrap; } #su .row > span:first-child { width: 100%; } #su h1 { font-size: 30px; } }`;
    document.head.appendChild(st);
  }
  const save = () => ls.set({ step: S.step, done: S.done });
  function go(step) { S.step = step; S.err = ''; save(); draw(); if (el) el.scrollTop = 0; }
  function bar() { const f = flow(), at = f.indexOf(S.step === 'semester' ? 'welcome' : S.step); return at < 0 ? '' : '<div class="bar">' + f.map((x, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('') + '</div>'; }
  const kick = () => { const f = flow(), at = f.indexOf(S.step === 'semester' ? 'welcome' : S.step); return `<div class="kick">step ${at + 1} of ${f.length}</div>`; };
  const errH = () => S.err ? `<div class="err">${esc(S.err)}</div>` : '';

  // one screen: what to call you, and the semester (nc state's dates already in; "change dates" opens them)
  function welcome() {
    const u = O.user() || {}, first = (S.name || '').toLowerCase(), hi = (u.given || '').toLowerCase(), t = term();
    if (!t && !S.term) { const n = nextName(), k = TERMS()[n]; S.term = Object.assign({ name: n, start: '', ldoc: '', exams: '' }, k || {}); S.term.pre = !!k; if (!k) S.dates = true; }
    const T = t || S.term, f = (k, l, ty, hint) => `<div class="row"><span>${l}${hint ? `<br><span class="hint">${hint}</span>` : ''}</span><input ${ty ? `type="${ty}"` : ''} data-sut="${k}" value="${esc(S.term[k])}"></div>`;
    const sem = t ? `<div class="row sem"><span class="t"><b>${esc(t.name)}</b><span>classes ${esc(fmt(t.start))} to ${esc(fmt(t.ldoc))}</span></span></div>`
      : S.dates ? `${f('name', 'semester', '', '')}${f('start', 'first day of classes', 'date')}${f('ldoc', 'last day of classes', 'date')}${f('exams', 'last exam day *', 'date')}<div class="row"><span class="hint" style="width:auto">* optional</span></div>`
      : `<div class="row sem"><span class="t"><b>${esc(T.name)}</b><span>classes ${esc(fmt(T.start))} to ${esc(fmt(T.ldoc))}, exams end ${esc(fmt(T.exams))}</span></span><button class="lk" data-go="dates">edit</button></div>`;
    return `${bar()}<div class="av">${u.picture ? `<img src="${esc(u.picture)}" alt="" data-i="${esc((first || hi || '?')[0])}" referrerpolicy="no-referrer">` : esc((first || hi || '?')[0])}</div>
      ${kick()}<h1>hi${hi ? ' ' + esc(hi) : ''}. let’s set up your semester.</h1>
      <p>it takes about ten minutes. have your <b>syllabi</b> handy.</p>
      <div class="card"><div class="row"><span>what should we call you?</span><input data-su="name" value="${esc(first)}" placeholder="first name" autocomplete="given-name"></div></div>
      <h2>your semester</h2>
      <div class="card">${sem}</div>
      ${!t && !S.dates ? `<p class="hint" style="font-size:14px">from ${esc(SC().cal.name.replace(/ academic calendar$/, ''))} <a class="lk" style="font-size:14px" href="${esc(SC().cal.url)}" target="_blank" rel="noopener">academic calendar ↗</a></p>` : ''}
      ${errH()}<div class="btns"><span class="grow"></span><button class="b" data-go="name"${S.busy ? ' disabled' : ''}>${S.busy ? 'saving…' : 'continue'}</button></div>`;
  }
  const semester = welcome;
  // the answer may hold one course or all of them: each becomes a card you can untick before adding
  function check(list) {
    const cs = courses(), seen = {};
    list.forEach((P, i) => {
      const code = P.course && P.course.code, have = code && cs.find(c => c.code === code);
      const twin = code && !have && cs.find(c => Import.sameName(c.name, P.course.name));
      Import.dedupe(P.items, D().assignments || [], code);
      P.merge = !!have; P.twin = twin ? twin.code : ''; P.again = code && seen[code] != null ? true : false; if (code && seen[code] == null) seen[code] = i;
      P.fresh = P.items.filter(x => !x.dup).length;
      P.bad = P.problems.length ? P.problems[0] : P.again ? 'this course is in the answer twice; only the first one is added' : P.twin ? `this looks like ${P.twin}, which you already added. if it’s the same course, ask the ai to use the code ${P.twin}.` : P.merge && !P.fresh ? `${code} is already added, with all of these assignments` : '';
      if (P.on == null || (P.wasBad && !P.bad)) P.on = true; if (P.bad) P.on = false; P.wasBad = !!P.bad;
    });
  }
  // a small picture of the three steps, so the ai part isn't a leap of faith (hide it once you've seen it)
  function example() {
    const pdf = n => `<i class="pdf">${n}.pdf</i>`;
    return `<div class="ex" aria-label="an example of the three steps">
      <figure><div class="m chat"><div class="msg">read every syllabus i’ve attached…</div><div class="att">${pdf('ch201')}${pdf('ma241')}${pdf('eng210')}</div></div><figcaption>1 · attach your syllabi</figcaption></figure>
      <figure><div class="m code"><div>course | ch201 | organic chem… | 4</div><div>category | exams | EX | 45</div><div>item | Exam 1 | EX | 2027-02-10</div><div class="cp">copy</div></div><figcaption>2 · copy its answer</figcaption></figure>
      <figure><div class="m cards"><div class="mc"><i></i>ch201</div><div class="mc"><i></i>ma241</div><div class="mc"><i></i>eng210</div></div><figcaption>3 · paste, check, add</figcaption></figure>
</div>`;
  }
  function card(P, i) {
    const c = P.course || {}, sum = P.cats.reduce((a, x) => a + (Number(x.weight) || 0), 0), pts = P.head['grade by'] === 'points';
    const nod = P.items.filter(x => x.nodate && !x.dup).length, dups = P.items.length - P.fresh;
    const cats = P.cats.map(x => `${esc(x.name)} ${esc(x.weight)}${pts ? ' pts' : '%'}${x.drop ? ' (drop ' + x.drop + ')' : ''}${x.att ? ' (from attendance)' : ''}`).join(' · ');
    const edit = P.edit ? `<div class="ed">
        <label><span>code</span><input data-pe="${i}:code" value="${esc(c.raw || c.code || '')}" autocapitalize="off" spellcheck="false"></label>
        <label><span>name</span><input data-pe="${i}:name" value="${esc(c.name || '')}"></label>
        <label><span>credit hours</span><input data-pe="${i}:credits" value="${esc(c.credits == null ? '' : c.credits)}" inputmode="decimal"></label>
        ${P.cats.map((x, j) => `<label><span>${esc(x.name)}</span><input data-pe="${i}:w${j}" value="${esc(x.weight)}" inputmode="decimal"><em>${pts ? 'pts' : '%'}</em></label>`).join('')}
        ${!pts ? `<div class="tot${Math.abs(sum - 100) > .5 ? ' off' : ''}">total ${Math.round(sum * 10) / 10}%</div>` : ''}</div>` : '';
    return `<div class="cc${P.on ? ' on' : ''}${P.bad ? ' bad' : ''}"><div class="hd"><label><input type="checkbox" data-pon="${i}"${P.on ? ' checked' : ''}${P.bad ? ' disabled' : ''}>
        <span class="grow" style="min-width:0"><b>${esc(c.code || '?')}</b> ${esc(c.name || '')}${c.full ? `<br><span class="hint">${esc(c.full)}</span>` : ''}</span></label>
        <span class="hint">${c.credits !== '' && c.credits != null ? esc(c.credits) + ' credit hours' : ''}</span><button class="lk" data-go="pedit" data-i="${i}">${P.edit ? 'done' : 'edit'}</button></div>
      ${P.cats.length && !P.edit ? `<div class="sm">${cats}</div>` : ''}${edit}
      <div class="sm">${P.merge ? `already added: <b>${P.fresh}</b> new assignment${P.fresh === 1 ? '' : 's'} go in, grading stays` : `<b>${P.fresh}</b> assignment${P.fresh === 1 ? '' : 's'}`}${dups && !P.merge ? ` · ${dups} already on your sheet, skipped` : ''}${nod ? ` · ${nod} with no date go on the last day` : ''}</div>
      ${P.bad ? `<div class="err">${esc(P.bad)}${P.problems.length && !P.edit ? ' <button class="lk" style="font-size:13px;padding:0" data-go="pedit" data-i="' + i + '">fix it</button>' : ''}</div>` : ''}</div>`;
  }
  // editing a course that's already in: name, credit hours and each part's weight (the same fields as a new card)
  function ceditH() {
    const E = S.ce, pts = E.head['grade by'] === 'points', sum = E.cats.reduce((a, x) => a + (Number(x.weight) || 0), 0), off = !pts && Math.abs(sum - 100) > .5;
    return `<div class="cc on" style="margin:0 0 10px"><div class="ed" style="padding:12px 0 6px">
      <label><span>name</span><input data-ce="name" value="${esc(E.name)}"></label>
      <label><span>credit hours</span><input data-ce="credits" value="${esc(E.credits)}" inputmode="decimal"></label>
      ${E.cats.map((x, j) => `<label><span>${esc(x.name)}</span><input data-ce="w${j}" value="${esc(x.weight)}" inputmode="decimal"><em>${pts ? 'pts' : '%'}</em></label>`).join('')}
      ${!pts ? `<div class="tot${off ? ' off' : ''}">total ${Math.round(sum * 10) / 10}%</div>` : ''}
      ${E.err ? `<div class="err" style="margin:0">${esc(E.err)}</div>` : ''}
      <div style="display:flex;gap:10px;margin-top:4px"><button class="b small" data-go="csave"${off || E.busy ? ' disabled' : ''}>${E.busy ? 'saving…' : 'save'}</button><button class="b2 small" data-go="cedit" data-c="${esc(E.code)}">cancel</button></div></div></div>`;
  }
  function coursesStep() {
    const cs = courses(), by = counts(), L = S.parsed || [];
    const list = cs.length ? `<div class="card">${cs.map((c, i) => `<div class="row"><i class="dot" style="background:${dotCol(c.code, i)}"></i><span style="width:auto" class="grow"><b>${esc(c.code)}</b> ${esc(c.name)}</span><span class="hint">${by[c.code] || 0} assignment${(by[c.code] || 0) === 1 ? '' : 's'}</span><button class="lk" style="font-size:14px;padding:0" data-go="cedit" data-c="${esc(c.code)}">${S.ce && S.ce.code === c.code ? 'cancel' : 'edit'}</button></div>${S.ce && S.ce.code === c.code ? ceditH() : ''}`).join('')}</div>` : '';
    if (L.length) check(L);
    const pick = L.filter(P => P.on && !P.bad), f = flow(), last = f[f.length - 1] === 'courses';
    const manual = S.manual ? `<h2>add a course by hand</h2><div class="card">
        <div class="row"><span>course code</span><input data-sum="code" value="${esc(S.manual.code)}" placeholder="like ch201" autocapitalize="off"></div>
        <div class="row"><span>name</span><input data-sum="name" value="${esc(S.manual.name)}" placeholder="like organic chemistry"></div>
        <div class="row"><span>credit hours</span><input data-sum="credits" value="${esc(S.manual.credits)}" inputmode="decimal"></div>
        <div class="row top"><span>how it’s graded</span><div class="pre">${PRESETS.map(p => `<button data-preset="${p[0]}" class="${S.manual.preset === p[0] ? 'on' : ''}">${p[1]}</button>`).join('')}</div></div></div>
        <p class="hint" style="font-size:14px">you can fine-tune the weights later in settings › courses.</p>${errH()}
        <div class="btns"><button class="b2" data-go="nomanual">cancel</button><span class="grow"></span><button class="b" data-go="addmanual"${S.busy ? ' disabled' : ''}>${S.busy ? 'adding…' : 'add this course'}</button></div>` : '';
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    return `${O.only ? '' : bar() + kick()}<h1>${O.only ? 'add courses' : cs.length ? 'any more courses?' : 'add your courses'}</h1>
      ${cs.length ? '<p>add more the same way, or continue.</p>' : ''}${list}
      ${S.manual ? manual : `${!cs.length && !L.length ? example() : ''}<div class="steps3">
        <div><span class="num">1</span><span style="flex:1;min-width:0"><b>open an ai</b> with the instructions ready.
          <span class="aib"><a class="b" data-go="ai" href="${aiUrl()}" target="_blank" rel="noopener">open chatgpt</a><a class="b2" data-go="ai" data-ai="gemini" href="https://gemini.google.com/app" target="_blank" rel="noopener">open gemini</a><button class="lk" data-go="copy">${S.copied && !S.gem ? 'copied ✓' : 'copy instructions'}</button></span>
          ${S.gem ? `<span class="note" style="display:block">the instructions are copied. in gemini, paste them (${mac ? '⌘V' : 'ctrl+V'}) before attaching.</span>` : ''}</span></div>
        <div><span class="num">2</span><span><b>attach all your syllabi</b> and send.</span></div>
        <div><span class="num">3</span><span style="flex:1;min-width:0"><b>paste its whole answer</b> here.</span></div></div>
      <textarea data-su="answer" aria-label="the ai’s answer" placeholder="paste the ai’s answer">${esc(S.answer || '')}</textarea>
      ${L.length ? `<h2>${L.length === 1 ? 'found 1 course' : 'found ' + L.length + ' courses'}</h2>${L.map(card).join('')}` : ''}
      ${errH()}
      <div class="btns">${L.length ? `<button class="b" data-go="addai"${pick.length && !S.busy ? '' : ' disabled'}>${S.busy ? 'adding…' : pick.length > 1 ? 'add ' + pick.length + ' courses' : pick.length ? (pick[0].merge ? 'add the new assignments' : 'add ' + esc(pick[0].course.code)) : 'add courses'}</button>` : ''}<button class="lk" data-go="manual">no syllabus? add a course by hand</button></div>`}
      <div class="btns" style="margin-top:30px">${O.only ? '<button class="b2" data-go="extras">close</button>' : '<button class="b2" data-go="welcome">back</button>'}<span class="grow"></span>${cs.length ? `<button class="b" data-go="${O.only ? 'extras' : last ? 'finish' : 'extras'}">${O.only ? 'done' : last ? 'finish' : 'continue'}</button>` : ''}</div>
      ${S.show ? '' : ''}`;
  }
  // extras: each one connects right here, and each can be skipped (they're all in settings later)
  const XI = {
    moodle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
    past: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>'
  };
  function xc(ic, col, title, d, act, more) { return `<div class="xc"><span class="ic" style="background:${col}">${XI[ic]}</span><h3>${title}</h3><div class="d">${d}</div><div class="act">${act}</div>${more ? `<div class="more">${more}</div>` : ''}</div>`; }
  // the one extra in setup, on the computer: moodle and canvas through the chrome helper (helper/), with the moodle key
  // steps kept as the way in without chrome. calendar and earlier semesters wait in settings.
  const chromey = () => { const b = (navigator.userAgentData && navigator.userAgentData.brands) || []; return b.some(x => /chromium|chrome/i.test(x.brand)) || (/Chrome\//.test(navigator.userAgent) && !/Firefox|FxiOS/.test(navigator.userAgent)); };
  let hpoll = 0;
  function lmsRow(name, x, busy, url) {
    const ok = x && (x.ok || x.server) && !x.err, need = x && x.err === 'signin';
    const right = ok ? '<span class="ok">✓</span>' : need ? `<a class="b2 small" href="${esc(url)}" target="_blank" rel="noopener">sign in to ${name}</a>` : `<span class="hint">${busy || !x || !x.at ? 'checking…' : x.err ? 'couldn’t check' : '–'}</span>`;
    const what = ok ? (x.server ? 'checked by your sheet' : x.n ? x.n + (x.n === 1 ? ' assignment' : ' assignments') + ' found' : 'connected') : need ? 'sign in once; the helper takes it from there' : '';
    return `<div class="row"><span class="grow" style="width:auto"><b>${name}</b>${what ? ` <span class="hint">${esc(what)}</span>` : ''}</span>${right}</div>`;
  }
  function extras() {
    const md = (O.extras || {}).moodle, H = (O.extras || {}).helper; if (!md) return done();
    const sc = SC(), noMoodle = !sc.moodle;   // unc: canvas only, and only through the helper
    const has = H && H.has(), hs = has ? H.status() : null, mdOn = !noMoodle && md.has(), on = mdOn || !!(hs && ((!noMoodle && hs.moodle && hs.moodle.ok) || (hs.canvas && hs.canvas.ok)));
    if (H && !has) extrasPoll();   // after "load unpacked" the helper marks this page: notice it without a reload
    const keySteps = `<div class="steps3 one">
        <div><span class="num">1</span><span class="grow"><b>open moodle</b> in a new tab.</span><button class="b2 small" data-go="md-launch">open moodle</button></div>
        <div><span class="num">2</span><span class="grow"><b>sign in</b> with your ${esc(SC().login)} if it asks.</span></div>
        <div><span class="num">3</span><span class="grow"><b>right-click “click here if the app does not open”</b>, then copy link address.</span></div>
        <div><span class="num">4</span><span class="grow"><b>paste it here.</b></span></div></div>
      <div class="aib" style="margin:0 0 0 34px"><input data-su="mdkey" value="${esc(S.mdkey || '')}" placeholder="paste the link" autocapitalize="off" spellcheck="false" style="flex:1;min-width:180px"><button class="b" data-go="md-connect"${S.busy || !(S.mdkey || '').trim() ? ' disabled' : ''}>${S.busy ? 'connecting…' : 'connect'}</button></div>
      ${S.mdErr ? `<div class="err" style="margin-left:34px">${esc(S.mdErr)}</div>` : ''}`;
    let body;
    if (noMoodle && (!H || !chromey())) body = `<p>canvas comes in through the assignments helper, which works in chrome (or edge, brave or arc) on a computer. you can add it any time from settings › integrations.</p>`;
    else if (S.mdManual || !H) body = (mdOn ? `<div class="card"><div class="row"><span class="grow" style="width:auto"><b>moodle connected</b></span><span class="ok">✓</span></div></div>` : keySteps) + (H ? `<p class="hint" style="margin-top:14px"><button class="lk" data-go="hx-back">use the chrome helper instead</button></p>` : '');
    else if (has) body = `<div class="card">${noMoodle ? '' : lmsRow('moodle', hs && hs.moodle, hs && hs.busy, (hs && hs.moodleUrl) || '')}${lmsRow('canvas', hs && hs.canvas, hs && hs.busy, (hs && hs.canvasUrl) || '')}</div>
      <p class="hint" style="margin-top:10px">the helper checks every hour while chrome is open. a course with nothing on ${noMoodle ? 'canvas' : 'moodle or canvas'} just stays empty.</p>`;
    else if (!chromey()) body = `<p>the helper works in chrome (and edge, brave or arc). in this browser, connect moodle with a key instead; canvas needs the helper.</p>${keySteps}`;
    else if (HELPER_STORE) body = `<div class="steps3 one"><div><span class="num">1</span><span class="grow"><b>add the helper</b> from the chrome web store.</span><a class="b small" href="${esc(HELPER_STORE)}" target="_blank" rel="noopener">add to chrome</a></div>
        <div><span class="num">2</span><span class="grow"><b>come back here.</b> this page notices it by itself.</span></div></div>`;
    else body = `<div class="steps3 one">
        <div><span class="num">1</span><span class="grow"><b>download the helper</b>, then open the file so it unzips into a folder.</span><a class="b2 small" href="${esc(HELPER_ZIP)}" download>download</a></div>
        <div><span class="num">2</span><span class="grow"><b>open chrome’s extensions page:</b> paste <b>chrome://extensions</b> into a new tab.</span><button class="b2 small" data-go="hx-copy">${S.hxCopied ? 'copied' : 'copy address'}</button></div>
        <div><span class="num">3</span><span class="grow"><b>turn on developer mode</b>, top right.</span></div>
        <div><span class="num">4</span><span class="grow"><b>click load unpacked</b> and choose the <b>assignments-helper</b> folder.</span></div></div>
      <p class="hint" style="margin:12px 0 0 34px">come back to this tab afterwards; it notices the helper by itself. (it only reads your integrations, and never changes them.)</p>
      <img class="hxgif" src="${noMoodle ? 'helper-steps-unc.gif' : 'helper-steps.gif'}" alt="the four steps: download and unzip the helper, open chrome://extensions, turn on developer mode, load unpacked and choose the assignments-helper folder" loading="lazy">`;
    return `${bar()}${kick()}<h1>integrations</h1>
      <p>${has ? 'the helper is in. it’s reading your integrations with the sign-ins you already have.' : 'add the assignments helper to chrome, and assignments, scores and announcements from your integrations come in by themselves.'}</p>
      ${body}
      ${H && !S.mdManual && !has && !noMoodle ? `<p class="hint" style="margin-top:14px"><button class="lk" data-go="hx-manual">no chrome? connect moodle with a key instead</button></p>` : ''}
      <div class="btns" style="margin-top:30px"><button class="b2" data-go="courses">back</button><span class="grow"></span>${on ? '' : '<button class="lk" data-go="finish">skip for now</button>'}<button class="b" data-go="finish"${on ? '' : ' style="display:none"'}>finish</button></div>`;
  }
  function extrasPoll() { clearTimeout(hpoll); hpoll = setTimeout(() => { const H = (O.extras || {}).helper; if (S.step !== 'extras' || !el) return; if (H && H.has()) draw(); else extrasPoll(); }, 1500); }
  function done() {
    const cs = courses(), by = counts(), n = (D().assignments || []).length, tour = !!O.tour;
    return `<div class="kick">all set</div><h1>you’re ready${S.name ? ', ' + esc(S.name) : ''}.</h1>
      <p>${cs.length} course${cs.length === 1 ? '' : 's'} and ${n} assignment${n === 1 ? '' : 's'} are in.</p>
      <div class="card">${cs.map((c, i) => `<div class="row"><i class="dot" style="background:${dotCol(c.code, i)}"></i><span style="width:auto" class="grow"><b>${esc(c.code)}</b> ${esc(c.name)}</span><span class="hint">${by[c.code] || 0} assignment${(by[c.code] || 0) === 1 ? '' : 's'}</span></div>`).join('')}</div>
      <p style="margin-top:18px">${tour ? 'next, a one-minute tour of the app. it ends with putting it on your phone.' : O.phone ? 'your week is on the dashboard. on your computer, open the same link and sign in with the same google account: it’s all there.' : 'your week is on the dashboard; the sheet lists everything; grades update as you go.'}</p>
      <div class="btns">${tour ? '<button class="b" data-go="tour">take the tour</button><button class="lk" data-go="close">skip to my dashboard</button>' : '<button class="b" data-go="close">open my dashboard</button>'}</div>`;
  }
  function draw() {
    if (!el) return;
    const v = { welcome, semester, courses: coursesStep, extras, done }[S.step] || welcome;
    const a = document.activeElement, keep = a && el.contains(a) && (a.dataset.su || a.dataset.sut || a.dataset.sum || a.dataset.pe || a.dataset.ce) ? { k: a.dataset.su ? 'su' : a.dataset.sut ? 'sut' : a.dataset.sum ? 'sum' : a.dataset.pe ? 'pe' : 'ce', v: a.dataset.su || a.dataset.sut || a.dataset.sum || a.dataset.pe || a.dataset.ce, p: a.selectionStart } : null;
    el.innerHTML = `<div class="w">${v()}</div>`;
    if (keep) { const x = el.querySelector(`[data-${keep.k}="${keep.v}"]`); if (x) { x.focus(); try { x.setSelectionRange(keep.p, keep.p); } catch (e) {} } }
  }
  async function act(k, t) {
    const post = O.post;
    if (k === 'dates') { S.dates = true; return draw(); }
    if (k === 'name' || k === 'term') { const n = String(S.name || '').trim().toLowerCase(); if (!n) { S.err = 'add what we should call you'; return draw(); } S.name = n; post({ action: 'name_set', name: n }).catch(() => {});
      if (term()) return go('courses');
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
    if (k === 'noex') { S.noex = true; try { localStorage.setItem('wheel-su-noex', '1'); } catch (e) {} return draw(); }
    if (k === 'cedit') { const code = t.dataset.c; if (S.ce && S.ce.code === code) { S.ce = null; return draw(); }
      const x = (D().setup || []).find(y => y.code === code); if (!x) return;
      S.ce = { code, name: (x.cfg && x.cfg.name) || '', credits: x.cfg && x.cfg.credits != null ? x.cfg.credits : '', head: Object.assign({}, x.head || { 'grade by': 'weights' }), cats: (x.cats || []).map(c => Object.assign({}, c)) }; return draw(); }
    if (k === 'csave') { const E = S.ce; if (!E) return; E.busy = true; E.err = ''; draw();
      try { const j = await post({ action: 'course_save', code: E.code, cfg: { name: E.name.trim().toLowerCase(), credits: E.credits }, head: E.head, cats: E.cats });
        if (j && j.ok === false) throw new Error(j.error || 'not saved'); await O.reload(); S.ce = null; draw(); }
      catch (e) { E.busy = false; E.err = 'couldn’t save: ' + (e.message || e); draw(); } return; }
    if (k === 'pedit') { const P = (S.parsed || [])[+t.dataset.i]; if (P) { P.edit = !P.edit; draw(); } return; }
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
    if (k === 'finish') { S.done = true; save(); close(); return O.onDone && O.onDone({ tour: !!O.tour }); }
    if (k === 'close' || k === 'tour') { close(); return O.onDone && O.onDone({ tour: k === 'tour' }); }
    const X = O.extras || {};
    if (k === 'md-open') { S.mdOpen = true; return draw(); }
    if (k === 'hx-manual') { S.mdManual = true; return draw(); }
    if (k === 'hx-back') { S.mdManual = false; return draw(); }
    if (k === 'hx-copy') { try { await navigator.clipboard.writeText('chrome://extensions'); } catch (e) {} S.hxCopied = true; return draw(); }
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
    const H = O.extras && O.extras.helper; if (H && H.on && !H._setup) { H._setup = 1; H.on(() => { if (el && S.step === 'extras' && document.activeElement && document.activeElement.dataset.su !== 'mdkey') draw(); }); }
    if (opts.only) S = null;
    S = S || { step: saved.step && STEPS.includes(saved.step) ? saved.step : 'welcome', done: !!saved.done, name: null, answer: '', parsed: null, busy: false, err: '' };
    try { S.noex = S.noex || localStorage.getItem('wheel-su-noex') === '1'; } catch (e) {}
    if (opts.only) S.step = opts.only;
    if (S.step === 'semester' || (!term() && S.step !== 'welcome')) S.step = 'welcome';
    if (S.step === 'extras' && !(opts.extras && opts.extras.moodle) && !opts.only) S.step = 'done';
    if (el) return draw();
    el = document.createElement('div'); el.id = 'su'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'set up your semester'); document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
    el.addEventListener('click', e => { const b = e.target.closest('[data-go],[data-preset]'); if (!b || b.disabled) return; if (b.dataset.preset) { S.manual.preset = b.dataset.preset; return draw(); } if (b.tagName !== 'A') e.preventDefault(); act(b.dataset.go, b); });
    el.addEventListener('input', e => { const t = e.target;
      if (t.dataset.su === 'name') S.name = t.value;
      else if (t.dataset.su === 'mdkey') { const was = !!(S.mdkey || '').trim(); S.mdkey = t.value; if (was !== !!t.value.trim()) draw(); }
      else if (t.dataset.su === 'answer') { S.answer = t.value; S.parsed = t.value.trim() ? Import.parseSyllabi(t.value, term()) : null; clearTimeout(S.tm); S.tm = setTimeout(draw, 350); }
      else if (t.dataset.sut) { const T = S.term; T[t.dataset.sut] = t.value;
        if (t.dataset.sut === 'name') { const k = TERMS()[t.value.trim().toLowerCase()]; if (k && (T.pre || (!T.start && !T.ldoc))) { Object.assign(T, k); T.pre = true; clearTimeout(S.tm); S.tm = setTimeout(draw, 300); } }
        else T.pre = false; }
      else if (t.dataset.sum) S.manual[t.dataset.sum] = t.value;
      else if (t.dataset.ce && S.ce) { const f = t.dataset.ce, v = t.value; if (f === 'name') S.ce.name = v; else if (f === 'credits') S.ce.credits = v.trim() === '' ? '' : Number(v);
        else if (f[0] === 'w') { const x = S.ce.cats[+f.slice(1)]; if (x) x.weight = v.trim() === '' ? '' : Number(v); } clearTimeout(S.tm); S.tm = setTimeout(draw, 250); }
      else if (t.dataset.pe) { const [i, f] = t.dataset.pe.split(':'), P = (S.parsed || [])[+i]; if (!P) return; const c = P.course = P.course || {}, v = t.value;
        if (f === 'code') { c.raw = v; c.code = Import.codeFix(v) || v.trim().toLowerCase(); P.items.forEach(x => x.c = c.code); }
        else if (f === 'name') c.name = v.trim().toLowerCase(); else if (f === 'credits') c.credits = v.trim() === '' ? '' : Number(v);
        else if (f[0] === 'w') { const x = P.cats[+f.slice(1)]; if (x) x.weight = v.trim() === '' ? '' : Number(v); }
        Import.validate(P); clearTimeout(S.tm); S.tm = setTimeout(draw, 250); } });
    el.addEventListener('change', e => { const t = e.target; if (t.dataset.pon != null && S.parsed) { const P = S.parsed[+t.dataset.pon]; if (P) { P.on = t.checked; draw(); } } });
    el.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return; e.preventDefault();
      const b = e.target.dataset.su === 'mdkey' ? el.querySelector('[data-go=md-connect]:not([disabled])') : e.target.dataset.pe ? null : [...el.querySelectorAll('.btns .b:not([disabled])')].find(x => x.offsetParent); if (b) b.click(); });
    draw();
  }
  // a new account (no semester, or no courses yet) that hasn't finished the walkthrough
  // (or one that left partway, e.g. to let google connect the calendar: it comes back to the same step)
  const needed = d => { const g = ls.get(); return !g.done && !!d && (d.needsTerm || !(d.setup || []).length || (!!g.step && g.step !== 'welcome')); };
  root.Setup = { open, close, needed, isOpen: () => !!el, reset: () => { ls.set({}); S = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
