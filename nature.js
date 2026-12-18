// nature scenes for the sidebar window: fireflies, pond, tree, frog, pebbles. this week's graded assignments, no text; grey or closed until submitted, the course colour once done.
// Nature.create(canvas, kind) → { setWeek([{ c, n, d, color }], fresh, seed), setTheme(t), setStill(bool), setCalm(bool), kick(amount) }
// drawn from the drafts page; the app's own invisible corner buttons step the week.
(function () {
const toLin = c => (c /= 255) <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
const toSrgb = c => Math.round(255 * Math.max(0, Math.min(1, c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055)));
function hueOf(hex) { const [r, g, b] = [1, 3, 5].map(i => toLin(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s; return (Math.atan2(B, A) * 180 / Math.PI + 360) % 360; }
function rgbOf(L, C, h) { const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [toSrgb(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), toSrgb(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), toSrgb(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)]; }

const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rnd = (a, b) => a + Math.random() * (b - a);
const rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

function create(cv, kind) {
  let THEME = 'dark', ENERGY = 0, T = 0, STILL = false, CALM = false, HUE = {}, COLS = {};   // COLS: each course's own colour from the app, as rgb
  const DARK = () => THEME === 'dark' || THEME === 'moody';
  const col = (c, L, C) => rgbOf(L, C, HUE[c] == null ? 0 : HUE[c]);
  const own = (c, L, C) => COLS[c] || col(c, L, C);   // the course's own colour from the app, as the pond, fireflies, tree and lamp all show it
const SKY = [[0, '#0B1020', '#1A2235'], [5, '#0F1628', '#2A2F45'], [6.5, '#3A4A78', '#F0B38A'], [8, '#8FB4DC', '#E8EEF2'], [12, '#7FB0E0', '#DBE9F2'], [16, '#8FB0D8', '#F2E2C8'], [18.5, '#5A6AA0', '#F2A072'], [20, '#2A3360', '#7A5A78'], [21.5, '#121A33', '#2A2C48'], [24, '#0B1020', '#1A2235']];
const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function skyNow() { const h = DARK() ? 21.2 : 12;   // one fixed sky per theme (sam, 12/17): midday for light themes, late dusk for dark ones, so the colours never shift with the clock
  let i = 0; while (SKY[i + 1][0] < h) i++; const a = SKY[i], b = SKY[i + 1], q = (h - a[0]) / (b[0] - a[0]);
  let top = mix(hex3(a[1]), hex3(b[1]), q), bot = mix(hex3(a[2]), hex3(b[2]), q);
  const tint = { light: [[242, 242, 247], .12, 0], dark: [[0, 0, 0], .3, .1], elegant: [[222, 218, 208], .38, .35], moody: [[17, 17, 17], .45, .4] }[THEME];   // toned to the theme: [toward, how much, desaturate]
  const tone = c => { const g = (c[0] + c[1] + c[2]) / 3; c = mix(c, [g, g, g], tint[2]); return mix(c, tint[0], tint[1]); };
  const night = h < 6 || h > 20.5 ? 1 : h < 7.5 ? (7.5 - h) / 1.5 : h > 19 ? (h - 19) / 1.5 : 0;
  return { top: tone(top), bot: tone(bot), night }; }

  const host = (cv, scene) => {
    const ctx = cv.getContext('2d'), S = { cv, ctx, W: 0, H: 0, M: { x: -999, y: -999, vx: 0, vy: 0, in: false } };
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); S.W = r.width; S.H = r.height; if (!r.width) return; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); if (scene.pending) { const p = scene.pending; scene.pending = null; scene.set(p[0], p[1]); scene.started = true; } };
    new ResizeObserver(fit).observe(cv); fit();
    const P = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let down = null;
    cv.addEventListener('pointermove', e => { const [x, y] = P(e); if (S.M.in) { S.M.vx = x - S.M.x; S.M.vy = y - S.M.y; } S.M.x = x; S.M.y = y; S.M.in = true;
      if (down && !STILL && (down.drag || Math.hypot(x - down.x, y - down.y) > 6)) { if (!down.drag) { down.drag = true; scene.grab && scene.grab(down.x, down.y); } scene.drag && scene.drag(x, y); } });
    cv.addEventListener('pointerleave', () => { if (!down) { S.M.in = false; S.M.x = S.M.y = -999; } });
    cv.addEventListener('pointerdown', e => { if (STILL) return; const [x, y] = P(e); down = { x, y }; cv.setPointerCapture(e.pointerId);
      const d0 = down; setTimeout(() => { if (down === d0 && !d0.drag) { d0.drag = true; scene.grab && scene.grab(d0.x, d0.y); } }, 260); });   // holding still also counts as a hold
    cv.addEventListener('pointerup', e => { if (!down) return; const [x, y] = P(e), d = down; down = null; if (d.drag) { scene.release && scene.release(S.M.vx, S.M.vy); return; } scene.click && scene.click(x, y); });
    cv.addEventListener('pointercancel', () => { if (down && down.drag) scene.release && scene.release(0, 0); down = null; });
    scene.S = S; return scene; };
  const defs = {
// ================= fireflies at dusk =================
// one firefly per assignment: dim and faint until submitted, then it glows in its course colour. they drift, flock loosely by course, and come to the cursor
fireflies: {
  flies: [], grass: Array.from({ length: 46 }, (_, i) => ({ x: i / 45, h: rnd(.05, .16), ph: rnd(0, 6.28), w: rnd(.6, 1.4) })),
  stars: Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random() * .45, r: rnd(.3, .9), ph: rnd(0, 6.28) })),
  set(list) { const { W, H } = this.S, old = this.flies; this.flies = list.map((it, j) => { const o = old.find(f => f.c === it.c && f.i === it.i);
    const f = o || { c: it.c, i: it.i, x: rnd(20, W - 20), y: rnd(H * .3, H - 50), a: rnd(0, 6.28), sp: rnd(9, 15), ph: rnd(0, 6.28), lit: 0, flare: 0 };
    if (it.done && !f.done) f.flare = o ? 1 : 0; f.done = it.done; f.k = it.k; if (!o && it.done) f.lit = 1; return f; }); },
  click(x, y) { this.flies.forEach(f => { const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1, k = Math.max(.25, 1 - d / 220); f.kick = [dx / d * 110 * k, dy / d * 110 * k]; f.flare = Math.max(f.flare, .7 * k); }); },   // a click anywhere: they scatter from it and flare
  grab(x, y) { this.gather = { x, y, t: 0 }; this.flies.forEach(f => f.kick = null); }, drag(x, y) { if (this.gather) { this.gather.x = x; this.gather.y = y; } },   // hold: they all gather to you and follow
  release() { const G = this.gather; if (!G) return; this.gather = null; const F = this.flies;   // let go: the burst
    F.forEach((f, i) => { const a = i / F.length * 6.283 + (Math.random() - .5) * .6, sp = 260 + Math.random() * 200 * Math.min(1, .4 + G.t); f.kick = [Math.cos(a) * sp, Math.sin(a) * sp]; f.flare = 1; }); this.boom = { x: G.x, y: G.y, t: 0 }; },
  step(dt, t) { const { W, H, M } = this.S, warm = 1 + ENERGY * 2, F = this.flies;
    if (this.boom && (this.boom.t += dt) > 3) this.boom = null;   // no regrouping for a few seconds after a burst
    if (this.gather) this.gather.t += dt;
    const cx = {}, cy = {}, cn = {}; F.forEach(f => { cx[f.c] = (cx[f.c] || 0) + f.x; cy[f.c] = (cy[f.c] || 0) + f.y; cn[f.c] = (cn[f.c] || 0) + 1; });
    F.forEach(f => { f.a += (Math.sin(t * .7 + f.ph * 3) * 1.6 + Math.sin(t * 1.9 + f.ph) * .8) * dt;   // a lazy wander
      let vx = Math.cos(f.a) * f.sp * warm, vy = Math.sin(f.a) * f.sp * .7 * warm;
      const pull = (this.boom ? 0 : 6) * Math.pow(Math.max(0, Math.sin(t * .09 + f.k * 2.4)), 4);   // a course gathers now and then, not all the time
      const gx = cx[f.c] / cn[f.c] - f.x, gy = cy[f.c] / cn[f.c] - f.y, gd = Math.hypot(gx, gy); if (gd > 30 && pull > .05) { vx += gx / gd * pull; vy += gy / gd * pull; }
      F.forEach(o => { if (o === f) return; const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy); if (d < 16 && d > .1) { vx += dx / d * (16 - d) * 1.4; vy += dy / d * (16 - d) * 1.4; } });   // a little room each
      if (this.lead) { const dx = this.lead.x - f.x, dy = this.lead.y - f.y, d = Math.hypot(dx, dy); if (d < 120) { vx += dx * .9; vy += dy * .9; } }
      if (this.gather) { const G = this.gather; vx = (G.x - f.x) * 5; vy = (G.y - f.y) * 5; f.flare = Math.max(f.flare, Math.min(.7, G.t)); }
      if (f.kick) { vx += f.kick[0]; vy += f.kick[1]; f.kick[0] *= Math.pow(.3, dt); f.kick[1] *= Math.pow(.3, dt); if (Math.hypot(...f.kick) < 4) f.kick = null; }
      if (M.in) { const dx = M.x - f.x, dy = M.y - f.y, d = Math.hypot(dx, dy); if (d < 90 && d > 12) { vx += dx / d * 16 * (1 - d / 90); vy += dy / d * 16 * (1 - d / 90); } }   // drawn to you
      const pad = 14; if (f.kick && (f.x < 4 || f.x > W - 4)) f.kick[0] *= -.6; if (f.kick && (f.y < 4 || f.y > H - 4)) f.kick[1] *= -.6; if (f.x < pad) vx += (pad - f.x) * 2; if (f.x > W - pad) vx -= (f.x - W + pad) * 2; if (f.y < H * .12) vy += (H * .12 - f.y) * 2; if (f.y > H - 36) vy -= (f.y - H + 36) * 2;
      if (f.flare > .2 && !f.kick) vy -= 14 * f.flare;   // a just-submitted one lifts a little
      f.x = Math.max(2, Math.min(W - 2, f.x + vx * dt)); f.y = Math.max(2, Math.min(H - 2, f.y + vy * dt)); f.lit += ((f.done ? 1 : 0) - f.lit) * Math.min(1, dt * 1.5); f.flare *= Math.pow(.25, dt); }); },
  draw(t) { const { ctx, W, H } = this.S, d = DARK();
    const sky = { light: ['#2B3352', '#3E4A6A', '#4E5E6E'], dark: ['#070B14', '#0E1724', '#12201E'], elegant: ['#18282B', '#22383A', '#2A4236'], moody: ['#0A0C0B', '#121816', '#18211B'] }[THEME];
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(.6, sky[1]); g.addColorStop(1, sky[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    this.stars.forEach(s => { ctx.fillStyle = `rgba(255,250,235,${.25 + .2 * Math.sin(t * .8 + s.ph)})`; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 6.283); ctx.fill(); });
    ctx.globalCompositeOperation = 'lighter';
    if (this.boom && this.boom.t < .9) { const q = this.boom.t / .9, r = 10 + q * 150; ctx.strokeStyle = `rgba(255,244,210,${.5 * (1 - q)})`; ctx.lineWidth = 2 * (1 - q) + .5; ctx.beginPath(); ctx.arc(this.boom.x, this.boom.y, r, 0, 6.283); ctx.stroke(); }   // the flash ring
    this.flies.forEach(f => { const fl = .55 + .45 * Math.sin(t * (f.done ? 1.3 : 2.6) + f.ph * 5), dim = (1 - f.lit) * (.38 + .22 * Math.max(0, Math.sin(t * 2.2 + f.ph * 7)));
      const dimF = dim + (1 - f.lit) * f.flare * .6; if (dimF > .01) { ctx.fillStyle = `rgba(230,222,190,${dimF})`; ctx.beginPath(); ctx.arc(f.x, f.y, 1.8, 0, 6.283); ctx.fill(); }   // not yet: a faint, flickering speck
      if (f.lit > .01) { const c = own(f.c, .86, .15), r = 17 + 6 * fl + f.flare * 18, gl = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        gl.addColorStop(0, css(c, .75 * f.lit)); gl.addColorStop(.25, css(c, .3 * f.lit)); gl.addColorStop(1, css(c, 0)); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 6.283); ctx.fill();
        ctx.fillStyle = css(mix(c, [255, 255, 245], .6), f.lit); ctx.beginPath(); ctx.arc(f.x, f.y, 1.9, 0, 6.283); ctx.fill(); } });
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = { light: '#1D2638', dark: '#05090A', elegant: '#122019', moody: '#070908' }[THEME];   // grass, swaying in the same breeze
    ctx.beginPath(); ctx.moveTo(0, H); this.grass.forEach(b => { const x = b.x * W, h = b.h * H, sw = Math.sin(t * .9 + b.ph) * (3 + ENERGY * 6); ctx.lineTo(x - 2 * b.w, H); ctx.quadraticCurveTo(x + sw * .4, H - h * .6, x + sw, H - h); ctx.quadraticCurveTo(x + sw * .3, H - h * .55, x + 2 * b.w, H); }); ctx.lineTo(W, H); ctx.fill();
  } },

