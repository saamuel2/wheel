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
  return `<div class="card ltw padcard${s === 'S' ? ' wsm' : ''}">${head(`${RaceArt.av ? RaceArt.av({ name: f.name, email: f.email, photo: f.photo }) : ''}<span>${esc(f.name)}</span>`)}<div class="padw" data-with="${esc(f.email)}"></div></div>`; }
function lettersList() { const S = Social.data(); return (S && S.letters) || []; }
function lettersHtml(s) { const L = lettersList(), head = `<div class="ct ltct"><span>letters</span>${Social.ready() ? `<button class="btn sm" data-act="lt-write">write</button>` : ''}</div>`;
  if (!Social.ready()) return `<div class="card ltw">${head}<div class="muted">sign in to send letters to friends.</div></div>`;
  const ins = L.filter(l => l.dir === 'in'), seen = Social.seen(), fresh = seen ? ins.filter(l => !seen.includes(l.id)).map(l => l.id) : [];
  if (!seen || fresh.length) setTimeout(() => Social.setSeen(ins.map(l => l.id)), 1600);   // a new letter flies in once
  if (!L.length) return `<div class="card ltw">${head}<div class="muted rcempty">${(Social.data() && (Social.data().friends || []).some(f => f.state === 'ok')) ? 'no letters yet. write one to a friend.' : 'letters from friends land here. add friends in settings › friends.'}</div></div>`;
  return `<div class="card ltw">${head}<div class="ltl">${L.slice(0, s === 'M' ? 1 : 4).map(l => `<button class="ltc${l.read ? '' : ' unread'}${fresh.includes(l.id) ? ' fly' : ''}${l.dir === 'out' ? ' out' : ''}" data-act="lt-open" data-id="${esc(l.id)}"><span class="ltenv">${LT_ENV}</span><span class="ltb"><span class="ltm"><b>${l.dir === 'out' ? 'you → ' + esc(l.name) : esc(l.name)}</b><span>${esc(ago(l.at))}</span></span><span class="ltt">${esc(l.text)}</span></span></button>`).join('')}</div></div>`; }
