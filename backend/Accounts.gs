/**
 * Accounts: friends using the app with their own data.
 *
 * Sam's connection key (TOKEN) opens his own sheets exactly as before ("owner").
 * A friend signs in with their ncsu email and a one-time code: an invite Sam makes in settings › accounts, or a code
 * made on one of their own devices that's already signed in (settings › account › add a device). Each device then
 * holds its own session key; the sheet only keeps a hash of it.
 *
 * A friend's data lives in sheets this script makes for them: a home sheet (Semesters, GPA, Notes) and one copy of the
 * assignments template per semester. They never open these sheets; settings › account › export downloads everything.
 * The list of accounts and pending codes is the "assignments · accounts" spreadsheet (its id: script property USERS_ID).
 *
 * Kept to Sam's account only: calendar, Google Tasks, profile, Moodle, RA, the Claude notes queue.
 */

var MAX_USERS_ = 25;                        // script property MAX_USERS overrides
var CODE_CHARS_ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var INVITE_DAYS_ = 14, DEVICE_MIN_ = 15;
var EMAIL_OK_ = /^[a-z0-9._%+-]+@ncsu\.edu$/;   // script property EMAIL_DOMAIN (e.g. "ncsu.edu,gmail.com") widens it

// who this request is for; every reader and writer goes through U_ (the owner by default, e.g. for timers)
var U_ = { owner: true, home: '', email: '', name: '', key: '' };   // home '' = HOME_ID
function ck_(k) { return U_.owner ? k : k + '|' + U_.key; }   // cache keys per account