// ================= lotus pond =================
// one lily pad per assignment, seen from above. a closed bud until submitted, then it opens into a flower in its course colour. pads drift and cluster by course; your cursor makes ripples
pond: {
  pads: [], rip: [], fish: [[0, 60, 120, 16, 1], [2.6, 140, 280, 12, .8], [4.1, 30, 380, 14, .65], [1.2, 170, 60, 10, .9], [3.3, 100, 220, 18, .55], [5.2, 190, 420, 11, .75], [.7, 20, 300, 13, .5], [2.1, 120, 20, 15, .7]].map(([a, x, y, sp, sz], i) => ({ a, x, y, sp, sz, ph: i * 1.7 })),   // shadows under the water, for life
  set(list) { const { W, H } = this.S, old = this.pads, N = Math.max(1, list.length), R = Math.max(10, Math.min(22, Math.sqrt(W * H * .24 / N / Math.PI)));
    this.R = R; this.pads = list.map(it => { const o = old.find(p => p.c === it.c && p.i === it.i);
      const p = o || { c: it.c, i: it.i, x: rnd(R, W - R), y: rnd(R, H - R), vx: 0, vy: 0, rot: rnd(0, 6.28), vr: rnd(-.08, .08), open: 0, s: rnd(.75, 1.25) };
      p.done = it.done; p.k = it.k; if (!o && it.done) p.open = 1; return p; }); },
  click(x, y, t) { this.rip.push({ x, y, t: T, big: 1 }, { x, y, t: T + .25, big: 1 });   // a splash: rings, and the pads pushed out
    this.pads.forEach(p => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1; if (d < 90) { p.vx += dx / d * 60 * (1 - d / 90); p.vy += dy / d * 60 * (1 - d / 90); p.vr += (Math.random() - .5) * .8; } }); },
  grab(x, y) { let best = null, bd = 1e9; this.pads.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (d < this.R * p.s * 1.2 && d < bd) { bd = d; best = p; } }); this.held = best && { p: best, ox: best.x - x, oy: best.y - y }; },
  drag(x, y) { const h = this.held; if (!h) return; h.p.vx = (x + h.ox - h.p.x) * 12; h.p.vy = (y + h.oy - h.p.y) * 12; if (!this.lastRip || T - this.lastRip > .12) { this.rip.push({ x: h.p.x, y: h.p.y, t: T }); this.lastRip = T; } },
  release(vx, vy) { if (this.held) { this.held.p.vx = vx * 30; this.held.p.vy = vy * 30; } this.held = null; },
  step(dt, t) { const { W, H, M } = this.S, P = this.pads, R = this.R, warm = 1 + ENERGY * 2;
    for (let i = 0; i < P.length; i++) { const a = P[i];
      a.vx += Math.sin(t * .13 + a.rot * 2) * 2 * dt * warm; a.vy += Math.cos(t * .11 + a.rot * 3) * 2 * dt * warm;   // a slow current
      for (let j = i + 1; j < P.length; j++) { const b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .1, rr = R * (a.s + b.s) * .98;
        if (d < rr) { const f = (rr - d) * 3; a.vx -= dx / d * f * dt; a.vy -= dy / d * f * dt; b.vx += dx / d * f * dt; b.vy += dy / d * f * dt; }
        else if (a.c === b.c && d < rr * 2.6) { const f = 2.2 * dt; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; } }   // a course's pads gather
      if (M.in) { const dx = a.x - M.x, dy = a.y - M.y, d = Math.hypot(dx, dy) || 1; if (d < R * 2.4) { a.vx += dx / d * 30 * dt; a.vy += dy / d * 30 * dt; } }
      const m = R * a.s * .8; if (a.x < m) a.vx += (m - a.x) * dt * 4; if (a.x > W - m) a.vx -= (a.x - W + m) * dt * 4; if (a.y < m) a.vy += (m - a.y) * dt * 4; if (a.y > H - m) a.vy -= (a.y - H + m) * dt * 4;
      a.vx *= Math.pow(.55, dt); a.vy *= Math.pow(.55, dt); a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt; a.vr += (Math.sign(a.vr || 1) * .05 - a.vr) * dt * .5;
      a.open += ((a.done ? 1 : 0) - a.open) * Math.min(1, dt * 1.4); }
    if (M.in && Math.hypot(M.vx, M.vy) > 2 && (!this.lastRip || t - this.lastRip > .18)) { this.rip.push({ x: M.x, y: M.y, t }); this.lastRip = t; }
    this.rip = this.rip.filter(r => t - r.t < 2.4 || t < r.t);
    this.fish.forEach(k => { k.a += Math.sin(t * .4 + k.ph) * .5 * dt; k.x += Math.cos(k.a) * k.sp * dt * warm; k.y += Math.sin(k.a) * k.sp * dt * warm;
      if (k.x < -30) k.x = W + 30; if (k.x > W + 30) k.x = -30; if (k.y < -30) k.y = H + 30; if (k.y > H + 30) k.y = -30; }); },
  draw(t) { const { ctx, W, H } = this.S, R = this.R;
    const water = { light: ['#BFD9D6', '#A9C9C8'], dark: ['#0C1A1F', '#081215'], elegant: ['#C3CFC6', '#AFBDB3'], moody: ['#111815', '#0B100E'] }[THEME];
    const g = ctx.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, water[0]); g.addColorStop(1, water[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = W * (.5 + .45 * Math.sin(t * .05 + i * 1.7)), y = H * (.5 + .45 * Math.cos(t * .04 + i * 2.3)), r = 90, cg = ctx.createRadialGradient(x, y, 0, x, y, r);   // slow light on the water
      cg.addColorStop(0, DARK() ? 'rgba(120,170,170,.06)' : 'rgba(255,255,255,.16)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H); }
    this.fish.forEach(k => { ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a); ctx.scale(k.sz, k.sz); ctx.fillStyle = DARK() ? 'rgba(0,0,0,.35)' : 'rgba(40,60,55,.16)';
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 4.5, 0, 0, 6.283); ctx.fill(); const tw = Math.sin(t * 6 + k.ph) * 3; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-21, -5 + tw); ctx.lineTo(-21, 5 + tw); ctx.fill(); ctx.restore(); });
    this.rip.forEach(r => { const a = (t - r.t) / 2.4; if (a < 0) return; ctx.strokeStyle = DARK() ? `rgba(180,220,220,${(r.big ? .35 : .22) * (1 - a)})` : `rgba(255,255,255,${(r.big ? .8 : .55) * (1 - a)})`; ctx.lineWidth = r.big ? 1.6 : 1; ctx.beginPath(); ctx.arc(r.x, r.y, 4 + a * (r.big ? 90 : 40), 0, 6.283); ctx.stroke(); });
    const pad = { light: [86, 140, 98], dark: [44, 82, 58], elegant: [92, 124, 96], moody: [52, 74, 56] }[THEME];
    this.pads.forEach(p => { const r = R * p.s; ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(1.5, 2, r, 0, 6.283); ctx.fill();   // a soft shadow on the water
      ctx.rotate(p.rot); ctx.fillStyle = css(pad); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, .3, 6.283 - .02); ctx.closePath(); ctx.fill();   // the pad, with its notch
      ctx.strokeStyle = css(mix(pad, [255, 255, 255], .18), .7); ctx.lineWidth = .6; for (let v = 0; v < 7; v++) { const a = .5 + v * .82; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * .85, Math.sin(a) * r * .85); ctx.stroke(); }
      ctx.rotate(-p.rot);
      const o = p.open, base = DARK() ? [150, 146, 140] : [214, 208, 200], c = own(p.c, DARK() ? .78 : .74, .13), pr = r * (.38 + .32 * o);   // the flower in the course's own colour
      if (o < .98) { ctx.fillStyle = css(mix(base, c, o)); ctx.beginPath(); ctx.ellipse(0, 0, r * .2 * (1 + o), r * .32 * (1 - o * .3), 0, 0, 6.283); ctx.fill(); }   // a closed bud
      if (o > .02) { for (const [n, len, sp] of [[8, 1, 0], [6, .7, .4]]) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + sp + t * .02; ctx.save(); ctx.rotate(a); ctx.fillStyle = css(sp ? mix(c, [255, 255, 255], .28) : c, Math.min(1, o * 1.2));
            ctx.beginPath(); ctx.ellipse(pr * len * .55 * o, 0, pr * len * .55 * o, pr * .2 * (len + .2), 0, 0, 6.283); ctx.fill(); ctx.restore(); } }
        ctx.fillStyle = css(mix(c, [255, 236, 170], .55), o); ctx.beginPath(); ctx.arc(0, 0, pr * .18, 0, 6.283); ctx.fill(); }
      ctx.restore(); });
  } },

