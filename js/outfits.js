import { h, uid, iso, fmt, plural } from './util.js';
import { S, put, del, item, items, saveCfg, url } from './db.js';
import * as U from './ui.js';
import * as R from './rules.js';
import { wears } from './items.js';
import { forecast, findPlace, here } from './weather.js';
import { loadImg, canvas, ctx } from './image.js';
import { planPage } from './planner.js';
const { ic, chips, page, toast, ask, toggle, inp } = U;
const role = (i) => R.roleOf(i, S.cfg.cats);

// ---------- Darstellung: Ebenen {id,x,y,s,r} relativ zu einer 3:4-Fläche ----------
export function autoLayout(ids) {
  const l = items(ids), out = [], has = (f) => l.find(f), dress = has((i) => role(i) === 'dress'), outer = has((i) => role(i) === 'outer'), mids = l.filter((i) => role(i) === 'top' && R.isMid(i)), tops = l.filter((i) => role(i) === 'top' && !R.isMid(i)); let sm = 0;
  const add = (i, x, y, s) => i && out.push({ id: i.id, x, y, s, r: 0 }); const crowd = tops.length + mids.length + (outer ? 1 : 0) > 1;
  add(outer, crowd || dress ? 0.74 : 0.5, 0.27, 0.5); if (dress) add(dress, outer || mids.length ? 0.32 : 0.42, 0.4, 0.78); else l.filter((i) => role(i) === 'bottom').forEach((i, n) => add(i, 0.35 + n * 0.3, 0.7, 0.66));
  mids.forEach((i, n) => add(i, dress ? 0.7 : tops.length ? (outer ? 0.55 : 0.68) : 0.35, dress && outer ? 0.6 : (tops.length && outer ? 0.4 : 0.26) + n * 0.12, 0.44)); tops.forEach((i, n) => add(i, 0.29 + n * 0.12, 0.24, 0.46));
  l.filter((i) => role(i) === 'shoes').forEach((i, n) => add(i, 0.77, 0.87 - n * 0.16, 0.3)); l.filter((i) => role(i) === 'bag').forEach((i, n) => add(i, 0.8, 0.65 - n * 0.14, 0.3));
  for (const i of l) if (['acc', 'jewelry', 'swim'].includes(role(i))) add(i, 0.12 + (sm % 2) * 0.02, 0.52 + sm++ * 0.17, 0.2); return out;
}
const layersOf = (o) => (o.layout?.length ? o.layout.filter((l) => item(l.id)) : autoLayout(o.itemIds));
const st = (l) => `left:${l.x * 100}%;top:${l.y * 100}%;width:${l.s * 100}%;transform:translate(-50%,-50%) rotate(${l.r}deg)`;
export const board = (o, full) => h`<span class="board">${layersOf(o).map((l) => h`<span class="lay" style="${st(l)}">${U.pic(item(l.id), full)}</span>`)}</span>`;
export async function renderImage(o) {
  const c = canvas(1080, 1440), x = ctx(c); x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1440); x.imageSmoothingQuality = 'high';
  for (const l of layersOf(o)) { const p = item(l.id)?.photos[0]; if (!p) continue; const b = await (await fetch(await url(p, true))).blob(), im = await loadImg(b), s = l.s * 1080, k = s / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, hh = im.naturalHeight * k; x.save(); x.translate(l.x * 1080, l.y * 1440); x.rotate(l.r * Math.PI / 180); x.drawImage(im, -w / 2, -hh / 2, w, hh); x.restore(); }
  return new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))], 'outfit.jpg', { type: 'image/jpeg' });
}
export async function sharePage(o) { // Bild zuerst erzeugen, dann teilen: iOS verlangt dafür einen frischen Fingertipp
  const f = await renderImage(o), u = URL.createObjectURL(f); page({ title: 'Outfit teilen', keep: true, onClose: () => URL.revokeObjectURL(u), draw: () => h`<img class="shareimg" src="${u}" alt="Outfit als Bild">`, foot: () => h`<button class="btn" data-a="s">${ic('share')} Bild teilen</button>`, on: { s: () => U.shareFiles([f], 'Outfit') } });
}
// ---------- Tragen & Planen ----------
export async function wear(ids, date = iso(), x = {}) {
  const status = date > iso() ? 'plan' : 'worn', same = S.diary.find((d) => d.date === date && [...d.itemIds].sort().join() === [...ids].sort().join());
  if (same) { if (same.status === status) return toast('Das steht für diesen Tag schon im Kalender.'); await put('diary', { ...same, status }); } else await put('diary', { id: uid(), date, status, itemIds: [...ids], note: '', selfie: null, ...x }); toast(status === 'plan' ? `Geplant für ${fmt(date)}.` : 'Als getragen eingetragen.'); U.refresh();
}
export async function saveOutfit(ids, x = {}) { const same = S.outfits.find((o) => [...o.itemIds].sort().join() === [...ids].sort().join()); if (same && !x.layout) { toast('Dieses Outfit hast du schon gespeichert.'); return same; } const o = await put('outfits', { id: uid(), name: '', itemIds: [...ids], layout: null, occasions: [], fav: false, created: iso(), ...x }); toast('Outfit gespeichert.'); return o; }

