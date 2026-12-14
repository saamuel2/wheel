/**
 * duty — backend for the duty app (https://saamuel2.github.io/wheel/duty/)
 *
 * What it does
 *   - stores every call / round / work order from the app in the "duty app log" sheet (tab "Log")
 *   - reads your shifts from the bosses' Wolf Village Calendar ("WV East: Primary/Secondary (24 Hours)")
 *   - keeps your "ra shifts" calendar in step: "Start - Primary East" at 5:00 pm, "End - Primary East" 15 min before the shift ends
 *   - emails you a Duty Summary shortly after each shift ends, with the duty log form already filled in
 *
 * One-time setup: open the "duty app log" sheet → Extensions → Apps Script, paste this file, run setup(), then
 * Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone). Run appLink() and open the link it
 * logs on your phone.
 * Nothing private lives in this file (it sits in a public repo): the connection key is in Script Properties (TOKEN),
 * and the form links, field ids, staff roster, on-call links and calendar names are in the sheet's Config tab.
 */

// ====== SETTINGS ======
var APP_URL  = 'https://saamuel2.github.io/wheel/duty/';
var TZ       = 'America/New_York';
var EMAIL_AFTER_MIN = 10;     // the summary goes out this many minutes after a shift ends (checked every 15 min)
// ======================

var LOG_COLS = ['id', 'shift', 'type', 't', 'name', 'room', 'reason', 'action', 'round', 'red', 'redNote', 'notes', 'wo', 'issue', 'upd', 'text'];
var P = PropertiesService.getScriptProperties();
var CFG_ = null;
// Config tab: key | JSON value
function cfg_() {
  if (CFG_) return CFG_; CFG_ = {};
  var sh = SpreadsheetApp.getActive().getSheetByName('Config'); if (!sh) throw new Error('the sheet has no Config tab');
  sh.getDataRange().getValues().slice(1).forEach(function (r) { if (r[0]) try { CFG_[r[0]] = JSON.parse(r[1]); } catch (e) { CFG_[r[0]] = r[1]; } });
  return CFG_;
}
function calByName_(name) { var c = CalendarApp.getCalendarsByName(name)[0]; if (!c) throw new Error('no calendar named ' + name); return c; }
var out_ = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };

function doGet() { return out_({ ok: true, app: 'duty' }); }

function doPost(e) {
  var b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ error: 'bad request' }); }
  if (!b.token || b.token !== P.getProperty('TOKEN')) return out_({ error: 'bad token' });
  var short = b.short || cfg_().me || 'Sam S.';
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    if (b.action === 'sync') {
      if (b.upsert && b.upsert.length) upsert_(b.upsert);
      if (b.del && b.del.length) remove_(b.del);
    }
    var res = { ts: Date.now() };
    if (b.action === 'calendar') res.calCount = syncCalendar(short);
    if (b.action === 'testemail') res.sent = sendSummary_(b.shift || null, true);
    var sched = mySchedule(short);
    res.log = readLog_(); res.schedule = sched; res.cal = Number(P.getProperty('CAL_LAST')) || null; res.config = cfg_(); res.onDuty = onDuty_(); res.sheetUrl = SpreadsheetApp.getActive().getUrl();
    return out_(res);
  } catch (err) {
    return out_({ error: String(err && err.message || err) });
  } finally { lock.releaseLock(); }
}

/* ---------------- log sheet ---------------- */
function logSheet_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Log');
  if (!sh) { sh = ss.insertSheet('Log'); sh.appendRow(LOG_COLS); sh.setFrozenRows(1); }
  return sh;
}
function readLog_() {
  var v = logSheet_().getDataRange().getValues(), h = v.shift();
  return v.filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    h.forEach(function (k, i) {
      var x = r[i]; if (k === 'text' || x === '' || x == null) return;
      if (x instanceof Date) x = k === 'shift' ? key_(x) : x.toISOString();   // Sheets turns "2026-12-06" into a date
      o[k] = x;
    });
    if (o.round) o.round = Number(o.round); if (o.upd) o.upd = Number(o.upd);
    return o;
  });
}
function upsert_(list) {
  var sh = logSheet_(), last = sh.getLastRow(), ids = sh.getRange(1, 1, Math.max(last, 1), 1).getValues().map(function (r) { return String(r[0]); });
  list.forEach(function (e) {
    var row = LOG_COLS.map(function (k) { return k === 'text' ? sentence_(e) : (e[k] == null ? '' : e[k]); });
    var i = ids.indexOf(e.id);
    if (i > 0) sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
    else { sh.appendRow(row); ids.push(e.id); }
  });
  sh.getRange(2, 2, Math.max(sh.getLastRow() - 1, 1), 3).setNumberFormat('@');   // keep shift dates and times as text
}
function remove_(idList) {
  var sh = logSheet_(), ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(function (r) { return String(r[0]); });
  ids.map(function (id, i) { return idList.indexOf(id) >= 0 ? i + 1 : 0; }).filter(Boolean).sort(function (a, b) { return b - a; })
    .forEach(function (r) { sh.deleteRow(r); });
}

