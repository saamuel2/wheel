// The demo semester both apps show at /wheel/?demo=1 (and on any host but github.io): one fixed, made-up data set,
// shaped like the backend's reply, so desktop and phone always show the same grades. Dates move with today.
// Needs engine.js (Engine.STD_CUTOFFS) loaded first.
(function (root) {
  const D0 = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const today = () => D0(Date.now());
  const ymd = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const weekStart = ms => { const d = new Date(D0(ms)); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
  const addDays = (ms, n) => { const d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); };
  root.DemoData = function () {
  const T = today(), sem0 = addDays(weekStart(T), -11 * 7), end = addDays(weekStart(T), 6 * 7);
  const C = [['ch201', 'organic chem', 4], ['ma241', 'calculus iii', 4], ['bio183', 'intro bio', 3], ['eng210', 'tech writing', 3], ['mus101', 'music theory', 1], ['ch222', 'organic lab', 1]];
  const colors = { ch201: '#b2e2b6', ma241: '#9ed2f6', bio183: '#91e3d6', eng210: '#fbe0a3', mus101: '#c2c7f8', ch222: '#e4b39b' };
  let seed = 7, seed2 = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, lab = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647;
  const A = []; let r = 3;
  const add = (c, y, n, t, o, pg) => { const d = t < addDays(T, -2) || (t < T && rnd() < .7); A.push({ r: r++, n, c, y, t, d, g: d && pg != null && t < addDays(T, -3) ? pg : '', o }); };
  for (let w = 0; w < 17; w++) {
    const ws = addDays(sem0, w * 7);
    add('ch201', 'HW', 'Problem Set ' + (w + 1), addDays(ws, 2), 20, Math.round((15 + rnd() * 5) * 2) / 2);
    add('ma241', 'HW', 'WebAssign ' + (w + 1), addDays(ws, 4), null, Math.round(80 + rnd() * 20));
    if (w % 2 === 0) add('bio183', 'QZ', 'Quiz ' + (w / 2 + 1), addDays(ws, 3), 10, Math.round(6 + rnd() * 4));
    if (w % 3 === 1) add('eng210', 'ES', 'Draft ' + ((w - 1) / 3 + 1), addDays(ws, 5), null, Math.round(85 + rnd() * 13));
    add('mus101', 'PA', 'Listening log ' + (w + 1), addDays(ws, 1), null, 100);
    if (w > 0 && w < 15) add('ch222', 'LR', 'Lab report ' + w, addDays(ws, 4), null, Math.round(82 + lab() * 17));   // its own random numbers, so the other courses' demo grades don't move
  }
  [[4, 'Exam 1', 84], [9, 'Exam 2', 78], [14, 'Exam 3', null]].forEach(([w, n, g]) => { add('ch201', 'EX', n, addDays(sem0, w * 7 + 1), 100, g); add('ma241', 'EX', n, addDays(sem0, w * 7 + 3), 100, g && g + 9); });
  add('bio183', 'EX', 'Midterm', addDays(sem0, 7 * 7 + 2), null, 91); add('bio183', 'EX', 'Final', addDays(end, 2), null, null);
  add('eng210', 'PR1', 'Final portfolio', end, null, null); add('ch222', 'EX', 'Lab practical', addDays(end, -4), null, null);
  const R = {
    ch201: { code: 'ch201', method: 'points', cutoffs: Engine.STD_CUTOFFS, categories: [{ abbr: 'HW', name: 'problem sets', weight: 340, expect: 17, drop: 2 }, { abbr: 'EX', name: 'exams', weight: 300, expect: 3 }] },
    ma241: { code: 'ma241', method: 'weighted', progressive: true, cutoffs: Engine.STD_CUTOFFS, categories: [{ abbr: 'HW', name: 'webassign', weight: 25, drop: 2 }, { abbr: 'EX', name: 'exams', weight: 75, expect: 3 }] },
    bio183: { code: 'bio183', method: 'weighted', progressive: true, cutoffs: Engine.STD_CUTOFFS, categories: [{ abbr: 'QZ', name: 'quizzes', weight: 30, within: 'points' }, { abbr: 'EX', name: 'exams', weight: 70, expect: 2 }] },
    eng210: { code: 'eng210', method: 'weighted', progressive: true, round: 0, cutoffs: Engine.STD_CUTOFFS, categories: [{ abbr: 'ES', name: 'drafts', weight: 60 }, { abbr: 'PR1', name: 'portfolio', weight: 40 }] },
    mus101: { code: 'mus101', method: 'weighted', progressive: true, cutoffs: { S: 70, U: -Infinity }, scale: {}, categories: [{ abbr: 'PA', name: 'listening logs', weight: 100 }] },
    ch222: { code: 'ch222', method: 'weighted', progressive: true, cutoffs: Engine.STD_CUTOFFS, categories: [{ abbr: 'LR', name: 'lab reports', weight: 80, drop: 1 }, { abbr: 'EX', name: 'lab practical', weight: 20, expect: 1 }] }
  };
  const safe = o => JSON.parse(JSON.stringify(o, (k, v) => v === -Infinity ? '-inf' : v));
  return { v: 3, demo: true, sem0, colors, profile: { name: 'alex demo', photo: '' }, courses: C.map(c => c[0] + ' ' + c[1]), assignments: A,
    grades: { engine: true, courses: C.map(c => ({ code: c[0], name: c[1], credits: c[2], passFail: !!R[c[0]].cutoffs.S, rule: safe(R[c[0]]) })) },
    notes: [],   // the demo shows what a friend has: no google tasks to-do, no notes to the morning task
    terms: [{ id: 'f25', name: 'fall 2025', sheet: '', status: 'finished', gpaTerm: 'F25' }, { id: 's26', name: 'spring 2026', sheet: '', status: 'finished', gpaTerm: 'S26' }, { id: 'f26', name: 'fall 2026', sheet: 'demo', status: 'current', gpaTerm: 'F26', start: ymd(addDays(sem0, 3)), ldoc: ymd(addDays(end, -3)) }, { id: 's27', name: 'spring 2027', sheet: 'demo', status: '', gpaTerm: 'S27', start: ymd(addDays(end, 21)), ldoc: ymd(addDays(end, 126)) }], term: 'f26',
    history: [['CH 101', 'F25', 4, 4], ['MA 141', 'F25', 4, 3.667], ['ENG 101', 'F25', 4, 4.333], ['HON 110', 'F25', '', 4.333], ['CH 102', 'S26', 4, 4], ['MA 242', 'S26', 4, 3.333], ['BIO 181', 'S26', 4, 4], ['CH 201', 'F26', 4, null]].map(r => ({ code: r[0], name: ({ 'CH 101': 'general chem i', 'MA 141': 'calculus i', 'ENG 101': 'academic writing', 'HON 110': 'honors forum', 'CH 102': 'general chem ii', 'MA 242': 'calculus ii', 'BIO 181': 'intro bio i' })[r[0]] || '', term: r[1], hours: r[2] === '' ? null : r[2], gp: r[3], grade: ({ 4.333: 98.1, 4: 95.2, 3.667: 91.4, 3.333: 88.3 })[r[3]] })),
    setup: C.map((c, i) => { const r = R[c[0]], pf = !!r.cutoffs.S, head = { 'grade by': r.method === 'points' ? 'points' : 'weights', 'entered as': r.method === 'points' ? 'points' : 'percent' };
      if (r.round != null) head['round to'] = r.round; if (pf) head['pass at'] = r.cutoffs.S; else head.cutoffs = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'].map(L => L + ' ' + r.cutoffs[L]).join(', ');
      return { code: c[0], layout: 'blocks', cfg: { row: i + 2, name: c[1], credits: c[2] }, head,
        cats: r.categories.map(k => ({ name: k.name, type: k.abbr, weight: k.weight, items: k.expect != null ? k.expect : '', combine: k.within === 'points' ? 'points' : 'average', drop: k.drop != null ? k.drop : '', map: '', until: '', other: '' })) }; }),
    attendance: [{ code: 'ch201', rule: 'none', dates: [addDays(sem0, 15)] }, { code: 'ma241', rule: '2 free, then −1 point each', dates: [addDays(sem0, 31), addDays(sem0, 59), addDays(sem0, 66)] }, { code: 'bio183', rule: 'none', dates: [] },
      { code: 'eng210', rule: '3 free, then −1 point each', dates: [addDays(sem0, 22), addDays(sem0, 50)] }, { code: 'mus101', rule: '3 free, then −20% of attendance each', dates: [addDays(sem0, 8)] }, { code: 'ch222', rule: 'every lab counts: −5 points each', dates: [addDays(sem0, 39)] }],
    weeks: Array.from({ length: 17 }, (_, w) => ({ t: addDays(sem0, w * 7 + 7), label: 'end of week ' + (w + 1), budget: Math.round(1000 - w * 1000 / 16) })),
    events: (() => { const mk = (d, h, len, n, cal, col, a) => ({ n, t: addDays(T, d) + h * 36e5, e: addDays(T, d) + (h + len) * 36e5, a: !!a, cal, col });
      return [mk(1, 19, 2, 'Club meeting', 'clubs', '#34A853'), mk(1, 0, 24, 'Career fair', 'clubs', '#34A853', true), mk(2, 14, 1, 'Office hours (CH 201)', 'personal', '#4F8EF7'), mk(3, 18, 2, 'Study group', 'personal', '#4F8EF7'), mk(4, 10, 1, 'Lab meeting', 'Classes', '#9B6BD3'),
        mk(5, 9, 1.25, 'BIO 183 lab', 'Classes', '#9B6BD3'), mk(6, 19, 2, 'Volunteer shift', 'clubs', '#34A853'), mk(8, 11, 1, 'honors council meeting', 'personal', '#4F8EF7'), mk(10, 15, 1, 'MA 241 review session', 'Classes', '#9B6BD3'), mk(13, 9, 1.5, 'Exam 3 (CH 201)', 'Classes', '#9B6BD3')]; })() };}
  // the demo's dashboards: most widgets, with a few stacks (swipe or use the arrows to flip through), on the computer (8 x 2) and the phone (4 x 3)
  root.DemoGrids = {
    desk: { v: 1, n: 7, tiles: [{ id: 't1', x: 0, y: 0, s: 'B', ws: [{ w: 'wheel' }], at: 0 }, { id: 't2', x: 2, y: 0, s: 'B', ws: [{ w: 'next' }, { w: 'ann' }, { w: 'moodle' }], at: 0 },
      { id: 't3', x: 4, y: 0, s: 'M', ws: [{ w: 'completion' }, { w: 'att' }], at: 0 }, { id: 't4', x: 4, y: 1, s: 'S', ws: [{ w: 'weather' }], at: 0 },
      { id: 't5', x: 5, y: 1, s: 'S', ws: [{ w: 'countdown', id: 'cd0' }, { w: 'budget' }], at: 0 }, { id: 't6', x: 6, y: 0, s: 'B', ws: [{ w: 'grades' }], at: 0 }] },
    phone: { v: 1, n: 7, tiles: [{ id: 't1', x: 0, y: 0, s: 'B', ws: [{ w: 'wheel' }], at: 0 }, { id: 't2', x: 2, y: 0, s: 'M', ws: [{ w: 'next' }, { w: 'ann' }], at: 0 },
      { id: 't3', x: 2, y: 1, s: 'M', ws: [{ w: 'completion' }, { w: 'att' }], at: 0 }, { id: 't4', x: 0, y: 2, s: 'S', ws: [{ w: 'weather' }], at: 0 },
      { id: 't5', x: 1, y: 2, s: 'S', ws: [{ w: 'countdown', id: 'cd0' }, { w: 'budget' }], at: 0 }, { id: 't6', x: 2, y: 2, s: 'M', ws: [{ w: 'moodle' }], at: 0 }] } };
})(typeof window !== 'undefined' ? window : globalThis);