// ---------- Heute ----------
const day = { occ: null, mood: 'Egal', seed: Math.random(), n: 0, wx: null, err: '', off: 0, manual: null, must: null, loading: false };
const WD = () => { const d = new Date().getDay(); return d && d < 6 ? 'Arbeit' : 'Freizeit'; };
const dateOf = () => { const d = new Date(); d.setDate(d.getDate() + day.off); return iso(d); };
const TEMPS = [['0', 'Kalt'], ['9', 'Kühl'], ['16', 'Mild'], ['22', 'Warm'], ['28', 'Heiß']];
export async function loadWeather() { if (!S.cfg.place || day.loading) return; day.loading = true; try { day.wx = await forecast(S.cfg.place); day.err = ''; } catch { day.err = 'Das Wetter ist gerade nicht erreichbar.'; } day.loading = false; if (today.root?.isConnected) today.redraw(); }
const cond = () => { const w = day.wx?.[dateOf()]; if (day.manual != null) return { temp: +day.manual, rain: false, w: null }; return w ? { temp: w.feel, rain: w.rain, w } : { temp: 16, rain: false, w: null }; };
// Vorschläge bleiben stehen, bis sich Auswahl, Wetter oder Schrank ändern – nicht schon durch einen Kalendereintrag.
let memo = {};
const ideas = (must) => { const c = cond(), key = JSON.stringify([must, day.occ, day.mood, c.temp, c.rain, day.seed, dateOf(), S.cfg.blocks, S.cfg.cats, S.items.map((i) => [i.id, i.status, i.type, i.cat, i.warmth, i.colors, i.occasions, i.fav, i.pattern, i.fit])]); if (memo.key !== key) memo = { key, r: R.suggest({ items: S.items, cats: S.cfg.cats, occ: day.occ, mood: day.mood, temp: c.temp, rain: c.rain, wears: wears(), blocks: S.cfg.blocks, must, today: dateOf(), seed: day.seed }) }; return memo.r; };
function ideaBlock(must) {
  const c = cond(), r = ideas(must); if (r.miss.length) return U.empty('Fast geschafft', `Für einen Vorschlag bei diesem Wetter brauche ich noch ${r.miss.join(' und ')} im Schrank.`, h`<button class="btn" data-a="addc">Kleidung hinzufügen</button>`);
  day.n = Math.min(day.n, r.list.length - 1); day.ids = r.list[day.n]; const l = items(day.ids), sig = [...day.ids].sort().join(), inCal = S.diary.some((d) => d.date === dateOf() && [...d.itemIds].sort().join() === sig);
  return h`<div class="idea">${board({ itemIds: day.ids })}<div class="ideanav"><button class="ibtn" data-a="prev" aria-label="Vorheriger Vorschlag" ${day.n ? '' : h`disabled`}>${ic('back')}</button><span>Vorschlag ${day.n + 1} von ${r.list.length}</span><button class="ibtn" data-a="nxt" aria-label="Nächster Vorschlag" ${day.n < r.list.length - 1 ? '' : h`disabled`}>${ic('next')}</button></div></div>
    <p class="names">${l.map((i) => i.name || i.type).join(' · ')}</p>
    ${r.notes.length > 0 && h`<p class="muted">Für „${day.occ}“ war nicht genug dabei. Diese Teile sind sonst für andere Anlässe: ${r.notes.join(', ')}.</p>`}${r.hints.length > 0 && h`<p class="muted">${r.hints.join(' ')}</p>`}
    <div class="row"><button class="btn" data-a="wear" ${inCal ? h`disabled` : ''}>${inCal ? 'Eingetragen' : day.off ? 'Für morgen planen' : 'Ziehe ich an'}</button><button class="btn soft" data-a="mix">${ic('shuffle')} Neue Ideen</button></div>
    <div class="row wrap"><button class="btn ghost sm" data-a="keep">Outfit speichern</button><button class="btn ghost sm" data-a="edit">Anpassen</button><button class="btn ghost sm" data-a="nope">Passt nicht zusammen</button></div>
    <div class="card tip"><h4>Schminktipp dazu</h4><p>${R.makeup({ occ: day.occ, mood: day.mood, items: l, temp: c.temp, rain: c.rain })}</p></div>`;
}
const ideaOn = (v) => ({
  chip: (d) => { if (d.k === 'off') day.off = +d.v; else if (d.k === 'manual') day.manual = day.manual === d.v ? null : d.v; else day[d.k] = d.v; day.n = 0; v().redraw(); }, prev: () => { day.n--; v().redraw(); }, nxt: () => { day.n++; v().redraw(); }, mix: () => { day.seed = Math.random(); day.n = 0; v().redraw(); },
  wear: () => wear(day.ids, dateOf(), { occasion: day.occ }), keep: () => saveOutfit(day.ids, { occasions: [day.occ] }), edit: () => collage({ itemIds: day.ids, occasions: [day.occ] }), addc: () => import('./items.js').then((m) => m.addSheet()),
  nope: async () => { const ids = await U.pickItems({ title: 'Welche zwei passen nicht?', chosen: [], filter: (i) => day.ids.includes(i.id), ok: 'Nie zusammen zeigen' }); if (!ids) return; if (ids.length !== 2) return toast('Bitte wähle genau zwei Teile.'); await saveCfg({ blocks: [...S.cfg.blocks, ids] }); day.n = 0; toast('Gemerkt. Diese beiden zeige ich nicht mehr zusammen.'); v().redraw(); },
});
export const today = {
  draw() {
    day.occ ||= WD(); const c = cond(), t = iso(), planned = S.diary.filter((d) => d.date === dateOf()), open = S.diary.filter((d) => d.status === 'plan' && d.date < t).sort((a, b) => b.date.localeCompare(a.date))[0], hr = new Date().getHours();
    const old = S.items.length > 4 && S.cfg.changes > 15 && (!S.cfg.lastBackup || Date.now() - S.cfg.lastBackup > 14 * 864e5);
    return h`<div class="head"><div><p class="muted">${hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hallo' : 'Guten Abend'}${S.cfg.name ? `, ${S.cfg.name}` : ''}</p><h1>Was ziehst du an?</h1></div></div>
    ${chips('off', [['0', 'Heute'], ['1', 'Morgen']], String(day.off))}
    ${S.cfg.place && c.w ? h`<div class="wx"><span class="emo">${R.WX(c.w.code)[1]}</span><div><b>${c.w.min}° bis ${c.w.max}°, ${R.WX(c.w.code)[0]}</b><small>${S.cfg.place.name} · gefühlt ${c.w.feel}° · Regen ${c.w.pr} %</small></div><button class="btn ghost sm" data-a="place">Ort</button></div>` : h`<div class="wx"><div><b>Wie ist das Wetter?</b><small>${day.err || (S.cfg.place ? 'Wird geladen …' : 'Wähle es selbst oder lege einen Ort fest.')}</small></div><button class="btn ghost sm" data-a="place">Ort festlegen</button></div>`}
    ${(!c.w || day.manual != null) && chips('manual', TEMPS, String(day.manual ?? '16'), { lab: 'Temperatur' })}
    ${open && h`<div class="card ask"><p>Am ${fmt(open.date)} war ein Outfit geplant. Hast du es getragen?</p><div class="row"><button class="btn sm" data-a="yes" data-id="${open.id}">Ja</button><button class="btn soft sm" data-a="no" data-id="${open.id}">Nein</button></div></div>`}
    ${planned.length > 0 && h`<h3>${day.off ? 'Morgen geplant' : 'Heute im Kalender'}</h3><div class="mini">${planned.map((d) => h`<button data-a="entry" data-id="${d.id}">${board(d)}<small>${d.status === 'plan' ? 'geplant' : 'getragen'}</small></button>`)}</div>`}
    ${chips('occ', R.OCC, day.occ, { lab: 'Anlass', show: true })}${chips('mood', R.MOODS, day.mood, { lab: 'Stimmung', show: true })}${ideaBlock()}
    ${old && h`<div class="card ask"><p>Dein letztes Backup ist ${S.cfg.lastBackup ? 'schon länger her' : 'noch nicht gemacht'}. Es dauert nur einen Moment.</p><button class="btn soft sm" data-a="backup">Backup machen</button></div>`}`;
  }, on: {},
};
Object.assign(today.on, ideaOn(() => today), { place: () => placePage((p) => saveCfg({ place: p }).then(() => { day.wx = null; day.manual = null; loadWeather(); })), entry: (d) => import('./planner.js').then((m) => m.entryPage(d.id)), backup: () => import('./more.js').then((m) => m.backupPage()),
  yes: async (d) => { const e = S.diary.find((x) => x.id === d.id); await put('diary', { ...e, status: 'worn' }); today.redraw(); }, no: async (d) => { const e = S.diary.find((x) => x.id === d.id); if (e.selfie) await del('photos', e.selfie); await del('diary', d.id); today.redraw(); } });
