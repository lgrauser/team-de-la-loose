/* Team de la Loose : tous les dessins, en pixel art par code. Expose window.Sprites (contrat : section 12). */
(() => {
'use strict';

/* ---------- Palette ---------- */
const INK = '#2a0d3a', BLANC = '#ffffff';
const CY = ['#1b62ad', '#37a3ea', '#86d6ff', '#e4f8ff'];   // ombre, base, clair, reflet
const RO = ['#a92a6c', '#e0508f', '#ff93bd', '#ffd3e4'];
const VI = ['#43124f', '#7b2a82', '#a94fb0', '#d590da'];
const HEROS = ['presque', 'mouais', 'oups'], EXPRESSIONS = ['fier', 'vol', 'sonne', 'coin'];
// teint (ombre, base, clair, rougeur), cheveux (ombre, base, clair, éclat), barbe (ombre, base, clair)
const GENS = [
  { peau: ['#bd6f56', '#e7a182', '#fbc9ab', '#d9836c'], chev: ['#77655f', '#9c8478', '#b9a294', '#cdbcb0'], barbe: ['#5d4c47', '#8a7670', '#c3b7b0'] },
  { peau: ['#c67a58', '#f0ae86', '#ffd2ae', '#e58f72'], chev: ['#54321f', '#8f5d35', '#c8904c', '#f3cc7c'], barbe: ['#54321f', '#8f5d35', '#c8904c'] },
  { peau: ['#b16a4b', '#dc9870', '#f6bf98', '#cd7b5d'], chev: ['#2b1a17', '#493028', '#6b4a3a', '#83604b'], barbe: ['#2d1b17', '#4b3127', '#74503d'] }
];
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- Calque de pixels : une grille de couleurs, sans anticrénelage ---------- */
class Calque {
  constructor(w, h, tx = 0, ty = 0, s = 1) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.tx = tx; this.ty = ty; this.s = s; this.garde = false; }
  neuf() { return new Calque(this.w, this.h, this.tx, this.ty, this.s); }
  set(x, y, c) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.garde && !this.d[i]) return; this.d[i] = c; }
  // rectangle, ellipse, polygone, trait : coordonnées du dessin (translation et échelle du calque appliquées)
  r(x, y, w, h, c) { x = Math.round(x * this.s + this.tx); y = Math.round(y * this.s + this.ty); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  pts(c, ...p) { for (let i = 0; i < p.length; i += 2) this.r(p[i], p[i + 1], 1, 1, c); return this; }
  e(cx, cy, rx, ry, c) {
    cx = cx * this.s + this.tx; cy = cy * this.s + this.ty; rx *= this.s; ry *= this.s;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.set(x, y, c);
    return this;
  }
  p(q, c) {
    const n = q.length / 2, X = [], Y = []; for (let i = 0; i < n; i++) { X.push(q[2 * i] * this.s + this.tx); Y.push(q[2 * i + 1] * this.s + this.ty); }
    for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(this.h - 1, Math.max(...Y)); y++) {
      const k = [], v = y + .5; for (let i = 0, j = n - 1; i < n; j = i++) if (Y[i] > v !== Y[j] > v) k.push(X[i] + (v - Y[i]) / (Y[j] - Y[i]) * (X[j] - X[i]));
      k.sort((a, b) => a - b); for (let i = 0; i + 1 < k.length; i += 2) for (let x = Math.ceil(k[i] - .5); x + .5 < k[i + 1]; x++) this.set(x, y, c);
    }
    return this;
  }
  // trait épais, largeur w0 -> w1 ; plus de 2 points : courbe lissée
  l(q, w0, w1, c, dx = 0, dy = 0) {
    let P = []; for (let i = 0; i < q.length; i += 2) P.push([q[i] * this.s + this.tx + dx, q[i + 1] * this.s + this.ty + dy]);
    if (P.length > 2) { const o = P, R = []; for (let i = 0; i < o.length - 1; i++) { const a = o[Math.max(0, i - 1)], b = o[i], d = o[i + 1], e = o[Math.min(o.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6, f = z => .5 * (2 * b[z] + (d[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * d[z] - e[z]) * t * t + (3 * b[z] - a[z] - 3 * d[z] + e[z]) * t * t * t); R.push([f(0), f(1)]); } } R.push(o[o.length - 1]); P = R; }
    w0 *= this.s / 2; w1 *= this.s / 2; const n = P.length - 1, m = Math.max(w0, w1) + 1, vu = new Set;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-6;
      for (let y = Math.floor(Math.min(ay, by) - m); y <= Math.max(ay, by) + m; y++) for (let x = Math.floor(Math.min(ax, bx) - m); x <= Math.max(ax, bx) + m; x++) {
        const t = Math.max(0, Math.min(1, ((x + .5 - ax) * (bx - ax) + (y + .5 - ay) * (by - ay)) / L)), rr = w0 + (w1 - w0) * (i + t) / n, k = y * 4096 + x;
        if (!vu.has(k) && (x + .5 - ax - t * (bx - ax)) ** 2 + (y + .5 - ay - t * (by - ay)) ** 2 <= rr * rr) { vu.add(k); this.set(x, y, c); }
      }
    }
    return this;
  }
  // dessin en lettres : une lettre par pixel, « . » = vide
  t(x, y, rangs, carte) { x = Math.round(x + this.tx); y = Math.round(y + this.ty); rangs.forEach((g, j) => { for (let i = 0; i < g.length; i++) if (g[i] !== '.' && carte[g[i]]) this.set(x + i, y + j, carte[g[i]]); }); return this; }
  // peindre seulement sur ce qui existe déjà
  dans(f) { this.garde = true; f(this); this.garde = false; return this; }
  contour(c, n = 1) {
    while (n--) { const s = this.d.slice(), w = this.w; for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!s[i] && (x && s[i - 1] || x < w - 1 && s[i + 1] || s[i - w] || s[i + w])) this.d[i] = c; } }
    return this;
  }
  pose(o, dx = 0, dy = 0) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.d[y * o.w + x]; if (c) this.set(x + dx, y + dy, c); } return this; }
  toile() {
    const c = toile(this.w, this.h), g = c.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w;) { const k = this.d[y * this.w + x]; let n = 1; while (x + n < this.w && this.d[y * this.w + x + n] === k) n++; if (k) { g.fillStyle = k; g.fillRect(x, y, n, 1); } x += n; }
    return c;
  }
}
// membre en tissu brillant : ombre, base, clair puis filet de reflet, lumière venue du haut à gauche
function tube(c, q, w0, w1, P) {
  c.l(q, w0, w1, P[0]);
  if (w0 * c.s < 6) { c.l(q, w0 * .66, w1 * .66, P[1], -.6, -.4); c.l(q, .9 / c.s, .9 / c.s, P[2], -1, -.7); return c; }
  c.dans(() => { c.l(q, w0 * .8, w1 * .8, P[1], -1, -1); c.l(q, w0 * .34, w1 * .3, P[2], -w0 * c.s * .17, -1); c.l(q, 1.1 / c.s, 1.1 / c.s, P[3], -w0 * c.s * .2, -1); });
  return c;
}

