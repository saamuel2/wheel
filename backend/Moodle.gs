// Moodle: a read-only copy of what your school's Moodle shows (the site is a setting, kept with the key in Script Properties) (announcements and other forums, assignments, quizzes, gradebook items),
// kept on the home sheet so it carries across devices and semesters. Nothing here ever writes to Moodle.
//   "Moodle" tab        the latest snapshot, one row per course, forum, post or graded item (replaced on each pull)
//   "Moodle state" tab  Sam's own choices, one row per key: read/unread, links to tracker rows, archive, which forums show
// The tracker sheet stays the source of truth for grades: a Moodle grade only lands in the tracker when Sam approves it in the app.

var MOODLE_TAB_ = 'Moodle', MOODLE_STATE_TAB_ = 'Moodle state', CANVAS_TAB_ = 'Canvas';   // Canvas: the same columns, sent by the Chrome helper (b.src = 'canvas')
var MOODLE_COLS_ = ['kind', 'key', 'course', 'code', 'parent', 'title', 'who', 'time', 'due', 'grade', 'max', 'pct', 'url', 'data'];

function moodleTab_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}

// the key the Moodle app uses, kept for when the backend checks Moodle on its own (later); never in the repo
function moodleKey_(b) {
  var key = String(b.key || ''), site = String(b.site || '').replace(/\/+$/, '');
  if (!/^[a-f0-9]{32}$/i.test(key)) return { ok: false, error: 'that doesn’t look like a moodle key' };
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w.~-]+)*$/i.test(site)) return { ok: false, error: 'that doesn’t look like a moodle address' };
  PropertiesService.getScriptProperties().setProperties({ MOODLE_TOKEN: key, MOODLE_SITE: site });
  return { ok: true };
}

// a snapshot pulled elsewhere (for now, from Sam's browser) replaces the Moodle tab
function moodleSave_(b) {
  var rows = b.rows;
  if (!Array.isArray(rows) || (!rows.length && b.src !== 'canvas')) return { ok: false, error: 'no moodle rows' };   // canvas may have none this semester
  var w = MOODLE_COLS_.length, out = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; if (!Array.isArray(r) || r.length !== w) return { ok: false, error: 'bad moodle row ' + i };
    out.push(r.map(function (x) { x = x == null ? '' : x; if (typeof x === 'object') x = JSON.stringify(x); if (typeof x === 'string' && x.length > 49000) x = x.slice(0, 49000); return x; }));
  }
  var cv = b.src === 'canvas', sh = moodleTab_(homeSS_(), cv ? CANVAS_TAB_ : MOODLE_TAB_, MOODLE_COLS_);
  var last = sh.getLastRow(); if (last > 1) sh.getRange(2, 1, last - 1, w).clearContent();
  if (out.length) sh.getRange(2, 1, out.length, w).setNumberFormat('@').setValues(out);   // plain text: dates and ids stay exactly as sent
  PropertiesService.getScriptProperties().setProperty(cv ? 'CANVAS_PULLED' : 'MOODLE_PULLED', String(b.pulled || Date.now()));
  if (cv && b.site) PropertiesService.getScriptProperties().setProperty('CANVAS_SITE', String(b.site).replace(/\/+$/, ''));
  return { ok: true, rows: out.length };
}

// one choice: { key, value } where value is any JSON (null removes it)
function moodleState_(b) {
  var key = String(b.key || ''); if (!key || key.length > 120) return { ok: false, error: 'bad key' };
  var sh = moodleTab_(homeSS_(), MOODLE_STATE_TAB_, ['key', 'value', 'updated']), last = sh.getLastRow(), row = 0;
  if (last > 1) { var keys = sh.getRange(2, 1, last - 1, 1).getDisplayValues(); for (var i = 0; i < keys.length; i++) if (keys[i][0] === key) { row = i + 2; break; } }
  if (b.value == null) { if (row) sh.deleteRow(row); return { ok: true }; }
  var v = JSON.stringify(b.value); if (v.length > 40000) return { ok: false, error: 'too long' };
  if (!row) row = last + 1;
  sh.getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[key, v, new Date().toISOString()]]);
  return { ok: true };
}

