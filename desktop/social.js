'use strict';
// ===================== friends, the weekly race, letters, campus news (shared.js Social; backend Social.gs) =====================
// the race shows each friend's completion for this week and nothing else; letters are short notes between friends; news is headlines from campus papers
const RACE_EMPTY = 'add friends in settings › friends, and race them to finish the week.';
function raceRows() { const S = Social.data(), off = Social.raceOff(); if (!S || !S.race) return null;
  return S.race.filter(r => r.me || !off.includes(r.email)).sort((a, b) => (a.place || 99) - (b.place || 99) || (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct) || (a.me ? -1 : 1)); }
const MEDAL = p => p ? `<span class="rcmed m${Math.min(p, 4)}" title="${['', 'first', 'second', 'third'][p] || p + 'th'} to finish">${p}</span>` : '';
function raceHtml(s, w) { const R = raceRows(), st = (w && w.rstyle) || 'track';
  if (!Social.ready()) return `<div class="card rcw2"><div class="ct">weekly race</div><div class="muted">sign in to race your friends.</div></div>`;
  if (!R) return `<div class="card rcw2"><div class="ct">weekly race</div><div class="muted">–</div></div>`;
  if (R.length < 2) return `<div class="card rcw2${s === 'S' ? ' wsm' : ''}"><div class="ct">weekly race</div><button class="btn sm" data-act="friends-go" style="margin-top:6px">add friends</button></div>`;
  return `<div class="card rcw2 rcart sz${s}${s === 'S' ? ' wsm' : ''}">${s === 'S' ? '' : '<div class="ct">weekly race</div>'}${RaceArt.html(R, st, s)}</div>`; }
// letters: one sketchpad shared with one friend (shared.js Pad). which friend is this widget's setting
const padFriend = w => { const F = Social.friends(); return F.find(f => f.email === (w && w.with)) || F[0] || null; };
function padHtml(s, w) { const head = t => s === 'S' ? '' : `<div class="ct padwho">${t}</div>`;
  if (!Social.ready()) return `<div class="card ltw">${head('letters')}<div class="muted">sign in to share a sketchpad with a friend.</div></div>`;
  const f = padFriend(w); if (!f) return `<div class="card ltw${s === 'S' ? ' wsm' : ''}">${head('letters')}<button class="btn sm" data-act="friends-go" style="margin-top:6px">add friends</button></div>`;
  return `<div class="card ltw padcard${s === 'S' ? ' wsm' : ''}">${head(`${RaceArt.av ? RaceArt.av({ name: f.name, email: f.email, photo: f.photo }) : ''}<span>${esc(f.name)}</span>`)}<div class="padw" data-with="${esc(f.email)}" data-mode="mini"></div></div>`; }
