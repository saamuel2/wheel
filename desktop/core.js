'use strict';
const IC = { more: '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>', plus: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>', r: '<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>', l: '<svg class="ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>', ext: '<svg class="ic" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16L16 8M9 8h7v7"/></svg>' };   // one icon family (line, rounded, same stroke) instead of text glyphs
// little pictures of each sidebar option, for settings → appearance → sidebar
const SIDE_PIC = {
  frog: '<svg viewBox="0 0 40 64"><defs><linearGradient id="sdfg" x2="0" y2="1"><stop offset="0" stop-color="#9DBAD8"/><stop offset="1" stop-color="#E6ECEA"/></linearGradient></defs><rect width="40" height="64" rx="7" fill="url(#sdfg)"/><path d="M0 51h40v6a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" fill="#8FB0B0"/><path d="M3 64C3 52 4 40 5 33M8 64c0-10 1-20 2-26" stroke="#6A7E58" stroke-width="1.2" fill="none"/><ellipse cx="5" cy="36" rx="1.6" ry="4" fill="#7A5236"/><ellipse cx="28" cy="57" rx="11" ry="2.6" fill="#5C8C62"/><ellipse cx="29" cy="52" rx="7" ry="5" fill="#6A9E54"/><ellipse cx="25" cy="49" rx="5" ry="3.4" fill="#6A9E54"/><circle cx="25" cy="45.6" r="2.1" fill="#6A9E54"/><circle cx="25" cy="45.6" r="1.4" fill="#E2C24E"/><circle cx="24.7" cy="45.7" r=".6" fill="#111"/><g fill="#2A2A2A"><circle cx="11" cy="14" r=".9"/><circle cx="20" cy="9" r=".9"/><circle cx="31" cy="20" r=".9"/></g><g transform="translate(17 27)"><ellipse cx="-2.4" cy="-1" rx="2.6" ry="2" fill="#D2587E"/><ellipse cx="2.4" cy="-1" rx="2.6" ry="2" fill="#D2587E"/><ellipse cx="-1.8" cy="1.6" rx="1.6" ry="1.3" fill="#B84A6C"/><ellipse cx="1.8" cy="1.6" rx="1.6" ry="1.3" fill="#B84A6C"/></g></svg>',
  pebbles: '<svg viewBox="0 0 40 64"><defs><linearGradient id="sdpb" x2="0" y2="1"><stop offset="0" stop-color="#A9C0D8"/><stop offset="1" stop-color="#E8E4DA"/></linearGradient></defs><rect width="40" height="64" rx="7" fill="url(#sdpb)"/><path d="M0 40c8-4 14-3 20-5s14-2 20 1v9H0z" fill="#BCC3C6"/><path d="M0 52h40v5a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" fill="#E2DACB"/><ellipse cx="20" cy="49" rx="9" ry="3.6" fill="#7FA38A"/><ellipse cx="20.6" cy="42.6" rx="7.4" ry="3.2" fill="#8B6FD6" opacity=".8"/><ellipse cx="19.6" cy="36.8" rx="6" ry="2.8" fill="#E08A3C" opacity=".85"/><ellipse cx="20.4" cy="31.6" rx="4.6" ry="2.3" fill="#7FA38A"/><ellipse cx="20" cy="27.4" rx="3.4" ry="1.8" fill="#D2587E" opacity=".85"/><ellipse cx="8" cy="58" rx="3" ry="1.4" fill="#ABA59B"/><ellipse cx="32" cy="59" rx="3.4" ry="1.5" fill="#ABA59B"/></svg>',
  wheel: '<svg viewBox="0 0 40 64"><rect width="40" height="64" rx="7" fill="var(--card2)"/><g fill="none" stroke-width="3.2" transform="rotate(-90 20 32)"><circle cx="20" cy="32" r="14" stroke="var(--track)"/><circle cx="20" cy="32" r="14" stroke="#7FB38A" stroke-dasharray="60 100"/><circle cx="20" cy="32" r="9.5" stroke="var(--track)"/><circle cx="20" cy="32" r="9.5" stroke="#7FA3D8" stroke-dasharray="34 100"/><circle cx="20" cy="32" r="5" stroke="var(--track)"/><circle cx="20" cy="32" r="5" stroke="#D49A7A" stroke-dasharray="22 100"/></g></svg>',
  lamp: '<svg viewBox="0 0 40 64"><rect width="40" height="64" rx="7" fill="var(--well)"/><path d="M8 58c-3-6 2-12 8-12s6-6 11-5 8 7 6 12-6 7-13 7-10 2-12-2z" fill="#8FA8C8"/><path d="M14 47c2-4 8-4 9 0s-3 5-6 5-4-2-3-5z" fill="#C49A7A"/><circle cx="25" cy="22" r="6" fill="#9DB48A"/><circle cx="16" cy="12" r="3" fill="#B4A4C8"/></svg>',
  fireflies: '<svg viewBox="0 0 40 64"><defs><radialGradient id="sdf"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient><linearGradient id="sdfs" x2="0" y2="1"><stop offset="0" stop-color="#18282B"/><stop offset="1" stop-color="#2A4236"/></linearGradient></defs><rect width="40" height="64" rx="7" fill="url(#sdfs)"/><circle cx="12" cy="26" r="6" fill="url(#sdf)"/><circle cx="27" cy="34" r="5" fill="url(#sdf)" opacity=".8"/><circle cx="20" cy="44" r="4" fill="url(#sdf)" opacity=".7"/><circle cx="30" cy="18" r="3" fill="url(#sdf)" opacity=".6"/><clipPath id="sdfc"><rect width="40" height="64" rx="7"/></clipPath><path clip-path="url(#sdfc)" d="M0 64V58l3-6 2 6 3-8 2 8 3-5 2 5 4-9 2 9 3-6 2 6 3-7 2 7 3-5 2 5 4-6v12z" fill="#122019"/></svg>',
  pond: '<svg viewBox="0 0 40 64"><rect width="40" height="64" rx="7" fill="#B9C8BF"/><g fill="#5C7C60"><path d="M13 18 L13 9 A9 9 0 1 0 21 13 Z"/><path d="M27 40 L27 32 A8 8 0 1 0 34 37 Z"/><path d="M12 52 L12 46 A6 6 0 1 0 17 50 Z"/></g><g fill="#E8A0B0"><circle cx="13" cy="18" r="3.2"/><circle cx="27" cy="40" r="2.6"/></g><circle cx="13" cy="18" r="1.2" fill="#F6E0A0"/><ellipse cx="24" cy="24" rx="5" ry="1.6" fill="rgba(40,60,55,.25)"/></svg>',
  tree: '<svg viewBox="0 0 40 64"><defs><linearGradient id="sdts" x2="0" y2="1"><stop offset="0" stop-color="#8FB4DC"/><stop offset="1" stop-color="#E4EBEF"/></linearGradient></defs><rect width="40" height="64" rx="7" fill="url(#sdts)"/><path d="M10 64 C 6 44, 30 36, 24 4" fill="none" stroke="#7A6656" stroke-width="2.6" stroke-linecap="round"/><g stroke="#7A6656" stroke-width="1.1" stroke-linecap="round"><path d="M15 44 L5 38"/><path d="M20 32 L33 27"/><path d="M23 18 L12 12"/></g><g><ellipse cx="6" cy="37" rx="3.4" ry="1.5" fill="#6FB17C" transform="rotate(-30 6 37)"/><ellipse cx="32" cy="26" rx="3.4" ry="1.5" fill="#5E9AD8" transform="rotate(-20 32 26)"/><ellipse cx="12" cy="11" rx="3" ry="1.3" fill="#B9B9B2" transform="rotate(30 12 11)"/></g></svg>' };

// ===================== connection =====================
const API = 'https://script.google.com/macros/s/AKfycbyE5xal4egIeVobrupwSZYgtbmTQL781t3pHox0GeEMQCsSQe7T65qXm1P4pBzDonN5/exec';
const FALL26_ID = '1qtYm2XQwOKEK4u-cE_PcxbEWTcJYpa8EZ-6ceO_hwJ0';
// the open semester's own sheet (fall 2026 until the semester list has loaded)
const termSheetId = () => { const t = typeof termNow === 'function' && data ? termNow() : null; return t && t.sheet && t.sheet !== 'demo' ? t.sheet : FALL26_ID; };
const sheetUrl = () => 'https://docs.google.com/spreadsheets/d/' + termSheetId() + '/edit';
const DEMO = /[?&]demo/.test(location.search) || !/github\.io$/.test(location.hostname);
if (DEMO) setTimeout(() => demoBar(false), 0);
setTimeout(() => helpOn(store.get('wheel-help', null) == null ? !isOwner() : store.get('wheel-help')), 0);   // "?" help: on for friends and the demo
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});   // opens offline from the saved copy
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let KEY = store.get('wheel-token', '') || (() => { try { return localStorage.getItem('wheel-key') || ''; } catch (e) { return ''; } })();   // one key for both apps on this browser
// a friend signs in with google; their data lives in their own google drive and never reaches the backend (cloud.js). KEY is Sam's own key.
const CLOUD = () => !KEY && !DEMO && !!(window.Cloud && Cloud.user()), authed = () => !!(KEY || CLOUD()), isOwner = () => !!KEY, authOf = () => ({ token: KEY });
let TERM = store.get('desk-term', '');   // the semester you picked ('' = whichever is current)
let SEM_START = new Date(2026, 7, 16).getTime();   // Sunday of week 1, same as the phone (classes began Wed Aug 19, 2026)