/* ---------- Grandes têtes (portraits et affiche), environ 30 cellules de large ---------- */
function yeux(c, x, y, w, expr, G, plis, n) {
  if (expr === 'sonne') { c.pts(INK, x, y - 2, x + 1, y - 1, x + 2, y, x + 3, y + 1, x + 4, y + 2, x + 4, y - 2, x + 3, y - 1, x + 1, y + 1, x, y + 2); return; }
  if (expr === 'coin' && n) { c.r(x + 1, y, w - 1, 1, INK).pts(INK, x, y + 1, x + w, y + 1); c.r(x + 1, y + 2, w - 1, 1, G.peau[0]); return; }
  const h = expr === 'vol' ? 3 : 2, y0 = y - (h - 2);
  c.r(x, y0 - 1, w, 1, G.oeil || '#5a2c2a'); c.r(x, y0, w, h, '#fff6ee'); c.r(x + (w >> 1) - 1 + (G.reg || 0), y0, 2, h, '#33201f'); c.pts('#ffffff', x + (w >> 1) - 1 + (G.reg || 0), y0);
  if (plis) c.r(x + 1, y + 2, w - 1, 1, G.peau[0]);
}
function tete(c, i, expr) {
  const G = GENS[i], [so, sk, sh, sr] = G.peau, [h0, h1, h2, h3] = G.chev, [b0, b1, b2] = G.barbe, vol = expr === 'vol', ko = expr === 'sonne', hb = vol ? -1 : 0;
  const L = c.neuf();
  if (i === 0) {
    L.p([10, 32, 31, 32, 28.4, 50, 24, 56, 12, 50], so); L.p([10, 32, 17, 36, 20, 50, 12, 48], sk); L.contour(INK); c.pose(L);
    const T = c.neuf(); T.e(6.6, 28.2, 2.8, 4.7, sk); T.dans(() => { T.e(7.4, 29, 1.5, 3, so); T.pts(sh, 4, 26, 4, 27, 5, 25); });
    T.p([6.4, 22, 6.9, 17.5, 9.8, 11.4, 14.7, 8.4, 20.4, 7.4, 26.1, 8.1, 30.2, 11.4, 33, 16.3, 34.2, 21.2, 33.8, 27.8, 32.2, 35, 28.8, 42.4, 25.3, 46.4, 22, 46.4, 16.3, 43.3, 12.2, 39.2, 9.4, 32.7, 8, 27], sk);
    T.dans(() => {
      T.p([30, 11, 35, 16, 35, 36, 31, 36, 32, 27, 31, 18], so);
      T.p([5, 27, 6, 14, 10, 9, 14, 7, 12, 12, 10.4, 17, 10, 23, 9.6, 27], h1); T.p([5, 27, 6, 17, 8.4, 17, 8, 27], h0);       // cheveux ras, gris
      T.pts(h1, 13, 11, 12, 14, 14, 10, 11, 18, 11, 21, 12, 17); T.pts(h2, 9, 13, 10, 11, 9, 16, 9, 19);
      T.e(19, 12.6, 5, 2.4, sh); T.e(26, 13, 2.4, 1.6, sh); T.r(16, 16, 11, 1, sr);                     // front, une ride
      T.e(14, 26.6, 2.4, 1.6, sh); T.r(13, 28, 4, 1, sr);
    });
    T.dans(() => {                                                                                                              // barbe courte poivre et sel
      T.p([8, 26, 10.4, 28, 12, 31.4, 15.4, 33.6, 17.4, 30.6, 23.7, 29.6, 26, 30.4, 28, 30.2, 32, 32.6, 33.2, 28.6, 36, 28, 34, 38, 29, 48, 20, 48, 11, 41, 7, 33], b1);
      T.p([8, 29, 11, 34, 14, 40, 20, 44, 27, 45, 32, 37, 35, 30, 34, 40, 28, 49, 19, 49, 10, 42, 7, 34], b0);
      for (let y = 30; y < 47; y++) for (let x = 9; x < 34; x++) { const q = hash(x, y + 7); if (T.d[(y + T.ty) * T.w + x + T.tx] === b1 && q > .66 || T.d[(y + T.ty) * T.w + x + T.tx] === b0 && q > .8) T.pts(q > .9 ? '#ded5cf' : b2, x, y); }
      T.e(24.6, 41.6, 3.6, 2.4, b2); T.pts(b1, 23, 41, 26, 42, 25, 40);
    });
    // nez, sourcils droits
    T.r(25, 22, 1, 5, sh).r(24, 23, 1, 4, sh).r(27, 23, 1, 4, so).e(25.4, 27.6, 2.6, 1.6, sr).r(23, 29, 5, 1, so).pts(sh, 24, 26, 25, 26);
    T.r(16, 19 + hb, 7, 1, b0).r(17, 18 + hb, 5, 1, b1).r(28, 20 + hb, 6, 1, b0).r(29, 19 + hb, 4, 1, b1);
    yeux(T, 17, 22, 5, expr, G, 1, 0); yeux(T, 28, 23, 5, expr, G, 1, 1);
    if (vol) { T.r(19, 33, 9, 4, '#6d1c2a').r(20, 33, 7, 1, '#fff').r(21, 36, 5, 1, '#d9606a'); }
    else if (ko) T.pts('#8d2f33', 18, 35, 19, 34, 20, 34, 21, 35, 22, 36, 23, 36, 24, 35, 25, 34, 26, 34, 27, 35, 28, 36);
    else T.r(19, 34, 9, 1, '#84303a').pts('#84303a', 18, 33, 17, 32, 28, 33, 29, 32, 30, 31).r(20, 35, 7, 1, '#e58f80').r(21, 36, 5, 1, b0).pts(so, 16, 31, 31, 30);
    T.contour(INK);
    // lunettes de soleil posées sur le crâne
    const V = '#1a1d2c', v1 = '#4f6394', v2 = '#8ea6d6';
    T.l([12.4, 6, 9.4, 11, 7.2, 18.4], 1.5, 1.4, V).l([35.4, 10, 35.4, 13, 34.6, 18], 1.4, 1.3, V);
    T.e(17.6, 6.2, 5.9, 3.2, V).e(30.6, 8.6, 5.2, 3.1, V).l([22.6, 5.6, 25, 5.4, 27, 7], 1.7, 1.7, V);
    T.e(17.6, 6.3, 4.6, 2, v1).e(30.6, 8.7, 3.9, 1.9, v1).r(15, 5, 4, 1, v2).r(14, 6, 2, 1, v2).r(29, 7, 3, 1, v2).pts('#e8f0ff', 15, 5, 29, 7);
    c.pose(T);
  } else if (i === 1) {
    // chignon, derrière
    const B = c.neuf(); B.e(35, 13, 5.4, 7, h2); B.dans(() => { B.e(37.6, 16, 3.4, 5, h1); B.l([31, 8, 35, 9, 38, 14], 1.2, 1.2, h3); B.l([31, 11, 34, 13, 36, 18], 1.2, 1.2, h3); B.l([33, 7, 38, 10, 39, 15], 1, 1, h0); B.l([31, 13, 33, 16, 34, 20], 1, 1, h0); }); B.contour(INK); c.pose(B);
    L.p([13.5, 34, 30.5, 28, 29.6, 48, 26, 50, 14, 46], sk); L.dans(() => L.p([13, 36, 20, 38.4, 26, 36, 31, 30, 31, 56, 27, 54, 24, 44, 14, 41], so)); L.contour(INK); c.pose(L);
    const T = c.neuf();
    T.p([7.3, 10, 6.2, 15, 5.9, 19, 6, 24, 6.1, 28, 7.8, 32, 9.8, 35.6, 13, 37.7, 18.8, 37.1, 25.3, 34.4, 30, 29.4, 33, 22, 28, 10, 18.8, 6, 12.2, 6.4], sk);
    T.dans(() => {
      T.p([19, 38, 25, 32, 28.4, 25, 29, 20, 34, 21, 31, 31, 25, 37], so); T.e(12.6, 11.4, 4.2, 2.6, sh); T.e(19.4, 24.2, 3.2, 2, sh); T.e(20.6, 25.8, 2.8, 1.4, '#ea9d7b'); T.e(13, 34.6, 2.6, 1.2, sh);
    });
    // cheveux tirés en arrière
    T.p([6.8, 11, 9, 6.1, 13.9, 3.9, 19.6, 3.2, 27, 4.2, 32.7, 6.5, 35.5, 11.4, 36.2, 18, 35.6, 24.5, 34.4, 30, 32.6, 33.5, 30.4, 35, 29.8, 29, 28.8, 21, 25.6, 17, 22.4, 11, 18, 7.6, 12.2, 7.6], h1);
    T.dans(() => {
      T.l([9, 7, 15, 4.6, 22, 6, 28, 12, 33, 19], 1, 1, h0); T.l([13, 6.6, 19, 6, 25, 11, 29, 18, 33, 22], 1.1, 1.1, h0); T.p([28.6, 21, 26, 17, 24, 13, 28, 16, 32, 20], h0);
      T.l([14, 4.6, 21, 4.4, 28, 8, 33, 14], 1.5, 1.3, h2); T.l([20, 7, 25, 9, 30, 15, 35, 19], 1.2, 1.2, h2); T.l([22, 4.4, 29, 6.4, 34, 12], 1.2, 1.2, h3); T.l([25, 11, 29, 15, 34, 20], 1, 1, h3);
      T.l([34.6, 22, 33.6, 28, 32, 33], 1.4, 1.2, h2); T.l([31, 30, 31, 35], 1.4, 1, h0);
    });
    T.e(31, 24.6, 2.8, 4.6, sk); T.e(31.4, 25, 1.4, 2.8, so); T.pts(sh, 29, 22, 29, 23, 30, 21); T.pts('#fff2b0', 30, 29);
    // sourcil levé, nez, sourire en coin
    T.r(14, 14 + hb, 5, 1, h0).pts(h0, 13, 15 + hb, 12, 16 + hb, 19, 15 + hb, 20, 16 + hb); T.r(7, 19 + hb, 2, 1, h0).pts(h0, 9, 20 + hb);
    T.r(10, 18, 1, 6, sh).r(9, 22, 2, 3, sh).pts(so, 12, 18, 12, 19, 11, 20, 12, 21, 12, 22, 13, 23, 13, 24, 8, 24).r(9, 25, 4, 1, '#a95f45').pts('#a95f45', 8, 25).r(9, 26, 3, 1, so);
    yeux(T, 14, 18, 5, expr, { ...G, reg: -1, oeil: INK }, 0, 1); if (!ko && !(expr === 'coin')) T.pts(INK, 19, 17); T.r(14, 17 - (vol ? 1 : 0), ko || expr === 'coin' ? 0 : 6, 1, INK);
    if (ko) T.dans(() => T.pts(INK, 6, 21, 7, 22, 8, 23, 8, 21, 6, 23)); else T.dans(() => T.r(6, 21, 3, 1, INK).pts('#fff6ee', 6, 22, 8, 22).pts('#33201f', 7, 22, 7, 23));
    const lv = '#b04a48';
    if (vol) T.e(12.5, 30, 3.4, 2.6, '#6d1c2a').r(11, 28, 4, 1, '#fff').r(11, 31, 3, 1, '#d9606a');
    else T.r(8, 30, 5, 1, lv).r(13, 29, 3, 1, lv).pts(lv, 16, 28, 17, 28, 18, 27).pts(so, 19, 26, 19, 27, 19, 25).r(9, 31, 5, 1, '#da7d6e').r(10, 32, 3, 1, '#e89583').r(10, 33, 3, 1, so);
    T.contour(INK); c.pose(T);
  } else {
    L.p([13, 34, 34, 28, 35.4, 48, 23, 58, 16.6, 52], sk); L.dans(() => L.p([14, 38, 24, 44, 34, 34, 36, 40, 27, 50, 21, 50], so)); L.contour(INK); c.pose(L);
    const T = c.neuf(); T.e(9.6, 32.6, 2, 3.4, so); T.e(35.4, 26.6, 2.7, 4.7, sk); T.dans(() => { T.e(35.4, 27, 1.4, 2.8, so); T.pts(sh, 37, 24, 37, 25); });
    T.p([6.8, 17, 7.3, 11, 12.2, 8, 18.8, 6.8, 25.3, 8, 30.2, 12.9, 33, 21.2, 34.9, 27.8, 34.5, 34.3, 31.2, 39.2, 26, 42.6, 20.4, 43.2, 15.4, 40.4, 12, 34.3, 9, 27.8, 7.3, 22], sk);
    T.dans(() => {
      T.p([31, 14, 36, 22, 35, 30, 31.4, 24, 29.6, 17], so); T.e(17, 12.4, 5, 2.2, sh); T.e(24.6, 12.8, 2, 1.4, sh); T.r(13, 15, 5, 1, sr).r(18, 14, 6, 1, sr);
      T.e(12.6, 26, 2.6, 2, sr); T.e(12.6, 25.2, 1.8, 1, sh); T.e(28.6, 22.6, 2.8, 1.8, sr); T.e(28.4, 21.8, 2, 1, sh);
    });
    T.p([6, 19.4, 6.2, 13, 8.6, 8.6, 13, 5.7, 17, 4.6, 21, 4.6, 25, 6, 29.8, 9.6, 33.4, 15, 34.6, 22.4, 32.6, 21.6, 30.8, 15.6, 26.4, 10.4, 19, 8.8, 12.6, 10.2, 9.2, 13.8, 7.8, 19.4], h1);
    T.dans(() => { T.p([30, 10, 35, 15, 36, 24, 33, 22, 31.6, 15], h0); T.l([9, 10, 14, 7, 20, 6], 1.4, 1.2, h2); for (let k = 0; k < 9; k++) T.r(10 + k * 2.3, 5 + hash(k, 3) * 3, 1, 2, k & 1 ? h3 : h0); });
    T.dans(() => {                                                                                                             // barbe brune fournie, bien taillée
      T.p([8.6, 26.6, 10.6, 29.6, 13, 31, 15.6, 28, 19.4, 25.6, 22, 26, 25.6, 24.8, 28.6, 26.6, 31.2, 24.4, 32.8, 19, 36, 20, 36, 36, 31, 41, 26, 44, 20, 44, 14, 41, 11, 34], b1);
      T.p([9, 29, 12.4, 35, 16, 40, 22, 41.4, 29, 38, 34, 30, 36, 30, 36, 38, 27, 45, 19, 45, 13, 41, 10, 34], b0);
      T.l([31, 26.6, 32, 30, 29.6, 34.6], 1.4, 1, b2); T.l([13.4, 33, 16, 36.6, 20, 38], 1.2, 1, b2);
      for (let k = 0; k < 46; k++) { const x = 11 + Math.floor(hash(k, 1) * 23), y = 28 + Math.floor(hash(k, 2) * 14), q = T.d[(y + T.ty) * T.w + x + T.tx]; if (q === b1) T.r(x, y, 1, 2, k % 3 ? b0 : b2); }
    });
    T.r(18, 18, 1, 5, sh).r(19, 18, 1, 4, sh).r(21, 18, 1, 5, so).e(19.8, 23.6, 2.6, 1.6, sr).pts(sh, 18, 23, 19, 22).r(18, 25, 4, 1, so);
    T.r(11, 18 + hb, 6, 1, h1).pts(h1, 10, 19 + hb, 12, 17 + hb, 13, 17 + hb, 14, 17 + hb, 15, 17 + hb).r(22, 15 + hb, 6, 1, h1).pts(h1, 28, 16 + hb).r(23, 14 + hb, 4, 1, h1);
    yeux(T, 12, 21, 5, expr, G, 1, 0); yeux(T, 23, 18, 5, expr, G, 1, 1); if (!ko) T.pts(so, 10, 22, 29, 18, 29, 20);
    // grand sourire
    if (vol) T.p([15.6, 29.6, 27, 26.8, 26.6, 31.6, 23, 35, 18, 35], '#6d1c2a').p([16.4, 29.6, 26.6, 27, 26, 29.4, 17, 31.6], '#fff').e(21.6, 33.6, 2.4, 1, '#d9606a');
    else if (ko) T.p([16, 30, 27, 28, 26, 32, 18, 33.6], '#6d1c2a').p([17, 30, 26.4, 28.4, 25.6, 30.4, 18, 31.8], '#fff').pts('#6d1c2a', 21, 29, 21, 30, 21, 31);
    else T.p([14.8, 29, 17, 29.6, 26, 27, 28.6, 26, 27, 30.4, 23.4, 33.2, 19, 33.8, 16.4, 32.2], '#7d2630').p([16, 30, 27, 26.8, 25.8, 29.6, 22.6, 31.6, 18, 32], '#fff').l([18, 33.6, 23, 33, 25.6, 31], 1.1, 1.1, '#d98474');
    T.contour(INK); c.pose(T);
  }
}