export function ideasFor(id) { day.occ ||= WD(); day.n = 0; const i = item(id); if (!i.occasions.includes(day.occ) && i.occasions[0]) day.occ = i.occasions[0]; const v = page({ title: `Mit: ${i.name}`, keep: true, draw: () => h`${chips('occ', R.OCC, day.occ, { lab: 'Anlass', show: true })}${chips('mood', R.MOODS, day.mood, { lab: 'Stimmung', show: true })}${ideaBlock(id)}`, on: {}, onClose: () => { day.n = 0; } }); Object.assign(v.on, ideaOn(() => v)); }
export function placePage(cb) {
  let q = '', l = [], msg = ''; const v = page({ title: 'Ort für das Wetter', keep: true, draw: () => h`${inp('q', 'Stadt oder Ort', q, { ph: 'z. B. Köln' })}<div class="row"><button class="btn" data-a="go">Suchen</button><button class="btn soft" data-a="here">Mein Standort</button></div><p class="muted">${msg || 'Für das Wetter wird nur dieser Ort abgefragt, auf etwa 10 km gerundet.'}</p><div class="list">${l.map((p, n) => h`<button data-a="pick" data-n="${n}"><b>${p.name}</b><small>${p.sub}</small></button>`)}</div>`, field: (k, x) => { q = x; },
    on: { go: async () => { if (!q.trim()) return; try { l = await findPlace(q.trim()); msg = l.length ? '' : 'Keinen Ort gefunden.'; } catch { msg = 'Keine Verbindung. Versuche es später noch einmal.'; } v.redraw(); }, here: async () => { const p = await here(); await cb(p); v.close(); }, pick: async (d) => { await cb(l[d.n]); v.close(); } } });
}

