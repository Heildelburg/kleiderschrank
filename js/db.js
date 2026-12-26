// Alles liegt lokal in IndexedDB. S ist der Arbeitsspeicher, Fotos werden erst bei Bedarf geladen.
import { uid } from './util.js';
import { DEFAULT_CATS } from './rules.js';
const LISTS = ['items', 'outfits', 'diary', 'trips'];
let db;
export const S = { items: [], outfits: [], diary: [], trips: [], cfg: {} };
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t) => new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); });
export async function open() {
  const r = indexedDB.open('kleiderschrank', 1);
  r.onupgradeneeded = () => { for (const s of [...LISTS, 'photos', 'meta']) r.result.createObjectStore(s, { keyPath: 'id' }); };
  db = await req(r);
  await load();
  navigator.storage?.persist?.().catch(() => {});
}
export const defaults = () => ({ id: 'cfg', name: '', place: null, cats: structuredClone(DEFAULT_CATS), blocks: [], sortMonths: 6, autoCut: true, lastBackup: null, changes: 0, ready: false });
async function load() {
  for (const s of LISTS) S[s] = await req(db.transaction(s).objectStore(s).getAll());
  S.cfg = { ...defaults(), ...(await req(db.transaction('meta').objectStore('meta').get('cfg'))) };
}
export async function put(store, o) {
  o.id ||= uid();
  const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(o); await done(t);
  if (S[store]) { const i = S[store].findIndex((x) => x.id === o.id); i < 0 ? S[store].push(o) : (S[store][i] = o); await touch(); }
  return o;
}
export async function del(store, id) {
  const t = db.transaction(store, 'readwrite'); t.objectStore(store).delete(id); await done(t);
  if (S[store]) { S[store] = S[store].filter((x) => x.id !== id); await touch(); } else dropUrl(id);
}
export async function saveCfg(p = {}) { Object.assign(S.cfg, p); const t = db.transaction('meta', 'readwrite'); t.objectStore('meta').put(S.cfg); await done(t); }
const touch = () => saveCfg({ changes: (S.cfg.changes || 0) + 1 });
export const item = (id) => S.items.find((x) => x.id === id);
export const items = (ids) => (ids || []).map(item).filter(Boolean);

// Fotos
export const photo = (id) => req(db.transaction('photos').objectStore('photos').get(id));
export const photoIds = () => req(db.transaction('photos').objectStore('photos').getAllKeys());
export const blobOf = (x) => new Blob([x.b], { type: x.t });
const urls = new Map();
export function dropUrl(id) { for (const k of [id + ':t', id + ':f']) { const u = urls.get(k); if (u) { u.then((x) => x && URL.revokeObjectURL(x)); urls.delete(k); } } }
export function url(id, full) {
  const k = id + (full ? ':f' : ':t');
  if (!urls.has(k)) urls.set(k, photo(id).then((p) => p ? URL.createObjectURL(blobOf(full ? (p.useCut && p.cut) || p.orig : p.thumb)) : ''));
  return urls.get(k);
}
export async function putPhoto(p) { await put('photos', p); dropUrl(p.id); return p; }
export async function cleanPhotos() {
  const used = new Set([...S.items.flatMap((i) => i.photos || []), ...S.diary.map((d) => d.selfie)]);
  for (const id of await photoIds()) if (!used.has(id)) await del('photos', id);
}
export async function removeItem(id) {
  const it = item(id); if (!it) return;
  for (const p of it.photos || []) await del('photos', p);
  await del('items', id);
}
// Ersetzt den gesamten Bestand in einer einzigen Transaktion: entweder alles oder nichts.
export async function replaceAll(data, photos) {
  const t = db.transaction([...LISTS, 'photos', 'meta'], 'readwrite');
  for (const s of LISTS) { const o = t.objectStore(s); o.clear(); for (const x of data[s] || []) o.put(x); }
  const o = t.objectStore('photos'); o.clear(); for (const p of photos) o.put(p);
  t.objectStore('meta').put({ ...defaults(), ...data.cfg, id: 'cfg', ready: true });
  await done(t); [...urls.keys()].forEach((k) => dropUrl(k.slice(0, -2))); await load();
}