/* ---------- Bustes : tracés en pixels de l'autocollant, à l'échelle 0,4 ---------- */
const BUSTE = [
  { o: [175, 65], col: [186, 170, 205, 178, 226, 196, 243, 186, 247, 197, 236, 212, 214, 206, 181, 192],
    t: [183, 184, 160, 194, 147, 212, 144, 240, 148, 268, 143, 285, 150, 315, 149, 335, 138, 352, 124, 372, 118, 398, 118, 440, 262, 440, 262, 216, 245, 200],
    y: [143, 250, 145, 212, 160, 192, 185, 182, 202, 212, 226, 216, 242, 196, 266, 214, 266, 236, 232, 225, 212, 229, 192, 244, 180, 262, 150, 270],
    z: [166, 191, 183, 185, 209, 204, 199, 213, 182, 204], b: [140, 290, 152, 268, 185, 253, 215, 253, 235, 262, 243, 284, 243, 302, 222, 290, 200, 280, 175, 283, 146, 302],
    s: [227, 286, 234, 310, 226, 340, 203, 360, 168, 373, 146, 394, 138, 445], zip: [234, 206, 245, 240, 250, 272, 248, 310, 240, 350],
    r: [[215, 236, 196, 246, 188, 254], [172, 296, 196, 298, 206, 312], [160, 316, 188, 318, 200, 326], [160, 335, 186, 338], [142, 362, 165, 356, 190, 344], [176, 398, 170, 418, 172, 440]],
    haut: [[160, 232, 132, 268, 106, 292], [104, 284, 122, 240, 142, 192], [156, 170]], lum: [[168, 300, 162, 345, 142, 378], [172, 390, 174, 440]], dos: [264, 246], bas: [[158, 232, 132, 288, 124, 328], [124, 322, 130, 360, 140, 392], [143, 408]], cap: [160, 222, 26, 25] },
  { o: [262, 95], col: [292, 200, 312, 208, 334, 208, 349, 203, 352, 212, 344, 230, 330, 226, 296, 218],
    t: [296, 214, 284, 226, 278, 248, 289, 272, 300, 300, 299, 332, 277, 360, 253, 388, 246, 412, 246, 440, 386, 440, 380, 385, 383, 340, 388, 300, 384, 262, 374, 240, 362, 230, 350, 214],
    y: [274, 262, 281, 230, 297, 220, 325, 226, 345, 222, 364, 230, 382, 246, 384, 260, 360, 246, 340, 240, 320, 248, 306, 264, 285, 268],
    z: [297, 226, 324, 228, 307, 246], b: [296, 300, 312, 284, 334, 283, 352, 291, 362, 312, 352, 320, 330, 310, 298, 320],
    s: [346, 305, 353, 326, 342, 352, 315, 370, 280, 386, 263, 406, 257, 445], zip: [344, 222, 358, 250, 371, 282, 372, 330, 362, 390],
    r: [[345, 256, 324, 262, 314, 274], [320, 322, 334, 328, 337, 340], [310, 338, 324, 344], [296, 356, 314, 354], [300, 398, 293, 418, 294, 440], [377, 288, 378, 310]],
    haut: [[300, 262, 291, 300, 282, 334], [276, 334, 274, 292, 279, 250], [283, 228]], lum: [[322, 320, 316, 345, 290, 366], [296, 392, 296, 440]], dos: [372, 254], bas: [[296, 256, 278, 300, 270, 334], [270, 328, 274, 362, 286, 390], [290, 404]], cap: [296, 254, 17, 20] },
  { o: [345, 65], col: [384, 190, 404, 206, 418, 186, 443, 169, 454, 182, 436, 198, 412, 212, 402, 214, 388, 202],
    t: [388, 196, 374, 212, 362, 236, 370, 262, 386, 300, 384, 345, 370, 380, 364, 440, 524, 440, 522, 392, 511, 356, 497, 325, 497, 290, 503, 262, 506, 205, 486, 188, 452, 180],
    y: [358, 246, 373, 210, 388, 192, 402, 208, 430, 200, 448, 178, 484, 184, 510, 204, 508, 236, 470, 244, 452, 230, 425, 217, 396, 222, 376, 240],
    z: [430, 196, 455, 178, 484, 188, 466, 198, 446, 204], b: [413, 264, 426, 243, 450, 238, 475, 246, 508, 262, 502, 280, 470, 266, 446, 273, 432, 296, 414, 304],
    s: [429, 285, 425, 310, 438, 336, 466, 356, 496, 380, 513, 406, 519, 445], zip: [402, 212, 395, 245, 397, 290, 409, 335, 420, 372],
    r: [[384, 242, 390, 236], [424, 226, 440, 234], [448, 286, 470, 280, 482, 284], [446, 304, 470, 300], [452, 322, 472, 322, 484, 330], [470, 398, 484, 416, 486, 440], [392, 372, 386, 400]],
    haut: [[488, 226, 522, 250, 550, 262], [552, 254, 532, 206, 504, 160], [486, 137]], lum: [[470, 292, 476, 330, 492, 360], [470, 392, 480, 440]], dos: [368, 238], bas: [[490, 230, 520, 284, 528, 326], [528, 320, 522, 360, 512, 392], [508, 408]], cap: [487, 218, 24, 26] }
];
const MAIN = ['...hhhhhhhh....', '..hhschhschhs..', '.hhsschsschssc.', '.hsssdsssdsssdc', '.hsssdsssdsssdc', 'hhhhhhssscsscdc', 'hssssssssdccddc', 'hsssssssssdsssc', 'cssssssssdssssc', '.cdddddddssssc.', '.csssssssssscc.', '..csssssssscc..', '...ccccccccc...'];
function poing(c, i, x, y, haut) {
  const p = GENS[i].peau, L = c.neuf(), M = { h: p[2], s: p[1], c: p[0], d: i === 2 ? '#8d4f38' : '#a65a45' };
  let g = MAIN; if (i === 1) g = g.filter((r, k) => k !== 3 && k !== 10).map(r => r.slice(0, 3) + r.slice(4, 11) + r.slice(12));
  if (i === 2) g = g.map(r => [...r].reverse().join('')); if (!haut) g = g.slice().reverse();
  L.t(Math.round(x * c.s - g[0].length / 2), Math.round(y * c.s - g.length / 2), g, M); L.contour(INK); c.pose(L);
}
// un héros en buste ; le repère du calque est celui de l'autocollant
function buste(c, i, expr, leve, seul) {
  const B = BUSTE[i], bras = leve ? B.haut : B.bas, g = i === 1 ? .78 : 1;
  const manche = (q, a, b, cap) => { const L = c.neuf(); tube(L, q, a, b, CY); if (cap) { L.dans(() => { const [x, y, rx, ry] = B.cap; L.e(x, y, rx, ry, VI[0]); L.e(x - 2, y - 3, rx, ry * .9, VI[1]); L.e(x - 5, y - 9, rx * .6, ry * .32, VI[2]); L.l([x - rx * .6, y - ry * .5, x, y - ry * .7], 2.6, 2.6, VI[3]); }); } L.contour(INK); c.pose(L); };
  const T = c.neuf(); T.p(B.t, CY[1]);
  T.dans(() => {
    const m = i === 2 ? 1 : -1, cx = i === 0 ? 146 : i === 1 ? 384 : 512;
    T.l(i === 1 ? [cx, 250, cx + 3, 330, cx, 440] : i ? [508, 270, 500, 320, 526, 400, 530, 440] : [258, 235, 262, 330, 262, 440], 16, 22, CY[0]);
    if (i === 1) T.l([290, 290, 300, 330, 262, 380], 8, 8, CY[0]);
    B.lum.forEach(q => T.l(q, 26 * g, 20 * g, '#56b5f1')); T.p(B.y, VI[1]); T.p(B.z, CY[2]);
    T.l(B.s, 25 * g, 32 * g, RO[0], .6, .5); T.l(B.s, 23 * g, 30 * g, RO[1], -.4, -.4); T.l(B.s.slice(6, 12), 9, 13, '#ee6fa3', -1, -1);
    T.p(B.b, VI[0]); T.l(B.b.slice(2, 10), 7, 7, VI[1]);
    B.r.forEach((q, k) => { const f = k > 0 && k < 5; T.l(q, k > 4 ? 13 : f ? 4 : 9, k > 4 ? 10 : f ? 2.6 : 5, CY[2]); if (!f || k === 1) T.l(q, 2.6, 2.6, CY[3], -.4, -.6); });
    const yl = B.y.slice(2, 8); T.l([yl[0] + 6 * -m, yl[1] + 12, yl[2] + 2, yl[3] + 12], 5, 4, VI[2]);
    T.l([B.zip[0] + 14, B.zip[1] + 14, B.zip[2] + 14, B.zip[3] - 6], 4, 3, VI[2]);
    if (seul) { const q = [[158, 214, 180, 218, 214, 232], [286, 256, 306, 262, 330, 250], [500, 208, 466, 216, 432, 226]][i]; T.l(q, 15, 13, RO[1]); T.l(q, 4, 4, RO[2], 0, -2); }
    // glissière
    T.l(B.zip, 5.4, 5.4, VI[0]); T.l(B.zip, 2.4, 2.4, VI[2], -.4, 0);
  });
  T.contour(INK);
  const tetes = new Calque(c.w, c.h, Math.round(B.o[0] * c.s + c.tx), Math.round(B.o[1] * c.s + c.ty)); tete(tetes, i, expr);
  const col = c.neuf(); col.p(B.col, VI[1]); col.dans(() => { const q = B.col; col.l([q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]], 6, 6, VI[2]); col.l([q[8], q[9], q[10], q[11], q[12], q[13], q[14], q[15]], 5, 5, VI[0]); col.l([B.zip[0] - 3, B.zip[1] - 14, B.zip[0], B.zip[1] + 6], 4, 4, INK); }); col.contour(INK);
  if (seul) { const [x, y] = B.dos; manche([x, y, x + (i === 2 ? -14 : 14), y + 60], 40, 36, 0); const L = c.neuf(); L.e(x, y, 24, 24, VI[1]); L.dans(() => L.e(x + 6, y + 12, 22, 20, VI[0])); L.contour(INK); c.pose(L); }
  if (leve && i !== 1) { manche(bras[0], 46, 42, 1); }
  c.pose(T);
  if (leve && i !== 1) { const L = c.neuf(), [x, y, rx, ry] = B.cap, m = i ? 1 : -1; L.p([x - m * rx * .9, y - ry * 1.1, x + m * rx * .5, y - ry, x + m * rx * 1.15, y - ry * .1, x + m * rx, y + ry * .75, x + m * rx * .3, y + ry * .9, x - m * rx * .5, y + ry * .5], VI[1]); L.dans(() => { L.l([x + m * rx * .1, y - ry * .8, x + m * rx * .8, y - ry * .2], 5, 4, VI[2]); L.l([x + m * rx * 1.05, y + ry * .5, x + m * rx * .3, y + ry * .8], 5, 4, VI[0]); L.l([x - m * rx * .3, y + ry * .1, x + m * rx * .1, y + ry * .5], 2.6, 2.6, VI[0]); }); c.pose(L); }
  c.pose(tetes); c.pose(col);
  if (leve) { if (i === 1) manche(bras[0], 32, 34, 1); manche(bras[1], i === 1 ? 36 : 44, i === 1 ? 27 : 31); }
  else { manche(bras[0], i === 1 ? 32 : 44, i === 1 ? 29 : 38, 1); manche(bras[1], i === 1 ? 30 : 38, i === 1 ? 24 : 29); }
  poing(c, i, bras[2][0], bras[2][1], leve);
}

