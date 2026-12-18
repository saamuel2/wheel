'use strict';
// ———— widget grid: 8 × 2 cells; widgets and stacks placed by hand (edit with the pencil by "add assignment") ————
// sizes are wide × tall: big 2×2, medium 2×1, small 1×1
const GW = 8, GH = 2;
const WSZ = { B: [2, 2], M: [2, 1], S: [1, 1] }, WSZN = { B: 'big', M: 'medium', S: 'small' };
const WDEF = { wheel: ['week wheel', 'B'], next: ['next up', 'BMS'], ann: ['announcements', 'BM'], moodle: ['integrations', 'BM'], completion: ['completion', 'BM'],
  budget: ['food budget', 'MS'], weather: ['weather', 'BMS'], countdown: ['countdown', 'BMS'], grades: ['grades', 'B'], tracker: ['tracker', 'BMS'], race: ['weekly race', 'BMS'], letters: ['letters', 'BMS'], att: ['attendance', 'BMS'], news: ['campus news', 'BM'] };
const GARL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>', GARR = GARL.replace('M15 6l-6 6 6 6', 'M9 6l6 6-6 6');
let GARON = store.get('desk-stackarrows', false); document.documentElement.classList.toggle('garon', !!GARON);   // stacked widgets: arrows always showing (settings › widgets)
const GIU = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>', GID = GIU.replace('M6 15l6-6 6 6', 'M6 9l6 6 6-6');
const WORDER = ['wheel', 'next', 'ann', 'moodle', 'grades', 'completion', 'att', 'countdown', 'weather', 'budget', 'tracker', 'race', 'letters', 'news'];   // the food budget: sam's from his sheet, everyone else's from their semester amount
const wName = w => w.w === 'countdown' ? cdTitle(cdCfg(w)) : w.w === 'tracker' ? ((trkList().find(x => x.id === w.tid) || {}).name || WDEF[w.w][0]) : WDEF[w.w][0];
function gridDefault() {   // what the dashboard looked like before the grid, so nothing moves on day one
  const md = !!(MD && (MD.connected || (MD.rows || []).length)), up = md ? ['next', 'ann', 'moodle'] : CLOUD() && !KEY ? ['next', 'moodle', 'ann'] : ['next'], at = Math.max(0, up.indexOf(typeof UPSLOT === 'string' ? UPSLOT : 'next'));   // moodle tiles once moodle is connected; a friend gets them from the start, where they offer to connect it
  const v = ['budget', 'weather', 'completion'].includes(SLOT) && (SLOT !== 'budget' || !KEY || ((data && data.weeks) || []).some(w => w.budget != null)) ? SLOT : 'completion';   // the food budget only for a sheet that has one
  return { v: 1, n: 6, tiles: [
    { id: 't1', x: 0, y: 0, s: 'B', ws: [{ w: 'wheel' }], at: 0 },
    { id: 't2', x: 2, y: 0, s: 'B', ws: up.map(w => ({ w })), at },
    { id: 't3', x: 4, y: 0, s: 'M', ws: [{ w: v }], at: 0 },
    { id: 't4', x: 4, y: 1, s: 'M', ws: [{ w: 'countdown', id: 'cd0' }], at: 0 },
    { id: 't5', x: 6, y: 0, s: 'B', ws: [{ w: 'grades' }], at: 0 }] };
}
let GRID = (g => g && g.v === 1 && Array.isArray(g.tiles) ? g : gridDefault())(store.get('desk-grid', null)), GEDIT = false, GSEL = null, GADD = null, GPLACE = null;   // GPLACE: a widget picked from the + button, waiting for a spot
GRID.tiles.forEach(t => { if (!WSZ[t.s]) t.s = 'B'; });   // the extra size is gone
const gsave = () => store.set('desk-grid', GRID);
const gTile = id => GRID.tiles.find(t => t.id === id);
const gCur = t => t.ws[Math.min(t.at || 0, t.ws.length - 1)];
const gHas = w => GRID.tiles.some(t => t.ws.some(x => x.w === w));
const gSizes = t => 'BMS'.split('').filter(s => t.ws.every(x => WDEF[x.w][1].includes(s)));   // a stack can only be a size every widget in it allows
function gFits(x, y, s, skip) {   // does a tile of size s fit with its top-left at (x, y), ignoring tile `skip`?
  const [w, h] = WSZ[s]; if (x < 0 || y < 0 || x + w > GW || y + h > GH) return false;
  return !GRID.tiles.some(t => { if (t.id === skip) return false; const [tw, th] = WSZ[t.s]; return x < t.x + tw && t.x < x + w && y < t.y + th && t.y < y + h; });
}
function gFree(s, skip) { for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (gFits(x, y, s, skip)) return { x, y }; return null; }
const gNewId = () => 't' + (GRID.n = (GRID.n || 9) + 1);
// countdowns: the first one shares its settings with the phone (CD); more countdowns keep their own
const cdCfg = w => !w || w.id === 'cd0' ? CD : (w.cfg = w.cfg || { mode: 'custom', title: '', date: '', ldoc: CD.ldoc });
const cdTitle = c => c.mode === 'exam' ? 'next exam' : c.mode === 'custom' ? (c.title || 'countdown') : 'last day of classes';
function gFindW(id) { for (const t of GRID.tiles) { const w = t.ws.find(x => x.id === id); if (w) return w; } return null; }

