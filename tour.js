// A short guided tour after the walkthrough (and from settings › about any time): a spotlight on one part of the app,
// a line about it, next / skip. It moves between pages with the app's own go(). The last stop can be a card with no
// spotlight, like the phone step with its QR code. Tour.start({ steps: [{ view, sel, title, text, html }], go, onEnd })
(function (root) {
  let T = null, i = 0, el = null, spot = null, tip = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function css() {
    if (document.getElementById('tour-css')) return;
    const st = document.createElement('style'); st.id = 'tour-css';
    st.textContent = `
#tour { position: fixed; inset: 0; z-index: 2200; }
#tour .veil { position: absolute; inset: 0; background: rgba(12,20,18,.5); }
#tour .spot { position: absolute; border-radius: 18px; box-shadow: 0 0 0 9999px rgba(12,20,18,.5), 0 0 0 3px color-mix(in srgb, var(--tint) 70%, #fff); pointer-events: none; transition: all .35s cubic-bezier(.3,.7,.2,1); }
#tour.nospot .spot { display: none; } #tour:not(.nospot) .veil { background: transparent; }
#tour .tip { position: absolute; width: min(340px, calc(100vw - 32px)); background: var(--card); color: var(--text); border-radius: 18px; padding: 18px 20px 16px; box-shadow: 0 18px 50px rgba(0,0,0,.28); transition: top .35s cubic-bezier(.3,.7,.2,1), left .35s cubic-bezier(.3,.7,.2,1); }
#tour.nospot .tip { width: min(420px, calc(100vw - 32px)); left: 50% !important; top: 50% !important; transform: translate(-50%, -50%); }
#tour .k { color: var(--sub); font-size: 13px; margin-bottom: 4px; }
#tour h3 { margin: 0 0 6px; font-family: var(--serif, "Newsreader", Georgia, serif); font-weight: 500; font-size: 22px; line-height: 1.2; }
#tour p { margin: 0; color: var(--sub); font-size: 15px; line-height: 1.5; } #tour p b { color: var(--text); font-weight: 600; }
#tour .bt { display: flex; align-items: center; gap: 10px; margin-top: 16px; } #tour .bt .g { flex: 1; }
#tour button { font: inherit; cursor: pointer; } #tour .nx { min-height: 38px; padding: 0 18px; border-radius: 19px; border: 0; background: var(--tint); color: #fff; font-weight: 600; font-size: 15px; }
#tour .bk { min-height: 38px; padding: 0 14px; border-radius: 19px; border: 1px solid var(--sep, rgba(128,128,128,.3)); background: none; color: var(--text); font-size: 14px; }
#tour .sk { background: none; border: 0; color: var(--sub); font-size: 14px; padding: 6px 0; }
#tour .dots { display: flex; gap: 5px; } #tour .dots i { width: 6px; height: 6px; border-radius: 3px; background: var(--sep, rgba(128,128,128,.3)); } #tour .dots i.on { background: var(--tint); width: 16px; }
#tour .qr { display: grid; grid-template-columns: 132px 1fr; gap: 16px; align-items: center; margin-top: 12px; } #tour .qr svg { width: 132px; height: 132px; border-radius: 10px; display: block; }
#tour ol { margin: 0; padding-left: 18px; color: var(--sub); font-size: 14px; line-height: 1.5; } #tour ol b { color: var(--text); font-weight: 600; }
@media (prefers-reduced-motion: reduce) { #tour .spot, #tour .tip { transition: none; } }`;
    document.head.appendChild(st);
  }
  function place() {
    const s = T.steps[i], t = s.sel && document.querySelector(s.sel);
    el.classList.toggle('nospot', !t);
    if (!t) return;
    const r = t.getBoundingClientRect(), pad = 8, W = innerWidth, H = innerHeight;
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const tw = tip.offsetWidth, th = tip.offsetHeight; let x, y;
    if (r.right + 24 + tw < W) { x = r.right + 24; y = r.top; }                  // to the right
    else if (r.bottom + 20 + th < H) { x = r.left; y = r.bottom + 20; }          // below
    else if (r.top - 20 - th > 0) { x = r.left; y = r.top - 20 - th; }           // above
    else { x = r.left - 24 - tw; y = r.top; }                                    // to the left
    tip.style.left = Math.max(16, Math.min(W - tw - 16, x)) + 'px'; tip.style.top = Math.max(16, Math.min(H - th - 16, y)) + 'px';
  }
  function show() {
    const s = T.steps[i], last = i === T.steps.length - 1;
    if (s.view && T.go) T.go(s.view);
    tip.innerHTML = `<div class="k">${i + 1} of ${T.steps.length}</div><h3>${esc(s.title)}</h3>${s.html || `<p>${s.text}</p>`}
      <div class="bt"><div class="dots" aria-hidden="true">${T.steps.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><span class="g"></span>
      ${last ? '' : '<button class="sk" data-t="end">skip</button>'}${i ? '<button class="bk" data-t="back">back</button>' : ''}<button class="nx" data-t="next">${last ? 'done' : 'next'}</button></div>`;
    tip.setAttribute('aria-label', s.title);
    requestAnimationFrame(() => { const t = s.sel && document.querySelector(s.sel); if (t && t.scrollIntoView) { const r = t.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) t.scrollIntoView({ block: 'center' }); } requestAnimationFrame(place); });
    setTimeout(() => { const b = tip.querySelector('.nx'); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  function end() { if (!el) return; el.remove(); el = null; removeEventListener('resize', place); removeEventListener('keydown', key, true); const t = T; T = null; if (t.onEnd) t.onEnd(); }
  function key(e) { if (!el) return; if (e.key === 'Escape') { e.preventDefault(); end(); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft' && i) { e.preventDefault(); step(-1); } }
  function step(d) { if (i + d >= T.steps.length) return end(); i = Math.max(0, i + d); show(); }
  function start(opts) {
    if (el) end(); T = opts; i = 0; css();
    el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'a quick tour');
    el.innerHTML = '<div class="veil"></div><div class="spot"></div><div class="tip" role="document"></div>'; document.body.appendChild(el);
    spot = el.querySelector('.spot'); tip = el.querySelector('.tip');
    el.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t; if (a === 'end') end(); else if (a === 'back') step(-1); else step(1); });
    addEventListener('resize', place); addEventListener('keydown', key, true);
    show();
  }
  root.Tour = { start, end, isOn: () => !!el };
})(typeof window !== 'undefined' ? window : globalThis);
