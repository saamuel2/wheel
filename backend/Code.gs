/**
 * Assignment Tracker — app backend (v3)
 * Serves both apps (app.html on the phone, desktop.html on the computer).
 * Needs Grades.gs (the grading engine) in the same Apps Script project.
 *
 * The connection key is kept in Script Properties (Project Settings → Script properties → TOKEN),
 * so this file can live in the public GitHub repo without exposing it.
 */

// ====== SETTINGS ======
var SHEET_ID   = '1qtYm2XQwOKEK4u-cE_PcxbEWTcJYpa8EZ-6ceO_hwJ0';   // fall 2026: used only when the home sheet can't be read
var HOME_ID    = '19dC2hjuPzw-USwoIIA39WP76OMFTIDdsoyB9ACfRLpA';
var TEMPLATE_ID = '1T-K5Ld4sishvvzBBASMTBEpUvgGCUD7OO7JEoPcY7NY';   // "assignments template": every new semester is a copy of it
var APP_FOLDER_ID = '1837DdBvueT2SiSIaMz3VsiYqhw3rEiNb';             // Drive folder "assignments app"   // "assignments home": Semesters (every term) + GPA (finished courses)
// your main calendar (always included): the CAL_ID script property if set, else your Google account's own calendar
function calId_() { var p = PropertiesService.getScriptProperties().getProperty('CAL_ID'); if (p) return p; try { return CalendarApp.getDefaultCalendar().getId(); } catch (e) { return ''; } }
// "next up" shows every calendar that's checked in Google Calendar's sidebar. To limit it, add a script property
// CALENDARS with the calendar names to include, separated by commas.
var TZ         = 'America/New_York';
var EVENT_DAYS = 30;                       // how far ahead the calendar list looks
// ======================

// ---------- semesters (home sheet → Semesters: id · name · sheet id · first day · last day of classes · last exam day · status · gpa term) ----------
function ymdOut_(v) { if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd'); var s = str_(v); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function readTerms_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('terms_v1'); if (hit) return JSON.parse(hit);
  var sh = homeSS_().getSheetByName('Semesters'), last = sh ? sh.getLastRow() : 0, out = [];
  if (last >= 2) sh.getRange(2, 1, last - 1, 8).getValues().forEach(function (r) {
    var id = str_(r[0]); if (!id) return;
    out.push({ id: id, name: str_(r[1]) || id, sheet: str_(r[2]), start: ymdOut_(r[3]), ldoc: ymdOut_(r[4]), exams: ymdOut_(r[5]), status: str_(r[6]).toLowerCase(), gpaTerm: str_(r[7]) });
  });
  // current = the latest term with a sheet whose first day has come (a new term takes over on its first day)
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), cur = null;
  out.forEach(function (t) { if (t.sheet && t.start && t.start <= today && (!cur || t.start > cur.start)) cur = t; });
  if (!cur) out.forEach(function (t) { if (t.status === 'current') cur = t; });
  if (!cur) out.forEach(function (t) { if (t.sheet && t.start && (!cur || t.start < cur.start)) cur = t; });   // only semesters that haven't started yet (a new account): the soonest one
  out.forEach(function (t) { if (t === cur) t.status = 'current'; else if (t.status === 'current') t.status = ''; });
  try { cache.put('terms_v1', JSON.stringify(out), 120); } catch (x) {}
  return out;
}
// finish a semester: its official letters go to the home sheet's GPA tab (one row per course, updated if it's
// already there), and the semester is marked finished. Running it again later just corrects the rows.
var LETTER_GP_ = { 'A+': 4.333, 'A': 4, 'A-': 3.667, 'B+': 3.333, 'B': 3, 'B-': 2.667, 'C+': 2.333, 'C': 2, 'C-': 1.667, 'D+': 1.333, 'D': 1, 'D-': 0.667, 'F': 0 };
function gpaCode_(c) { var m = /^([a-z]+)\s*(\d+[a-z]?)$/i.exec(str_(c)); return m ? m[1].toUpperCase() + ' ' + m[2].toUpperCase() : str_(c).toUpperCase(); }
function termFinish_(b) {
  var t = null; readTerms_().forEach(function (x) { if (x.id === b.term) t = x; });
  if (!t) return { ok: false, error: 'unknown semester' };
  var rows = b.rows || [], bad = [];
  rows.forEach(function (r) { var L = str_(r.letter).toUpperCase(); if (!(L in LETTER_GP_) && L !== 'S' && L !== 'U') bad.push(str_(r.code)); });
  if (!rows.length) return { ok: false, error: 'no courses' };
  if (bad.length) return { ok: false, error: 'check the letter for ' + bad.join(', ') };
  var hs = homeSS_(), sh = hs.getSheetByName('GPA'), last = sh.getLastRow(), have = last >= 2 ? sh.getRange(2, 1, last - 1, 3).getValues() : [], term = t.gpaTerm || t.id.toUpperCase();
  var norm = function (c) { return str_(c).replace(/\s+/g, '').toLowerCase(); };
  rows.forEach(function (r) {
    var L = str_(r.letter).toUpperCase(), hrs = cellIn_(r.hours), gp = LETTER_GP_[L], grade = cellIn_(r.grade);
    var vals = [gpaCode_(r.code), str_(r.name), term, hrs === '' ? '' : hrs, grade === '' ? '' : grade, L, gp == null ? '' : gp, gp == null || hrs === '' ? 0 : Math.round(gp * hrs * 1000) / 1000];
    var at = -1; have.forEach(function (h, i) { if (at < 0 && norm(h[0]) === norm(r.code) && str_(h[2]).toUpperCase() === term) at = i; });
    if (at >= 0) sh.getRange(at + 2, 1, 1, 8).setValues([vals]); else { sh.appendRow(vals); have.push([vals[0], vals[1], term]); }
  });
  var sem = hs.getSheetByName('Semesters'), sv = sem.getRange(2, 1, Math.max(sem.getLastRow() - 1, 1), 1).getValues();
  sv.forEach(function (x, i) { if (str_(x[0]) === t.id) sem.getRange(i + 2, 7).setValue('finished'); });
  CacheService.getScriptCache().remove('terms_v1');
  return { ok: true, history: readGpaHistory_(), terms: readTerms_() };
}
// new semester: copy the template, add its week dividers, list it on the home sheet
function termIdFor_(name, taken) {
  var m = /^(fall|spring|summer|winter)\s*(\d?)\s+(\d{4})$/i.exec(name.trim()), base;
  if (m) base = m[1].charAt(0).toLowerCase() + (m[2] || '') + m[3].slice(2);
  else base = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'term';
  var id = base, n = 2; while (taken.indexOf(id) > -1) id = base + '-' + n++;
  return id;
}
function dividerName_(label) { var pad = Math.max(3, Math.round((50 - label.length) / 2)); return Array(pad + 1).join('─') + ' ' + label + ' ' + Array(pad + 1).join('─'); }
function termNew_(b) {
  var name = str_(b.name).toLowerCase(), start = str_(b.start), ldoc = str_(b.ldoc), exams = str_(b.exams);
  if (!name) return { ok: false, error: 'name needed' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(ldoc)) return { ok: false, error: 'dates needed' };
  var list = readTerms_(); if (list.some(function (t) { return t.name.toLowerCase() === name; })) return { ok: false, error: 'that semester already exists' };
  var id = termIdFor_(name, list.map(function (t) { return t.id; }));
  var copy = SpreadsheetApp.openById(TEMPLATE_ID).copy(name), sid = copy.getId(), moved = false;
  // (filing it into the assignments app folder needs Drive access the backend doesn't have; it lands in My Drive for now)
  // week dividers: one row dated the Sunday after each week, then the end of the term
  var ymdD = function (s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
  var s0 = ymdD(start); s0.setDate(s0.getDate() - s0.getDay());
  var last = ymdD(exams || ldoc), rows = [], wk = 1;
  for (var d = new Date(s0); ; wk++) {
    var end = new Date(d); end.setDate(end.getDate() + 7);
    if (end > last) { rows.push(['', end, dividerName_('end of ' + name), '\u200e ', '', '', '']); break; }
    rows.push(['', end, dividerName_('end of week ' + wk), '\u200e ', '', '', '']); d = end;
    if (wk > 40) break;
  }
  var ash = copy.getSheetByName('Assignments'); ash.getRange(3, 1, rows.length, 7).setValues(rows);
  var home = homeSS_().getSheetByName('Semesters');
  var gpaTerm = (/^(fall|spring|summer|winter)/i.exec(name) ? name.charAt(0).toUpperCase() : name.slice(0, 3).toUpperCase()) + ((/(\d{4})$/.exec(name) || ['', ''])[1].slice(2));
  home.appendRow([id, name, sid, start, ldoc, exams, '', gpaTerm]);
  CacheService.getScriptCache().remove('terms_v1');
  return { ok: true, term: id, sheet: sid, moved: moved, terms: readTerms_() };
}
// the term a request asks for (?term=f26), else the one marked current; terms without a sheet are history only
function pickTerm_(id) {
  var list = []; try { list = readTerms_(); } catch (err) { list = []; }
  var t = null;
  for (var i = 0; i < list.length; i++) if (id && list[i].id === id) t = list[i];
  if (!t) for (var j = 0; j < list.length; j++) if (list[j].status === 'current') t = list[j];
  if (!t) t = { id: '', name: '', sheet: SHEET_ID, status: 'current' };
  return { list: list, term: t };
}
function homeSS_() { return SpreadsheetApp.openById(HOME_ID); }
// your Google name + photo, copied to the home sheet's Profile tab by the "assignments profile" script
function readProfile_() { var sh = homeSS_().getSheetByName('Profile'); if (!sh) return null; var v = sh.getRange(2, 1, 1, 4).getValues()[0], tr = [];
  try { tr = JSON.parse(String(v[2] || '[]')) || []; } catch (e) { tr = []; }
  return str_(v[0]) || str_(v[1]) || str_(v[3]) || tr.length ? { name: str_(v[0]), photo: str_(v[3]) || str_(v[1]), google: str_(v[1]), mine: !!str_(v[3]), trackers: tr } : null; }   // photo: the one sam uploaded (column D) if any, else his google one
// trackers (swipes, plus swipes, …): a list in the Profile tab's third column, the same shape the friends' apps keep in their Drive file
function cleanTrackers_(list) { return (Array.isArray(list) ? list : []).slice(0, 12).map(function (t) { var st = Math.max(0, Math.min(100000, Number(t.start) || 0)); return { id: String(t.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 16) || Utilities.getUuid().slice(0, 8), name: String(t.name || '').trim().slice(0, 30) || 'budget', unit: t.unit === '$' ? '$' : 'n', start: st, left: Math.max(0, Math.min(100000, t.left == null ? st : Number(t.left) || 0)) }; }); }
function trackersSave_(tr) { var ss = homeSS_(), sh = ss.getSheetByName('Profile'); if (!sh) { sh = ss.insertSheet('Profile'); sh.getRange(1, 1, 1, 3).setValues([['name', 'photo', 'trackers']]).setFontWeight('bold'); }
  if (sh.getRange(1, 3).getValue() !== 'trackers') sh.getRange(1, 3).setValue('trackers').setFontWeight('bold'); sh.getRange(2, 3).setValue(JSON.stringify(tr)); return { ok: true, trackers: tr }; }
function trackersSet_(b) { return trackersSave_(cleanTrackers_(b.trackers)); }
function trackerAdd_(b) { var p = readProfile_() || {}, tr = cleanTrackers_(p.trackers), t = tr.filter(function (x) { return x.id === String(b.id); })[0]; if (!t) return { ok: false, error: 'no such tracker' };
  t.left = Math.max(0, Math.min(100000, Math.round((t.left + (Number(b.delta) || 0)) * 100) / 100)); return trackersSave_(tr); }
function termSheet_(t) { return SpreadsheetApp.openById(t.sheet || SHEET_ID); }

function token_() { return PropertiesService.getScriptProperties().getProperty('TOKEN') || ''; }

// Once a week is over (Monday 00:00 onward) its "end of week" divider row gets a tick in A and a 1 in the grade column.
// Runs whenever the apps sync (at most once an hour) — nothing to install.
function closeWeeks_(ss) {
  var cache = CacheService.getScriptCache(), today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), ck = 'wk_closed_' + ss.getId().slice(0, 12) + today + '_' + new Date().getHours();
  if (cache.get(ck)) return 0;
  var sh = ss.getSheetByName('Assignments'), last = sh.getLastRow(), n = 0; if (last < 3) return 0;
  var v = sh.getRange(3, 1, last - 2, 6).getValues();
  for (var i = 0; i < v.length; i++) {
    var name = str_(v[i][2]); if (name.indexOf('────') < 0 || name.indexOf('semester') > -1) continue;
    var dy = cellYmd_(v[i][1], ss); if (!dy || dy >= today) continue;
    if (v[i][0] !== true) { sh.getRange(i + 3, 1).setValue(true); n++; }
    if (str_(v[i][5]) === '') { sh.getRange(i + 3, 6).setValue(1); n++; }
  }
  cache.put(ck, '1', 3000);
  return n;
}