// ===================== helpers =====================
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], MONS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const D0 = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const today = () => D0(Date.now());
const md = ms => { const d = new Date(ms); return (d.getMonth() + 1) + '/' + d.getDate(); };
const dayLabel = ms => DAYS[new Date(ms).getDay()] + ' ' + md(ms);
const ymd = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fromYmd = s => { const p = String(s).split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); };
const weekStart = ms => { const d = new Date(D0(ms)); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
const addDays = (ms, n) => { const d = new Date(ms); d.setDate(d.getDate() + n); return d.getTime(); };   // calendar days, safe across daylight-saving changes
const weekNo = ms => Math.round((weekStart(ms) - SEM_START) / 6048e5) + 1;
const weekTitle = ws => { const n = weekNo(ws); return (n < 1 ? 'before the semester' : 'week ' + n) + ' (' + md(ws) + ' – ' + md(addDays(ws, 6)) + ')'; };
const fp = n => n == null || n === '' || isNaN(n) ? '–' : String(Math.round(n * 1000) / 1000);   // grade points: 4.333 × 3 = 12.999, not 13
const f2 = n => n == null || n === '' || isNaN(n) ? '–' : (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '');
const fmtG = g => g == null || g === '' ? '' : (typeof g === 'number' ? f2(g) : String(g));
let CALS = store.get('wheel-cals', {});
function calList() {
  if (DEMO) return [{ name: 'personal', col: '#4F8EF7', sel: true }, { name: 'work', col: '#34A853', sel: true }, { name: 'Classes', col: '#9B6BD3', sel: true }, { name: 'US holidays', col: '#E67C73', sel: false }];
  const a = data && data.calendars; if (a && a.length) return a;
  const m = {}, out = []; ((data && data.events) || []).forEach(e => { if (e.cal && !m[e.cal]) { m[e.cal] = 1; out.push({ name: e.cal, col: e.col, sel: true }); } }); return out;
}
const calOn = name => { if (name == null || name === '') return true; if (name in CALS) return !!CALS[name]; const c = calList().find(x => x.name === name); return !c || c.sel !== false; };
// a calendar's label: your main calendar (or any email-named one) reads "personal"; the rest lowercase
const calName = n => { const L = (data && data.calendars) || [], m = L.find(c => c.main); return (m && n === m.name) || /@/.test(String(n || '')) ? 'personal' : String(n || '').toLowerCase(); };
function shownEv() { const seen = {}; return ((data && data.events) || []).filter(e => { if (!calOn(e.cal)) return false; const k = e.n + '|' + e.t; if (seen[k]) return false; seen[k] = 1; return true; }); }
const same = (x, y) => String(x == null ? '' : x) === String(y == null ? '' : y);
const CHECK = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="var(--chkc)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const EYE_SHUT = '<svg viewBox="1 5 22 14" width="22" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c2.2 3.6 5.4 5.4 9 5.4s6.8-1.8 9-5.4"/><path d="M5.2 14.6 3.5 16.6M9.2 16.4l-.9 2.4M14.8 16.4l.9 2.4M18.8 14.6l1.7 2"/></svg>';   // the original closed eye (sam prefers it)
const TICK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
const CAL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
const EYE_OPEN = '<svg viewBox="1 5 22 14" width="22" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c2.2-3.6 5.4-5.4 9-5.4s6.8 1.8 9 5.4c-2.2 3.6-5.4 5.4-9 5.4S5.2 15.6 3 12z"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/></svg>';   // same lids as the closed eye
const PENCIL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>';
const CD = Object.assign({ mode: 'ldoc', ldoc: '', title: '', date: '' }, store.get('wheel-cd', {}));   // same countdown settings as the phone
const saveCD = () => store.set('wheel-cd', CD);
const EXTRA = ['wv'];   // wolf village: on the sheet, never graded
const blankCls = c => /^\W*$/.test(String(c || '').replace(/[‎‏\s]/g, ''));
const isExtra = c => EXTRA.includes(String(c || '').toLowerCase()) || blankCls(c);
const bigType = y => /^(EX|PR|ES|FI)/i.test(String(y || ''));   // exams, finals, projects and essays stand out, like on the sheet

const COLORS = { bch351: '#b2e2b6', bio240: '#9ed2f6', bsc494: '#e4b39b', gn427: '#d3f1bf', gn521: '#91e3d6', pb421: '#c2c7f8', phi325: '#fbe0a3', e115: '#e2d5f8', wv: '#A6A6B1', lab: '#A6A6B1', hc: '#A6A6B1' };
const SPARE = ['#b2e2b6', '#9ed2f6', '#e4b39b', '#d3f1bf', '#91e3d6', '#c2c7f8', '#fbe0a3', '#e2d5f8', '#f6b8c9', '#bfe6ef'];
const TMAP = {
  light: { '#b2e2b6': '#2FA84F', '#9ed2f6': '#2F8FD8', '#e4b39b': '#D9714A', '#d3f1bf': '#6BB33A', '#91e3d6': '#14A89A', '#c2c7f8': '#6670D8', '#fbe0a3': '#E09A14', '#e2d5f8': '#9A62D8', '#A6A6B1': '#8E8E93', '#f6b8c9': '#D9577D', '#bfe6ef': '#2C9DB5' },
  elegant: { '#b2e2b6': '#426345', '#9ed2f6': '#4F7F86', '#e4b39b': '#8C5A7A', '#d3f1bf': '#5E9A5A', '#91e3d6': '#3F7A5C', '#c2c7f8': '#6A5A8C', '#fbe0a3': '#A0627A', '#e2d5f8': '#5E7A56', '#A6A6B1': '#7A8478', '#f6b8c9': '#9A4E62', '#bfe6ef': '#4A7480' }
};
TMAP.moody = TMAP.elegant;
let THEME = document.documentElement.getAttribute('data-theme') || 'default';
function colorFor(code) {
  const k = String(code || '').toLowerCase().replace(/\s+/g, '');
  let c = COLORS[k] || (data && data.colors && data.colors[k]);
  if (!c) { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; c = SPARE[h % SPARE.length]; }
  const m = TMAP[THEME]; return (m && m[c]) || c;
}

// ===================== data =====================
const CBP = {};   // completion bar heights last shown, so a change grows from there
// motion settings: one switch for everything, one per effect; each effect is a class on <html>
const MOTION_LIST = [['lift', 'cards lift'], ['ring', 'wheel ring focus'], ['squish', 'press squish'], ['burst', 'check burst'], ['count', 'numbers count up'],
  ['page', 'page transitions'], ['donut', 'donuts draw in'], ['confetti', '100% week confetti'], ['row', 'sheet row hover']];
const MO = Object.assign({ all: true }, Object.fromEntries(MOTION_LIST.map(m => [m[0], true])), store.get('desk-motion', {}));
const mo = k => MO.all && MO[k];
function applyMotion() { const h = document.documentElement; MOTION_LIST.forEach(([k]) => h.classList.toggle('m-' + k, !!mo(k))); if (typeof placePill === 'function') placePill(); }
applyMotion();
function motionRows() {
  const sw = (k, on) => `<label class="sw"><input type="checkbox" data-mo="${k}"${on ? ' checked' : ''}><i></i></label>`;
  return `<div class="row"><span class="fx">all motion</span>${sw('all', MO.all)}</div>` + MOTION_LIST.map(([k, l]) => `<div class="row${MO.all ? '' : ' mo-sub'}"><span class="fx">${l}</span>${sw(k, MO[k])}</div>`).join('');
}
// numbers that tick to their new value: cnt(key, value, decimals) marks the spot; countUp() runs after each render
const WKP = {};   // each week's last-shown completion, so confetti fires only on the step to 100%
const CNT = {}; let COUNT0 = false;   // COUNT0: numbers on a page you just opened count up from 0
function cnt(key, v, dec) { if (v == null || isNaN(v)) return '–'; return `<span class="cnt" data-ck="${esc(key)}" data-cv="${v}" data-cd="${dec}">${fmtN(v, dec)}</span>`; }
function fmtN(v, dec) { return dec === 2 ? f2(v) : Number(v).toFixed(dec); }
function countUp() {
  document.querySelectorAll('.cnt[data-ck]').forEach(el => {
    const k = el.dataset.ck, v = +el.dataset.cv, dec = +el.dataset.cd, was = CNT[k]; CNT[k] = v;
    const from = was == null ? (COUNT0 && !/^(cp-|wk|chip-)/.test(k) ? 0 : null) : was;
    if (!mo('count') || from == null || Math.abs(from - v) < 1e-9) return;
    const t0 = performance.now(), dur = from === 0 && was == null ? 800 : 650;
    const step = now => { if (!el.isConnected) { const n = document.querySelector(`.cnt[data-ck="${CSS.escape(k)}"]`); if (n && n !== el) { el = n; } else return; }
      const q = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - q, 3); el.textContent = fmtN(from + (v - from) * e, dec); if (q < 1) requestAnimationFrame(step); };
    el.textContent = fmtN(from, dec); requestAnimationFrame(step);
  });
}
// confetti when this week's last assignment gets checked off
function confetti() {
  if (!mo('confetti')) return;
  const c = document.createElement('canvas'), d = devicePixelRatio || 1; c.className = 'confetti'; c.width = innerWidth * d; c.height = innerHeight * d; document.body.appendChild(c);
  const x = c.getContext('2d'); x.scale(d, d);
  // burst out from the rim of the wheel you can see: the dashboard's if it's on screen, otherwise the sidebar's
  const vis = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 20 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null; };
  const r = vis(document.querySelector('#v-dash.on .wheel svg')) || vis($('swheel')) || { left: innerWidth / 2 - 60, top: innerHeight / 3 - 60, width: 120, height: 120 };
  const ox = r.left + r.width / 2, oy = r.top + r.height / 2, rad = Math.min(r.width, r.height) / 2, cols = courseList().map(k => colorFor(k.code)).concat(['#FFD60A']);
  const P = Array.from({ length: 120 }, (_, i) => { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 6; return { x: ox + Math.cos(a) * rad * .92, y: oy + Math.sin(a) * rad * .92, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length] }; });
  const t0 = performance.now();
  const step = now => { const t = now - t0; x.clearRect(0, 0, innerWidth, innerHeight); x.globalAlpha = Math.max(0, 1 - Math.max(0, t - 900) / 700);
    P.forEach(p => { p.vy += .22; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (t < 1600) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}
function weekAllDone() { const ws = weekStart(Date.now()), we = addDays(ws, 7), wk = (data.assignments || []).filter(a => a.t >= ws && a.t < we && !blankCls(a.c)); return wk.length > 0 && wk.every(a => a.d); }
let data = null, lastSync = 0, syncState = 'busy', fetching = false, pendingData = null;
const OV = {};                                // local edits stay on screen until the sheet shows them (or 90 s pass)
const kOf = a => a.c + '|' + a.n + '|' + a.t;
function setOv(base, fields, add) { const k = kOf(base), o = OV[k] || (OV[k] = { base: Object.assign({}, base), f: {}, add: !!add }); Object.assign(o.f, fields); o.exp = Date.now() + 90000; }
const DEL = {};   // deleted here; hidden until the sheet agrees (90 s)
function applyOv(d) {
  const now = Date.now(); if (d.assignments) d.assignments = d.assignments.filter(x => !(DEL[kOf(x)] > now));
  const L = d.assignments || [];
  Object.keys(OV).forEach(k => {
    const o = OV[k]; if (now > o.exp) { delete OV[k]; return; }
    const cur = L.find(x => kOf(x) === kOf(Object.assign({}, o.base, o.f))) || L.find(x => kOf(x) === k);
    if (cur && Object.keys(o.f).every(p => same(cur[p], o.f[p]))) { delete OV[k]; return; }
    if (cur) Object.assign(cur, o.f); else if (o.add) L.push(Object.assign({}, o.base, o.f));
  });
}
// only a box you've actually typed into holds back new data; one that's just focused (e.g. left focused overnight) doesn't
const editing = () => { const a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName) || /checkbox|radio|color|range/.test(a.type)) return false; return a.value !== a.defaultValue; };
let fetchT0 = 0;