function lettersList() { const S = Social.data(); return (S && S.letters) || []; }
function newsHtml2(s) { const N = Social.newsData(), on = Social.newsOn(), names = Object.fromEntries(Social.sources().map(x => [x[0], x[1]])), head = `<div class="ct">campus news</div>`;
  if (!N) return `<div class="card nww">${head}<div class="muted">–</div></div>`;
  const it = (N.items || []).filter(x => on.includes(x.src)).slice(0, s === 'M' ? 2 : 6);
  if (!it.length) return `<div class="card nww">${head}<div class="muted rcempty">${on.length ? 'nothing new from your sources this week.' : 'choose sources in this widget’s settings.'}</div></div>`;
  return `<div class="card nww${s === 'M' ? ' nwm1' : ''}">${head}<div class="nwl">${it.map(x => `<a class="nwi${x.img ? ' hasimg' : ''}" href="${esc(x.link)}" target="_blank" rel="noopener" data-act="news-open" data-link="${esc(x.link)}">${x.img ? `<img class="nwimg" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="nwt">${esc(x.title)}</span><span class="nwm">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}<b>${esc(names[x.src] || x.src)}</b>${x.at ? ' · ' + esc(ago(x.at)) : ''}</span></a>`).join('')}</div></div>`; }
function newsDrawer(link) {   // an article in the drawer, the way an announcement opens; the full page is one tap away
  const N = Social.newsData(), x = N && (N.items || []).find(y => y.link === link), dr = $('drawer'); if (!x || !dr) return false;
  const names = Object.fromEntries(Social.sources().map(y => [y[0], y[1]])), ext = `<a class="mdlink" href="${esc(x.link)}" target="_blank" rel="noopener">${IC.ext}<span>open in a new tab</span></a>`;
  dr.dataset.md = ''; dr.innerHTML = `<div class="dhd"><h2>${esc(x.title)}</h2><button class="iconbtn x" data-act="close" aria-label="close">${IC.x}</button></div>
    <div class="mdd"><div class="mh"><b>${esc(names[x.src] || x.src)}</b>${x.author ? `<span>${esc(x.author.toLowerCase())}</span>` : ''}${x.at ? `<span>${esc(ago(x.at))}</span>` : ''}<span class="grow"></span><a class="link" href="${esc(x.link)}" target="_blank" rel="noopener">open in a new tab ${IC.ext}</a></div>
    ${x.img ? `<img class="nwdimg" src="${esc(x.img)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="mdmsg" id="nwtext">${NWTXT[x.link] ? NWTXT[x.link].map(p => `<p>${esc(p)}</p>`).join('') : String(x.body || '').split('\n').filter(Boolean).slice(0, 2).map(p => `<p>${esc(p)}</p>`).join('') + '<p class="muted">loading the article…</p>'}</div>${ext}</div>`;
  $('scrim').classList.add('on'); dr.classList.add('on'); dr.scrollTop = 0;
  if (!NWTXT[x.link]) Social.newsText(x.link).then(j => { const ps = j && j.ok && j.paras && j.paras.length ? j.paras : String(x.body || '').split('\n').filter(Boolean); NWTXT[x.link] = ps; const box = $('nwtext'); if (box && dr.classList.contains('on')) box.innerHTML = ps.length ? ps.map(p => `<p>${esc(p)}</p>`).join('') : '<p class="muted">this site only shares the headline.</p>'; })
    .catch(() => { const box = $('nwtext'); if (box) box.innerHTML = String(x.body || '').split('\n').filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('') || '<p class="muted">couldn’t load the article.</p>'; });
  return true; }
const NWTXT = {};
function newsSettings() { const on = Social.newsOn(), N = Social.newsData(), st = Object.fromEntries(((N && N.sources) || []).map(x => [x.id, x.ok]));
  return Social.sources().map(([id, name, sc]) => `<div class="row"><span class="grow nwsrc">${esc(name)}<span class="muted" style="font-size:var(--fs-sub)">${sc === 'unc' ? 'unc' : 'nc state'}${st[id] === false ? ' · can’t be reached right now' : ''}</span></span><label class="sw"><input type="checkbox" data-nws="${id}"${on.includes(id) ? ' checked' : ''}><i></i></label></div>`).join(''); }
