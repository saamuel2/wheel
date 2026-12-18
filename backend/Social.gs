// Friends, the weekly race, letters, and campus news.
// Everyone's own assignments stay in their own Drive. Only this lives here, in hidden tabs of the accounts spreadsheet:
//   Friends   – who asked whom, and whether it was accepted
//   Weekly    – each person's completion % for their current week (just the number)
//   Letters   – short notes between friends, deleted after 30 days
//   Pads      – the sketchpad two friends share: one row per mark (a line, some text, a small picture), until someone clears it
// Who is asking: Sam by his key (+ his google email, remembered once), everyone else by their Google sign-in token, checked with Google.

var CLIENTS_ = ['574487352148-1ea865tc37so0davdahq9k3qldg8bkb9.apps.googleusercontent.com', '876778802103-cu47m1s4snp06j708vck6c6h680gvnfr.apps.googleusercontent.com'];   // nc state, unc (public ids)

function hidden_(name, head) {
  var ss = accountsSS_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); try { sh.hideSheet(); } catch (e) {} }
  return sh;
}
function rows_(sh, n) { var last = sh.getLastRow(); if (last < 2) return []; return sh.getRange(2, 1, last - 1, n).getValues().map(function (r, i) { r.row = i + 2; return r; }); }
function ownerEmail_() { return String(props_().getProperty('OWNER_EMAIL') || '').toLowerCase(); }
function nameOf_(email) {
  if (email === ownerEmail_()) { try { var p = readProfile_(); if (p && p.name) return String(p.name).split(' ')[0].toLowerCase(); } catch (e) {} return 'sam'; }
  var u = findInvite_(email); return u && u.name ? String(u.name).split(' ')[0].toLowerCase() : email.split('@')[0];
}
function photoOf_(email) { if (email === ownerEmail_()) { try { var p = readProfile_(); return p && p.photo ? p.photo : ''; } catch (e) { return ''; } } var u = findInvite_(email); return u ? (u.mine || u.photo || '') : ''; }   // the photo they uploaded, else their google photo as their app last reported it
function schoolOfEmail_(email) { if (email === ownerEmail_()) return 'ncsu'; var u = findInvite_(email); return u ? u.school : 'ncsu'; }
function member_(email) { if (!email) return false; if (email === ownerEmail_()) return true; var u = findInvite_(email); return !!u && !u.paused; }

// who is calling: { email, owner } or null
function me_(b) {
  if (who_(b)) {   // sam
    var o = ownerEmail_(), m = String(b.me || '').trim().toLowerCase();
    if (!o && emailOk_(m)) { props_().setProperty('OWNER_EMAIL', m); o = m; }
    return o ? { email: o, owner: true } : null;
  }
  var gt = String(b.gt || ''); if (!gt || gt.length > 4096) return null;
  var C = CacheService.getScriptCache(), key = 'gt_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, gt)).slice(0, 40), hit = C.get(key);
  if (hit) return hit === '-' ? null : { email: hit };
  var email = '';
  try {
    var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(gt), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) { var j = JSON.parse(r.getContentText()), aud = j.azp || j.aud;
      if (CLIENTS_.indexOf(aud) > -1 && String(j.email_verified) === 'true' && emailOk_(String(j.email || '').toLowerCase())) email = String(j.email).toLowerCase(); }
  } catch (e) {}
  if (email && !member_(email)) email = '';   // only people on the invite list
  C.put(key, email || '-', email ? 1200 : 120); return email ? { email: email } : null;
}
function limit_(k, max) { var C = CacheService.getScriptCache(), n = Number(C.get(k) || 0); if (n >= max) return false; C.put(k, String(n + 1), 86400); return true; }

var FR_HEAD_ = ['from', 'to', 'status', 'since'], WK_HEAD_ = ['email', 'week', 'pct', 'at', 'finished'], LT_HEAD_ = ['id', 'from', 'to', 'text', 'sent', 'read'];
function friendRows_() { return rows_(hidden_('Friends', FR_HEAD_), 4).map(function (r) { return { row: r.row, a: String(r[0]).toLowerCase(), b: String(r[1]).toLowerCase(), st: String(r[2]), since: r[3] }; }).filter(function (x) { return x.a && x.b; }); }
function pairOf_(x, y) { var f = null; friendRows_().forEach(function (r) { if ((r.a === x && r.b === y) || (r.a === y && r.b === x)) f = r; }); return f; }

