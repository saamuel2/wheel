// Moodle: a read-only copy of what NC State Moodle shows (announcements and other forums, assignments, quizzes, gradebook items),
// kept on the home sheet so it carries across devices and semesters. Nothing here ever writes to Moodle.
//   "Moodle" tab        the latest snapshot, one row per course, forum, post or graded item (replaced on each pull)
//   "Moodle state" tab  Sam's own choices, one row per key: read/unread, links to tracker rows, archive, which forums show
// The tracker sheet stays the source of truth for grades: a Moodle grade only lands in the tracker when Sam approves it in the app.

var MOODLE_TAB_ = 'Moodle', MOODLE_STATE_TAB_ = 'Moodle state';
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
  if (!/^https:\/\/[a-z0-9.-]+\.ncsu\.edu$/i.test(site)) return { ok: false, error: 'unexpected moodle site' };
  PropertiesService.getScriptProperties().setProperties({ MOODLE_TOKEN: key, MOODLE_SITE: site });
  return { ok: true };
}

// a snapshot pulled elsewhere (for now, from Sam's browser) replaces the Moodle tab
function moodleSave_(b) {
  var rows = b.rows;
  if (!Array.isArray(rows) || !rows.length) return { ok: false, error: 'no moodle rows' };
  var w = MOODLE_COLS_.length, out = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i]; if (!Array.isArray(r) || r.length !== w) return { ok: false, error: 'bad moodle row ' + i };
    out.push(r.map(function (x) { x = x == null ? '' : x; if (typeof x === 'object') x = JSON.stringify(x); if (typeof x === 'string' && x.length > 49000) x = x.slice(0, 49000); return x; }));
  }
  var sh = moodleTab_(homeSS_(), MOODLE_TAB_, MOODLE_COLS_);
  var last = sh.getLastRow(); if (last > 1) sh.getRange(2, 1, last - 1, w).clearContent();
  sh.getRange(2, 1, out.length, w).setNumberFormat('@').setValues(out);   // plain text: dates and ids stay exactly as sent
  PropertiesService.getScriptProperties().setProperty('MOODLE_PULLED', String(b.pulled || Date.now()));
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
  var ss = homeSS_(), res = { pulled: Number(PropertiesService.getScriptProperties().getProperty('MOODLE_PULLED')) || 0, rows: [], state: {} };
  var sh = ss.getSheetByName(MOODLE_TAB_);
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, MOODLE_COLS_.length).getDisplayValues();
    res.rows = v.filter(function (r) { return r[0]; }).map(function (r) { var o = {}; MOODLE_COLS_.forEach(function (c, i) { o[c] = r[i]; }); if (o.data) { try { o.data = JSON.parse(o.data); } catch (e) { o.data = {}; } } else o.data = {}; return o; });
  }
  var st = ss.getSheetByName(MOODLE_STATE_TAB_);
  if (st && st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 2).getDisplayValues().forEach(function (r) { if (!r[0]) return; try { res.state[r[0]] = JSON.parse(r[1]); } catch (e) {} });
  return res;
}
