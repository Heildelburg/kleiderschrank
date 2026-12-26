// Bildverarbeitung komplett auf dem Gerät: Freistellen, Farben erkennen, Kleidungsart schätzen.
import { uid } from './util.js';
export const PALETTE = { Schwarz: '#1b1b1d', Weiß: '#f7f7f5', Grau: '#8d9094', Beige: '#d9c7a8', Braun: '#6f4a30', Dunkelblau: '#1f2c4d', Blau: '#2f62b5', Hellblau: '#a3c4e4', Türkis: '#2aa5a0', Grün: '#2f7d46', Oliv: '#6b6b3a', Gelb: '#f0cb3f', Orange: '#e8812f', Rot: '#c62a2f', Bordeaux: '#6b1f30', Rosa: '#eeb6c2', Pink: '#dd3f86', Lila: '#7d529f', Gold: '#c9a24a', Silber: '#c3c7cb', Bunt: 'conic-gradient(#c62a2f,#f0cb3f,#2f7d46,#2f62b5,#7d529f,#c62a2f)' };
const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
export function lab(r, g, b) {
  r = lin[r]; g = lin[g]; b = lin[b];
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const hexLab = (x) => lab(parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16));
const NAMED = Object.entries(PALETTE).filter(([n]) => !['Bunt', 'Gold', 'Silber'].includes(n)).map(([n, c]) => [n, hexLab(c)]);

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const ctx = (c) => c.getContext('2d', { willReadFrequently: true });
export function loadImg(blob) {
  return new Promise((ok, no) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 2e3); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('Dieses Bild lässt sich nicht öffnen.')); }; i.src = u; });
}
export function scale(src, max) {
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w, h)), c = canvas(w * k, h * k), x = ctx(c);
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c;
}
export async function pack(c, t = 'image/png', q = 0.85) {
  const b = await new Promise((ok) => c.toBlob(ok, t, q)); if (!b) throw new Error('Das Bild konnte nicht gespeichert werden.');
  return { b: await b.arrayBuffer(), t: b.type };
}

function kmeans(px, idx, k) { // px: Float32 Lab, idx: Pixelnummern
  const step = Math.max(1, Math.floor(idx.length / 2500)), pts = []; for (let i = 0; i < idx.length; i += step) pts.push(idx[i]);
  if (!pts.length) return [];
  const C = [[px[pts[0] * 3], px[pts[0] * 3 + 1], px[pts[0] * 3 + 2]]];
  const d2 = (p, c) => (px[p * 3] - c[0]) ** 2 + (px[p * 3 + 1] - c[1]) ** 2 + (px[p * 3 + 2] - c[2]) ** 2;
  while (C.length < k) { let best = -1, far = pts[0]; for (const p of pts) { const m = Math.min(...C.map((c) => d2(p, c))); if (m > best) { best = m; far = p; } } if (best < 9) break; C.push([px[far * 3], px[far * 3 + 1], px[far * 3 + 2]]); }
  let out;
  for (let it = 0; it < 7; it++) {
    out = C.map(() => ({ n: 0, m: [0, 0, 0], v: 0 }));
    for (const p of pts) { let b = 0, bd = 1e9; C.forEach((c, i) => { const d = d2(p, c); if (d < bd) { bd = d; b = i; } }); const o = out[b]; o.n++; o.v += bd; for (let j = 0; j < 3; j++) o.m[j] += px[p * 3 + j]; }
    out.forEach((o, i) => { if (o.n) C[i] = o.m.map((x) => x / o.n); });
  }
  return out.map((o, i) => ({ c: C[i], w: o.n / pts.length, v: Math.max(12, o.v / Math.max(1, o.n) / 3) })).filter((o) => o.w > 0.012);
}
const like = (px, i, M) => { let s = 1e-9; for (const m of M) { const d = (px[i * 3] - m.c[0]) ** 2 + (px[i * 3 + 1] - m.c[1]) ** 2 + (px[i * 3 + 2] - m.c[2]) ** 2; s += m.w * Math.exp(-d / (2 * m.v)) / m.v ** 1.5; } return Math.log(s); };

function components(on, w, h) {
  const id = new Int32Array(w * h).fill(-1), list = [], st = [];
  for (let s = 0; s < id.length; s++) {
    if (!on[s] || id[s] >= 0) continue; const o = { n: 0, edge: 0, sum: 0, id: list.length }; id[s] = o.id; st.push(s);
    while (st.length) { const p = st.pop(), x = p % w, y = (p - x) / w; o.n++; if (!x || !y || x === w - 1 || y === h - 1) o.edge++;
      if (x && on[p - 1] && id[p - 1] < 0) { id[p - 1] = o.id; st.push(p - 1); } if (x < w - 1 && on[p + 1] && id[p + 1] < 0) { id[p + 1] = o.id; st.push(p + 1); }
      if (y && on[p - w] && id[p - w] < 0) { id[p - w] = o.id; st.push(p - w); } if (y < h - 1 && on[p + w] && id[p + w] < 0) { id[p + w] = o.id; st.push(p + w); } }
    list.push(o);
  }
  return { id, list };
}

