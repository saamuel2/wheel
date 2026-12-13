// A small QR code maker for one job: the "open it on your phone" step at the end of the tour.
// Byte mode, error correction level M, versions 1–6 (up to 106 bytes: plenty for a link). QR.svg(text) → an <svg> string.
// Follows ISO/IEC 18004: Reed–Solomon over GF(256) (poly 0x11D), the usual function patterns, all 8 masks scored.
(function (root) {
  // version: [ec codewords per block, blocks, data codewords per block]  (level M; versions 1–6 have equal blocks)
  const EC = { 1: [10, 1, 16], 2: [16, 1, 28], 3: [26, 1, 44], 4: [18, 2, 32], 5: [24, 2, 43], 6: [16, 4, 27] };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  function divisor(deg) { const r = new Array(deg).fill(0); r[deg - 1] = 1; let rt = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = mul(r[j], rt); if (j + 1 < deg) r[j] ^= r[j + 1]; } rt = mul(rt, 2); } return r; }
  function remainder(data, div) { const r = new Array(div.length).fill(0);
    data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }); return r; }
  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  function make(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    let ver = 1; while (ver <= 6 && EC[ver][1] * EC[ver][2] * 8 < 4 + 8 + bytes.length * 8) ver++;
    if (ver > 6) throw new Error('too long for a qr code here');
    const [ecn, nb, nd] = EC[ver], cap = nb * nd;
    // data bits: mode 0100, 8-bit length, the bytes, a terminator, then pad bytes
    const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    for (let p = 0; cw.length < cap; p++) cw.push(p % 2 ? 0x11 : 0xEC);
    // blocks + error correction, interleaved
    const div = divisor(ecn), blocks = [];
    for (let b = 0; b < nb; b++) { const d = cw.slice(b * nd, (b + 1) * nd); blocks.push({ d, e: remainder(d, div) }); }
    const all = []; for (let i = 0; i < nd; i++) blocks.forEach(B => all.push(B.d[i])); for (let i = 0; i < ecn; i++) blocks.forEach(B => all.push(B.e[i]));

    const n = ver * 4 + 17, M = [...Array(n)].map(() => new Array(n).fill(false)), F = [...Array(n)].map(() => new Array(n).fill(false));
    const set = (x, y, v) => { M[y][x] = v; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }   // timing
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    const al = ALIGN[ver]; al.forEach((ay, i) => al.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => { const data = (0 << 3) | mask; let r = data; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((data << 10) | r) ^ 0x5412;   // level M = 00
      for (let i = 0; i <= 5; i++) set(8, i, bit(b, i)); set(8, 7, bit(b, 6)); set(8, 8, bit(b, 7)); set(7, 8, bit(b, 8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(b, i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(b, i)); set(8, n - 8, true); };
    format(0);   // reserves the format areas before the data goes in
    let k = 0;   // data: two-column zigzag from the bottom right, skipping the timing column
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5;
      for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - v : v;
        if (!F[y][x] && k < all.length * 8) { M[y][x] = bit(all[k >>> 3], 7 - (k & 7)); k++; } } }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
    const apply = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; };
    const score = () => { let s = 0, dark = 0;
      for (let a = 0; a < 2; a++) for (let i = 0; i < n; i++) { let run = 1; for (let j = 1; j < n; j++) { const p = a ? M[j - 1][i] : M[i][j - 1], q = a ? M[j][i] : M[i][j]; if (p === q) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) s += 3; }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (M[y][x]) dark++;
      return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
    let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { apply(m); format(m); const s = score(); if (s < low) { low = s; best = m; } apply(m); }
    apply(best); format(best);
    return M;
  }
  function svg(text, opts) {
    const M = make(text), n = M.length, q = 4, o = opts || {}; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (M[y][x]) d += `M${x + q} ${y + q}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges"${o.label ? ` role="img" aria-label="${String(o.label).replace(/"/g, '&quot;')}"` : ''}><rect width="100%" height="100%" fill="${o.bg || '#fff'}"/><path d="${d}" fill="${o.fg || '#000'}"/></svg>`;
  }
  root.QR = { make, svg };
  if (typeof module !== 'undefined') module.exports = root.QR;
})(typeof window !== 'undefined' ? window : globalThis);
