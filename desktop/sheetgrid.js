'use strict';
// ---------- the sheet grid moves like google sheets ----------
// arrows / tab / enter move between cells (each move saves the cell you left); typing replaces a cell; F2 or a click edits inside it;
// esc puts back what was there. Inside an edited cell, left/right move the caret instead.
const GRIDCELL = '.chk, .dtin, input.cell:not(.dpick), select.cell';
let GNAV = { k: null, mode: 'nav', col: null }, lastInput = 'key';
document.addEventListener('mousedown', () => { lastInput = 'mouse'; }, true);
document.addEventListener('focusout', e => {   // leaving an untouched formula cell shows its result again
  const t = e.target; if (!(t.dataset && t.dataset.f === 'g' && t.closest && t.closest('#v-sheet tr.row'))) return; const a = byIdx(t.closest('tr.row').dataset.i);
  const full = a ? (a.gf || (a.g == null || a.g === '' ? '' : String(a.g))) : null;
  if (a && t.value === full) setTimeout(() => { if (document.activeElement !== t && t.isConnected) { t.value = fmtG(a.g); t.defaultValue = t.value; } }, 0);
});
document.addEventListener('focusin', e => {
  const t = e.target; if (t.dataset && t.dataset.f === 'g' && t.closest && t.closest('#v-sheet tr.row')) { const a = byIdx(t.closest('tr.row').dataset.i);
    const full = a ? (a.gf || (a.g == null || a.g === '' ? '' : String(a.g))) : null;   // editing shows the formula, or every decimal
    if (full != null && t.value !== full && !(TEST && TEST[kOf(a)] != null)) { t.value = full; t.defaultValue = full; if (lastInput !== 'mouse') t.select(); } }
  if (!t.closest || !t.closest('#v-sheet tr.row') || !t.matches(GRIDCELL)) return;
  const k = t.dataset.k || t.closest('tr.row').dataset.i + (t.className || '');
  if (GNAV.k === k) return;
  GNAV = { k, mode: lastInput === 'mouse' ? 'edit' : 'nav', col: GNAV.col };
  if (GNAV.mode === 'nav' && t.select && t.tagName === 'INPUT') setTimeout(() => { try { if (document.activeElement === t) t.select(); } catch (x) {} }, 0);
});
function gridCells(tr) { return Array.from(tr.querySelectorAll(GRIDCELL)).filter(el => el.offsetParent !== null); }
function gridRows() { return Array.from(document.querySelectorAll('#v-sheet .grid.b tr.row')); }
function gridMove(t, dr, dc, wrap) {
  const tr = t.closest('tr.row'), rows = gridRows(), ri = rows.indexOf(tr), cells = gridCells(tr), ci = cells.indexOf(t);
  let r = ri, c = ci + dc;
  if (dc && (c < 0 || c >= cells.length)) { if (!wrap) return false; r += c < 0 ? -1 : 1; c = c < 0 ? Infinity : 0; }
  r += dr; if (r < 0 || r >= rows.length) return false;
  return gridFocus(rows[r], c);
}
// leave the current cell first (that saves it, and the grid may redraw), then find the target row again and focus its cell
function gridFocus(tr, c) {
  const di = tr.dataset.i, ae = document.activeElement; if (ae && ae.blur) ae.blur();
  const row = document.querySelector(`#v-sheet .grid.b tr.row[data-i="${di}"]`) || tr; const tc = gridCells(row); if (!tc.length) return false;
  const el = tc[Math.max(0, Math.min(c === Infinity ? tc.length - 1 : c, tc.length - 1))];
  lastInput = 'key'; GNAV.k = null; el.focus(); if (el.tagName === 'INPUT' && el.select) el.select(); return true;
}
// a block of cells: shift+arrows or shift+click from the current cell; copy gives tab-separated text (pastes into google sheets),
// paste of tab-separated text (from google sheets, excel, or here) fills cells starting at the current one
let SEL = null;   // { a: [rowDi, col], b: [rowDi, col] }
function selRect() {
  if (!SEL) return null; const rows = gridRows().map(r => r.dataset.i), ra = rows.indexOf(SEL.a[0]), rb = rows.indexOf(SEL.b[0]); if (ra < 0 || rb < 0) return null;
  return { r0: Math.min(ra, rb), r1: Math.max(ra, rb), c0: Math.min(SEL.a[1], SEL.b[1]), c1: Math.max(SEL.a[1], SEL.b[1]) };
}
function paintSel() {
  document.querySelectorAll('#v-sheet td.gsel').forEach(td => td.classList.remove('gsel'));
  const R = selRect(); if (!R || (R.r0 === R.r1 && R.c0 === R.c1)) return;
  gridRows().slice(R.r0, R.r1 + 1).forEach(tr => gridCells(tr).slice(R.c0, R.c1 + 1).forEach(el => { const td = el.closest('td'); if (td) td.classList.add('gsel'); }));
}
function clearSel() { if (SEL) { SEL = null; paintSel(); } }
function cellText(el) { return el.classList.contains('chk') ? (el.classList.contains('on') ? 'TRUE' : 'FALSE') : el.value; }
function cellField(el) { return el.classList.contains('dtin') ? 't' : el.dataset.f; }
function writeCell(el, text) {
  const tr = el.closest('tr.row'), a = tr && byIdx(tr.dataset.i); if (!a) return;
  text = String(text == null ? '' : text).trim();
  if (el.classList.contains('chk')) { const want = /^(true|1|x|yes|✓)$/i.test(text); if (!!a.d !== want) toggleDone(a); return; }
  const f = cellField(el); if (!f) return;
  if (f === 't') { const y = text ? parseDateText(text) : ''; if (y) saveCell(a, 't', y, NOEL); return; }
  if (f === 'c') { const ok = courseList().some(c => c.code === text) || text === ''; if (ok) saveCell(a, 'c', text, NOEL); return; }
  saveCell(a, f, text, NOEL);
}
document.addEventListener('copy', e => {
  const t = document.activeElement; const R = selRect(); if (!R || !t || !t.closest || !t.closest('#v-sheet tr.row') || (R.r0 === R.r1 && R.c0 === R.c1)) return;
  const tsv = gridRows().slice(R.r0, R.r1 + 1).map(tr => gridCells(tr).slice(R.c0, R.c1 + 1).map(cellText).join('\t')).join('\n');
  e.clipboardData.setData('text/plain', tsv); e.preventDefault(); toast('copied ' + ((R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1)) + ' cells');
});
document.addEventListener('paste', e => {
  const t = e.target; if (!t.closest || !t.closest('#v-sheet tr.row') || !t.matches(GRIDCELL)) return;
  const txt = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; if (!/[\t\n]/.test(txt.replace(/\n$/, ''))) return;   // a single value pastes normally
  e.preventDefault();
  const lines = txt.replace(/\r/g, '').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
  const rows = gridRows(), tr0 = t.closest('tr.row'), r0 = rows.indexOf(tr0), c0 = gridCells(tr0).indexOf(t);
  const targets = []; lines.forEach((cols, i) => { const tr = rows[r0 + i]; if (!tr) return; const cells = gridCells(tr); cols.forEach((v, j) => { const el = cells[c0 + j]; if (el) targets.push([el, v]); }); });
  if (t.blur) t.blur();
  HIST.group = []; try { targets.forEach(([el, v]) => writeCell(el, v)); } finally { const g = HIST.group; HIST.group = null; if (g.length) { HIST.undo.push(g); HIST.redo = []; } }
  toast('pasted ' + targets.length + ' cells');
});
document.addEventListener('mousedown', e => {
  const t = e.target.closest && e.target.closest(GRIDCELL); const cur = document.activeElement;
  if (t && e.shiftKey && t.closest('#v-sheet tr.row') && cur && cur.closest && cur.closest('#v-sheet tr.row') && cur.matches(GRIDCELL)) {
    e.preventDefault(); const tr0 = cur.closest('tr.row'), tr1 = t.closest('tr.row');
    SEL = { a: SEL ? SEL.a : [tr0.dataset.i, gridCells(tr0).indexOf(cur)], b: [tr1.dataset.i, gridCells(tr1).indexOf(t)] }; paintSel(); return;
  }
  if (t || !(e.target.closest && e.target.closest('.toast'))) clearSel();
}, true);
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.closest || !t.closest('#v-sheet tr.row') || !t.matches(GRIDCELL)) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) {
    const dirty = t.tagName === 'INPUT' && t.value !== t.defaultValue; if (dirty) return;   // undo typing inside the cell first, like sheets
    e.preventDefault(); e.stopImmediatePropagation(); histApply(e.key === 'y' || e.shiftKey ? 'redo' : 'undo'); return;
  }
  if (e.shiftKey && !mod && /^Arrow/.test(e.key) && !(GNAV.mode === 'edit' && t.tagName === 'INPUT' && /Left|Right/.test(e.key))) {
    e.preventDefault(); e.stopImmediatePropagation(); const tr = t.closest('tr.row'), rows = gridRows();
    if (!SEL) SEL = { a: [tr.dataset.i, gridCells(tr).indexOf(t)], b: [tr.dataset.i, gridCells(tr).indexOf(t)] };
    const ri = rows.findIndex(r => r.dataset.i === SEL.b[0]), maxc = gridCells(tr).length - 1;
    let r = ri + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0), c = SEL.b[1] + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    r = Math.max(0, Math.min(rows.length - 1, r)); c = Math.max(0, Math.min(maxc, c)); SEL.b = [rows[r].dataset.i, c]; paintSel();
    const el = gridCells(rows[r])[c]; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); return;
  }
  if (mod && (e.key === 'c' || e.key === 'x' || e.key === 'v')) return;   // copy / paste events above
  if ((e.key === 'Delete' || e.key === 'Backspace') && !mod) { const R = selRect(); if (R && !(R.r0 === R.r1 && R.c0 === R.c1)) {
    e.preventDefault(); e.stopImmediatePropagation(); const cells = []; gridRows().slice(R.r0, R.r1 + 1).forEach(tr => gridCells(tr).slice(R.c0, R.c1 + 1).forEach(el => { if (!el.classList.contains('chk') && cellField(el) !== 'n' && cellField(el) !== 't') cells.push(el); }));
    HIST.group = []; try { cells.forEach(el => writeCell(el, '')); } finally { const g = HIST.group; HIST.group = null; if (g.length) { HIST.undo.push(g); HIST.redo = []; } } clearSel(); return; } }
  if (!e.shiftKey || !/^Arrow/.test(e.key)) { if (SEL && !['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) clearSel(); }
  if (mod || e.altKey) return;
  lastInput = 'key';
  const isText = t.tagName === 'INPUT', edit = GNAV.mode === 'edit';
  const atStart = isText && t.selectionStart === 0 && t.selectionEnd === 0, atEnd = isText && t.selectionStart === t.value.length && t.selectionEnd === t.value.length;
  const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  const ci = () => gridCells(t.closest('tr.row')).indexOf(t);
  switch (e.key) {
    case 'ArrowDown': case 'ArrowUp': done(); GNAV.col = null; gridMove(t, e.key === 'ArrowDown' ? 1 : -1, 0); return;
    case 'ArrowLeft': case 'ArrowRight': {
      if (isText && edit && !(e.key === 'ArrowLeft' ? atStart : atEnd)) return;   // editing inside: the caret moves
      done(); GNAV.col = null; gridMove(t, 0, e.key === 'ArrowRight' ? 1 : -1, false); return; }
    case 'Tab': done(); if (GNAV.col == null) GNAV.col = ci(); gridMove(t, 0, e.shiftKey ? -1 : 1, true); return;
    case 'Enter': {
      if (t.classList.contains('chk')) return;   // enter on the checkbox still ticks it
      done(); const col = GNAV.col; GNAV.col = null;
      const tr = t.closest('tr.row'), rows = gridRows(), r = rows.indexOf(tr) + (e.shiftKey ? -1 : 1);
      if (r < 0 || r >= rows.length) { t.blur(); return; }
      gridFocus(rows[r], col != null ? col : ci()); if (col != null) GNAV.col = null; return; }
    case 'Escape':   // put back what was there and stay on the cell
      done(); GNAV.mode = 'nav';
      if (isText) { if (t.value !== t.defaultValue) t.value = t.defaultValue; t.classList.remove('bad'); t.select();
        if (t.dataset.f === 'g') { const a0 = byIdx(t.closest('tr.row').dataset.i); if (a0 && TEST[kOf(a0)] != null) { delete TEST[kOf(a0)]; changed(); } } }
      else if (t.tagName === 'SELECT') { const o = Array.from(t.options).find(x => x.defaultSelected); if (o) o.selected = true; }
      return;
    case 'F2': if (isText) { done(); GNAV.mode = 'edit'; const n = t.value.length; t.setSelectionRange(n, n); } return;
  }
}, true);
document.addEventListener('keydown', e => {
  const t = e.target, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && !(t.closest('.drawer') && !t.closest('.on'));
  if (e.key === 'Escape' && t.dataset && t.dataset.draft) { DRAFTS = DRAFTS.filter(d => d.id !== +t.dataset.draft); t.blur(); renderAll(); return; }
  if (e.key === 'Escape') { if (POP) closePop(); else if ($('drawer').classList.contains('on')) closeDrawer(); else if (typing) t.blur(); return; }
  if (e.key === 'Enter' && t.dataset && t.dataset.dtin !== undefined) { e.preventDefault(); const dr = t.closest('tr.draft'); t.blur(); if (dr) setTimeout(() => saveDraft(+dr.dataset.draftRow), 0); return; }
  if (e.key === 'Enter' && t.dataset && t.dataset.draft) { e.preventDefault(); saveDraft(+t.dataset.draft); return; }
  if (e.key === 'Enter' && (t.id === 'td-new' || t.id === 'td-due')) { e.preventDefault(); addTodo(); return; }
  if (e.key === 'Enter' && t.dataset && t.dataset.ae) { e.preventDefault(); t.blur(); return; }
  if (e.key === 'Enter' && t.dataset && (t.dataset.nc || t.dataset.ncc || t.dataset.nh) && NEWC) { e.preventDefault(); const n = $('nc-next'); if (n && !n.disabled) n.click(); return; }
  if (e.key === 'Enter' && t.id === 'note-in') { e.preventDefault(); addNote(); return; }
  if (e.key === 'Enter' && t.classList && t.classList.contains('cell') && t.closest('tr.row')) { e.preventDefault(); t.blur(); return; }
  // ctrl/cmd+z (shift for redo) undoes the last change anywhere: a cell, a grade, a check-off
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !typing && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) { e.preventDefault(); histApply(e.key === 'y' || e.shiftKey ? 'redo' : 'undo'); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  const busy = POP || $('drawer').classList.contains('on') || $('toast').contains(t);
  if (e.key === 'Enter' && !busy && !(t.closest && t.closest('button, a, [data-act], label'))) { e.preventDefault(); if (SF.gs) { SF.gs = false; saveSF(); $('v-sheet').innerHTML = ''; fitGs(); } startAdd(); return; }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && VIEW === 'dash' && !busy) { e.preventDefault(); weekOff += e.key === 'ArrowRight' ? 1 : -1; renderAll(); return; }
  const views = ['dash', 'sheet', 'grades', 'att', 'settings'];
  if (/^[1-5]$/.test(e.key)) { go(views[+e.key - 1]); return; }
  if (e.key === 'n') { e.preventDefault(); startAdd(); }
  if (e.key === 'e' && VIEW === 'dash' && !busy) { e.preventDefault(); GEDIT = !GEDIT; GPLACE = null; renderAll(); }
  if (e.key === '/') { e.preventDefault(); if (VIEW !== 'sheet') go('sheet'); setTimeout(() => $('sq') && $('sq').focus(), 30); }
});
document.querySelectorAll('.nav').forEach(n => { const t = n.textContent.trim(); n.setAttribute('aria-label', t); n.title = t; n.addEventListener('click', () => go(n.dataset.view)); });   // labels for the icon-only sidebar
document.querySelector('.nav[data-view=sheet]').addEventListener('dblclick', () => {   // double-click sheet: jump straight to "to grade"
  STAY.clear(); TEST = {}; SF.f = 'grade'; SF.sort = 'due'; SF.dir = 1; saveSF();
  if (SF.gs) post({ action: 'sheet_sort', mode: SF.f }).catch(() => toast('couldn’t sort the sheet'));
  if (VIEW !== 'sheet') go('sheet'); else renderAll();
});
$('scrim').addEventListener('click', closeDrawer);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(true); checkUpdate(); } });
addEventListener('pageshow', e => { if (e.persisted) load(true); }); addEventListener('online', () => load(true)); addEventListener('focus', () => { if (Date.now() - lastSync > 60000) load(true); });
setInterval(() => { if (!document.hidden) load(true); }, 120000);
setInterval(() => { if (!document.hidden) checkUpdate(); }, 600000);

