    // ===================== friends, the weekly race, letters, campus news (shared.js Social) =====================
    const pAgo = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 24 * 60 ? Math.round(m / 60) + ' hr ago' : dayLabel(t); };
    const pRace = () => { const S = Social.data(), off = Social.raceOff(); if (!S || !S.race) return null; return S.race.filter(r => r.me || !off.includes(r.email)).sort((a, b) => (a.place || 99) - (b.place || 99) || (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct) || (a.me ? -1 : 1)); };
    const pMedal = p => p ? `<span class="rcmed m${Math.min(p, 4)}">${p}</span>` : '';
    const pLetters = () => ((Social.data() || {}).letters || []);
    const pNames = () => Object.fromEntries(Social.sources().map(x => [x[0], x[1]]));
    function pSocialW(k, s, title, w) {
      if (!Social.ready()) return title(PDEF[k][0]) + '<div class="pm">sign in to use this</div>';
      if (k === 'race') { const R = pRace(); if (!R) return title('weekly race') + '<div class="pm">–</div>';
        if (R.length < 2) return title('weekly race') + '<div class="pm">add friends in settings › friends</div>';
        return title('weekly race') + `<div class="prart">${RaceArt.html(R, (w && w.rstyle) || 'track', s)}</div>`; }
      if (k === 'letters') { const F = Social.friends(), f = F.find(x => x.email === (w && w.with)) || F[0];   // one sketchpad shared with one friend (shared.js Pad)
        if (!f) return title('letters') + '<div class="pm">add friends in settings › friends</div>';
        return (s === 'S' ? '' : `<div class="pt-t padwho">${RaceArt.av({ name: f.name, email: f.email, photo: f.photo })}<span>${esc(f.name)}</span></div>`) + `<div class="ppad ro"><div class="padw" data-with="${esc(f.email)}" data-mode="ro"></div></div>`; }
      if (k === 'news') { const N = Social.newsData(), on = Social.newsOn(), nm = pNames(); if (!N) return title('campus news') + '<div class="pm">–</div>';
        const it = (N.items || []).filter(x => on.includes(x.src)).slice(0, s === 'B' ? 4 : 1);
        return title('campus news') + (it.length ? `<div class="pnw">${it.map(x => `<div class="pnr${x.img && s === 'B' ? ' im' : ''}" data-plink="${esc(x.link)}">${x.img && s === 'B' ? `<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="x">${esc(x.title)}</div><div class="m">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}${esc(nm[x.src] || x.src)}</div></div>`).join('')}</div>` : '<div class="pm">nothing new</div>'); }
      return '';
    }
    function pSocialSheet(body) {   // the sheet a social widget opens; true when it drew one
      const row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      if (WPOP === 'prace') { $('w-title').textContent = 'weekly race'; const R = pRace() || [];
        body.innerHTML = `<div class="group">${R.map(r => `<div class="task srow prr${r.me ? ' me' : ''}"><span class="n">${pMedal(r.place)}${esc(r.name)}</span><span class="b"><i style="width:${r.pct || 0}%"></i></span><span class="p">${r.pct == null ? '–' : r.pct + '%'}</span></div>`).join('') || row('<span class="tg">no friends yet</span>', '')}</div><div class="foot blurb">friends see only this number. the first to finish the week get the podium.</div><div class="group gap-top"><button class="lrow" data-pfr="1">friends</button></div>`; return true; }
      if (WPOP === 'pnews') { $('w-title').textContent = 'campus news'; const N = Social.newsData() || { items: [], sources: [] }, on = Social.newsOn(), nm = pNames(), ok = Object.fromEntries((N.sources || []).map(x => [x.id, x.ok]));
        const it = (N.items || []).filter(x => on.includes(x.src));
        body.innerHTML = (it.length ? '<div class="group">' + it.slice(0, 25).map(x => `<button class="lrow pnl" data-pnart="${esc(x.link)}">${x.img ? `<img class="pnimg" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span style="flex:1;min-width:0"><span style="display:block;font-weight:600">${esc(x.title)}</span><span class="tg">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}${esc(nm[x.src] || x.src)}${x.at ? ' · ' + esc(pAgo(x.at)) : ''}</span></span></button>`).join('') + '</div>' : '<div class="foot">nothing new from your sources.</div>') +
          '<div class="grp">sources</div><div class="group">' + Social.sources().map(([id, name, sc]) => `<div class="task srow"><span class="tg fx" style="flex:1;color:var(--text)">${esc(name)} <span class="tg">${sc === 'unc' ? 'unc' : 'nc state'}${ok[id] === false ? ' · can’t be reached' : ''}</span></span><label class="sw"><input type="checkbox" data-pnws="${id}"${on.includes(id) ? ' checked' : ''}><i></i></label></div>`).join('') + '</div>'; return true; }
      return false;
    }
    let PFR = { busy: false, err: '', msg: '', del: '' };
    function friendsPage() { if (!Social.ready()) return '<div class="foot" style="margin-top:0">sign in with google to add friends.</div>';
      if ((Social.data() || {}).err === 'signin' && !((Social.data() || {}).friends || []).length) return '<div class="foot" style="margin-top:0">' + (TOKEN ? 'friends find you by your google email. connect it once on the computer (settings › account › photo) and this page fills in.' : 'google needs you to sign in again. open the app on the computer, or sign out and back in.') + '</div>';
      const F = (Social.data() || {}).friends || [], off = Social.raceOff(), who = f => `<span class="pph">${f.photo ? `<img src="${esc(f.photo)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc(((f.name || f.email || '?')[0] || '?').toUpperCase())}</b>`}</span><span class="hcn" style="display:flex;flex-direction:column;min-width:0;flex:1"><b style="font-weight:600">${esc(f.name)}</b><span class="tg" style="overflow:hidden;text-overflow:ellipsis">${esc(f.email)} · ${f.school === 'unc' ? 'unc' : 'nc state'}</span></span>`;
      const ins = F.filter(f => f.state === 'in'), outs = F.filter(f => f.state === 'out'), ok = F.filter(f => f.state === 'ok');
      return `<div class="grp" style="margin-top:0">add a friend</div><div class="group"><div class="task srow"><input class="sin" id="pfr-email" type="email" placeholder="their email, at either school" autocapitalize="off" spellcheck="false" style="flex:1"><button class="rm" id="pfr-add" style="color:var(--tint)"${PFR.busy ? ' disabled' : ''}>send</button></div></div><div class="foot" style="margin:6px 16px 0${PFR.err ? ';color:var(--red)' : ''}">${esc(PFR.err || PFR.msg || 'friends see your weekly completion % in their race, and can send you letters. nothing else.')}</div>` +
        (ins.length ? '<div class="grp">asking to be friends</div><div class="group">' + ins.map(f => `<div class="task srow">${who(f)}<button class="rm" data-pfok="${esc(f.email)}" style="color:var(--tint)">accept</button><button class="rm" data-pfrm="${esc(f.email)}">decline</button></div>`).join('') + '</div>' : '') +
        '<div class="grp">friends</div><div class="group">' + (ok.map(f => `<div class="task srow">${who(f)}<span class="tg">race</span><label class="sw"><input type="checkbox" data-prace="${esc(f.email)}"${off.includes(f.email) ? '' : ' checked'}><i></i></label><button class="rm" data-pfrm="${esc(f.email)}" data-ask="1" style="color:var(--red)">${PFR.del === f.email ? 'remove?' : 'remove'}</button></div>`).join('') || '<div class="task srow"><span class="tg">no friends yet</span></div>') + '</div>' +
        (outs.length ? '<div class="grp">waiting on them</div><div class="group">' + outs.map(f => `<div class="task srow">${who(f)}<button class="rm" data-pfrm="${esc(f.email)}">cancel</button></div>`).join('') + '</div>' : ''); }
    let PSOC = false;
    function pSocialTick() { if (!appData || !(authed() || DEMO)) return;
      if (!PSOC) { PSOC = true; Social.on(() => { const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return; renderPG(); if (SPAGE === 'friends') renderSettings(); if (WPOP && /^p(race|news)$/.test(WPOP)) renderWpop(); }); Social.start(); }
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); const ws = d.getTime(), we = ws + 7 * 864e5, wk = (appData.assignments || []).filter(a => a.t >= ws && a.t < we); Social.week(wk.filter(a => a.d).length, wk.length); }
    // trackers: swipes, plus swipes… (the same list as the computer)
    const pTrk = () => ((appData && ((appData.profile && appData.profile.trackers) || (appData.account && appData.account.trackers))) || []);
    const pTrkNext = () => { const T = pTrk(), on = new Set(PG.tiles.flatMap(t => t.ws.filter(w => w.w === 'budget').map(w => w.tid))); return (T.find(x => !on.has(x.id)) || {}).id || ''; };
    const pBudOf = w => { const T = pTrk(); let t = T.find(x => x.id === w.tid); if (!t && !w.tid) { const id = pTrkNext(); t = T.find(x => x.id === id); if (t) { w.tid = t.id; pgSave(); } } return t || null; };   // each budget widget has its own; an older one adopts a budget no other widget uses
    const pUSD = t => t.unit === '$', pAmt = (t, n) => pUSD(t) ? '$' + (Math.round(n) === n ? n : (Math.round(n * 100) / 100).toFixed(2)) : String(Math.round(n));
    function pBudPace(t) { const now0 = new Date().setHours(0, 0, 0, 0), tm = termsOf().find(x => x.start && (x.exams || x.ldoc) && pd(x.start) <= now0 && now0 <= pd(x.exams || x.ldoc)), st = tm && tm.start ? pd(tm.start) : NaN, en = tm && (tm.exams || tm.ldoc) ? pd(tm.exams || tm.ldoc) : NaN; if (isNaN(st) || isNaN(en) || en <= st) return null;   // what should be left by the end of this week
      const wk = x => { const d = new Date(x); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); }, w0 = wk(st), N = Math.max(1, Math.round((wk(en) + 7 * 864e5 - w0) / (7 * 864e5))), k = Math.round((wk(Date.now()) - w0) / (7 * 864e5)) + 1, per = t.start / N;
      return { left: Math.max(0, Math.min(t.start, t.start - per * Math.max(0, Math.min(N, k)))), per, by: Math.min(en, wk(Date.now()) + 6 * 864e5) }; }
    function pBudW(w, s) { const t = pBudOf(w), ttl = s === 'B' ? '<div class="pt-t">budget</div>' : '';
      if (!t || !t.start) return ttl + `<div class="pm">${PEDIT ? 'tap to set it up' : 'hold, then tap to set it up'}</div>`;
      const P = pBudPace(t), pace = w.show === 'pace', un = pUSD(t) ? '' : ' swipes', now0 = new Date().setHours(0, 0, 0, 0), nx = !P && termsOf().filter(x => x.start && pd(x.start) > now0).sort((a, b) => pd(a.start) - pd(b.start))[0];
      const main = pace ? (P ? P.left : t.start) : t.left;   // pace only between semesters: all of it, for the semester that's coming
      const line = pace ? (P ? 'should be left ' + byDay(P.by, dayLabel) : nx ? 'from ' + byDay(pd(nx.start), dayLabel) : 'for the semester') : P ? 'should have ' + pAmt(t, P.left) + un : (pUSD(t) ? 'left' : 'swipes left');
      const btn = pace || s === 'S' ? '' : `<div class="ptb"><button data-pbud="${esc(t.id)}" data-d="-1" aria-label="${pUSD(t) ? 'spent some' : 'one less'}">−</button><button data-pbud="${esc(t.id)}" data-d="1" aria-label="${pUSD(t) ? 'added some' : 'one more'}">+</button></div>`;
      const f = t.start ? Math.max(0, Math.min(1, t.left / t.start)) : 0, pf = P && t.start ? P.left / t.start : null;
      const bar = pace || s !== 'B' ? '' : `<div class="pbbar"><i style="width:${(f * 100).toFixed(1)}%"></i>${pf != null ? `<b style="left:${(pf * 100).toFixed(1)}%"></b>` : ''}</div>`;
      if (s === 'M') return `<div class="pbrow"><div class="pv">${pAmt(t, main)}</div>${btn}</div><div class="pm">${esc(line)}</div>`;   // medium: what's left big, what you should have under it
      return ttl + `<div class="pv${s === 'B' ? ' big' : ''}">${pAmt(t, main)}</div><div class="pm">${s === 'S' ? (pace ? (P ? 'should be left' : 'for the semester') : pUSD(t) ? 'left' : 'swipes left') : esc(line)}</div>${s === 'B' && P ? `<div class="pm">${pAmt(t, P.per)}${un} a week</div>` : ''}${bar}${btn}`; }
    // logging: a dollar amount comes off with one tap ($3 / $5 / $10) or gets typed; a swipe is one tap. each comes with undo.
    function pBudLog(id, delta) { const x = pTrk().find(y => y.id === id); if (!x || !delta) return; pTrkAdd(id, delta);
      showFail((delta < 0 ? (pUSD(x) ? 'spent ' + pAmt(x, -delta) : 'one swipe used') : (pUSD(x) ? 'added ' + pAmt(x, delta) : 'one swipe back')), () => { pTrkAdd(id, -delta); hideUndo(); }); $('undo-btn').textContent = 'undo'; }
    function pBudEdit(w, f) { if (!w) return; const L = pTrk().map(x => Object.assign({}, x)), cur = pBudOf(w); let x = cur && L.find(y => y.id === cur.id);   // change this widget's budget, making it the first time
      if (!x) { x = { id: Math.random().toString(36).slice(2, 10), name: 'budget', unit: '$', start: 0, left: 0 }; L.push(x); w.tid = x.id; pgSave(); }
      f(x); pTrkSave(L); }
    function pBudRows(w) { const t = pBudOf(w) || { unit: '$', start: 0, left: 0 }, pace = w.show === 'pace', row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`, cur = '', $p = pUSD(t) ? '$' : '';
      return '<div class="group">' + row('counts', `<span class="pseg">${[['$', 'dollars'], ['n', 'swipes']].map(([v, l]) => `<button data-pbunit="${v}" class="${(t.unit === '$') === (v === '$') ? 'on' : ''}">${l}</button>`).join('')}</span>`) +
        row('for the semester', `${cur}<input class="sin" data-pbf="start" inputmode="decimal" value="${t.start ? $p + t.start : ''}" placeholder="${$p}0">`) +
        (pace ? '' : row('left now', `${cur}<input class="sin" data-pbf="left" inputmode="decimal" value="${$p}${$p && t.left % 1 ? t.left.toFixed(2) : Math.round(t.left * 100) / 100}">`)) +
        row('show', `<span class="pseg">${[['', 'left + pace'], ['pace', 'pace only']].map(([v, l]) => `<button data-pbshow="${v}" class="${(w.show || '') === v ? 'on' : ''}">${l}</button>`).join('')}</span>`) + '</div>'; }
    function pTrkAdd(id, d) { const x = pTrk().find(y => y.id === id); if (!x) return; x.left = Math.max(0, Math.round((x.left + d) * 100) / 100); if (typeof haptic === 'function') haptic(); renderPG();
      post({ token: TOKEN, action: 'tracker_add', id, delta: d }).catch(e => { x.left = Math.max(0, x.left - d); ptoast(String(e.message || e)); renderPG(); }); }
    function pTrkSave(L) { if (appData.profile) appData.profile.trackers = L; else if (appData.account) appData.account.trackers = L; renderSettings(); renderPG(); post({ token: TOKEN, action: 'trackers_set', trackers: L }).catch(e => ptoast(String(e.message || e))); }
    function renderPG() {
      const box = $('pgrid'); if (!box) return; try { pSocialTick(); } catch (x) {}
      pgRotate();
      const un = MD ? { ann: annPosts().filter(p => !mdSt('p:' + p.id).r).length, moodle: mdQueue().length } : {};
      PG.tiles.forEach(t => { const F = Social.friends(), fo = x => F.find(f => f.email === x.with) || F[0], i = t.ws.findIndex(x => x.w === 'letters' && fo(x) && Pad.fresh(fo(x).email)); if (i < 0) return; un.letters = (un.letters || 0) + 1;   // a friend drew something: the stack turns to the pad, once per drawing
        const at = ((Social.data() || {}).pads || {})[fo(t.ws[i]).email].at, k = 'wheel-pad-rot-' + t.id; if (t.ws.length > 1 && localStorage.getItem(k) !== String(at)) { t.at = i; try { localStorage.setItem(k, String(at)); } catch (e) {} } });
      const pos = (x, y, s) => { const [w, h] = PSZ[s]; return `grid-column:${x + 1} / span ${w};grid-row:${y + 1} / span ${h}`; };
      let cells = '';
      if (PEDIT && PPICK) for (let y = 0; y < PGH; y++) for (let x = 0; x < PGW; x++) if (pgFits(x, y, 'S')) cells += `<button class="pcell" style="${pos(x, y, 'S')}" data-pcx="${x}" data-pcy="${y}" aria-label="add a widget">＋</button>`;
      const tiles = PG.tiles.map(t => { const w = pgCur(t); let inner = ''; try { inner = pwHtml(w, t.s); } catch (e) { console.error(e); inner = '<div class="pm">–</div>'; }
        return `<div class="pt sz-${t.s} w-${w.w}${t.ws.length > 1 ? ' stack' : ''}${PPICK ? (pgCan(PPICK, t) ? ' can' : ' cant') : ''}" data-t="${t.id}" style="${pos(t.x, t.y, t.s)}">${inner}${PEDIT && !PPICK ? '<button class="pminus" aria-label="remove">–</button>' + (pgSizes(t).length > 1 ? '<i class="pgrz" aria-label="drag to resize"></i>' : '') : ''}</div>`; }).join('');
      box.classList.toggle('edit', PEDIT); box.classList.toggle('picking', !!PPICK);
      $('pgbar').hidden = !PEDIT; $('pg-plus').classList.toggle('on', !!PPICK);
      const lc = lcolNode(); if (lc && box.contains(lc)) document.querySelector('.hero').prepend(lc);   // park the wheel while the grid redraws
      const badges = PEDIT ? '' : PG.tiles.map(t => { const n = t.ws.reduce((a, x) => a + (un[x.w] || 0), 0);   // the count for the whole stack, whichever widget is on top
        return n ? `<i class="pbadge" style="${pos(t.x, t.y, t.s)}">${n > 9 ? '9+' : n}</i>` : ''; }).join('');
      const dots = PG.tiles.filter(t => t.ws.length > 1).map(t => `<i class="pdots" style="${pos(t.x, t.y, t.s)}" aria-hidden="true">${t.ws.map((_, i) => `<b class="${i === (t.at || 0) ? 'on' : ''}"></b>`).join('')}</i>`).join('');   // which widget of a stack is showing, just above it
      box.innerHTML = cells + tiles + badges + dots;
      const slot = box.querySelector('.pw-wheel'); if (slot && lc) slot.appendChild(lc);
      const cw = (box.clientWidth - 10 * (PGW - 1)) / PGW; if (cw > 0) box.style.setProperty('--cell', cw + 'px');
      requestAnimationFrame(fitWx); try { Pad.mount(box); } catch (x) { console.error(x); }
    }
    addEventListener('resize', () => { const box = $('pgrid'); if (box) { const cw = (box.clientWidth - 10 * (PGW - 1)) / PGW; if (cw > 0) box.style.setProperty('--cell', cw + 'px'); } });
    function pgEdit(on) { PEDIT = on; PPICK = null; if (!on && WPOP && WPOP[0] === 'p') closeWpop(); renderPG(); if (on) haptic(); }
    function pgPut(k, s, x, y) { if (!pgFits(x, y, s)) return false; const w = { w: k }; if (k === 'countdown') w.id = PG.tiles.some(t => t.ws.some(z => z.id === 'cd0')) ? 'cd' + Date.now().toString(36) : 'cd0';
      PG.tiles.push({ id: pgNewId(), x, y, s, ws: [w], at: 0 }); PPICK = null; pgSave(); renderPG(); return true; }
    function pgTap(t, target) {   // a tap outside edit mode
      const w = pgCur(t);
      if (w.w === 'att') { const c = target && target.closest && target.closest('[data-patt]'); if (!c) { const it = document.querySelector('.nav-item[data-target="view-attendance"]'); if (it) it.click(); return; } const code = c.dataset.patt, a = appData.attendance.find(x => x.code === code), td = toMs(toStr(Date.now()));   // a chip: today's absence, tap again to take it back
        if (a && a.dates.includes(td)) { removeAbs(code, td); renderPG(); showUndo(code + ' absence taken back', false); setTimeout(hideUndo, 1800); return; } quickAbs(code); renderPG(); const n = document.querySelector(`.pt[data-t="${t.id}"] [data-patt="${CSS.escape(code)}"]`); if (n) n.classList.add('attp'); return; }
      if (w.w === 'next') return openUpcoming(); if (w.w === 'completion') return openCompletion();
      if (w.w === 'ann') { PPOST = null; return openWpop('pann'); }   // anywhere on a widget with entries opens its full list if (w.w === 'moodle') return openWpop('pmd');
      if (w.w === 'budget') { const b = pBudOf(w); if (!b || !b.start) return; if (!pUSD(b)) return; PSEL = t.id; PWI = null; PBQ = { id: b.id, d: -1, type: true }; openWpop('pbud'); const n = $('pbq'); if (n) n.focus(); return; }   // anywhere else: type an amount   // opens − / + (settings only by holding)
      if (w.w === 'news') return openWpop('pnews');
      if (w.w === 'letters') { PSEL = t.id; PWI = null; return openWpop('plet'); }   // race: nothing
    }
    function pgRemove(t) { const snap = JSON.stringify(PG), nm = pgW(t.ws[t.at || 0] || t.ws[0]);   // M12: a removed widget can come back
      setTimeout(() => { showFail('removed ' + nm, () => { PG = JSON.parse(snap); pgSave(); renderPG(); hideUndo(); }); $('undo-btn').textContent = 'undo'; }, 0);
      if (t.ws.length > 1) { t.ws.splice(t.at || 0, 1); t.at = Math.min(t.at || 0, t.ws.length - 1); } else PG.tiles = PG.tiles.filter(x => x !== t); pgSave(); renderPG(); }

    // touch: hold to arrange, swipe a stack to flip, drag in edit mode, tap to open
    (() => {
      const box = $('pgrid'); if (!box) return;
      let st = null;
      const cellAt = (px, py) => { const r = box.getBoundingClientRect(), cw = (r.width - 10 * (PGW - 1)) / PGW; return { x: Math.floor((px - r.left + 5) / (cw + 10)), y: Math.floor((py - r.top + 5) / (cw + 10)) }; };
      const clear = () => { box.querySelectorAll('.pt.hit').forEach(n => n.classList.remove('hit')); const o = $('pgdrop'); if (o) o.remove(); };
      box.addEventListener('pointerdown', e => {
        const el = e.target.closest('.pt'); if (!el || e.target.closest('.pminus')) return;
        if (PEDIT && e.target.closest('.pgrz')) { e.preventDefault(); const r0 = el.getBoundingClientRect(); st = { el, id: el.dataset.t, mode: 'resize', left: r0.left, top: r0.top }; return; }
        const r = el.getBoundingClientRect(); st = { el, id: el.dataset.t, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, mode: null, lp: null, drop: null };
        if (!PEDIT) st.lp = setTimeout(() => { if (st && !st.mode) { st.mode = 'held'; pgEdit(true); } }, 480);
      });
      box.addEventListener('pointermove', e => {
        if (!st) return;
        if (st.mode === 'resize') { e.preventDefault(); const t = pgTile(st.id); if (!t) return; const r = box.getBoundingClientRect(), cw = (r.width - 10 * (PGW - 1)) / PGW, wc = (e.clientX - st.left) > cw * 1.45 ? 2 : 1, hc = (e.clientY - st.top) > cw * 1.45 ? 2 : 1;
          const want = wc === 2 && hc === 2 ? 'B' : wc === 2 ? 'M' : hc === 2 ? 'B' : 'S', ok = pgSizes(t), s2 = ok.includes(want) ? want : want === 'S' && ok.includes('M') ? 'M' : want === 'M' && ok.includes('B') && hc === 2 ? 'B' : null;
          if (s2 && s2 !== t.s && pgFits(t.x, t.y, s2, t.id)) { t.s = s2; pgSave(); renderPG(); haptic(); } return; }
        const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
        if (!st.mode && Math.hypot(dx, dy) > 9) { clearTimeout(st.lp);
          if (PEDIT && !PPICK) { st.mode = 'drag'; const n = box.querySelector(`.pt[data-t="${st.id}"]`); if (n) { st.el = n; n.classList.add('drag'); } }
          else if (!PEDIT && Math.abs(dx) > Math.abs(dy) * 1.3 && pgTile(st.id) && pgTile(st.id).ws.length > 1) st.mode = 'swipe';
          else { st.mode = 'scroll'; } }
        if (st.mode === 'swipe') { st.el.style.transition = 'none'; st.el.style.transform = `translateX(${dx * .5}px)`; st.el.style.opacity = String(1 - Math.min(Math.abs(dx) / 260, .45)); st.dx = dx; }
        if (st.mode === 'drag') { e.preventDefault(); st.el.style.transform = `translate(${dx}px, ${dy}px)`; clear();
          const t = pgTile(st.id), under = document.elementFromPoint(e.clientX, e.clientY), ot = under && under.closest('.pt'), o = ot && ot.dataset.t !== st.id ? pgTile(ot.dataset.t) : null;
          if (o && o.s === t.s && t.ws.every(z => pgCan(z.w, o))) { ot.classList.add('hit'); st.drop = { stack: o.id }; return; }
          const c = cellAt(e.clientX - st.ox + 20, e.clientY - st.oy + 20);
          if (pgFits(c.x, c.y, t.s, t.id)) { st.drop = c; const [w, h] = PSZ[t.s], m = document.createElement('div'); m.id = 'pgdrop'; m.className = 'pgdrop'; m.style.cssText = `grid-column:${c.x + 1} / span ${w};grid-row:${c.y + 1} / span ${h}`; box.appendChild(m); } else st.drop = null; }
      }, { passive: false });
      const end = e => {
        if (!st) return; const s = st; st = null; clearTimeout(s.lp); clear();
        const t = pgTile(s.id); if (!t) return; if (s.mode === 'resize') return;
        if (s.mode === 'swipe') { s.el.style.transition = 'transform .3s, opacity .3s'; s.el.style.transform = ''; s.el.style.opacity = '';
          if (Math.abs(s.dx || 0) > 45) { t.at = ((t.at || 0) + (s.dx < 0 ? 1 : -1) + t.ws.length) % t.ws.length; pgSave(); renderPG(); const n = box.querySelector(`.pt[data-t="${t.id}"]`); if (n) { n.classList.add(s.dx < 0 ? 'in-r' : 'in-l'); setTimeout(() => n.classList.remove('in-r', 'in-l'), 400); } } return; }
        if (s.mode === 'drag') { s.el.classList.remove('drag'); s.el.style.transform = '';
          if (s.drop && s.drop.stack) { const o = pgTile(s.drop.stack); o.ws = o.ws.concat(t.ws); o.at = o.ws.length - t.ws.length + (t.at || 0); PG.tiles = PG.tiles.filter(z => z !== t); }
          else if (s.drop) { t.x = s.drop.x; t.y = s.drop.y; }
          pgSave(); renderPG(); return; }
        if (s.mode || e.type === 'pointercancel') return;
        tapT = t.id;   // acted on in the click that follows, so the sheet's backdrop doesn't catch that click
      };
      let tapT = null;
      const tapNow = (t, target) => {
        if (PPICK) { if (pgCan(PPICK, t)) { const w = { w: PPICK }; if (PPICK === 'countdown') w.id = 'cd' + Date.now().toString(36); t.ws.push(w); t.at = t.ws.length - 1; PPICK = null; pgSave(); renderPG(); ptoast('added to the stack'); } else ptoast('it can’t go in that stack'); return; }
        if (PEDIT) { PSEL = t.id; PWI = null; openWpop(t.ws.length > 1 ? 'pstack' : 'pwid'); return; }
        const tb = target && target.closest && target.closest('[data-pbud]'); if (tb) { const x = pTrk().find(y => y.id === tb.dataset.pbud); if (!x) return; if (pUSD(x)) { PBQ = { id: x.id, d: +tb.dataset.d }; openWpop('pbud'); } else pBudLog(x.id, +tb.dataset.d); return; }   // − / + : the quick amounts   // − / +: swipes move by one, dollars ask how much
        pgTap(t, target);
      };
      box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
      box.addEventListener('contextmenu', e => { if (e.target.closest('.pt')) e.preventDefault(); });
      box.addEventListener('click', e => {
        if (tapT) { const t = pgTile(tapT); tapT = null; if (t && !e.target.closest('.week-nav-btn')) { tapNow(t, e.target); return; } }
        const m = e.target.closest('.pminus'); if (m) { const t = pgTile(m.closest('.pt').dataset.t); if (t) pgRemove(t); return; }
        const c = e.target.closest('.pcell'); if (!c) return; const x = +c.dataset.pcx, y = +c.dataset.pcy;
        if (PPICK) { const ok = PDEF[PPICK][1].split('').filter(s => pgFits(x, y, s)); if (ok.length) pgPut(PPICK, ok[0], x, y); else ptoast('it doesn’t fit there'); return; }
        PADD = { x, y }; openWpop('pcell');
      });
      $('pg-done').addEventListener('click', () => pgEdit(false));
      $('pg-plus').addEventListener('click', () => { if (PPICK) { PPICK = null; renderPG(); return; } openWpop('pplus'); });
    })();

    let PBQ = null, PNART = null; const PNTXT = {};
    // a widget's own settings, the same in its sheet and from settings › widgets
    function pWset(w) { const row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      if (w.w === 'countdown') { const c = cdOf(w), a = `data-pcd="${esc(w.id || 'cd0')}"`, opt = (v, l) => `<option value="${v}"${(c.mode || 'ldoc') === v ? ' selected' : ''}>${l}</option>`;
        return '<div class="group">' + row('counts to', `<select class="sel" data-pcdk="mode" ${a}>${opt('ldoc', 'last day of classes')}${opt('exams', 'last day of exams')}${opt('exam', 'next exam')}${opt('custom', 'custom day')}</select>`) +
          (c.mode === 'custom' ? row('name', `<input class="sin" type="text" data-pcdk="title" ${a} maxlength="40" value="${esc(c.title || '')}">`) + row('date', `<input class="sin" type="date" data-pcdk="date" ${a} value="${esc(c.date || '')}">`) : '') + '</div>'; }
      if (w.w === 'budget') return pBudRows(w);
      if (w.w === 'next' && calList().length > 1) return '<div class="group"><button class="lrow" data-pgo="cal">calendars</button></div>';
      const F = ((Social.data() || {}).friends || []).filter(f => f.state === 'ok'), who = f => `<span class="pfw">${RaceArt.av(f)}<span>${esc(f.name)}</span></span>`;
      if (w.w === 'letters') { const cur = Social.friends().find(x => x.email === w.with) || Social.friends()[0];
        return F.length ? '<div class="grp">shared with</div><div class="group">' + F.map(f => `<button class="task srow lrow" data-ppadw="${esc(f.email)}">${who(f)}<span class="tg">${cur && cur.email === f.email ? '✓' : ''}</span></button>`).join('') + '</div>' : '<div class="group">' + row('<span class="tg">no friends yet</span>', '') + '</div>'; }
      if (w.w === 'race') { const off = Social.raceOff();
        return '<div class="group">' + row('look', `<span class="pseg">${RaceArt.styles.map(([v, l]) => `<button data-prst="${v}" class="${(w.rstyle || 'track') === v ? 'on' : ''}">${l}</button>`).join('')}</span>`) + '</div>' +
          (F.length ? '<div class="grp">who’s in it</div><div class="group">' + F.map(f => `<div class="task srow">${who(f)}<label class="sw"><input type="checkbox" data-prace="${esc(f.email)}"${off.includes(f.email) ? '' : ' checked'}><i></i></label></div>`).join('') + '</div>' : ''); }
      if (w.w === 'news') { const N = Social.newsData() || { sources: [] }, on = Social.newsOn(), ok = Object.fromEntries((N.sources || []).map(x => [x.id, x.ok]));
        return '<div class="grp">sources</div><div class="group">' + Social.sources().map(([id, name, sc]) => `<div class="task srow"><span class="pnsrc">${esc(name)}<span class="tg">${sc === 'unc' ? 'unc' : 'nc state'}${ok[id] === false ? ' · can’t be reached' : ''}</span></span><label class="sw"><input type="checkbox" data-pnws="${esc(id)}"${on.includes(id) ? ' checked' : ''}><i></i></label></div>`).join('') + '</div>'; }
      return ''; }
    // a widget as it would look, scaled into a box `width` wide (the add picker)
    let PADD2 = null;
    function pPrev(k, s, width) { const box = $('pgrid'), cw = box ? (box.clientWidth - 10 * (PGW - 1)) / PGW : 80, [a, b] = PSZ[s], W = a * cw + (a - 1) * 10, H = b * cw + (b - 1) * 10, f = Math.min(1, width / W);
      let inner = ''; try { inner = k === 'wheel' ? '<div class="pprevw"></div>' : k === 'att' ? `${s === 'B' ? '<div class="pt-t">attendance</div>' : ''}<div class="pv">2</div><div class="pm">absences this week</div>` : k === 'letters' ? '<div class="pt-t">letters</div><div class="pprevl"></div>' : k === 'budget' ? `${s === 'B' ? '<div class="pt-t">budget</div>' : ''}<div class="pv">$212</div><div class="pm">$24 ahead</div>` : pwHtml({ w: k, id: k === 'countdown' ? 'cdprev' : undefined, cfg: k === 'countdown' ? { mode: 'ldoc' } : undefined }, s); } catch (e) { inner = ''; }
      return `<span class="pprev" style="width:${W * f}px;height:${H * f}px"><span class="pt sz-${s} w-${k}" style="width:${W}px;height:${H}px;transform:scale(${f})">${inner}</span></span>`; }
    // ———— the bottom sheets for the grid: a widget's settings, add pickers, announcements, moodle ————
    function pgWpop() {   // true when it drew the sheet
      const body = $('w-body'), row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      if (WPOP === 'pwid') { const t = pgTile(PSEL); if (!t) { body.innerHTML = ''; return true; } const w = pgW2(t), inStack = t.ws.length > 1, i = t.ws.indexOf(w);   // one widget's settings (size is the corner handle in edit mode)
        $('w-title').textContent = w.w === 'countdown' ? 'countdown' : w.w === 'budget' ? 'budget' : pgW(w);
        let h = inStack ? `<div class="group"><button class="lrow" data-pstk="1" style="color:var(--tint)">‹ stack</button></div>` : '';
        h += pWset(w);
        h += `<div class="group">${inStack ? `<button class="lrow" data-pout="${i}">pull out of the stack</button>` : ''}<button class="lrow delrow" data-prmw="${i}">remove ${inStack ? esc(pgW(w)) : 'widget'}</button></div>`;
        body.innerHTML = h; return true; }
      if (WPOP === 'pstack') { const t = pgTile(PSEL); if (!t) { body.innerHTML = ''; return true; } $('w-title').textContent = 'stack';   // drag the grip to reorder; tap a row for that widget
        const adds = PORDER.filter(k => pgCan(k, t) && (k === 'countdown' || k === 'budget' || !pgHas(k)));
        body.innerHTML = `<div class="group psl" id="psl">${t.ws.map((w, i) => `<div class="task srow pslr${i === (t.at || 0) ? ' cur' : ''}" data-si="${i}"><span class="psgrip" aria-label="drag to reorder">⋮⋮</span><button class="psopen" data-popen="${i}">${esc(pgW(w))}<span class="tg">${IC.r}</span></button><button class="psmin" data-prmw="${i}" aria-label="remove">−</button></div>`).join('')}</div>` +
          (adds.length ? `<div class="group"><div class="task srow"><span>add a widget</span><select class="sel" data-pstadd="1"><option value="">choose</option>${adds.map(k => `<option value="${k}">${esc(PDEF[k][0])}</option>`).join('')}</select></div></div>` : '');
        return true; }
      if (WPOP === 'pbud') { const x = PBQ && pTrk().find(y => y.id === PBQ.id); if (!x) { body.innerHTML = ''; return true; } $('w-title').textContent = 'budget';
        if (!PBQ.type) { const k = PBQ.d > 0 ? 'added' : 'spent', R = BudRecent.get(k), box = n => `<button data-pbq1="${n}">$${n}</button>`;   // − : $3 / $5 / $10, + : $10 / $20 / $50, then your last three typed amounts
          body.innerHTML = `<div class="pbudq"><div class="pv big">${pAmt(x, x.left)}</div><div class="pm">${k === 'added' ? 'add' : 'spend'}</div></div><div class="pbquick">${BudRecent.quick(k).map(box).join('')}${[0, 1, 2].map(i => R[i] != null ? box(R[i]) : '<button class="none" disabled>–</button>').join('')}<button data-pbqown="1">type your own</button></div>`; return true; }
        body.innerHTML = `<div class="pbudq"><div class="pm">${pAmt(x, x.left)} left</div><label class="pbtype"><span id="pbshow" class="pv big">$<i class="pbcaret"></i></span><input id="pbq" inputmode="decimal" autocomplete="off" aria-label="amount"></label></div><div class="pbbtns">${PBQ.d > 0 && PBQ.fromQuick ? '' : '<button data-pbq="-1">spent</button>'}${PBQ.d < 0 && PBQ.fromQuick ? '' : '<button data-pbq="1">added</button>'}</div>`;
        return true; }
      if (WPOP === 'plet') { const t = pgTile(PSEL), w = t && (pgW2(t)); const F = Social.friends(), f = w && (F.find(x => x.email === w.with) || F[0]);   // letters, full screen
        $('w-title').textContent = 'letters'; body.innerHTML = f ? `<div class="pletbig"><div class="padw" data-with="${esc(f.email)}" data-key="sheet-${esc(f.email)}" data-mode="full"></div></div>` : '<div class="group"><div class="task srow"><span class="tg">add friends in settings › friends</span></div></div>';
        if (f) setTimeout(() => { try { Pad.mount(body); } catch (x) { console.error(x); } }, 40); return true; }
      if (WPOP === 'pnart') { const N = Social.newsData() || { items: [] }, x = (N.items || []).find(y => y.link === PNART); if (!x) { body.innerHTML = ''; return true; } const nm = pNames();   // an article: its opening, then safari
        $('w-title').textContent = nm[x.src] || 'campus news'; const ps = PNTXT[x.link];
        body.innerHTML = `<div class="pnart"><h3>${esc(x.title)}</h3><div class="tg">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}${x.at ? esc(pAgo(x.at)) : ''}</div>${x.img ? `<img src="${esc(x.img)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="pnx">${ps ? (ps.length ? ps.map(p => `<p>${esc(p)}</p>`).join('') : '<p class="tg">this site only shares the headline.</p>') : String(x.body || '').split('\n').filter(Boolean).slice(0, 2).map(p => `<p>${esc(p)}</p>`).join('') + '<p class="tg">loading the article…</p>'}</div><a class="plink" href="${esc(x.link)}" target="_blank" rel="noopener">${MI.ext}<span>open in safari</span></a></div>`;
        if (!ps) Social.newsText(x.link).then(j => { PNTXT[x.link] = j && j.ok && j.paras && j.paras.length ? j.paras : String(x.body || '').split('\n').filter(Boolean); if (WPOP === 'pnart' && PNART === x.link) renderWpop(); }).catch(() => { PNTXT[x.link] = String(x.body || '').split('\n').filter(Boolean); if (WPOP === 'pnart') renderWpop(); });
        return true; }
      if (WPOP === 'pplus') { $('w-title').textContent = 'add a widget';   // a grid of cards, each a small live preview
        const ks = PORDER.filter(k => k === 'countdown' || k === 'budget' || !pgHas(k));
        body.innerHTML = ks.length ? `<div class="paddg">${ks.map(k => { const s = PDEF[k][1].includes('M') ? 'M' : PDEF[k][1][0]; return `<button class="paddc" data-padd="${k}">${pPrev(k, s, 150)}<span>${esc(PDEF[k][0])}</span></button>`; }).join('')}</div>` : '<div class="group"><div class="task srow"><span class="tg">every widget is on your dashboard</span></div></div>';
        return true; }
      if (WPOP === 'padd2') { const k = PADD2.k, s = PADD2.s; $('w-title').textContent = PDEF[k][0];   // one widget: pick its size, then add
        body.innerHTML = `<div class="padd2">${pPrev(k, s, 300)}</div>` + (PDEF[k][1].length > 1 ? `<div class="padd2s"><span class="pseg">${PDEF[k][1].split('').map(z => `<button data-paddsz="${z}" class="${z === s ? 'on' : ''}">${PSZN[z]}</button>`).join('')}</span></div>` : '') +
          `<div class="pbbtns"><button data-padd2back="1">back</button><button data-paddgo="1">add widget</button></div>`;
        return true; }
      if (WPOP === 'pann') { $('w-title').textContent = 'announcements';
        const syncRow = `<div class="psync"><span>${MDSYNC ? 'checking moodle…' : 'updated ' + mdWhen()}</span><button class="psyncb${MDSYNC ? ' spin' : ''}" data-psync="1" aria-label="check moodle now">${CLOCK}</button></div>`;
        const ps = annPosts(), op = ps.findIndex(p => 'p:' + p.id === PPOST); if (op > 0) ps.unshift(ps.splice(op, 1)[0]);   // the one you tapped comes first
        body.innerHTML = syncRow + (!MD ? `<div class="group">${row(`<span class="tg">${MDERR ? esc(MDERR) : 'loading…'}</span>`, '')}</div>` : ps.length ? ps.map(p => { const r = !!mdSt('p:' + p.id).r, open = PPOST === 'p:' + p.id;
          return `<div class="pcard${r ? '' : ' u'}" data-pp="${esc(p.id)}" style="--c:${colorFor(p.code)};--ci:${ink(colorFor(p.code))}"><div class="h"><span class="cl">${esc(p.code || '')}</span><span>${esc(p.who)}${p.time ? ' · ' + dayLabel(p.time) : ''}</span><button class="penv" data-pread="${esc(p.id)}" aria-label="${r ? 'mark unread' : 'mark read'}">${r ? MI.read : MI.unread}</button></div>
            <div class="x">${esc(p.title)}</div>${open ? `<div class="b">${cleanHtml(p.msg)}</div>${p.replies.map(x => `<div class="rep"><div class="h"><span>${esc(x.who)}${x.time ? ' · ' + dayLabel(x.time) : ''}</span></div><div class="b">${cleanHtml(x.msg)}</div></div>`).join('')}${p.url ? `<a class="plink" href="${esc(p.url)}" target="_blank" rel="noopener">${MI.ext}<span>open in ${p.src}</span></a>` : ''}` : ''}</div>`; }).join('') : `<div class="group">${row('<span class="tg">no announcements</span>', '')}</div>`);
        return true; }
      if (WPOP === 'pmd') { $('w-title').textContent = lmsName(MD && MD.rows);
        const syncRow = `<div class="psync"><span>${MDSYNC ? 'checking moodle…' : 'updated ' + mdWhen()}</span><button class="psyncb${MDSYNC ? ' spin' : ''}" data-psync="1" aria-label="check moodle now">${CLOCK}</button></div>`;
        const q = mdQueue(); body.innerHTML = syncRow + (!MD ? `<div class="group">${row(`<span class="tg">${MDERR ? esc(MDERR) : 'loading…'}</span>`, '')}</div>` : q.length ? q.map(({ it, st, kind, guess, row: rw }) => { const r = !!st.r, g = mdGradeTxt(it), rows = PA().filter(a => a.c === it.code);
          return `<div class="pcard" data-pk="${esc(it.key)}" style="--c:${colorFor(it.code)};--ci:${ink(colorFor(it.code))}"><div class="h"><span class="cl">${esc(it.code || '')}</span><span>${esc(({ manual: 'gradebook', assign: 'assignment', quiz: 'quiz', forum: 'forum', lesson: 'lesson', workshop: 'workshop', lti: 'online tool', h5pactivity: 'activity' })[it.mod] || it.mod || '')}</span></div>
            <div class="x">${esc(kind === 'turned' ? rw.n : it.title)}</div>` + (kind === 'turned'
              ? `<div class="pm2"><b>turned in</b>${it.subAt ? ' · ' + esc(dayLabel(it.subAt)) + ', ' + esc(fmtT(it.subAt)) : ''}. mark it done?</div><div class="pbtns"><button class="pb1" data-ptyes="${esc(it.key)}">✓ mark done</button><button class="pb2" data-ptno="${esc(it.key)}">not yet</button></div>`
              : kind === 'grade'
              ? `<div class="pm2"><b>${esc(g)}</b> · yours <b>${rw.g === '' || rw.g == null ? '–' : esc(fmtG(rw.g)) + (rw.o ? '/' + esc(String(rw.o)) : '')}</b></div><div class="pbtns"><button class="pb1 ico" data-papp="${esc(it.key)}" aria-label="use moodle’s ${esc(g)}">✓</button><button class="ico" data-pmine="${esc(it.key)}" aria-label="enter my own grade">✎</button></div>`
              : `<div class="pm2">${g ? `<b>${esc(g)}</b> · ` : ''}${guess ? 'looks like <b>' + esc(guess.n) + '</b>' : 'no match yet'}</div><div class="pbtns">${guess ? `<button class="pb1" data-pacc="${esc(it.key)}" data-pn="${esc(guess.n)}">✓ link</button>` : ''}<select class="sel ppick" data-ppk="${esc(it.key)}"><option value="">pick a row…</option>${rows.map(a => `<option value="${esc(a.n)}">${esc(a.n)}</option>`).join('')}</select><button data-parch="${esc(it.key)}">archive</button></div>`) +
            (it.url ? `<a class="plink" href="${esc(it.url)}" target="_blank" rel="noopener">${MI.ext}<span>open in ${it.src}</span></a>` : '') + '</div>'; }).join('') : `<div class="group">${row('<span class="tg">all caught up</span>', '')}</div>`);
        return true; }
      return false;
    }
    $('w-body').addEventListener('click', e => {
      if (!WPOP || WPOP[0] !== 'p') return; const b = e.target.closest('button, .pcard'); if (!b) return; const d = b.dataset, t = pgTile(PSEL);
      if (d.psync) { mdSync(false); return; }
      if (d.psize && t) { if (pgFits(t.x, t.y, d.psize, t.id)) { t.s = d.psize; pgSave(); renderPG(); renderWpop(); } return; }
      if ((d.pup || d.pdn) && t) { const i = +(d.pup || d.pdn), j = d.pup ? i - 1 : i + 1, cur = pgCur(t); [t.ws[i], t.ws[j]] = [t.ws[j], t.ws[i]]; t.at = t.ws.indexOf(cur); pgSave(); renderPG(); renderWpop(); return; }
      if (d.pout != null && t) { PWI = null; const spot = pgFree(t.s); if (!spot) { ptoast('no room for it on the grid'); return; } const [w] = t.ws.splice(+d.pout, 1); t.at = Math.min(t.at || 0, t.ws.length - 1); PG.tiles.push({ id: pgNewId(), x: spot.x, y: spot.y, s: t.s, ws: [w], at: 0 }); pgSave(); renderPG(); WPOP = t.ws.length > 1 ? 'pstack' : 'pwid'; renderWpop(); return; }
      if (d.prmw != null && t) { const i = +d.prmw; if (t.ws.length < 2) { pgRemove(t); closeWpop(); return; } const cur = pgCur(t), was = WPOP; t.ws.splice(i, 1); t.at = Math.max(0, t.ws.indexOf(cur)); PWI = null; pgSave(); renderPG(); if (t.ws.length < 2) { WPOP = 'pwid'; } else WPOP = 'pstack'; renderWpop(); return; }
      if (d.pstk) { PWI = null; WPOP = 'pstack'; renderWpop(); return; }
      if (d.popen != null && t) { PWI = +d.popen; WPOP = 'pwid'; renderWpop(); return; }
      if (d.pbunit != null) { pBudEdit(t && pgW2(t), x => { x.unit = d.pbunit === '$' ? '$' : 'n'; }); renderWpop(); return; }
      if (d.pbshow != null && t) { const w = pgW2(t); w.show = d.pbshow || undefined; pgSave(); renderPG(); renderWpop(); return; }
      if (d.pbq1 && PBQ) { pBudLog(PBQ.id, (PBQ.d > 0 ? 1 : -1) * Number(d.pbq1)); closeWpop(); return; }
      if (d.pbqown && PBQ) { PBQ.type = true; PBQ.fromQuick = true; renderWpop(); const n = $('pbq'); if (n) n.focus(); return; }
      if (d.pbq) { const v = Number(String(($('pbq') || {}).value || '').replace(/[$,\s]/g, '')); if (!(v > 0) || !PBQ) { ptoast('type an amount'); return; } const amt = Math.round(v * 100) / 100; BudRecent.add(+d.pbq > 0 ? 'added' : 'spent', amt); pBudLog(PBQ.id, +d.pbq * amt); closeWpop(); return; }
      if (d.ppadw && t) { const w = pgW2(t); if (w && w.w === 'letters') { w.with = d.ppadw; pgSave(); renderPG(); renderWpop(); } return; }
      if (d.pnart) { PNART = d.pnart; WPOP = 'pnart'; renderWpop(); $('w-body').scrollTop = 0; return; }
      if (d.pgo === 'cal') { WPOP = 'cal'; renderWpop(); return; }
      if (d.padd) { PADD2 = { k: d.padd, s: PDEF[d.padd][1].includes('M') ? 'M' : PDEF[d.padd][1][0] }; WPOP = 'padd2'; renderWpop(); $('w-body').scrollTop = 0; return; }
      if (d.paddsz && PADD2) { PADD2.s = d.paddsz; renderWpop(); return; }
      if (d.padd2back) { WPOP = 'pplus'; renderWpop(); return; }
      if (d.paddgo && PADD2) { const { k, s: z } = PADD2, spot = pgFree(z); if (spot) { pgPut(k, z, spot.x, spot.y); closeWpop(); ptoast('added ' + PDEF[k][0]); } else { PPICK = k; closeWpop(); renderPG(); ptoast('no open spot that size: tap a stack for it'); } return; }
      if (d.pput) { pgPut(d.pput, d.ps, PADD.x, PADD.y); closeWpop(); return; }
      if (d.pread) { const k = 'p:' + d.pread; mdSet(k, mdSt(k).r ? null : { r: 1 }); return; }
      if (d.pkr) { const k = 'i:' + d.pkr, s = mdSt(k); mdSet(k, Object.assign({}, s, { r: s.r ? 0 : 1 })); return; }
      if (d.ptyes || d.ptno) { const key = d.ptyes || d.ptno, q = mdQueue().find(x => x.it.key === key); if (!q) return; mdSet('i:' + key, Object.assign({}, q.st, { subAsk: d.ptyes ? 'done' : 'no', r: 1 })); if (d.ptyes && q.row && !q.row.d) setDoneP(q.row); return; }   // asked once
      if (d.papp) { const q = mdQueue().find(x => x.it.key === d.papp); if (q && q.row) mdApprove(q.row, q.it); return; }
      if (d.pmine) { const q = mdQueue().find(x => x.it.key === d.pmine); if (q && q.row) { mdSet('i:' + q.it.key, Object.assign({}, q.st, { seen: q.it.grade, r: 1 })); closeWpop(); setTimeout(() => openSheet(q.row), 480); } return; }
      if (d.pacc) { const k = 'i:' + d.pacc, it = mdData().items.find(x => x.key === d.pacc); mdSet(k, Object.assign({}, mdSt(k), { link: { n: d.pn, c: it.code }, r: 1 })); ptoast('linked to ' + d.pn); return; }
      if (d.parch) { const k = 'i:' + d.parch; mdSet(k, Object.assign({}, mdSt(k), { arch: 1 })); ptoast('archived'); return; }
      if (d.pp && !e.target.closest('a, button')) { const k = 'p:' + d.pp; PPOST = PPOST === k ? null : k; if (PPOST && !mdSt(k).r) mdSet(k, { r: 1 }); renderWpop(); return; }   // open it on the first tap, read or not
    });
    $('w-body').addEventListener('change', e => {
      if (!WPOP || WPOP[0] !== 'p') return; const t = e.target, d = t.dataset || {};
      if (d.pcdk) { const w = d.pcd && d.pcd !== 'cd0' ? pgFindW(d.pcd) : null, c = w ? cdOf(w) : CD; c[d.pcdk] = t.value; if (d.pcdk === 'date') { const n = new Date(); c.from = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); } if (w) pgSave(); else saveCD(); renderPG(); if (d.pcdk === 'mode') renderWpop(); return; }
      if (d.pstadd && t.value) { const T = pgTile(PSEL); if (T && pgCan(t.value, T)) { T.ws.push({ w: t.value }); if (t.value === 'countdown') T.ws[T.ws.length - 1].id = 'cd' + Date.now().toString(36); pgSave(); renderPG(); renderWpop(); } return; }
      if (d.pbf) { const v = Number(String(t.value).replace(/[$,\s]/g, '')); if (!(v >= 0)) { ptoast('that isn’t a number'); renderWpop(); return; } const T = pgTile(PSEL); pBudEdit(T && pgW2(T), x => { if (d.pbf === 'start' && (x.left > v || x.left === x.start)) x.left = v; x[d.pbf] = v; }); return; }
      if (d.prace) { Social.setRace(d.prace, t.checked); renderPG(); return; }
      if (d.ppk && t.value) { const k = 'i:' + d.ppk, it = mdData().items.find(x => x.key === d.ppk); mdSet(k, Object.assign({}, mdSt(k), { link: { n: t.value, c: it.code }, r: 1 })); ptoast('linked to ' + t.value); }
    });


    // a stack's list: hold the grip and drag to reorder; the rows slide out of the way and the sheet scrolls near its edges
    $('w-body').addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('#psl .psgrip'); if (!g || WPOP !== 'pstack') return; e.preventDefault();
      const row = g.closest('.pslr'), list = row.parentElement, T = pgTile(PSEL), sc = $('w-body'); if (!T) return;
      const rows = [...list.querySelectorAll('.pslr')], i0 = rows.indexOf(row), h = row.offsetHeight, y0 = e.clientY, s0 = sc.scrollTop; let to = i0, lastY = e.clientY, raf = 0;
      try { g.setPointerCapture(e.pointerId); } catch (x) {} list.classList.add('dragging'); row.classList.add('drag'); haptic();
      const place = () => { const dy = lastY - y0 + sc.scrollTop - s0; to = Math.max(0, Math.min(rows.length - 1, i0 + Math.round(dy / h))); row.style.transform = `translateY(${dy}px)`;
        rows.forEach((r, j) => { if (r !== row) r.style.transform = j > i0 && j <= to ? `translateY(${-h}px)` : j < i0 && j >= to ? `translateY(${h}px)` : ''; }); };
      const edge = () => { const r = sc.getBoundingClientRect(), v = lastY < r.top + 50 ? -7 : lastY > r.bottom - 50 ? 7 : 0; if (v) { sc.scrollTop += v; place(); } raf = requestAnimationFrame(edge); };
      const mv = ev => { ev.preventDefault(); lastY = ev.clientY; place(); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); cancelAnimationFrame(raf); row.style.transform = `translateY(${(to - i0) * h}px)`;
        setTimeout(() => { list.classList.remove('dragging'); rows.forEach(r => { r.style.transform = ''; }); row.classList.remove('drag');
          if (to !== i0) { const cur = pgCur(T), [x] = T.ws.splice(i0, 1); T.ws.splice(to, 0, x); T.at = T.ws.indexOf(cur); pgSave(); renderPG(); } renderWpop(); }, 140); };
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up); raf = requestAnimationFrame(edge); });

    // settings › widgets: a row for each widget on the phone that has settings; it opens the same sheet as tapping the widget in edit mode
    function pWidgetRows() { const L = []; PG.tiles.forEach(t => t.ws.forEach((w, i) => { if (['countdown', 'budget', 'race', 'letters', 'news'].includes(w.w)) L.push({ t, i, w }); }));
      if (!L.length) return '';
      return '<div class="grp">on your dashboard</div><div class="group">' + L.map(x => `<button class="lrow" data-pwopen="${x.t.id}:${x.i}" style="color:var(--text)">${esc(x.w.w === 'countdown' || x.w.w === 'budget' ? pgW(x.w) : PDEF[x.w.w][0])}<span class="push tg">${IC.r}</span></button>`).join('') + '</div>'; }
    $('settings-card').addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pwopen]'); if (!b) return; const [id, i] = b.dataset.pwopen.split(':'); if (!pgTile(id)) return; PSEL = id; PWI = +i; openWpop('pwid'); });

    // stack dots show while you touch the widget area, and fade out a moment after
    (() => { const box = $('pgrid'); if (!box) return; let t = null; const on = () => { box.classList.add('touched'); clearTimeout(t); t = setTimeout(() => box.classList.remove('touched'), 1800); };
      ['pointerdown', 'pointermove', 'touchstart'].forEach(k => box.addEventListener(k, e => { if (k === 'pointermove' && !e.buttons && e.pointerType !== 'touch') return; on(); }, { passive: true })); })();

    // a tap anywhere on a row with one text box types at the end of its value (settings and the widget sheets)
    document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('#settings-card .task.srow, #w-body .task.srow'); if (!r || e.target.closest('input, select, textarea, button, a, label')) return;
      const f = r.querySelectorAll('input.sin:not([type=checkbox]):not([type=range]):not([type=date]), textarea'); if (f.length !== 1) return; const i = f[0]; i.focus(); try { const n = i.value.length; i.setSelectionRange(n, n); } catch (x) {} });

    // the typed amount shows big, growing from the right like the calculator
    document.addEventListener('input', e => { if (e.target.id !== 'pbq') return; const v = e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); if (v !== e.target.value) e.target.value = v; const o = $('pbshow'); if (o) o.innerHTML = '$' + esc(v) + '<i class="pbcaret"></i>'; });   // $| as you type, like a real cursor
