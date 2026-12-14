// Reading Moodle and Canvas, read-only. Used by both apps and by the Chrome helper (helper/lms.js is an exact copy;
// tests/static.sh checks they match). Works in a page or in the helper's service worker: no window, no document.
// Rows for the moodle tab: [kind, key, course, code, parent, title, who, time, due, grade, max, pct, url, data]
// Canvas rows use the same shape with keys that can't clash with Moodle's: cc<course>, cf<course> (its announcements),
// cp<announcement>, ca<assignment>; each carries data.src = 'canvas'.

// ---------- moodle, read with someone's own key (read-only web service calls) ----------
async function moodleFetch(site, key, codes, say) {
  site = String(site || '').replace(/\/+$/, ''); say = say || (() => {});
  const W = (fn, p) => fetch(site + '/webservice/rest/server.php', { method: 'POST', body: new URLSearchParams(Object.assign({ moodlewsrestformat: 'json', wsfunction: fn, wstoken: key }, p || {})) })
    .then(r => r.json()).then(j => { if (j && j.exception) throw new Error(j.message || j.errorcode); return j; });
  const pool = async (list, fn, n) => { const out = new Array(list.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; out[k] = await fn(list[k], k); } })); return out; };
  say('signing in');
  const me = await W('core_webservice_get_site_info'), uid = me.userid;
  const cs = (await W('core_enrol_get_users_courses', { userid: uid })).filter(c => c.visible !== 0);
  const cid = {}; codes = codes || []; cs.forEach((c, i) => cid['courseids[' + i + ']'] = c.id);
  const codeOf = c => { const m = String(c.shortname || c.fullname).match(/^([A-Za-z]{1,4})\s*(\d{3}(?:\s*[_\/]\s*\d{3})*)/); if (!m) return { code: String(c.shortname).toLowerCase().replace(/\s+/g, ''), mapped: false };
    const cand = m[2].split(/[_\/]/).map(n => m[1].toLowerCase() + n.trim()), hit = cand.find(x => codes.includes(x)); return { code: hit || cand[0], mapped: !!hit }; };
  const rows = [], R = o => { const r = ['kind', 'key', 'course', 'code', 'parent', 'title', 'who', 'time', 'due', 'grade', 'max', 'pct', 'url', 'data'].map(k => o[k] == null ? '' : o[k]); rows.push(r); return r; };
  const CODE = {}, SUBQ = []; cs.forEach(c => { const m = codeOf(c); CODE[c.id] = m.code; R({ kind: 'course', key: c.id, course: c.id, code: m.code, title: c.fullname, url: site + '/course/view.php?id=' + c.id, data: { mapped: m.mapped, short: c.shortname } }); });
  say('reading forums');
  const forums = await W('mod_forum_get_forums_by_courses', cid);
  forums.forEach(f => R({ kind: 'forum', key: f.id, course: f.course, code: CODE[f.course], title: f.name, who: f.type, url: site + '/mod/forum/view.php?f=' + f.id }));
  const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  await pool(forums, async (f, k) => { say('reading forums ' + (k + 1) + ' of ' + forums.length);
    const ds = (await W('mod_forum_get_forum_discussions', { forumid: f.id, page: 0, perpage: 100 })).discussions || [];
    await pool(ds, async ds1 => { let reps = [];
      if (ds1.numreplies > 0) { try { const ps = (await W('mod_forum_get_discussion_posts', { discussionid: ds1.discussion })).posts || []; reps = ps.filter(p => p.hasparent).sort((a, b) => a.timecreated - b.timecreated).map(p => ({ who: p.author && p.author.fullname, time: p.timecreated * 1000, msg: p.message })); } catch (e) {} }
      R({ kind: 'post', key: ds1.discussion, course: f.course, code: CODE[f.course], parent: f.id, title: ds1.subject || ds1.name, who: ds1.userfullname, time: ds1.created * 1000, url: site + '/mod/forum/discuss.php?d=' + ds1.discussion, data: { msg: ds1.message, replies: reps, n: ds1.numreplies } }); }, 4); }, 3);
  say('reading assignments');
  const asg = await W('mod_assign_get_assignments', cid), qz = await W('mod_quiz_get_quizzes_by_courses', cid), INFO = {};
  (asg.courses || []).forEach(c => (c.assignments || []).forEach(a => INFO['assign' + a.id] = { due: a.duedate ? a.duedate * 1000 : null, max: a.grade > 0 ? a.grade : null }));
  (qz.quizzes || []).forEach(q => INFO['quiz' + q.id] = { due: q.timeclose ? q.timeclose * 1000 : null, max: q.grade > 0 ? q.grade : null });
  await pool(cs, async (c, k) => { say('reading gradebooks ' + (k + 1) + ' of ' + cs.length);
    const g = await W('gradereport_user_get_grade_items', { courseid: c.id, userid: uid }), items = ((g.usergrades || [])[0] || {}).gradeitems || [];
    items.filter(x => x.itemtype !== 'course' && x.itemtype !== 'category').forEach(x => { const inf = INFO[(x.itemmodule || '') + x.iteminstance] || {}, pct = parseFloat(String(x.percentageformatted || '').replace(/[^\d.\-]/g, ''));
      const raw = x.graderaw == null ? null : Number(x.graderaw), max = inf.max || (raw != null && pct > 0 ? Math.round(raw / pct * 10000) / 100 : null);
      const due = inf.due, nearby = due && due > Date.now() - 21 * 864e5 && due < Date.now() + 14 * 864e5;   // only these get a "turned in?" check
      const row = R({ kind: 'item', key: 'g' + x.id, course: c.id, code: CODE[c.id], title: x.itemname || '–', who: x.itemmodule || 'manual', time: x.gradedategraded ? x.gradedategraded * 1000 : '', due: inf.due, grade: raw, max, pct: isNaN(pct) || raw == null ? null : pct,
        url: x.cmid ? site + '/mod/' + x.itemmodule + '/view.php?id=' + x.cmid : site + '/grade/report/user/index.php?id=' + c.id, data: { fb: strip(x.feedback).slice(0, 2000) } });
      if (nearby && (x.itemmodule === 'assign' || x.itemmodule === 'quiz')) SUBQ.push({ row, mod: x.itemmodule, id: x.iteminstance }); }); }, 3);
  // turned in? moodle answers one assignment at a time, so only the ones due around now are asked
  await pool(SUBQ, async (q, k) => { say('checking what’s turned in ' + (k + 1) + ' of ' + SUBQ.length);
    try {
      const d = q.row[13] || (q.row[13] = {});
      if (q.mod === 'assign') { const s = await W('mod_assign_get_submission_status', { assignid: q.id }), sub = (s.lastattempt && (s.lastattempt.submission || s.lastattempt.teamsubmission)) || null;
        if (sub) { d.sub = sub.status || ''; d.subAt = sub.timemodified ? sub.timemodified * 1000 : ''; } }
      else { const a = ((await W('mod_quiz_get_user_attempts', { quizid: q.id, status: 'finished' })).attempts || []).sort((x, y) => (y.timefinish || 0) - (x.timefinish || 0));
        if (a.length) { d.sub = 'submitted'; d.subAt = a[0].timefinish ? a[0].timefinish * 1000 : ''; } else d.sub = 'new'; }
    } catch (e) {} }, 3);
  return rows;
}

