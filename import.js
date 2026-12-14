// Importing a list of assignments, shared by both apps: a pasted schedule, a table copied from a sheet, or the
// code block an AI chat writes from a syllabus using Import.prompt(). One item per line; each needs a due date.
// Lines may be tab- or |-separated cells (course · name · type · due · out of, in any order) or plain text with a date in it.
(function (root) {
  const MN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const pad = n => String(n).padStart(2, '0');
  const ymdOf = (y, m, d) => { const dt = new Date(y, m - 1, d); return dt.getMonth() === m - 1 && dt.getDate() === d ? y + '-' + pad(m) + '-' + pad(d) : null; };
  // "2027-01-15", "1/15", "1/15/27", "jan 15", "January 15, 2027", "mon 1/15" → yyyy-mm-dd (no year: this year)
  function parseDate(s) {
    s = String(s || '').toLowerCase().replace(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?/g, '').trim(); if (!s) return null;
    let m, y = new Date().getFullYear();
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return ymdOf(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/))) { if (m[3]) { y = +m[3]; if (y < 100) y += 2000; } return ymdOf(y, +m[1], +m[2]); }
    if ((m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{2,4}))?$/)) && MN.includes(m[1])) { if (m[3]) { y = +m[3]; if (y < 100) y += 2000; } return ymdOf(y, MN.indexOf(m[1]) + 1, +m[2]); }
    return null;
  }
  const TYPE_WORDS = [[/\bfinal\b/, 'FI'], [/\b(mid ?term|exam|test)\b/, 'EX'], [/\bquiz/, 'QZ'], [/\blab\b/, 'LB'], [/\b(hw|homework|problem set|pset)\b/, 'HW'], [/\b(essay|paper)\b/, 'ES'], [/\bproject\b/, 'PJ'], [/\b(reading|read)\b/, 'RD'], [/\bpresentation\b/, 'PR']];
  const BASE_TYPES = ['HW', 'QZ', 'EX', 'FI', 'LB', 'PJ', 'ES', 'RD', 'PR'];
  // a date without a year that falls outside the semester is moved a year either way to land inside it
  function yearFix(d, term) {
    if (!d || !term || !term.start) return d;
    const t = s => { const p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); }, s0 = t(term.start), e0 = term.ldoc ? t(term.ldoc) : s0 + 150 * 864e5, x = t(d), lo = s0 - 30 * 864e5, hi = e0 + 45 * 864e5;
    if (x >= lo && x <= hi) return d;
    for (const k of [-1, 1]) { const z = new Date(x); z.setFullYear(z.getFullYear() + k); if (z.getTime() >= lo && z.getTime() <= hi) return z.getFullYear() + '-' + pad(z.getMonth() + 1) + '-' + pad(z.getDate()); }
    return d;
  }
  const DT = /\b(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?\s+)?(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/\-.]\d{1,2}(?:[\/\-.]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?)\b/i;
  const HEAD = /^(course|class|name|assignment|item|title|type|kind|due|due date|date|out of|points|pts|max)$/i;
  // opts: { codes: ['ch201', …], types: { ch201: ['HW', 'EX'] }, term: { start, ldoc } } → [{ on, due, name, type, c, out }]
  function parse(text, opts) {
    opts = opts || {}; const codes = (opts.codes || []).map(c => String(c).toLowerCase()), known = new Set(BASE_TYPES);
    Object.values(opts.types || {}).forEach(l => (l || []).forEach(t => t && known.add(String(t).toUpperCase())));
    const codeOf = s => { const k = String(s).toLowerCase().replace(/[\s_-]+/g, ''); return codes.includes(k) ? k : ''; };
    const out = [];
    String(text || '').split(/\r?\n/).forEach(line => {
      if (/^\s*```/.test(line) || /^\s*\|?\s*:?-{2,}/.test(line)) return;   // code fences, table rule lines
      const raw = line.includes('\t') ? line.split('\t') : line.includes('|') ? line.split('|') : [line];
      const cells = raw.map(x => x.trim()).filter(Boolean); if (!cells.length) return;
      if (cells.length > 1 && cells.every(c => HEAD.test(c))) return;   // a header row
      let due = null, c = '', type = '', outOf = null; const rest = [];
      if (cells.length > 1) cells.forEach(x => {
        const d = !due && parseDate(x);
        if (d) due = d;
        else if (!c && codeOf(x)) c = codeOf(x);
        else if (!type && known.has(x.toUpperCase()) && /^[a-z]{1,4}\d?$/i.test(x)) type = x.toUpperCase();
        else if (outOf == null && /^\d+(\.\d+)?$/.test(x)) outOf = Number(x);
        else rest.push(x);
      });
      else { const m = DT.exec(line); if (m) { due = parseDate(m[1]); rest.push(line.slice(0, m.index) + ' ' + line.slice(m.index + m[0].length)); } }
      if (!due) return;
      let name = rest.join(' ').replace(/\b(sun|mon|tue|wed|thu|fri|sat)(day)?\b\.?,?/gi, '').replace(/^[\s\-–—:|•*·,.]+|[\s\-–—:|•*·,]+$/g, '').replace(/\s{2,}/g, ' ').trim();
      if (!c && cells.length === 1) { const w = name.match(/^([a-z]{1,4}\s?\d{3})\b/i); if (w && codeOf(w[1])) { c = codeOf(w[1]); name = name.slice(w[0].length).replace(/^[\s\-–—:|·,]+/, ''); } }
      if (!name) return;
      if (!type) type = (TYPE_WORDS.find(([re]) => re.test(name.toLowerCase())) || [])[1] || '';
      out.push({ on: true, due: yearFix(due, opts.term), name, type, c, out: outOf });
    });
    return out;
  }
  // what to paste into Gemini or ChatGPT along with a syllabus; courses: [{ code, name, types: [[type, what]] }]
  function prompt(courses, term) {
    const list = (courses || []).map(c => '- ' + c.code + (c.name ? ' (' + c.name + ')' : '') + (c.types && c.types.length ? ': ' + c.types.map(([t, w]) => t + (w ? ' = ' + w : '')).join(', ') : '')).join('\n');
    return [
      'I’m adding my semester to a planner app. Read the syllabus I’ve attached and list every graded item that has a due date: homework, quizzes, exams, projects, papers, labs and so on.',
      '',
      'Reply with only a code block, one line per item, in exactly this format (no header row):',
      'course | name | type | due | out of',
      '',
      'course: the code from this list that matches the syllabus:',
      list || '- (my course code, like ch201)',
      'type: one of the codes listed for that course; leave it blank if none fits.',
      'due: the due date as YYYY-MM-DD.' + (term && term.start ? ' My semester runs ' + term.start + (term.ldoc ? ' to ' + term.ldoc : '') + ', so use those years.' : ''),
      'out of: the points it’s worth if the syllabus says; otherwise leave it blank.',
      '',
      'List repeating items (like weekly quizzes) once per date. Skip anything without a date. No notes or explanations.'
    ].join('\n');
  }
  // ---------- course codes: "PHI 325", "phi325-001", "PHI/REL 325", "CH-101" → phi325 / ch101 ----------
  const CODE_OK = /^[a-z]{1,8}\d{2,4}[a-z]{0,2}$/;
  function codeFix(raw) {
    let s = String(raw || '').toLowerCase().trim().replace(/[`*]/g, '');
    s = s.replace(/^([a-z]+)\s*\/\s*[a-z]+/, '$1');                 // cross-listed: keep the first subject
    s = s.replace(/^([a-z]+[\s-]*\d{2,4}[a-z]{0,2})[\s.\-_]+(sec(tion)?\s*)?\d{3}$/, '$1');   // a section number after the course number
    return s.replace(/[^a-z0-9]/g, '');
  }
  const codeOk = c => CODE_OK.test(String(c || ''));
  // a short everyday name from the official one: "introduction to general chemistry i" → "general chemistry"
  function nickOf(full) {
    const w = String(full || '').toLowerCase().replace(/[^a-z0-9&' ]+/g, ' ').replace(/^(an?\s+)?(intro(duction)?\s+(to\s+)?|principles\s+of\s+|fundamentals\s+of\s+|survey\s+of\s+|topics\s+in\s+)/, '').split(/\s+/).filter(Boolean)
      .filter(x => !/^(i{1,3}|iv|v)$/.test(x));
    return (/^(and|of|the|for|in|&|to|with)$/.test(w[1] || '') ? w.slice(0, 1) : w.slice(0, 2)).join(' ');
  }
  // ---------- a whole course from one syllabus: what to ask an ai, and reading its answer ----------
  // many: every syllabus attached to one message → one block per course, each starting with its own course line
  function syllabusPrompt(term, taken, many) {
    return [
      many ? 'I’m setting up a planner app for this semester. Read every syllabus I’ve attached (one per course) and describe each course in exactly the format below, one block per course, each block starting with its own course line. Put all the blocks in a single code block: no notes, no explanations.'
        : 'I’m setting up a planner app for this semester. Read the syllabus I’ve attached and describe the course in exactly the format below. Reply with only a code block: no notes, no explanations.',
      '',
      'course | <code: subject letters + number, lowercase, no space, no section, like ch201> | <the official course title, lowercase> | <a nickname of 1–2 words> | <credit hours>',
      '(nickname: what a student would call it. If none of my other courses shares this subject, the subject alone is best, like "chemistry"; otherwise add what tells them apart, like "organic chem")',
      'grade by | weights        (or "grade by | points" if the final grade is total points earned out of total possible)',
      'category | <name, like exams> | <2–3 letter type code, like EX> | <percent of the final grade, or total points if graded by points> | drop <how many lowest are dropped, or leave blank>',
      '(one category line for every graded part of the course; the percents should add up to 100; every category gets its own type code, never one shared with another category)',
      '(attendance: if the syllabus grades attendance by counting absences, give attendance its own category, and its last column is: attendance, <F> free, <P> per absence. F = absences allowed with no penalty. P = how much of the ATTENDANCE grade each absence after those takes away, as a percent of that category: "each absence after 3 lowers your attendance grade by 20%" → attendance, 3 free, 20 per absence; "you lose 1 point of a 5-point attendance grade per absence" → 20 per absence. If instead each absence takes points off the FINAL course grade, convert it: P = (final-grade points per absence ÷ the category’s percent) × 100. Read these numbers from the syllabus: never reuse the example’s.)',
      'item | <assignment name> | <its category’s type code> | <due date as YYYY-MM-DD, or none> | <points it’s out of, if known>',
      '(one item line for every graded assignment, quiz, exam, project or paper; list repeating ones once per date, numbered, like Homework 1, Homework 2. If the syllabus gives no date, write none.)',
      '(a category with no separate assignments, like participation, gets one item named after it with the date none; an attendance category needs no items)',
      '',
      term && term.start ? 'My semester runs ' + term.start + (term.ldoc ? ' to ' + term.ldoc : '') + ', so use those years.' : '',
      taken && taken.length ? 'Courses I’ve already added (use a different code): ' + taken.join(', ') + '.' : '',
      '',
      'Example (made-up numbers, only to show the format):',
      'course | ch201 | organic chemistry i | organic chem | 4',
      'grade by | weights',
      'category | exams | EX | 40 | drop 1',
      'category | problem sets | HW | 20 |',
      'category | final exam | FI | 25 |',
      'category | participation | PA | 5 |',
      'category | attendance | AT | 10 | attendance, 2 free, 25 per absence',
      'item | Problem Set 1 | HW | 2027-01-15 | 20',
      'item | Exam 1 | EX | 2027-02-10 | 100',
      'item | Final Exam | FI | none | 100',
      'item | Participation | PA | none |'
    ].filter(x => x !== '').join('\n').replace('Example (', '\nExample (');
  }
  // → { course: { code, name, credits }, head, cats: [{ name, type, weight, items, combine, drop }], items: [rows like parse()], problems: [] }
  function parseSyllabus(text, term) {
    const out = { course: null, head: { 'grade by': 'weights' }, cats: [], items: [], problems: [] };
    const cells = l => l.split('|').map(x => x.trim());
    String(text || '').split(/\r?\n/).forEach(line => {
      const l = line.trim().replace(/^[`*\-•]+\s*/, ''); if (!l.includes('|')) return;
      const c = cells(l), k = c[0].toLowerCase();
      if (k === 'course') { const num = v => v === '' || v == null || isNaN(Number(v)) ? '' : Number(v), raw = String(c[1] || ''), full = String(c[2] || '').toLowerCase().trim();
        const old = c.length <= 4 || (num(c[3]) !== '' && (c[4] == null || c[4] === ''));   // old 4-column answers: course | code | name | credits
        const nick = old ? nickOf(full) : String(c[3] || '').toLowerCase().trim() || nickOf(full);
        out.course = { code: codeFix(raw), raw: raw.trim(), name: nick || full, full: full !== nick ? full : '', credits: old ? num(c[3]) : num(c[4]) }; }
      else if (k === 'grade by') { if (/points/i.test(c[1] || '')) out.head = { 'grade by': 'points', 'entered as': 'points' }; }
      else if (k === 'category') { const w = parseFloat(String(c[3] || '').replace('%', '')), last = String(c[4] || ''), name = String(c[1] || '').toLowerCase();
        const cat = { name, type: String(c[2] || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), weight: isNaN(w) ? '' : w, items: '', drop: '', combine: 'average' };
        if (/attend/i.test(last) || (/^attendance$/.test(name) && !/drop/i.test(last))) {   // graded from the attendance tab
          const fr = /(\d+)\s*free/i.exec(last), per = /(\d+(?:\.\d+)?)\s*(?:points?\s*)?(?:off\s*)?per/i.exec(last);
          cat.combine = 'attendance'; cat.other = 'free absences: ' + (fr ? fr[1] : 0) + '; per absence: ' + (per ? per[1] : 0); cat.att = { free: fr ? +fr[1] : 0, per: per ? +per[1] : 0 };
        } else { const d = /(\d+)/.exec(last); cat.drop = d ? Number(d[1]) : ''; }
        out.cats.push(cat); }
      else if (k === 'item') { if (!c[1]) return; const due = parseDate(c[3]), o = parseFloat(c[4]), end = term && (term.exams || term.ldoc);
        if (!due && !end) return;
        out.items.push({ on: true, name: c[1], type: String(c[2] || '').toUpperCase(), due: due ? yearFix(due, term) : end, nodate: !due, c: out.course ? out.course.code : '', out: isNaN(o) ? null : o }); }
    });
    if (out.head['grade by'] === 'points') out.cats.forEach(x => x.combine = 'points');
    if (out.course) out.items.forEach(i => i.c = out.course.code);
    // safety nets for what the ais actually do (tested 12/13 with five syllabi):
    // 1. two categories given the same type code (gemini: PR for a project, a proposal and a presentation) → each gets its own,
    //    and each item goes to the category its name matches best
    const words = s => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2), seenT = {};
    out.cats.forEach(c => { if (!c.type || c.combine === 'attendance') return; const t = c.type; if (seenT[t]) { let n = 2; while (out.cats.some(x => x.type === t + n)) n++; c.type = (t + n).slice(0, 6); c.was = t; } else seenT[t] = 1; });
    if (out.cats.some(c => c.was)) out.items.forEach(i => { const same = out.cats.filter(c => c.type === i.type || c.was === i.type); if (same.length < 2) return;
      const iw = words(i.name), score = c => words(c.name).filter(w => iw.some(x => x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5)))).length;
      const best = same.slice().sort((a, b) => score(b) - score(a))[0]; i.type = best.type; });
    out.cats.forEach(c => { delete c.was; });
    // 2. repeating items all with one name (chatgpt: 28 × "WebAssign Homework") → numbered, so none is mistaken for a duplicate
    const byName = {}; out.items.forEach(i => { const k = i.name.trim().toLowerCase(); (byName[k] = byName[k] || []).push(i); });
    Object.values(byName).forEach(g => { if (g.length > 1) g.sort((a, b) => String(a.due).localeCompare(String(b.due))).forEach((i, n) => { i.name = i.name.trim() + ' ' + (n + 1); }); });
    validate(out);
    out.items.forEach(i => { if (i.type && !out.cats.some(x => x.type === i.type)) i.type = ''; });
    return out;
  }
  // the checks on one read course; run again after the walkthrough's card edits
  function validate(out) {
    const P = out.problems = [];
    if (!out.course || !out.course.code) P.push('no “course |” line: paste the whole answer');
    else if (!codeOk(out.course.code)) P.push('the course code “' + (out.course.raw || out.course.code) + '” should be the subject letters, then the number, like ch201');
    if (out.course && !out.course.name) P.push('the course has no name');
    if (!out.cats.length) P.push('no grading categories');
    const types = new Set(); out.cats.forEach(x => { if (!x.type) P.push('a category has no type code'); else if (types.has(x.type)) P.push('two categories share the type ' + x.type); types.add(x.type); });
    if (out.head['grade by'] === 'weights' && out.cats.length) { const sum = out.cats.reduce((a, x) => a + (Number(x.weight) || 0), 0); if (Math.abs(sum - 100) > 0.5) P.push('the weights add up to ' + Math.round(sum * 10) / 10 + ', not 100'); }
    return out;
  }
  // an answer with several courses: split before each "course |" line and read each block on its own
  function parseSyllabi(text, term) {
    const lines = String(text || '').split(/\r?\n/), blocks = []; let cur = null;
    lines.forEach(line => { const l = line.trim().replace(/^[`*\-•]+\s*/, '');
      if (/^course\s*\|/i.test(l)) { cur = []; blocks.push(cur); }
      if (cur) cur.push(line); else if (l.includes('|')) { cur = []; blocks.push(cur); cur.push(line); } });
    return blocks.map(b => parseSyllabus(b.join('\n'), term)).filter(P => P.course || P.cats.length || P.items.length);
  }
  // ---------- guard rails: the same assignment twice ----------
  // names compare without case, spaces, punctuation or a leading "the"; "Problem Set 1" = "problem set #1" = "PS1"? no: only formatting differs
  const norm = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[#.:,;'"’()\[\]\-–—_/\\]+/g, ' ').trim().replace(/(\d)\s+(?=\d)/g, '$1~').replace(/\s+/g, '').replace(/^0+(\d)/, '$1');   // "ch. 1–2" ≠ "ch. 12"
  const key = (code, name) => String(code || '').toLowerCase() + '|' + norm(name);
  // rows: [{ name, c (course), due, on }] (c may be blank: then fallbackCode); existing: the app's assignments [{ n, c, t }]
  // marks rows that are already on the sheet, or listed twice, with dup: '…' and on: false. Returns how many it marked.
  function dedupe(rows, existing, fallbackCode) {
    const have = new Set((existing || []).map(a => key(a.c, a.n))), seen = new Set(); let n = 0;
    (rows || []).forEach(r => { const k = key(r.c || fallbackCode, r.name); delete r.dup;
      if (have.has(k)) { r.dup = 'already on the sheet'; } else if (seen.has(k)) { r.dup = 'listed twice'; }
      if (r.dup) { if (r.on !== false) n++; r.on = false; } seen.add(k); });
    return n;
  }
  // ---------- earlier semesters from an nc state unofficial transcript (mypack › academic records › view unofficial transcript) ----------
  // Paste the whole pdf (select all, copy). Each term: "2025 Fall Term", course lines "CH 221 Org Chem I 3.000 3.000 A 12.000",
  // then "Term GPA: 4.000 Term Totals: …"; the end: "Cum GPA: 4.000 Cum Totals: attempted earned gpa-hours points".
  const GPV = { 'A+': 4.333, A: 4, 'A-': 3.667, 'B+': 3.333, B: 3, 'B-': 2.667, 'C+': 2.333, C: 2, 'C-': 1.667, 'D+': 1.333, D: 1, 'D-': 0.667, F: 0 };
  function transcript(text) {
    const out = { terms: [], cum: null, problems: [] }; let cur = null, section = '';
    const termOf = (y, s) => { const k = /^sp/i.test(s) ? 'S' : /^su/i.test(s) ? 'SU' : /^f/i.test(s) ? 'F' : 'W';
      const start = k === 'S' ? y + '-01-10' : k === 'SU' ? y + '-05-20' : k === 'F' ? y + '-08-15' : y + '-01-02';
      return { name: s.toLowerCase().replace(/\s+term$/, '') + ' ' + y, key: k + String(y).slice(2), start, rows: [], stated: null }; };
    String(text || '').replace(/\r/g, '').split('\n').forEach(raw => {
      const line = raw.replace(/\s+/g, ' ').trim(); if (!line) return;
      if (/transfer credit|test credits/i.test(line)) section = 'credit';
      if (/beginning of undergraduate record|beginning of graduate record/i.test(line)) section = '';
      const th = /\b(\d{4}) (Spring|Summer(?: I{1,2}| 1| 2)?|Fall|Winter) Term\b/i.exec(line);
      if (th && !/^(course|transfer)/i.test(line)) {
        if (section === 'credit' && /test credits/i.test(line)) { cur = null; return; }
        const t = termOf(+th[1], th[2]); cur = out.terms.find(x => x.key === t.key) || (out.terms.push(t), t); return; }
      const cg = /Cum GPA:?\s*(\d\.\d{3}).*?Cum Totals:?\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i.exec(line);
      if (cg) { out.cum = { gpa: +cg[1], hours: +cg[4], points: +cg[5] }; return; }
      const tg = /Term GPA:?\s*(\d\.\d{3})/i.exec(line); if (tg && cur) { cur.stated = +tg[1]; return; }
      const m = /^([A-Z]{1,4})\s?(\d{3}[A-Z]?)\s+(.*?)\s+(\d+\.\d{3})\s+(\d+\.\d{3})\s+([A-Z]{1,2}[+-]?)\s+(\d+\.\d{3})\b/.exec(line);
      if (!m || !cur || section === 'credit') return;
      const letter = m[6].toUpperCase(), hours = +m[4], points = +m[7];
      if (!(letter in GPV) || !(hours > 0)) return;   // s/u, cr, in-progress and withdrawals don't count toward gpa
      cur.rows.push({ code: m[1] + ' ' + m[2], name: m[3].toLowerCase(), hours, letter, points, gp: Math.round(points / hours * 1000) / 1000 });
    });
    out.terms = out.terms.filter(t => t.rows.length).sort((a, b) => a.start.localeCompare(b.start));
    out.terms.forEach(t => { const h = t.rows.reduce((s, r) => s + r.hours, 0), p = t.rows.reduce((s, r) => s + r.points, 0); t.hours = h; t.points = p;
      t.unw = h ? t.rows.reduce((s, r) => s + Math.min(r.gp, 4) * r.hours, 0) / h : null;
      if (t.stated != null && t.unw != null && Math.abs(Math.min(4, p / h) - t.stated) > .006 && Math.abs(t.unw - t.stated) > .006) out.problems.push(t.name + ': the courses add up to ' + (p / h).toFixed(3) + ' but the transcript says ' + t.stated.toFixed(3)); });
    if (!out.terms.length) out.problems.push('no semesters found. copy the whole transcript (select all, then copy) and paste it again, or use the totals instead');
    if (out.cum && out.terms.length) { const h = out.terms.reduce((s, t) => s + t.hours, 0); if (Math.abs(h - out.cum.hours) > .01) out.problems.push('the semesters found have ' + h + ' gpa hours; the transcript’s total is ' + out.cum.hours + '. some lines may not have copied; check each semester, or use the totals'); }
    return out;
  }
  root.Import = { transcript, parse, parseDate, prompt, yearFix, syllabusPrompt, parseSyllabus, parseSyllabi, validate, dedupe, codeFix, codeOk, nickOf, sameName: (a, b) => norm(a) === norm(b) };
})(typeof window !== 'undefined' ? window : globalThis);
