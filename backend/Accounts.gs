/**
 * Friends: who may use the app. Their data never comes here: they sign in with Google and the app keeps everything in a
 * hidden app file in their own Google Drive (cloud.js). This script only keeps Sam's invite list and passes on feedback.
 *
 * The list is the "assignments · accounts" spreadsheet, Invited tab (its id: script property USERS_ID; made on first use).
 * Sam (connection key): invite, users, user_remove. Anyone: invited (is this email on the list?), feedback (an invited
 * person's feedback note, added to Sam's Notes tagged with their email).
 */

var MAX_USERS_ = 25;   // script property MAX_USERS overrides

// Sam's connection key is the only way into the data
function who_(b) { return !!(token_() && b.token === token_()); }

function props_() { return PropertiesService.getScriptProperties(); }
function emailOk_(e) { return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(String(e || '')) && String(e).length <= 120; }
function accountsSS_() {
  var P = props_(), id = P.getProperty('USERS_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create('assignments · accounts'); P.setProperty('USERS_ID', ss.getId()); }
  return ss;
}
function invitedSheet_() {
  var ss = accountsSS_(), sh = ss.getSheetByName('Invited');
  if (!sh) {
    var first = ss.getSheets()[0]; sh = first.getLastRow() === 0 ? first.setName('Invited') : ss.insertSheet('Invited');
    sh.getRange(1, 1, 1, 3).setValues([['email', 'invited', 'last seen']]).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  if (sh.getRange(1, 4).getValue() !== 'school') sh.getRange(1, 4, 1, 2).setValues([['school', 'note']]).setFontWeight('bold');   // added 12/14: blank school = nc state
  if (sh.getRange(1, 6).getValue() !== 'name') sh.getRange(1, 6, 1, 2).setValues([['name', 'emailed']]).setFontWeight('bold');
  if (sh.getRange(1, 8).getValue() !== 'photo') sh.getRange(1, 8, 1, 2).setValues([['photo', 'paused']]).setFontWeight('bold');
  if (sh.getRange(1, 10).getValue() !== 'my photo') sh.getRange(1, 10).setValue('my photo').setFontWeight('bold');   // added 12/18: a photo they uploaded themselves (a small jpeg written out as data:…), shown instead of the google one   // added 12/17: their google photo, and whether sam paused them   // added 12/14 night: their name, and when the invite email went out
  return sh;
}
// schools (shared.js SCHOOLS has the details): nc state, and unc (a second Google project; they sign in with a personal gmail)
var SCHOOLS_ = ['ncsu', 'unc'];
function schoolOf_(s, email) { s = String(s || '').toLowerCase(); if (SCHOOLS_.indexOf(s) > -1) return s; return 'ncsu'; }
function uncOn_() { return props_().getProperty('UNC_ON') === '1'; }
// anyone: which schools can ask for an invite right now (the landing page's form)
function schools_() { var l = null; try { l = JSON.parse(props_().getProperty('LANDING') || 'null'); } catch (e) {} return { ok: true, unc: uncOn_(), landing: l }; }   // the front page asks once: is unc on, and sam's own words for the page
// the front page's words, as sam edits them in settings › account › landing page. plain text only; the page puts it in with textContent
var LP_KEYS_ = { h: 60, i: 300, f1h: 60, f1p: 300, f2h: 60, f2p: 300, f3h: 60, f3p: 300, wh: 120, wl: 2400 };
function landingSet_(b) { var o = {}, src = b.landing || {};
  Object.keys(LP_KEYS_).forEach(function (k) { if (src[k] == null) return; var v = String(src[k]).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\r/g, '').trim().slice(0, LP_KEYS_[k]); if (v) o[k] = v; });
  if (Object.keys(o).length) props_().setProperty('LANDING', JSON.stringify(o)); else props_().deleteProperty('LANDING');
  return schools_(); }
// sam: turn unc requests on the landing page on or off
function schoolsSet_(b) { props_().setProperty('UNC_ON', b.unc ? '1' : '0'); return schools_(); }
function invitedRows_() {
  var sh = invitedSheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 10).getValues().map(function (r, i) { return { row: i + 2, email: str_(r[0]).toLowerCase(), invited: r[1], seen: r[2], school: schoolOf_(r[3]), note: str_(r[4]), name: str_(r[5]), emailed: r[6], photo: str_(r[7]), paused: r[8] === true || String(r[8]).toUpperCase() === 'TRUE', mine: str_(r[9]) }; }).filter(function (u) { return u.email; });
}
function findInvite_(email) { var u = null; invitedRows_().forEach(function (x) { if (x.email === email) u = x; }); return u; }