// many choices at once: { items: [{ key, value }] } (used for marking a batch read)
function moodleStates_(b) {
  var items = b.items; if (!Array.isArray(items) || !items.length || items.length > 2000) return { ok: false, error: 'bad items' };
  var sh = moodleTab_(homeSS_(), MOODLE_STATE_TAB_, ['key', 'value', 'updated']), last = sh.getLastRow(), at = {};
  var keys = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues() : [];
  keys.forEach(function (k, i) { if (k[0]) at[k[0]] = i + 2; });
  var now = new Date().toISOString(), add = [];
  items.forEach(function (it) { var key = String(it.key || ''); if (!key || key.length > 120 || it.value == null) return; var v = JSON.stringify(it.value); if (v.length > 40000) return;
    if (at[key]) sh.getRange(at[key], 1, 1, 3).setNumberFormat('@').setValues([[key, v, now]]); else add.push([key, v, now]); });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 3).setNumberFormat('@').setValues(add);
  return { ok: true, n: items.length };
}

function readMoodle_() {
  var P = PropertiesService.getScriptProperties(), ss = homeSS_(), res = { pulled: Number(P.getProperty('MOODLE_PULLED')) || 0, err: P.getProperty('MOODLE_ERR') || '', site: P.getProperty('MOODLE_SITE') || '', connected: !!P.getProperty('MOODLE_TOKEN'), rows: [], state: {} };
  [MOODLE_TAB_, CANVAS_TAB_].forEach(function (name) { var sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, MOODLE_COLS_.length).getDisplayValues();
    res.rows = res.rows.concat(v.filter(function (r) { return r[0]; }).map(function (r) { var o = {}; MOODLE_COLS_.forEach(function (c, i) { o[c] = r[i]; }); if (o.data) { try { o.data = JSON.parse(o.data); } catch (e) { o.data = {}; } } else o.data = {}; return o; })); });
  var cp = Number(P.getProperty('CANVAS_PULLED')) || 0; res.canvas = { pulled: cp, site: P.getProperty('CANVAS_SITE') || '', err: '' };
  var st = ss.getSheetByName(MOODLE_STATE_TAB_);
  if (st && st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { if (!r[0]) return; try { res.state[r[0]] = JSON.parse(r[1]); } catch (e) {} });
  return res;
}

