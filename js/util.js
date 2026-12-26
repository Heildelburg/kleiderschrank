// Kleine Helfer. `h` maskiert alle eingesetzten Werte, damit Nutzertext nie als HTML ausgeführt wird.
class Raw { constructor(s) { this.s = s; } }
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const conv = (v) => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(conv).join('') : v instanceof Raw ? v.s : esc(v);
export const h = (st, ...v) => new Raw(st.reduce((a, s, i) => a + s + (i < v.length ? conv(v[i]) : ''), ''));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const fmt = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('de-DE', o);
export const euro = (n) => Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
export const num = (v) => { let s = String(v ?? '').trim().replace(/[€\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = parseFloat(s); return Number.isFinite(n) && n >= 0 ? n : null; };
export const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
export const possessive = (n) => /[sßxz]$/i.test(n) ? `${n}’` : `${n}s`;
export const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
