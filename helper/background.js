// assignments helper: reads NC State Moodle and Canvas with the sign-ins already in this Chrome (read-only), then hands
// what it found to the assignments app. If the app is open in a tab, the app saves it; if not, the helper saves it itself:
// a friend's own Drive file, or Sam's sheet. Checks every hour while Chrome is open, and whenever the app opens.
importScripts('lms.js');   // moodleFetch, canvasFetch, moodleKeyAuto: the same code the app uses

const MOODLE = 'https://moodle-courses2527.wolfware.ncsu.edu', CANVAS = 'https://ncsu.instructure.com', APP = 'https://saamuel2.github.io/wheel/';
const CLIENT_ID = '574487352148-1ea865tc37so0davdahq9k3qldg8bkb9.apps.googleusercontent.com';   // the app's own (public) client id, nc state
const UNC_CLIENT = '876778802103-cu47m1s4snp06j708vck6c6h680gvnfr.apps.googleusercontent.com';    // unc: the "assignments app schools" project (shared.js SCHOOLS)
const BACKEND = 'https://script.google.com/macros/s/AKfycbyE5xal4egIeVobrupwSZYgtbmTQL781t3pHox0GeEMQCsSQe7T65qXm1P4pBzDonN5/exec';
let BASE = {   // tests set storage.local 'base' from the service worker itself to point these at a local copy
  moodle: MOODLE, canvas: CANVAS, unccanvas: 'https://canvas.unc.edu', app: APP, drive: 'https://www.googleapis.com/drive/v3/files', up: 'https://www.googleapis.com/upload/drive/v3/files', backend: BACKEND };   // tests point these at a local copy

// ---------- what the helper remembers (this Chrome only) ----------
const blank = () => ({ mode: '', school: 'ncsu', email: '', gtoken: null, fileId: '', samKey: '', codes: [], msite: '', mkey: '',
  moodle: { at: 0, err: '', n: 0 }, canvas: { at: 0, err: '', n: 0 }, last: 0, saved: 0, savedTo: '' });
async function load() { const o = await chrome.storage.local.get(['st', 'base']); if (o.base) BASE = Object.assign({}, BASE, o.base); return Object.assign(blank(), o.st || {}); }
const save = st => chrome.storage.local.set({ st });
const unc = st => st.school === 'unc';   // unc: canvas only (canvas.unc.edu), and its own google project
const site = st => unc(st) ? '' : (st.msite || BASE.moodle).replace(/\/+$/, '');
const canvasOf = st => unc(st) ? BASE.unccanvas : BASE.canvas;

// what the popup and the app are told: no keys or tokens, just how things stand
function status(st, busy) {
  return { v: chrome.runtime.getManifest().version, busy: !!busy, mode: st.mode, school: st.school || 'ncsu', email: st.email, last: st.last, saved: st.saved, savedTo: st.savedTo,
    moodle: { ok: !!st.mkey && !st.moodle.err, at: st.moodle.at, err: st.moodle.err, n: st.moodle.n },
    canvas: { ok: !!st.canvas.at && !st.canvas.err, at: st.canvas.at, err: st.canvas.err, n: st.canvas.n }, moodleUrl: site(st), canvasUrl: canvasOf(st) };
}
function badge(st) {
  const need = st.canvas.err === 'signin' || (!unc(st) && st.moodle.err === 'signin') || st.savedTo === 'google';
  chrome.action.setBadgeText({ text: need ? '!' : '' }); chrome.action.setBadgeBackgroundColor({ color: '#B4552D' });
}
async function tell(st, busy) {   // every open app tab hears how things stand
  const s = status(st, busy); badge(st);
  for (const t of await appTabs()) chrome.tabs.sendMessage(t.id, { type: 'status', status: s }).catch(() => {});
  return s;
}
const appTabs = () => chrome.tabs.query({ url: BASE.app + '*' }).catch(() => []);