let LOADERR = '';   // why the last load failed ('' = fine); shown in place when there's nothing saved to show
function load(silent) {
  if (DEMO) { if (!data) { data = demoData(); lastSync = Date.now(); setSync('ok'); renderAll(); } return Promise.resolve(); }
  if (!authed()) { setSync('off', 'not signed in'); renderAll(); return Promise.resolve(); }
  if (CLOUD() && !INVITED) return checkInvite().then(ok => ok ? load(silent) : null);
  if (fetching && Date.now() - fetchT0 < 25000) return Promise.resolve();   // a request cut off by sleep never answers: give up on it after 25 s
  const me = fetchT0 = Date.now(); fetching = true; gear();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null; setTimeout(() => { if (ctl) ctl.abort(); }, 20000);
  return apiGet({ term: TERM }, ctl).then(d => {
    if (me !== fetchT0) return; fetching = false;
    if (d.error) { LOADERR = d.error === 'bad token' ? 'wrong connection key' : 'couldn’t load the sheet: ' + d.error; setSync('off', LOADERR); if (d.error === 'bad token') data = null; if (!data) renderAll(); return; }
    LOADERR = '';
    if (EVT) { d.events = EVT.events; d.calendars = EVT.calendars; }
    applyOv(d); lastSync = Date.now(); setSync('ok'); loadEvents();
    if (editing() || $('drawer').classList.contains('on')) { pendingData = d; return; }
    setData(d);
  }).catch(() => { if (me !== fetchT0) return; fetching = false; LOADERR = 'couldn’t reach the sheet'; setSync('off', data ? 'offline, showing the last copy' : LOADERR); if (!data) renderAll(); });
}
let EVT = store.get('desk-ev', null), evFetching = false;
function loadEvents(fresh) {
  if (DEMO || !authed() || evFetching) return; evFetching = true;
  apiGet({ part: 'events', fresh: fresh ? 1 : 0 }).then(r => {
    evFetching = false; if (!r || r.error || !r.events) return;
    EVT = { events: r.events, calendars: r.calendars }; store.set('desk-ev', EVT);
    if (data) { data.events = r.events; data.calendars = r.calendars; if (!editing()) { const ok = SHEET_OK; try { renderAll(); } catch (e) {} if (VIEW !== 'sheet') SHEET_OK = ok; } }   // calendar events don’t change the sheet: keep it ready
  }).catch(() => { evFetching = false; });
}
let AFTER_DONE = false;
function afterGrant() { if (AFTER_DONE || !CLOUD()) return; AFTER_DONE = true; const a = Cloud.takeAfter();
  if (a === 'cal-on') { if (Cloud.has('cal')) { toast('google calendar connected'); setTimeout(() => loadEvents(true), 0); } else toast('google didn’t allow calendar access. nc state may block it for outside apps'); }
  if (a === 'sheets-copy') { if (Cloud.has('file')) setTimeout(() => exportAll('gsheet'), 300); else toast('google didn’t allow making the sheet'); } }
