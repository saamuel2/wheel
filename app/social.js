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
        return (s === 'S' ? '' : `<div class="pt-t padwho">${RaceArt.av({ name: f.name, email: f.email, photo: f.photo })}<span>${esc(f.name)}</span></div>`) + `<div class="ppad"><div class="padw" data-with="${esc(f.email)}"></div></div>`; }
      if (k === 'news') { const N = Social.newsData(), on = Social.newsOn(), nm = pNames(); if (!N) return title('campus news') + '<div class="pm">–</div>';
        const it = (N.items || []).filter(x => on.includes(x.src)).slice(0, s === 'B' ? 4 : 1);
        return title('campus news') + (it.length ? `<div class="pnw">${it.map(x => `<div class="pnr${x.img && s === 'B' ? ' im' : ''}">${x.img && s === 'B' ? `<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="x">${esc(x.title)}</div><div class="m">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}${esc(nm[x.src] || x.src)}</div></div>`).join('')}</div>` : '<div class="pm">nothing new</div>'); }
      return '';
    }
    let PLT = { id: '', to: '', text: '', busy: false, err: '' };
    function pSocialSheet(body) {   // the sheet a social widget opens; true when it drew one
      const row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      if (WPOP === 'prace') { $('w-title').textContent = 'weekly race'; const R = pRace() || [];
        body.innerHTML = `<div class="group">${R.map(r => `<div class="task srow prr${r.me ? ' me' : ''}"><span class="n">${pMedal(r.place)}${esc(r.name)}</span><span class="b"><i style="width:${r.pct || 0}%"></i></span><span class="p">${r.pct == null ? '–' : r.pct + '%'}</span></div>`).join('') || row('<span class="tg">no friends yet</span>', '')}</div><div class="foot blurb">friends see only this number. the first to finish the week get the podium.</div><div class="group gap-top"><button class="lrow" data-pfr="1">friends</button></div>`; return true; }
      if (WPOP === 'plet') { const L = pLetters(), l = L.find(x => x.id === PLT.id), friends = ((Social.data() || {}).friends || []).filter(f => f.state === 'ok');
        if (l) { $('w-title').textContent = 'letter from ' + l.name; const th = L.filter(x => x.with === l.with).sort((a, b) => a.at - b.at).slice(-8);
          body.innerHTML = `<div class="pthr">${th.map(x => `<div class="pbub ${x.dir}"><div>${esc(x.text)}</div><div class="tg">${x.dir === 'out' ? 'you' : esc(x.name)} · ${esc(pAgo(x.at))}</div></div>`).join('')}</div>
            <div class="group"><textarea class="sin pltx" id="plt-text" maxlength="500" rows="3" placeholder="write back to ${esc(l.name)}">${esc(PLT.text)}</textarea><button class="lrow" id="plt-send" data-to="${esc(l.with)}" style="color:var(--tint)"${PLT.busy ? ' disabled' : ''}>${PLT.busy ? 'sending…' : 'send'}</button></div>${PLT.err ? `<div class="foot" style="color:var(--red)">${esc(PLT.err)}</div>` : ''}<div class="group gap-top"><button class="lrow" data-plt-back="1">all letters</button></div>`; return true; }
        $('w-title').textContent = 'letters';
        body.innerHTML = (friends.length ? `<div class="group"><div class="task srow"><span>to</span><select class="psel" id="plt-to">${friends.map(f => `<option value="${esc(f.email)}"${PLT.to === f.email ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></div><textarea class="sin pltx" id="plt-text" maxlength="500" rows="3" placeholder="a little note">${esc(PLT.text)}</textarea><button class="lrow" id="plt-send" style="color:var(--tint)"${PLT.busy ? ' disabled' : ''}>${PLT.busy ? 'sending…' : 'send'}</button></div>${PLT.err ? `<div class="foot" style="color:var(--red)">${esc(PLT.err)}</div>` : ''}` : '<div class="foot">add friends in settings › friends to send letters.</div>') +
          (L.length ? '<div class="grp">received and sent</div><div class="group">' + L.slice(0, 20).map(x => `<button class="lrow plrow${x.read ? '' : ' u'}" data-plt="${esc(x.id)}"><span style="flex:1;min-width:0;text-align:left"><b>${x.dir === 'out' ? 'to ' : ''}${esc(x.name)}</b> <span class="tg">${esc(pAgo(x.at))}</span><span class="tg" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.text)}</span></span></button>`).join('') + '</div>' : ''); return true; }
      if (WPOP === 'pnews') { $('w-title').textContent = 'campus news'; const N = Social.newsData() || { items: [], sources: [] }, on = Social.newsOn(), nm = pNames(), ok = Object.fromEntries((N.sources || []).map(x => [x.id, x.ok]));
        const it = (N.items || []).filter(x => on.includes(x.src));
        body.innerHTML = (it.length ? '<div class="group">' + it.slice(0, 25).map(x => `<a class="lrow pnl" href="${esc(x.link)}" target="_blank" rel="noopener">${x.img ? `<img class="pnimg" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span style="flex:1;min-width:0"><span style="display:block;font-weight:600">${esc(x.title)}</span><span class="tg">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}${esc(nm[x.src] || x.src)}${x.at ? ' · ' + esc(pAgo(x.at)) : ''}</span></span></a>`).join('') + '</div>' : '<div class="foot">nothing new from your sources.</div>') +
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
      if (!PSOC) { PSOC = true; Social.on(() => { const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return; renderPG(); if (SPAGE === 'friends') renderSettings(); if (WPOP && /^p(race|let|news)$/.test(WPOP)) renderWpop(); }); Social.start(); }
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); const ws = d.getTime(), we = ws + 7 * 864e5, wk = (appData.assignments || []).filter(a => a.t >= ws && a.t < we); Social.week(wk.filter(a => a.d).length, wk.length); }
    // trackers: swipes, plus swipes… (the same list as the computer)
    const pTrk = () => ((appData && ((appData.profile && appData.profile.trackers) || (appData.account && appData.account.trackers))) || []);
    const pTrkNext = () => { const T = pTrk(), on = new Set(PG.tiles.flatMap(t => t.ws.filter(w => w.w === 'tracker').map(w => w.tid))); return (T.find(x => !on.has(x.id)) || T[0] || {}).id || ''; };
    function pTrkW(w, s) { const T = pTrk(), t = T.find(x => x.id === w.tid) || T[0]; if (!t) return (s === 'B' ? '<div class="pt-t">tracker</div>' : '') + '<div class="pm">add one in settings › widgets</div>';
      const b = `<div class="ptb"><button data-ptrk="${esc(t.id)}" data-d="-1" aria-label="one less">−</button><button data-ptrk="${esc(t.id)}" data-d="1" aria-label="one more">+</button></div>`;
      return `<div class="pt-t">${esc(t.name)}</div><div class="pv">${Math.round(t.left * 100) / 100}</div>${s === 'S' ? '' : `<div class="pm">of ${t.start} left</div>`}${b}`; }
    function pTrkAdd(id, d) { const x = pTrk().find(y => y.id === id); if (!x) return; x.left = Math.max(0, Math.round((x.left + d) * 100) / 100); if (typeof haptic === 'function') haptic(); renderPG();
      post({ token: TOKEN, action: 'tracker_add', id, delta: d }).catch(e => { x.left = Math.max(0, x.left - d); ptoast(String(e.message || e)); renderPG(); }); }
    function pTrkSave(L) { if (appData.profile) appData.profile.trackers = L; else if (appData.account) appData.account.trackers = L; renderSettings(); renderPG(); post({ token: TOKEN, action: 'trackers_set', trackers: L }).catch(e => ptoast(String(e.message || e))); }
    function pTrkPage() { const T = pTrk(); return '<div class="grp">trackers</div><div class="group">' + T.map((t, i) => `<div class="task srow"><input class="sin" data-ptk="${i}" data-f="name" value="${esc(t.name)}" maxlength="30" style="flex:1;text-align:left"><input class="sin" data-ptk="${i}" data-f="start" inputmode="decimal" value="${t.start}" style="width:56px" aria-label="start"><input class="sin" data-ptk="${i}" data-f="left" inputmode="decimal" value="${t.left}" style="width:56px" aria-label="left"><button class="rm" data-ptkrm="${i}" style="color:var(--red)">remove</button></div>`).join('') +
      `<div class="task srow" style="flex-wrap:wrap;gap:8px;height:auto;padding-top:10px;padding-bottom:10px">${[['meal swipes', 150], ['plus swipes', 10], ['dining dollars', 300], ['', 0]].filter(([n]) => !n || !T.some(t => t.name === n)).map(([n, v]) => `<button class="rm" data-ptknew="${n}" data-v="${v}" style="color:var(--tint)">+ ${n || 'your own'}</button>`).join('')}</div></div><div class="foot blurb" style="margin:6px 16px 0">name · start · left. tap − or + on the tracker widget.</div>`; }
    function renderPG() {
      const box = $('pgrid'); if (!box) return; try { pSocialTick(); } catch (x) {}
      pgRotate();
      const un = MD ? { ann: annPosts().filter(p => !mdSt('p:' + p.id).r).length, moodle: mdQueue().length } : {};
      PG.tiles.forEach(t => { const F = Social.friends(), fo = x => F.find(f => f.email === x.with) || F[0], i = t.ws.findIndex(x => x.w === 'letters' && fo(x) && Pad.fresh(fo(x).email)); if (i < 0) return; un.letters = (un.letters || 0) + 1;   // a friend drew something: the stack turns to the pad, once per drawing
        const at = ((Social.data() || {}).pads || {})[fo(t.ws[i]).email].at, k = 'wheel-pad-rot-' + t.id; if (t.ws.length > 1 && localStorage.getItem(k) !== String(at)) { t.at = i; try { localStorage.setItem(k, String(at)); } catch (e) {} } });
      const pos = (x, y, s) => { const [w, h] = PSZ[s]; return `grid-column:${x + 1} / span ${w};grid-row:${y + 1} / span ${h}`; };
      let cells = '';
      if (PEDIT) for (let y = 0; y < PGH; y++) for (let x = 0; x < PGW; x++) if (pgFits(x, y, 'S')) cells += `<button class="pcell" style="${pos(x, y, 'S')}" data-pcx="${x}" data-pcy="${y}" aria-label="add a widget">＋</button>`;
      const tiles = PG.tiles.map(t => { const w = pgCur(t); let inner = ''; try { inner = pwHtml(w, t.s); } catch (e) { console.error(e); inner = '<div class="pm">–</div>'; }
        return `<div class="pt sz-${t.s} w-${w.w}${t.ws.length > 1 ? ' stack' : ''}${PPICK ? (pgCan(PPICK, t) ? ' can' : ' cant') : ''}" data-t="${t.id}" style="${pos(t.x, t.y, t.s)}">${inner}${PEDIT && !PPICK ? '<button class="pminus" aria-label="remove">–</button>' : ''}</div>`; }).join('');
      box.classList.toggle('edit', PEDIT); box.classList.toggle('picking', !!PPICK);
      $('pgbar').hidden = !PEDIT; $('pg-plus').classList.toggle('on', !!PPICK);
      const lc = lcolNode(); if (lc && box.contains(lc)) document.querySelector('.hero').prepend(lc);   // park the wheel while the grid redraws
      const badges = PEDIT ? '' : PG.tiles.map(t => { const n = t.ws.reduce((a, x) => a + (un[x.w] || 0), 0);   // the count for the whole stack, whichever widget is on top
        return n ? `<i class="pbadge" style="${pos(t.x, t.y, t.s)}">${n > 9 ? '9+' : n}</i>` : ''; }).join('');
      box.innerHTML = cells + tiles + badges;
      const slot = box.querySelector('.pw-wheel'); if (slot && lc) slot.appendChild(lc);
      const cw = (box.clientWidth - 10 * (PGW - 1)) / PGW; if (cw > 0) box.style.setProperty('--cell', cw + 'px');
      requestAnimationFrame(fitWx); try { Pad.mount(box); } catch (x) { console.error(x); }
    }
    addEventListener('resize', () => { const box = $('pgrid'); if (box) { const cw = (box.clientWidth - 10 * (PGW - 1)) / PGW; if (cw > 0) box.style.setProperty('--cell', cw + 'px'); } });
    function pgEdit(on) { PEDIT = on; PPICK = null; if (!on && WPOP && WPOP[0] === 'p') closeWpop(); renderPG(); if (on) haptic(); }
    function pgPut(k, s, x, y) { if (!pgFits(x, y, s)) return false; const w = { w: k }; if (k === 'tracker') w.tid = pTrkNext(); if (k === 'countdown') w.id = PG.tiles.some(t => t.ws.some(z => z.id === 'cd0')) ? 'cd' + Date.now().toString(36) : 'cd0';
      PG.tiles.push({ id: pgNewId(), x, y, s, ws: [w], at: 0 }); PPICK = null; pgSave(); renderPG(); return true; }
    function pgTap(t, target) {   // a tap outside edit mode
      const w = pgCur(t);
      if (w.w === 'att') { const c = target && target.closest && target.closest('[data-patt]'); if (!c) { const it = document.querySelector('.nav-item[data-target="view-attendance"]'); if (it) it.click(); return; } const code = c.dataset.patt, a = appData.attendance.find(x => x.code === code), td = toMs(toStr(Date.now()));   // a chip: today's absence, tap again to take it back
        if (a && a.dates.includes(td)) { removeAbs(code, td); renderPG(); showUndo(code + ' absence taken back', false); setTimeout(hideUndo, 1800); return; } quickAbs(code); renderPG(); const n = document.querySelector(`.pt[data-t="${t.id}"] [data-patt="${CSS.escape(code)}"]`); if (n) n.classList.add('attp'); return; }
      if (w.w === 'next') return openUpcoming(); if (w.w === 'completion') return openCompletion();
      if (w.w === 'ann') { const r = target && target.closest && target.closest('[data-pp]'); if (r) { const k = 'p:' + r.dataset.pp; PPOST = k; if (!mdSt(k).r) mdSet(k, { r: 1 }); } else PPOST = null; openWpop('pann');
        if (r) setTimeout(() => { const c = document.querySelector(`#w-body .pcard[data-pp="${CSS.escape(r.dataset.pp)}"]`); if (c) c.scrollIntoView({ block: 'start' }); }, 60); return; } if (w.w === 'moodle') return openWpop('pmd');
      if (w.w === 'countdown' || w.w === 'weather' || w.w === 'budget') { PSEL = t.id; return openWpop('pwid'); }
      if (w.w === 'race') return openWpop('prace'); if (w.w === 'news') return openWpop('pnews');
      if (w.w === 'letters') { PSEL = t.id; return openWpop('pwid'); }
      if (w.w === 'letters-old') { const r = target && target.closest && target.closest('[data-plt]'); PLT = { id: r ? r.dataset.plt : '', to: '', text: '', busy: false, err: '' }; if (r) { const l = pLetters().find(x => x.id === PLT.id); if (l && !l.read) Social.read([l.id]); } return openWpop('plet'); }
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
        const r = el.getBoundingClientRect(); st = { el, id: el.dataset.t, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, mode: null, lp: null, drop: null };
        if (!PEDIT) st.lp = setTimeout(() => { if (st && !st.mode) { st.mode = 'held'; pgEdit(true); } }, 480);
      });
      box.addEventListener('pointermove', e => {
        if (!st) return; const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
        if (!st.mode && Math.hypot(dx, dy) > 9) { clearTimeout(st.lp);
          if (PEDIT && !PPICK) { st.mode = 'drag'; const n = box.querySelector(`.pt[data-t="${st.id}"]`); if (n) { st.el = n; n.classList.add('drag'); } }
          else if (!PEDIT && Math.abs(dx) > Math.abs(dy) * 1.3 && pgTile(st.id) && pgTile(st.id).ws.length > 1) st.mode = 'swipe';
          else { st.mode = 'scroll'; } }
        if (st.mode === 'swipe') { st.el.style.transition = 'none'; st.el.style.transform = `translateX(${dx * .5}px)`; st.el.style.opacity = String(1 - Math.min(Math.abs(dx) / 260, .45)); st.dx = dx; }
        if (st.mode === 'drag') { e.preventDefault(); st.el.style.transform = `translate(${dx}px, ${dy}px)`; clear();
          const t = pgTile(st.id), under = document.elementFromPoint(e.clientX, e.clientY), ot = under && under.closest('.pt'), o = ot && ot.dataset.t !== st.id ? pgTile(ot.dataset.t) : null;
          const wheel = x => x.ws.some(z => z.w === 'wheel');
          if (o && o.s === t.s && !wheel(o) && !wheel(t)) { ot.classList.add('hit'); st.drop = { stack: o.id }; return; }
          const c = cellAt(e.clientX - st.ox + 20, e.clientY - st.oy + 20);
          if (pgFits(c.x, c.y, t.s, t.id)) { st.drop = c; const [w, h] = PSZ[t.s], m = document.createElement('div'); m.id = 'pgdrop'; m.className = 'pgdrop'; m.style.cssText = `grid-column:${c.x + 1} / span ${w};grid-row:${c.y + 1} / span ${h}`; box.appendChild(m); } else st.drop = null; }
      }, { passive: false });
      const end = e => {
        if (!st) return; const s = st; st = null; clearTimeout(s.lp); clear();
        const t = pgTile(s.id); if (!t) return;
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
        if (PPICK) { if (pgCan(PPICK, t)) { const w = { w: PPICK }; if (PPICK === 'tracker') w.tid = pTrkNext(); if (PPICK === 'countdown') w.id = 'cd' + Date.now().toString(36); t.ws.push(w); t.at = t.ws.length - 1; PPICK = null; pgSave(); renderPG(); ptoast('added to the stack'); } else ptoast('it can’t go in that stack'); return; }
        if (PEDIT) { PSEL = t.id; openWpop('pwid'); return; }
        const tb = target && target.closest && target.closest('[data-ptrk]'); if (tb) { pTrkAdd(tb.dataset.ptrk, +tb.dataset.d); return; }   // − / + on a tracker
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

    // ———— the bottom sheets for the grid: a widget's settings, add pickers, announcements, moodle ————
    function pgWpop() {   // true when it drew the sheet
      const body = $('w-body'), row = (k, inner) => `<div class="task srow"><span>${k}</span>${inner}</div>`;
      if (WPOP === 'pwid') { const t = pgTile(PSEL); if (!t) { body.innerHTML = ''; return true; } const w = pgCur(t), sizes = pgSizes(t);
        $('w-title').textContent = pgW(w);
        let h = `<div class="group">${row('size', `<span class="pseg">${sizes.map(s => `<button data-psize="${s}" class="${t.s === s ? 'on' : ''}"${t.s !== s && !pgFits(t.x, t.y, s, t.id) ? ' disabled' : ''}>${PSZN[s]}</button>`).join('')}</span>`)}</div>`;
        if (t.ws.length > 1) h += '<div class="grp">stack</div><div class="group">' + t.ws.map((x, i) => row(`<span${x === w ? ' style="font-weight:700"' : ''}>${esc(pgW(x))}</span>`, `<span class="pseg"><button data-pup="${i}"${i ? '' : ' disabled'}>↑</button><button data-pdn="${i}"${i < t.ws.length - 1 ? '' : ' disabled'}>↓</button><button data-pout="${i}">pull out</button></span>`)).join('') + '</div>';
        if (w.w === 'countdown') { const c = cdOf(w), a = `data-pcd="${esc(w.id || 'cd0')}"`, opt = (v, l) => `<option value="${v}"${c.mode === v ? ' selected' : ''}>${l}</option>`;
          h += '<div class="grp">countdown</div><div class="group">' + row('show', `<select class="sel" data-pcdk="mode" ${a}>${opt('ldoc', 'last day of classes')}${opt('exam', 'next exam')}${opt('custom', 'custom day')}</select>`) +
            (c.mode === 'ldoc' ? row('date', `<input class="sin" type="date" data-pcdk="ldoc" ${a} value="${esc(c.ldoc || '')}">`) : '') +
            (c.mode === 'custom' ? row('title', `<input class="sin" type="text" data-pcdk="title" ${a} maxlength="40" value="${esc(c.title || '')}">`) + row('date', `<input class="sin" type="date" data-pcdk="date" ${a} value="${esc(c.date || '')}">`) : '') + '</div>'; }
        if (w.w === 'next' && calList().length > 1) h += '<div class="group"><button class="lrow" data-pgo="cal">calendars</button></div>';
        if (w.w === 'letters') { const F = Social.friends(), cur = F.find(x => x.email === w.with) || F[0]; h += '<div class="grp">letters</div><div class="group">' + (F.length ? row('shared with', `<select class="sel" data-ppadw="1">${F.map(f => `<option value="${esc(f.email)}"${cur && cur.email === f.email ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`) : row('no friends yet', '')) + '</div>'; }
        if (w.w === 'race') h += '<div class="grp">look</div><div class="group">' + row('style', `<span class="pseg">${RaceArt.styles.map(([v, l]) => `<button data-prst="${v}" class="${(w.rstyle || 'track') === v ? 'on' : ''}">${l}</button>`).join('')}</span>`) + '</div>';
        if (w.w === 'tracker' && pTrk().length > 1) h += '<div class="grp">shows</div><div class="group">' + row('tracker', `<select class="sel" data-ptkw="1">${pTrk().map(x => `<option value="${esc(x.id)}"${x.id === w.tid ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`) + '</div>';
        h += `<div class="group"><button class="lrow delrow" data-prm="1">remove ${t.ws.length > 1 ? esc(pgW(w)) : 'widget'}</button></div>`;
        body.innerHTML = h; return true; }
      if (WPOP === 'pcell' || WPOP === 'pplus') { $('w-title').textContent = 'add a widget';
        const ks = PORDER.filter(k => k === 'countdown' || k === 'tracker' || !pgHas(k));
        body.innerHTML = '<div class="group">' + (ks.map(k => { if (WPOP === 'pplus') return `<button class="lrow" data-ppick="${k}">${esc(PDEF[k][0])}<span class="tg">${PDEF[k][1].split('').map(s => PSZN[s]).join(', ')}</span></button>`;
          const ok = PDEF[k][1].split('').filter(s => pgFits(PADD.x, PADD.y, s)); return ok.length ? row(esc(PDEF[k][0]), `<span class="pseg">${ok.map(s => `<button data-pput="${k}" data-ps="${s}">${PSZN[s]}</button>`).join('')}</span>`) : ''; }).join('') || row('<span class="tg">nothing fits here</span>', '')) + '</div>';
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
      if (d.pout && t) { const spot = pgFree(t.s); if (!spot) { ptoast('no room for it on the grid'); return; } const [w] = t.ws.splice(+d.pout, 1); t.at = Math.min(t.at || 0, t.ws.length - 1); PG.tiles.push({ id: pgNewId(), x: spot.x, y: spot.y, s: t.s, ws: [w], at: 0 }); pgSave(); renderPG(); renderWpop(); return; }
      if (d.prm && t) { pgRemove(t); closeWpop(); return; }
      if (d.pgo === 'cal') { WPOP = 'cal'; renderWpop(); return; }
      if (d.ppick) { PPICK = d.ppick; closeWpop(); renderPG(); ptoast('tap a stack or an empty spot for it'); return; }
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
      if (d.ppk && t.value) { const k = 'i:' + d.ppk, it = mdData().items.find(x => x.key === d.ppk); mdSet(k, Object.assign({}, mdSt(k), { link: { n: t.value, c: it.code }, r: 1 })); ptoast('linked to ' + t.value); }
    });

