    // ———— phone widget grid: 4 wide × 3 tall. hold a widget to arrange; swipe a stack to flip it; tap to open ————
    const PGW = 4, PGH = 3, PSZ = { B: [2, 2], M: [2, 1], S: [1, 1] }, PSZN = { B: 'big', M: 'medium', S: 'small' };
    const PDEF = { wheel: ['week wheel', 'B'], next: ['next up', 'BMS'], ann: ['announcements', 'BM'], moodle: ['integrations', 'BM'], completion: ['completion', 'BM'],
      budget: ['food budget', 'MS'], weather: ['weather', 'BMS'], countdown: ['countdown', 'BMS'], tracker: ['tracker', 'BMS'], race: ['weekly race', 'BMS'], letters: ['letters', 'BMS'], att: ['attendance', 'BMS'], news: ['campus news', 'BM'] };
    const PORDER = ['wheel', 'next', 'ann', 'moodle', 'completion', 'att', 'countdown', 'weather', 'budget', 'tracker', 'race', 'letters', 'news'];   // the food budget: sam's from his sheet, everyone else's from their semester amount
    let PG = (() => { try { const g = JSON.parse(localStorage.getItem('wheel-grid') || 'null') || (/[?&]demo/.test(location.search) && window.DemoGrids ? JSON.parse(JSON.stringify(DemoGrids.phone)) : null); if (g && g.v === 1 && Array.isArray(g.tiles)) return g; } catch (e) {} return { v: 1, n: 4, tiles: [{ id: 't1', x: 0, y: 0, s: 'B', ws: [{ w: 'wheel' }], at: 0 }, { id: 't2', x: 2, y: 0, s: 'M', ws: [{ w: 'next' }], at: 0 }, { id: 't3', x: 2, y: 1, s: 'M', ws: [{ w: 'completion' }], at: 0 }] }; })();   // a new phone: the week, next up and how far along each class is
    let PEDIT = false, PSEL = null, PADD = null, PPICK = null, PPOST = null;
    const pgSave = () => { try { localStorage.setItem('wheel-grid', JSON.stringify(PG)); } catch (e) {} };
    const pgTile = id => PG.tiles.find(t => t.id === id), pgCur = t => t.ws[Math.min(t.at || 0, t.ws.length - 1)];
    const pgHas = w => PG.tiles.some(t => t.ws.some(x => x.w === w));
    const pgSizes = t => 'BMS'.split('').filter(s => t.ws.every(x => PDEF[x.w][1].includes(s)));
    function pgFits(x, y, s, skip) { const [w, h] = PSZ[s]; if (x < 0 || y < 0 || x + w > PGW || y + h > PGH) return false;
      return !PG.tiles.some(t => { if (t.id === skip) return false; const [tw, th] = PSZ[t.s]; return x < t.x + tw && t.x < x + w && y < t.y + th && t.y < y + h; }); }
    function pgFree(s) { for (let y = 0; y < PGH; y++) for (let x = 0; x < PGW; x++) if (pgFits(x, y, s)) return { x, y }; return null; }
    const pgNewId = () => 't' + (PG.n = (PG.n || 2) + 1);
    const pgCan = (k, t) => k !== 'wheel' && PDEF[k][1].includes(t.s) && !t.ws.some(z => z.w === 'wheel') && (k === 'countdown' || k === 'tracker' || !t.ws.some(z => z.w === k));
    const cdOf = w => !w || w.id === 'cd0' ? CD : (w.cfg = w.cfg || { mode: 'custom', title: '', date: '', ldoc: CD.ldoc });
    const cdName = c => c.mode === 'exam' ? 'next exam' : c.mode === 'custom' ? (c.title || 'countdown') : 'classes end';
    const pgW = w => w.w === 'countdown' ? cdName(cdOf(w)) : PDEF[w.w][0];
    function pgFindW(id) { for (const t of PG.tiles) { const w = t.ws.find(x => x.id === id); if (w) return w; } return null; }
    let ptT = null; function ptoast(m) { showUndo(m, false); clearTimeout(ptT); ptT = setTimeout(hideUndo, 2200); }