const LT_ENV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.2L20.5 7"/></svg>';
const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 24 * 60 ? Math.round(m / 60) + ' hr ago' : dayLabel(D0(t)); };
function newsHtml2(s) { const N = Social.newsData(), on = Social.newsOn(), names = Object.fromEntries(Social.sources().map(x => [x[0], x[1]])), head = `<div class="ct">campus news</div>`;
  if (!N) return `<div class="card nww">${head}<div class="muted">–</div></div>`;
  const it = (N.items || []).filter(x => on.includes(x.src)).slice(0, s === 'M' ? 2 : 6);
  if (!it.length) return `<div class="card nww">${head}<div class="muted rcempty">${on.length ? 'nothing new from your sources this week.' : 'choose sources in this widget’s settings.'}</div></div>`;
  return `<div class="card nww${s === 'M' ? ' nwm1' : ''}">${head}<div class="nwl">${it.map(x => `<a class="nwi${x.img ? ' hasimg' : ''}" href="${esc(x.link)}" target="_blank" rel="noopener">${x.img ? `<img class="nwimg" src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="nwt">${esc(x.title)}</span><span class="nwm">${x.author ? esc(x.author.toLowerCase()) + ' · ' : ''}<b>${esc(names[x.src] || x.src)}</b>${x.at ? ' · ' + esc(ago(x.at)) : ''}</span></a>`).join('')}</div></div>`; }
function newsSettings() { const on = Social.newsOn(), N = Social.newsData(), st = Object.fromEntries(((N && N.sources) || []).map(x => [x.id, x.ok]));
  return Social.sources().map(([id, name, sc]) => `<div class="row"><span class="grow">${esc(name)} <span class="muted" style="font-size:var(--fs-sub)">${sc === 'unc' ? 'unc' : 'nc state'}${st[id] === false ? ' · can’t be reached right now' : ''}</span></span><label class="sw"><input type="checkbox" data-nws="${id}"${on.includes(id) ? ' checked' : ''}><i></i></label></div>`).join(''); }
// settings › friends
let FRQ = { busy: false, err: '', msg: '' };
function friendsHtml(grp, rw) { const S = Social.data(), F = (S && S.friends) || [], off = Social.raceOff(), sc = e => { const f = F.find(x => x.email === e); return f && f.school === 'unc' ? 'unc' : 'nc state'; };
  if (!Social.ready()) return rw('1fr', grp('friends', '<div class="row"><span class="muted">sign in with google to add friends. (settings › account)</span></div>'));
  if (S && S.err === 'signin' && !(S.friends || []).length) return rw('1fr', grp('friends', `<div class="row"><span class="grow">${KEY ? 'friends find you by your google email. connect it once and this page fills in.' : 'google needs you to sign in again.'}</span><button class="btn sm tint" data-act="gsignin">${KEY ? 'use my google account' : 'reconnect google'}</button></div>`));
  const add = grp('add a friend', `<div class="row"><input class="grow txt" id="fr-email" type="email" placeholder="their email, at either school" autocomplete="off" spellcheck="false"><button class="btn tint" data-act="fr-add"${FRQ.busy ? ' disabled' : ''}>send request</button></div>${FRQ.err ? `<div class="loaderr">${esc(FRQ.err)}</div>` : FRQ.msg ? `<div class="row"><span class="muted">${esc(FRQ.msg)}</span></div>` : ''}<div class="row"><span class="blurb muted">they’ll see your request next time they open the app. friends see your weekly completion % in their race, and can send you letters. nothing else.</span></div>`);
  const ins = F.filter(f => f.state === 'in'), outs = F.filter(f => f.state === 'out'), ok = F.filter(f => f.state === 'ok');
  const who = f => `<span class="frn"><b>${esc(f.name)}</b><span class="muted">${esc(f.email)} · ${sc(f.email)}</span></span>`;
  let h = (ins.length ? grp('asking to be friends', ins.map(f => `<div class="row">${who(f)}<span class="grow"></span><button class="btn sm tint" data-act="fr-ok" data-e="${esc(f.email)}">accept</button><button class="btn sm" data-act="fr-rm" data-e="${esc(f.email)}">decline</button></div>`).join('')) : '') +
    grp('friends', ok.length ? ok.map(f => `<div class="row">${who(f)}<span class="grow"></span><span class="muted" style="font-size:var(--fs-sub)">in your race</span><label class="sw"><input type="checkbox" data-race="${esc(f.email)}"${off.includes(f.email) ? '' : ' checked'}><i></i></label><button class="btn sm" data-act="lt-write" data-to="${esc(f.email)}">write</button><button class="btn sm${FRQ.del === f.email ? ' danger' : ''}" data-act="fr-rm" data-e="${esc(f.email)}" data-ask="1">${FRQ.del === f.email ? 'remove?' : 'remove'}</button></div>`).join('') : '<div class="row"><span class="muted">no friends yet.</span></div>') +
    (outs.length ? grp('waiting on them', outs.map(f => `<div class="row">${who(f)}<span class="grow"></span><button class="btn sm" data-act="fr-rm" data-e="${esc(f.email)}">cancel</button></div>`).join('')) : '');
  return rw('minmax(0,1fr) minmax(0,1fr)', add, '') + h; }
// letters: read one, or write one
let LT = { id: '', to: '', text: '', busy: false, err: '' };
function letterBody() { const S = Social.data(), L = lettersList(), friends = ((S && S.friends) || []).filter(f => f.state === 'ok');
  if (POP === 'letter') { const l = L.find(x => x.id === LT.id); if (!l) return '<div class="row"><span class="muted">–</span></div>';
    const thread = L.filter(x => x.with === l.with).sort((a, b) => a.at - b.at).slice(-6);
    return `<div class="ltthread">${thread.map(x => `<div class="ltbubble ${x.dir}"><div class="ltt2">${esc(x.text)}</div><div class="muted ltwhen">${x.dir === 'out' ? 'you' : esc(x.name)} · ${esc(ago(x.at))}</div></div>`).join('')}</div>
      <div class="ltreply"><textarea class="txt" id="lt-text" maxlength="500" rows="3" placeholder="write back to ${esc(l.name)}">${esc(LT.text)}</textarea><div class="row"><span class="muted" id="lt-n">${500 - LT.text.length} left</span><span class="grow"></span><button class="btn tint" data-act="lt-send" data-to="${esc(l.with)}"${LT.busy ? ' disabled' : ''}>send</button></div>${LT.err ? `<div class="loaderr">${esc(LT.err)}</div>` : ''}</div>`; }
  if (!friends.length) return '<div class="row"><span class="muted">add a friend first, in settings › friends.</span></div>';
  return `<div class="row"><span>to</span><select class="txt" id="lt-to">${friends.map(f => `<option value="${esc(f.email)}"${LT.to === f.email ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></div><div class="ltreply"><textarea class="txt" id="lt-text" maxlength="500" rows="5" placeholder="a little note">${esc(LT.text)}</textarea><div class="row"><span class="muted" id="lt-n">${500 - LT.text.length} left</span><span class="grow"></span><button class="btn tint" data-act="lt-send"${LT.busy ? ' disabled' : ''}>send</button></div>${LT.err ? `<div class="loaderr">${esc(LT.err)}</div>` : ''}</div>`; }
function socialAct(t, a) {
  if (a === 'friends-go') { SSEC = 'friends'; go('settings'); renderAll(); return true; }
  if (a === 'fr-add') { const i = $('fr-email'), e = i && i.value.trim(); if (!e) return true; FRQ = { busy: true }; renderAll();
    Social.add(e).then(j => { FRQ = { msg: j.state === 'ok' ? 'you’re friends now.' : 'request sent to ' + e + '.' }; }).catch(x => { FRQ = { err: String(x.message || x) }; }).finally(() => renderAll()); return true; }
  if (a === 'fr-ok') { Social.accept(t.dataset.e).catch(x => toast(String(x.message || x))).finally(renderAll); return true; }
  if (a === 'fr-rm') { const e = t.dataset.e; if (t.dataset.ask && FRQ.del !== e) { FRQ.del = e; renderAll(); return true; } FRQ.del = ''; Social.remove(e).catch(x => toast(String(x.message || x))).finally(renderAll); return true; }
  if (a === 'lt-open') { LT = { id: t.dataset.id, text: '', busy: false, err: '' }; const l = lettersList().find(x => x.id === LT.id); if (l && !l.read) Social.read([l.id]); openPop('letter'); return true; }
  if (a === 'lt-write') { LT = { id: '', to: t.dataset.to || '', text: '', busy: false, err: '' }; openPop('write'); return true; }
  if (a === 'lt-send') { const to = t.dataset.to || ($('lt-to') || {}).value, text = (($('lt-text') || {}).value || '').trim(); if (!to || !text) return true; LT.busy = true; LT.text = text; renderPop();
    Social.send(to, text).then(() => { LT.text = ''; LT.err = ''; if (POP === 'write') { closePop(); toast('sent'); } }).catch(x => { LT.err = String(x.message || x); }).finally(() => { LT.busy = false; if (POP) renderPop(); renderAll(); }); return true; }
  return false; }
// started once there's someone signed in (or the demo); the only thing it sends about you is this week's completion %
let SOC_ON = false;
function socialTick() { if (!data || !(authed() || DEMO)) return;
  if (!SOC_ON) { SOC_ON = true; Social.on(() => { const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae.closest('#main')) return; if (VIEW === 'dash' || (VIEW === 'settings' && SSEC === 'friends')) renderAll(); }); Social.start(); }
  const ws = weekStart(Date.now()), we = addDays(ws, 7), wk = (data.assignments || []).filter(a => a.t >= ws && a.t < we && !blankCls(a.c)); Social.week(wk.filter(a => a.d).length, wk.length); }