// settings › friends
let FRQ = { busy: false, err: '', msg: '' };
function friendsHtml(grp, rw) { const S = Social.data(), F = (S && S.friends) || [], off = Social.raceOff(), sc = e => { const f = F.find(x => x.email === e); return f && f.school === 'unc' ? 'unc' : 'nc state'; };
  if (!Social.ready()) return rw('1fr', grp('friends', '<div class="row"><span class="muted">sign in with google to add friends. (settings › account)</span></div>'));
  if (S && S.err === 'signin' && !(S.friends || []).length) return rw('1fr', grp('friends', `<div class="row"><span class="grow">${KEY ? 'friends find you by your google email. connect it once and this page fills in.' : 'google needs you to sign in again.'}</span><button class="btn sm tint" data-act="gsignin">${KEY ? 'use my google account' : 'reconnect google'}</button></div>`));
  const add = grp('add a friend', `<div class="row"><input class="grow txt" id="fr-email" type="email" placeholder="their email, at either school" autocomplete="off" spellcheck="false"><button class="btn tint" data-act="fr-add"${FRQ.busy ? ' disabled' : ''}>send request</button></div>${FRQ.err ? `<div class="loaderr">${esc(FRQ.err)}</div>` : FRQ.msg ? `<div class="row"><span class="muted">${esc(FRQ.msg)}</span></div>` : ''}<div class="row"><span class="blurb muted">they’ll see your request next time they open the app. friends see your weekly completion % in their race, and can send you letters. nothing else.</span></div>`);
  const ins = F.filter(f => f.state === 'in'), outs = F.filter(f => f.state === 'out'), ok = F.filter(f => f.state === 'ok');
  const who = f => `<span class="fav frav">${f.photo ? `<img src="${esc(f.photo)}" alt="" referrerpolicy="no-referrer">` : `<b style="background:${colorFor(f.email)}">${esc(((f.name || f.email || '?')[0] || '?').toUpperCase())}</b>`}</span><span class="frn"><b>${esc(f.name)}</b><span class="muted">${esc(f.email)} · ${sc(f.email)}</span></span>`;
  let h = (ins.length ? grp('asking to be friends', ins.map(f => `<div class="row">${who(f)}<span class="grow"></span><button class="btn sm tint" data-act="fr-ok" data-e="${esc(f.email)}">accept</button><button class="btn sm" data-act="fr-rm" data-e="${esc(f.email)}">decline</button></div>`).join('')) : '') +
    grp('friends', ok.length ? ok.map(f => `<div class="row">${who(f)}<span class="grow"></span><span class="muted" style="font-size:var(--fs-sub)">in your race</span><label class="sw"><input type="checkbox" data-race="${esc(f.email)}"${off.includes(f.email) ? '' : ' checked'}><i></i></label><button class="btn sm${FRQ.del === f.email ? ' danger' : ''}" data-act="fr-rm" data-e="${esc(f.email)}" data-ask="1">${FRQ.del === f.email ? 'remove?' : 'remove'}</button></div>`).join('') : '<div class="row"><span class="muted">no friends yet.</span></div>') +
    (outs.length ? grp('waiting on them', outs.map(f => `<div class="row">${who(f)}<span class="grow"></span><button class="btn sm" data-act="fr-rm" data-e="${esc(f.email)}">cancel</button></div>`).join('')) : '');
  return rw('minmax(0,1fr) minmax(0,1fr)', add, '') + h; }
function socialAct(t, a) {
  if (a === 'friends-go') { SSEC = 'friends'; go('settings'); renderAll(); return true; }
  if (a === 'fr-add') { const i = $('fr-email'), e = i && i.value.trim(); if (!e) return true; FRQ = { busy: true }; renderAll();
    Social.add(e).then(j => { FRQ = { msg: j.state === 'ok' ? 'you’re friends now.' : 'request sent to ' + e + '.' }; }).catch(x => { FRQ = { err: String(x.message || x) }; }).finally(() => renderAll()); return true; }
  if (a === 'fr-ok') { Social.accept(t.dataset.e).catch(x => toast(String(x.message || x))).finally(renderAll); return true; }
  if (a === 'fr-rm') { const e = t.dataset.e; if (t.dataset.ask && FRQ.del !== e) { FRQ.del = e; renderAll(); return true; } FRQ.del = ''; Social.remove(e).catch(x => toast(String(x.message || x))).finally(renderAll); return true; }
  return false; }
// started once there's someone signed in (or the demo); the only thing it sends about you is this week's completion %
let SOC_ON = false;
function socialTick() { if (!data || !(authed() || DEMO)) return;
  if (!SOC_ON) { SOC_ON = true; Social.on(() => { const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae.closest('#main')) return; if (VIEW === 'dash' || (VIEW === 'settings' && SSEC === 'friends')) renderAll(); }); Social.start(); }
  const ws = weekStart(Date.now()), we = addDays(ws, 7), wk = (data.assignments || []).filter(a => a.t >= ws && a.t < we && !blankCls(a.c)); Social.week(wk.filter(a => a.d).length, wk.length); }
