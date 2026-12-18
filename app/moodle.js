    // ———— moodle on the phone (same snapshot and choices as the desktop) ————
    let MD = null, MDLOAD = false, MDERR = '';
    const PA = () => (appData && appData.assignments) || [];
    const pCodes = () => ((appData && appData.grades && appData.grades.courses) || []).map(c => c.code);
    const D0 = ms => new Date(ms).setHours(0, 0, 0, 0);
    const MI = {
      ext: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
      unread: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2" fill="currentColor" fill-opacity=".18"/><path d="M4 7l8 6 8-6"/></svg>',
      read: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3.5 10.5L12 4.5l8.5 6V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M4 11l8 5.5 8-5.5"/></svg>' };
    function loadMoodle() {
      if (MDLOAD) return; MDLOAD = true; MDERR = '';
      if (DEMO) { MD = demoMoodleP(); MDLOAD = false; renderPG(); try { renderTasks(); } catch (e) {} return; }
      apiGet({ part: 'moodle' }).then(j => { if (j.error) throw new Error(j.error); MD = j; MD.state = MD.state || {}; setTimeout(lmsRunP, 300); })
        .catch(e => { MDERR = 'couldn’t load moodle'; console.error(e); }).finally(() => { MDLOAD = false; renderPG(); if (WPOP && WPOP[0] === 'p') renderWpop(); try { renderTasks(); } catch (e) {} setTimeout(mdStale, 800); });
    }
    let MDSYNC = false, MDSYNCAT = 0;
    const CLOCK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><g class="hands"><path d="M12 7.5V12l3 2"/></g></svg>';
    const mdWhen = () => { if (!MD || !MD.pulled) return '–'; const t = MD.pulled; return (D0(t) === D0(Date.now()) ? '' : DAYS[new Date(t).getDay()] + ' ') + fmtT(t); };
    function mdSync(auto) {   // ask the backend to read moodle now; the hourly timer keeps going on its own
      if (MDSYNC) return; MDSYNC = true; MDSYNCAT = Date.now(); renderPG(); if (WPOP && WPOP[0] === 'p') renderWpop();
      const done = () => { MDSYNC = false; renderPG(); if (WPOP && WPOP[0] === 'p') renderWpop(); try { renderTasks(); } catch (e) {} };
      if (DEMO) { setTimeout(() => { if (MD) MD.pulled = Date.now(); done(); }, 1200); return; }
      post({ token: TOKEN, action: 'moodle_pull' }).then(r => { if (r && r.error) throw new Error(r.error); return apiGet({ part: 'moodle' }); })
        .then(j => { if (j.error) throw new Error(j.error); MD = j; MD.state = MD.state || {}; })
        .catch(e => { if (MD) MD.err = String(e && e.message || e); if (!auto) ptoast('couldn’t check moodle'); }).finally(done);
    }
    function mdStale() { if (MD && !MDSYNC && Date.now() - (MD.pulled || 0) > 15 * 60000 && Date.now() - MDSYNCAT > 10 * 60000) mdSync(true); }   // opening the app with old moodle data checks right away
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(mdStale, 1500); });
    function mdRefresh() { if (DEMO || !authed() || MDLOAD || !MD || document.visibilityState !== 'visible') return;
      apiGet({ part: 'moodle' }).then(j => { const cp = x => (x && x.canvas && x.canvas.pulled) || 0; if (j.error || ((!j.pulled || j.pulled === MD.pulled) && cp(j) === cp(MD))) return; MD = j; MD.state = MD.state || {}; renderPG(); setTimeout(lmsRunP, 300); }).catch(() => {}); }
    setInterval(mdRefresh, 10 * 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mdRefresh(); });
    function mdData() {
      if (!MD) return null; if (MD._b) return MD._b;
      const C = {}, F = [], P = [], I = [], num = x => x === '' || x == null ? null : Number(x);
      (MD.rows || []).forEach(r => {
        if (r.kind === 'course') C[r.key] = { id: r.key, code: r.code, title: r.title };
        else if (r.kind === 'forum') F.push({ id: r.key, course: r.course, code: r.code, title: r.title, type: r.who });
        else if (r.kind === 'post') P.push({ src: (r.data && r.data.src) || 'moodle', id: r.key, forum: r.parent, code: r.code, title: r.title, who: r.who, time: num(r.time), url: r.url, msg: (r.data && r.data.msg) || '', replies: (r.data && r.data.replies) || [] });
        else if (r.kind === 'item') I.push({ src: (r.data && r.data.src) || 'moodle', key: r.key, code: r.code, title: r.title, mod: r.who, gtime: num(r.time), due: num(r.due), grade: num(r.grade), max: num(r.max), pct: num(r.pct), url: r.url, sub: (r.data && r.data.sub) || '', subAt: num(r.data && r.data.subAt) });
      });
      return (MD._b = { courses: C, forums: F, posts: P, items: I });
    }
    function mdSet(k, v) {
      if (!MD) return; MD.state = MD.state || {}; if (v == null) delete MD.state[k]; else MD.state[k] = v;
      renderPG(); if (WPOP && WPOP[0] === 'p') renderWpop(); try { renderTasks(); } catch (e) {}
      if (DEMO) return; post({ token: TOKEN, action: 'moodle_state', key: k, value: v == null ? null : v }).catch(() => ptoast('couldn’t save that moodle change'));
    }
    const mdCourseOk = code => pCodes().includes(code);
    const forumOn = f => { const s = mdSt('f:' + f.id); return s.on != null ? !!s.on : f.type === 'news' && mdCourseOk(f.code); };
    const mdWords = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !['the', 'a', 'an', 'of', 'and', 'for', 'to', 'in', 'on'].includes(w) && !/^\d+$/.test(w));
    const MDSEC = /\d+(?:\.\d+)+[a-z]?/gi, mdSec = s => (String(s || '').toLowerCase().match(MDSEC) || []), mdNoSec = s => String(s || '').replace(MDSEC, ' ');
    const findRow = l => l && PA().find(a => a.c === l.c && a.n === l.n);
    function mdGuess(it, taken) {
      const rows = PA().filter(a => a.c === it.code && !taken.has(a.c + '|' + a.n)); if (!rows.length) return null;
      const w1 = mdWords(mdNoSec(it.title)), n1 = mdNums(mdNoSec(it.title)), s1 = mdSec(it.title); let best = null, bs = 0;
      rows.forEach(a => { const w2 = mdWords(mdNoSec(a.n)), n2 = mdNums(mdNoSec(a.n)), s2 = mdSec(a.n), inter = w1.filter(w => w2.includes(w)).length, uni = new Set(w1.concat(w2)).size || 1;
        if (!inter) return; let s = inter / uni;
        if (s1.length && s2.length) { if (s1.some(x => s2.includes(x))) s += .5; else if (s1.some(x => s2.some(y => (x.startsWith(y) && /\d$/.test(y)) || (y.startsWith(x) && /\d$/.test(x))))) s += .1; else return; }
        if (n1.length && n2.length) s += n1.some(x => n2.includes(x)) ? .35 : -.6;
        if (it.due && a.t) { const dd = Math.abs(D0(it.due) - D0(a.t)) / 864e5; s += dd < 1.5 ? .35 : dd < 4 ? .15 : 0; }
        if (s > bs) { bs = s; best = a; } });
      return bs >= .45 ? best : null;
    }
    function mdPoints(a) {
      const g = appData && appData.grades && (appData.grades.courses || []).find(c => c.code === a.c), rule = g && g.rule; if (!rule) return a.o != null && a.o !== '';
      if (rule.method === 'points') return true;
      const ab = String(a.y || '').replace(/\d+$/, '').toUpperCase(), cat = (rule.categories || []).find(c => String(c.abbr || '').toUpperCase() === ab);
      return !!(cat && cat.within === 'points');
    }
    function mdSame(a, it) { if (a.g === '' || a.g == null || it.grade == null) return false; const g = Number(a.g); if (isNaN(g)) return false;
      const p = mdPct(it); return Math.abs(g - it.grade) < .01 || (p != null && Math.abs(g - p) < .01) || (a.o && p != null && Math.abs(g / a.o * 100 - p) < .01); }
    const annPosts = () => { const d = mdData(); if (!d) return []; const rd = p => !!mdSt('p:' + p.id).r, on = new Set(d.forums.filter(forumOn).map(f => f.id));
      return d.posts.filter(p => on.has(p.forum)).sort((a, b) => (rd(a) - rd(b)) || (b.time || 0) - (a.time || 0)); };
    const fmtNum = x => x == null ? '–' : String(Math.round(x * 100) / 100);
    const mdGradeTxt = it => it.grade == null ? '' : it.max ? fmtNum(it.grade) + '/' + fmtNum(it.max) : it.pct != null ? fmtNum(it.pct) + '%' : fmtNum(it.grade);
    const mdCode = code => `<span class="mc" style="background:${colorFor(code)};color:${inkOn(colorFor(code))}">${esc(code)}</span>`;
    const inkOn = c => { const n = parseInt(String(c).slice(1), 16); if (isNaN(n)) return '#fff'; const l = (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; return l > .62 ? 'rgba(0,0,0,.72)' : '#fff'; };
    function cleanHtml(h) {
      const doc = new DOMParser().parseFromString('<div>' + String(h || '') + '</div>', 'text/html');
      doc.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(n => n.remove());
      doc.querySelectorAll('*').forEach(n => { [...n.attributes].forEach(at => { if (/^on/i.test(at.name) || (/^(href|src)$/i.test(at.name) && /^\s*javascript:/i.test(at.value))) n.removeAttribute(at.name); }); if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); } });
      return doc.body.firstChild.innerHTML;
    }
    // moodle and canvas links from the home-screen app: hand them to safari (x-safari-https://), which then opens the moodle or canvas app if it's installed.
    // inside the home-screen app a plain link opens a browser sheet within it, where those apps can't take over (sam's note, 12/14)
    const STANDALONE = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
    const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const LMS_HOST = /(^|\.)(wolfware\.ncsu\.edu|instructure\.com|canvas\.unc\.edu)$/i;
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || !IOS || !STANDALONE()) return;
      let u; try { u = new URL(a.href); } catch (x) { return; } if (u.protocol !== 'https:' || !LMS_HOST.test(u.hostname)) return;
      e.preventDefault(); location.href = 'x-safari-' + u.href; }, true);
    function mdUrlOf(a) {   // the moodle page for a tracker row, if it's linked
      if (!MD) { if (!MDLOAD && !MDERR) setTimeout(loadMoodle, 0); return ''; }
      const d = mdData(); if (!d) return ''; const it = d.items.find(x => { const l = mdSt('i:' + x.key).link; return l && l.c === a.c && l.n === a.n; }); return it ? it.url || '' : '';
    }
    function mdApprove(a, it) {   // the moodle grade, written the way that category counts
      const pts = mdPoints(a) && it.max != null, p = mdPct(it);
      if (!pts && p == null) { ptoast('moodle has no percent for this'); return; }
      const g = pts ? it.grade : Math.round(p * 100) / 100, o = pts ? it.max : (a.o == null || a.o === '' ? null : a.o), prev = { g: a.g, o: a.o }, k = kOf(a);
      a.g = g; a.o = o; gradeHold.add(k); setOv(k, snapOf(a), { g, o }); localGrades(appData); saveCache(); renderGrades(); try { renderTasks(); renderDash(); } catch (e) {}
      mdSet('i:' + it.key, Object.assign({}, mdSt('i:' + it.key), { seen: it.grade, r: 1 })); ptoast('grade added to ' + a.n);
      if (DEMO) return;
      post({ token: TOKEN, term: termQ(), action: 'edit', row: a.r, match: { n: a.n, c: a.c }, fields: { grade: g, outOf: o == null ? '' : o } })
        .catch(() => { a.g = prev.g; a.o = prev.o; setOv(k, snapOf(a), prev); localGrades(appData); saveCache(); renderGrades(); showFail('couldn’t save the grade', () => mdApprove(a, it)); });
    }
    // moodle and canvas, applied on their own (lmsAuto: shared.js). the phone does links, scores and moved dates;
    // new assignments are added on the computer, so two devices never add the same one
    let LMSRUN = '';
    function lmsRunP() {
      if (DEMO || !MD || !appData || !Array.isArray(appData.assignments)) return;
      const sig = (MD.pulled || 0) + '|' + ((MD.canvas || {}).pulled || 0) + '|' + (MD.rows || []).length + '|' + PA().length; if (sig === LMSRUN) return; LMSRUN = sig;
      const todo = lmsAuto(MD, PA(), pCodes(), mdGuess, () => []).filter(x => x.kind !== 'add' && x.kind !== 'base'); if (!todo.length) return;
      const done = [], items = [], put = (k, v) => { MD.state[k] = v; const i = items.findIndex(x => x.key === k); if (i >= 0) items[i].value = v; else items.push({ key: k, value: v }); };
      const ymdP = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      todo.forEach(x => { const id = 'i:' + x.it.key, was = () => Object.assign({}, MD.state[id] || {});
        if (x.kind === 'seen-due') put(id, Object.assign(was(), { due: x.it.due }));
        else if (x.kind === 'link') { put(id, Object.assign(was(), { link: { c: x.row.c, n: x.row.n }, due: x.it.due || null })); done.push(x); }
        else if (x.kind === 'due') { const a = x.row; a.t = D0(x.it.due); put(id, Object.assign(was(), { due: x.it.due })); done.push(x);
          post({ token: TOKEN, term: termQ(), action: 'edit', row: a.r, match: { n: a.n, c: a.c }, fields: { due: ymdP(x.it.due) } }).catch(() => {}); }
        else if (x.kind === 'grade') { const pts = mdPoints(x.row) && x.it.max != null, p = mdPct(x.it); if (!pts && p == null) return; const a = x.row, g = pts ? x.it.grade : Math.round(p * 100) / 100, o = pts ? x.it.max : (a.o == null || a.o === '' ? null : a.o);
          a.g = g; a.o = o; put(id, Object.assign(was(), { seen: x.it.grade })); done.push(x);
          post({ token: TOKEN, term: termQ(), action: 'edit', row: a.r, match: { n: a.n, c: a.c }, fields: { grade: g, outOf: o == null ? '' : o } }).catch(() => {}); } });
      if (items.length) post({ token: TOKEN, action: 'moodle_states', items }).catch(() => {});
      if (done.length) { try { localGrades(appData); saveCache(); renderGrades(); renderTasks(); renderDash(); } catch (e) {} ptoast(lmsSay(done)); }
      renderPG();
    }
    function demoMoodleP() {
      const T = Date.now(), d = n => T - n * 864e5, rows = [], R = o => rows.push(Object.assign({ course: '', code: '', parent: '', title: '', who: '', time: '', due: '', grade: '', max: '', pct: '', url: '', data: {} }, o));
      const cs = pCodes().slice(0, 4), A = PA(), st = {};
      cs.forEach((c, i) => { R({ kind: 'course', key: 'c' + i, code: c, title: c }); R({ kind: 'forum', key: 'f' + i, course: 'c' + i, code: c, title: 'announcements', who: 'news' });
        R({ kind: 'post', key: 'p' + i, code: c, parent: 'f' + i, title: ['exam review session thursday', 'lab moved to room 2104', 'office hours this week', 'project groups posted'][i], who: ['dr. lee', 'dr. patel', 'prof. kim', 'dr. ortiz'][i], time: d(i * 2 + .3), url: 'https://example.com/moodle-demo/post/' + i, data: { msg: '<p>hi all,</p><p>quick note about this week — details are on the course page.</p>', replies: [] } });
        const m = A.filter(a => a.c === c && !a.d).concat(A.filter(a => a.c === c && a.d))[0];
        if (m) { R({ kind: 'item', key: 'g' + i + 'a', code: c, title: m.n, who: 'assign', time: d(1), due: m.t, grade: 18, max: 20, pct: 90, url: 'https://example.com/moodle-demo/assign/' + i }); st['i:g' + i + 'a'] = { link: { n: m.n, c: m.c } }; }
        R({ kind: 'item', key: 'g' + i + 'b', code: c, title: 'reading check ' + (i + 3), who: 'quiz', due: d(-3 - i), url: 'https://example.com/moodle-demo/quiz/' + i }); });
      const cvc = new Set([cs[1], cs[3]].filter(Boolean)); rows.forEach(r => { if (cvc.has(r.code)) { r.data = Object.assign({}, r.data, { src: 'canvas' }); if (r.url) r.url = String(r.url).replace('moodle-demo', 'canvas-demo'); } });   // the demo shows canvas courses beside moodle ones
      return { pulled: T, rows, state: st };
    }
    function pgRotate() {   // a moodle check with new unread things flips stacks to them; moodle beats announcements
      if (!MD) return;
      const mu = mdQueue().filter(q => !q.st.r).map(q => String(q.it.key)), au = annPosts().filter(p => !mdSt('p:' + p.id).r).map(p => String(p.id));
      let prev = null; try { prev = JSON.parse(localStorage.getItem('wheel-rot') || 'null'); } catch (e) {}
      if (prev && prev.pulled !== MD.pulled) { const nm = mu.some(k => !prev.mu.includes(k)), na = au.some(k => !prev.au.includes(k));
        PG.tiles.forEach(t => { if (t.ws.length < 2) return; const im = t.ws.findIndex(x => x.w === 'moodle'), ia = t.ws.findIndex(x => x.w === 'ann'); if (nm && im >= 0) t.at = im; else if (na && ia >= 0) t.at = ia; });
        if (nm || na) pgSave(); }
      if (!prev || prev.pulled !== MD.pulled) try { localStorage.setItem('wheel-rot', JSON.stringify({ pulled: MD.pulled, mu, au })); } catch (e) {}
    }