// everything the widgets need, in one call
function social_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  cleanLetters_();
  var E = me.email, fr = friendRows_().filter(function (r) { return r.a === E || r.b === E; });
  var friends = fr.map(function (r) { var o = r.a === E ? r.b : r.a; return { email: o, name: nameOf_(o), school: schoolOfEmail_(o), photo: photoOf_(o), state: r.st === 'ok' ? 'ok' : r.a === E ? 'out' : 'in' }; });
  var ok = friends.filter(function (f) { return f.state === 'ok'; }).map(function (f) { return f.email; }), wk = String(b.wk || '');
  var W = {}; rows_(hidden_('Weekly', WK_HEAD_), 5).forEach(function (r) { W[String(r[0]).toLowerCase()] = { wk: String(r[1]), pct: Number(r[2]), at: r[3] instanceof Date ? r[3].getTime() : 0, fin: r[4] instanceof Date ? r[4].getTime() : 0 }; });
  var race = [E].concat(ok).map(function (e) { var w = W[e], cur = w && w.wk === wk; return { email: e, name: e === E ? 'you' : nameOf_(e), photo: photoOf_(e), pct: cur ? w.pct : null, me: e === E, fin: cur && w.pct >= 100 ? w.fin || w.at : 0 }; });
  var fins = race.filter(function (r) { return r.fin; }).sort(function (a, c) { return a.fin - c.fin; }); fins.forEach(function (r, i) { r.place = i + 1; });   // the podium: who finished the week first
  var cut = Date.now() - 30 * 864e5, letters = rows_(hidden_('Letters', LT_HEAD_), 6).filter(function (r) { var f = String(r[1]).toLowerCase(), t = String(r[2]).toLowerCase(); return (f === E || t === E) && r[4] instanceof Date && r[4].getTime() > cut; })
    .map(function (r) { var f = String(r[1]).toLowerCase(), t = String(r[2]).toLowerCase(), o = f === E ? t : f; return { id: String(r[0]), dir: f === E ? 'out' : 'in', with: o, name: nameOf_(o), text: String(r[3]), at: r[4].getTime(), read: !!r[5] || f === E }; })
    .sort(function (a, c) { return c.at - a.at; }).slice(0, 60);
  var pads = {}; rows_(hidden_('Pads', PD_HEAD_), 6).forEach(function (r) { var k = String(r[0]), at = r[5] instanceof Date ? r[5].getTime() : 0, ks = k.split('|'); if (ks.indexOf(E) < 0) return; var o = ks[0] === E ? ks[1] : ks[0]; if (!pads[o] || at > pads[o].at) pads[o] = { at: at, by: String(r[2]).toLowerCase() === E ? 'me' : 'them' }; });
  var mine = false; try { mine = me.owner ? !!(readProfile_() || {}).mine : !!(findInvite_(E) || {}).mine; } catch (e) {}
  return { ok: true, me: E, friends: friends, race: race, letters: letters, pads: pads, photo: photoOf_(E), mine: mine };   // photo/mine: your own picture as friends see it, and whether you uploaded it
}
// ---------- the shared sketchpad ----------
// a mark: { k: 'l' line | 't' text | 'i' picture, ... } – lines are points scaled to 0–1000 so the pad looks the same at any size.
// marks say who made them, never a colour: each app paints "you" and "them" in its own theme's colours.
var PD_HEAD_ = ['pair', 'id', 'by', 'kind', 'data', 'at'];
function padKey_(a, b) { return [a, b].sort().join('|'); }
function padFriend_(b) { var me = me_(b); if (!me) return { err: { ok: false, error: 'signin' } }; var w = String(b['with'] || '').toLowerCase(), p = pairOf_(me.email, w);
  if (!p || p.st !== 'ok') return { err: { ok: false, error: 'you can only share a pad with a friend' } }; return { me: me, key: padKey_(me.email, w) }; }