// ---------- budgets: dollars or swipes for the semester. Spread evenly over its weeks (the pace), with − / + to keep what's left (sam's in his Profile tab, a friend's in their Drive file) ----------
const MULTI = k => k === 'countdown' || k === 'budget';
const trkList = () => ((data && ((data.profile && data.profile.trackers) || (data.account && data.account.trackers))) || []);
const trkNext = () => { const T = trkList(), on = new Set(GRID.tiles.flatMap(t => t.ws.filter(w => w.w === 'budget').map(w => w.tid))); return (T.find(x => !on.has(x.id)) || T[0] || {}).id || ''; };
const trkFmt = n => String(Math.round(n * 100) / 100);
const budUSD = t => t.unit === '$', budAmt = (t, n, short) => budUSD(t) ? '$' + (Math.round(n) === n || short ? Math.round(n) : n.toFixed(2)) : Math.round(n) + (short ? '' : ' swipe' + (Math.round(n) === 1 ? '' : 's'));
function budPace(t) {   // what should be left by the end of this week: the semester amount spread evenly over the semester's weeks
  const now0 = today(), tm = termList().find(x => x.start && (x.exams || x.ldoc) && fromYmd(x.start) <= now0 && now0 <= fromYmd(x.exams || x.ldoc)), st = tm && tm.start ? fromYmd(tm.start) : NaN, en = tm && (tm.exams || tm.ldoc) ? fromYmd(tm.exams || tm.ldoc) : NaN; if (isNaN(st) || isNaN(en) || en <= st) return null;
  const w0 = weekStart(st), N = Math.max(1, Math.ceil((addDays(weekStart(en), 7) - w0) / (7 * 864e5))), k = Math.floor((weekStart(Date.now()) - w0) / (7 * 864e5)) + 1, per = t.start / N;
  return { left: Math.max(0, Math.min(t.start, t.start - per * Math.max(0, Math.min(N, k)))), per, by: Math.min(en, addDays(weekStart(Date.now()), 6)), over: k > N, before: k < 1 };
}
const budOf = w => { const T = trkList(); let t = T.find(x => x.id === w.tid); if (!t && !w.tid) { const id = trkNext(), used = GRID.tiles.some(g => g.ws.some(z => z !== w && z.w === 'budget' && z.tid === id)); t = !used && T.find(x => x.id === id); if (t) { w.tid = t.id; gsave(); } } return t || null; };   // each budget widget has its own; an older widget adopts one nobody else uses
function budgetW(w, s) { const t = budOf(w);
  if (!t || !t.start) return `<div class="card trkw${s === 'S' ? ' wsm' : ''}"><div class="ct">budget</div><div class="emptyw"><button class="link" data-act="bud-setup" data-wt="${esc(gTileOf(w))}" data-wi="${gIdxOf(w)}">set it up</button></div></div>`;
  const P = budPace(t), paceOnly = w.show === 'pace', main = paceOnly ? (P ? P.left : t.start) : t.left, id = esc(t.id);
  const btn = paceOnly ? '' : `<span class="trkb"><button class="trkx" data-act="bud-step" data-id="${id}" data-d="-1" aria-label="${budUSD(t) ? 'spent some' : 'one less'}">−</button><button class="trkx" data-act="bud-step" data-id="${id}" data-d="1" aria-label="${budUSD(t) ? 'added some' : 'one more'}">+</button></span>`;
  const big = `<span class="big">${budUSD(t) ? '$' + cnt('bud' + t.id + (paceOnly ? 'p' : ''), main, Math.round(main) !== main ? 2 : 0) : Math.round(main)}</span>`;   // swipes just change; dollars roll
  const f = t.start ? Math.max(0, Math.min(1, t.left / t.start)) : 0, pf = P && t.start ? P.left / t.start : null, diff = P ? t.left - P.left : 0, unit = budUSD(t) ? '' : ' swipes';
  const nx = !P && termList().filter(x => x.start && fromYmd(x.start) > today()).sort((a, b) => fromYmd(a.start) - fromYmd(b.start))[0];
  const line = paceOnly ? (P ? `should be left ${byDay(P.by, dayLabel)}` : nx ? `from ${byDay(fromYmd(nx.start), dayLabel)}` : 'for the semester') : P ? `should have ${budAmt(t, P.left, true)}${unit}` : (budUSD(t) ? 'left' : 'swipes left');   // between semesters: just what's left
  if (s === 'S') return `<div class="card wsm trkw" data-act="${budUSD(t) ? 'bud-type' : ''}" data-id="${id}"><div class="ct">budget</div>${big}<div class="muted one">${paceOnly ? (P ? 'should be left' : 'for the semester') : budUSD(t) ? 'left' : 'swipes left'}</div>${btn}</div>`;
  const bar = paceOnly ? '' : `<div class="trkbar"><i style="width:${(f * 100).toFixed(1)}%"></i>${pf != null ? `<b class="trkpace" style="left:${(pf * 100).toFixed(1)}%" title="where you should be"></b>` : ''}</div>`;
  if (s === 'B') return `<div class="card trkw trkbig"><div class="ct">budget</div><div class="trkn">${big}</div><div class="muted one trkln">${line}${!paceOnly && P ? ' · should be ' + budAmt(t, P.left, true) : ''}</div>${P ? `<div class="muted">${budAmt(t, P.per, true)}${unit} a week · ${budAmt(t, t.start, true)}${unit} for the semester</div>` : ''}${bar}${btn}</div>`;
  return `<div class="card trkw trkmed"><div class="ct">budget</div><div class="trkn">${big}${btn}</div><div class="muted one trkln">${line}</div>${bar}</div>`; }