function setData(d) { if (d) ['assignments', 'attendance', 'weeks', 'setup', 'courses'].forEach(k => { if (!Array.isArray(d[k])) d[k] = [];  });   // a history-only semester has no sheet: its lists are empty, not missing
  data = d; LIVE = null; store.set('desk-cache', d); applyTerm(); renderAll(); if (d) { afterGrant(); if (CLOUD() && Cloud.has('cal') && !(d.events && d.events.length)) loadEvents(); } }
// ---------- semesters ----------
const termList = () => (data && data.terms) || [];
const termNow = () => termList().find(t => t.id === (data && data.term)) || null;
const termCur = () => termList().find(t => t.status === 'current') || null;
function applyTerm() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => photoSync(), { once: true }); else setTimeout(photoSync, 0); const t = termNow(); if (t && t.start) SEM_START = weekStart(fromYmd(t.start)); }
const viewingPast = () => { const t = termNow(), c = termCur(); return !!(t && c && t.id !== c.id); };
function switchTerm(id) {
  const c = termCur(); TERM = c && c.id === id ? '' : id; store.set('desk-term', TERM);
  if (DEMO) { data.term = id; data.historyOnly = !(termNow() || {}).sheet; LIVE = null; applyTerm(); return renderAll(); }
  data = null; LIVE = null; Object.keys(OV).forEach(k => delete OV[k]); renderAll(); load();
}
const LETTER_GP = [['A+', 4.333], ['A', 4], ['A-', 3.667], ['B+', 3.333], ['B', 3], ['B-', 2.667], ['C+', 2.333], ['C', 2], ['C-', 1.667], ['D+', 1.333], ['D', 1], ['D-', .667], ['F', 0]];
const letterOfGp = gp => { if (gp == null || gp === '') return ''; const x = LETTER_GP.find(([, g]) => Math.abs(g - gp) < .01); return x ? x[0] : ''; };
// a finished term's courses from GPA history: code · name · credits · letter, and its term gpa
function termReport(t) {
  const H = ((data && data.history) || []).filter(h => h.term === (t.gpaTerm || t.id).toUpperCase() || h.term === t.gpaTerm);
  const rows = H.map(h => ({ code: h.code, name: h.name || '', hours: h.hours, grade: h.grade, letter: h.letter || letterOfGp(h.gp), gp: h.gp }));
  const g = rows.filter(r => r.hours > 0 && r.gp != null && r.gp !== ''), hrs = g.reduce((a, r) => a + r.hours, 0), pts = g.reduce((a, r) => a + r.gp * r.hours, 0);
  return { rows, hrs, gpa: hrs ? pts / hrs : null, total: rows.reduce((a, r) => a + (r.hours > 0 ? r.hours : 0), 0) };
}
setInterval(() => { if (pendingData && !editing() && !$('drawer').classList.contains('on')) { const d = pendingData; pendingData = null; applyOv(d); setData(d); } }, 1500);
function setSync(s, msg) {
  syncState = s; const el = $('sync'); el.className = 'sync' + (s === 'off' ? ' off' : s === 'busy' ? ' busy' : '');
  const sd = $('side'); sd.classList.toggle('busy', s === 'busy' || fetching || inflight > 0); sd.classList.toggle('off', s === 'off'); sd.querySelector('.nav[data-view=settings]').title = s === 'off' ? (msg || 'offline') : '';
  el.querySelector('span').textContent = msg || (s === 'busy' ? 'syncing…' : s === 'ok' ? (DEMO ? 'demo data' : 'synced ' + fmtT(lastSync)) : 'offline');
}
function gear() { const sd = $('side'); if (sd) sd.classList.toggle('busy', fetching || inflight > 0); }
let inflight = 0;   // saves on their way to the sheet — an app update never reloads the page under them
// every request is a POST with the key in its body, so the key never sits in a URL, browser history or Google's request logs.
// a POST that a browser drops ("load failed") is tried once more after a moment.
function apiSend(body, ctl, retry) {
  if (CLOUD()) return Cloud.call(Object.assign({}, body));
  const go = () => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined, body: JSON.stringify(Object.assign({}, body, authOf())) }).then(r => r.json());
  return go().catch(e => { if (!retry || (e && (e.name === 'SyntaxError' || e.name === 'AbortError'))) throw e; return new Promise(r => setTimeout(r, 900)).then(go); });
}
const apiGet = (q, ctl) => apiSend(Object.assign({ action: 'read' }, q), ctl, true);   // reads: safe to repeat
function post(body) {
  if (DEMO) return Promise.resolve({ ok: true, id: 'demo' + Date.now() });
  inflight++; gear(); body = Object.assign({ term: (data && data.term) || TERM }, body);   // every save goes to the semester on screen
  return apiSend(body, null, true).then(j => { inflight--; gear(); if (!j || !j.ok) throw new Error((j && j.error) || 'couldn’t save'); return j; }, e => { inflight--; gear(); throw e; });
}
const cached = store.get('desk-cache', null);
if (!DEMO && cached && authed() && (!TERM || cached.term === TERM)) { data = cached; applyTerm(); }