// ———— the hourly check: 6am to midnight, the backend reads Moodle itself with the saved key (read-only) ————
// moodleSetup() is run once by hand from the script editor: it asks Google for permission to reach Moodle and sets the hourly timer.
function moodleSetup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'moodleHourly') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('moodleHourly').timeBased().everyHours(1).create();
  return moodlePullNow_();
}
function moodleHourly() {
  var h = Number(Utilities.formatDate(new Date(), TZ, 'H'));
  if (h < 6) return;   // quiet from midnight to 6am
  try { moodlePullNow_(); } catch (e) { PropertiesService.getScriptProperties().setProperty('MOODLE_ERR', String(e && e.message || e).slice(0, 300)); }
}
function moodleCalls_(site, token, calls) {   // several web service calls at once; each is [function, params]
  var reqs = calls.map(function (c) { var p = { moodlewsrestformat: 'json', wsfunction: c[0], wstoken: token }; for (var k in (c[1] || {})) p[k] = String(c[1][k]);
    return { url: site + '/webservice/rest/server.php', method: 'post', payload: p, muteHttpExceptions: true }; });
  var out = [];
  for (var i = 0; i < reqs.length; i += 20) UrlFetchApp.fetchAll(reqs.slice(i, i + 20)).forEach(function (r) {
    var j; try { j = JSON.parse(r.getContentText()); } catch (e) { j = { exception: 1, message: 'moodle sent something unreadable' }; } out.push(j); });
  return out;
}
function moodlePullNow_() {
  var P = PropertiesService.getScriptProperties(), token = P.getProperty('MOODLE_TOKEN'), site = P.getProperty('MOODLE_SITE');
  if (!token || !site) throw new Error('no moodle key saved');
  var one = function (fn, p) { var j = moodleCalls_(site, token, [[fn, p]])[0]; if (j && j.exception) throw new Error(j.message || j.errorcode); return j; };
  var me = one('core_webservice_get_site_info'), uid = me.userid;
  var cs = one('core_enrol_get_users_courses', { userid: uid }).filter(function (c) { return c.visible !== 0; });
  // course codes: keep whatever the last pull worked out (the app maps them to the tracker's codes); new courses get a best guess
  var old = readMoodle_().rows, OLD = {}; old.forEach(function (r) { if (r.kind === 'course') OLD[r.key] = { code: r.code, mapped: r.data && r.data.mapped }; });
  var codeOf = function (c) { if (OLD[c.id]) return OLD[c.id]; var m = String(c.shortname || c.fullname).match(/^([A-Za-z]{1,4})\s*(\d{3})/); return { code: m ? m[1].toLowerCase() + m[2] : String(c.shortname).toLowerCase().replace(/\s+/g, ''), mapped: false }; };
  var rows = [], R = function (o) { var r = MOODLE_COLS_.map(function (k) { return o[k] == null ? '' : o[k]; }); rows.push(r); return r; }, CODE = {}, cid = {}, SUBQ = [];
  cs.forEach(function (c, i) { var m = codeOf(c); CODE[c.id] = m.code; cid['courseids[' + i + ']'] = c.id;
    R({ kind: 'course', key: c.id, course: c.id, code: m.code, title: c.fullname, url: site + '/course/view.php?id=' + c.id, data: { mapped: !!m.mapped, short: c.shortname } }); });
  var forums = one('mod_forum_get_forums_by_courses', cid);
  forums.forEach(function (f) { R({ kind: 'forum', key: f.id, course: f.course, code: CODE[f.course], title: f.name, who: f.type, url: site + '/mod/forum/view.php?f=' + f.id }); });
  var dres = moodleCalls_(site, token, forums.map(function (f) { return ['mod_forum_get_forum_discussions', { forumid: f.id, page: 0, perpage: 100 }]; }));
  var discs = []; dres.forEach(function (j, i) { ((j && j.discussions) || []).forEach(function (d) { discs.push({ f: forums[i], d: d }); }); });
  var withReps = discs.filter(function (x) { return x.d.numreplies > 0; });
  var rres = moodleCalls_(site, token, withReps.map(function (x) { return ['mod_forum_get_discussion_posts', { discussionid: x.d.discussion }]; })), REPS = {};
  rres.forEach(function (j, i) { REPS[withReps[i].d.discussion] = ((j && j.posts) || []).filter(function (p) { return p.hasparent; }).sort(function (a, b) { return a.timecreated - b.timecreated; })
    .map(function (p) { return { who: p.author && p.author.fullname, time: p.timecreated * 1000, msg: p.message }; }); });
  discs.forEach(function (x) { var f = x.f, d = x.d;
    R({ kind: 'post', key: d.discussion, course: f.course, code: CODE[f.course], parent: f.id, title: d.subject || d.name, who: d.userfullname, time: d.created * 1000, url: site + '/mod/forum/discuss.php?d=' + d.discussion, data: { msg: d.message, replies: REPS[d.discussion] || [], n: d.numreplies } }); });
  var both = moodleCalls_(site, token, [['mod_assign_get_assignments', cid], ['mod_quiz_get_quizzes_by_courses', cid]]), INFO = {};
  ((both[0] && both[0].courses) || []).forEach(function (c) { (c.assignments || []).forEach(function (a) { INFO['assign' + a.id] = { due: a.duedate ? a.duedate * 1000 : null, max: a.grade > 0 ? a.grade : null }; }); });
  ((both[1] && both[1].quizzes) || []).forEach(function (q) { INFO['quiz' + q.id] = { due: q.timeclose ? q.timeclose * 1000 : null, max: q.grade > 0 ? q.grade : null }; });
  var strip = function (h) { return String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); };
  var gres = moodleCalls_(site, token, cs.map(function (c) { return ['gradereport_user_get_grade_items', { courseid: c.id, userid: uid }]; }));
  gres.forEach(function (g, ci) { var c = cs[ci], items = (((g && g.usergrades) || [])[0] || {}).gradeitems || [];
    items.filter(function (x) { return x.itemtype !== 'course' && x.itemtype !== 'category'; }).forEach(function (x) {
      var inf = INFO[(x.itemmodule || '') + x.iteminstance] || {}, pct = parseFloat(String(x.percentageformatted || '').replace(/[^\d.\-]/g, ''));
      var raw = x.graderaw == null ? null : Number(x.graderaw), max = inf.max || (raw != null && pct > 0 ? Math.round(raw / pct * 10000) / 100 : null);
      var near = inf.due && inf.due > Date.now() - 21 * 864e5 && inf.due < Date.now() + 14 * 864e5;   // only these get a "turned in?" check
      var row = R({ kind: 'item', key: 'g' + x.id, course: c.id, code: CODE[c.id], title: x.itemname || '–', who: x.itemmodule || 'manual', time: x.gradedategraded ? x.gradedategraded * 1000 : '', due: inf.due, grade: raw, max: max, pct: isNaN(pct) || raw == null ? null : pct,
        url: x.cmid ? site + '/mod/' + x.itemmodule + '/view.php?id=' + x.cmid : site + '/grade/report/user/index.php?id=' + c.id, data: { fb: strip(x.feedback).slice(0, 2000) } });
      if (near && (x.itemmodule === 'assign' || x.itemmodule === 'quiz')) SUBQ.push({ row: row, mod: x.itemmodule, id: x.iteminstance }); }); });
  // turned in? one call per assignment or quiz due around now
  if (SUBQ.length) { var di = MOODLE_COLS_.indexOf('data'), sres = moodleCalls_(site, token, SUBQ.map(function (q) { return q.mod === 'assign' ? ['mod_assign_get_submission_status', { assignid: q.id }] : ['mod_quiz_get_user_attempts', { quizid: q.id, status: 'finished' }]; }));
    sres.forEach(function (s, i) { if (!s || s.exception) return; var q = SUBQ[i], d = q.row[di] || (q.row[di] = {});
      if (q.mod === 'assign') { var sub = s.lastattempt && (s.lastattempt.submission || s.lastattempt.teamsubmission); if (sub) { d.sub = sub.status || ''; d.subAt = sub.timemodified ? sub.timemodified * 1000 : ''; } }
      else { var at = (s.attempts || []).sort(function (a, b) { return (b.timefinish || 0) - (a.timefinish || 0); }); d.sub = at.length ? 'submitted' : 'new'; if (at.length && at[0].timefinish) d.subAt = at[0].timefinish * 1000; } }); }
  var res = moodleSave_({ rows: rows, pulled: Date.now() });
  P.deleteProperty('MOODLE_ERR');
  return res;
}

// a pull right now, from the clock button or when an app opens with old data; the hourly timer carries on as usual
function moodlePullOnce_() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: true, busy: true };   // one already running: its result arrives the same way
  try { var r = moodlePullNow_(); return { ok: true, pulled: Number(PropertiesService.getScriptProperties().getProperty('MOODLE_PULLED')) || Date.now(), rows: r && r.rows }; }
  catch (e) { var m = String(e && e.message || e).slice(0, 300); PropertiesService.getScriptProperties().setProperty('MOODLE_ERR', m); return { error: m }; }
  finally { lock.releaseLock(); }
}