const gTileOf = w => (GRID.tiles.find(g => g.ws.includes(w)) || {}).id || '', gIdxOf = w => { const g = GRID.tiles.find(x => x.ws.includes(w)); return g ? g.ws.indexOf(w) : 0; };
// the popup that − / + opens for a dollar budget: how much did you spend (or add)?
let BUDQ = null;
function budQBody() { const t = BUDQ && trkList().find(x => x.id === BUDQ.id); if (!t) return '';   // − : $3 / $5 / $10, + : $10 / $20 / $50, then your last three typed amounts; or type one
  if (!BUDQ.type) { const k = BUDQ.d > 0 ? 'added' : 'spent', R = BudRecent.get(k), box = n => `<button class="btn" data-act="bud-q1" data-v="${n}">$${n}</button>`;
    return `<div class="budqk">${BudRecent.quick(k).map(box).join('')}${[0, 1, 2].map(i => R[i] != null ? box(R[i]) : '<button class="btn" disabled>–</button>').join('')}</div><div class="row"><span class="muted">$${trkFmt(t.left)} left</span><button class="link" data-act="bud-own">type your own</button></div>`; }
  return `<div class="row"><span>${BUDQ.fixed ? (BUDQ.d < 0 ? 'spent' : 'added') : 'amount'}</span><span class="budin">$<input class="txt" id="budq" inputmode="decimal" placeholder="0" style="max-width:110px;text-align:right" aria-label="amount" autofocus></span></div><div class="row"><span class="muted">$${trkFmt(t.left)} left</span><span>${BUDQ.fixed && BUDQ.d > 0 ? '' : '<button class="btn sm" data-act="bud-apply" data-d="-1">spent</button> '}${BUDQ.fixed && BUDQ.d < 0 ? '' : '<button class="btn sm tint" data-act="bud-apply" data-d="1">added</button>'}</span></div>`; }
