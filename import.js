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
  root.Import = { parse, parseDate, prompt, yearFix };
})(typeof window !== 'undefined' ? window : globalThis);
