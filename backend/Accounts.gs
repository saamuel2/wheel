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
function invitedSheet_() {
  var P = props_(), id = P.getProperty('USERS_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create('assignments · accounts'); P.setProperty('USERS_ID', ss.getId()); }
  var sh = ss.getSheetByName('Invited');
  if (!sh) {
    var first = ss.getSheets()[0]; sh = first.getLastRow() === 0 ? first.setName('Invited') : ss.insertSheet('Invited');
    sh.getRange(1, 1, 1, 3).setValues([['email', 'invited', 'last seen']]).setFontWeight('bold'); sh.setFrozenRows(1);
  }
  return sh;
}
function invitedRows_() {
  var sh = invitedSheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 3).getValues().map(function (r, i) { return { row: i + 2, email: str_(r[0]).toLowerCase(), invited: r[1], seen: r[2] }; }).filter(function (u) { return u.email; });
}
function findInvite_(email) { var u = null; invitedRows_().forEach(function (x) { if (x.email === email) u = x; }); return u; }

// Sam: add an email to the list
function invite_(b) {
  var email = String(b.email || '').trim().toLowerCase();
  if (!emailOk_(email)) return { ok: false, error: 'that doesn’t look like an email' };
  if (findInvite_(email)) return { ok: true, email: email, already: true };
  var max = Number(props_().getProperty('MAX_USERS')) || MAX_USERS_;
  if (invitedRows_().length >= max) return { ok: false, error: 'that’s ' + max + ' people, the most for now' };
  invitedSheet_().appendRow([email, new Date(), '']);
  return { ok: true, email: email };
}
function usersList_() {
  return { ok: true, users: invitedRows_().map(function (u) { return { email: u.email, invited: u.invited instanceof Date ? u.invited.getTime() : null, seen: u.seen instanceof Date ? u.seen.getTime() : null }; }) };
}
// Sam: take someone off the list (their data is in their own Drive; nothing of theirs is here to delete)
function userRemove_(b) {
  var u = findInvite_(String(b.email || '').toLowerCase()); if (!u) return { ok: false, error: 'not on the list' };
  invitedSheet_().deleteRow(u.row); return { ok: true };
}
// anyone: is this email invited? (also notes when they were last seen, at most every few hours)
function invited_(b) {
  var email = String(b.email || '').trim().toLowerCase(), u = emailOk_(email) ? findInvite_(email) : null;
  if (u) { try { if (!(u.seen instanceof Date) || Date.now() - u.seen.getTime() > 6 * 36e5) invitedSheet_().getRange(u.row, 3).setValue(new Date()); } catch (e) {} }
  return { ok: true, invited: !!u };
}
// an invited person's feedback note → Sam's Notes, tagged with their email (at most 30 a day each)
function feedback_(b) {
  var email = String(b.email || '').trim().toLowerCase(), text = String(b.text || '').trim().slice(0, 1000);
  if (!text || !findInvite_(email)) return { ok: false, error: 'not invited' };
  var cache = CacheService.getScriptCache(), k = 'fb_' + email, n = Number(cache.get(k) || 0); if (n >= 30) return { ok: false, error: 'that’s a lot of feedback for one day' };
  cache.put(k, String(n + 1), 21600);
  return noteAdd_(homeSS_(), { text: text, ts: Date.now(), from: email });
}