function budStep(id, delta, quiet) { const x = trkList().find(y => y.id === id); if (!x || !delta) return; const was = x.left; x.left = Math.max(0, Math.round((x.left + delta) * 100) / 100); renderAll();
  if (!quiet) toast(delta < 0 ? (budUSD(x) ? 'spent $' + trkFmt(-delta) : 'one swipe used') : (budUSD(x) ? 'added $' + trkFmt(delta) : 'one swipe back'), () => budStep(id, -delta, true));
  post({ action: 'tracker_add', id, delta }).catch(e => { x.left = was; toast(String(e.message || e)); renderAll(); }); }
// a budget's settings (the same in its popup and in settings › widgets): dollars or swipes, the semester amount, what's left, what it shows
function budSettings(w) { const t = budOf(w) || { unit: '$', start: 0, left: 0 }, pace = w.show === 'pace', cur = budUSD(t) ? '$' : '';
  return `<div class="row"><span>counts</span><span class="seg">${[['$', 'dollars'], ['n', 'swipes']].map(([v, l]) => `<button class="${(t.unit === '$') === (v === '$') ? 'on' : ''}" data-act="bud-unit" data-v="${v}">${l}</button>`).join('')}</span></div>` +
    `<div class="row"><span>for the semester</span><span class="budin">${cur}<input class="txt" data-budf="start" inputmode="decimal" value="${t.start ? trkFmt(t.start) : ''}" placeholder="0" style="max-width:90px" aria-label="amount for the semester"></span></div>` +
    (pace ? '' : `<div class="row"><span>left now</span><span class="budin">${cur}<input class="txt" data-budf="left" inputmode="decimal" value="${trkFmt(t.left)}" style="max-width:90px" aria-label="amount left"></span></div>`) +
    `<div class="row"><span>show</span><span class="seg">${[['', 'left + pace'], ['pace', 'pace only']].map(([v, l]) => `<button class="${(w.show || '') === v ? 'on' : ''}" data-act="bud-show" data-v="${v}">${l}</button>`).join('')}</span></div>`; }
function budEdit(w, f) {   // change one field of this widget's budget, making the budget the first time
  if (!w) return; const L = trkList().map(x => Object.assign({}, x)); let x = L.find(y => y.id === budOf(w)?.id);
  if (!x) { x = { id: Math.random().toString(36).slice(2, 10), name: 'budget', unit: '$', start: 0, left: 0 }; L.push(x); w.tid = x.id; gsave(); }
  f(x); trkSave(L); }
function trkSave(list) { const keep = trkList().slice(); if (data.profile) data.profile.trackers = list; else if (data.account) data.account.trackers = list; renderAll();
  return post({ action: 'trackers_set', trackers: list }).then(j => { if (j && j.trackers && data.profile) data.profile.trackers = j.trackers; renderAll(); }).catch(e => { if (data.profile) data.profile.trackers = keep; toast(String(e.message || e)); renderAll(); }); }

// letters, big: the widget's expand button opens the whole pad in a window over the page (name and every tool on top)
Pad.onExpand = em => { let o = $('padbig'); if (o) o.remove(); o = document.createElement('div'); o.id = 'padbig'; o.className = 'padbig-scrim';
  o.innerHTML = `<div class="padbig" role="dialog" aria-label="letters"><button class="iconbtn x padbig-x" aria-label="close">${IC.x}</button><div class="padw" data-with="${esc(em)}" data-key="big-${esc(em)}" data-mode="full"></div></div>`;
  document.body.appendChild(o); requestAnimationFrame(() => o.classList.add('on')); Pad.mount(o);
  const close = () => { o.classList.remove('on'); setTimeout(() => o.remove(), 200); removeEventListener('keydown', esc1); }, esc1 = e => { if (e.key === 'Escape') close(); };
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('.padbig-x')) close(); }); addEventListener('keydown', esc1); };