function props_() { return PropertiesService.getScriptProperties(); }
function salt_() { var P = props_(), s = P.getProperty('AUTH_SALT'); if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('AUTH_SALT', s); } return s; }
function hash_(x) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt_() + '|' + x).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function newCode_() { var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid()), s = ''; for (var i = 0; i < 6; i++) s += CODE_CHARS_.charAt((b[i] & 255) % CODE_CHARS_.length); return s.slice(0, 3) + '-' + s.slice(3); }
function normCode_(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function emailOk_(e) {
  e = String(e || '').trim().toLowerCase(); if (!e || e.length > 120) return false;
  var extra = String(props_().getProperty('EMAIL_DOMAIN') || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String);
  if (EMAIL_OK_.test(e)) return true;
  return extra.some(function (d) { return /^[a-z0-9._%+-]+@/.test(e) && e.slice(-(d.length + 1)) === '@' + d; });
}

// "assignments · accounts": Users (one row each) and Codes (pending invites and device codes)
function usersSS_() {
  var P = props_(), id = P.getProperty('USERS_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  var ss = SpreadsheetApp.create('assignments · accounts');
  var u = ss.getSheets()[0].setName('Users'); u.getRange(1, 1, 1, 6).setValues([['email', 'name', 'home sheet', 'created', 'last seen', 'sessions']]).setFontWeight('bold'); u.setFrozenRows(1);
  var c = ss.insertSheet('Codes'); c.getRange(1, 1, 1, 5).setValues([['email', 'code (hashed)', 'expires', 'kind', 'used']]).setFontWeight('bold'); c.setFrozenRows(1);
  P.setProperty('USERS_ID', ss.getId());
  return ss;
}
function userRows_() {
  var sh = usersSS_().getSheetByName('Users'), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 6).getValues().map(function (r, i) {
    var s = []; try { s = JSON.parse(r[5] || '[]'); } catch (e) { s = []; }
    return { row: i + 2, email: str_(r[0]).toLowerCase(), name: str_(r[1]), home: str_(r[2]), created: r[3], seen: r[4], sessions: s };
  }).filter(function (u) { return u.email; });
}
function saveSessions_(u) { usersSS_().getSheetByName('Users').getRange(u.row, 6).setValue(JSON.stringify(u.sessions.slice(-12))); }

// the account behind a request: the owner's key, or a friend's session key; null when neither is good
function who_(b) {
  if (token_() && b.token === token_()) return { owner: true, home: '', email: '', name: '', key: '' };
  var s = String(b.session || ''); if (s.length < 20) return null;
  var h = hash_('s|' + s), cache = CacheService.getScriptCache(), hit = cache.get('sess_' + h);
  if (hit) { if (hit === '-') return null; var c = JSON.parse(hit); return { owner: false, home: c.home, email: c.email, name: c.name, key: c.email }; }
  var u = null; userRows_().forEach(function (x) { if (x.sessions.some(function (z) { return z.h === h; })) u = x; });
  if (!u || !u.home) { cache.put('sess_' + h, '-', 60); return null; }
  cache.put('sess_' + h, JSON.stringify({ home: u.home, email: u.email, name: u.name }), 600);
  try { if (!(u.seen instanceof Date) || Date.now() - u.seen.getTime() > 6 * 36e5) usersSS_().getSheetByName('Users').getRange(u.row, 5).setValue(new Date()); } catch (e) {}
  return { owner: false, home: u.home, email: u.email, name: u.name, key: u.email };
}

// a friend's home sheet: Semesters, GPA, Notes, same columns as Sam's
function makeHome_(email) {
  var ss = SpreadsheetApp.create('assignments · ' + email);
  var s = ss.getSheets()[0].setName('Semesters');
  s.getRange(1, 1, 1, 8).setValues([['id', 'name', 'sheet id', 'first day', 'last day of classes', 'last exam day', 'status', 'gpa term']]).setFontWeight('bold'); s.setFrozenRows(1);
  var g = ss.insertSheet('GPA'); g.getRange(1, 1, 1, 8).setValues([['code', 'course', 'term', 'hours', 'grade', 'letter', 'gpa', 'points']]).setFontWeight('bold'); g.setFrozenRows(1);
  var n = ss.insertSheet('Notes'); n.getRange(1, 1, 1, 4).setValues([['when', 'note', 'from', 'resolved']]).setFontWeight('bold'); n.setFrozenRows(1);
  return ss.getId();
}

// a one-time code for an email: kind "invite" (from Sam, 14 days) or "device" (from a signed-in device, 15 minutes)
function putCode_(email, kind) {
  var code = newCode_(), sh = usersSS_().getSheetByName('Codes'), exp = new Date(Date.now() + (kind === 'invite' ? INVITE_DAYS_ * 864e5 : DEVICE_MIN_ * 6e4));
  sh.appendRow([email, hash_('c|' + email + '|' + normCode_(code)), exp, kind, '']);
  return { code: code, expires: exp.getTime() };
}

// ---------- actions ----------
// Sam: invite a friend (they sign in with this email and code)
function invite_(b) {
  var email = String(b.email || '').trim().toLowerCase();
  if (!emailOk_(email)) return { ok: false, error: 'use their @ncsu.edu email' };
  var have = userRows_(), max = Number(props_().getProperty('MAX_USERS')) || MAX_USERS_;
  if (!have.some(function (u) { return u.email === email; }) && have.length >= max) return { ok: false, error: 'that’s ' + max + ' accounts, the most for now' };
  var c = putCode_(email, 'invite'); return { ok: true, email: email, code: c.code, expires: c.expires };
}
// Sam: everyone with an account
function usersList_() {
  return { ok: true, users: userRows_().map(function (u) { return { email: u.email, name: u.name, created: u.created instanceof Date ? u.created.getTime() : null, seen: u.seen instanceof Date ? u.seen.getTime() : null, devices: u.sessions.length }; }) };
}
// Sam: sign someone out everywhere (their data stays)
function userSignout_(b) {
  var email = String(b.email || '').toLowerCase(), u = null; userRows_().forEach(function (x) { if (x.email === email) u = x; });
  if (!u) return { ok: false, error: 'no such account' };
  var keys = u.sessions.map(function (z) { return 'sess_' + z.h; }); u.sessions = []; saveSessions_(u); if (keys.length) CacheService.getScriptCache().removeAll(keys); return { ok: true };
}
// Sam: erase someone's account: every sheet made for them is emptied and renamed "deleted", and the account is gone
// (the empty files stay in Drive to trash by hand: trashing needs a Drive permission this script doesn't ask for)
function userDelete_(b) {
  var email = String(b.email || '').toLowerCase(), u = null; userRows_().forEach(function (x) { if (x.email === email) u = x; });
  if (!u) return { ok: false, error: 'no such account' };
  var wipe = function (id) { try { var ss = SpreadsheetApp.openById(id); ss.getSheets().forEach(function (sh) { sh.clear(); }); ss.rename('deleted'); } catch (e) {} };
  try { var sem = SpreadsheetApp.openById(u.home).getSheetByName('Semesters'), last = sem.getLastRow(); if (last >= 2) sem.getRange(2, 3, last - 1, 1).getValues().forEach(function (r) { if (str_(r[0])) wipe(str_(r[0])); }); } catch (e) {}
  wipe(u.home);
  var keys = u.sessions.map(function (z) { return 'sess_' + z.h; }); if (keys.length) CacheService.getScriptCache().removeAll(keys);
  usersSS_().getSheetByName('Users').deleteRow(u.row);
  return { ok: true };
}
// anyone: email + code → a session key for this device (makes the account on first sign-in)
function authFinish_(b) {
  var email = String(b.email || '').trim().toLowerCase(), code = normCode_(b.code), cache = CacheService.getScriptCache();
  if (!emailOk_(email)) return { ok: false, error: 'use your @ncsu.edu email' };
  var tries = Number(cache.get('tries_' + email) || 0); if (tries >= 8) return { ok: false, error: 'too many tries; wait 15 minutes' };
  cache.put('tries_' + email, String(tries + 1), 900);
  if (code.length !== 6) return { ok: false, error: 'the code is 6 letters and numbers' };
  var sh = usersSS_().getSheetByName('Codes'), last = sh.getLastRow(), want = hash_('c|' + email + '|' + code), hit = 0, kind = '';
  if (last >= 2) sh.getRange(2, 1, last - 1, 5).getValues().forEach(function (r, i) {
    if (!hit && str_(r[0]).toLowerCase() === email && r[1] === want && !r[4] && r[2] instanceof Date && r[2].getTime() > Date.now()) { hit = i + 2; kind = str_(r[3]); }
  });
  if (!hit) return { ok: false, error: 'that code didn’t work; check it, or ask for a new one' };
  sh.getRange(hit, 5).setValue(new Date());
  var u = null; userRows_().forEach(function (x) { if (x.email === email) u = x; });
  var isNew = !u;
  if (!u) {
    if (kind !== 'invite') return { ok: false, error: 'that code didn’t work; check it, or ask for a new one' };
    var home = makeHome_(email), us = usersSS_().getSheetByName('Users');
    us.appendRow([email, String(b.name || '').trim().slice(0, 40), home, new Date(), new Date(), '[]']);
    u = { row: us.getLastRow(), email: email, name: String(b.name || '').trim().slice(0, 40), home: home, sessions: [] };
  }
  var session = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  u.sessions.push({ h: hash_('s|' + session), d: String(b.device || '').slice(0, 40), t: Date.now() }); saveSessions_(u);
  cache.remove('tries_' + email);
  return { ok: true, session: session, account: { email: u.email, name: u.name }, isNew: isNew };
}
// a signed-in friend: a code for adding another device
function deviceCode_() { var c = putCode_(U_.email, 'device'); return { ok: true, email: U_.email, code: c.code, expires: c.expires }; }
// a signed-in friend: their name (for the greeting)
function nameSet_(b) {
  var u = null; userRows_().forEach(function (x) { if (x.email === U_.email) u = x; }); if (!u) return { ok: false, error: 'no account' };
  var n = String(b.name || '').trim().slice(0, 40); usersSS_().getSheetByName('Users').getRange(u.row, 2).setValue(n);
  CacheService.getScriptCache().remove('sess_' + hash_('s|' + String(b.session || ''))); return { ok: true, name: n };
}
// a signed-in friend: sign this device out
function signout_(b) {
  var h = hash_('s|' + String(b.session || '')), u = null; userRows_().forEach(function (x) { if (x.email === U_.email) u = x; });
  if (u) { u.sessions = u.sessions.filter(function (z) { return z.h !== h; }); saveSessions_(u); }
  CacheService.getScriptCache().put('sess_' + h, '-', 600); return { ok: true };
}