// Sam: add an email to the list
function invite_(b) {
  var email = String(b.email || '').trim().toLowerCase();
  if (!emailOk_(email)) return { ok: false, error: 'that doesn’t look like an email' };
  var school = schoolOf_(b.school), note = String(b.note || '').trim().toLowerCase().slice(0, 120), name = String(b.name || '').trim().slice(0, 60);
  if (school === 'unc' && /@unc\.edu$/.test(email)) return { ok: false, error: 'invite the gmail they’ll sign in with, not their unc.edu address' };
  var have = findInvite_(email);
  if (have) { if (have.school !== school || (note && have.note !== note) || (name && !have.name)) invitedSheet_().getRange(have.row, 4, 1, 3).setValues([[school === 'ncsu' ? '' : school, note || have.note, have.name || name]]); return { ok: true, email: email, already: true, school: school }; }
  var max = Number(props_().getProperty('MAX_USERS')) || MAX_USERS_;
  if (invitedRows_().length >= max) return { ok: false, error: 'that’s ' + max + ' people, the most for now' };
  invitedSheet_().appendRow([email, new Date(), '', school === 'ncsu' ? '' : school, note, name, '', '', false]);
  try { requestRows_().forEach(function (x) { if ((x.email === email || x.gmail === email) && x.status === 'new') requestsSheet_().getRange(x.row, 4).setValue('invited'); }); } catch (e) {}   // a request it answers
  return { ok: true, email: email, school: school };
}
function usersList_() {
  return { ok: true, unc: uncOn_(), send: typeof inviteSend_ === 'function', users: invitedRows_().map(function (u) { return { email: u.email, school: u.school, note: u.note, invited: u.invited instanceof Date ? u.invited.getTime() : null, seen: u.seen instanceof Date ? u.seen.getTime() : null, name: u.name, emailed: u.emailed instanceof Date ? u.emailed.getTime() : null, photo: u.photo, paused: u.paused }; }) };
}
// Sam: take someone off the list (their data is in their own Drive; nothing of theirs is here to delete)
function userRemove_(b) {
  var u = findInvite_(String(b.email || '').toLowerCase()); if (!u) return { ok: false, error: 'not on the list' };
  invitedSheet_().deleteRow(u.row); return { ok: true };
}
// Sam: pause someone (they can't open the app until he resumes them; their data stays in their own Drive)
function userPause_(b) {
  var u = findInvite_(String(b.email || '').toLowerCase()); if (!u) return { ok: false, error: 'not on the list' };
  invitedSheet_().getRange(u.row, 9).setValue(!!b.paused); return { ok: true, paused: !!b.paused };
}
// anyone: is this email invited? (also notes when they were last seen, at most every few hours)
function invited_(b) {
  var email = String(b.email || '').trim().toLowerCase(), u = emailOk_(email) ? findInvite_(email) : null, nm = String(b.name || '').trim().slice(0, 60), ph = /^https:\/\/[a-z0-9.-]*googleusercontent\.com\//i.test(String(b.photo || '')) ? String(b.photo).slice(0, 2000) : '';   // google's photo links can run past 500 characters; a cut one doesn't load (12/18)
  if (u) { try { if (!(u.seen instanceof Date) || Date.now() - u.seen.getTime() > 15 * 6e4) invitedSheet_().getRange(u.row, 3).setValue(new Date()); if (nm && nm !== u.name) invitedSheet_().getRange(u.row, 6).setValue(nm); if (ph && ph !== u.photo) invitedSheet_().getRange(u.row, 8).setValue(ph); } catch (e) {} }   // their google name, so sam's list says who they are
  if (u && u.paused) return { ok: true, invited: false, paused: true, school: u.school };   // paused by sam
  return { ok: true, invited: !!u, school: u ? u.school : '' };
}
// an invited person's feedback → the "Friend feedback" tab of Sam's home sheet
// (when · from · note · device · summarized · status · fixed in). status: new → planned → fixed (or "won't fix"); fixed in: the build, like d7.9.
// It never goes to Notes: that tab is Sam's own list, which the daily "assignments feedback" task acts on by itself.
// The daily task summarizes new friend feedback for Sam instead (and fills column E); settings › feedback lists it too.
function friendFeedbackSheet_() {
  var ss = homeSS_(), sh = ss.getSheetByName('Friend feedback');
  if (!sh) { sh = ss.insertSheet('Friend feedback'); sh.getRange(1, 1, 1, 5).setValues([['when', 'from', 'note', 'device', 'summarized']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  if (str_(sh.getRange(1, 6, 1, 1).getValues()[0][0]) !== 'status') sh.getRange(1, 6, 1, 2).setValues([['status', 'fixed in']]).setFontWeight('bold');   // issue tracking, added 12/13
  return sh;
}
function feedback_(b) {
  var email = String(b.email || '').trim().toLowerCase(), text = String(b.text || '').trim().slice(0, 1000);
  if (!text || !findInvite_(email)) return { ok: false, error: 'not invited' };
  var cache = CacheService.getScriptCache(), k = 'fb_' + email, n = Number(cache.get(k) || 0); if (n >= 30) return { ok: false, error: 'that’s a lot of feedback for one day' };
  cache.put(k, String(n + 1), 21600);
  friendFeedbackSheet_().appendRow([new Date(), email, text, String(b.device || ''), '', 'new', '']);
  return { ok: true };
}
// Sam: friends' feedback, newest first
function friendFeedback_() {
  var sh = friendFeedbackSheet_(), last = sh.getLastRow(); if (last < 2) return { ok: true, items: [] };
  return { ok: true, items: sh.getRange(2, 1, last - 1, 7).getValues().filter(function (r) { return str_(r[2]); }).map(function (r) {
    return { t: r[0] instanceof Date ? r[0].getTime() : 0, from: str_(r[1]), x: str_(r[2]), device: str_(r[3]), summarized: !!r[4], status: str_(r[5]) || 'new', fixed: str_(r[6]) }; }).reverse() };
}

// anyone (the landing page's "ask for an invite" form): name + ncsu email → the Requests tab of the accounts sheet
// (when · name · email · status). status: new → invited or dismissed. Limits: 3 a day per email, 40 a day in all; a filled
// "website" field (hidden from people, seen by bots) is accepted and thrown away.
function requestsSheet_() {
  var ss = accountsSS_(); invitedSheet_(); var sh = ss.getSheetByName('Requests');
  if (!sh) { sh = ss.insertSheet('Requests'); sh.getRange(1, 1, 1, 4).setValues([['when', 'name', 'email', 'status']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  if (sh.getRange(1, 5).getValue() !== 'school') sh.getRange(1, 5, 1, 2).setValues([['school', 'gmail']]).setFontWeight('bold');   // added 12/14
  return sh;
}
function requestRows_() {
  var sh = requestsSheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 6).getValues().map(function (r, i) { return { row: i + 2, t: r[0] instanceof Date ? r[0].getTime() : 0, name: str_(r[1]), email: str_(r[2]).toLowerCase(), status: str_(r[3]) || 'new', school: schoolOf_(r[4]), gmail: str_(r[5]).toLowerCase() }; }).filter(function (x) { return x.email; });
}
function inviteRequest_(b) {
  if (str_(b.website)) return { ok: true };   // a bot filled the hidden field
  var email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!name) return { ok: false, error: 'add your name' };
  var school = /@ncsu\.edu$/.test(email) ? 'ncsu' : schoolOf_(b.school), gmail = String(b.gmail || '').trim().toLowerCase();
  if (school === 'unc') {
    if (!uncOn_()) return { ok: false, error: 'invites are only for nc state for now' };
    if (!emailOk_(email) || !/@unc\.edu$/.test(email)) return { ok: false, error: 'use your unc email, like onyen@unc.edu' };
    if (!emailOk_(gmail) || /@(unc|ncsu)\.edu$/.test(gmail)) return { ok: false, error: 'add the gmail you’ll sign in with' };
    if (findInvite_(gmail)) return { ok: true, already: 'invited' };
  } else {
    if (!emailOk_(email) || !/@ncsu\.edu$/.test(email)) return { ok: false, error: 'use your ncsu email, like unityid@ncsu.edu' };
    if (findInvite_(email)) return { ok: true, already: 'invited' };
  }
  if (requestRows_().some(function (x) { return x.email === email && x.status === 'new'; })) return { ok: true, already: 'asked' };
  var cache = CacheService.getScriptCache(), k = 'rq_' + email, n = Number(cache.get(k) || 0), all = Number(cache.get('rq_all') || 0);
  if (n >= 3 || all >= 40) return { ok: false, error: 'too many requests today; try again tomorrow' };
  cache.put(k, String(n + 1), 86400); cache.put('rq_all', String(all + 1), 86400);
  requestsSheet_().appendRow([new Date(), name, email, 'new', school, school === 'unc' ? gmail : '']);
  inviteNotify_(name, email, school, gmail, String(b.ref || '').trim().replace(/\s+/g, ' ').slice(0, 60));
  return { ok: true };
}
// an email to Sam for each new invite request. Never blocks the request: if mail can't go (not authorized yet, quota), it's only logged.
function inviteNotify_(name, email, school, gmail, ref) {
  var to = ownerEmail_(); if (!to) return;
  try {
    MailApp.sendEmail({ to: to, name: 'assignments', subject: 'invite request: ' + name,
      body: name + ' asked for an invite.\n\n' + (school === 'unc' ? 'unc' : 'nc state') + ' email: ' + email + (school === 'unc' && gmail ? '\nsigns in with: ' + gmail : '') + '\nheard about it from: ' + (ref || '(left blank)') +
        '\n\ninvite or dismiss them in the app: settings › account › asked for an invite\nhttps://saamuel2.github.io/wheel/desktop.html' });
  } catch (e) { console.warn('invite email not sent: ' + e); }
}
// run once from the Apps Script editor (pick testInviteEmail, press run): Google asks to allow sending email as you, then a test email arrives
function testInviteEmail() {
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, ['https://www.googleapis.com/auth/script.send_mail']);   // shows google's "allow" screen for sending email, if it isn't allowed yet
  MailApp.sendEmail({ to: ownerEmail_() || Session.getEffectiveUser().getEmail(), name: 'assignments', subject: 'invite emails are on', body: 'you\u2019ll get an email like this whenever someone asks for an invite.' });
}
// Sam: open requests (newest first), and dismissing one
function requestsList_() { return { ok: true, requests: requestRows_().filter(function (x) { return x.status === 'new'; }).reverse().map(function (x) { return { t: x.t, name: x.name, email: x.email, school: x.school, gmail: x.gmail }; }) }; }
function requestDismiss_(b) { var e = String(b.email || '').toLowerCase(); requestRows_().forEach(function (x) { if (x.email === e && x.status === 'new') requestsSheet_().getRange(x.row, 4).setValue('dismissed'); }); return { ok: true }; }

// anyone signed in (sam, or a friend with their google token): their own uploaded photo, or '' to go back to their google one.
// The app shrinks it to a small square jpeg first, so it fits in a sheet cell and travels with the race and letters like the google link does.
function myPhoto_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var p = String(b.photo || ''); if (p && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p) || p.length > 40000)) return { ok: false, error: 'that picture is too big' };
  if (!limit_('ph_' + me.email, 40)) return { ok: false, error: 'too many changes today' };
  if (me.owner) { var sh = homeSS_().getSheetByName('Profile'); if (!sh) { sh = homeSS_().insertSheet('Profile'); sh.getRange(1, 1, 1, 3).setValues([['name', 'photo', 'trackers']]).setFontWeight('bold'); }
    if (sh.getRange(1, 4).getValue() !== 'my photo') sh.getRange(1, 4).setValue('my photo').setFontWeight('bold'); sh.getRange(2, 4).setValue(p); return { ok: true, photo: p, profile: readProfile_() }; }
  var u = findInvite_(me.email); if (!u) return { ok: false, error: 'signin' }; invitedSheet_().getRange(u.row, 10).setValue(p); return { ok: true, photo: p };
}
// Sam: his profile (Profile tab, row 2: name · photo), e.g. his google photo from the app's "sign in with google"
function profileSet_(b) {
  var ss = homeSS_(), sh = ss.getSheetByName('Profile');
  if (!sh) { sh = ss.insertSheet('Profile'); sh.getRange(1, 1, 1, 2).setValues([['name', 'photo']]).setFontWeight('bold'); }
  if (b.photo != null) { var p = String(b.photo); if (p && !/^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(p)) return { ok: false, error: 'not a google photo' }; sh.getRange(2, 2).setValue(p); }
  if (b.name != null) sh.getRange(2, 1).setValue(String(b.name).trim().slice(0, 60));
  return { ok: true, profile: readProfile_() };
}
