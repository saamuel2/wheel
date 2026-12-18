    // ———— each widget at each size ————
    function cdInfo(c) {
      const today = new Date().setHours(0, 0, 0, 0), A = appData && appData.assignments; let target = NaN, lab = '', name = '';
      if (c.mode === 'exam') { const ex = A ? A.filter(a => !a.d && /^ex/i.test(a.y) && a.t >= today).sort((x, y) => x.t - y.t)[0] : null; if (ex) { target = ex.t; lab = spaceCode(ex.c) + ' ' + ex.n; } else lab = A ? 'no exams ahead' : '–'; }
      else if (c.mode === 'custom') { target = pd(c.date); lab = c.title || 'countdown'; }
      else { const R = cdRoll(c.ldoc || CD.ldoc, termsOf(), pd, today); target = R.target; name = R.title;   // D4/M6: rolls on once classes end
        if (R.kind === 'ldoc') { const togo = A ? A.filter(a => !a.d && a.t < target + 864e5).length : null; lab = togo ? togo + ' assignment' + (togo === 1 ? '' : 's') + ' to go' : 'last day of classes'; }
        else lab = R.kind === 'exams' ? 'classes ended ' + dayLabel(R.from) : R.kind === 'next' ? 'enjoy the break' : 'add next semester in settings'; }
      const t0 = termNow(), st0 = c.mode === 'custom' && c.from ? pd(c.from) : t0 && t0.start ? pd(t0.start) : target - 120 * 864e5;
      return { d: Math.round((target - today) / 864e5), lab, target, start: Math.min(st0, today), name };
    }
    // no calendar (friends): next up lists what's due instead, so the widget is never empty
    const dueAsEv = () => ((appData && appData.assignments) || []).filter(a => !a.d && a.t >= new Date().setHours(0, 0, 0, 0)).sort((x, y) => x.t - y.t).slice(0, 12).map(a => ({ n: a.n, t: a.t + 86399e3, e: a.t + 86399e3, col: colorFor(a.c), due: a.c }));
    const nextEv = () => { const e = EV ? shownEv() : []; return e.length ? e : dueAsEv(); };
    const evRow = (e, now) => `<div class="pev" style="--c:${esc(e.col || '#8E8E93')}"><div class="n">${esc(e.n)}</div><div class="m">${e.due ? esc(e.due) + (D0(e.t) === D0(now) ? ' · today' : ', ' + dayLabel(e.t).split(' ')[0]) : e.a ? 'all day' : e.t <= now ? 'now until ' + fmtT(e.e) : (D0(e.t) === D0(now) ? '' : dayLabel(e.t).split(' ')[0] + ', ') + fmtT(e.t)}</div></div>`;
    function pwHtml(w, s) {
      const k = w.w, now = Date.now(), T = new Date().setHours(0, 0, 0, 0), title = t => s === 'B' ? `<div class="pt-t">${esc(t)}</div>` : '';   // only big widgets get a title on the phone
      if (k === 'wheel') return '<div class="pw-wheel"></div>';
      if (k === 'race' || k === 'letters' || k === 'news') return pSocialW(k, s, title, w);
      if (k === 'att') { const at = (appData && appData.attendance) || [], td = AttW.day(Date.now()), L = at.map(x => ({ code: x.code, label: esc(x.code), n: x.dates.length, today: x.dates.some(z => AttW.day(z) === td), color: colorFor(x.code), ink: ink(colorFor(x.code)) }));
        return (s !== 'B' ? '' : title('attendance')) + (L.length ? `<div class="pattw">${AttW.html(L, s, 'data-patt')}</div>` : '<div class="pm">–</div>'); }
      if (k === 'tracker') return pTrkW(w, s);
      if (k === 'next') {
        const all = nextEv().filter(e => (e.e || e.t) > now).sort((a, b) => a.t - b.t);
        if (s !== 'B') { const up = all.filter(e => !e.a).slice(0, s === 'S' ? 1 : 2); return title('next up') + (up.length ? up.map(e => evRow(e, now)).join('') : '<div class="pm">nothing coming up</div>'); }
        let h = '', room = 9; const head = d0 => { const d = new Date(d0), l = d0 === T ? 'today' : d0 === T + 864e5 ? 'tomorrow' : ''; return `<div class="pdh">${l ? `<b>${l}</b> ` : ''}${DAYS[d.getDay()]} ${d.getDate()}</div>`; };
        const td = all.filter(e => D0(Math.max(e.t, T)) === T); if (td.length) { h += head(T); room--; }   // nothing left today: start at tomorrow
        td.forEach(e => { if (room >= 2) { h += evRow(e, now); room -= 2; } });
        for (let d0 = T + 864e5; room >= 3 && d0 < T + (EV && shownEv().length ? 14 : 120) * 864e5; d0 += 864e5) { const l = all.filter(e => D0(e.t) === d0); if (!l.length) continue; h += head(d0); room--; l.forEach(e => { if (room >= 2) { h += evRow(e, now); room -= 2; } }); }
        return title('next up') + (h || '<div class="pm">nothing coming up</div>');
      }
      if (k === 'ann' || k === 'moodle') {
        if (!MD && !MDLOAD && !MDERR) setTimeout(loadMoodle, 0);
        const cap = s === 'B' ? 4 : 2, day = t => t ? (D0(t) === D0(Date.now()) ? 'today' : DAYS[new Date(t).getDay()]) : '';
        const rows = MDERR ? `<div class="pm">${esc(MDERR)}</div>` : !MD ? '<div class="pm">–</div>' : k === 'ann'   // option 1: two-line rows, title bold while unread
          ? (annPosts().slice(0, cap).map(p => `<div class="pr2${mdSt('p:' + p.id).r ? '' : ' u'}" data-pp="${esc(p.id)}" style="--c:${colorFor(p.code)}"><div class="n">${esc(p.title)}</div><div class="m"><span>${esc(p.code)}</span>${s === 'B' ? '' : `<span>${esc(p.who || '')}</span>`}<span>${day(p.time)}</span></div></div>`).join('') || '<div class="pm">no announcements</div>')
          : (mdQueue().slice(0, cap).map(q => { const g = q.it.grade == null ? '' : mdGradeTxt(q.it), nm = q.kind === 'grade' || q.kind === 'turned' ? q.row.n : q.it.title;   // option 1: the grade on the right; under it at big, yours or the suggestion
              const sub = q.kind === 'turned' ? 'turned in · mark done?' : q.kind === 'grade' ? 'yours ' + (q.row.g === '' || q.row.g == null ? '–' : esc(fmtG(q.row.g))) : q.guess ? `<span class="sg">→ ${esc(q.guess.n)}</span>` : 'no match';
              return `<div class="pr2 md${q.kind === 'grade' ? ' u' : ''}" style="--c:${colorFor(q.it.code)}"><div class="top"><div class="n">${esc(nm)}</div><span class="g">${g ? esc(g) : '–'}</span></div>${s === 'B' ? `<div class="m">${sub}</div>` : ''}</div>`; }).join('') || '<div class="pm">all caught up</div>');
        return title(k === 'ann' ? 'announcements' : lmsName(MD && MD.rows)) + `<div class="pmrs${s === 'B' ? ' fill' : ''}">${rows}</div>`;   // last synced and the check button live in the opened sheet
      }
      if (k === 'completion') { const rows = completionRows();
        return title('completion') + `<div class="pbars p4">${rows.map(r => { const col = colorFor(r.c), code = s === 'B' ? String(r.c) : String(r.c).replace(/\d+$/, '');   // option 4: a full-height track; bold percent at the top, the code at the bottom
          return `<div class="pb4" style="--c:${col};--cd:color-mix(in srgb, ${col} 32%, #000)"><i style="height:${r.p}%"></i><b class="${r.p >= 86 ? 'on' : ''}">${Math.round(r.p)}</b><em class="${r.p >= 14 ? 'on' : ''}">${esc(code)}</em></div>`; }).join('')}</div>`; }   // every label the same style: the bar's own colour, deep on the fill
      if (k === 'budget') { const W = (appData && appData.weeks) || [], nb = W.find(x => x.t >= T && x.budget != null);
        if (!nb) return title(s === 'S' ? 'budget' : 'food budget') + (TOKEN ? '<div class="pm">–</div>' : '<div class="pm">set your semester amount in settings › widgets</div>');
        const v = nb.budget % 1 ? Number(nb.budget).toFixed(2) : nb.budget, top = Math.max(...W.filter(x => x.budget != null).map(x => +x.budget)) || 1, f = Math.max(.08, Math.min(1, nb.budget / top)), y = 84 - f * 44;
        const art = s === 'S' ? `<svg class="wline" viewBox="0 0 84 84" preserveAspectRatio="none" style="height:100%"><path d="M0 ${y} Q21 ${y - 4} 42 ${y} T84 ${y - 2} V84 H0Z"/></svg>` : coinPile(nb.budget / top);
        return art + title(s === 'S' ? 'budget' : 'food budget') + `<div class="pv">$${v}</div><div class="pm">${s === 'S' ? 'by ' + DAYS[new Date(nb.t).getDay()] : 'left ' + byDay(nb.t, dayLabel)}</div>`; }
      if (k === 'weather') {
        if (!WX) return title('weather') + `<div class="pm">${WXFAIL ? '–' : 'loading…'}</div>`;
        const art = wxScene(WX.k, WX.day);   // the icon fills the space right of the numbers, under the title
        if (s === 'S') return title('weather') + `<div class="pwx s"><div class="wxtx"><div class="pv">${WX.t}°</div></div></div>${art}`;
        return title('weather') + `<div class="pwx ${s === 'B' ? 'b' : 'm'}"><div class="wxtx"><div class="pv${s === 'B' ? ' big' : ''}">${WX.t}°</div><div class="wxd"><b>${esc(WXL[WX.k])}</b><span>${WX.hi}° / ${WX.lo}°</span></div></div></div>${art}`;
      }
      if (k === 'countdown') { const c = cdOf(w), { d, lab, target, start, name: nm2 } = cdInfo(c), name = nm2 || cdName(c), dots = isNaN(target) || s === 'S' ? '' : cdDots(start, target, 15, s === 'B' ? 9 : 1);
        const num = isNaN(d) ? (name === 'classes are over' ? '✓' : '–') : d > 0 ? d : d === 0 ? 'today' : 'done', unit = d > 0 ? (d === 1 ? 'day' : 'days') : '';
        if (s === 'S') return `<div class="pv">${num}</div><div class="pm">${unit ? unit + ' · ' : ''}${esc(name)}</div>`;
        return title(name) + `<div class="pv${s === 'B' ? ' big' : ''}">${num}${unit ? ` <small>${unit}</small>` : ''}</div>${s === 'B' ? '' : `<div class="pm">${esc(name)}</div>`}${s === 'B' ? `<div class="pm wrap">${esc(lab)}</div>` : ''}${dots}`; }
      return '';
    }

    // ———— the grid ————
    const lcolNode = () => document.querySelector('.lcol');