/* Freistellen: Farbmodelle für Rand (Hintergrund) und Mitte (Kleidung) werden abwechselnd verfeinert
   und über Nachbarpixel geglättet. Liefert null, wenn das Ergebnis nicht vertrauenswürdig ist. */
export function removeBg(src) {
  const s = scale(src, 360), w = s.width, h = s.height, N = w * h, d = ctx(s).getImageData(0, 0, w, h).data, px = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const l = lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); px[i * 3] = l[0] * 0.8; px[i * 3 + 1] = l[1] * 1.3; px[i * 3 + 2] = l[2] * 1.3; }
  const band = Math.max(3, Math.round(Math.min(w, h) * 0.045)), border = [], prior = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, e = Math.min(x, y, w - 1 - x, h - 1 - y); if (e < band) border.push(i); prior[i] = e < band ? -3 : 0.6 - 1.6 * Math.hypot((x / w - 0.5) * 1.5, (y / h - 0.5) * 1.3) ** 2; }
  let B = kmeans(px, border, 6); const far = new Float32Array(N);
  for (let i = 0; i < N; i++) { let m = 1e9; for (const c of B) m = Math.min(m, ((px[i * 3] - c.c[0]) ** 2 + (px[i * 3 + 1] - c.c[1]) ** 2 + (px[i * 3 + 2] - c.c[2]) ** 2) / (c.v + 25)); far[i] = m; }
  let p = new Float32Array(N); for (let i = 0; i < N; i++) p[i] = far[i] > 5 && prior[i] > -3 ? 0.9 : 0.1;
  const wr = new Float32Array(N), wd = new Float32Array(N), diff = (a, b) => (px[a * 3] - px[b * 3]) ** 2 + (px[a * 3 + 1] - px[b * 3 + 1]) ** 2 + (px[a * 3 + 2] - px[b * 3 + 2]) ** 2;
  let mean = 0; for (let i = 0; i < N - w; i++) mean += diff(i, i + w); mean = Math.max(4, mean / N);
  for (let i = 0; i < N; i++) { if (i % w < w - 1) wr[i] = 0.15 + Math.exp(-diff(i, i + 1) / (3 * mean)); if (i < N - w) wd[i] = 0.15 + Math.exp(-diff(i, i + w) / (3 * mean)); }
  for (let round = 0; round < 3; round++) {
    const fg = [], bg = []; for (let i = 0; i < N; i++) (p[i] > 0.5 ? fg : bg).push(i);
    if (fg.length < N * 0.015) return null;
    const F = kmeans(px, fg, 6); B = kmeans(px, round ? bg : border, 7);
    const u = new Float32Array(N); for (let i = 0; i < N; i++) u[i] = Math.max(-5, Math.min(5, like(px, i, F) - like(px, i, B))) + prior[i];
    for (let it = 0; it < 24; it++) { const q = new Float32Array(N); for (let i = 0; i < N; i++) { let a = u[i]; if (i % w < w - 1) a += 2.2 * wr[i] * (2 * p[i + 1] - 1); if (i % w) a += 2.2 * wr[i - 1] * (2 * p[i - 1] - 1); if (i < N - w) a += 2.2 * wd[i] * (2 * p[i + w] - 1); if (i >= w) a += 2.2 * wd[i - w] * (2 * p[i - w] - 1); q[i] = 1 / (1 + Math.exp(-a)); } p = q; }
  }
  const on = new Uint8Array(N); for (let i = 0; i < N; i++) on[i] = p[i] > 0.5;
  const fgC = components(on, w, h), big = Math.max(0, ...fgC.list.map((o) => o.n)); for (let i = 0; i < N; i++) if (on[i] && fgC.list[fgC.id[i]].n < big * 0.12) on[i] = 0;
  const off = on.map((x) => x ? 0 : 1), bgC = components(off, w, h); // Löcher im Stoff schließen, echte Lücken (Arm/Bein) behalten
  for (let i = 0; i < N; i++) if (off[i]) { const o = bgC.list[bgC.id[i]]; if (!o.edge) o.sum += far[i] < 3 ? 1 : 0; }
  for (let i = 0; i < N; i++) if (off[i]) { const o = bgC.list[bgC.id[i]]; if (!o.edge && (o.n < N * 0.002 || o.sum / o.n < 0.7)) on[i] = 1; }
  let area = 0, edge = 0; for (let i = 0; i < N; i++) if (on[i]) { area++; const x = i % w, y = (i - x) / w; if (!x || !y || x === w - 1 || y === h - 1) edge++; }
  if (area < N * 0.03 || area > N * 0.93 || edge > (w + h) * 0.9) return null;
  const m = canvas(w, h), mx = ctx(m), md = mx.createImageData(w, h); for (let i = 0; i < N; i++) md.data[i * 4 + 3] = on[i] ? 255 : 0; mx.putImageData(md, 0, 0);
  const big2 = canvas(src.width, src.height), bx = ctx(big2); bx.imageSmoothingQuality = 'high'; bx.drawImage(m, 0, 0, src.width, src.height);
  const out = canvas(src.width, src.height), ox = ctx(out); ox.drawImage(src, 0, 0);
  const a = bx.getImageData(0, 0, src.width, src.height).data, im = ox.getImageData(0, 0, src.width, src.height);
  for (let i = 3; i < a.length; i += 4) { const t = Math.max(0, Math.min(1, (a[i] / 255 - 0.42) / 0.4)); im.data[i] = Math.round(255 * t * t * (3 - 2 * t)); }
  ox.putImageData(im, 0, 0); return out;
}
export function hasAlpha(c) { const s = scale(c, 80), d = ctx(s).getImageData(0, 0, s.width, s.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 40) n++; return n > d.length / 4 * 0.04; }
export function trim(c) {
  const { width: w, height: h } = c, d = ctx(c).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const o = canvas(x1 - x0 + 1, y1 - y0 + 1); ctx(o).drawImage(c, -x0, -y0); return { c: o, x: x0, y: y0 };
}
export function colors(c, cut) {
  const s = scale(c, 90), w = s.width, h = s.height, d = ctx(s).getImageData(0, 0, w, h).data, px = new Float32Array(w * h * 3), idx = [];
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w; if (d[i * 4 + 3] < 200 || (!cut && (x < w * 0.28 || x > w * 0.72 || y < h * 0.28 || y > h * 0.72))) continue; const l = lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); px.set(l, i * 3); idx.push(i); }
  const by = {}; for (const m of kmeans(px, idx, 6)) { const ch = Math.hypot(m.c[1], m.c[2]); let best = '', bd = 1e9; for (const [n, l] of NAMED) { const lc = Math.hypot(l[1], l[2]); let e = 0.45 * (m.c[0] - l[0]) ** 2 + 1.5 * ((m.c[1] - l[1]) ** 2 + (m.c[2] - l[2]) ** 2); if (ch < 7 && lc > 12) e += 700; if (e < bd) { bd = e; best = n; } } by[best] = (by[best] || 0) + m.w; }
  const l = Object.entries(by).sort((a, b) => b[1] - a[1]); if (l.filter((x) => x[1] > 0.12).length > 3) return ['Bunt'];
  return l.filter((x, i) => !i || x[1] > 0.17).slice(0, 3).map((x) => x[0]);
}
/* Reine Schätzung aus der Silhouette – in der App immer als Vorschlag gekennzeichnet. */
export function guessType(cut, cols = []) {
  if (!cut) return null; const s = scale(cut, 160), w = s.width, h = s.height, d = ctx(s).getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 128;
  const ar = h / w, cs = components(on, w, h).list.sort((a, b) => b.n - a.n), pair = cs[1] && cs[1].n > cs[0].n * 0.5;
  const runs = (fy) => { let n = 0, prev = 0; const y = Math.floor(h * fy); for (let x = 0; x < w; x++) { const v = on[y * w + x]; if (v && !prev) n++; prev = v; } return n; };
  const legs = [0.75, 0.82, 0.9].filter((y) => runs(y) === 2).length >= 2;
  if (pair && ar < 1.5) return 'Sneaker'; if (ar < 0.72) return 'Sneaker';
  if (legs && ar > 1.4) return cols.some((c) => /blau/i.test(c)) ? 'Jeans' : 'Stoffhose'; if (legs && ar > 0.6) return 'Shorts';
  if (ar > 1.55) return 'Kleid'; return 'T-Shirt';
}
export async function makePhoto(blob, { cut = true, plain = false } = {}) {
  const c = scale(await loadImg(blob), 900), p = { id: uid(), cut: null, box: null, useCut: false }, alpha = !plain && hasAlpha(c);
  p.orig = await pack(c, alpha ? 'image/png' : 'image/jpeg'); let t = null;
  if (alpha) t = trim(c); else if (cut && !plain) { const r = removeBg(c); if (r) t = trim(r); }
  if (t) { p.cut = await pack(t.c); p.box = { x: t.x, y: t.y }; p.useCut = true; }
  p.thumb = await pack(scale(t ? t.c : c, 420), t ? 'image/png' : 'image/jpeg');
  const cols = plain ? [] : colors(t ? t.c : c, !!t); return { photo: p, colors: cols, type: plain ? null : guessType(t?.c, cols), failed: cut && !t && !plain };
}
export async function setCut(p, full) { // full: Canvas in Originalgröße mit Transparenz, null = Original zeigen
  if (full) { const t = trim(full); if (!t) throw new Error('Es ist nichts übrig geblieben. Bitte male etwas zurück.'); p.cut = await pack(t.c); p.box = { x: t.x, y: t.y }; p.useCut = true; p.thumb = await pack(scale(t.c, 420)); }
  else { p.useCut = false; p.thumb = await pack(scale(await loadImg(new Blob([p.orig.b], { type: p.orig.t })), 420), p.orig.t); }
  return p;
}