// ---------- google, for writing a friend's Drive file when the app isn't open ----------
// the app hands over its sign-in; after it runs out (an hour), a quiet renewal with no screens, as the app itself does
async function gtoken(st) {
  if (st.gtoken && st.gtoken.exp - Date.now() > 120e3) return st.gtoken.token;
  try {
    const p = new URLSearchParams({ client_id: unc(st) ? UNC_CLIENT : CLIENT_ID, redirect_uri: chrome.identity.getRedirectURL(), response_type: 'token', prompt: 'none',
      scope: 'openid email profile https://www.googleapis.com/auth/drive.appdata', include_granted_scopes: 'true' });
    if (st.email) p.set('login_hint', st.email);
    const back = await chrome.identity.launchWebAuthFlow({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + p, interactive: false });
    const h = new URLSearchParams(String(back).split('#')[1] || ''), token = h.get('access_token');
    if (!token) return null; st.gtoken = { token, exp: Date.now() + (Number(h.get('expires_in')) || 3600) * 1000 }; return token;
  } catch (e) { return null; }
}
async function driveSave(st, p) {
  const token = await gtoken(st); if (!token) return false;
  const H = { Authorization: 'Bearer ' + token }, G = async (u, o) => { const r = await fetch(u, Object.assign({}, o, { headers: Object.assign({}, H, (o || {}).headers) })); if (!r.ok) throw new Error('drive ' + r.status); return r; };
  if (!st.fileId) { const j = await (await G(BASE.drive + '?spaces=appDataFolder&fields=files(id)&q=' + encodeURIComponent("name='assignments.json' and trashed=false"))).json(); st.fileId = (j.files && j.files[0] && j.files[0].id) || ''; }
  if (!st.fileId) return false;   // no file yet: they haven't set up the app, so there's nothing to add to
  const doc = await (await G(BASE.drive + '/' + st.fileId + '?alt=media')).json(); if (!doc || !doc.v) return false;
  if (p.moodle) { doc.moodle = doc.moodle || { state: {} }; if (p.moodle.key) { doc.moodle.key = p.moodle.key; doc.moodle.site = p.moodle.site; } doc.moodle.rows = p.moodle.rows; doc.moodle.pulled = p.pulled; doc.moodle.err = ''; }
  if (p.canvas) doc.canvas = { rows: p.canvas.rows, pulled: p.pulled, site: p.canvas.site, err: '' };
  await G(BASE.up + '/' + st.fileId + '?uploadType=media&fields=id,version', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(doc) });
  return true;
}
async function samSave(st, p) {   // sam: moodle to the Moodle tab of his sheet, canvas to the Canvas tab
  if (!st.samKey) return false;
  const send = async b => { const r = await fetch(BASE.backend, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', body: JSON.stringify(Object.assign({ token: st.samKey, pulled: p.pulled }, b)) }); const j = await r.json().catch(() => ({})); return !!(j && j.ok); };
  let ok = true;
  if (p.moodle && p.moodle.rows.length) ok = (await send({ action: 'moodle_save', rows: p.moodle.rows })) && ok;
  if (p.canvas) ok = (await send({ action: 'canvas_save', rows: p.canvas.rows, site: p.canvas.site })) && ok;
  return ok;
}
// the app, if it's open, saves it itself (its own copy stays in step); the tab answers once it has
async function toApp(p) {
  for (const t of await appTabs()) { try { const r = await chrome.tabs.sendMessage(t.id, { type: 'lms', payload: p }); if (r && r.ok) return true; } catch (e) {} }
  return false;
}

// ---------- the check ----------
let running = null;
function sync(why) { if (running) return running; running = run(why).finally(() => { running = null; }); return running; }
async function run(why) {
  const st = await load(); await tell(st, true);
  const p = { pulled: Date.now() }, codes = st.codes || [];
  if (!unc(st)) {   // moodle (sam's backend also checks it hourly with his own key; both write the same Moodle tab). unc has none
    let fresh = false;
    if (!st.mkey) { const k = await moodleKeyAuto(site(st)); if (k) { st.mkey = k; fresh = true; } }
    if (!st.mkey) st.moodle.err = 'signin';
    else try { const rows = await moodleFetch(site(st), st.mkey, codes); p.moodle = { rows, site: site(st), key: fresh || why === 'app' ? st.mkey : '' }; st.moodle = { at: Date.now(), err: '', n: rows.filter(r => r[0] === 'item').length }; }
    catch (e) { const m = String(e && e.message || e); if (/invalid.{0,12}token|token.{0,20}(not found|expired)/i.test(m)) st.mkey = '';   /* the key was revoked: get a new one next time */ st.moodle.err = m.slice(0, 200); }
  }
  try { const rows = await canvasFetch(canvasOf(st), codes); p.canvas = { rows, site: canvasOf(st) }; st.canvas = { at: Date.now(), err: '', n: rows.filter(r => r[0] === 'item').length }; }
  catch (e) { st.canvas.err = e && e.signin ? 'signin' : String(e && e.message || e).slice(0, 200); }
  st.last = Date.now();
  if (p.moodle || p.canvas) {
    let to = '';
    try { if (await toApp(p)) to = 'app'; else if (st.mode === 'drive') to = (await driveSave(st, p)) ? 'drive' : 'google'; else if (st.mode === 'sam') to = (await samSave(st, p)) ? 'sheet' : 'sheet-failed'; else to = 'none'; }
    catch (e) { to = 'failed'; }
    st.savedTo = to; if (/^(app|drive|sheet)$/.test(to)) st.saved = Date.now();
  }
  await save(st); return tell(st, false);
}

// ---------- when ----------
const every = () => chrome.alarms.create('sync', { periodInMinutes: 60, delayInMinutes: 1 });
chrome.runtime.onInstalled.addListener(async () => {
  every();
  // an app tab that was already open (setup waiting on "load unpacked") gets the helper now, without a reload
  for (const t of await appTabs()) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content.js'] }).catch(() => {});
});
chrome.runtime.onStartup.addListener(() => { every(); sync('startup'); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'sync') sync('hour'); });
// signed in again: a moodle or canvas page finishing loading in any tab picks up a check that was waiting for it
chrome.tabs.onUpdated.addListener(async (id, info, tab) => {
  if (info.status !== 'complete' || !tab.url) return; const st = await load();
  const onCanvas = tab.url.startsWith(canvasOf(st)) || (unc(st) && tab.url.startsWith('https://uncch.instructure.com'));   // unc's canvas answers at both
  const waiting = (onCanvas && st.canvas.err === 'signin') || (!unc(st) && tab.url.startsWith(site(st)) && !st.mkey);
  if (waiting && !/\/login|\/saml|shibboleth/i.test(tab.url)) sync('signin');
});
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    const st = await load();
    if (msg.type === 'hello' || msg.type === 'sync') {   // from an app tab: who's signed in there, and its course codes
      const c = msg.creds || {};
      if (c.mode) { const sc = c.school === 'unc' && c.mode === 'drive' ? 'unc' : 'ncsu';
        if (c.mode !== st.mode || sc !== (st.school || 'ncsu') || (c.email && c.email !== st.email)) Object.assign(st, { mkey: '', fileId: '', gtoken: null, moodle: blank().moodle, canvas: blank().canvas });
        Object.assign(st, { mode: c.mode, school: sc, email: c.email || '', samKey: c.samKey || '', fileId: c.fileId || st.fileId, msite: c.msite || st.msite });
        if (c.gtoken && c.gtoken.token && c.gtoken.exp > Date.now()) st.gtoken = { token: c.gtoken.token, exp: c.gtoken.exp }; }
      if (Array.isArray(msg.codes) && msg.codes.length) st.codes = msg.codes.slice(0, 20);
      await save(st);
      if (msg.type === 'sync' || Date.now() - st.last > 10 * 60e3) { sync(msg.type === 'sync' ? 'app' : 'open'); return reply(status(st, true)); }
      return reply(status(st, false));
    }
    if (msg.type === 'status') return reply(status(st, !!running));
    if (msg.type === 'check') { sync('popup'); return reply(status(st, true)); }
    reply({});
  })();
  return true;
});