function padVer_(key, set) { var C = CacheService.getScriptCache(), k = 'padv_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, key)); if (set) { C.put(k, String(set), 21600); return set; } return Number(C.get(k) || 0); }
function padMark_(m) {   // keep only what a mark needs, and keep it small
  if (!m || typeof m !== 'object') return null; var n = function (v) { v = Math.round(Number(v)); return v >= 0 && v <= 1000 ? v : null; };
  if (m.k === 'l') { var p = [].concat(m.p || []).slice(0, 1200).map(n); if (p.length < 2 || p.some(function (v) { return v === null; })) return null; return { k: 'l', p: p, w: Math.max(1, Math.min(4, Number(m.w) || 2)), e: !!m.e }; }
  if (m.k === 't') { var t = String(m.t || '').slice(0, 140); if (!t.trim() || n(m.x) === null || n(m.y) === null) return null; return { k: 't', t: t, x: n(m.x), y: n(m.y) }; }
  if (m.k === 's') { var v = String(m.v || ''); if (!(/^st:[a-z]{2,12}$/.test(v) || (v.length <= 16 && !/[<>"&]/.test(v) && v.trim()))) return null; var z = Math.round(Number(m.z)); if (!(z >= 30 && z <= 700) || n(m.x) === null || n(m.y) === null) return null; return { k: 's', v: v, x: n(m.x), y: n(m.y), z: z }; }   // an emoji stamp or a drawn sticker
  if (m.k === 'i') { var s = String(m.s || ''); if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s) || s.length > 45000) return null; if ([m.x, m.y, m.w, m.h].some(function (v) { return n(v) === null; })) return null; return { k: 'i', s: s, x: n(m.x), y: n(m.y), w: n(m.w), h: n(m.h) }; }
  return null; }
function padGet_(b) {
  var f = padFriend_(b); if (f.err) return f.err; var v = padVer_(f.key), since = Number(b.since || 0);
  if (v && since >= v) return { ok: true, same: true, v: v };   // nothing new since you last looked: no sheet read at all
  var E = f.me.email, marks = rows_(hidden_('Pads', PD_HEAD_), 6).filter(function (r) { return String(r[0]) === f.key; }).map(function (r) { var d = {}; try { d = JSON.parse(String(r[4])); } catch (e) {} d.id = String(r[1]); d.by = String(r[2]).toLowerCase() === E ? 'me' : 'them'; d.at = r[5] instanceof Date ? r[5].getTime() : 0; return d; });
  if (!v) v = padVer_(f.key, Date.now()); return { ok: true, v: v, marks: marks };
}
function padAdd_(b) {
  var f = padFriend_(b); if (f.err) return f.err;
  var M = [].concat(b.marks || []).slice(0, 20).map(padMark_).filter(Boolean); if (!M.length) return { ok: false, error: 'nothing to add' };
  if (!limit_('pd_' + f.me.email, 1500)) return { ok: false, error: 'that’s a lot of drawing for one day. try tomorrow' };
  { var sh = hidden_('Pads', PD_HEAD_), now = new Date(), ids = [], rows = M.map(function (m) { var id = Utilities.getUuid().slice(0, 10); ids.push(id); var k = m.k; return [f.key, id, f.me.email, k, JSON.stringify(m), now]; });
    if (rows_(sh, 1).filter(function (r) { return String(r[0]) === f.key; }).length + rows.length > 800) return { ok: false, error: 'the pad is full. clear it to keep drawing' };
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 6).setValues(rows); return { ok: true, ids: ids, v: padVer_(f.key, now.getTime()) }; }   // write_ already holds the lock
}
function padEdit_(b) {   // the move tool: your own mark, moved or resized (same kind, new position)
  var f = padFriend_(b); if (f.err) return f.err; var id = String(b.id || ''), m = padMark_(b.mark); if (!m) return { ok: false, error: 'couldn’t move that' };
  var sh = hidden_('Pads', PD_HEAD_), R = rows_(sh, 4).filter(function (r) { return String(r[0]) === f.key && String(r[1]) === id && String(r[2]).toLowerCase() === f.me.email && String(r[3]) === m.k; });
  if (!R.length) return { ok: false, error: 'you can only move your own marks' }; sh.getRange(R[0].row, 5).setValue(JSON.stringify(m));
  return { ok: true, v: padVer_(f.key, Date.now()) };
}
function padErase_(b) {   // the eraser: take whole marks off the pad you share (a stroke, a picture or text, whoever made it)
  var f = padFriend_(b); if (f.err) return f.err; var ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 200), sh = hidden_('Pads', PD_HEAD_);
  rows_(sh, 2).filter(function (r) { return String(r[0]) === f.key && ids.indexOf(String(r[1])) >= 0; }).reverse().forEach(function (r) { sh.deleteRow(r.row); });
  return { ok: true, v: padVer_(f.key, Date.now()) };
}
function padUndo_(b) {   // take back your own last mark
  var f = padFriend_(b); if (f.err) return f.err; var id = String(b.id || ''), sh = hidden_('Pads', PD_HEAD_);
  var R = rows_(sh, 3).filter(function (r) { return String(r[0]) === f.key && String(r[1]) === id && String(r[2]).toLowerCase() === f.me.email; }); if (R.length) sh.deleteRow(R[0].row);
  return { ok: true, v: padVer_(f.key, Date.now()) };
}
function padClear_(b) {
  var f = padFriend_(b); if (f.err) return f.err;
  var sh = hidden_('Pads', PD_HEAD_), R = rows_(sh, 1); for (var i = R.length - 1; i >= 0; i--) if (String(R[i][0]) === f.key) sh.deleteRow(R[i].row);
  return { ok: true, v: padVer_(f.key, Date.now()) };
}
function friendAdd_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var to = String(b.to || '').trim().toLowerCase();
  if (!emailOk_(to)) return { ok: false, error: 'that doesn’t look like an email' };
  if (to === me.email) return { ok: false, error: 'that’s you' };
  if (!member_(to)) return { ok: false, error: 'they aren’t using the app yet' };
  var p = pairOf_(me.email, to), sh = hidden_('Friends', FR_HEAD_);
  if (p) { if (p.st !== 'ok' && p.b === me.email) { sh.getRange(p.row, 3, 1, 2).setValues([['ok', new Date()]]); return { ok: true, state: 'ok' }; } return { ok: true, state: p.st === 'ok' ? 'ok' : 'out', already: true }; }
  if (!limit_('fr_' + me.email, 15)) return { ok: false, error: 'that’s enough requests for today' };
  sh.appendRow([me.email, to, 'pending', new Date()]); return { ok: true, state: 'out' };
}
function friendOk_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var p = pairOf_(me.email, String(b.email || '').toLowerCase()); if (!p || p.b !== me.email) return { ok: false, error: 'no request from them' };
  hidden_('Friends', FR_HEAD_).getRange(p.row, 3, 1, 2).setValues([['ok', new Date()]]); return { ok: true };
}
function friendRemove_(b) {   // decline, cancel, or unfriend
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var p = pairOf_(me.email, String(b.email || '').toLowerCase()); if (!p) return { ok: true };
  hidden_('Friends', FR_HEAD_).deleteRow(p.row); return { ok: true };
}
function weekSet_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var wk = String(b.wk || ''), pct = Math.round(Number(b.pct)); if (!/^\d{4}-\d{2}-\d{2}$/.test(wk) || !(pct >= 0 && pct <= 100)) return { ok: false, error: 'bad week' };
  var sh = hidden_('Weekly', WK_HEAD_), have = rows_(sh, 5).filter(function (r) { return String(r[0]).toLowerCase() === me.email; })[0];
  var fin = pct >= 100 ? (have && String(have[1]) === wk && have[4] instanceof Date ? have[4] : new Date()) : '';   // when they first hit 100% this week
  if (have) sh.getRange(have.row, 2, 1, 4).setValues([[wk, pct, new Date(), fin]]); else sh.appendRow([me.email, wk, pct, new Date(), fin]);
  return { ok: true };
}
function letterSend_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var to = String(b.to || '').toLowerCase(), text = String(b.text || '').replace(/\s+$/, '').slice(0, 500);
  if (!text.trim()) return { ok: false, error: 'write something first' };
  var p = pairOf_(me.email, to); if (!p || p.st !== 'ok') return { ok: false, error: 'you can only write to friends' };
  if (!limit_('lt_' + me.email, 40)) return { ok: false, error: 'that’s a lot of letters today. try tomorrow' };
  var id = Utilities.getUuid().slice(0, 12); hidden_('Letters', LT_HEAD_).appendRow([id, me.email, to, text, new Date(), '']); return { ok: true, id: id, at: Date.now() };
}
function letterRead_(b) {
  var me = me_(b); if (!me) return { ok: false, error: 'signin' };
  var sh = hidden_('Letters', LT_HEAD_), ids = [].concat(b.ids || b.id || []).map(String);
  rows_(sh, 6).forEach(function (r) { if (ids.indexOf(String(r[0])) > -1 && String(r[2]).toLowerCase() === me.email && !r[5]) sh.getRange(r.row, 6).setValue(new Date()); });
  return { ok: true };
}
function cleanLetters_() {   // once a day: letters older than 30 days go
  var C = CacheService.getScriptCache(); if (C.get('lt_clean')) return; C.put('lt_clean', '1', 86400);
  var sh = hidden_('Letters', LT_HEAD_), cut = Date.now() - 30 * 864e5, R = rows_(sh, 6);
  for (var i = R.length - 1; i >= 0; i--) if (!(R[i][4] instanceof Date) || R[i][4].getTime() < cut) sh.deleteRow(R[i].row);
}