// ===================== new version → reload into it, keeping the view and scroll (like the phone) =====================
function smoothReload() {
  store.set('desk-resume', { v: VIEW, s: scroller().scrollTop, t: Date.now() });
  document.body.style.opacity = '0'; setTimeout(() => location.reload(), 230);
}
function checkUpdate() {
  if (DEMO) return Promise.resolve();
  return fetch(location.origin + location.pathname + '?v=' + Date.now(), { cache: 'reload' }).then(r => r.text()).then(t => {
    const m = /const BUILD = '([a-z]?\d[^']*)'/.exec(t); if (m && m[1] !== BUILD && !editing() && !inflight && !DRAFTS.length) smoothReload();
  }).catch(() => {});
}
// pull down at the top of any page (touch only — a mouse is unaffected) to check for a new version and refresh the data
(function () {
  const sc = document.getElementById('main'), ind = document.getElementById('ptr'); if (!sc || !ind) return;
  let y0 = null, pull = 0, busyP = false;
  const view = () => document.querySelector('.view.on');
  const set = (px, anim) => { const v = view(); if (v) { v.style.transition = anim ? 'transform .3s cubic-bezier(.2,.9,.3,1)' : 'none'; v.style.transform = px ? 'translateY(' + px + 'px)' : ''; }
    ind.style.transition = anim ? 'opacity .25s, transform .3s cubic-bezier(.2,.9,.3,1)' : 'none'; ind.style.opacity = Math.min(px / 50, 1); ind.style.transform = 'translate(-50%,' + (px * .5 - 7) + 'px) rotate(' + (px * 4) + 'deg)'; };
  sc.addEventListener('touchstart', e => { y0 = (!busyP && sc.scrollTop <= 0 && e.touches.length === 1 && !e.target.closest('input,select,textarea')) ? e.touches[0].clientY : null; pull = 0; }, { passive: true });
  sc.addEventListener('touchmove', e => {
    if (y0 === null) return; const dy = e.touches[0].clientY - y0;
    if (dy <= 0 || sc.scrollTop > 0) { if (pull) set(pull = 0, true); return; }
    if (e.cancelable) e.preventDefault(); pull = Math.min(dy * .5, 90); set(pull);
  }, { passive: false });
  sc.addEventListener('touchend', () => {
    if (y0 === null) return; y0 = null;
    if (pull < 60) { set(pull = 0, true); return; }
    busyP = true; set(56, true); ind.classList.add('spin');
    Promise.all([checkUpdate(), load(false), loadEvents(true), DEMO ? new Promise(r => setTimeout(r, 700)) : Promise.resolve()])
      .catch(() => {}).then(() => { setTimeout(() => { ind.classList.remove('spin'); set(pull = 0, true); busyP = false; }, 250); });
  }, { passive: true });
})();