// ---------- trackers: swipes, plus swipes, dining dollars… a starting amount and − / + (sam's in his Profile tab, a friend's in their Drive file) ----------
const MULTI = k => k === 'countdown' || k === 'tracker';
const trkList = () => ((data && ((data.profile && data.profile.trackers) || (data.account && data.account.trackers))) || []);
const trkNext = () => { const T = trkList(), on = new Set(GRID.tiles.flatMap(t => t.ws.filter(w => w.w === 'tracker').map(w => w.tid))); return (T.find(x => !on.has(x.id)) || T[0] || {}).id || ''; };
const trkFmt = n => String(Math.round(n * 100) / 100);
function trackerHtml(w, s) { const T = trkList(), t = T.find(x => x.id === w.tid) || T[0];
  if (!t) return `<div class="card trkw${s === 'S' ? ' wsm' : ''}"><div class="ct">tracker</div><div class="muted rcempty">count meal swipes, plus swipes or anything with a starting amount.</div><button class="btn sm" data-act="trk-go">add a tracker</button></div>`;
  const f = t.start ? Math.max(0, Math.min(1, t.left / t.start)) : 0, btn = `<span class="trkb"><button class="trkx" data-act="trk-add" data-id="${esc(t.id)}" data-d="-1" aria-label="one less">−</button><button class="trkx" data-act="trk-add" data-id="${esc(t.id)}" data-d="1" aria-label="one more">+</button></span>`;
  if (s === 'S') return `<div class="card wsm trkw"><div class="ct">${esc(t.name)}</div><div class="big">${cnt('trk' + t.id, t.left, 0)}</div>${btn}</div>`;
  return `<div class="card trkw"><div class="ct">${esc(t.name)}</div><div class="trkn"><span class="big">${cnt('trk' + t.id, t.left, 0)}</span><span class="muted">of ${trkFmt(t.start)} left</span></div><div class="trkbar"><i style="width:${(f * 100).toFixed(1)}%"></i></div>${btn}</div>`; }