/* ---------------- shifts: the bosses' Wolf Village Calendar ---------------- */
function mySchedule(short) {
  short = short || cfg_().me || 'Sam S.';
  var cal = calByName_(cfg_().wvCalendar || 'Wolf Village Calendar');
  var me = short.trim().toLowerCase(), now = new Date(), out = [], all = {};
  cal.getEvents(new Date(+now - 200 * 864e5), new Date(+now + 240 * 864e5)).forEach(function (ev) {
    if (!ev.isAllDayEvent()) return;
    // over breaks one RA covers all of Wolf Village: "RAoD: Alex (24 hour)"
    var r = /^RAoD\s*:\s*([^(]+?)\s*(?:\((.*)\))?\s*$/i.exec(ev.getTitle());
    if (r) { all[key_(ev.getAllDayStartDate()) + '|Village'] = { primary: r[1].trim(), secondary: '', notes: (r[2] || '').trim() }; return; }
    var m = /^WV\s+(East|West)\s*:\s*([^/(]+?)(?:\s*\/\s*([^(]+?))?\s*(?:\((.*)\))?\s*$/i.exec(ev.getTitle()); if (!m) return;
    var pri = m[2].trim(), sec = (m[3] || '').trim(), date = key_(ev.getAllDayStartDate());
    var side = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    all[date + '|' + side] = { primary: pri, secondary: sec, notes: (m[4] || '').trim() };
    var role = pri.toLowerCase() === me ? 'Primary' : sec.toLowerCase() === me ? 'Secondary' : null; if (!role) return;
    out.push({ date: date, role: role, side: side, primary: pri, secondary: sec, notes: (m[4] || '').trim() });
  });
  // who has the same side the next day: on 5pm–5pm shifts that's who you hand the phone to
  out.forEach(function (s) { var d = dOf_(s.date); d.setDate(d.getDate() + 1); var n = all[key_(d) + '|' + s.side]; if (n) s.next = n; });
  ALL_ = all;
  return out.sort(function (x, y) { return x.date < y.date ? -1 : 1; });
}
var ALL_ = null;
// who is on duty right now on each side: the shift (started today or yesterday at 5pm) whose window holds this moment
function onDuty_() {
  if (!ALL_) mySchedule(); var now = new Date(), res = [];
  ['East', 'West', 'Village'].forEach(function (side) {
    [0, 1].forEach(function (back) {
      var d = new Date(now); d.setDate(d.getDate() - back); var k = key_(d), e = ALL_[k + '|' + side]; if (!e || res.some(function (r) { return r.side === side; })) return;
      var w = win_({ date: k, notes: e.notes }); if (now >= w.st && now < w.en) res.push({ side: side, date: k, primary: e.primary, secondary: e.secondary, notes: e.notes, until: w.en.toISOString() });
    });
  });
  return res;
}
function key_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function dOf_(k) { var p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
// Sun–Thu 5pm–8am; Fri/Sat and any "24 Hours" day 5pm–5pm
function win_(s) {
  var st = dOf_(s.date); st.setHours(17, 0, 0, 0);
  var dw = st.getDay(), full = dw === 5 || dw === 6 || /24\s*hour/i.test(s.notes || '');
  var en = new Date(st); en.setDate(en.getDate() + 1); en.setHours(full ? 17 : 8, 0, 0, 0);
  return { st: st, en: en };
}

/* ---------------- ra shifts calendar ---------------- */
// "Start - Primary East" 5:00–5:15 pm; "End - Primary East" in the 15 min before the shift ends. Every shift this
// semester is kept there, past ones included. Only events this script made (tagged) are ever changed or removed.
function syncCalendar(short) {
  var cal = calByName_(cfg_().raCalendar || 'ra shifts');
  var now = new Date(), want = {}, q = 15 * 60e3, made = 0;
  mySchedule(short).forEach(function (s) {
    var w = win_(s), label = s.role + ' ' + s.side;
    want[s.date + '|start'] = { title: 'Start - ' + label, st: w.st, en: new Date(+w.st + q) };
    want[s.date + '|end'] = { title: 'End - ' + label, st: new Date(+w.en - q), en: w.en };
  });
  cal.getEvents(new Date(+now - 210 * 864e5), new Date(+now + 250 * 864e5)).forEach(function (ev) {
    var k = ev.getTag('duty'); if (!k) return;
    var w = want[k];
    if (!w) { if (ev.getStartTime() > now) ev.deleteEvent(); return; }
    if (ev.getTitle() !== w.title) ev.setTitle(w.title);
    if (+ev.getStartTime() !== +w.st || +ev.getEndTime() !== +w.en) ev.setTime(w.st, w.en);
    delete want[k];
  });
  Object.keys(want).forEach(function (k) {
    var w = want[k], ev = cal.createEvent(w.title, w.st, w.en); ev.setTag('duty', k);
    ev.removeAllReminders(); if (w.st > now) ev.addPopupReminder(10); made++;
  });
  P.setProperty('CAL_LAST', String(Date.now()));
  return made;
}

/* ---------------- duty log form text + prefilled link (same as the app) ---------------- */
var RED = { good: 'All good', bad: 'Items missing or broken (email Hallie)', east: 'I am the East Side RA', two: 'Only did 2 rounds tonight (Weekday)' };
function fullName_(short) {
  if (!short) return '';
  var s = short.trim(), m = /^(\S+)\s+(\S)\.?$/.exec(s);
  if (m) { var f = (cfg_().roster || []).filter(function (n) { return n.split(' ')[0] === m[1] && n.split(' ').slice(-1)[0].charAt(0) === m[2]; })[0]; if (f) return f; }
  var hits = (cfg_().roster || []).filter(function (n) { return n.split(' ')[0].toLowerCase() === s.split(' ')[0].toLowerCase(); });
  return hits.length === 1 ? hits[0] : s;
}
function fmtT_(t) { return Utilities.formatDate(new Date(t), TZ, 'h:mm a'); }
function sentence_(e) {
  var t = fmtT_(e.t);
  if (e.type === 'call') return t + ': ' + (e.name || 'A resident') + (e.room ? ' (' + e.room + ')' : '') + ' called about ' + (e.reason || '___') + ', and I ' + (e.action || '___') + '.';
  if (e.type === 'wo') return t + ': I submitted a Work Order' + (e.wo ? ' (#' + e.wo + ')' : '') + ' for ' + (e.room || '___') + ': ' + (e.issue || '___') + '.';
  var n = [e.notes, e.red === RED.bad && e.redNote ? 'Red Hall: ' + e.redNote : ''].filter(Boolean).join('; ');
  return 'Round ' + e.round + ': ' + t + (n ? ' (Notes: ' + n + ')' : '');
}
function build_(s, log) {
  var es = log.filter(function (e) { return e.shift === s.date; }).sort(function (a, b) { return new Date(a.t) - new Date(b.t); });
  var of = function (ty) { return es.filter(function (e) { return e.type === ty; }); };
  var calls = of('call'), wos = of('wo'), rds = of('round');
  var red = [1, 2, 3].map(function (n) {
    if (s.side === 'East') return RED.east;
    var r = rds.filter(function (e) { return e.round === n; }).pop(); if (r) return r.red || RED.good;
    return n === 3 ? RED.two : '';
  });
  var dw = dOf_(s.date).getDay(), c = cfg_(), F = c.F, AREA = c.area, LOG_FORM = c.logForm;
  var b = { calls: calls.map(sentence_).join('\n') || 'N/A', wos: wos.map(sentence_).join('\n') || 'N/A', rounds: rds.map(sentence_).join('\n') || 'N/A', red: red,
    wk: dw === 5 || dw === 6 ? 'Weekend (Fri - Sat)' : 'Weeknight (Sun - Thurs)', pri: fullName_(s.primary), sec: fullName_(s.secondary), rds: rds };
  var o = {}; o[F.area] = AREA[s.side]; o[F.wk] = b.wk; o[F.date] = s.date; o[F.pri] = b.pri; o[F.sec] = b.sec; o[F.calls] = b.calls; o[F.wos] = b.wos; o[F.rounds] = b.rounds;
  F.red.forEach(function (id, i) { o[id] = red[i]; });
  b.url = LOG_FORM + '?usp=pp_url&' + Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return 'entry.' + k + '=' + encodeURIComponent(o[k]); }).join('&');
  return b;
}

/* ---------------- Duty Summary email (same layout as your old one, prefilled form link) ---------------- */
function sendSummary_(date, test) {
  var sched = mySchedule(), now = new Date(), s = null;
  if (date) s = sched.filter(function (x) { return x.date === date; })[0];
  if (!s) sched.forEach(function (x) { if (win_(x).st <= now) s = x; });   // test: the most recent shift that has started
  if (!s) throw new Error('no shift to summarize');
  var b = build_(s, readLog_()), d = dOf_(s.date);
  var dayLbl = Utilities.formatDate(d, TZ, 'EEE') + ' ' + (d.getMonth() + 1) + '/' + d.getDate();
  var br = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>'); };
  var td = 'padding: 8px; border: 1px solid #dddddd;';
  var row = function (k, v) { return '<tr><td style="' + td + ' font-weight: bold;">' + k + '</td><td style="' + td + '">' + v + '</td></tr>'; };
  var redLines = b.rds.length ? b.rds.map(function (r) { return 'Round ' + r.round + ': ' + (r.red === RED.east ? '' : br(r.red || '') + (r.redNote ? ' (' + br(r.redNote) + ')' : '')); }).join('<br>') : 'N/A';
  var copy = [b.calls !== 'N/A' ? b.calls : '', b.rounds !== 'N/A' ? b.rounds : ''].filter(Boolean).join('\n\n') || 'N/A';
  var html =
    '<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333333; line-height: 1.4;">' +
    '<h2 style="color: #222222; margin-top: 0; margin-bottom: 12px; font-size: 20px;">' + (test ? '[TEST] ' : '') + 'Duty Summary Report</h2>' +
    '<p style="margin-top: 0; margin-bottom: 16px; font-size: 15px;">Duty Logs for ' +
    '<span style="background-color: #cbe3e8; color: #155e75; padding: 2px 8px; border-radius: 4px; font-weight: bold; font-style: italic;">' + s.side + '</span> ' +
    '<span style="background-color: #bae6fd; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: bold; font-style: italic;">' + s.role + '</span> on <strong>' + dayLbl + '</strong>:</p>' +
    '<table style="border-collapse: collapse; width: 100%; max-width: 600px; margin-top: 10px; font-size: 14px;">' +
    '<thead><tr style="background-color: #f2f2f2; text-align: left;"><th style="' + td + ' width: 28%;">Log Type</th><th style="' + td + ' width: 72%;">Details</th></tr></thead><tbody>' +
    row('Call Logs', br(b.calls)) + row('Work Orders', br(b.wos)) + row('Rounds Logs', br(b.rounds)) + row('Red Hall Logs', redLines) +
    '</tbody></table>' +
    '<p style="margin-top: 20px;"><a href="' + b.url + '" style="background-color: #673ab7; color: white; padding: 10px 15px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">Open Duty Log Form</a></p>' +
    '<p style="margin: 6px 0 0; font-size: 12px; color: #666666;">Everything is filled in already. Check it over and submit.</p>' +
    '<div style="margin-top: 24px; border-top: 1px dashed #cccccc; padding-top: 16px;">' +
    '<h3 style="margin: 0 0 8px 0; font-size: 14px; color: #222222; font-weight: bold;">Easy Copy-Paste:</h3>' +
    '<div style="font-size: 13px; color: #333333; line-height: 1.4;">' + br(copy) + '</div></div></div>';
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: (test ? '[TEST] ' : '') + 'Duty Summary - ' + s.side + ' - ' + s.role, htmlBody: html });
  return s.date;
}

