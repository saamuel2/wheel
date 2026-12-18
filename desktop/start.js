'use strict';
// ===================== demo (made-up classes, nothing real) =====================
function demoData() {   // demo.js: the same made-up semester the phone shows
  const d = DemoData(); SEM_START = d.sem0; Object.assign(COLORS, d.colors); return d;
}
// ===================== start =====================
(function () {
  const r = store.get('desk-resume', null); store.set('desk-resume', null);
  if (r && Date.now() - r.t < 60000) { VIEW = r.v; SHEET_ALL = r.s > 0; go(VIEW, false); setTimeout(() => { scroller().scrollTop = r.s; }, 0); }
  else go(VIEW);
})();
function placePill() {}   // the sidebar pill is gone
// dashboard: drag an assignment onto another day to move its due date
let DRAGGED = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.chip[data-i]'); if (!c) return; DRAGGED = byIdx(c.dataset.i); if (!DRAGGED) return;
  e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', DRAGGED.n); } catch (x) {} setTimeout(() => c.classList.add('dragging'), 0); document.body.classList.add('dragon'); });
document.addEventListener('dragover', e => { if (!DRAGGED) return; const d = e.target.closest && e.target.closest('.day[data-day]'); document.querySelectorAll('.day.drop').forEach(x => { if (x !== d) x.classList.remove('drop'); });
  if (!d) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; d.classList.add('drop'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('.day[data-day]'), a = DRAGGED; if (!d || !a) return; e.preventDefault();
  const to = +d.dataset.day; if (D0(a.t) !== to) { const c = document.querySelector(`.chip[data-i="${data.assignments.indexOf(a)}"]`) || document.createElement('i'); saveCell(a, 't', ymd(to), c); } });
;(() => { let tm = 0, sx = 0, sy = 0, held = 0;
  const stop = () => { clearTimeout(tm); tm = 0; };
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const c = e.target.closest('.chip[data-act=asg]'); if (!c || e.target.closest('.chk')) return;
    sx = e.clientX; sy = e.clientY; stop(); tm = setTimeout(() => { tm = 0; const a = byIdx(c.dataset.i); if (!a || DRAGGED) return; held = HOLDT = Date.now(); if (navigator.vibrate) navigator.vibrate(10); AEA = a; openPop('asg', c); }, 450); });
  document.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) stop(); });
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, stop));
  document.addEventListener('click', e => { if (Date.now() - held < 700 && e.target.closest('.chip')) { e.stopPropagation(); e.preventDefault(); held = 0; } }, true);   // the lift after a hold isn't a tap
  document.addEventListener('dragstart', () => { stop(); if (Date.now() - held < 1500 && POP === 'asg') closePop(); });   // the hold turned into a drag
  document.addEventListener('contextmenu', e => { if (matchMedia('(hover: none)').matches && e.target.closest('.chip')) e.preventDefault(); });
})();
document.addEventListener('dragend', () => { document.querySelectorAll('.day.drop, .chip.dragging').forEach(x => x.classList.remove('drop', 'dragging')); document.body.classList.remove('dragon'); setTimeout(() => { DRAGGED = null; }, 0); });
// wheel ring focus: hovering a ring brings it forward
document.addEventListener('mouseover', e => {
  const sv = e.target.closest && e.target.closest('.wheel svg'); document.querySelectorAll('.wheel svg.rf').forEach(x => { if (x !== sv) x.classList.remove('rf'); });
  if (!sv || !mo('ring')) return; const g = e.target.closest('[data-ri]');
  sv.querySelectorAll('[data-ri].hot').forEach(x => x.classList.remove('hot'));
  if (!g) { sv.classList.remove('rf'); return; }
  sv.querySelectorAll(`[data-ri="${g.dataset.ri}"]`).forEach(x => x.classList.add('hot')); sv.classList.add('rf');
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target || !e.target.id) return; if (e.target.id === 'budq') { e.preventDefault(); const b = document.querySelector('[data-act="bud-apply"]'); if (b) b.click(); return; } if (e.target.id === 'inv-email') { e.preventDefault(); const b = document.querySelector('[data-act=invite]'); if (b) b.click(); } });
load();
setTimeout(() => { if (!DEMO && KEY) gsHost(); }, 2000);   // warm up the google sheet so the toggle is instant