// Reads come in as POSTs ({ action: 'read', token, term, part }) so the key never sits in a URL.
// doGet still answers reads for app builds from before 12/13/26 (they update themselves within a minute); writes are POST only.
function doGet(e) { return read_((e && e.parameter) || {}); }
function read_(p) {
  if (!who_(p)) return out_({ error: 'bad token' });
  if (p.part === 'moodle') { try { return out_(readMoodle_()); } catch (err) { return out_({ error: 'moodle: ' + err }); } }   // the Moodle snapshot and Sam's choices about it, loaded on their own
  if (p.part === 'events') {   // calendar loads separately so a slow calendar never holds up the sheet
    var cache = CacheService.getScriptCache(), hit = p.fresh ? null : cache.get('events_v1');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    var r = { v: 3 };
    try { r.events = readEvents_(); r.calendars = CAL_LIST_; } catch (err) { r.error = String(err); }
    var txt = JSON.stringify(r);
    if (!r.error && txt.length < 90000) { try { cache.put('events_v1', txt, 300); } catch (x) {} }
    return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
  }
  var pk = pickTerm_(p.term), res = { v: 3, terms: pk.list, term: pk.term.id }, errors = {};
  if (pk.term.id && !pk.term.sheet) {   // a finished term kept only as GPA history: the report card comes from that
    res.assignments = []; res.courses = []; res.historyOnly = true;
    try { res.history = readGpaHistory_(); } catch (err) { errors.history = String(err); }
    try { res.todo = readTodo_(); } catch (err) { errors.todo = String(err); }
    try { res.notes = readNotes_(homeSS_()); } catch (err) { errors.notes = String(err); }
    res.errors = errors; return out_(res);
  }
  var ss = termSheet_(pk.term);
  try { closeWeeks_(ss); } catch (err) { errors.weeks_close = String(err); }
  try { res.assignments = readAssignments_(ss); } catch (err) { return out_({ error: 'assignments: ' + err }); }
  try { res.courses = readCourseList_(ss); } catch (err) { res.courses = []; errors.courses = String(err); }
  try { res.grades = readGrades_(ss); } catch (err) { errors.grades = String(err); }
  try { res.setup = readCourseSetup_(ss); } catch (err) { errors.setup = String(err); }
  try { res.colors = readColors_(ss); } catch (err) { errors.colors = String(err); }
  try { res.history = readGpaHistory_(); } catch (err) { errors.history = String(err); }
  try { var hs = homeSS_(); res.notes = readNotes_(hs); res.claude = readClaudeAsk_(hs); } catch (err) { errors.notes = String(err); }
  try { res.profile = readProfile_(); } catch (err) { errors.profile = String(err); }
  try { res.attendance = readAttendance_(ss); } catch (err) { errors.attendance = String(err); }
  try { res.weeks = readWeeks_(ss); } catch (err) { errors.weeks = String(err); }
  try { res.ra = readRA_(ss); } catch (err) { errors.ra = String(err); }
  try { res.todo = readTodo_(); } catch (err) { errors.todo = String(err); }
  res.errors = errors;
  return out_(res);
}

function doPost(e) {
  var b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad request' }); }
  if (b && b.action === 'read') return read_(b);   // reads skip the write lock
  if (b && b.action === 'news') return out_(news_(b));
  if (b && b.action === 'news_text') { try { return out_(newsText_(b)); } catch (err) { return out_({ ok: false, error: 'couldn’t open the article' }); } }   // an article's opening, for the drawer   // campus news (Social.gs): headlines only, cached, no lock
  if (b && b.action === 'pad_get') { try { return out_(padGet_(b)); } catch (err) { return out_({ ok: false, error: String(err) }); } }   // the shared sketchpad: a read, polled while it's on screen
  if (b && b.action === 'social') { try { return out_(social_(b)); } catch (err) { return out_({ ok: false, error: String(err) }); } }   // friends, the race and letters: a read
  return write_(function () { return b; });
}