/* ---------- Héros de terrain, 32 x 40 ---------- */
const MINI = [
  ['.VVVVVssVVVVV.', '.VgGGVhhVgGGV.', '.VqVVhhhhVVsV.', '.qqshhhhhhsss.', '.qqshhhhhssss.', '.qqsbbbssbbs..', '.sqsswkssswk..', '.csqsssshsss..', '..qbqssccsqq..', '..bqwbbbbbqw..', '...bqmmmmqb...', '....bwqbqw....', '.....bbbb.....'],
  ['.....hHHHHh...', '...HHLhLhhHH..', 'LLHHhLhhhsshh.', 'yyLHLhhsshhss.', 'yLLHhHssbbbsb.', 'yLLHHhsssssss.', 'LLHHcssswkswk.', '.HHHsssssshss.', '..HHssscssscs.', '...Hsssssssms.', '....csssmmms..', '.....csssss...', '.......ss.....'],
  ['....HLHLHH....', '..HHHLHHHHHH..', '..HLHHHHHHHHH.', '..HHshhhhsssH.', '..HHsbbbssbbs.', '.sHsssssssss..', '.csssswkssswk.', '.csbbssshsss..', '..bbBbssccsbb.', '..bBbbbbbbbbb.', '..bbbwwwwwwbb.', '...bBbwwwwbb..', '....bBbbBbb...']
];
function mini(c, i, x, y, oeil) {
  const G = GENS[i], p = G.peau, b = G.barbe, h = G.chev;
  const M = { V: '#1a1d2c', G: '#4f6394', g: '#a9c0ea', s: p[1], h: i === 1 ? h[1] : p[2], c: p[0], m: '#a03c40', w: '#ffffff', k: '#24121c', q: i ? b[1] : '#a5968e', b: b[i === 2 ? 1 : 0], B: b[2], H: h[i === 1 ? 0 : 1], L: h[2], y: h[3] };
  if (i === 0) { M.w = '#d8d0ca'; }
  let g = MINI[i];
  // Lady Mouais : « h » vaut cheveu à gauche, lumière du visage à droite
  if (i === 1) { g = g.map((r, j) => j > 1 ? r.replace(/h/g, (m, o) => o > 5 ? 'P' : m) : r); M.P = p[2]; }
  if (i === 0) { M.V = '#1f2742'; M.G = '#4470b4'; M.g = '#b9d8ff'; c.r(x + 4, y - 2, 6, 1, p[1]).r(x + 6, y - 2, 3, 1, p[2]).r(x + 2, y - 1, 10, 1, p[1]).r(x + 5, y - 1, 5, 1, p[2]); }   // crâne ras bien dégagé au-dessus des lunettes
  c.t(x, y, g, M);
  const ys = 6; // yeux
  g[ys].split('').forEach((q, k) => {
    if (q !== 'w' && q !== 'k') return;
    c.set(x + k + c.tx, y + ys + c.ty, q === 'w' ? '#ffffff' : M.k); if (q === 'k') c.set(x + k + c.tx, y + ys + 1 + c.ty, M.k); else c.set(x + k + c.tx, y + ys + 1 + c.ty, '#ffffff');
    if (oeil === 'ferme') { c.set(x + k + c.tx, y + ys + c.ty, p[1]); c.set(x + k + c.tx, y + ys + 1 + c.ty, M.k); }
    if (oeil === 'ko') { c.set(x + k + c.tx, y + ys + c.ty, q === 'w' ? M.k : p[1]); c.set(x + k + c.tx, y + ys + 1 + c.ty, q === 'w' ? p[1] : M.k); if (q === 'k' && k < 11) { c.set(x + k + 1 + c.tx, y + ys + c.ty, M.k); c.set(x + k - 1 + c.tx, y + ys + 2 + c.ty, M.k); c.set(x + k + 1 + c.tx, y + ys + 2 + c.ty, M.k); } }
  });
  if (oeil === 'cri') c.r(x + (i === 1 ? 8 : 6), y + 9, i === 1 ? 3 : 4, 3, '#6d1c2a').r(x + (i === 1 ? 8 : 6), y + 9, i === 1 ? 3 : 4, 1, '#ffffff');
}
function heros(i, pose, n) {
  const c = new Calque(32, 40), p = GENS[i].peau, large = i === 2 ? 1 : 0, fin = i === 1 ? 1 : 0, BO = i === 1 ? RO : VI;
  const membre = (q, P = CY, w = 4.4) => { const L = c.neuf(); tube(L, q, w - fin * .4, w - fin * .6, P); c.pose(L); };
  const main = (x, y) => c.r(x - 2, y - 2, 4, 4, p[1]).r(x - 2, y - 2, 3, 1, p[2]).r(x - 2, y + 1, 4, 1, p[0]).pts(p[0], x + 1, y - 1);
  const botte = (x, y, w = 6) => c.r(x - 2, y - 2, w - 2, 2, BO[1]).r(x - 2, y, w, 2, BO[0]).r(x - 2, y - 2, 1, 2, BO[2]).r(x, y, w - 3, 1, BO[1]);
  // torse debout : haut violet, plastron cyan, courbe rose, reflet, glissière
  const torse = (x, y, h = 11) => {
    const L = c.neuf(), a = 5.6 + large - fin * .7, b = 4.4 + large * .6 - fin * .3; L.p([x - a, y + 1, x - a + 2, y, x + a - 2, y, x + a, y + 1, x + b, y + h * .6, x + b, y + h, x - b, y + h, x - b, y + h * .6], CY[1]);
    L.dans(() => { L.r(x - 8, y, 16, 3, VI[1]).r(x - 4, y, 3, 1, VI[2]).r(x + 3, y, 2, 2, CY[2]); L.l([x - 7, y + 3.5, x - 2, y + 4, x - 1, y + 7, x - 5, y + h + 1], 2.6, 2.8, RO[1]); L.l([x - 6, y + 3.6, x - 3, y + 4], 1, 1, RO[2]); L.r(x + b - 1, y + 3, 2, h, CY[0]); L.r(x + 3, y + 4, 1, 3, CY[3]).r(x + 2, y + 4, 1, 1, CY[2]); L.r(x + 1, y, 1, h, VI[0]); L.r(x - 8, y + h - 2, 16, 1, RO[0]); }); c.pose(L);
  };
  if (pose === 'pret' || pose === 'pose') {
    const d = pose === 'pret' && n ? 1 : 0;
    membre([13.5, 27 + d, 12.5, 32, 12, 35]); membre([18.5, 27 + d, 19.5, 32, 20, 35]); botte(12, 36); botte(20, 36);
    if (pose === 'pose') {
      membre([11, 20.5, 7.5, 23, 8.5, 26.5], CY, 4); torse(16, 18); main(9.5, 27); mini(c, i, i === 1 ? 7 : 8, 6, 'ouvert');
      membre([21, 20, 25.4, 16.5, 25.6, 9], CY, 4.4); c.r(24, 8, 4, 1, RO[1]); main(26, 5); c.r(20, 18, 3, 2, VI[1]);
    } else {
      membre([11, 20.5 + d, 7.6, 23.5 + d, 8, 27 + d], CY, 4); torse(16, 18 + d); main(8.4, 29 + d); mini(c, i, i === 1 ? 7 : 8, 6 + d, 'ouvert');
      membre([21, 21 + d, 25, 23 + d, 23.4, 20 - d], CY, 4); main(24, 18 - d);
    }
  } else if (pose === 'vise') {
    membre([20, 23, 12, 25, 4.6, 21], CY, 4); main(5, 20);
    membre([12, 30, 8, 33, 9, 35]); membre([18, 30, 23, 31, 21, 35]); botte(9, 36); botte(21, 36);
    torse(15, 22, 10); mini(c, i, i === 1 ? 9 : 10, 11, 'ouvert'); membre([18, 25, 11, 28.4, 5, 27], CY, 4); main(4.6, 26);
  } else if (pose === 'vol') {
    const f = n ? 1 : 0;
    membre([13, 27, 8, 28 + f, 4, 26 + 2 * f], CY, 4.4); membre([13, 30, 8, 32 - f, 5, 33 - 2 * f], CY, 4.4);
    c.r(2, 24 + 2 * f, 3, 4, BO[1]).r(2, 24 + 2 * f, 1, 5, BO[0]).r(3, 31 - 2 * f, 3, 4, BO[1]).r(2, 31 - 2 * f, 1, 5, BO[0]);
    membre([18, 30, 14, 34, 11, 35 - f], CY, 3.8); main(11, 36 - f);
    const L = c.neuf(); tube(L, [21, 27, 12, 29], 9 + large - fin, 7, CY); L.dans(() => { L.l([22, 22, 20, 33], 5, 5, VI[1]); L.l([17, 24, 15, 29, 10, 29], 2.4, 2, RO[1]); L.r(13, 32, 7, 2, CY[0]); }); c.pose(L);
    mini(c, i, i === 1 ? 12 : 13, 12, 'cri'); membre([20, 29, 24, 30, 26.4, 28.6], CY, 4.4); main(28, 28); c.r(18, 27, 3, 3, VI[1]);
  } else if (pose === 'choc') {
    membre([12, 32, 7, 34, 5, 36], CY, 4); membre([20, 32, 25, 34, 26, 36], CY, 4); botte(5, 36, 5); botte(26, 36, 4);
    membre([11, 27, 6, 26, 4.6, 23], CY, 4); membre([21, 27, 26, 26, 27.4, 23], CY, 4); torse(16, 25, 10); main(4.6, 21); main(28, 21); mini(c, i, i === 1 ? 8 : 9, 14, 'ferme');
  } else {
    const f = n ? 1 : 0;
    membre([12, 24 + f, 7.6, 28, 7, 33], CY, 4); main(7, 35); torse(14, 23, 11); membre([13, 34, 19, 33, 24, 35], CY, 4.6); membre([12, 36, 18, 36, 22, 36], CY, 4); c.r(25, 32, 3, 5, BO[1]).r(27, 31, 1, 6, BO[0]).r(22, 34, 3, 4, BO[1]).r(24, 34, 1, 4, BO[0]).r(25, 32, 1, 3, BO[2]);
    membre([18, 26, 21, 29, 18, 32], CY, 3.8); main(18, 32); mini(c, i, (i === 1 ? 5 : 6) + f * 2, 11 + f, 'ko');
  }
  return c.contour(INK).contour(BLANC);
}