/* ---------------- every 15 minutes ---------------- */
function tick() {
  var now = new Date();
  // summary email shortly after a shift ends (only shifts that ended in the last 12 hours, each once)
  var sent = JSON.parse(P.getProperty('EMAILED') || '[]');
  mySchedule().forEach(function (s) {
    var en = win_(s).en, age = now - en;
    if (age >= EMAIL_AFTER_MIN * 60e3 && age < 12 * 3600e3 && sent.indexOf(s.date) < 0) {
      try { sendSummary_(s.date, false); sent.push(s.date); } catch (err) { console.error(err); }
    }
  });
  P.setProperty('EMAILED', JSON.stringify(sent.slice(-60)));
  // calendar: every 6 hours, to pick up swaps on the Wolf Village Calendar
  if (now - (Number(P.getProperty('CAL_LAST')) || 0) > 6 * 3600e3) syncCalendar();
}

/* ---------------- one-time setup ---------------- */
function setup() {
  logSheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(15).create();
    if (!P.getProperty('TOKEN')) P.setProperty('TOKEN', Utilities.getUuid());
  // past shifts this semester count as already emailed, so turning this on doesn't send a pile of old summaries
  var now = new Date(); P.setProperty('EMAILED', JSON.stringify(mySchedule().filter(function (s) { return win_(s).en < now; }).map(function (s) { return s.date; })));
  Logger.log('setup done. Now Deploy → New deployment → Web app, then run appLink().');
}
// after deploying: logs the link that connects the app on your phone (open it once)
// Run from the editor, getUrl() gives the /dev test address, which only works while signed in on a computer. So it
// uses the deployment's /exec address: paste it into Script Properties as WEBAPP_URL (Deploy → Manage deployments).
function appLink() {
  var url = P.getProperty('WEBAPP_URL') || ScriptApp.getService().getUrl();
  if (!url || /\/dev$/.test(url)) { Logger.log('Add a script property WEBAPP_URL = the Web app URL ending in /exec (Deploy → Manage deployments), then run this again.'); return; }
  Logger.log(APP_URL + '#api=' + encodeURIComponent(url) + '&token=' + encodeURIComponent(P.getProperty('TOKEN')));   // after the #, so it never leaves your phone
}