function write_(parse) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var b = parse();
    if (b.action === 'invited') return out_(invited_(b));     // friends (Accounts.gs): their data stays in their own Drive
    if (b.action === 'feedback') return out_(feedback_(b));
    if (b.action === 'invite_request') return out_(inviteRequest_(b));   // the landing page's "ask for an invite" form
    if (b.action === 'schools') return out_(schools_());                  // which schools can ask (unc is off until sam turns it on)
    // friends, the weekly race and letters (Social.gs): sam by his key, friends by their google sign-in
    if (b.action === 'my_photo') return out_(myPhoto_(b));   // your own profile photo (Accounts.gs)
    if (b.action === 'friend_add') return out_(friendAdd_(b));
    if (b.action === 'friend_ok') return out_(friendOk_(b));
    if (b.action === 'friend_remove') return out_(friendRemove_(b));
    if (b.action === 'week_set') return out_(weekSet_(b));
    if (b.action === 'letter_send') return out_({ ok: false, error: 'letters are gone: write on your shared board instead' });   // private letters removed 12/18; the shared pad is the only way to talk
    if (b.action === 'pad_add') return out_(padAdd_(b));
    if (b.action === 'pad_undo') return out_(padUndo_(b));
    if (b.action === 'pad_erase') return out_(padErase_(b));
    if (b.action === 'pad_edit') return out_(padEdit_(b));
    if (b.action === 'pad_clear') return out_(padClear_(b));
    if (b.action === 'letter_read') return out_(letterRead_(b));
    if (!who_(b)) return out_({ ok: false, error: 'bad token' });
    if (b.action === 'schools_set') return out_(schoolsSet_(b));
    if (b.action === 'landing_set') return out_(landingSet_(b));
    if (b.action === 'requests') return out_(requestsList_());
    if (b.action === 'request_dismiss') return out_(requestDismiss_(b));
    if (b.action === 'invite') return out_(invite_(b));
    if (b.action === 'invite_send') return out_(typeof inviteSend_ === 'function' ? inviteSend_(b) : { ok: false, error: 'not-yet' });   // Mail.gs arrives once sam allows sending email
    if (b.action === 'users') return out_(usersList_());
    if (b.action === 'user_remove') return out_(userRemove_(b));
    if (b.action === 'user_pause') return out_(userPause_(b));
    if (b.action === 'friend_feedback') return out_(friendFeedback_());
    if (b.action === 'profile_set') return out_(profileSet_(b));
    if (b.action === 'trackers_set') return out_(trackersSet_(b));
    if (b.action === 'tracker_add') return out_(trackerAdd_(b));
    if (b.action === 'term_new') return out_(termNew_(b));
    if (b.action === 'term_finish') return out_(termFinish_(b));
    // feedback lives on the home sheet (one list for every semester)
    if (b.action === 'note_add') return out_(noteAdd_(homeSS_(), b));
    if (b.action === 'note_done') return out_(noteDone_(homeSS_(), b));
    if (b.action === 'claude_ask') return out_(claudeAsk_(homeSS_(), b));
    // moodle lives on the home sheet too
    if (b.action === 'moodle_save') return out_(moodleSave_(b));
    if (b.action === 'canvas_save') return out_(moodleSave_({ rows: b.rows, pulled: b.pulled, site: b.site, src: 'canvas' }));   // from the chrome helper or the open app
    if (b.action === 'moodle_state') return out_(moodleState_(b));
    if (b.action === 'moodle_states') return out_(moodleStates_(b));
    if (b.action === 'moodle_key') return out_(moodleKey_(b));
    if (b.action === 'moodle_pull') return out_(moodlePullOnce_());
    var tk = pickTerm_(b.term).term;
    if (tk.id && !tk.sheet) return out_({ ok: false, error: 'this semester has no sheet' });
    var ss = termSheet_(tk);
    switch (b.action) {
      case 'done':   return out_(setDone_(ss, b, true));
      case 'undone': return out_(setDone_(ss, b, false));
      case 'edit':   return out_(editRow_(ss, b));
      case 'add':    return out_(addRow_(ss, b));
      case 'delete': return out_(deleteRow_(ss, b));
      case 'add_many': return out_(addMany_(ss, b));
      case 'absence_add':    return out_(absenceAdd_(ss, b));
      case 'absence_remove': return out_(absenceRemove_(ss, b));
      case 'ra_done': return out_(raDone_(ss, b));
      case 'note_add': return out_(noteAdd_(ss, b));
      case 'note_done': return out_(noteDone_(ss, b));
      case 'claude_ask': return out_(claudeAsk_(ss, b));
      case 'sheet_sort': return out_(sheetSort_(ss, b));
      case 'task_add':  return out_(taskAdd_(b));
      case 'task_done': return out_(taskDone_(b));
      case 'course_save': return out_(courseSave_(ss, b));
      case 'course_add': return out_(courseAdd_(ss, b));
      default: return out_({ ok: false, error: 'unknown action' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function str_(v) { return String(v == null ? '' : v).replace(/[\u200e\u200f]/g, '').trim(); }
function numv_(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }

// ---------- dates ----------
function ymd_(d, ss) { return Utilities.formatDate(d, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'); }
function ymdToMs_(s) { return Utilities.parseDate(s, TZ, 'yyyy-MM-dd').getTime(); }
function ymdToCell_(s, ss) { return Utilities.parseDate(s, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd'); }
function cellYmd_(v, ss) {
  if (v instanceof Date) return ymd_(v, ss);
  var m = String(v == null ? '' : v).match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!m) return '';
  var y = m[3] ? +m[3] : +Utilities.formatDate(new Date(), TZ, 'yyyy'); if (y < 100) y += 2000;
  return y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
}

// ---------- assignments (the "fall 2026" table: rows from 3; A done, B due, C name, D class, E type, F grade, G out of) ----------
var OUT_COL = 7;    // column G
function readAssignments_(ss) {
  var sh = ss.getSheetByName('Assignments'), last = sh.getLastRow(), list = [];
  if (last < 3) return list;
  var v = sh.getRange(3, 1, last - 2, OUT_COL).getValues(), fx = sh.getRange(3, 6, last - 2, 1).getFormulas();
  for (var i = 0; i < v.length; i++) {
    var name = str_(v[i][2]);
    if (!name || name.indexOf('────') > -1) continue;
    var dy = cellYmd_(v[i][1], ss); if (!dy) continue;
    var g = v[i][5];
    list.push({ r: i + 3, n: name, c: str_(v[i][3]), y: str_(v[i][4]), t: ymdToMs_(dy), d: v[i][0] === true,
      g: numv_(g) != null ? g : (str_(g) === '' ? '' : str_(g)), o: numv_(v[i][OUT_COL - 1]), gf: fx[i][0] || undefined });   // gf: the grade's formula, when it has one
  }
  return list;
}

// week divider rows: "──── end of week N ────" with the food-budget target in the type column
function readWeeks_(ss) {
  var sh = ss.getSheetByName('Assignments'), last = sh.getLastRow(), out = [];
  if (last < 3) return out;
  var v = sh.getRange(3, 1, last - 2, 5).getValues();
  for (var i = 0; i < v.length; i++) {
    var name = str_(v[i][2]); if (name.indexOf('────') < 0) continue;
    var dy = cellYmd_(v[i][1], ss); if (!dy) continue;
    out.push({ t: ymdToMs_(dy), label: name.replace(/─/g, '').trim(), budget: numv_(v[i][4]) });
  }
  return out.sort(function (a, b) { return a.t - b.t; });
}

function readCourseList_(ss) {
  var v = ss.getSheetByName('Config').getRange(2, 1, 10, 4).getValues(), out = [];
  for (var i = 0; i < v.length; i++) if (str_(v[i][0]) && Number(v[i][3]) > 0) out.push(str_(v[i][0]) + ' ' + str_(v[i][1]));
  return out;
}

function lastContentRow_(sh) {
  var last = sh.getLastRow(); if (last < 3) return 2;
  var v = sh.getRange(3, 1, last - 2, 6).getValues();
  for (var i = v.length - 1; i >= 0; i--) for (var c = 1; c < 6; c++) if (v[i][c] !== '' && v[i][c] != null) return i + 3;   // ignore the empty checkbox column: the table pre-fills it with FALSE
  return 2;
}

function locate_(sh, row, match) {
  var last = sh.getLastRow();
  if (row >= 3 && row <= last) {
    var v = sh.getRange(row, 3, 1, 2).getValues()[0];
    if (!match || (str_(v[0]) === str_(match.n) && str_(v[1]) === str_(match.c))) return row;
  }
  if (match && last >= 3) {
    var all = sh.getRange(3, 3, last - 2, 2).getValues();
    for (var i = 0; i < all.length; i++) if (str_(all[i][0]) === str_(match.n) && str_(all[i][1]) === str_(match.c)) return i + 3;
  }
  return -1;
}

function setDone_(ss, b, val) {
  var sh = ss.getSheetByName('Assignments'), r = locate_(sh, Number(b.row), { n: b.n, c: b.c });
  if (r < 0) return { ok: false, error: 'assignment not found' };
  sh.getRange(r, 1).setValue(val);
  return { ok: true, row: r };
}

// "7/8" in the grade box means 7 out of 8: split it so Sheets never reads it as a date (Jul 8)
function splitFrac_(f) {
  if (!f || f.grade == null || isFormula_(f.grade)) return f;
  var m = String(f.grade).trim().match(/^(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/);
  if (m && Number(m[2]) > 0) { f.grade = Number(m[1]); f.outOf = Number(m[2]); }
  return f;
}
// a grade typed as a formula ("=0.985*(52/351)") goes into the sheet as a formula, so the sheet computes it
function isFormula_(g) { return typeof g === 'string' && /^\s*=/.test(g); }
function cellVal_(g) {   // keep "43/50" and "86%" as typed; plain numbers as numbers
  if (g === '' || g == null) return '';
  var s = String(g).trim();
  return (s !== '' && !isNaN(Number(s))) ? Number(s) : s;
}

function writeFields_(sh, r, f, ss) {
  splitFrac_(f);
  if (f.done !== undefined) sh.getRange(r, 1).setValue(!!f.done);
  if (f.due) sh.getRange(r, 2).setValue(ymdToCell_(f.due, ss));
  if (f.name !== undefined) sh.getRange(r, 3).setValue(f.name);
  if (f.className !== undefined) sh.getRange(r, 4).setValue(f.className);
  if (f.type !== undefined) sh.getRange(r, 5).setValue(f.type);
  if (f.grade !== undefined) { var g = cellVal_(f.grade), cell = sh.getRange(r, 6); if (g === '') cell.clearContent(); else if (isFormula_(g)) cell.setFormula(String(g).trim()); else cell.setValue(g); }
  if (f.outOf !== undefined) { var o = cellVal_(f.outOf), oc = sh.getRange(r, OUT_COL); if (o === '') oc.clearContent(); else oc.setValue(o); }
}

function editRow_(ss, b) {
  var sh = ss.getSheetByName('Assignments'), r = locate_(sh, Number(b.row), b.match);
  if (r < 0 && b.alt) r = locate_(sh, Number(b.row), b.alt);   // a retried rename whose first try already landed
  if (r < 0) return { ok: false, error: 'assignment not found' };
  writeFields_(sh, r, b.fields || {}, ss);
  return { ok: true, row: r };
}

function deleteRow_(ss, b) {
  var sh = ss.getSheetByName('Assignments'), r = locate_(sh, Number(b.row), b.match);
  if (r < 0) return { ok: false, error: 'assignment not found' };
  sh.getRange(r, 1, 1, 7).clearContent();   // only A–G: never remove the row itself (other columns hold other things)
  return { ok: true, row: r };
}

function addRow_(ss, b) {
  var sh = ss.getSheetByName('Assignments'), r = lastContentRow_(sh) + 1, f = splitFrac_(b.fields || {});
  if (!f.name || !f.className || !f.due) return { ok: false, error: 'missing fields' };
  if (b.retry && r > 3) {   // the phone retries through dead spots: if an earlier try already wrote this row, don't add it twice
    var have = sh.getRange(3, 2, r - 3, 3).getValues();
    for (var i = have.length - 1; i >= 0; i--) if (str_(have[i][1]) === str_(f.name) && str_(have[i][2]) === str_(f.className) && cellYmd_(have[i][0], ss) === f.due) return { ok: true, row: i + 3, dup: true };
  }
  if (r > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), r - sh.getMaxRows() + 20);
  // one write for the whole row (the Assignments tab is a table, which is picky about cell-by-cell edits)
  var row = [!!f.done, ymdToCell_(f.due, ss), f.name, f.className, f.type || '', cellVal_(f.grade), cellVal_(f.outOf)], why = [];
  try { sh.getRange(r, 1, 1, 7).setValues([row]); return { ok: true, row: r }; } catch (err) { why.push('row: ' + err); }
  // fall back to cell by cell so one stubborn column doesn't lose the whole assignment
  var ok = 0;
  for (var k = 0; k < row.length; k++) {
    try { if (row[k] !== '') { sh.getRange(r, k + 1).setValue(row[k]); ok++; } } catch (err2) { why.push('col ' + (k + 1) + ': ' + err2); }
  }
  if (ok >= 3) return { ok: true, row: r, warn: why.join(' | ') };
  return { ok: false, error: 'couldn’t write row ' + r + ' — ' + why.join(' | ') };
}

// several assignments at once (pasted from Moodle); each { name, className, type, due, outOf }
function addMany_(ss, b) {
  var rows = (b.rows || []).filter(function (f) { return f && f.name && f.className && f.due; }).map(splitFrac_);
  if (!rows.length) return { ok: false, error: 'nothing to add' };
  var sh = ss.getSheetByName('Assignments'), r0 = lastContentRow_(sh) + 1;
  if (r0 + rows.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), r0 + rows.length - sh.getMaxRows() + 20);
  var vals = rows.map(function (f) {
    return [false, ymdToCell_(f.due, ss), f.name, f.className, f.type || '', cellVal_(f.grade)];
  });
  sh.getRange(r0, 1, vals.length, 6).setValues(vals);
  sh.getRange(r0, OUT_COL, vals.length, 1).setValues(rows.map(function (f) { return [cellVal_(f.outOf)]; }));
  sh.getRange(r0, 2, vals.length, 1).setNumberFormat('ddd" "m"/"d');
  return { ok: true, row: r0, added: vals.length };
}

// ---------- RA tab (A done, B task, C due, D notes) ----------
function readRA_(ss) {
  var sh = ss.getSheetByName('RA'); if (!sh) return null;
  var last = sh.getLastRow(); if (last < 2) return [];
  var v = sh.getRange(2, 1, last - 1, 4).getValues(), out = [];
  for (var i = 0; i < v.length; i++) {
    var task = str_(v[i][1]); if (!task) continue;
    var due = v[i][2] instanceof Date ? ymd_(v[i][2], ss) : str_(v[i][2]);
    out.push({ r: i + 2, n: task, due: due, t: /^\d{4}-\d\d-\d\d$/.test(due) ? ymdToMs_(due) : (cellYmd_(due, ss) ? ymdToMs_(cellYmd_(due, ss)) : null), d: v[i][0] === true, note: str_(v[i][3]) });
  }
  return out;
}
function raDone_(ss, b) {
  var sh = ss.getSheetByName('RA'); if (!sh) return { ok: false, error: 'no ra tab' };
  var r = Number(b.row); if (!(r >= 2) || str_(sh.getRange(r, 2).getValue()) !== str_(b.n)) {
    var v = sh.getRange(2, 2, Math.max(sh.getLastRow() - 1, 1), 1).getValues(); r = -1;
    for (var i = 0; i < v.length; i++) if (str_(v[i][0]) === str_(b.n)) { r = i + 2; break; }
  }
  if (r < 0) return { ok: false, error: 'task not found' };
  sh.getRange(r, 1).setValue(!!b.done);
  return { ok: true, row: r };
}

// ---------- to-do list = your Google Tasks (default list) ----------
// Needs the Tasks service: in the Apps Script editor, Services (+) → Google Tasks API → Add.
function readTodo_() {
  if (typeof Tasks === 'undefined') return null;                 // service not switched on yet
  var res = Tasks.Tasks.list('@default', { showCompleted: true, showHidden: true, maxResults: 100 }), out = [];
  var weekAgo = Date.now() - 7 * 864e5;
  (res.items || []).forEach(function (t) {
    if (!t.title) return;
    var done = t.status === 'completed';
    if (done && t.completed && new Date(t.completed).getTime() < weekAgo) return;   // keep the last week of finished ones
    out.push({ id: t.id, n: t.title, d: done, t: t.due ? ymdToMs_(String(t.due).slice(0, 10)) : null, note: t.notes || '' });
  });
  return out;
}
function taskAdd_(b) {
  if (typeof Tasks === 'undefined') return { ok: false, error: 'google tasks is off' };
  var title = String(b.title || '').trim(); if (!title) return { ok: false, error: 'empty task' };
  var t = { title: title }; if (b.due) t.due = b.due + 'T00:00:00.000Z';
  var made = Tasks.Tasks.insert(t, '@default');
  return { ok: true, id: made.id };
}
function taskDone_(b) {
  if (typeof Tasks === 'undefined') return { ok: false, error: 'google tasks is off' };
  Tasks.Tasks.patch(b.done ? { status: 'completed' } : { status: 'needsAction', completed: null }, '@default', String(b.id));
  return { ok: true };
}

// ---------- notes (issues noted on the phone, grade flags from the desktop) → Notes tab ----------
function noteAdd_(ss, b) {
  var text = String(b.text || '').trim(); if (!text) return { ok: false, error: 'empty note' };
  var sh = ss.getSheetByName('Notes');
  if (!sh) { sh = ss.insertSheet('Notes'); sh.appendRow(['when', 'note', 'from', 'resolved']); sh.setFrozenRows(1); }
  sh.appendRow([new Date(Number(b.ts) || Date.now()), text, String(b.from || 'phone'), false]);
  return { ok: true };
}
// open notes (not resolved), shared by the phone and desktop lists; ts = the note's own time, used to find it again
function readNotes_(ss) {
  var sh = ss.getSheetByName('Notes'); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().map(function (r, i) {
    var t = r[0] instanceof Date ? r[0].getTime() : Number(r[0]) || 0;
    return { row: i + 2, t: t, x: str_(r[1]), from: str_(r[2]), done: r[3] === true };
  }).filter(function (n) { return n.x && !n.done; });
}
// resolving a note ticks its "resolved" box (the row stays as a record)
function noteDone_(ss, b) {
  var sh = ss.getSheetByName('Notes'); if (!sh) return { ok: true };
  var notes = readNotes_(ss), ts = Number(b.ts), text = str_(b.text);
  var n = notes.filter(function (x) { return (ts && Math.abs(x.t - ts) < 1000 && x.x === text); })[0] || notes.filter(function (x) { return x.x === text; })[0];
  if (!n) return { ok: true, missing: true };
  sh.getRange(n.row, 4).setValue(true);
  return { ok: true };
}

// ---------- sorting the Assignments tab from the app (same orders as the K2/K3/K4 checkboxes in the sheet's Sorting.gs) ----------
// mode: upcoming (open first, from J18 on) · grade (done but ungraded first) · week (from J18 on) · done (done first) · all (by date)
function sheetSort_(ss, b) {
  var sh = ss.getSheetByName('Assignments'), start = 3, last = sh.getLastRow(); if (last < start) return { ok: true };
  var data = sh.getRange(start, 1, last - start + 1, 7).getValues(), n = -1;
  for (var i = 0; i < data.length; i++) {
    if (/Last/.test(String(data[i][1])) || /Last/.test(String(data[i][2]))) break;
    if (data[i].some(function (v) { return v !== '' && v !== null; })) n = i;
  }
  if (n < 0) return { ok: true };
  var rows = data.slice(0, n + 1), range = sh.getRange(start, 1, n + 1, 7);
  var ref = sortDate_(sh.getRange(18, 10).getValue()).getTime(), mode = String(b.mode || 'upcoming');
  var cmp = function (a, c) {
    var d = sortDate_(a[1]).getTime() - sortDate_(c[1]).getTime(); if (d) return d;
    var x = String(a[3] || '').trim().toLowerCase().localeCompare(String(c[3] || '').trim().toLowerCase()); if (x) return x;
    return String(a[4] || '').trim().toLowerCase().localeCompare(String(c[4] || '').trim().toLowerCase());
  };
  var byRef = function (arr) { var aft = [], bef = []; arr.forEach(function (r) { (sortDate_(r[1]).getTime() >= ref ? aft : bef).push(r); }); return aft.sort(cmp).concat(bef.sort(cmp)); };
  var split = function (test) { var y = [], no = []; rows.forEach(function (r) { (test(r) ? y : no).push(r); }); return [y, no]; };
  var out;
  if (mode === 'grade') { var g = split(function (r) { return r[0] === true && (r[5] === '' || r[5] == null); }); out = g[0].sort(cmp).concat(g[1].sort(cmp)); }
  else if (mode === 'week') out = byRef(rows);
  else if (mode === 'done') { var dn = split(function (r) { return r[0] === true; }); out = dn[0].sort(cmp).concat(dn[1].sort(cmp)); }
  else if (mode === 'all') out = rows.slice().sort(cmp);
  else { var up = split(function (r) { return r[0] !== true; }); out = byRef(up[0]).concat(byRef(up[1])); }
  var blank = function (r) { return String(r[2] || '').trim() === '' && !(r[1] instanceof Date) && String(r[1] || '').trim() === ''; };
  out = out.filter(function (r) { return !blank(r); }).concat(out.filter(blank));   // empty rows always go last
  range.setValues(out);
  // column C: bold italic for big items (PR/EX/ES/FI/GP), italic for quizzes — same as the sheet's own sorts
  var w = [], st = [];
  out.forEach(function (r) { var t = String(r[4] || '').toUpperCase(), big = /PR|EX|ES|FI|GP/.test(t); w.push([big ? 'bold' : 'normal']); st.push([big || /QZ/.test(t) ? 'italic' : 'normal']); });
  var cc = range.offset(0, 2, out.length, 1); cc.setFontFamily('Arial'); cc.setFontWeights(w); cc.setFontStyles(st);
  return { ok: true, rows: out.length };
}
function sortDate_(v) {
  if (!v) return new Date(0); if (v instanceof Date) return v;
  var s = String(v).trim(), d = new Date(s); if (!isNaN(d.getTime())) return d;
  var m = s.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (m) { var y = m[3] ? parseInt(m[3], 10) : new Date().getFullYear(); if (y < 100) y += 2000; return new Date(y, parseInt(m[1], 10) - 1, parseInt(m[2], 10)); }
  return new Date(0);
}

// asking Claude to work through the open notes: Notes!F1:G2 hold the request and the last run.
// A scheduled Claude task checks G1 every few hours; when it's set, it works the open notes, then clears G1 and stamps G2.
function readClaudeAsk_(ss) {
  var sh = ss.getSheetByName('Notes'); if (!sh) return { asked: null, last: null };
  var v = sh.getRange(1, 7, 2, 1).getValues(), ms = function (x) { return x instanceof Date ? x.getTime() : (Number(x) || null); };
  return { asked: ms(v[0][0]), last: ms(v[1][0]) };
}
function claudeAsk_(ss, b) {
  var sh = ss.getSheetByName('Notes'); if (!sh) return { ok: false, error: 'no notes tab' };
  sh.getRange(1, 6, 2, 1).setValues([['claude asked'], ['claude last ran']]);
  sh.getRange(1, 7).setValue(b.cancel ? '' : new Date());
  return { ok: true, claude: readClaudeAsk_(ss) };
}

// ---------- GPA Tracker (finished terms, for "overall gpa"): GPA tab A Code · B Course · C Term · D Hours · E Grade · F Letter · G GPA ----------
var GPA_TRACKER_ID = '17P2OQ84GTFRNtUm-UXUHRPWTA69SyYUkgVlFPdyA6Kc';
function readGpaHistory_() {   // the home sheet's GPA tab (copied from the GPA Tracker 11/22/2026); the tracker is the fallback
  var sh = null; try { sh = homeSS_().getSheetByName('GPA'); } catch (err) { sh = null; }
  if (!sh) sh = SpreadsheetApp.openById(GPA_TRACKER_ID).getSheetByName('GPA');
  if (!sh) return [];
  var last = sh.getLastRow(), out = [];
  if (last < 2) return out;
  sh.getRange(2, 1, last - 1, 7).getValues().forEach(function (r) {
    var code = str_(r[0]); if (!code || str_(r[2]) === '') return;
    out.push({ code: code, name: str_(r[1]), term: str_(r[2]), hours: numv_(r[3]), grade: numv_(r[4]), letter: str_(r[5]), gp: numv_(r[6]) });
  });
  return out;
}

// ---------- course settings (settings → courses) ----------
// Name + credits live on Config; the grading rule is this course's row in the Rules course table (A4:T13)
// plus its rows in the category table (A17:N). Values go out exactly as the sheet holds them.
var RULES_COURSE_ROW = 4, RULES_COURSE_N = 10, RULES_CAT_ROW = 17;
function cellOut_(v) { return (typeof v === 'number' || typeof v === 'boolean') ? v : (v instanceof Date ? '' : str_(v)); }
function cellIn_(v) { if (v === '' || v == null) return ''; if (typeof v === 'number') return v; var s = String(v).trim(); return s !== '' && !isNaN(Number(s)) ? Number(s) : s; }
// ---------- the grades tab (one block per course; replaces Rules + Grades) ----------
function gradesTab_(ss) {
  var list = ss.getSheets();
  for (var i = 0; i < list.length; i++) {
    var n = list[i].getName().toLowerCase();
    if ((n === 'grades' || n === 'grades (new)') && /^grade by:/i.test(str_(list[i].getRange(2, 4).getValue()))) return list[i];
  }
  return null;
}
function gradesSheet_(ss) {   // the grades tab, or a new term's empty one ("course/category" in A1)
  var gt = gradesTab_(ss); if (gt) return gt;
  var g = ss.getSheetByName('Grades'); return g && /^course\/category$/i.test(str_(g.getRange(1, 1).getValue())) ? g : null;
}
var COLOR_COL = 16;   // Config!P: each course's color (set when a course is added in the app)
var FULL_COL = 17;    // Config!Q: the course's full (official) name, for the gpa record
function readColors_(ss) {
  var cfg = ss.getSheetByName('Config'), out = {}; if (!cfg) return out;
  cfg.getRange(2, 1, 10, COLOR_COL).getValues().forEach(function (r) { var c = str_(r[0]).toLowerCase(), col = str_(r[COLOR_COL - 1]); if (c && /^#[0-9a-f]{6}$/i.test(col)) out[c] = col.toLowerCase(); });
  return out;
}
function readBlocks_(sh) {
  var last = Math.max(sh.getLastRow(), 2);
  return blocksFromSheet_(sh.getRange(1, 1, last, 1).getValues(), sh.getRange(1, 4, last, 8).getValues());
}
function cfgInfo_(ss, code) {
  var cfg = ss.getSheetByName('Config').getRange(2, 1, 10, FULL_COL).getValues(), c = null;
  cfg.forEach(function (x, j) { if (str_(x[0]).toLowerCase() === code) c = { row: j + 2, name: str_(x[1]), full: str_(x[FULL_COL - 1]), credits: cellOut_(x[3]) }; });
  return c;
}
function setupFromBlocks_(ss, sh) {
  var blocks = readBlocks_(sh), have = {}; blocks.forEach(function (b) { have[b.code] = 1; });
  // courses listed on Config without grading rules yet ("–" until they're set up)
  var bare = []; ss.getSheetByName('Config').getRange(2, 1, 10, 4).getValues().forEach(function (x, j) {
    var c = str_(x[0]).toLowerCase(); if (c && /^[a-z]+\d/.test(c) && !have[c]) bare.push({ code: c, layout: 'blocks', cfg: { row: j + 2, name: str_(x[1]), credits: cellOut_(x[3]) }, head: {}, cats: [], bare: true });
  });
  return blocks.map(function (b) {
    return { code: b.code, layout: 'blocks', cfg: cfgInfo_(ss, b.code), row: b.row, head: b.head,
      cats: b.cats.map(function (c) { var o = {}; ['name', 'type', 'weight', 'items', 'combine', 'drop', 'map', 'until', 'other'].forEach(function (k) { o[k] = cellOut_(c[k]); }); return o; }) };
  }).concat(bare);
}
function blockSave_(ss, sh, b) {
  var code = str_(b.code).toLowerCase(), blocks = readBlocks_(sh), cur = blocks.filter(function (x) { return x.code === code; })[0];
  if (!cur) {
    if (!cfgInfo_(ss, code)) return { ok: false, error: code + ' isn’t a course in this semester' };
    var lastA = 1, colA = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
    colA.forEach(function (r, i) { if (str_(r[0])) lastA = i + 1; });
    cur = { code: code, row: lastA === 1 ? 2 : lastA + 2, cats: [], fresh: true };
  }
  var low = function (v) { return str_(v).toLowerCase(); }, isNum = function (v) { return v === '' || typeof v === 'number'; }, bad = [];
  var head = {}; ['grade by', 'entered as', 'final from', 'round to', 'pass at', 'drop lowest across', 'cutoffs'].forEach(function (k) { var v = b.head && b.head[k]; if (v != null && str_(v) !== '') head[k] = str_(v); });
  if (['weights', 'points'].indexOf(low(head['grade by'] || 'weights')) < 0) bad.push('grade by');
  if (['percent', 'points'].indexOf(low(head['entered as'] || 'percent')) < 0) bad.push('entered as');
  head['grade by'] = low(head['grade by'] || 'weights'); head['entered as'] = low(head['entered as'] || 'percent');
  ['round to', 'pass at'].forEach(function (k) { if (head[k] != null && isNaN(Number(head[k]))) bad.push(k); });
  if (head['cutoffs'] && !parseCutoffs_(head['cutoffs'])) bad.push('cutoffs');
  var types = {};
  var cats = (b.cats || []).map(function (c, k) {
    var o = { name: str_(c.name), type: str_(c.type), weight: cellIn_(c.weight), items: cellIn_(c.items), combine: low(c.combine) || 'average',
      drop: cellIn_(c.drop), map: str_(c.map), until: cellIn_(c.until), other: str_(c.other) };
    if (!o.name) bad.push('category ' + (k + 1) + ' name');
    if (!o.type) bad.push((o.name || 'category ' + (k + 1)) + ' type');
    if (types[low(o.type)]) bad.push('type ' + o.type + ' is used twice'); types[low(o.type)] = 1;
    ['weight', 'items', 'drop', 'until'].forEach(function (f) { if (!isNum(o[f])) bad.push(o.name + ' ' + f); });
    if (COMBINE.indexOf(o.combine) < 0) bad.push(o.name + ' combine by');
    return o;
  });
  if (!cats.length) bad.push('at least one category');
  if (bad.length) return { ok: false, error: 'check: ' + bad.join(', ') };
  // a type still used by assignments can't disappear
  var gone = cur.cats.filter(function (c) { return !types[low(c.type)]; }).map(function (c) { return low(c.type); });
  if (gone.length) {
    var ash = ss.getSheetByName('Assignments'), lastA = Math.max(ash.getLastRow(), 3), used = {};
    ash.getRange(3, 4, lastA - 2, 2).getValues().forEach(function (r) { if (low(r[0]) === code) used[low(r[1])] = (used[low(r[1])] || 0) + 1; });
    var busy = gone.filter(function (t) { return used[t]; });
    if (busy.length) return { ok: false, error: busy.map(function (t) { return t.toUpperCase() + ' (' + used[t] + ' assignments)'; }).join(', ') + ' still in use' };
  }
  var nb = { code: code, head: head, cats: cats };
  try { var t = tablesFromBlocks_([nb]), r = rulesFromSheet_(t.courses, t.cats); if (r[0]) Engine.grade(r[0], [], { absences: {} }); }
  catch (err) { return { ok: false, error: 'these rules don’t compute: ' + err }; }
  var rows = blockRows_(nb), need = rows.length, have = cur.fresh ? need : 2 + cur.cats.length, start = cur.row;
  if (cur.fresh && sh.getMaxRows() < start + need + 1) sh.insertRowsAfter(sh.getMaxRows(), start + need + 1 - sh.getMaxRows());
  if (need > have) sh.insertRowsAfter(start + have - 1, need - have);
  else if (need < have) sh.deleteRows(start + need, have - need);
  sh.getRange(start, 1, need, 1).setValues(rows.map(function (r) { return [r[0]]; }));
  sh.getRange(start, 4, need, 8).setValues(rows.map(function (r) { return r.slice(1, 9); }));
  var cf = cfgInfo_(ss, code);
  if (cf && b.cfg) {
    var cfg = ss.getSheetByName('Config');
    if (b.cfg.name != null && str_(b.cfg.name)) cfg.getRange(cf.row, 2).setValue(str_(b.cfg.name));
    if (b.cfg.full != null) cfg.getRange(cf.row, FULL_COL).setValue(str_(b.cfg.full));
    if (b.cfg.credits != null) { var cr = cellIn_(b.cfg.credits); if (!isNum(cr)) return { ok: false, error: 'credit hours must be a number' }; cfg.getRange(cf.row, 4).setValue(cr); }
  }
  return { ok: true };
}

function courseAdd_(ss, b) {
  var code = str_(b.code).toLowerCase().replace(/\s+/g, ''), name = str_(b.name), cr = cellIn_(b.credits), color = str_(b.color).toLowerCase();
  if (!/^[a-z]{1,8}\d{2,4}[a-z]{0,2}$/.test(code)) return { ok: false, error: 'the course code should be the subject letters, then the number, like bch351' };
  if (!name) return { ok: false, error: 'name needed' };
  if (cr !== '' && typeof cr !== 'number') return { ok: false, error: 'credit hours must be a number' };
  var cfg = ss.getSheetByName('Config'), v = cfg.getRange(2, 1, 10, 1).getValues(), row = 0;
  for (var i = 0; i < v.length; i++) { var c = str_(v[i][0]).toLowerCase(); if (c === code) return { ok: false, error: code + ' is already a course' }; if (String(v[i][0]) === '' && !row) row = i + 2; }   // the divider row holds an invisible character, so only a truly empty cell counts
  if (!row) return { ok: false, error: 'this semester is full: 8 courses' };
  cfg.getRange(row, 1, 1, 5).setValues([[code, name, code + ' ' + name, cr, false]]);
  if (/^#[0-9a-f]{6}$/.test(color)) cfg.getRange(row, COLOR_COL).setValue(color);
  if (str_(b.full)) cfg.getRange(row, FULL_COL).setValue(str_(b.full));
  if (b.cats && b.cats.length) { var gs = gradesSheet_(ss); if (gs) { var r = blockSave_(ss, gs, { code: code, head: b.head || {}, cats: b.cats }); if (!r.ok) { cfg.getRange(row, 1, 1, 5).clearContent(); cfg.getRange(row, COLOR_COL).clearContent(); cfg.getRange(row, FULL_COL).clearContent(); return r; } } }
  return { ok: true, code: code };
}
function readCourseSetup_(ss) {
  var gt = gradesSheet_(ss); if (gt) return setupFromBlocks_(ss, gt);
  var rs = ss.getSheetByName('Rules'); if (!rs) return null;
  var cfg = ss.getSheetByName('Config').getRange(2, 1, 10, 4).getValues();
  var cr = rs.getRange(RULES_COURSE_ROW, 1, RULES_COURSE_N, 20).getValues(), last = rs.getLastRow();
  var cats = last >= RULES_CAT_ROW ? rs.getRange(RULES_CAT_ROW, 1, last - RULES_CAT_ROW + 1, 14).getValues() : [];
  var out = [];
  cr.forEach(function (r, i) {
    var code = str_(r[0]).toLowerCase(); if (!code) return;
    var c = null;
    cfg.forEach(function (x, j) { if (str_(x[0]).toLowerCase() === code) c = { row: j + 2, name: str_(x[1]), credits: cellOut_(x[3]) }; });
    out.push({ code: code, cfg: c, rule: { row: i + RULES_COURSE_ROW, vals: r.map(cellOut_) },
      cats: cats.map(function (v, k) { return { row: k + RULES_CAT_ROW, vals: v.map(cellOut_) }; })
        .filter(function (x) { return str_(x.vals[0]).toLowerCase() === code; }) });
  });
  return out;
}
function courseSave_(ss, b) {
  var gt = gradesSheet_(ss); if (gt) return blockSave_(ss, gt, b);
  var code = str_(b.code).toLowerCase(), cur = (readCourseSetup_(ss) || []).filter(function (x) { return x.code === code; })[0];
  if (!cur) return { ok: false, error: 'course ' + code + ' not found on the Rules tab' };
  var rule = (b.rule || []).map(cellIn_), cats = b.cats || [], bad = [];
  var num = function (v) { return v === '' || typeof v === 'number'; }, low = function (v) { return str_(v).toLowerCase(); };
  if (rule.length !== 20) return { ok: false, error: 'course row must have 20 cells' };
  if (low(rule[0]) !== code) return { ok: false, error: 'the course code can’t change here' };
  if (['weighted', 'points'].indexOf(low(rule[1])) < 0) bad.push('method');
  if (['points', 'percent'].indexOf(low(rule[2])) < 0) bad.push('bare numbers are');
  if (['percent', 'grade points'].indexOf(low(rule[3])) < 0) bad.push('final grade from');
  [4, 5, 7].concat([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]).forEach(function (i) { if (!num(rule[i])) bad.push('course column ' + (i + 1)); });
  if (cats.length !== cur.cats.length) return { ok: false, error: 'categories can’t be added or removed here' };
  var rows = cur.cats.map(function (x) { return x.row; });
  cats = cats.map(function (c, k) {
    var vals = (c.vals || []).map(cellIn_);
    if (rows.indexOf(Number(c.row)) < 0 || vals.length !== 14 || low(vals[0]) !== code) bad.push('category row ' + c.row);
    if (!str_(vals[2])) bad.push('category ' + (k + 1) + ' type');
    [3, 4, 5, 9, 10, 11, 12].forEach(function (i) { if (!num(vals[i])) bad.push(str_(vals[1]) + ' column ' + (i + 1)); });
    if (str_(vals[6]) && !(low(vals[6]) in COUNTED_AS)) bad.push(str_(vals[1]) + ' counted as');
    return { row: Number(c.row), vals: vals };
  });
  if (bad.length) return { ok: false, error: 'check: ' + bad.join(', ') };
  try { var r = rulesFromSheet_([rule], cats.map(function (c) { return c.vals; })); if (r[0]) Engine.grade(r[0], [], { absences: {} }); }
  catch (err) { return { ok: false, error: 'these rules don’t compute: ' + err }; }
  var rs = ss.getSheetByName('Rules');
  rs.getRange(cur.rule.row, 1, 1, 20).setValues([rule]);
  cats.forEach(function (c) { rs.getRange(c.row, 1, 1, 14).setValues([c.vals]); });
  if (cur.cfg && b.cfg) {
    var cfg = ss.getSheetByName('Config');
    if (b.cfg.name != null && str_(b.cfg.name)) cfg.getRange(cur.cfg.row, 2).setValue(str_(b.cfg.name));
    if (b.cfg.credits != null) { var cr = cellIn_(b.cfg.credits); if (!num(cr)) return { ok: false, error: 'credit hours must be a number' }; cfg.getRange(cur.cfg.row, 4).setValue(cr); }
  }
  return { ok: true };
}

// ---------- attendance (Attendance: A class, B rule, C… one date per absence) ----------
function readAttendance_(ss) {
  var sh = ss.getSheetByName('Attendance'), v = sh.getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++) {
    var code = str_(v[i][0]); if (!code) continue;
    var dates = [];
    for (var c = 2; c < v[i].length; c++) { var y = cellYmd_(v[i][c], ss); if (y) dates.push(ymdToMs_(y)); }
    out.push({ code: code, rule: str_(v[i][1]), dates: dates });
  }
  return out;
}
function attRow_(sh, code) {
  var v = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues();
  for (var i = 1; i < v.length; i++) if (str_(v[i][0]).toLowerCase() === str_(code).toLowerCase()) return i + 1;
  return -1;
}
function absenceAdd_(ss, b) {
  var sh = ss.getSheetByName('Attendance'), r = attRow_(sh, b.className);
  if (r < 0) return { ok: false, error: 'course not found' };
  var cols = Math.max(sh.getLastColumn(), 3), vals = sh.getRange(r, 3, 1, cols - 2).getValues()[0], free = -1;
  for (var i = 0; i < vals.length; i++) {
    if (cellYmd_(vals[i], ss) === b.date) return { ok: true, dup: true };
    if (free < 0 && (vals[i] === '' || vals[i] == null)) free = i;
  }
  var cell = sh.getRange(r, 3 + (free < 0 ? vals.length : free));
  cell.setValue(ymdToCell_(b.date, ss)); cell.setNumberFormat('ddd" "m"/"d');
  return { ok: true };
}
function absenceRemove_(ss, b) {
  var sh = ss.getSheetByName('Attendance'), r = attRow_(sh, b.className);
  if (r < 0) return { ok: false, error: 'course not found' };
  var cols = Math.max(sh.getLastColumn(), 3), range = sh.getRange(r, 3, 1, cols - 2), vals = range.getValues()[0], keep = [], found = false;
  for (var i = 0; i < vals.length; i++) {
    if (!found && cellYmd_(vals[i], ss) === b.date) { found = true; continue; }
    if (vals[i] !== '' && vals[i] != null) keep.push(vals[i]);
  }
  if (!found) return { ok: true };
  while (keep.length < vals.length) keep.push('');
  range.setValues([keep]);
  return { ok: true };
}

// ---------- grades ----------
// With a Rules tab: the grading engine (Grades.gs) does the math and explains each step.
// Without one (older semester sheets): the v1 Config + Report formulas, unchanged.
function readGrades_(ss) {
  var rulesSh = ss.getSheetByName('Rules'), gt = gradesSheet_(ss);
  return (gt || rulesSh) && typeof Engine !== 'undefined' ? gradesFromEngine_(ss, rulesSh, gt) : readGradesV1_(ss);
}

function gradesFromEngine_(ss, rulesSh, gt) {
  var rules;
  if (gt) { var lastG = Math.max(gt.getLastRow(), 2); rules = rulesFromBlocks_(gt.getRange(1, 1, lastG, 1).getValues(), gt.getRange(1, 4, lastG, 8).getValues()); }
  else { var lastR = Math.max(rulesSh.getLastRow(), 17); rules = rulesFromSheet_(rulesSh.getRange('A4:T13').getValues(), rulesSh.getRange(17, 1, lastR - 16, 14).getValues()); }
  var ash = ss.getSheetByName('Assignments'), lastA = Math.max(ash.getLastRow(), 3);
  var items = itemsFromSheet_(ash.getRange(3, 2, lastA - 2, OUT_COL - 1).getValues());
  var att = ss.getSheetByName('Attendance'), absences = att ? absencesFromSheet_(att.getDataRange().getValues().slice(1)) : {};
  var cfg = ss.getSheetByName('Config').getRange(2, 1, 10, 4).getValues(), info = {};
  cfg.forEach(function (r) { var c = str_(r[0]).toLowerCase(); if (c) info[c] = { name: str_(r[1]), credits: Number(r[3]) || 0 }; });

  var courses = [];
  rules.forEach(function (rule) {
    var g = Engine.grade(rule, items, { absences: absences }), meta = info[rule.code] || { name: rule.code, credits: 0 };
    var counted = g.cats.filter(function (k) { return k.kind === 'normal'; }), total = counted.reduce(function (s, k) { return s + (k.weight || 0); }, 0);
    var cuts = {}; for (var L in rule.cutoffs) if (isFinite(rule.cutoffs[L])) cuts[L] = rule.cutoffs[L];
    courses.push({
      code: rule.code, name: meta.name, credits: meta.credits, points: rule.method === 'points',
      passFail: !!(rule.cutoffs && rule.cutoffs.S != null), scaleGP: !!rule.binCutoffs,
      raw: g.value == null ? null : Math.round(g.value * 10000) / 10000, letter: g.letter || '', gp: g.gp, cuts: cuts,
      cats: g.cats.map(function (k) {
        return { name: k.name, abbr: k.abbr, kind: k.kind, w: k.weight, poss: k.count, graded: k.graded, pct: k.pct,
          extra: ADDON_KINDS_[k.kind] ? (parseFloat(String(sumPct_(rule, k, items)).replace('+', '')) || null) : null, share: k.kind === 'normal' && total ? (k.weight || 0) / total : 0, dropped: k.dropped, notes: k.notes };
      }),
      trace: g.trace,
      rule: jsonSafe_(rule)
    });
  });
  var gpa = Engine.gpa(courses), credits = courses.reduce(function (s, c) { return s + (c.gp != null ? c.credits : 0); }, 0);
  return { engine: true, gpa: gpa == null ? null : Math.round(gpa * 1000) / 1000, credits: credits, courses: courses };
}
// JSON has no Infinity: the app turns "-inf" back into -Infinity before it runs what-if grades
function jsonSafe_(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return v === -Infinity ? '-inf' : v === Infinity ? 'inf' : v; })); }

function readGradesV1_(ss) {
  var cfg = ss.getSheetByName('Config').getRange(1, 1, 11, 15).getValues();
  var rep = ss.getSheetByName('Report').getRange(2, 1, 100, 17).getValues();
  var cutNames = [], ci;
  for (ci = 5; ci <= 10; ci++) cutNames.push(str_(cfg[0][ci]));
  var courses = [], credits = 0;
  for (var i = 1; i < cfg.length; i++) {
    var row = cfg[i], code = str_(row[0]), cr = Number(row[3]);
    if (!code || !(cr > 0)) continue;
    credits += cr;
    var cuts = {}; for (ci = 0; ci < cutNames.length; ci++) if (typeof row[5 + ci] === 'number') cuts[cutNames[ci]] = row[5 + ci];
    var letter = /^[A-F][+-]?$/.test(str_(row[12])) ? str_(row[12]) : null;
    var cats = [], total = 0;
    for (var j = 0; j < rep.length; j++) {
      if (str_(rep[j][4]) !== code || !str_(rep[j][1])) continue;
      var w = Number(rep[j][2]) || 0; total += w;
      cats.push({ name: str_(rep[j][1]).replace(/\(.*?\)/g, '').replace(/\*/g, '').trim(), abbr: str_(rep[j][3]), w: w,
        poss: Number(rep[j][6]) || 0, graded: Number(rep[j][8]) || 0, pct: pctOf_(row[4] === true, rep[j]),
        extra: (w === 0 && numv_(rep[j][14]) != null && (Number(rep[j][8]) || 0) > 0) ? round2_(rep[j][14]) : null, share: 0 });
    }
    cats.forEach(function (k) { k.share = total > 0 ? k.w / total : 0; });
    courses.push({ code: code, name: str_(row[1]), credits: cr, points: row[4] === true, raw: numv_(row[11]) != null ? round2_(row[11]) : null,
      letter: letter, gp: numv_(row[13]), cuts: cuts, cats: cats });
  }
  return { gpa: numv_(cfg[1][14]) != null ? round2_(cfg[1][14]) : null, credits: credits, courses: courses };
}
function pctOf_(points, r) {
  if (points) return (numv_(r[13]) > 0 && numv_(r[14]) != null) ? round2_(100 * r[14] / r[13]) : null;
  return numv_(r[10]) != null ? round2_(r[10]) : null;
}
function round2_(n) { return Math.round(n * 100) / 100; }

// ---------- calendar ("next up") ----------
var CAL_LIST_ = [];
// every calendar you can see (not the hidden ones). "sel" = checked in Google Calendar's sidebar (or named in the CALENDARS property);
// the apps use it as the default and let you switch each calendar on or off for "next up" on each device.
function readEvents_() {
  var only = String(PropertiesService.getScriptProperties().getProperty('CALENDARS') || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String);
  var cals = [], CALID = calId_();
  CalendarApp.getAllCalendars().forEach(function (c) {
    var main = c.getId() === CALID, hidden = false; try { hidden = c.isHidden(); } catch (x) {}
    if (hidden && !main) return;
    var sel; if (main) sel = true; else if (only.length) sel = only.indexOf(String(c.getName()).toLowerCase()) > -1; else { try { sel = c.isSelected(); } catch (x) { sel = false; } }
    cals.push({ cal: c, name: c.getName(), col: c.getColor(), sel: !!sel, main: main });
  });
  if (!cals.length) { var m = CALID && CalendarApp.getCalendarById(CALID); if (m) cals = [{ cal: m, name: m.getName(), col: m.getColor(), sel: true }]; }
  if (!cals.length) throw new Error('no calendars found for the account running this script');
  CAL_LIST_ = cals.map(function (c) { return { name: c.name, col: c.col, sel: c.sel, main: !!c.main }; });
  var now = new Date(), from = new Date(now.getTime() - 3600000), to = new Date(now.getTime() + EVENT_DAYS * 864e5), out = [], seen = {};
  cals.forEach(function (c) {
    c.cal.getEvents(from, to).forEach(function (ev) {
      try { if (ev.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (x) {}
      var t = ev.getStartTime().getTime(), e = ev.getEndTime().getTime(), k = ev.getTitle() + '|' + t + '|' + c.name;
      if (seen[k]) return; seen[k] = 1;
      out.push({ n: ev.getTitle(), t: t, e: e, a: ev.isAllDayEvent() || (e - t) >= 20 * 3600000, cal: c.name, col: c.col });
    });
  });
  out.sort(function (a, b) { return a.t - b.t; });
  return out.slice(0, 300);
}

// ---------- run once from the editor (play button) to grant permissions and check everything ----------
function checkSetup() {
  var ss = SpreadsheetApp.openById(SHEET_ID), msg = [];
  msg.push('connection key: ' + (token_() ? 'set' : 'MISSING — add TOKEN under Project Settings → Script properties'));
  msg.push('grading engine: ' + (typeof Engine !== 'undefined' ? 'found' : 'MISSING — add Grades.gs to this project'));
  msg.push('assignments: ' + readAssignments_(ss).length + ' rows');
  var g = readGrades_(ss);
  msg.push('grades: ' + g.courses.length + ' courses' + (g.engine ? ' (rules tab)' : ' (v1 formulas)') + ', GPA ' + g.gpa);
  msg.push('attendance: ' + readAttendance_(ss).length + ' classes');
  msg.push('weeks: ' + readWeeks_(ss).length + ' dividers');
  var ra = readRA_(ss); msg.push('RA tasks: ' + (ra ? ra.length : 'no RA tab'));
  try { var td = readTodo_(); msg.push('google tasks: ' + (td ? td.length + ' tasks' : 'OFF — Services (+) → Google Tasks API → Add')); } catch (err) { msg.push('google tasks: PROBLEM — ' + err); }
  try { var ev = readEvents_(), names = {}; ev.forEach(function (x) { names[x.cal] = 1; }); msg.push('calendar: ' + ev.filter(function (x) { return !x.a; }).length + ' upcoming timed events from ' + Object.keys(names).join(', ')); }
  catch (err) { msg.push('calendar: PROBLEM — ' + err); }
  Logger.log(msg.join('\n'));
}