/* ---------- Menaces et objets ---------- */
const MG = ['#7c1f15', '#a8321f', '#d8583a', '#f59a6e'];
const saucisse = (c, q, w = 3.4) => { const L = c.neuf(); L.l(q, w, w, MG[1]); L.dans(() => { L.l(q, w * .5, w * .5, MG[2], -.3, -.8); }); c.pose(L); };
function pigeon(pose, n) {
  const c = new Calque(24, 24), g = ['#5b6480', '#8b97b4', '#b7c2d8', '#e6ecf6'], vole = pose === 'porte', her = pose === 'heros', bas = pose === 'pique' && n, d = vole ? -2 : (n && !bas) ? -1 : 0, Y = 14 + d;
  if (her) c.p([12, 9 + d, 8, 10 + d, 1, 13 + d + n, 1, 19 + d - n, 6, 19 + d, 12, 14 + d], RO[1]).p([10, 10 + d, 2, 14 + d + n, 2, 16 + d, 9, 14 + d], RO[2]).p([4, 18 + d, 10, 15 + d, 11, 17 + d, 6, 19 + d], RO[0]);
  const P = '#e8728a';
  if (vole) c.r(8, 18, 1, 2, P).r(11, 18, 1, 2, P).r(6, 20, 3, 1, P).r(9, 20, 3, 1, P);
  else { const a = pose === 'marche' ? (n ? 2 : -1) : 0; c.r(9 - a, 18, 1, 3, P).r(13 + a, 18, 1, 3, P).r(9 - a, 21, 3, 1, P).r(13 + a, 21, 3, 1, P); }
  if (!her) c.p([1, Y - 2, 6, Y - 3, 7, Y + 3, 3, Y + 2], g[0]).r(1, Y - 1, 3, 1, g[1]);
  c.e(11, Y, 6.6, 4.8, g[1]); c.dans(() => c.e(12, Y + 3.6, 6, 2.4, g[2]));
  const hx = 17, hy = bas ? 14 : 7 + d;
  c.l([14, Y - 1, hx - .6, hy + 1], 6.4, 5, '#4a9a86'); c.l([15, Y + 1, hx, hy + 3], 2.6, 2, '#9a5fb4');
  c.e(hx, hy, 3.7, 3.5, g[1]).r(hx - 2, hy - 3, 3, 1, g[2]);
  c.r(hx, hy - 1, 2, 2, '#ff9a1f').r(hx + 1, hy - 1, 1, 1, INK).r(hx + 3, hy, 3, 1, '#f3b43c').r(hx + 3, hy + 1, 2, 1, '#c97a1e').r(hx + 2, hy - 1, 1, 1, '#fff');
  if (her) { c.r(hx - 3, hy - 2, 6, 3, VI[1]).r(hx + 1, hy - 1, 1, 1, '#fff').r(hx, hy - 1, 1, 1, '#fff').r(hx - 4, hy - 1, 1, 2, VI[2]); }
  if (vole) { if (n) c.p([5, Y - 1, 14, Y - 1, 12, Y + 6, 7, Y + 7, 5, Y + 4], g[0]).p([6, Y - 1, 13, Y - 1, 11, Y + 3, 8, Y + 4], g[1]).r(7, Y + 5, 4, 1, g[3]); else c.p([7, Y + 1, 14, Y + 1, 11, Y - 6, 7, Y - 11, 3, Y - 10, 4, Y - 4], g[0]).p([8, Y, 13, Y, 10, Y - 5, 7, Y - 9, 5, Y - 8, 6, Y - 4], g[1]).r(4, Y - 9, 3, 1, g[3]); saucisse(c, [16, hy + 4.6, 19, hy + 2.8, 21, hy + 4.4], 3.2); }
  else if (her) { const L = c.neuf(); L.l([11, Y + 1, 8.6, Y - 3, 9, 4 + n], 4.4, 3, g[1]).l([10, Y, 7.6, Y - 3, 8, 6 + n], 1.4, 1.4, g[2]).r(7, 2 + n, 4, 3, g[2]).r(7, 2 + n, 2, 1, g[3]).r(8, 5 + n, 1, 2, g[0]); L.contour(INK); L.r(10, Y, 3, 3, g[1]); c.pose(L); }
  else c.p([4, Y - 1, 8, Y - 4, 13, Y - 1, 12, Y + 2, 6, Y + 2, 2, Y + 1], g[0]).p([6, Y - 1, 8, Y - 3, 12, Y - 1, 9, Y], g[1]).r(6, Y + 1, 4, 1, g[3]);
  return c.contour(INK);
}
function roue(c, x, y, r, n, jante = '#dfe6ee') { c.e(x, y, r, r, '#23202e').e(x, y, r * .55, r * .55, jante); const a = n ? .8 : 0; c.pts('#7a7f92', x - .5 + Math.cos(a) * r * .5, y - .5 + Math.sin(a) * r * .5, x - .5 - Math.cos(a) * r * .5, y - .5 - Math.sin(a) * r * .5); }
function trot(pose, n) {
  const c = new Calque(32, 32), v = ['#2e7d3a', '#5fc24a', '#a6ec7a'], d = n ? 1 : 0;
  c.l([25.5, 25, 21.6, 7 + d], 3, 2.6, v[0]).l([25, 24, 21.2, 7 + d], 1.3, 1.3, v[2]);
  c.l([17, 5 + d, 25, 5 + d], 2.2, 2.2, '#3a3d4a').r(15, 4 + d, 4, 3, RO[1]).r(15, 4 + d, 4, 1, RO[2]).r(24, 4 + d, 3, 3, RO[0]);
  c.r(4, 22, 20, 3, v[1]).r(4, 22, 20, 1, v[2]).r(4, 25, 20, 1, v[0]).r(3, 20, 4, 2, v[0]);
  for (let k = 0; k < 4; k++) c.r(8 + k * 3, 22, 2, 1, '#3a3d4a');
  roue(c, 6.5, 26.6, 3.5, n); roue(c, 26, 26.6, 3.5, n);
  // phare grognon
  c.e(24.4, 12 + d, 3.8, 3.4, '#fff3a0').r(24, 11 + d, 2, 3, INK).r(25, 12 + d, 1, 1, '#fff').l([21.4, 9.4 + d, 27, 11 + d], 1.8, 1.8, v[0]);
  if (pose === 'porte') { saucisse(c, [8, 19.6 + d, 13, 21 + d, 18.6, 18.6 + d], 4.2); c.pts(MG[3], 10, 19 + d, 13, 20 + d); }
  else c.r(9, 16, 6, 1, '#cfd6df').r(6, 13, 6, 1, '#cfd6df');
  return c.contour(INK);
}
function cactus(n) {
  const c = new Calque(24, 32), v = ['#1f7a4d', '#3aa765', '#7ed488'], y = n ? 1 : 0;
  c.l([12, 17 + y, 4.6, 16 + y, 4.4, 11 - y], 4.4, 4, v[0]).l([12, 16 + y, 4.4, 15 + y, 4, 11 - y], 2, 1.8, v[1]).l([12, 14 + y, 19.4, 13 + y, 19.6, 8 + y], 4.4, 4, v[0]).l([12, 13 + y, 19, 12 + y, 19, 8 + y], 2, 1.8, v[1]);
  c.l([12, 7 + y, 12, 23], 10, 10.6, v[0]).l([11.4, 7 + y, 11.4, 23], 7.6, 8, v[1]).r(8, 5 + y, 1, 15, v[2]).r(11, 3 + y, 1, 2, v[2]);
  c.pts('#e9ffd8', 9, 17 + y, 15, 19 + y, 12, 5 + y, 15, 7 + y, 3, 13, 20, 10, 9, 21, 13, 21 + y, 16, 13);
  c.r(13, 1 + y, 4, 3, RO[1]).pts('#ffd52e', 14, 2 + y).pts(RO[2], 13, 1 + y, 16, 1 + y).r(12, 2 + y, 1, 1, RO[2]);
  c.r(9, 10 + y, 1, 2, INK).r(14, 10 + y, 1, 2, INK).pts('#fff', 9, 10 + y, 14, 10 + y).r(8, 13 + y, 2, 1, '#f08aa0').r(14, 13 + y, 2, 1, '#f08aa0').r(10, 13 + y, 4, 1, INK).r(11, 14 + y, 2, 1, '#a03c40');
  c.p([5, 21, 19, 21, 17, 28, 7, 28], '#c4623a').r(5, 21, 14, 2, '#e88a57').r(6, 23, 2, 4, '#e88a57').r(15, 23, 2, 5, '#94411f');
  c.r(5, 27, 14, 1, '#5c6173'); roue(c, 7, 28.6, 2.1, n); roue(c, 17, 28.6, 2.1, n);
  return c.contour(INK);
}
function crabe(pose, n) {
  const c = new Calque(28, 24), o = ['#a92f1e', '#e8573a', '#ff9468', '#ffd0a8'], ret = pose === 'retourne', F = ['#8b93a8', '#d7deea', '#ffffff'];
  const ciseau = (x, y, m, ouv) => { const q = ouv ? 3 : .7; c.l([x + q * .2, y, x + q, y - 6.4], 1.8, 1.3, m > 0 ? F[1] : F[0]).l([x - q * .2, y, x - q, y - 6.4], 1.8, 1.3, m > 0 ? F[0] : F[1]); c.e(x, y + 1.4, 2.5, 2.3, o[1]).pts(o[2], x - 1, y); };
  if (ret) {
    for (let k = 0; k < 3; k++) for (const m of [-1, 1]) { const x = 14 + m * (3 + k * 2.6), s = (n ^ k & 1) ? 1.4 : -1; c.l([x - .5, 12, x + m * 1.4 + s, 8, x + s * 1.4, 4.6], 1.5, 1.3, o[0]); }
    c.e(14, 15, 9, 5.6, o[0]).e(14, 13.4, 8.6, 3.6, o[3]).r(9, 13, 10, 1, '#eaa57e').r(10, 15, 8, 1, '#eaa57e').r(13, 11, 2, 5, '#eaa57e');
    c.l([5, 16, 3, 18.6], 2, 2, o[1]).l([23, 16, 25, 18.6], 2, 2, o[1]).e(3.6, 19, 1.8, 1.6, o[1]).e(24.4, 19, 1.8, 1.6, o[1]).r(1, 20, 5, 1, F[1]).r(22, 20, 5, 1, F[1]);
    c.r(10, 18, 3, 3, '#fff').r(15, 18, 3, 3, '#fff'); c.pts(INK, 10, 18, 12, 18, 11, 19, 10, 20, 12, 20, 15, 18, 17, 18, 16, 19, 15, 20, 17, 20);
  } else {
    const d = n ? 1 : 0;
    for (let k = 0; k < 3; k++) for (const m of [-1, 1]) { const s = (k + n) & 1; c.l([14 + m * (4 + k * 1.6), 16, 14 + m * (8 + k), 16.6 - s, 14 + m * (6.4 + k * 2.1), 20.4 - s], 1.6, 1.3, o[0]); }
    c.l([8, 13 + d, 4.8, 12], 2.2, 2, o[0]).l([20, 13 + d, 23.4, 12], 2.2, 2, o[0]); ciseau(4.4, 9, 1, n ? 0 : 1); ciseau(23.6, 9, -1, n ? 0 : 1);
    c.r(11, 6 + d, 1, 4, o[0]).r(16, 6 + d, 1, 4, o[0]);
    c.e(14, 14 + d, 8, 5, o[0]).e(14, 13.2 + d, 7.4, 4, o[1]).e(12, 11.6 + d, 3.4, 1.3, o[2]).pts(o[0], 18, 13 + d, 19, 14 + d, 9, 15 + d);
    c.r(10, 4 + d, 3, 4, '#fff').r(15, 4 + d, 3, 4, '#fff').r(12, 5 + d, 1, 2, INK).r(15, 5 + d, 1, 2, INK).r(10, 3 + d, 3, 1, o[1]).r(15, 3 + d, 3, 1, o[1]).r(13, 8 + d, 2, 1, o[0]);
    c.r(12, 15 + d, 4, 1, INK).pts(INK, 11, 14 + d, 16, 14 + d);
  }
  return c.contour(INK);
}
function impec(pose, n, v) {
  const c = new Calque(36, 48), or = ['#a8660f', '#f0b52a', '#ffe27a', '#fff8d0'], b = ['#9aa9c9', '#e9eefb', '#ffffff'], s = ['#c98058', '#f3b98f', '#ffdcbc'], h = ['#a86a1c', '#e9ac3a', '#ffd97a', '#fff3b8'], choc = pose === 'choc', d = n ? 1 : 0;
  // cape
  c.p([14, 18 + d, 8, 21 + d, 2, 30 + d * 2, 3, 38 - d, 10, 36 + d, 15, 30], VI[1]).p([13, 19 + d, 9, 22 + d, 4, 31 + d, 8, 32, 13, 28], VI[2]).p([5, 37, 10, 35 + d, 14, 30, 14, 26, 9, 32], VI[0]);
  // trottinette dorée
  c.l([29, 41, 26.6, 23], 2.8, 2.6, or[0]).l([28.6, 40, 26.4, 23], 1.3, 1.3, or[2]).l([22.6, 23, 29, 22], 2.2, 2.2, or[1]);
  c.r(6, 38, 22, 3, or[1]).r(6, 38, 22, 1, or[3]).r(6, 41, 22, 1, or[0]); roue(c, 9, 42.6, 3.4, n, or[2]); roue(c, 29.5, 42.6, 3.4, n, or[2]);
  // jambes, buste blanc impeccable
  tube(c, [15, 29, 14, 33, 13.6, 37], 5, 4.4, [b[0], b[1], b[2]]); tube(c, [19, 29, 20, 33, 20.6, 37], 5, 4.4, [b[0], b[1], b[2]]); c.r(12, 36, 5, 2, or[1]).r(19, 36, 5, 2, or[1]);
  const T = c.neuf(); T.p([11, 19, 13, 17, 21, 17, 23, 19, 21.4, 26, 21, 31, 13, 31, 12.6, 26], b[1]); T.dans(() => { T.r(20, 18, 4, 14, b[0]).r(13, 19, 1, 7, b[2]).r(10, 28, 14, 2, or[1]).p([14, 17, 21, 17, 17.5, 21], or[1]).r(15, 21, 5, 6, or[1]).r(15, 21, 4, 5, or[2]).r(17, 22, 1, 4, or[0]).r(16, 23, 1, 1, or[0]); }); c.pose(T);
  // visage : menton haut, dents parfaites
  c.r(15, 14, 5, 4, s[0]); c.p([11, 5, 24, 5, 24.6, 10, 23, 14, 20, 16.6, 16, 16.6, 12, 13], s[1]).r(20, 6, 3, 1, s[2]).r(11, 9, 2, 3, s[1]).pts(s[0], 12, 10, 12, 11, 21, 11, 22, 11);
  if (choc) c.pts(INK, 16, 8, 17, 9, 18, 10, 18, 8, 16, 10, 21, 8, 22, 9, 23, 10, 23, 8, 21, 10).r(17, 13, 5, 3, '#6d1c2a').r(17, 13, 5, 1, '#fff');
  else { const f = v > 1 ? 1 : 0; c.r(16, 7 - f, 3, 1, h[0]).r(21, 7 - f, 3, 1, h[0]).r(16, 9, 2, 2, '#fff').r(21, 9, 2, 2, '#fff').r(17, 9, 1, 2, '#2f62c9').r(22, 9, 1, 2, '#2f62c9'); if (v < 2) c.r(17, 13, 6, 1, '#fff').r(18, 14, 4, 1, '#c9515a').pts('#7d2630', 16, 13, 23, 12); else c.r(17, 14, 5, 1, '#7d2630').pts('#7d2630', v > 2 ? 16 : 22, 13 + (v > 2 ? 2 : 0)); }
  // brushing, du parfait au désastre
  if (v === 0) c.p([10, 10, 9, 5, 12, 2, 18, 1, 25, 1, 28, 4, 26, 7, 21, 6, 14, 6, 13, 10], h[1]).l([12, 5, 17, 2.6, 25, 3], 1.4, 1.3, h[2]).l([15, 3, 20, 2.2], 1, 1, h[3]).l([14, 6, 20, 5.4, 26, 6], 1, 1, h[0]);
  else if (v === 1) c.p([10, 10, 9, 5, 12, 3, 13, 1, 15, 3, 20, 2, 25, 2, 28, 5, 27, 9, 25, 6, 21, 6, 14, 6, 13, 10], h[1]).l([12, 5, 17, 3.6, 24, 4], 1.2, 1.2, h[2]).l([14, 6, 20, 6, 26, 7], 1, 1, h[0]);
  else if (v === 2) c.p([10, 11, 7, 8, 9.6, 6.6, 8, 3, 12, 4, 13, 1, 16, 3.4, 19, 1, 21, 4, 25, 2, 25, 5, 29, 6, 25, 8, 21, 6.4, 19, 9, 16, 6.4, 13, 10], h[1]).l([11, 6, 16, 5, 22, 5], 1.3, 1.2, h[2]).pts(h[0], 13, 7, 17, 7, 22, 6);
  else c.p([10, 13, 6, 12, 9, 9.6, 5, 7, 9, 6.6, 6, 2.6, 11, 4, 11, 1, 15, 3, 18, 1, 20, 3.4, 25, 1, 24.6, 4, 30, 4, 26, 7, 30, 10, 25, 9, 22, 6.4, 19.6, 9, 16, 6.4, 13, 11], h[1]).l([9, 5, 14, 5, 22, 4], 1.3, 1.2, h[2]).pts(h[0], 12, 8, 17, 7, 21, 6, 24, 7).r(12, 2, 4, 2, '#8a5a34').pts('#b98052', 13, 2);
  // bras
  if (choc) { tube(c, [12, 20, 7, 18, 5, 13], 4, 3.6, [b[0], b[1], b[2]]); tube(c, [22, 20, 28, 17, 30, 13], 4, 3.6, [b[0], b[1], b[2]]); c.r(3, 9, 4, 4, s[1]).r(29, 9, 4, 4, s[1]).r(3, 9, 3, 1, s[2]).r(29, 9, 3, 1, s[2]); }
  else { tube(c, [21, 20, 23, 24, 26, 23], 4, 3.4, [b[0], b[1], b[2]]); c.r(25, 21, 4, 3, s[1]).r(25, 21, 3, 1, s[2]); tube(c, [12.6, 20, 9, 24, 12, 27], 4, 3.4, [b[0], b[1], b[2]]); c.r(11, 26, 3, 3, s[1]); if (!v) c.pts('#fff', 30, 9, 30, 11, 29, 10, 31, 10, 30, 10); }
  return c.contour(INK);
}
function flamme(c, x, y, w, h, s) { c.p([x - w, y, x - w * .9, y - h * .4, x - w * .3 + s, y - h, x + w * .1, y - h * .5, x + w * .7 + s * .5, y - h * .7, x + w, y], '#ec4310').p([x - w * .7, y, x - w * .5, y - h * .4, x - w * .1 + s, y - h * .7, x + w * .3, y - h * .3, x + w * .7, y], '#ff9a1f').p([x - w * .4, y, x + s * .5, y - h * .42, x + w * .4, y], '#fff3a0'); }
function bbq(pose, n) {
  const c = new Calque(48, 48), g = ['#23252f', '#3a3d4a', '#5c6173', '#969cb0'], feu = pose === 'feu';
  c.l([14, 28, 10, 41], 2.4, 2.4, g[2]).l([34, 28, 38, 41], 2.4, 2.4, g[2]).l([20, 31, 19, 40], 2, 2, g[1]).l([28, 31, 29, 40], 2, 2, g[1]).r(12, 36, 25, 2, g[2]).r(12, 36, 25, 1, g[3]);
  roue(c, 10, 42, 3.4, n); roue(c, 38, 42, 3.4, n); c.r(18, 39, 3, 4, g[0]).r(28, 39, 3, 4, g[0]);
  c.r(41, 21, 5, 2, '#a5713f').r(2, 21, 5, 2, '#a5713f').r(41, 21, 5, 1, '#d29a5e').r(2, 21, 5, 1, '#d29a5e');
  // cuve
  c.p([5, 21, 43, 21, 40, 28, 33, 33, 15, 33, 8, 28], g[1]); c.dans(() => c.p([33, 21, 44, 21, 41, 30, 30, 34, 26, 33, 33, 29], g[0]).l([9, 24, 12, 28, 17, 31], 2, 1.6, g[2]).r(21, 25, 7, 4, g[0]));
  for (let k = 0; k < 3; k++) c.r(22 + k * 2, 26, 1, 2, feu ? '#ff7a2a' : g[2]);
  c.e(24, 20, 19.5, 5.4, g[3]).e(24, 20, 18, 4.4, g[0]);
  if (feu) { c.dans(() => { for (let k = 0; k < 16; k++) c.r(8 + k * 2 + (n & k), 17 + hash(k, n) * 6, 2, 1, k % 3 ? '#ff7a2a' : '#ffd52e'); }); [[11, 6], [18, 9], [25, 8], [32, 9], [38, 6]].forEach(([x, h], k) => flamme(c, x, 19, 3.4, h + ((k + n) & 1) * 3, ((k + n) & 1) * 2 - 1)); }
  c.dans(() => { for (let k = 0; k < 9; k++) c.r(8 + k * 4, 16, 1, 9, g[2]); });
  if (feu) { saucisse(c, [10, 20, 14, 18.6, 18, 19.6], 4); saucisse(c, [21, 18.4, 25, 17.6, 29, 18.4], 4); saucisse(c, [31, 20.4, 35, 19, 38.4, 20], 4); saucisse(c, [16, 23, 20.6, 22, 25, 22.8], 4); saucisse(c, [27, 23, 31, 22.4, 34.6, 22.4], 4); c.pts(MG[3], 12, 18, 23, 17, 33, 18, 18, 21, 29, 21); }
  else { c.l([22, 14, 25, 11, 22, 8, 25, 4], 1.8, 1.2, '#b9bcc9'); c.r(17, 20, 5, 1, '#6d6470').r(27, 21, 5, 1, '#6d6470').r(20, 22, 3, 1, '#8a7f8c'); }
  return c.contour(INK);
}
function objet(nom, pose) {
  if (nom === 'merguez') { const c = new Calque(16, 8), P = pose === 'perdue' ? ['#4c4a55', '#77747f', '#a19eaa', '#cfccd6'] : MG; c.l([3.4, 4.6, 8, 3.2, 12.6, 4.6], 4.6, 4.6, P[1]); c.dans(() => c.l([3, 4, 8, 2.6, 12.6, 4], 1.8, 1.8, P[2]).r(5, 1, 1, 5, P[0]).r(8, 1, 1, 5, P[0]).r(11, 1, 1, 5, P[0]).pts(P[3], 3, 3, 6, 2, 9, 2)); return c.contour(INK); }
  if (nom === 'etoile') return new Calque(8, 8).t(0, 0, ['...kk...', '..kyyk..', 'kkkyokkk', 'kywyyook', '.kyyyok.', '.kyoook.', 'kyokkook', 'kkk..kkk'], { k: INK, y: '#ffd52e', o: '#ff9a1f', w: '#fffbe0' });
  const c = new Calque(20, 24), g = ['#b9a6cf', '#ffffff', '#ffffff'], t = pose === 'tire';
  c.l([6.5, 4, 6.5, 12], 4, 4, g[1]); c.p([5, 11, 8, 8, 17, 9.6, 18, 13, 17, 18, 6, 18, 3, 13], g[1]).l([5, 14, 2.6, 11.4], 3, 2.6, g[1]);
  if (t) c.r(9, 9, 1, 4, g[0]).r(12, 9, 1, 4, g[0]).r(15, 10, 1, 3, g[0]).r(9, 13, 8, 1, g[0]); else c.l([10.5, 6.6, 10.5, 11], 3, 3, g[1]).l([13.6, 7.4, 13.6, 11], 3, 3, g[1]).l([16.4, 9, 16.4, 12], 2.6, 2.6, g[1]).r(8, 7, 1, 5, g[0]).r(12, 7, 1, 5, g[0]).r(15, 9, 1, 4, g[0]);
  c.r(8, 5, 1, 6, g[0]).r(6, 17, 11, 1, g[0]).r(6, 18, 11, 4, CY[1]).r(6, 18, 11, 1, CY[2]).r(15, 18, 2, 4, CY[0]).r(8, 19, 1, 2, CY[3]);
  c.contour(INK);
  if (t) c.pts('#ffd52e', 1, 1, 1, 5, 2, 7, 12, 1, 13, 4).pts('#ff9a1f', 2, 2, 11, 2, 2, 5, 12, 4);
  return c;
}