// ---------- campus news: each source's feed, read every half hour, headlines only ----------
var NEWS_ = [
  { id: 'technician', name: 'technician', school: 'ncsu', kind: 'student', urls: ['https://technicianonline.com/feed/'] },
  { id: 'nubian', name: 'the nubian message', school: 'ncsu', kind: 'student', urls: ['https://thenubianmessage.com/feed/'] },
  { id: 'wknc', name: 'wknc 88.1', school: 'ncsu', kind: 'outlet', urls: ['https://wknc.org/feed/'] },
  { id: 'ncsunews', name: 'nc state news', school: 'ncsu', kind: 'official', urls: ['https://news.ncsu.edu/feed/'] },
  { id: 'dth', name: 'the daily tar heel', school: 'unc', kind: 'student', urls: ['https://www.dailytarheel.com/feed', 'https://www.dailytarheel.com/section/news.xml'] },
  { id: 'thewell', name: 'the well', school: 'unc', kind: 'official', urls: ['https://www.unc.edu/feed/'] }
];
function rssItems_(xml) {
  var out = [], dec = function (s) { s = String(s || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').replace(/<[^>]+>/g, '');
    return s.replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); }).replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
      .replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); };
  var tag = function (it, t) { var m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>', 'i').exec(it); return m ? dec(m[1]) : ''; };
  var re = /<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi, m;
  while ((m = re.exec(xml)) && out.length < 15) { var it = m[0], link = tag(it, 'link'); if (!link) { var lm = /<link[^>]*href="([^"]+)"/i.exec(it); link = lm ? lm[1] : ''; }
    var when = Date.parse(tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'updated') || tag(it, 'dc:date')) || 0, title = tag(it, 'title');
    var author = (tag(it, 'dc:creator') || tag(it, 'author') || '').replace(/^by\s+/i, '').replace(/\s*,\s*(staff|senior|assistant|managing|news|sports|culture|opinion|feature|copy|photo)[^,]*$/i, '');
    var raw = it.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), im = /<media:(?:content|thumbnail)[^>]*\burl="([^"]+)"/i.exec(raw) || /<enclosure[^>]*\burl="([^"]+\.(?:jpe?g|png|webp|gif)[^"]*)"/i.exec(raw) || /<img[^>]*\bsrc="([^"]+)"/i.exec(raw), img = im && /^https:\/\//.test(im[1]) ? im[1].slice(0, 500) : '';   // a picture for the card, if the feed has one
    var bm = /<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i.exec(it) || /<description[^>]*>([\s\S]*?)<\/description>/i.exec(it) || /<summary[^>]*>([\s\S]*?)<\/summary>/i.exec(it) || /<content[^>]*>([\s\S]*?)<\/content>/i.exec(it);
    var body = bm ? bm[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1') : ''; if (!/</.test(body)) body = body.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');   // the article text, read in the app: plain paragraphs
    body = body.replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi, '').replace(/<\/(p|div|h[1-6]|li|blockquote)>|<br\s*\/?>/gi, '\n').split('\n').map(dec).filter(function (x) { return x.length > 1 && !/^the post .* appeared first on/i.test(x); }).join('\n').slice(0, 600);   // just the opening: the drawer reads the rest from the article's page
    if (title && /^https?:\/\//.test(link)) out.push({ title: title.slice(0, 200), author: author.slice(0, 80), link: link, at: when, img: img, body: body }); }
  return out;
}
// run by hand in the Apps Script editor (choose newsTest, press run, open the log): what each news address answers, without the cache
function newsTest() {
  NEWS_.forEach(function (s) { s.urls.forEach(function (u) { var line;
    try { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (assignments app; campus news widget)' } }), txt = r.getContentText(), items = rssItems_(txt);
      line = r.getResponseCode() + ' · ' + items.length + ' items' + (items[0] ? ' · newest ' + new Date(items[0].at).toDateString() : '') + (items.length ? '' : ' · starts: ' + txt.slice(0, 120).replace(/\s+/g, ' ')); }
    catch (e) { line = 'failed: ' + e.message; }
    Logger.log(s.id + '  ' + u + '\n   ' + line); }); });
  NEWS_.forEach(function (s) { CacheService.getScriptCache().remove('news_' + s.id); });   // so the app fetches fresh next time
  Logger.log('what the app gets: ' + JSON.stringify(news_({}).sources.map(function (x) { return x.id + (x.ok ? ' ok' : ' NOT ok'); })));
}
function newsText_(b) {   // the opening paragraphs of an article, for the drawer (cached a day)
  var link = String(b.link || ''), host = (/^https:\/\/([^\/]+)\//.exec(link) || [])[1] || '', ok = NEWS_.some(function (s) { return s.urls.some(function (u) { return u.indexOf('https://' + host + '/') === 0; }); });
  if (!ok) return { ok: false, error: 'not a campus news link' };
  var C = CacheService.getScriptCache(), key = 'nt_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, link)), hit = C.get(key); if (hit) return { ok: true, paras: JSON.parse(hit) };
  var r = UrlFetchApp.fetch(link, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (assignments app; campus news widget)' } }); if (r.getResponseCode() !== 200) return { ok: false, error: 'couldn’t open the article' };
  var html = r.getContentText(), main = (/<article[\s\S]*?<\/article>/i.exec(html) || /<main[\s\S]*?<\/main>/i.exec(html) || [html])[0].replace(/<(script|style|figure|figcaption|aside|nav|header|footer|form)[\s\S]*?<\/\1>/gi, '');
  var dec = function (x) { return x.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); }).replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); }).replace(/&quot;/g, '"').replace(/&apos;|&#039;|&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); };
  var paras = [], re = /<p[\s>][\s\S]*?<\/p>/gi, m, len = 0; while ((m = re.exec(main)) && paras.length < 8 && len < 2500) { var t = dec(m[0]); if (t.length > 40) { paras.push(t); len += t.length; } }
  C.put(key, JSON.stringify(paras), 86400); return { ok: true, paras: paras };
}
function news_(b) {
  var C = CacheService.getScriptCache(), want = NEWS_.filter(function (s) { return !C.get('news_' + s.id); }), now = Date.now();
  // fetch what isn't cached: every source's first address at once, then fallbacks for the ones that failed
  for (var round = 0; round < 3 && want.length; round++) {
    var batch = want.filter(function (s) { return s.urls[round]; }); if (!batch.length) break;
    var res = []; try { res = UrlFetchApp.fetchAll(batch.map(function (s) { return { url: s.urls[round], muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 (assignments app; campus news widget)' } }; })); } catch (e) { res = []; }
    var next = [];
    batch.forEach(function (s, i) { var r = res[i], items = [];
      try { if (r && r.getResponseCode() === 200) items = rssItems_(r.getContentText()); } catch (e) {}
      try { var js = JSON.stringify(items); if (js.length > 60000) js = JSON.stringify(items.map(function (x) { x.body = ''; return x; }));   // the cache holds 100 kB a value: never let one source break the rest
        if (items.length) C.put('news_' + s.id, js, 1800); else if (s.urls[round + 1]) next.push(s); else C.put('news_' + s.id, '[]', 900); } catch (e) { if (s.urls[round + 1]) next.push(s); } });
    want = next;
  }
  var items = [], sources = NEWS_.map(function (s) { var got = []; try { got = JSON.parse(C.get('news_' + s.id) || '[]'); } catch (e) {}
    got.filter(function (x) { return !x.at || now - x.at < 21 * 864e5; }).slice(0, 12).forEach(function (x) { items.push({ src: s.id, title: x.title, author: x.author, link: x.link, at: x.at, img: x.img || '', body: x.body || '' }); });
    return { id: s.id, name: s.name, school: s.school, kind: s.kind, ok: got.length > 0 }; });
  items.sort(function (a, c) { return (c.at || 0) - (a.at || 0); });
  return { ok: true, sources: sources, items: items };
}