// Moodle key help (friends): newer Moodle only shows a web-service key once, so the way in is Moodle's own
// "open in the app" sign-in, which ends at moodlemobile://token=<base64 of site:::key:::private>.
// mdLaunchUrl(site) is that sign-in page; mdKeyFrom(text) takes a pasted key or that whole link and returns the 32-letter key (or '').
function mdLaunchUrl(site) {
  const s = String(site || '').trim().replace(/\/+$/, ''); if (!/^https:\/\//.test(s)) return '';
  return s + '/admin/tool/mobile/launch.php?service=moodle_mobile_app&urlscheme=moodlemobile&confirmed=1&passport=' + Math.random().toString(36).slice(2, 12);   // confirmed=1: moodle shows a page with the link instead of jumping to an app
}
function mdKeyFrom(text) {
  const t = String(text || '').trim(); if (/^[a-f0-9]{32}$/i.test(t)) return t.toLowerCase();
  const m = /token=([A-Za-z0-9+/=%_-]+)/.exec(t); if (!m) return '';
  try { const raw = atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/')), parts = raw.split(':::'); const k = (parts[1] || '').trim(); return /^[a-f0-9]{32}$/i.test(k) ? k.toLowerCase() : ''; } catch (e) { return ''; }
}


// course codes as the tracker writes them (gn427), from "GN 427 (001) Spring 2027" or "BIO/GN 427"; codes = the tracker's own
function lmsCode(s, codes) {
  const m = String(s || '').match(/([A-Za-z]{1,4})\s*(\d{3}(?:\s*[_\/]\s*\d{3})*)/); if (!m) return { code: String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12), mapped: false };
  const cand = m[2].split(/[_\/]/).map(n => m[1].toLowerCase() + n.trim()), hit = cand.find(x => (codes || []).includes(x)); return { code: hit || cand[0], mapped: !!hit };
}

// ---------- canvas, read with the browser's own canvas sign-in (the helper) — GET requests only ----------
// a signed-out canvas answers 401; that comes back as an error with .signin = true
async function canvasFetch(site, codes, say) {
  site = String(site || '').replace(/\/+$/, ''); say = say || (() => {});
  const get = async path => { const out = []; let url = site + '/api/v1/' + path + (path.includes('?') ? '&' : '?') + 'per_page=100';
    for (let page = 0; url && page < 20; page++) {
      const r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
      if (r.status === 401 || r.status === 403 || /\/login/.test(r.url)) { const e = new Error('sign in to canvas'); e.signin = true; throw e; }
      if (!r.ok) throw new Error('canvas said ' + r.status);
      const t = (await r.text()).replace(/^while\(1\);/, ''); let j; try { j = JSON.parse(t); } catch (e) { const x = new Error('sign in to canvas'); x.signin = true; throw x; }
      if (!Array.isArray(j)) return j; out.push(...j);
      const next = /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('Link') || ''); url = next ? next[1] : null; }
    return out; };
  const pool = async (list, fn, n) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await fn(list[k], k); } })); };
  say('signing in to canvas');
  await get('users/self');
  const cs = (await get('courses?enrollment_state=active&include[]=term')).filter(c => c && c.id && !c.access_restricted_by_date);
  const rows = [], R = o => { const r = ['kind', 'key', 'course', 'code', 'parent', 'title', 'who', 'time', 'due', 'grade', 'max', 'pct', 'url', 'data'].map(k => o[k] == null ? '' : o[k]); rows.push(r); return r; };
  const CODE = {}, ms = s => s ? Date.parse(s) : null;
  cs.forEach(c => { const m = lmsCode(c.course_code || c.name, codes); CODE[c.id] = m.code;
    R({ kind: 'course', key: 'cc' + c.id, course: 'cc' + c.id, code: m.code, title: c.name, url: site + '/courses/' + c.id, data: { mapped: m.mapped, short: c.course_code || '', src: 'canvas' } });
    R({ kind: 'forum', key: 'cf' + c.id, course: 'cc' + c.id, code: m.code, title: 'announcements', who: 'news', url: site + '/courses/' + c.id + '/announcements', data: { src: 'canvas' } }); });
  await pool(cs, async (c, k) => { say('reading canvas assignments ' + (k + 1) + ' of ' + cs.length);
    let as = []; try { as = await get('courses/' + c.id + '/assignments?include[]=submission&order_by=due_at'); } catch (e) { if (e.signin) throw e; return; }
    as.filter(a => a.published !== false).forEach(a => { const s = a.submission || {}, max = a.points_possible > 0 ? a.points_possible : null, score = s.excused ? null : s.score == null ? null : Number(s.score);
      const turned = !!s.submitted_at || /^(submitted|pending_review)$/.test(s.workflow_state || '') || (s.workflow_state === 'graded' && score != null);   // graded in class (no upload) counts as turned in
      R({ kind: 'item', key: 'ca' + a.id, course: 'cc' + c.id, code: CODE[c.id], title: a.name || '–', who: a.is_quiz_assignment || a.quiz_id || (a.submission_types || []).includes('online_quiz') ? 'quiz' : 'assign',
        time: ms(s.graded_at), due: ms(a.due_at), grade: score, max, pct: score != null && max ? Math.round(score / max * 10000) / 100 : null, url: a.html_url || site + '/courses/' + c.id + '/assignments/' + a.id,
        data: { fb: '', sub: turned ? 'submitted' : 'new', subAt: ms(s.submitted_at), late: !!s.late, missing: !!s.missing, excused: !!s.excused, src: 'canvas' } }); }); }, 3);
  if (cs.length) { say('reading canvas announcements');
    const from = new Date(Date.now() - 150 * 864e5).toISOString().slice(0, 10), to = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    for (let i = 0; i < cs.length; i += 10) {   // canvas takes a handful of courses per request
      const q = cs.slice(i, i + 10).map(c => 'context_codes[]=course_' + c.id).join('&');
      let ps = []; try { ps = await get('announcements?' + q + '&start_date=' + from + '&end_date=' + to); } catch (e) { if (e.signin) throw e; }
      ps.forEach(p => { const cid = String(p.context_code || '').replace('course_', '');
        R({ kind: 'post', key: 'cp' + p.id, course: 'cc' + cid, code: CODE[cid], parent: 'cf' + cid, title: p.title || '–', who: p.user_name || (p.author && p.author.display_name) || '', time: ms(p.posted_at || p.created_at), url: p.html_url || '',
          data: { msg: p.message || '', replies: [], n: p.discussion_subentry_count || 0, src: 'canvas' } }); }); } }
  return rows;
}

// the helper: moodle's "open in the app" page, opened with the browser's own moodle sign-in, holds the key in its link.
// → the 32-letter key, or '' when moodle wants a sign-in first
async function moodleKeyAuto(site) {
  const u = mdLaunchUrl(site); if (!u) return '';
  let html = ''; try { const r = await fetch(u, { credentials: 'include' }); html = await r.text(); } catch (e) { return ''; }   // a straight jump to moodlemobile:// can't be read; the confirmed page can
  const m = /moodlemobile:\/\/token=[A-Za-z0-9+/=%_-]+/.exec(html); return m ? mdKeyFrom(m[0]) : '';
}