/* ---------- Accès, cache ---------- */
const P3 = { pret: 2, pose: 1, vise: 1, vol: 2, choc: 1, sonne: 2 }, S = (w, h, ax, ay, poses) => ({ w, h, ax, ay, poses });
const LISTE = {
  presque: S(32, 40, 16, 38, { ...P3 }), mouais: S(32, 40, 16, 38, { ...P3 }), oups: S(32, 40, 16, 38, { ...P3 }),
  pigeon: S(24, 24, 12, 22, { marche: 2, pique: 2, porte: 2, heros: 2 }), trot: S(32, 32, 16, 30, { roule: 2, porte: 2 }), cactus: S(24, 32, 12, 30, { roule: 2 }),
  crabe: S(28, 24, 14, 21, { marche: 2, retourne: 2 }), impec: S(36, 48, 18, 46, { roule: 2, choc: 1 }), bbq: S(48, 48, 24, 44, { feu: 2, vide: 1 }),
  merguez: S(16, 8, 8, 4, { cuite: 1, perdue: 1 }), etoile: S(8, 8, 4, 4, { or: 1 }), main: S(20, 24, 6, 2, { ouverte: 1, tire: 1 })
};
const cache = new Map, a = (o, k) => Object.prototype.hasOwnProperty.call(o, k), memo = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };
function get(nom, pose, image = 0, variante = 0) {
  if (!a(LISTE, nom)) nom = 'presque'; const D = LISTE[nom]; if (!a(D.poses, pose)) pose = Object.keys(D.poses)[0];
  const N = D.poses[pose], n = ((Math.floor(+image) || 0) % N + N) % N, v = nom === 'impec' ? Math.max(0, Math.min(3, Math.floor(+variante) || 0)) : 0;
  return memo(nom + pose + n + '/' + v, () => {
    const i = HEROS.indexOf(nom);
    return (i >= 0 ? heros(i, pose, n) : nom === 'pigeon' ? pigeon(pose, n) : nom === 'trot' ? trot(pose, n) : nom === 'cactus' ? cactus(n) : nom === 'crabe' ? crabe(pose, n) : nom === 'impec' ? impec(pose, n, v) : nom === 'bbq' ? bbq(pose, n) : objet(nom, pose)).toile();
  });
}
function draw(ctx, nom, pose, image, x, y, k, opts) {
  const { miroir = false, angle = 0, alpha = 1, ex = 1, ey = 1, variante = 0 } = opts || {}; if (!a(LISTE, nom)) nom = 'presque';
  const D = LISTE[nom], c = get(nom, pose, image, variante); if (!(isFinite(x) && isFinite(y) && k > 0)) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  // calage sur les pixels de l'écran, pour des cellules régulières
  if (!angle && ctx.getTransform) { const m = ctx.getTransform(); if (!m.b && !m.c && m.a && m.d) { x = (Math.round(m.a * x + m.e) - m.e) / m.a; y = (Math.round(m.d * y + m.f) - m.f) / m.d; } }
  ctx.translate(x, y); if (angle) ctx.rotate(angle); ctx.scale((miroir ? -1 : 1) * ex * k, ey * k); ctx.drawImage(c, -D.ax, -D.ay); ctx.restore();
}
function portrait(id, expr = 'fier') {
  const i = Math.max(0, HEROS.indexOf(id)); if (!EXPRESSIONS.includes(expr)) expr = 'fier';
  return memo('P' + i + expr, () => { const [x, y] = [[13, 1], [11, 4], [10, 2]][i], o = BUSTE[i].o, c = new Calque(64, 64, x - o[0] * .4, y - o[1] * .4, .4); buste(c, i, expr, false, true); return c.contour(BLANC, 2).toile(); });
}
function affiche(expr = 'fier', poings = 7) {
  if (!EXPRESSIONS.includes(expr)) expr = 'fier'; poings = poings == null || isNaN(poings) ? 7 : poings & 7;
  return memo('A' + expr + poings, () => {
    const c = new Calque(192, 144);
    for (const i of [0, 2, 1]) { const L = new Calque(192, 144, 96 - 326 * .4 + [4, 0, -4][i], 3 - 66 * .4, .4); buste(L, i, expr, !!(poings >> i & 1)); c.pose(L); }
    return c.contour(BLANC, 2).toile();
  });
}