// smart rotate: a stack jumps to announcements or moodle when something new arrives there
function gRotate() {   // when a moodle check brings in new unread things, stacks flip to them; assignments win over announcements
  if (!MD) return;
  const mu = mdQueue().filter(q => !q.st.r).map(q => String(q.it.key)), au = annPosts().filter(p => !mdSt('p:' + p.id).r).map(p => String(p.id)), prev = store.get('desk-rot', null);
  if (prev && Array.isArray(prev.mu) && prev.pulled !== MD.pulled) {
    const nm = mu.some(k => !prev.mu.includes(k)), na = au.some(k => !(prev.au || []).includes(k));
    GRID.tiles.forEach(t => { if (t.ws.length < 2) return; const im = t.ws.findIndex(x => x.w === 'moodle'), ia = t.ws.findIndex(x => x.w === 'ann');
      if (nm && im >= 0) t.at = im; else if (na && ia >= 0) t.at = ia; });
    if (nm || na) gsave();
  }
  if (!prev || !Array.isArray(prev.mu) || prev.pulled !== MD.pulled) store.set('desk-rot', { pulled: MD.pulled, mu, au });
}

function gridHtml(ctx) {
  if (GRID.tiles.some(t => t.ws.some(x => x.w === 'ann' || x.w === 'moodle')) && !MD && !MDLOAD && !MDERR) setTimeout(loadMoodle, 0);
  gRotate();
  const pos = (x, y, s) => { const [w, h] = WSZ[s]; return `grid-column:${x + 1} / span ${w};grid-row:${y + 1} / span ${h}`; };
  let cells = '';
  if (GEDIT) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (gFits(x, y, 'S')) cells += `<button class="gcell" style="${pos(x, y, 'S')}" data-act="gadd" data-x="${x}" data-y="${y}" aria-label="add a widget">${IC.plus}</button>`;
  const un = MD ? { ann: annPosts().filter(p => !mdSt('p:' + p.id).r).length, moodle: mdQueue().length } : {};
  GRID.tiles.forEach(t => { const i = t.ws.findIndex(x => x.w === 'letters' && padFriend(x) && Pad.fresh(padFriend(x).email)); if (i < 0) return; un.letters = (un.letters || 0) + 1;   // a friend drew something: the stack turns to the pad (once per drawing)
    const f = padFriend(t.ws[i]), at = ((Social.data() || {}).pads || {})[f.email].at, k = 'wheel-pad-rot-' + t.id; if (t.ws.length > 1 && localStorage.getItem(k) !== String(at)) { t.at = i; try { localStorage.setItem(k, String(at)); } catch (e) {} } });
  const tall = {};   // id → 'gd' grows down, 'gu' grows up, 'sd' gives up its top, 'su' gives up its bottom
  GRID.tiles.forEach(t => { if (t.s !== 'M' || t.ws.length > 1 || t.ws[0].w !== 'completion') return;
    const o = GRID.tiles.find(x => x !== t && x.s === 'M' && x.x === t.x && Math.abs(x.y - t.y) === 1); if (!o) return;
    if (o.y > t.y) { tall[t.id] = 'gd'; tall[o.id] = 'sd'; } else { tall[t.id] = 'gu'; tall[o.id] = 'su'; } });
  const tiles = GRID.tiles.map(t => { const w = gCur(t), many = t.ws.length > 1;
    const rz = GEDIT && !GPLACE && gSizes(t).length > 1 ? ['tl', 'tr', 'bl', 'br'].map(c => `<i class="grz ${c}" data-c="${c}"></i>`).join('') : '';
    return `<div class="gt sz-${t.s}${many ? ' stack' : ''}${tall[t.id] ? ' ' + tall[t.id] : ''}${GSEL === t.id && POP === 'gtile' ? ' sel' : ''}${GPLACE ? (gCan(GPLACE, t) ? ' can' : ' cant') : ''}" data-t="${t.id}" data-w="${esc(w.w)}" style="${pos(t.x, t.y, t.s)}">${safe(wHtml, w, t.s, ctx)}${(n => n ? `<i class="gbadge" title="${n} waiting">${n > 9 ? '9+' : n}</i>` : '')(t.ws.reduce((a, x) => a + (un[x.w] || 0), 0))}`   /* the count for the whole stack, whichever widget is on top */ +
      (many ? `<button class="gar l" data-act="gprev" data-t="${t.id}" aria-label="previous widget"><span>${GARL}</span></button><button class="gar r" data-act="gnext" data-t="${t.id}" aria-label="next widget"><span>${GARR}</span></button><span class="gdots" aria-hidden="true">${t.ws.map((z, i) => `<i class="${i === (t.at || 0) ? 'on' : ''}"></i>`).join('')}</span>` : '') + rz + '</div>'; }).join('');
  return `<div class="wgrid${GEDIT ? ' edit' : ''}" id="wgrid">${cells}${tiles}</div>`;
}