// ================= tree =================
// two or three slender stems rise from a mound and fill the window. each course is a twig; each assignment a pale grey bud that unfurls into a leaf in the course colour when submitted.
// the sky follows the clock (toned to the theme) and soft light drifts across. a new plant grows every week. hold to blow a breeze from your pointer, click for a gust. a bird hops along the twigs.
tree: {
  stems: [], twigs: [], leaves: [], bird: null, gusts: [],
  set(list, seed) { const { W, H } = this.S, R = rng(seed), old = this.leaves, N = Math.max(1, list.length), ks = [...new Set(list.map(x => x.c))].sort(() => R() - .5);
    if (seed !== this.seed) { this.seed = seed;   // one branch rising from the bottom edge; its curve is picked by the week
      const k = [.12 + R() * .3, R() * .3, .5 + R() * .2, .6 + R() * .4, .28 + R() * .2, .3 + R() * .55, .02 + R() * .06], m = R() < .5, X = v => W * (m ? 1 - v : v);   // it can curve either way
      this.stems = [{ P: [[X(k[0]), H + 8], [X(k[1]), H * k[2]], [X(k[3]), H * k[4]], [X(k[5]), H * k[6]]], w: 9 + R() * 3 },
        // a smaller branch from the other side of the bottom, up into the empty space; only grown in a heavy week
        { P: [[X(.84 + R() * .1), H + 8], [X(.95 + R() * .05), H * (.78 + R() * .06)], [X(.7 + R() * .15), H * (.62 + R() * .06)], [X(.78 + R() * .14), H * (.4 + R() * .1)]], w: 7 + R() * 2 }]; }
    const S = this.stems, sz = Math.max(15, Math.min(28, 28 - (N - 8) * .45));
    const cnt = c => list.filter(x => x.c === c).length; ks.sort((a, b) => cnt(b) - cnt(a));   // fuller twigs low on the branch, lighter ones higher up
    const flip = R() < .5 ? 1 : -1, heavy = N >= 22 && ks.length >= 4, extra = heavy ? (ks.length >= 7 ? 2 : 1) : 0;   // a heavy week moves one or two courses onto the small branch
    this.active = extra ? 2 : 1; const main = ks.slice(0, ks.length - extra), side = ks.slice(ks.length - extra);
    this.twigs = main.map((c, j) => { const n = list.filter(x => x.c === c).length;
      return { c, n, s: 0, u: .1 + (j + .3 + R() * .4) / main.length * .86, side: (j % 2 ? 1 : -1) * flip, spread: .8 + R() * .45, len: Math.min(96, (26 + n * 14) * (.85 + R() * .35)), w: .9 + R() * .7 }; })
      .concat(side.map((c, j) => { const n = list.filter(x => x.c === c).length;
        return { c, n, s: 1, u: .45 + (j + .3 + R() * .4) / side.length * .5, side: j % 2 ? 1 : -1, spread: .8 + R() * .4, len: Math.min(70, (20 + n * 11) * (.85 + R() * .3)), w: .8 + R() * .5 }; }));
    this.leaves = list.map(it => { const tw = this.twigs.find(x => x.c === it.c), o = old.find(l => l.c === it.c && l.i === it.i);
      const l = o || { c: it.c, i: it.i, ph: rnd(0, 6.28), open: 0, sw: 0, sv: 0 }; l.tw = tw; l.pos = (it.i + 1) / (tw.n + .6); l.side = it.i % 2 ? 1 : -1; l.sz = sz * (.8 + R() * .4); l.done = it.done; if (!o && it.done) l.open = 1; return l; });
    if (!this.bird) this.bird = { state: 'perch', tw: 0, v: .5, face: 1, t: 2, peck: 0 }; if (this.bird.tw >= this.twigs.length) this.bird.tw = 0;
    this.lights = Array.from({ length: 3 }, (_, i) => ({ ph: R() * 6.3, sp: .02 + R() * .025, r: 70 + R() * 60, dark: i === 2 })); },
  // how far the wind, your breeze and any gust push a point that stands h (0..1) above the ground
  push(x, y, h) { const { M } = this.S, w = this.wind; let dx = w * 4 * h * h, dy = 0;
    const B = this.breeze; if (B && B.s > .01) { const ex = x - B.x, ey = y - B.y, d = Math.hypot(ex, ey) || 1, f = B.s * 18 * Math.exp(-d / 85) * h; dx += ex / d * f; dy += ey / d * f * .5; }
    this.gusts.forEach(g => { const ex = x - g.x, ey = y - g.y, d = Math.hypot(ex, ey) || 1, a = g.t < 0 ? 0 : Math.exp(-g.t * 3) * Math.sin(g.t * 14) * 9 * Math.exp(-d / 70) * h; dx += ex / d * a; dy += ey / d * a * .5; });
    return [dx, dy]; },
  stemAt(st, u) { const P = st.P, v = 1 - u, x = v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0], y = v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1];
    const p = this.push(x, y, u); return [x + p[0] + Math.sin(this.T * .6 + st.w) * 1.5 * u * u, y + p[1]]; },
  twigAt(tw, v) { const st = this.stems[tw.s], a = this.stemAt(st, tw.u), b = this.stemAt(st, tw.u + .01), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + tw.side * tw.spread, { W } = this.S;
    let L = tw.len; const ex0 = a[0] + Math.cos(ang) * L; if (ex0 < 8) L *= (a[0] - 8) / (a[0] - ex0); if (ex0 > W - 8) L *= (W - 8 - a[0]) / (ex0 - a[0]);   // stay inside the window
    const ex = a[0] + Math.cos(ang) * L, ey = a[1] + Math.sin(ang) * L, h = Math.max(0, (this.S.H - ey) / this.S.H), p = this.push(ex, ey, h), e = [ex + p[0] * .5, ey + p[1] * .5 + 2];
    return [a[0] + (e[0] - a[0]) * v, a[1] + (e[1] - a[1]) * v - Math.sin(v * Math.PI) * 4, ang]; },
  click(x, y) { this.gusts.push({ x, y, t: 0 }); this.leaves.forEach(l => { if (l.px == null) return; const d = Math.hypot(l.px - x, l.py - y); if (d < 80) l.sv += (l.px > x ? 1 : -1) * 6 * (1 - d / 80); });   // a gust
    const b = this.bird; if (b.x != null && (b.state === 'perch' || b.state === 'hop') && Math.hypot(b.x - x, b.y - y) < 60) this.scare(); },
  scare() { const b = this.bird; b.state = 'fly'; b.vx = (b.x < this.S.W / 2 ? -1 : 1) * 70; b.vy = -60; b.face = Math.sign(b.vx); },
  grab(x, y) { this.breeze = { x, y, s: 0, on: true }; }, drag(x, y) { if (this.breeze) { this.breeze.x = x; this.breeze.y = y; } }, release() { if (this.breeze) this.breeze.on = false; },   // hold: a breeze blows from your pointer
  step(dt, t) { const { W, M } = this.S; this.T = t;
    this.wind = (Math.sin(t * .5) * .5 + Math.sin(t * 1.3 + 1) * .25 + Math.sin(t * .17) * .4) * .8 + ENERGY * 1.6;
    const B = this.breeze; if (B) { B.s = B.on ? Math.min(1.4, B.s + dt / 1.2) : B.s * Math.pow(.15, dt); if (!B.on && B.s < .01) this.breeze = null; }   // stronger the longer you hold
    this.gusts.forEach(g => g.t += dt); this.gusts = this.gusts.filter(g => g.t < 1.6);
    this.leaves.forEach(l => { l.open += ((l.done ? 1 : 0) - l.open) * Math.min(1, dt * 1.1);
      if (B && B.s > .05 && l.px != null) { const d = Math.hypot(l.px - B.x, l.py - B.y); if (d < 110) l.sv += (l.px > B.x ? 1 : -1) * B.s * 9 * dt * (1 - d / 110) + (Math.random() - .5) * B.s * 6 * dt; }
      if (M.in && l.px != null && !B) { const d = Math.hypot(l.px - M.x, l.py - M.y); if (d < 24) l.sv += (M.vx * .06 + M.vy * .03) * (1 - d / 24); }
      l.sv += (-l.sw * 30 - l.sv * 3.2) * dt; l.sw += l.sv * dt; });
    // the bird: perches on a twig, hops to another now and then, sometimes pecks; startled away by a click, a quick brush or a strong breeze; comes back later
    const b = this.bird, TW = this.twigs; if (!TW.length) return; b.t -= dt; b.peck = Math.max(0, b.peck - dt);
    const at = (i, v) => { const p = this.twigAt(TW[i], v); return [p[0], p[1] - 4]; };
    if (b.state === 'perch') { [b.x, b.y] = at(b.tw, b.v);
      if ((M.in && Math.hypot(M.x - b.x, M.y - b.y) < 14 && Math.hypot(M.vx, M.vy) > 6) || (B && B.s > .5 && Math.hypot(B.x - b.x, B.y - b.y) < 60)) this.scare();
      else if (b.t <= 0) { if (Math.random() < .3) { b.peck = .5; b.t = 1 + Math.random() * 2; }
        else { const j = Math.floor(Math.random() * TW.length), v = .35 + Math.random() * .5, to = at(j, v); if (Math.hypot(to[0] - b.x, to[1] - b.y) < 100) { b.state = 'hop'; b.from = [b.x, b.y]; b.to = { j, v }; b.h = 0; b.face = Math.sign(to[0] - b.x) || b.face; } b.t = 2 + Math.random() * 3; } } }
    else if (b.state === 'hop') { b.h += dt / .45; const to = at(b.to.j, b.to.v), q = Math.min(1, b.h); b.x = b.from[0] + (to[0] - b.from[0]) * q; b.y = b.from[1] + (to[1] - b.from[1]) * q - Math.sin(q * Math.PI) * 14; if (q >= 1) { b.state = 'perch'; b.tw = b.to.j; b.v = b.to.v; } }
    else if (b.state === 'fly') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 20 * dt; if (b.x < -20 || b.x > W + 20 || b.y < -20) { b.state = 'away'; b.t = 6 + Math.random() * 6; } }
    else if (b.state === 'away' && b.t <= 0) { const j = Math.floor(Math.random() * TW.length); b.state = 'land'; b.to = { j, v: .4 + Math.random() * .4 }; b.from = [Math.random() < .5 ? -16 : W + 16, 20 + Math.random() * 50]; b.h = 0; }
    else if (b.state === 'land') { b.h += dt / 1.6; const to = at(b.to.j, b.to.v), q = Math.min(1, b.h), e = 1 - Math.pow(1 - q, 2); b.face = Math.sign(to[0] - b.from[0]) || 1;
      b.x = b.from[0] + (to[0] - b.from[0]) * e; b.y = b.from[1] + (to[1] - b.from[1]) * e - Math.sin(q * Math.PI) * 18; if (q >= 1) { b.state = 'perch'; b.tw = b.to.j; b.v = b.to.v; b.t = 2; } } },
  draw(t) { const { ctx, W, H } = this.S, sky = skyNow(), nt = sky.night, d = DARK() || nt > .6;
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(sky.top)); g.addColorStop(1, css(sky.bot)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const bark = mix(d ? [104, 90, 78] : [120, 100, 84], sky.top, nt * .35), hi = mix(bark, [255, 245, 230], d ? .18 : .3), lo = mix(bark, [0, 0, 0], .3);
    // where it grows: two far hills, then a meadow the branch rises out of (its front edge is drawn over the trunk below)
    const hillC = { light: [150, 168, 150], dark: [34, 44, 46], elegant: [160, 166, 150], moody: [34, 38, 34] }[THEME] || [150, 160, 150], GY = H * .9;
    [[.74, .55, 2], [.8, .3, 5]].forEach(([yy, a2, ph]) => { ctx.fillStyle = css(mix(hillC, sky.bot, a2)); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 5; x += 5) ctx.lineTo(x, H * yy + Math.sin(x * .018 + ph) * 12 + Math.sin(x * .047 + ph * 2) * 5); ctx.lineTo(W, H); ctx.fill(); });
    const grassC = { light: [132, 156, 106], dark: [42, 58, 44], elegant: [138, 150, 112], moody: [40, 46, 38] }[THEME] || [130, 150, 110];
    const meadow = (y0, c, amp) => { ctx.fillStyle = css(c); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, y0 + Math.sin(x * .03 + 1) * amp); ctx.lineTo(W, H); ctx.fill(); };
    meadow(GY - 8, mix(grassC, sky.bot, .18), 4);
    if (!this.blades || this.blades.W !== W) { const R2 = rng(5); this.blades = { W, b: Array.from({ length: Math.round(W / 3.2) }, () => ({ x: R2() * W, h: 6 + R2() * 12, ph: R2() * 6.3, k: R2() })),
      fl: Array.from({ length: 6 }, (_, i) => ({ x: (i + .3 + R2() * .4) / 6 * W, h: 10 + R2() * 10, ph: R2() * 6.3, c: [[236, 232, 220], [226, 196, 112], [214, 166, 176], [198, 204, 236]][i % 4] })) }; }
    this.frontGrass = () => { meadow(GY, grassC, 3); const w2 = this.wind;
      this.blades.b.forEach(bl => { const y0 = GY + 2 + bl.k * (H - GY) * .6, sway = Math.sin(t * 1.6 + bl.ph) * 1.5 + w2 * 3 * (bl.h / 18); ctx.strokeStyle = css(mix(grassC, bl.k < .5 ? [0, 0, 0] : [255, 255, 230], .14 + bl.k * .1)); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(bl.x, y0); ctx.quadraticCurveTo(bl.x + sway * .4, y0 - bl.h * .6, bl.x + sway, y0 - bl.h); ctx.stroke(); });
      this.blades.fl.forEach(f => { const y0 = GY + 3, sx = Math.sin(t * 1.3 + f.ph) * 1.6 + w2 * 3, tx = f.x + sx, ty = y0 - f.h; ctx.strokeStyle = css(mix(grassC, [0, 0, 0], .2)); ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(f.x, y0); ctx.quadraticCurveTo(f.x, y0 - f.h * .5, tx, ty); ctx.stroke();
        ctx.fillStyle = css(mix(f.c, sky.top, d ? .35 : 0)); for (let k = 0; k < 5; k++) { const a3 = k / 5 * 6.283 + f.ph; ctx.beginPath(); ctx.arc(tx + Math.cos(a3) * 1.8, ty + Math.sin(a3) * 1.8, 1.5, 0, 6.283); ctx.fill(); } ctx.fillStyle = '#E8C350'; ctx.beginPath(); ctx.arc(tx, ty, 1.1, 0, 6.283); ctx.fill(); }); };
    // the branch: tapered, lit from the left, with a lighter top edge
    this.stems.slice(0, this.active || 1).forEach(st => { const N = 30, L = [], Rr = []; for (let i = 0; i <= N; i++) { const u = i / N, p = this.stemAt(st, u), q = this.stemAt(st, Math.min(1, u + .02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, w = st.w * (1 - u * .78);
        L.push([p[0] - Math.cos(ang) * w / 2, p[1] - Math.sin(ang) * w / 2]); Rr.push([p[0] + Math.cos(ang) * w / 2, p[1] + Math.sin(ang) * w / 2]); }
      const b0 = this.stemAt(st, 0); g = ctx.createLinearGradient(b0[0] - st.w, 0, b0[0] + st.w, 0); g.addColorStop(0, css(hi)); g.addColorStop(.5, css(bark)); g.addColorStop(1, css(lo));
      ctx.fillStyle = g; ctx.beginPath(); L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); Rr.reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); });
    // twigs
    ctx.lineCap = 'round';
    this.twigs.forEach(tw => { for (let i = 0; i < 10; i++) { const a = this.twigAt(tw, i / 10), b2 = this.twigAt(tw, (i + 1) / 10); ctx.strokeStyle = css(bark); ctx.lineWidth = (2.6 - i * .18) * tw.w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke(); } });
    if (this.frontGrass) this.frontGrass();
    // buds and leaves
    const bud = d ? [176, 176, 170] : [160, 160, 154], w = this.wind;
    this.leaves.forEach(l => { const tw = l.tw, p = this.twigAt(tw, Math.min(.98, l.pos)), x = p[0], y = p[1], o = l.open, eo = o * o * (3 - 2 * o);
      const ang = p[2] + l.side * (.95 - eo * .1) + Math.sin(t * 1.7 + l.ph) * (.06 + Math.abs(w) * .05) * eo + w * .1 * eo + l.sw, S = l.sz * (.5 + .5 * eo);
      l.px = x + Math.cos(ang) * S * .6; l.py = y + Math.sin(ang) * S * .6;
      const c = mix(bud, own(l.c, d ? .72 : .66, d ? .13 : .14), eo), wid = .38 + .04 * eo;   // a closed grey bud unfurls into a full leaf
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1, Math.cos(l.sw * 2.5));
      const leaf = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(S * .5, -S * wid, S * 1.1, 0); ctx.quadraticCurveTo(S * .5, S * wid, 0, 0); };
      ctx.translate(.7, 1.3); leaf(); ctx.fillStyle = 'rgba(0,0,0,.09)'; ctx.fill(); ctx.translate(-.7, -1.3);
      const lg = ctx.createLinearGradient(0, -S * .3, S * 1.1, S * .3); lg.addColorStop(0, css(mix(c, [0, 0, 0], .12))); lg.addColorStop(1, css(mix(c, [255, 255, 255], .22)));
      leaf(); ctx.fillStyle = lg; ctx.fill();
      if (eo > .3) { ctx.strokeStyle = css(mix(c, d ? [255, 255, 255] : [0, 0, 0], .12), eo * .8); ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(S * 1.0, 0); ctx.stroke(); }
      ctx.restore(); });
    // the bird
    const b = this.bird; if (b.x != null && b.state !== 'away') { const flying = b.state === 'fly' || b.state === 'land', flap = flying ? Math.sin(t * 28) : 0;
      const body = d ? [150, 132, 116] : [112, 94, 80], belly = d ? [214, 196, 172] : [226, 210, 186];
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.face * 1.35, 1.35); if (b.state === 'hop') ctx.rotate(-.15);
      ctx.fillStyle = css(mix(body, [0, 0, 0], .2)); ctx.beginPath(); ctx.moveTo(-5, -1); ctx.lineTo(-10, -3.5); ctx.lineTo(-9.5, .5); ctx.fill();
      g = ctx.createLinearGradient(0, -6, 0, 2); g.addColorStop(0, css(body)); g.addColorStop(1, css(belly)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -2, 6, 4.3, -.1, 0, 6.283); ctx.fill();
      const hy = b.peck > 0 ? 2.5 * Math.sin(b.peck / .5 * Math.PI) : 0; ctx.fillStyle = css(body); ctx.beginPath(); ctx.arc(4.6, -5.2 + hy, 3, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#E0A040'; ctx.beginPath(); ctx.moveTo(7.2, -5.6 + hy); ctx.lineTo(9.6, -4.8 + hy); ctx.lineTo(7.2, -4.2 + hy); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(5.4, -5.8 + hy, .7, 0, 6.283); ctx.fill();
      ctx.fillStyle = css(mix(body, [0, 0, 0], .15)); ctx.beginPath(); ctx.ellipse(-1, -3 - flap * 3, 4, 2.2 + Math.abs(flap) * 1.5, -.3 - flap * .6, 0, 6.283); ctx.fill();
      if (!flying) { ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(-.5, 1.8); ctx.lineTo(-.5, 4); ctx.moveTo(1.5, 1.8); ctx.lineTo(1.5, 4); ctx.stroke(); }
      ctx.restore(); }
    // shifting light: soft sun (or moon) patches and cloud shadows drifting across everything
    ctx.globalCompositeOperation = 'soft-light';
    this.lights.forEach((L, i) => { const x = W * (.5 + .7 * Math.sin(t * L.sp + L.ph)), y = H * (.45 + .4 * Math.cos(t * L.sp * .8 + L.ph * 2)), lg = ctx.createRadialGradient(x, y, 0, x, y, L.r);
      lg.addColorStop(0, L.dark ? 'rgba(0,0,0,.35)' : nt > .5 ? 'rgba(190,210,255,.3)' : 'rgba(255,236,190,.55)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); });
    ctx.globalCompositeOperation = 'source-over';
  } },


// ================= frog =================
// a frog on a lily pad in the bottom right. one fly buzzes in the sky for each assignment not yet submitted; when one is submitted the frog's tongue
// flicks out, it eats that fly, and burps up a butterfly in the course colour that flutters about the window. click the frog to hear it croak,
// click the sky and it snaps at that spot; hold and the butterflies gather to you.
frog: {
  flies: [], bugs: [], queue: [], act: null, puffs: [], blink: 0, nextBlink: 3, croak: 0,
  reset() { this.flies = []; this.bugs = []; this.queue = []; this.act = null; this.puffs = []; },
  geo() { const { W, H } = this.S, s = Math.max(.75, Math.min(1.25, Math.min(W / 190, H / 300))); const fx = W * .72, fy = H * .885;
    return { s, fx, fy, mx: fx - 29 * s, my: fy - 29 * s, ex: fx - 15 * s, ey: fy - 41 * s, reach: Math.min(W * .78, 120 * s), water: H * .8 }; },
  newFly(it) { const { W, H } = this.S; return { key: it.c + '#' + it.i, c: it.c, x: rnd(12, W - 12), y: rnd(H * .08, H * .55), vx: rnd(-20, 20), vy: rnd(-20, 20), hx: rnd(.1, .9), hy: rnd(.1, .6), ph: rnd(0, 6.28) }; },
  newBug(it, x, y) { const { W, H } = this.S; return { key: it.c + '#' + it.i, c: it.c, x: x == null ? rnd(16, W - 16) : x, y: y == null ? rnd(H * .1, H * .7) : y, vx: 0, vy: x == null ? 0 : -40, ph: rnd(0, 6.28), wa: rnd(0, 6.28), sz: rnd(.85, 1.15) }; },
  set(list) {
    const keys = new Set(list.map(it => it.c + '#' + it.i));
    this.flies = this.flies.filter(f => keys.has(f.key)); this.bugs = this.bugs.filter(b => keys.has(b.key)); this.queue = this.queue.filter(k => keys.has(k));
    list.forEach(it => { const key = it.c + '#' + it.i, f = this.flies.find(x => x.key === key), b = this.bugs.find(x => x.key === key);
      if (!it.done) { if (b) this.bugs.splice(this.bugs.indexOf(b), 1); if (!f) this.flies.push(this.newFly(it)); this.queue = this.queue.filter(k => k !== key); return; }
      if (b) return;
      if (f) { if (!this.queue.includes(key) && !(this.act && this.act.key === key)) this.queue.push(key); f.it = it; return; }   // a fly that was buzzing: the frog eats it
      this.bugs.push(this.newBug(it)); });   // already done when the week was drawn: just a butterfly
  },
  click(x, y) { const g = this.geo();
    if (Math.hypot(x - (g.fx - 8 * g.s), y - (g.fy - 22 * g.s)) < 34 * g.s) { this.croak = 1; return; }   // the frog: a croak
    this.flies.forEach(f => { const d = Math.hypot(f.x - x, f.y - y) || 1; if (d < 70) { f.vx += (f.x - x) / d * 140; f.vy += (f.y - y) / d * 140; } });
    if (!this.act && Math.hypot(x - g.mx, y - g.my) < g.reach * 1.25) this.act = { key: '', ph: 'tongue', t: 0, tx: x, ty: y }; },   // a snap at nothing
  grab(x, y) { this.gather = { x, y }; }, drag(x, y) { if (this.gather) { this.gather.x = x; this.gather.y = y; } },
  release() { this.gather = null; this.bugs.forEach(b => { const a = rnd(0, 6.28); b.vx += Math.cos(a) * 90; b.vy += Math.sin(a) * 90; }); },
  step(dt, t) { const { W, H, M } = this.S, g = this.geo(), warm = 1 + ENERGY * 2;
    // the next fly to eat, then the tongue, the gulp and the burp
    if (!this.act && this.queue.length) { const key = this.queue.shift(); if (this.flies.some(f => f.key === key)) this.act = { key, ph: 'lure', t: 0 }; }
    const A = this.act; if (A) { A.t += dt; const fly = A.key ? this.flies.find(f => f.key === A.key) : null;
      if (A.key && !fly && A.ph !== 'gulp' && A.ph !== 'burp') this.act = null;
      else if (A.ph === 'lure') { const tx = g.mx - g.reach * .62, ty = g.my - g.reach * .5, dx = tx - fly.x, dy = ty - fly.y, d = Math.hypot(dx, dy) || 1;   // the fly wanders over to the frog
        const sp = Math.min(220, (40 + A.t * 60) * (1 + Math.min(2, this.queue.length * .5)));   // a backlog: they come quicker fly.vx += (dx / d * sp - fly.vx) * Math.min(1, dt * 3); fly.vy += (dy / d * sp - fly.vy) * Math.min(1, dt * 3);
        if (Math.hypot(fly.x - g.mx, fly.y - g.my) < g.reach * .85 || A.t > (this.queue.length > 2 ? 1.6 : 3.5)) { A.ph = 'tongue'; A.t = 0; A.tx = fly.x; A.ty = fly.y; } }
      else if (A.ph === 'tongue') { if (fly) { if (A.t < .13) { A.tx = fly.x; A.ty = fly.y; } else { const u = Math.max(0, 1 - (A.t - .13) / .17); fly.x = g.mx + (A.tx - g.mx) * u; fly.y = g.my + (A.ty - g.my) * u; fly.vx = fly.vy = 0; } }
        if (A.t >= .3) { if (fly) { this.flies.splice(this.flies.indexOf(fly), 1); A.it = fly.it; A.ph = 'gulp'; A.t = 0; } else this.act = null; } }
      else if (A.ph === 'gulp' && A.t >= (this.queue.length > 2 ? .3 : .5)) { A.ph = 'burp'; A.t = 0; }
      else if (A.ph === 'burp' && A.t >= .55) { const it = A.it || { c: A.key.split('#')[0], i: +A.key.split('#')[1] };   // pop: a butterfly out of the mouth
        if (!this.bugs.some(b => b.key === A.key)) { const b = this.newBug(it, g.mx - 4 * g.s, g.my - 2 * g.s); b.vx = -50; b.vy = -70; this.bugs.push(b); }
        for (let i = 0; i < 7; i++) { const a = -2.4 + i * .28; this.puffs.push({ x: g.mx - 2, y: g.my, vx: Math.cos(a) * 34, vy: Math.sin(a) * 34, t: 0 }); }
        this.act = null; } }
    // flies: quick, jittery, each around a spot of its own that drifts
    this.flies.forEach(f => { if (A && A.key === f.key && (A.ph === 'lure' || A.ph === 'tongue')) { if (A.ph === 'lure') { f.x += f.vx * dt; f.y += f.vy * dt; } return; }
      f.ph += dt; f.hx += Math.sin(t * .3 + f.ph * .1) * .02 * dt; f.hy += Math.cos(t * .27 + f.ph * .13) * .02 * dt; f.hx = Math.max(.06, Math.min(.94, f.hx)); f.hy = Math.max(.06, Math.min(.62, f.hy));
      const tx = W * f.hx, ty = H * f.hy; f.vx += ((tx - f.x) * 1.4 + rnd(-260, 260) * warm) * dt; f.vy += ((ty - f.y) * 1.4 + rnd(-260, 260) * warm) * dt;
      if (M.in) { const dx = f.x - M.x, dy = f.y - M.y, d = Math.hypot(dx, dy) || 1; if (d < 46) { f.vx += dx / d * 300 * dt; f.vy += dy / d * 300 * dt; } }
      const sp = Math.hypot(f.vx, f.vy), mx = 75 * warm; if (sp > mx) { f.vx *= mx / sp; f.vy *= mx / sp; }
      f.vx *= Math.pow(.6, dt); f.vy *= Math.pow(.6, dt); f.x += f.vx * dt; f.y += f.vy * dt;
      f.x = Math.max(4, Math.min(W - 4, f.x)); f.y = Math.max(4, Math.min(g.water - 6, f.y)); });
    // butterflies: slow loops, a little lift with every wingbeat
    this.bugs.forEach(b => { b.ph += dt; b.wa += (Math.sin(t * .7 + b.ph) * 1.6 + Math.sin(t * 1.9 + b.ph * 2) * .8) * dt;
      let ax = Math.cos(b.wa) * 26, ay = Math.sin(b.wa) * 18 - Math.max(0, Math.sin(b.ph * 9)) * 10;
      if (this.gather) { const dx = this.gather.x - b.x, dy = this.gather.y - b.y, d = Math.hypot(dx, dy) || 1; ax += dx / d * Math.min(120, d * 2.5); ay += dy / d * Math.min(120, d * 2.5); }
      const m = 14; if (b.x < m) ax += (m - b.x) * 6; if (b.x > W - m) ax -= (b.x - W + m) * 6; if (b.y < m) ay += (m - b.y) * 6; if (b.y > H * .78) ay -= (b.y - H * .78) * 6;
      b.vx += ax * dt; b.vy += ay * dt; b.vx *= Math.pow(.4, dt); b.vy *= Math.pow(.4, dt); b.x += b.vx * dt; b.y += b.vy * dt; });
    this.puffs.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.2, dt); p.vy *= Math.pow(.2, dt); }); this.puffs = this.puffs.filter(p => p.t < .7);
    this.blink -= dt; this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = .16; this.nextBlink = rnd(2.5, 6); }
    this.croak = Math.max(0, this.croak - dt * 1.4); },
  draw(t) { const { ctx, W, H, M } = this.S, g = this.geo(), s = g.s, sky = skyNow(), A = this.act;
    const sg = ctx.createLinearGradient(0, 0, 0, g.water); sg.addColorStop(0, css(sky.top)); sg.addColorStop(1, css(sky.bot)); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, g.water + 1);
    // far shore: a soft line of trees
    const shore = DARK() ? [28, 40, 34] : { light: [128, 160, 124], elegant: [140, 156, 132], dark: [40, 56, 44], moody: [34, 44, 36] }[THEME] || [128, 160, 124];
    ctx.fillStyle = css(mix(shore, sky.bot, .35)); ctx.beginPath(); ctx.moveTo(0, g.water); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, g.water - 10 - Math.sin(x * .07) * 3 - Math.sin(x * .19 + 1) * 2.5 - (Math.sin(x * .031) + 1) * 4); ctx.lineTo(W, g.water); ctx.fill();
    // water
    const water = { light: ['#9FC2C4', '#7FA7AA'], dark: ['#10222A', '#0A161B'], elegant: ['#AFC0B8', '#94A89E'], moody: ['#121B19', '#0B110F'] }[THEME];
    const wg = ctx.createLinearGradient(0, g.water, 0, H); wg.addColorStop(0, water[0]); wg.addColorStop(1, water[1]); ctx.fillStyle = wg; ctx.fillRect(0, g.water, W, H - g.water);
    ctx.strokeStyle = DARK() ? 'rgba(170,210,210,.12)' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) { const y = g.water + 5 + i * (H - g.water) / 7, x0 = ((t * (6 + i) + i * 53) % (W + 60)) - 30; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 18 + i * 3, y); ctx.stroke(); }
    // cattails on the left, swaying
    const reed = DARK() ? [52, 70, 48] : [96, 120, 78];
    for (let i = 0; i < 5; i++) { const bx = 6 + i * 9, top = H * (.5 + (i % 3) * .07), sw = Math.sin(t * .8 + i) * 4 + (M.in && M.x < 60 ? (M.x - bx) * .05 : 0);
      ctx.strokeStyle = css(reed); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + sw * .3, (H + top) / 2, bx + sw, top); ctx.stroke();
      if (i % 2 === 0) { ctx.fillStyle = DARK() ? '#4A3424' : '#7A5236'; ctx.beginPath(); ctx.ellipse(bx + sw, top + 9, 2.6, 8, 0, 0, 6.283); ctx.fill(); }
      else { ctx.strokeStyle = css(mix(reed, [255, 255, 255], .1)); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(bx + sw * .6, top + 30); ctx.quadraticCurveTo(bx + sw + 10, top + 10, bx + sw + 14, top + 24); ctx.stroke(); } }
    // the lily pad, seen from the side
    const pad = { light: [86, 140, 98], dark: [44, 82, 58], elegant: [92, 124, 96], moody: [52, 74, 56] }[THEME], prx = 46 * s, pry = 11 * s, bob = Math.sin(t * 1.1) * 1.2;
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(g.fx + 2, g.fy + 3 + bob, prx, pry, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = css(pad); ctx.beginPath(); ctx.ellipse(g.fx, g.fy + bob, prx, pry, 0, -1.25, 4.6); ctx.lineTo(g.fx, g.fy + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = css(mix(pad, [255, 255, 255], .2), .6); ctx.lineWidth = .7; for (let v = 0; v < 6; v++) { const a = -1 + v * .95; ctx.beginPath(); ctx.moveTo(g.fx, g.fy + bob); ctx.lineTo(g.fx + Math.cos(a) * prx * .9, g.fy + bob + Math.sin(a) * pry * .9); ctx.stroke(); }
    // the frog
    this.drawFrog(ctx, g, t, bob);
    // the tongue
    if (A && A.ph === 'tongue') { const u = A.t < .13 ? A.t / .13 : Math.max(0, 1 - (A.t - .13) / .17), ex = g.mx + (A.tx - g.mx) * u, ey = g.my + (A.ty - g.my) * u;
      ctx.strokeStyle = '#D9667A'; ctx.lineCap = 'round'; ctx.lineWidth = 2.6 * s; ctx.beginPath(); ctx.moveTo(g.mx, g.my); ctx.quadraticCurveTo((g.mx + ex) / 2, (g.my + ey) / 2 + 6 * u, ex, ey); ctx.stroke();
      ctx.fillStyle = '#E27A8C'; ctx.beginPath(); ctx.arc(ex, ey, 3.2 * s, 0, 6.283); ctx.fill(); ctx.lineCap = 'butt'; }
    // flies, then butterflies in front
    this.flies.forEach(f => { const fl = Math.sin(t * 60 + f.ph * 10) * .5 + .5;
      ctx.fillStyle = DARK() ? 'rgba(230,236,240,.55)' : 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(f.x - 1.2, f.y - 1.6, 2.4, 1.2 + fl, -.5, 0, 6.283); ctx.ellipse(f.x + 1.2, f.y - 1.6, 2.4, 1.2 + (1 - fl), .5, 0, 6.283); ctx.fill();
      ctx.fillStyle = DARK() ? '#0E0E10' : '#26282A'; ctx.beginPath(); ctx.ellipse(f.x, f.y, 2.1, 1.6, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(f.x + (f.vx > 0 ? 1.8 : -1.8), f.y - .2, 1.1, 0, 6.283); ctx.fill(); });
    this.bugs.forEach(b => this.drawBug(ctx, b, t, s));
    this.puffs.forEach(p => { ctx.fillStyle = `rgba(255,255,255,${.55 * (1 - p.t / .7)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 2 + p.t * 6, 0, 6.283); ctx.fill(); });
  },
  drawFrog(ctx, g, t, bob) { const s = g.s, A = this.act, body = { light: [104, 158, 84], dark: [74, 120, 64], elegant: [110, 140, 92], moody: [76, 102, 66] }[THEME];
    const dk = mix(body, [20, 40, 20], .35), belly = mix([232, 226, 186], body, DARK() ? .45 : .2), gulp = A && A.ph === 'gulp' ? Math.sin(A.t / .5 * Math.PI) : 0;
    const sac = Math.max(this.croak > 0 ? Math.sin((1 - this.croak) * Math.PI * 3) * .5 + .5 : 0, A && A.ph === 'burp' ? Math.sin(Math.min(1, A.t / .5) * Math.PI) : 0, gulp * .3);
    const breathe = 1 + Math.sin(t * 2.2) * .015;
    ctx.save(); ctx.translate(g.fx, g.fy + bob); ctx.scale(s, s * breathe);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(-2, 0, 26, 4, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = css(dk); ctx.beginPath(); ctx.ellipse(10, -9, 15, 9, -.35, 0, 6.283); ctx.fill();   // the far back leg
    ctx.fillStyle = css(body); ctx.beginPath(); ctx.ellipse(2, -19, 21, 16, .3, 0, 6.283); ctx.fill();   // body
    ctx.fillStyle = css(mix(body, [255, 255, 255], .12)); ctx.beginPath(); ctx.ellipse(12, -8, 14, 8.5, -.25, 0, 6.283); ctx.fill();   // near back leg, folded
    ctx.fillStyle = css(dk); [[2, -27, 3.2], [9, -21, 2.4], [-2, -18, 2]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * .7, .3, 0, 6.283); ctx.fill(); });
    ctx.fillStyle = css(belly); ctx.beginPath(); ctx.ellipse(-8, -11, 11, 8, .2, 0, 6.283); ctx.fill();
    if (sac > .02) { ctx.fillStyle = `rgba(${belly[0] + 10},${belly[1] + 8},${belly[2] - 10},.92)`; ctx.beginPath(); ctx.arc(-20, -19 + sac * 2, 3 + sac * 9, 0, 6.283); ctx.fill(); }   // the throat sac
    ctx.fillStyle = css(body); ctx.beginPath(); ctx.ellipse(-14, -30, 15.5, 10.5 - gulp * 1.5, -.12, 0, 6.283); ctx.fill();   // head
    ctx.strokeStyle = css(dk); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-29, -29); ctx.quadraticCurveTo(-18, -24.5, -5, -27); ctx.stroke();   // the mouth
    ctx.fillStyle = css(mix(body, [255, 255, 255], .1)); ctx.beginPath(); ctx.moveTo(-15, -20); ctx.quadraticCurveTo(-19, -10, -21, -1.5); ctx.lineTo(-15, -1.5); ctx.quadraticCurveTo(-12, -10, -9, -18); ctx.fill();   // front leg
    ctx.fillStyle = css(dk); [-25, -21, -17].forEach((x, i) => { ctx.beginPath(); ctx.ellipse(x, -1, 2.3, 1.3, (i - 1) * .4, 0, 6.283); ctx.fill(); });
    // eyes: the far one, then the near one; they follow the fly being chased, or the nearest one, or you
    let lx = -1, ly = -.4; const tgt = A && A.key ? this.flies.find(f => f.key === A.key) : this.flies.reduce((b, f) => !b || Math.hypot(f.x - g.ex, f.y - g.ey) < Math.hypot(b.x - g.ex, b.y - g.ey) ? f : b, null);
    const M = this.S.M, P = M.in ? { x: M.x, y: M.y } : tgt; if (P) { const dx = P.x - g.ex, dy = P.y - g.ey, d = Math.hypot(dx, dy) || 1; lx = dx / d; ly = dy / d; }
    const shut = this.blink > 0 || gulp > .2 ? 1 : 0;
    [[-2, -41, 6.8, 1], [-15, -41, 6.8, 1]].forEach(([x, y, r, k]) => { ctx.fillStyle = css(k < 1 ? dk : body); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      ctx.fillStyle = k < 1 ? '#B89A3A' : '#E2C24E'; ctx.beginPath(); ctx.arc(x, y, r * .72, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(x + lx * r * .25, y + ly * r * .2, r * .42, r * .26, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .3, r * .14, 0, 6.283); ctx.fill();
      if (shut) { ctx.fillStyle = css(k < 1 ? dk : body); ctx.beginPath(); ctx.arc(x, y, r * .78, 0, 6.283); ctx.fill(); ctx.strokeStyle = css(dk); ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(x - r * .6, y + .5); ctx.quadraticCurveTo(x, y + r * .35, x + r * .6, y + .5); ctx.stroke(); } });
    ctx.restore(); },
  drawBug(ctx, b, t, s) { const c = own(b.c, DARK() ? .74 : .7, .14), lite = mix(c, [255, 255, 255], .35), f = Math.abs(Math.sin(t * 11 + b.ph * 3)), k = (5.5 + b.sz) * Math.min(1.15, s) * b.sz;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.max(-.5, Math.min(.5, b.vx * .006)));
    const wx = .25 + .75 * f;
    [-1, 1].forEach(side => { ctx.save(); ctx.scale(side * wx, 1);
      ctx.fillStyle = css(c, .95); ctx.beginPath(); ctx.ellipse(k * .55, -k * .35, k * .62, k * .5, -.5, 0, 6.283); ctx.fill();   // forewing
      ctx.fillStyle = css(mix(c, [0, 0, 0], .12), .95); ctx.beginPath(); ctx.ellipse(k * .42, k * .32, k * .4, k * .34, .5, 0, 6.283); ctx.fill();   // hindwing
      ctx.fillStyle = css(lite, .9); ctx.beginPath(); ctx.arc(k * .72, -k * .45, k * .12, 0, 6.283); ctx.fill(); ctx.restore(); });
    ctx.fillStyle = DARK() ? '#1A1A1A' : '#2E2A26'; ctx.beginPath(); ctx.ellipse(0, 0, k * .1, k * .5, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(0, -k * .45); ctx.lineTo(-k * .2, -k * .8); ctx.moveTo(0, -k * .45); ctx.lineTo(k * .2, -k * .8); ctx.stroke();
    ctx.restore(); } },

// ================= pebbles =================
// a cairn on a gravel shore by still water. each assignment is a river stone: grey on the shore until it's submitted, then it lifts onto the stack in its course colour.
// the shape of the stack is picked by the week: one tall cairn, two side by side, or legs bridged by a flat slab that carries the stack higher (and can branch again).
// click to give it a nudge (it sways and settles).
pebbles: {
  stones: [], slots: [], order: [], sway: 0, sv: 0,
  reset() { this.stones = []; this.order = []; },
  shape(n, seed) { const R = rng(seed * 7 + n), out = [];
    const sizeAt = (s0, i) => s0 * Math.max(.5, 1 - i * .075);
    const tower = (x0, y0, cnt, s0) => { let top = y0; for (let i = 0; i < cnt; i++) { const sz = sizeAt(s0, i), rx = sz * (1.05 + R() * .3), ry = sz * (.5 + R() * .1);
        out.push({ x: x0 + (R() - .5) * sz * .3, y: top - ry, rx, ry, rot: (R() - .5) * .16 }); top -= ry * 1.86; } return top; };
    const legs = (x0, y0, cnt, s0) => { let top = y0; const sp = s0 * 1.45;   // two matching legs: the same stones, mirrored, so the slab sits level
      for (let i = 0; i < cnt; i++) { const sz = sizeAt(s0 * .82, i), rx = sz * (1 + R() * .2), ry = sz * (.52 + R() * .08), j = (R() - .5) * sz * .2, r = (R() - .5) * .12;
        out.push({ x: x0 - sp + j, y: top - ry, rx, ry, rot: r }, { x: x0 + sp - j, y: top - ry, rx, ry, rot: -r }); top -= ry * 1.86; }
      // two long stones leaning on each other across the legs, their inner ends meeting in the middle: the next stack balances on that peak
      const lr = sp * .58, lry = s0 * (.36 + R() * .06), tilt = .38 + R() * .08, cy = top - lry * .8 - Math.sin(tilt) * lr * .55;
      out.push({ x: x0 - sp * .48, y: cy, rx: lr, ry: lry, rot: -tilt, lean: 1 }, { x: x0 + sp * .48, y: cy, rx: lr * (.95 + R() * .1), ry: lry, rot: tilt, lean: 1 });   // canvas angles: negative lifts the right end, so the inner ends rise and meet
      return cy - Math.sin(tilt) * lr - lry * .7; };
    const build = (x0, y0, cnt, s0, depth) => { if (cnt <= 0) return; if (cnt < 7 || depth > 1) { tower(x0, y0, cnt, s0); return; }
      const leg = Math.max(1, Math.min(3, Math.floor(cnt * .18))), top = legs(x0, y0, leg, s0); build(x0, top, cnt - leg * 2 - 2, s0 * .78, depth + 1); };
    // like real cairns on a shore: stones only ever rest on stones. one tower, or two or three side by side in a bigger week
    let pick = n <= 7 ? 'tower' : n <= 15 ? (R() < .3 ? 'tower' : 'twin') : 'trio'; const s0 = 30;
    if (pick === 'tower') tower(0, 0, n, s0);
    else if (pick === 'twin') { const a = Math.ceil(n * .56); tower(-s0 * 1.2, 0, a, s0 * .95); tower(s0 * 1.25, 0, n - a, s0 * .82); }
    else { const a = Math.ceil(n * .4), b2 = Math.ceil((n - a) * .55); tower(0, 0, a, s0); tower(-s0 * 2.3, 0, b2, s0 * .8); tower(s0 * 2.25, 0, n - a - b2, s0 * .72); }
    out.sort((a, b) => (b.y + b.ry) - (a.y + a.ry));   // fill from the ground up
    this.kind = pick; return out; },
  layout(n, seed) { const { W, H } = this.S, raw = this.shape(n, seed); this.ground = H * .82;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9; raw.forEach(p => { x0 = Math.min(x0, p.x - p.rx); x1 = Math.max(x1, p.x + p.rx); y0 = Math.min(y0, p.y - p.ry); });
    const k = Math.min(1, (W * .86) / (x1 - x0 || 1), (this.ground - H * .1) / (-y0 || 1)), cx = W / 2 - (x0 + x1) / 2 * k;
    this.slots = raw.map(p => ({ x: cx + p.x * k, y: this.ground + p.y * k, rx: p.rx * k, ry: p.ry * k, rot: p.rot, slab: p.slab }));
    this.k = k; this.cx = W / 2; },
  home(i, n, sz) { const { W, H } = this.S, R = rng(i * 31 + 7), cols = Math.max(4, Math.ceil(n / 2)), row = i % 2, col = Math.floor(i / 2);   // where a pebble waits on the sand
    return { x: W * (.08 + (col + .5) / cols * .84) + (R() - .5) * 10, y: H * (.885 + row * .06) + (R() - .5) * 4, rx: sz * (.75 + R() * .3), ry: sz * (.38 + R() * .1), rot: (R() - .5) * .5 }; },
  set(list, seed) { const n = list.length; if (seed !== this.seed || n !== this.n) { this.seed = seed; this.n = n; this.layout(n, seed || 1); }
    const keys = list.map(it => it.c + '#' + it.i), done = new Set(list.filter(it => it.done).map(it => it.c + '#' + it.i));
    this.order = this.order.filter(k => done.has(k)); list.forEach(it => { const k = it.c + '#' + it.i; if (it.done && !this.order.includes(k)) this.order.push(k); });   // the stack keeps its order: new ones go on top
    const sz = Math.max(8, Math.min(16, (this.slots[0] ? this.slots[0].ry * 1.3 : 12)));
    const old = this.stones; let wait = 0;
    this.stones = list.map((it, idx) => { const key = keys[idx], o = old.find(s => s.key === key), R = rng(idx * 97 + 13);
      const s = o || { key, c: it.c, shape: Array.from({ length: 5 }, () => R() * 6.28), bump: .06 + R() * .06, egg: .04 + R() * .1, flat: .82 + R() * .14, fly: 0 }; s.c = it.c;
      const at = this.order.indexOf(key), h = this.home(idx, n, sz);
      s.target = at > -1 && this.slots[at] ? this.slots[at] : h; s.up = at > -1;
      if (!o) { Object.assign(s, { x: s.target.x, y: s.target.y, rx: s.target.rx, ry: s.target.ry, rot: s.target.rot, wob: 0, wv: 0 }); }
      else if (o.up !== undefined && s.up && !o.was) { s.from = { x: s.x, y: s.y, rx: s.rx, ry: s.ry, rot: s.rot }; s.fly = -wait * .35; wait++; }   // just submitted: lift it onto the stack
      s.was = s.up; return s; });
    this.stones.forEach(s => { s.was = s.up; }); },
  click(x, y) { this.sv += (x < this.S.W / 2 ? 1 : -1) * .9; this.stones.forEach(s => { if (Math.hypot(s.x - x, s.y - y) < 60) s.wv += (Math.random() - .5) * 6; }); },
  step(dt, t) { this.sv += (-this.sway * 28 - this.sv * 3.2) * dt; this.sway += this.sv * dt;
    this.stones.forEach(s => { const T0 = s.target;
      if (s.from && s.fly < 1) { s.fly += dt / .8; const u = Math.max(0, Math.min(1, s.fly)), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        s.x = s.from.x + (T0.x - s.from.x) * e; s.y = s.from.y + (T0.y - s.from.y) * e - Math.sin(u * Math.PI) * 46; s.rx = s.from.rx + (T0.rx - s.from.rx) * e; s.ry = s.from.ry + (T0.ry - s.from.ry) * e; s.rot = s.from.rot + (T0.rot - s.from.rot) * e + Math.sin(u * Math.PI) * .6;
        if (s.fly >= 1) { s.from = null; s.wv += 5; this.sv += (Math.random() - .5) * .6; } return; }
      const f = Math.min(1, dt * 6); s.x += (T0.x - s.x) * f; s.y += (T0.y - s.y) * f; s.rx += (T0.rx - s.rx) * f; s.ry += (T0.ry - s.ry) * f; s.rot += (T0.rot - s.rot) * f;
      s.wv += (-s.wob * 60 - s.wv * 5) * dt; s.wob += s.wv * dt; }); },
  // a river stone, the way they look in a real cairn: flat, lit from above, darker underneath, a fine granite speckle, sometimes a pale quartz vein
  pebble(ctx, s, base, t) { const { x, y, rx, ry } = s, h = this.ground - y, sw = s.up ? this.sway * Math.max(0, h) * .004 : 0, R = rng(((s.shape[0] * 1000) | 0) + 3);
    ctx.save(); ctx.translate(x + sw * h * .5, y); ctx.rotate(s.rot + s.wob * .05 + sw);
    const egg = s.egg == null ? .06 : s.egg, flat = s.flat || .9, path = () => { ctx.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.283, r = 1 + s.bump * .7 * Math.sin(2 * a + s.shape[0]) + s.bump * .45 * Math.sin(3 * a + s.shape[1]) + s.bump * .2 * Math.sin(5 * a + s.shape[2]) + egg * Math.cos(a - (s.shape[3] || 0));
      const px = Math.cos(a) * rx * r, py = Math.sin(a) * ry * r * (Math.sin(a) > 0 ? flat * .92 : 1.05); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); };
    const dk = DARK();
    // the shadow it throws on whatever it rests on
    let g = ctx.createRadialGradient(0, ry * .75, 0, 0, ry * .75, rx * 1.05); g.addColorStop(0, `rgba(0,0,0,${dk ? .45 : .3})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, ry * .8, rx * 1.05, ry * .5, 0, 0, 6.283); ctx.fill();
    path(); ctx.fillStyle = css(base); ctx.fill(); ctx.save(); ctx.clip();
    // light from above: a pale top face, a dark underside
    g = ctx.createLinearGradient(0, -ry * 1.1, 0, ry * 1.1); g.addColorStop(0, `rgba(255,255,255,${dk ? .2 : .3})`); g.addColorStop(.42, 'rgba(255,255,255,.04)'); g.addColorStop(.62, 'rgba(0,0,0,.06)'); g.addColorStop(1, `rgba(0,0,0,${dk ? .5 : .38})`); ctx.fillStyle = g; ctx.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6);
    g = ctx.createRadialGradient(-rx * .3, -ry * .6, 0, -rx * .3, -ry * .6, rx * .8); g.addColorStop(0, `rgba(255,255,255,${dk ? .12 : .2})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6);
    // granite speckle and, on some, a quartz vein
    const nd = Math.round(rx * ry * .09); for (let i = 0; i < nd; i++) { const a = R() * 6.283, r = Math.sqrt(R()); ctx.fillStyle = R() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.16)'; ctx.fillRect(Math.cos(a) * rx * r, Math.sin(a) * ry * r, .9, .9); }
    if (R() < .4) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(.7, ry * .07); const a0 = -rx * (.6 + R() * .3), y0 = (R() - .5) * ry; ctx.beginPath(); ctx.moveTo(a0, y0); ctx.bezierCurveTo(-rx * .2, y0 + (R() - .5) * ry, rx * .2, y0 + (R() - .5) * ry, rx * (.6 + R() * .3), y0 + (R() - .5) * ry * .6); ctx.stroke(); }
    // the stone on top of it darkens it where they touch
    if (s.under) { g = ctx.createRadialGradient(s.under.dx, -ry * 1.05, 0, s.under.dx, -ry * 1.05, s.under.rx * .9); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6); }
    ctx.restore(); path(); ctx.strokeStyle = `rgba(0,0,0,${dk ? .3 : .14})`; ctx.lineWidth = .6; ctx.stroke();
    ctx.restore(); },
  draw(t) { const { ctx, W, H } = this.S, sky = skyNow(), G = this.ground || H * .82, dk = DARK();
    const sg = ctx.createLinearGradient(0, 0, 0, G); sg.addColorStop(0, css(sky.top)); sg.addColorStop(1, css(sky.bot)); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, G);
    // the far bank, then still water that mirrors the sky
    const hill = { light: [138, 150, 140], dark: [30, 36, 44], elegant: [150, 156, 146], moody: [30, 32, 30] }[THEME], WL = H * .66;
    ctx.fillStyle = css(mix(hill, sky.bot, .45)); ctx.beginPath(); ctx.moveTo(0, WL); for (let x = 0; x <= W; x += 5) ctx.lineTo(x, WL - 16 - Math.sin(x * .02 + 1) * 9 - Math.sin(x * .061) * 4); ctx.lineTo(W, WL); ctx.fill();
    const wg = ctx.createLinearGradient(0, WL, 0, G); wg.addColorStop(0, css(mix(sky.bot, hill, .25))); wg.addColorStop(1, css(mix(sky.top, [0, 0, 0], dk ? .2 : .05))); ctx.fillStyle = wg; ctx.fillRect(0, WL, W, G - WL + 2);
    ctx.strokeStyle = `rgba(255,255,255,${dk ? .08 : .3})`; ctx.lineWidth = .8; for (let k = 0; k < 7; k++) { const yy = WL + 4 + k * (G - WL) / 7, x0 = (Math.sin(t * .3 + k * 2.1) * .5 + .5) * W * .7; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + 18 + k * 4, yy); ctx.stroke(); }
    // the gravel shore: small stones, bigger and nearer at the bottom
    const sand = { light: [206, 198, 184], dark: [50, 48, 44], elegant: [200, 192, 178], moody: [40, 38, 35] }[THEME], gg = ctx.createLinearGradient(0, G - 6, 0, H);
    gg.addColorStop(0, css(mix(sand, [0, 0, 0], .1))); gg.addColorStop(1, css(sand)); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, G + 4); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, G - 3 + Math.sin(x * .05) * 2); ctx.lineTo(W + 8, H); ctx.lineTo(0, H); ctx.fill();
    if (!this.grav || this.grav.W !== W) { const R = rng(11); this.grav = { W, g: Array.from({ length: Math.round(W * .9) }, () => { const v = R(); return { x: R() * W, y: G + v * v * (H - G), r: .6 + v * 1.8, c: R(), a: R() * 3 }; }).sort((a, b) => a.y - b.y) }; }
    this.grav.g.forEach(p => { ctx.fillStyle = css(mix(sand, p.c < .5 ? [0, 0, 0] : [255, 255, 255], dk ? .08 + p.c * .06 : .05 + p.c * .07)); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.3, p.r * .8, p.a, 0, 6.283); ctx.fill(); });
    const grey = dk ? [92, 92, 90] : [158, 156, 150];
    // what rests on what: the contact shadow on each stone comes from the one right above it
    const up = this.stones.filter(s => s.up && !(s.from && s.fly < 1)); up.forEach(s => { s.under = null; }); up.forEach(a => { const b = up.find(o => o !== a && o.y < a.y && a.y - o.y < (a.ry + o.ry) * 1.25 && Math.abs(o.x - a.x) < a.rx); if (b) a.under = { dx: b.x - a.x, rx: b.rx }; });
    const S = this.stones.slice().sort((a, b) => (a.up === b.up ? 0 : a.up ? -1 : 1) || (b.y + b.ry) - (a.y + a.ry));   // the stack, ground up, then the waiting pebbles in front
    S.forEach(s => { const c = own(s.c, dk ? .62 : .66, .07), tone = s.shape[4] > 3.14 ? [12, 6, 0] : [-4, 0, 6], lifted = s.up || (s.from && s.fly > 0);
      const b = lifted ? mix(c, grey, .38) : grey.map((v, i) => v + tone[i] * .8); this.pebble(ctx, s, b.map((v, i) => v + (lifted ? tone[i] * .5 : 0)), t); });
  } },

  };
  const scene = host(cv, defs[kind]);
  let last = performance.now(), WEEK = [];
  const items = list => { const out = []; list.forEach((w, k) => { for (let i = 0; i < w.n; i++) out.push({ c: w.c, k, i, done: i < w.d }); }); return out; };
  const draw1 = () => { if (scene.S.W && scene.S.H && scene.started) { scene.step(1 / 60, T); scene.draw(T); } };
  function frame(now) { const dt = Math.min(.033, (now - last) / 1000); last = now;
    if (!STILL && scene.S.W && !document.hidden && scene.started) { T += dt * (CALM ? .6 : 1); ENERGY *= Math.pow(.35, dt); scene.step(dt * (CALM ? .6 : 1), T); scene.draw(T); scene.S.M.vx *= .8; scene.S.M.vy *= .8; }
    requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  // hues: each course keeps its own, nudged apart from any that are too close
  const paint = list => { const H0 = {}; COLS = {}; list.forEach(w => { const h = String(w.color || ''); if (/^#[0-9a-f]{6}$/i.test(h)) COLS[w.c] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }); list.forEach(w => { H0[w.c] = hueOf(w.color || '#888888'); }); const ks = Object.keys(H0);
    for (let it = 0; it < 40; it++) ks.forEach(a => ks.forEach(b => { if (a === b) return; const d = ((H0[b] - H0[a] + 540) % 360) - 180; if (Math.abs(d) < 32) { const p = (32 - Math.abs(d)) * .25 * Math.sign(d || 1); H0[a] = (H0[a] - p + 360) % 360; H0[b] = (H0[b] + p + 360) % 360; } }));
    HUE = H0; };
  return {
    setWeek(list, fresh, seed) { list = (list || []).filter(x => x && x.c && x.n > 0); paint(list); WEEK = list;
      if (fresh) { if (scene.reset) scene.reset(); else { if (scene.flies) scene.flies = []; if (scene.pads) scene.pads = []; if (scene.leaves) scene.leaves = []; } }
      const L = items(list); if (!scene.S.W) { scene.pending = [L, seed]; return; } scene.set(L, seed); scene.started = true; if (STILL) { for (let i = 0; i < 30; i++) draw1(); } },
    setTheme(t) { THEME = t === 'default' ? 'dark' : t; if (STILL) draw1(); },
    setStill(v) { STILL = !!v; if (STILL) draw1(); },
    setCalm(v) { CALM = !!v; },
    kick(a) { if (!CALM) ENERGY = Math.min(1.5, ENERGY + Math.abs(a || 0)); },
  };
}
window.Nature = { create };
})();