/* ---------- Place du village ---------- */
function fond(cols, rangs) {
  cols = Math.max(1, Math.min(4096, Math.ceil(+cols) || 1)); rangs = Math.max(1, Math.min(4096, Math.ceil(+rangs) || 1));
  const c = toile(cols, rangs), g = c.getContext('2d'), R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const E = (cx, cy, rx, ry, k) => { for (let y = Math.floor(-ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))); if (w) R(cx - w, cy + y, 2 * w, 1, k); } };
  R(0, 0, cols, rangs, '#d9bd88');
  // pavés en quinconce, plus calmes au centre
  const pav = ['#e9d3a6', '#e9d3a6', '#ecd8ae', '#e6cfa0', '#e9d3a6'];
  for (let y = 0, j = 0; y < rangs; y += 9, j++) for (let x = -(j & 1) * 7, i = 0; x < cols; x += 14, i++) { const k = hash(i, j), m = Math.hypot((x + 7) / cols - .5, (y + 4) / rangs - .5); R(x, y, 13, 8, m < .3 ? (k > .8 ? '#ebd6aa' : '#e9d3a6') : pav[k * 5 | 0]); R(x, y, 13, 1, '#efdcb6'); if (m > .32 && k > .93) R(x + 4, y + 4, 2, 1, '#d9bd88'); }
  // grande rosace très discrète
  const mx = cols / 2, my = rangs / 2, ry = Math.min(rangs * .3, cols * .3); g.globalAlpha = .35;
  for (const f of [1, .72]) for (let k = 0; k < 720; k++) { const t = k / 720 * Math.PI * 2; if (k % 30 < 24) R(mx + Math.cos(t) * ry * 1.25 * f, my + Math.sin(t) * ry * f, 2, 1, '#cfae78'); } g.globalAlpha = 1;
  // bande d'herbe sur le pourtour, bord irrégulier
  const bh = Math.max(12, Math.round(rangs * .085)), bl = Math.max(10, Math.min(30, Math.round(cols * .06))), H = ['#8fc27a', '#7fb36c', '#a5d18f'], O = '#c9a873';
  for (let x = 0; x < cols; x++) { const u = Math.round(Math.sin(x * .13) * 1.5 + hash(x >> 1, 5) * 2); R(x, 0, 1, bh + u + 2, O); R(x, 0, 1, bh + u, H[0]); R(x, bh + u - 1, 1, 1, H[1]); R(x, rangs - bh * .8 - u, 1, bh + 4, H[0]); R(x, rangs - bh * .8 - u, 1, 1, H[2]); }
  for (let y = 0; y < rangs; y++) { const u = Math.round(Math.sin(y * .17) * 1.5 + hash(y >> 1, 9) * 2); if (y > bh && y < rangs - bh * .8) { R(bl + u, y, 1, 1, O); R(cols - bl - u - 1, y, 1, 1, O); } R(0, y, bl + u, 1, H[0]); R(cols - bl - u, y, bl + u, 1, H[0]); }
  const brins = Math.round((cols * bh * 2 + rangs * bl * 2) / 34);
  for (let k = 0; k < brins; k++) { const q = hash(k, 11), r = hash(k, 12), s = hash(k, 13); let x, y; if (q < .3) { x = r * cols; y = s * (bh - 3); } else if (q < .6) { x = r * cols; y = rangs - 1 - s * (bh * .8 - 4); } else { y = r * rangs; x = q < .8 ? s * (bl - 3) : cols - 1 - s * (bl - 3); } if (k % 13 === 0) { R(x, y, 2, 2, ['#f6f1e2', '#f2c9d6', '#f5dd92'][k / 13 % 3]); } else { R(x, y, 1, 2, H[k & 1 ? 1 : 2]); } }
  const arbre = (x, y, r) => { E(x + 1, y + r * .8, r, r * .45, '#6fa060'); R(x - 1, y, 3, r, '#a08061'); E(x, y - r * .4, r, r * .9, '#6ca45f'); E(x - r * .15, y - r * .6, r * .8, r * .62, '#86bd74'); E(x - r * .3, y - r * .8, r * .42, r * .3, '#a8d694'); };
  const buis = (x, y, r) => { E(x, y + 1, r, r * .6, '#6a9c5c'); E(x, y, r, r * .6, '#7db46b'); E(x - r * .3, y - r * .2, r * .45, r * .24, '#a2d08e'); };
  const banc = (x, y, v) => { if (v) { R(x - 3, y - 9, 8, 20, O); R(x - 3, y - 10, 6, 19, '#b98f63'); R(x - 3, y - 10, 1, 19, '#d4ae82'); R(x - 1, y - 10, 1, 19, '#96704a'); R(x + 1, y - 10, 1, 19, '#96704a'); } else { R(x - 11, y + 3, 23, 3, O); R(x - 11, y - 3, 22, 6, '#b98f63'); R(x - 11, y - 3, 22, 1, '#d4ae82'); R(x - 11, y - 1, 22, 1, '#96704a'); R(x - 11, y + 1, 22, 1, '#96704a'); R(x - 9, y + 3, 2, 3, '#7d5b3c'); R(x + 7, y + 3, 2, 3, '#7d5b3c'); } };
  // guinguettes : toit rayé, comptoir, petites victuailles
  const h = Math.max(15, Math.min(34, bh)), lg = Math.round(h * 1.7), toits = [['#e8a0b8', '#f3cddb'], ['#8cc4e2', '#cbe6f4'], ['#b996c6', '#e0cde6']];
  const kiosque = (x, i) => {
    const [A, B] = toits[i % 3], y = 1, t = Math.round(h * .5); R(x + 1, y + h, lg, 2, '#79aa67'); R(x + 2, y + t, lg - 4, h - t, '#8b7382'); R(x + 3, y + t, lg - 6, Math.max(1, h * .14), '#6f5a69');
    R(x + 1, y + h * .7, lg - 2, h * .32, '#c9a27a'); R(x + 1, y + h * .7, lg - 2, 2, '#e3c49c'); for (let k = 5; k < lg - 4; k += 6) R(x + k, y + h * .7 + 3, 1, h * .32 - 4, '#b08a63');
    for (let k = 0; k < 4; k++) R(x + 5 + k * (lg - 10) / 4, y + h * .7 - 3, 3, 3, ['#c98a7a', '#e6cf86', '#9fc59a', '#c98a7a'][k]);
    for (let k = 0, w = 4; k < lg; k += w) { const u = Math.min(w, lg - k), K = k / w & 1 ? A : B; R(x + k, y, u, t, K); R(x + k, y + t, Math.max(1, u - 1), 1, K); R(x + k, y + t - 1, u, 1, k / w & 1 ? '#a88aa0' : '#d3bccb'); } R(x, y, lg, 1, '#ffffff');
  };
  const nk = Math.max(2, Math.min(5, Math.round(cols / (lg * 3.1)))), pas = cols / nk; const xs = []; for (let i = 0; i < nk; i++) xs.push(Math.round(pas * (i + .5) - lg / 2));
  for (let i = 0; i <= nk; i++) { const x = pas * i, r = h * .42; if (i && i < nk) { arbre(x, h * .66, r); buis(x + r * 1.7, h * .85, r * .5); } }
  xs.forEach(kiosque);
  // fanions entre les guinguettes
  const F = ['#e8a0b8', '#8cc4e2', '#f0d58a', '#b996c6', '#a9d09a'];
  for (let i = 0; i <= nk; i++) { const x0 = i ? xs[i - 1] + lg : 0, x1 = i < nk ? xs[i] : cols, w = x1 - x0; for (let x = 0; x < w; x++) { const y = Math.round(3 + Math.sin(x / w * Math.PI) * h * .22); R(x0 + x, y, 1, 1, '#8b7382'); if (x % 8 === 3 && x + 5 < w) for (let k = 0; k < 4; k++) R(x0 + x + (k >> 1), y + 1 + k, Math.max(1, 5 - 2 * (k >> 1) - (k & 1)), 1, F[((x >> 3) + i) % 5]); } }
  // côtés et bas : arbres, buissons, bancs
  const pasV = Math.max(46, rangs / 7);
  for (let y = bh + pasV * .6, k = 0; y < rangs - bh * 1.2; y += pasV, k++) for (const m of [0, 1]) { const x = m ? cols - 1 - bl * .45 : bl * .45, r = bl * .42; if ((k + m) % 3 === 0) arbre(x, y + 4, r); else if ((k + m) % 3 === 1) banc(x, y, 1); else { buis(x, y, r * .8); buis(x + (m ? -2 : 2), y + r, r * .55); } }
  const yb = rangs - bh * .4, nb = Math.max(3, Math.round(cols / 62));
  for (let i = 0; i < nb; i++) { const x = cols * (i + .5) / nb; if (i % 2) banc(x, yb - 1); else { buis(x - 9, yb, 6); buis(x + 1, yb + 1, 8); buis(x + 11, yb, 5); R(x - 2, yb - 3, 2, 2, '#f2c9d6'); R(x + 8, yb - 1, 2, 2, '#f6f1e2'); } }
  arbre(bl * .5, rangs - bh * .5, bl * .5); arbre(cols - bl * .5, rangs - bh * .5, bl * .5);
  return c;
}