// ---------- Outfits: Durchwischen & Sammlung ----------
const sw = { dress: false, pos: {} }; let mode = 'swipe', fil = '';
const ROWS = () => sw.dress ? [['outer', 'Jacke', 1], ['mid', 'Darüber', 1], ['dress', 'Kleid'], ['shoes', 'Schuhe', 1], ['bag', 'Tasche', 1]] : [['outer', 'Jacke', 1], ['mid', 'Darüber', 1], ['base', 'Oberteil', 1], ['bottom', 'Unterteil'], ['shoes', 'Schuhe', 1], ['bag', 'Tasche', 1]];
const rowItems = (k) => S.items.filter((i) => i.status === 'active' && (k === 'mid' ? role(i) === 'top' && R.isMid(i) : k === 'base' ? role(i) === 'top' && !R.isMid(i) : role(i) === k));
const chosen = () => ROWS().map(([k]) => sw.pos[k]).filter((x) => x && item(x));
export const outfits = {
  draw() {
    const any = S.items.some((i) => i.status === 'active');
    return h`<div class="head"><h1>Outfits</h1><button class="ibtn solid" data-a="collage" aria-label="Neue Collage">${ic('plus')}</button></div><div class="seg">${[['swipe', 'Durchwischen'], ['saved', `Gespeichert (${S.outfits.length})`]].map(([k, l]) => h`<button class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k ? 'true' : 'false'}" data-a="mode" data-v="${k}">${l}</button>`)}</div>
    ${mode === 'swipe' ? (!any ? U.empty('Noch keine Kleidung', 'Füge zuerst ein paar Teile hinzu.') : h`<div class="row wrap">${chips('d', [['0', 'Zweiteiler'], ['1', 'Kleid']], sw.dress ? '1' : '0')}<button class="btn ghost sm" data-a="rand">${ic('shuffle')} Mischen</button></div>
      ${ROWS().map(([k, l, opt]) => { const x = rowItems(k); return x.length > 0 && h`<div class="swl">${l}</div><div class="sw" data-row="${k}"><span class="pad"></span>${opt && h`<div class="swi none" data-id="">ohne</div>`}${x.map((i) => h`<div class="swi" data-id="${i.id}">${U.pic(i)}</div>`)}<span class="pad"></span></div>`; })}
      <div class="row sticky"><button class="btn" data-a="wear">Anziehen</button><button class="btn soft" data-a="save">Speichern</button><button class="btn soft" data-a="free">Collage</button></div>`) :
      !S.outfits.length ? U.empty('Noch keine Outfits', 'Wische dir eins zusammen, speichere einen Vorschlag oder lege eine freie Collage an.', h`<button class="btn" data-a="collage">Freie Collage</button>`) : h`${chips('fil', [['', 'Alle'], ['fav', 'Favoriten'], ...R.OCC], fil)}<div class="grid two">${S.outfits.filter((o) => !fil || (fil === 'fav' ? o.fav : o.occasions.includes(fil))).sort((a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id)).map((o) => h`<button class="ocard" data-a="open" data-id="${o.id}">${board(o)}<b>${o.name || o.occasions.join(', ') || 'Outfit'}</b></button>`)}</div>`}`;
  },
  after(r) {
    for (const row of r.querySelectorAll('.sw')) { const k = row.dataset.row, els = [...row.querySelectorAll('.swi')]; let cur = els.find((e) => e.dataset.id === (sw.pos[k] ?? '')) || els[0]; if (sw.pos[k] === undefined && !['outer', 'mid', 'bag'].includes(k)) cur = els.find((e) => e.dataset.id) || cur; sw.pos[k] = cur.dataset.id;
      const mark = () => els.forEach((e) => e.classList.toggle('on', e.dataset.id === sw.pos[k])); row.scrollLeft = cur.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2; mark();
      row.onscroll = () => { const m = row.scrollLeft + row.clientWidth / 2; let b = els[0], bd = 1e9; for (const e of els) { const d = Math.abs(e.offsetLeft + e.offsetWidth / 2 - m); if (d < bd) { bd = d; b = e; } } if (sw.pos[k] !== b.dataset.id) { sw.pos[k] = b.dataset.id; mark(); } }; els.forEach((e) => { e.onclick = () => row.scrollTo({ left: e.offsetLeft - (row.clientWidth - e.offsetWidth) / 2, behavior: 'smooth' }); }); }
  },
  on: { mode: (d) => { mode = d.v; outfits.redraw(); }, chip: (d) => { if (d.k === 'd') sw.dress = d.v === '1'; else fil = d.v; outfits.redraw(); }, rand: () => { for (const [k, , o] of ROWS()) { const x = [...rowItems(k).map((i) => i.id), ...(o && ['outer', 'mid'].includes(k) ? [''] : [])]; if (x.length) sw.pos[k] = x[Math.floor(Math.random() * x.length)]; } outfits.redraw(); }, wear: () => chosen().length ? wear(chosen()) : toast('Wähle zuerst etwas aus.'), save: async () => { if (!chosen().length) return toast('Wähle zuerst etwas aus.'); await saveOutfit(chosen()); outfits.redraw(); }, free: () => collage({ itemIds: chosen() }), collage: () => collage({ itemIds: [] }), open: (d) => outfitPage(d.id) },
};
export function outfitPage(id) {
  const g = () => S.outfits.find((o) => o.id === id), v = page({ title: 'Outfit', draw() { const o = g(); if (!o) { setTimeout(() => v.close()); return h``; } const n = S.diary.filter((d) => d.status === 'worn' && [...d.itemIds].sort().join() === [...o.itemIds].sort().join()).length;
    return h`${board(o, true)}<div class="row wrap"><button class="btn" data-a="wear">Heute anziehen</button><button class="btn soft" data-a="plan">Planen</button><button class="btn soft" data-a="share">${ic('share')} Teilen</button><button class="ibtn ${o.fav ? 'fav' : ''}" data-a="fav" aria-label="Favorit" aria-pressed="${o.fav ? 'true' : 'false'}">${ic('heart', o.fav)}</button></div>${inp('name', 'Name', o.name, { ph: 'z. B. Bürotag im Herbst' })}<h4>Anlässe</h4>${chips('occ', R.OCC, o.occasions)}<p class="muted">${n ? `${n}× so getragen` : 'So noch nicht getragen'}</p><div class="grid">${items(o.itemIds).map((i) => U.tile(i, 'item'))}</div><div class="row wrap"><button class="btn soft" data-a="edit">Collage bearbeiten</button><button class="btn ghost dangert" data-a="del">Löschen</button></div>`; },
    field: (k, x, t, end) => end && put('outfits', { ...g(), name: x }), on: { wear: () => wear(g().itemIds), plan: () => planPage(g().itemIds), share: () => sharePage(g()), fav: () => put('outfits', { ...g(), fav: !g().fav }).then(() => v.redraw()), chip: (d) => put('outfits', { ...g(), occasions: toggle(g().occasions, d.v) }).then(() => v.redraw()), item: (d) => import('./items.js').then((m) => m.itemPage(d.id)), edit: () => collage(g()), del: async () => { if (await ask('Outfit löschen?', 'Die Kleidungsstücke bleiben erhalten.', 'Löschen', { danger: true })) { await del('outfits', id); v.close(); } } } });
}

// ---------- Freie Collage ----------
export function collage(o) {
  let L = structuredClone(layersOf(o)), cur = null, dirty = false; const pts = new Map(); let g0 = null;
  const v = page({ title: 'Collage', keep: true, leave: async () => !dirty || await ask('Collage verwerfen?', '', 'Verwerfen', { danger: true }), foot: () => h`<button class="btn soft" data-a="add">${ic('plus')} Teile</button><button class="btn" data-a="save" ${L.length ? '' : h`disabled`}>Speichern</button>`,
    draw: () => h`<div class="board stage">${L.map((l) => h`<span class="lay ${l.id === cur ? 'cur' : ''}" data-id="${l.id}" style="${st(l)}">${U.pic(item(l.id), true)}</span>`)}${!L.length && h`<p class="muted mid">Tippe unten auf „Teile“.</p>`}</div><p class="muted">Ziehen zum Verschieben, mit zwei Fingern vergrößern und drehen.</p><div class="row wrap tools">${[['big', 'Größer'], ['small', 'Kleiner'], ['rot', 'Drehen'], ['front', 'Nach vorn'], ['back2', 'Nach hinten'], ['rm', 'Entfernen']].map(([a, l]) => h`<button class="btn soft sm" data-a="${a}" ${cur ? '' : h`disabled`}>${l}</button>`)}</div>`,
    on: { add: async () => { const ids = await U.pickItems({ chosen: L.map((l) => l.id), filter: (i) => ['active', 'wish'].includes(i.status) }); if (!ids) return; const au = autoLayout(ids); L = [...L.filter((l) => ids.includes(l.id)), ...au.filter((a) => !L.some((l) => l.id === a.id))]; dirty = true; v.redraw(); }, big: () => mod((l) => { l.s = Math.min(1.3, l.s * 1.12); }), small: () => mod((l) => { l.s = Math.max(0.08, l.s / 1.12); }), rot: () => mod((l) => { l.r = (l.r + 15) % 360; }), front: () => { L.push(...L.splice(L.findIndex((l) => l.id === cur), 1)); dirty = true; v.redraw(); }, back2: () => { L.unshift(...L.splice(L.findIndex((l) => l.id === cur), 1)); dirty = true; v.redraw(); }, rm: () => { L = L.filter((l) => l.id !== cur); cur = null; dirty = true; v.redraw(); },
      save: async () => { const ids = L.map((l) => l.id); if (o.id) { await put('outfits', { ...o, itemIds: ids, layout: L }); toast('Gespeichert.'); } else await saveOutfit(ids, { layout: L, occasions: o.occasions || [] }); v.close(); } },
    after(r) { const s = U.$('.stage', r); s.onpointerdown = (e) => { const t = e.target.closest('.lay'); if (!pts.size) { cur = t?.dataset.id || null; for (const x of s.querySelectorAll('.lay')) x.classList.toggle('cur', x.dataset.id === cur); for (const b of r.querySelectorAll('.tools button')) b.disabled = !cur; } if (!cur) return; e.preventDefault(); s.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); start(); };
      s.onpointermove = (e) => { if (!pts.has(e.pointerId) || !g0) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const l = L.find((x) => x.id === cur), n = geo(), b = s.getBoundingClientRect(); l.x = Math.max(0, Math.min(1, g0.l.x + (n.x - g0.g.x) / b.width)); l.y = Math.max(0, Math.min(1, g0.l.y + (n.y - g0.g.y) / b.height)); if (n.d && g0.g.d) { l.s = Math.max(0.08, Math.min(1.3, g0.l.s * n.d / g0.g.d)); l.r = g0.l.r + (n.a - g0.g.a) * 180 / Math.PI; } dirty = true; s.querySelector('.lay.cur').style.cssText = st(l); };
      s.onpointerup = s.onpointercancel = (e) => { pts.delete(e.pointerId); pts.size ? start() : (g0 = null); }; } });
  const geo = () => { const p = [...pts.values()], [a, b] = p; return b ? { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]) } : { x: a[0], y: a[1], d: 0, a: 0 }; }, start = () => { g0 = { g: geo(), l: { ...L.find((x) => x.id === cur) } }; }, mod = (f) => { f(L.find((l) => l.id === cur)); dirty = true; v.redraw(); };
}