function trkSave(list) { const keep = trkList().slice(); if (data.profile) data.profile.trackers = list; else if (data.account) data.account.trackers = list; renderAll();
  return post({ action: 'trackers_set', trackers: list }).then(j => { if (j && j.trackers && data.profile) data.profile.trackers = j.trackers; renderAll(); }).catch(e => { if (data.profile) data.profile.trackers = keep; toast(String(e.message || e)); renderAll(); }); }
function trackersSettings() { const T = trkList();
  return T.map((t, i) => `<div class="row trkrow"><input class="txt" data-trk="${i}" data-f="name" maxlength="30" value="${esc(t.name)}" aria-label="name" style="flex:1 1 130px;max-width:none"><span class="muted">start</span><input class="txt" data-trk="${i}" data-f="start" inputmode="decimal" value="${trkFmt(t.start)}" style="width:56px;flex:none" aria-label="starting amount"><span class="muted">left</span><input class="txt" data-trk="${i}" data-f="left" inputmode="decimal" value="${trkFmt(t.left)}" style="width:56px;flex:none" aria-label="amount left"><button class="btn sm" data-act="trk-rm" data-i="${i}">remove</button></div>`).join('') +
    `<div class="row"><span class="grow muted">${T.length ? 'add another' : 'start with an amount, then tap − or + on the widget (computer or phone).'}</span>${[['meal swipes', 150], ['plus swipes', 10], ['dining dollars', 300]].filter(([n]) => !T.some(t => t.name === n)).map(([n, v]) => `<button class="btn sm" data-act="trk-new" data-n="${n}" data-v="${v}">${n}</button>`).join('')}<button class="btn sm" data-act="trk-new" data-n="" data-v="0">your own</button></div>`; }