/* ---------- Lettres de feu ---------- */
const POLICE = "Bangers, Impact, 'Arial Black', sans-serif", PENTE = -.15;
// lignes : [{ s, x, y (ligne de base), k (corps), l (largeur) }] ; chaque passe couvre toutes les lignes, pour un seul liseré
function brasier(ctx, lignes, t, flammes, coins) {
  ctx.transform(1, 0, PENTE, 1, 0, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const F = [];
  if (flammes) lignes.forEach((L, n) => {
    const k = L.k, N = Math.max(3, Math.round(L.l / (k * .34)));
    for (let i = 0; i <= N; i++) { const h = hash(i, n + 3), u = i / N, bord = coins && (i === 0 || i === N); F.push({ x: L.x - L.l / 2 + k * .06 + u * (L.l - k * .12) + (h - .5) * k * .12, y: L.y - k * .22, w: k * (.17 + h * .08) * (bord ? 1.25 : 1), h: k * (.66 + h * .27 + (bord ? .1 : 0) + Math.sin(t * 6 + i * 2.1 + n) * .05), s: k * (.1 + Math.sin(t * 4.3 + i * 1.3) * .08), k }); }
  });
  const langue = (f, z) => { const { x, y } = f, w = f.w * z, h = f.h * z, s = f.s * z; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.bezierCurveTo(x - w * 1.5, y - h * .45, x - w * .1, y - h * .5, x + s, y - h); ctx.bezierCurveTo(x + s + w * .1, y - h * .7, x + w * .5, y - h * .66, x + w * .75 + s * .4, y - h * .74); ctx.bezierCurveTo(x + w * .8, y - h * .5, x + w * 1.4, y - h * .35, x + w, y); ctx.bezierCurveTo(x + w * .8, y + w * .9, x - w * .8, y + w * .9, x - w, y); ctx.closePath(); };
  const texte = (f, e) => lignes.forEach(L => { ctx.font = L.k + 'px ' + POLICE; if (e) { ctx.lineWidth = L.k * e; ctx.strokeText(L.s, L.x, L.y); } else { f(L); ctx.fillText(L.s, L.x, L.y); } });
  const trait = (c, e) => { ctx.strokeStyle = c; F.forEach(f => { langue(f, 1); ctx.lineWidth = f.k * e; ctx.stroke(); }); };
  trait('#ffffff', .2); ctx.strokeStyle = '#ffffff'; texte(0, .32);
  trait('#7c1408', .08); ctx.strokeStyle = '#7c1408'; texte(0, .2);
  for (const [z, c] of [[1, '#ec4310'], [.8, '#ff9a1f'], [.58, '#ffd52e']]) { ctx.fillStyle = c; F.forEach(f => { langue(f, z); ctx.fill(); }); }
  ctx.strokeStyle = '#7c1408'; texte(0, .17);
  texte(L => { const d = ctx.createLinearGradient(0, L.y - L.k * .74, 0, L.y + L.k * .04); d.addColorStop(0, '#fff3a0'); d.addColorStop(.3, '#ffd52e'); d.addColorStop(.62, '#ff9a1f'); d.addColorStop(1, '#ec4310'); ctx.fillStyle = d; });
}
const mesure = (ctx, s, k) => { ctx.font = k + 'px ' + POLICE; return ctx.measureText(s).width; };
function options(ctx, o, t) { const { calme = false, alpha = 1, flammes = true } = o || {}; let maxL = o && o.maxL; if (!(maxL > 0)) maxL = Infinity; ctx.globalAlpha *= Math.max(0, Math.min(1, alpha)); return { t: calme ? 0 : +t || 0, flammes, maxL }; }
function feu(ctx, texte, cx, cy, corps, t = 0, opts) {
  texte = String(texte == null ? '' : texte); if (!texte || !(corps > 0)) return 0;
  ctx.save(); const o = options(ctx, opts, t); let l = mesure(ctx, texte, corps), tot = l + corps * .44;   // liseré et pente compris
  if (tot > o.maxL) { corps *= o.maxL / tot; l = mesure(ctx, texte, corps); tot = l + corps * .44; }
  ctx.translate(cx, cy); brasier(ctx, [{ s: texte, x: 0, y: corps * .35, k: corps, l }], o.t, o.flammes); ctx.restore(); return tot;
}
// supplément au contrat : le logo complet sur deux lignes, un seul liseré autour de l'ensemble
function logo(ctx, cx, cy, corps, t = 0, opts) {
  if (!(corps > 0)) return 0; const A = 'team de la loose:', B = 'assemble!';
  ctx.save(); const o = options(ctx, opts, t); let la = mesure(ctx, A, corps), lb = mesure(ctx, B, corps * 1.12), tot = Math.max(la, lb) + corps * .6;
  if (tot > o.maxL) { const z = o.maxL / tot; corps *= z; la = mesure(ctx, A, corps); lb = mesure(ctx, B, corps * 1.12); tot = Math.max(la, lb) + corps * .6; }
  ctx.translate(cx, cy); brasier(ctx, [{ s: A, x: 0, y: -corps * .06, k: corps, l: la }, { s: B, x: 0, y: corps * .92, k: corps * 1.12, l: lb }], o.t, o.flammes, true); ctx.restore(); return tot;
}

window.Sprites = { version: 1, HEROS, EXPRESSIONS, LISTE, get, draw, portrait, affiche, fond, feu, logo };
})();
