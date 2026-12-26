import { h, uid, num, euro, fmt, iso, safeUrl, plural } from './util.js';
import { S, put, del, item, photo, putPhoto, removeItem, saveCfg, blobOf } from './db.js';
import * as U from './ui.js';
import * as R from './rules.js';
import { makePhoto, setCut, loadImg, canvas, ctx, PALETTE } from './image.js';
import { vintedPage } from './more.js';
import { ideasFor } from './outfits.js';
const { ic, chips, swatches, inp, sel, filebtn, page, toast, ask, toggle, tile } = U;

export function wears() { // Tragehäufigkeit aus dem Kalender plus geschätzter Vorgeschichte
  const m = {}; for (const i of S.items) m[i.id] = { n: i.baseWears || 0, last: null };
  const t = iso(); for (const d of S.diary) if (d.status === 'worn' && d.date <= t) for (const id of d.itemIds) if (m[id]) { m[id].n++; if (!m[id].last || d.date > m[id].last) m[id].last = d.date; } return m;
}
const catName = (i) => S.cfg.cats.find((c) => c.id === i.cat)?.name || 'Ohne Kategorie';
export const blank = (o = {}) => ({ id: uid(), name: '', cat: S.cfg.cats[0].id, type: '', colors: [], pattern: 'Uni', seasons: [], occasions: [], warmth: 1, fit: '', brand: '', size: '', price: null, bought: '', material: '', care: '', condition: 'Sehr gut', baseWears: 0, link: '', tags: [], notes: '', fav: false, photos: [], status: 'active', created: iso(), ...o });

// ---------- Schrank ----------
const flt = { q: '', cat: '', color: '', season: '', occ: '', tag: '', fav: false, sort: 'neu', open: false };
const match = (i) => (!flt.cat || i.cat === flt.cat) && (!flt.color || i.colors.includes(flt.color)) && (!flt.season || i.seasons.includes(flt.season)) && (!flt.occ || i.occasions.includes(flt.occ)) && (!flt.tag || i.tags.includes(flt.tag)) && (!flt.fav || i.fav) && (!flt.q || [i.name, i.type, i.brand, i.material, i.notes, ...i.colors, ...i.tags].join(' ').toLowerCase().includes(flt.q.toLowerCase()));
export const closet = {
  results() {
    const w = wears(), all = S.items.filter((i) => ['active', 'sell', 'donate'].includes(i.status)), l = all.filter(match), so = { neu: (a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id), name: (a, b) => (a.name || a.type).localeCompare(b.name || b.type, 'de'), oft: (a, b) => w[b.id].n - w[a.id].n, selten: (a, b) => w[a.id].n - w[b.id].n, preis: (a, b) => (b.price || 0) - (a.price || 0) }; l.sort(so[flt.sort]);
    if (!all.length) return U.empty('Dein Schrank ist noch leer', 'Fotografiere ein paar Lieblingsteile. Mit fünf bis zehn Teilen kommen schon Outfit-Vorschläge.', h`<button class="btn" data-a="add">Kleidung hinzufügen</button>`);
    if (!l.length) return U.empty('Nichts gefunden', 'Probiere andere Filter.', h`<button class="btn soft" data-a="reset">Filter zurücksetzen</button>`);
    const sub = (i) => i.status !== 'active' ? (i.status === 'sell' ? 'Zu verkaufen' : 'Zu spenden') : w[i.id].n ? `${w[i.id].n}× getragen` : 'noch nie getragen';
    if (flt.cat || flt.q || flt.color || flt.season || flt.occ || flt.tag || flt.fav) return h`<p class="muted">${plural(l.length, 'Teil', 'Teile')}</p><div class="grid">${l.map((i) => tile(i, 'open', sub(i)))}</div>`;
    return S.cfg.cats.map((c) => { const x = l.filter((i) => i.cat === c.id); return x.length && h`<section class="rail"><button class="railh" data-a="cat" data-v="${c.id}"><h3>${c.name}</h3><span>${x.length} ${ic('next')}</span></button><div class="rod">${x.map((i) => tile(i, 'open', sub(i)))}</div></section>`; });
  },
  draw() {
    const act = S.items.filter((i) => i.status !== 'wish'), tags = [...new Set(act.flatMap((i) => i.tags))], n = [flt.color, flt.season, flt.occ, flt.tag, flt.fav].filter(Boolean).length;
    return h`<div class="head"><h1>Schrank</h1><button class="ibtn solid" data-a="add" aria-label="Kleidung hinzufügen">${ic('plus')}</button></div>
    <div class="row"><input class="search" type="search" data-f="q" value="${flt.q}" placeholder="Suchen, z. B. blau oder Zara" aria-label="Suchen"><button class="btn soft sm" data-a="filter">Filter${n ? ` (${n})` : ''}</button></div>
    ${chips('cat', [['', 'Alle'], ...S.cfg.cats.filter((c) => act.some((i) => i.cat === c.id)).map((c) => [c.id, c.name])], flt.cat)}
    ${flt.open && h`<div class="card">${sel('sort', 'Sortieren', flt.sort, [['neu', 'Neueste zuerst'], ['name', 'Name'], ['oft', 'Am häufigsten getragen'], ['selten', 'Am seltensten getragen'], ['preis', 'Preis']])}
      <h4>Farbe</h4>${chips('color', [...new Set(act.flatMap((i) => i.colors))], flt.color)}<h4>Jahreszeit</h4>${chips('season', R.SEASONS, flt.season)}<h4>Anlass</h4>${chips('occ', R.OCC, flt.occ)}${tags.length > 0 && h`<h4>Schlagwort</h4>${chips('tag', tags, flt.tag)}`}<h4>Favoriten</h4>${chips('fav', [['1', 'Nur Favoriten']], flt.fav ? '1' : '')}<button class="btn ghost" data-a="reset">Zurücksetzen</button></div>`}
    <div id="res">${closet.results()}</div>`;
  },
  on: {
    add: () => addSheet(), open: (d) => itemPage(d.id), filter: () => { flt.open = !flt.open; closet.redraw(); }, cat: (d) => { flt.cat = d.v; closet.root.scrollTop = 0; closet.redraw(); },
    reset: () => { Object.assign(flt, { q: '', cat: '', color: '', season: '', occ: '', tag: '', fav: false }); closet.redraw(); },
    chip: (d) => { flt[d.k] = d.k === 'fav' ? !flt.fav : flt[d.k] === d.v ? '' : d.v; closet.redraw(); },
  },
  field(k, v) { flt[k] = v; if (k === 'q') { const r = U.$('#res', closet.root); r.innerHTML = h`${closet.results()}`.s; U.hydrate(r); } else closet.redraw(); },
};

// ---------- Hinzufügen ----------
export function addSheet(status = 'active') {
  const wish = status === 'wish', v = page({ title: wish ? 'Wunsch hinzufügen' : 'Hinzufügen', keep: true,
    draw: () => h`<div class="stack">${filebtn('cam', h`${ic('cam')} Foto aufnehmen`, { cam: true, cls: 'btn big' })}${filebtn('multi', h`${ic('plus')} Aus dem Fotoalbum (auch mehrere)`, { multi: true, cls: 'btn soft big' })}
    <button class="btn soft big" data-a="paste">Kopiertes Motiv einfügen</button><button class="btn soft big" data-a="link">Über einen Shop-Link</button><button class="btn ghost big" data-a="none">Ohne Foto anlegen</button></div>
    <label class="switch"><input type="checkbox" data-f="cut" ${S.cfg.autoCut ? h`checked` : ''}><span>Hintergrund automatisch entfernen</span></label>
    <div class="card tip"><h4>So werden die Bilder am schönsten</h4><p>Lege das Teil flach auf einen einfarbigen Untergrund, der sich deutlich abhebt, und lass ringsum etwas Rand.</p><p><b>Bester Trick:</b> Halte in der Fotos-App den Finger auf das Kleidungsstück, bis es leuchtet, tippe auf „Kopieren“ und dann hier auf „Kopiertes Motiv einfügen“.</p></div>`,
    files: async (k, f) => { v.close(); await importFiles(f, status); }, field: (k, x) => saveCfg({ autoCut: x }),
    on: { none: () => { v.close(); editItem(blank({ status }), true); }, link: () => { v.close(); linkPage(status); }, paste: async () => { const b = await pasted(); if (b) { v.close(); await importFiles([b], status); } } } });
}
async function pasted() {
  let l; try { l = await navigator.clipboard.read(); } catch { toast('Einfügen wurde nicht erlaubt oder es ist nichts kopiert.'); return null; }
  for (const c of l) { const t = c.types.find((x) => x.startsWith('image/')); if (t) return c.getType(t); } toast('Es ist kein Bild kopiert.'); return null;
}
async function importFiles(files, status) {
  const q = files.map((f) => ({ f, it: null, err: '' })); let stop = false, saved = false, busy = true;
  if (files.length > 1) files = null;
  const v = page({ title: q.length === 1 ? 'Foto wird vorbereitet' : `${q.length} Fotos`, keep: true,
    leave: async () => !q.some((x) => x.it) || await ask('Import verwerfen?', 'Die Teile sind noch nicht gespeichert.', 'Verwerfen', { danger: true }),
    onClose: async () => { stop = true; if (!saved) for (const x of q) if (x.it) for (const p of x.it.photos) await del('photos', p); },
    foot: () => h`<button class="btn" data-a="save" ${busy || !q.some((x) => x.it) ? h`disabled` : ''}>${busy ? `Bitte warten … ${q.filter((x) => x.it || x.err).length} von ${q.length}` : `${plural(q.filter((x) => x.it).length, 'Teil', 'Teile')} speichern`}</button>`,
    draw: () => h`<p class="muted">Art und Farbe sind Vorschläge. Prüfe sie kurz, alles Weitere kannst du später ergänzen.</p>${q.map((x, n) => h`<div class="card imp">${x.it ? h`<span class="pic">${U.pic(x.it)}</span><div>${sel(`type:${n}`, 'Art', x.it.type, typeOpts())}<div class="row"><button class="btn soft sm" data-a="col" data-n="${n}">${x.it.colors.length ? x.it.colors.map((c) => h`<i class="dot" style="background:${PALETTE[c]}"></i>`) : ''} ${x.it.colors.join(', ') || 'Farbe wählen'}</button><button class="btn ghost sm" data-a="rm" data-n="${n}">Weglassen</button></div>${x.failed && h`<small class="warn">Hintergrund nicht sicher erkannt, Originalfoto bleibt.</small>`}</div>` : h`<span class="pic load"></span><div>${x.err || 'Wird vorbereitet …'}</div>`}</div>`)}`,
    field: (k, val) => { R.applyType(q[+k.split(':')[1]].it, val, S.cfg.cats); },
    on: { col: async (d) => { const x = q[d.n].it, c = await colorPick(x.colors); if (c) { x.colors = c; v.redraw(); } }, rm: async (d) => { const [x] = q.splice(+d.n, 1); for (const p of x.it.photos) await del('photos', p); q.length ? v.redraw() : v.close(); }, save: async () => { saved = true; for (const x of q) if (x.it) { x.it.name = nameFor(x.it); await put('items', x.it); } const n = q.filter((x) => x.it).length; v.close(); toast(`${plural(n, 'Teil', 'Teile')} im Schrank.`); if (status === 'wish') wishPage(); } } });
  for (const x of [...q]) {
    if (stop) return; await new Promise((r) => setTimeout(r, 40));
    try { const r = await makePhoto(x.f, { cut: S.cfg.autoCut }); if (stop) return; await putPhoto(r.photo); x.it = R.applyType(blank({ status, colors: r.colors, photos: [r.photo.id] }), r.type || 'T-Shirt', S.cfg.cats); x.failed = r.failed; if (stop) { await del('photos', r.photo.id); return; } } catch (e) { x.err = e.message; }
    x.f = null; v.redraw();
  }
  busy = false;
  if (q.length === 1 && q[0].it) { saved = true; const it = q[0].it; v.close(); if (q[0].failed) toast('Der Hintergrund war nicht sicher erkennbar. Du kannst ihn von Hand bearbeiten.'); editItem(it, true); } else v.redraw();
}
const typeOpts = () => Object.keys(R.TYPES).map((t) => [t, t]);
const nameFor = (i) => i.name || [i.type, i.colors[0]].filter(Boolean).join(' ');
export function colorPick(val) { return new Promise((res) => { let l = [...val], r = null; const v = page({ title: 'Farben (bis zu 3)', keep: true, onClose: () => res(r), draw: () => swatches('c', l), foot: () => h`<button class="btn" data-a="ok">Übernehmen</button>`, on: { chip: (d) => { l = toggle(l, d.v, 3); v.redraw(); }, ok: () => { r = l; v.close(); } } }); }); }
function linkPage(status) {
  let u = '', d = null; const v = page({ title: 'Shop-Link', keep: true,
    draw: () => h`<p>Kopiere den Link zum Produkt und füge ihn hier ein. Name, Marke, Art und Farbe liest die App aus dem Link, soweit sie darin stehen.</p>${inp('u', 'Link', u, { type: 'url', ph: 'https://…', mode: 'url' })}<div class="card tip"><p>Das Produktbild darf die App nicht selbst laden. Halte es im Shop gedrückt, wähle „Kopieren“ und füge es im nächsten Schritt über „Bild einfügen“ ein.</p></div>`,
    foot: () => h`<button class="btn" data-a="go">Weiter</button>`, field: (k, x) => { u = x; },
    on: { go: () => { d = R.parseLink(u.trim()); if (!d) return toast('Das ist kein gültiger Link.'); const it = blank({ status, link: d.link, name: d.name, brand: d.brand, colors: d.colors }); if (d.type) R.applyType(it, d.type, S.cfg.cats); v.close(); editItem(it, true); } } });
}

// ---------- Bearbeiten ----------
export function editItem(src, isNew) {
  const it = structuredClone(src), before = JSON.stringify(it), added = []; let saved = false, label = '';
  const role = () => R.roleOf(it, S.cfg.cats);
  const v = page({ title: isNew ? 'Neues Teil' : 'Bearbeiten', keep: true,
    leave: async () => (!isNew && JSON.stringify(it) === before) || await ask('Änderungen verwerfen?', '', 'Verwerfen', { danger: true }),
    onClose: async () => { if (!saved) for (const p of isNew ? it.photos : added) await del('photos', p); },
    foot: () => h`<button class="btn" data-a="save">Speichern</button>`,
    draw: () => h`<div class="photos">${it.photos.map((p, n) => h`<button class="pic" data-a="photo" data-id="${p}" aria-label="Foto ${n + 1} bearbeiten">${U.ph(p)}${n === 0 && h`<small>Titelbild</small>`}</button>`)}${filebtn('add', h`${ic('plus')}<small>Foto</small>`, { multi: true, cls: 'pic addp' })}</div>
      <div class="row wrap"><button class="btn soft sm" data-a="paste">Bild einfügen</button>${it.photos.length > 0 && h`<span class="muted">Foto antippen zum Freistellen oder Löschen</span>`}</div>
      ${inp('name', 'Name', it.name, { ph: 'z. B. Lieblingsjeans' })}
      <div class="two">${sel('cat', 'Kategorie', it.cat, S.cfg.cats.map((c) => [c.id, c.name]))}${sel('type', 'Art', it.type, [['', 'Bitte wählen'], ...R.typesFor(role()).map((t) => [t, t])])}</div>
      <h4>Farben (Hauptfarbe zuerst, bis zu 3)</h4>${swatches('colors', it.colors)}
      <h4>Anlässe</h4>${chips('occasions', R.OCC, it.occasions)}<h4>Jahreszeit</h4>${chips('seasons', R.SEASONS, it.seasons)}
      <h4>Wie warm ist es?</h4>${chips('warmth', R.WARM.map((w, n) => [String(n), w]), String(it.warmth))}
      <div class="two">${inp('brand', 'Marke', it.brand, { list: 'brands' })}${inp('size', 'Größe', it.size)}</div><datalist id="brands">${[...new Set(S.items.map((i) => i.brand).filter(Boolean))].map((b) => h`<option value="${b}">`)}</datalist>
      <div class="two">${inp('price', 'Preis in €', it.price ?? '', { mode: 'decimal' })}${inp('bought', 'Kaufdatum', it.bought, { type: 'date' })}</div>
      <h4>Muster</h4>${chips('pattern', R.PATTERNS, it.pattern)}<h4>Passform</h4>${chips('fit', R.FITS, it.fit)}
      <div class="card"><h4>Etikett scannen</h4><p class="muted">Tippe zweimal kurz in das Feld, wähle „Text scannen“ und halte die Kamera auf das Etikett. Danach auswerten und kurz prüfen.</p>${inp('label', 'Text vom Etikett', label, { area: 2, ph: 'z. B. 95% Baumwolle 5% Elasthan 30° Gr. M' })}<button class="btn soft sm" data-a="label">Auswerten</button></div>
      ${inp('material', 'Material', it.material)}${inp('care', 'Pflege', it.care)}
      <div class="two">${sel('condition', 'Zustand', it.condition, R.CONDITIONS)}${inp('baseWears', 'Schon getragen (ca.)', it.baseWears || '', { mode: 'numeric', ph: '0' })}</div>
      ${inp('tags', 'Schlagwörter, mit Komma getrennt', it.tags.join(', '), { ph: 'z. B. Hochzeit, Basic' })}${inp('link', 'Shop-Link', it.link, { type: 'url', mode: 'url' })}${inp('notes', 'Notizen', it.notes, { area: 3 })}`,
    field: (k, x) => { if (k === 'label') label = x; else if (k === 'cat') { it.cat = x; if (!R.typesFor(role()).includes(it.type)) it.type = ''; v.redraw(); } else if (k === 'type') { if (x) { const c = it.cat; R.applyType(it, x, S.cfg.cats); it.cat = c; } else it.type = ''; v.redraw(); } else if (k === 'price') it.price = num(x); else if (k === 'baseWears') it.baseWears = Math.round(num(x) || 0); else if (k === 'tags') it.tags = [...new Set(x.split(',').map((s) => s.trim()).filter(Boolean))]; else it[k] = x; },
    files: async (k, f) => { for (const x of f) await addPhoto(x); v.redraw(); },
    on: {
      chip: (d) => { const k = d.k; if (k === 'colors') it.colors = toggle(it.colors, d.v, 3); else if (k === 'warmth') it.warmth = +d.v; else if (Array.isArray(it[k])) it[k] = toggle(it[k], d.v); else it[k] = it[k] === d.v && k === 'fit' ? '' : d.v; v.redraw(); },
      paste: async () => { const b = await pasted(); if (b) { await addPhoto(b); v.redraw(); } },
      label: () => { const o = R.parseLabel(label); if (!Object.keys(o).length) return toast('Darin habe ich nichts Passendes gefunden.'); Object.assign(it, o); v.redraw(); toast('Übernommen. Bitte kurz prüfen.'); },
      photo: async (d) => { const c = await ask('Foto', '', '', { choices: [['Freistellen bearbeiten', 'cut'], ...(it.photos[0] !== d.id ? [['Als Titelbild', 'first']] : []), ['Foto löschen', 'del']] }); if (c === 'cut') { await cutPage(d.id); v.redraw(); } if (c === 'first') { it.photos = [d.id, ...it.photos.filter((p) => p !== d.id)]; v.redraw(); } if (c === 'del') { it.photos = it.photos.filter((p) => p !== d.id); v.redraw(); } },
      save: async () => { it.name = nameFor(it); it.link = safeUrl(it.link); const gone = src.photos.filter((p) => !it.photos.includes(p)); await put('items', it); saved = true; for (const p of [...gone, ...added.filter((p) => !it.photos.includes(p))]) await del('photos', p); v.close(); toast('Gespeichert.'); },
    } });
  async function addPhoto(b) { const first = !it.photos.length, r = await makePhoto(b, { cut: S.cfg.autoCut }); await putPhoto(r.photo); added.push(r.photo.id); it.photos.push(r.photo.id); if (first && !it.colors.length) it.colors = r.colors; if (r.failed) toast('Hintergrund nicht sicher erkannt. Tippe das Foto an, um es zu bearbeiten.'); }
  return v;
}

// ---------- Freistellen von Hand ----------
function cutPage(id) {
  return new Promise(async (res) => {
    const p = await photo(id), o = await loadImg(blobOf(p.orig)), W = o.naturalWidth, H = o.naturalHeight, c = canvas(W, H), x = ctx(c); let mode = 'erase', size = 50, undo = [], base = p.useCut, dirty = false;
    const fill = async (cutOn) => { x.clearRect(0, 0, W, H); if (cutOn && p.cut) x.drawImage(await loadImg(blobOf(p.cut)), p.box.x, p.box.y); else x.drawImage(o, 0, 0); }; await fill(base);
    const v = page({ title: 'Freistellen', keep: true, onClose: () => res(), foot: () => h`<button class="btn" data-a="save">Übernehmen</button>`,
      draw: () => h`<div class="cutwrap"></div>${chips('mode', [['erase', 'Radieren'], ['restore', 'Zurückholen']], mode)}<label class="fld"><span>Pinselgröße</span><input type="range" min="12" max="160" value="${size}" data-f="size"></label><div class="row wrap"><button class="btn soft sm" data-a="undo" ${undo.length ? '' : h`disabled`}>Rückgängig</button><button class="btn soft sm" data-a="orig">Originalfoto zeigen</button><button class="btn soft sm" data-a="auto">Automatisch freistellen</button></div>`,
      after: (r) => U.$('.cutwrap', r).append(c), field: (k, z) => { size = +z; },
      on: { chip: (d) => { mode = d.v; v.redraw(); }, undo: () => { x.putImageData(undo.pop(), 0, 0); dirty = true; v.redraw(); }, orig: async () => { snap(); await fill(false); base = false; dirty = false; v.redraw(); }, auto: async () => { snap(); toast('Einen Moment …'); await new Promise((r) => setTimeout(r, 60)); const { removeBg } = await import('./image.js'), s = canvas(W, H); ctx(s).drawImage(o, 0, 0); const r = removeBg(s); if (!r) { undo.pop(); return toast('Hier klappt es nicht automatisch. Nutze den Radierer oder den Trick mit dem kopierten Motiv.'); } x.clearRect(0, 0, W, H); x.drawImage(r, 0, 0); base = true; dirty = true; v.redraw(); },
        save: async () => { if (dirty) await setCut(p, c); else if (!base && p.useCut) await setCut(p, null); await putPhoto(p); v.close(); } } });
    const snap = () => { undo.push(x.getImageData(0, 0, W, H)); if (undo.length > 5) undo.shift(); };
    const at = (e) => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height, W / b.width]; }; let last = null;
    const paint = (e) => { const [X, Y, k] = at(e), r = size / 2 * k, [lx, ly] = last || [X, Y], n = Math.max(1, Math.ceil(Math.hypot(X - lx, Y - ly) / (r / 3))); for (let i = 1; i <= n; i++) { x.save(); x.beginPath(); x.arc(lx + (X - lx) * i / n, ly + (Y - ly) * i / n, r, 0, 7); if (mode === 'erase') { x.globalCompositeOperation = 'destination-out'; x.fill(); } else { x.clip(); x.drawImage(o, 0, 0); } x.restore(); } last = [X, Y]; };
    c.onpointerdown = (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); snap(); last = null; dirty = true; paint(e); }; c.onpointermove = (e) => { if (last) paint(e); }; c.onpointerup = c.onpointercancel = () => { last = null; v.redraw(); };
  });
}

// ---------- Detailansicht ----------
export function itemPage(id) {
  const v = page({ title: item(id)?.name || 'Kleidungsstück',
    draw() {
      const i = item(id); if (!i) { setTimeout(() => v.close()); return h``; } this.setTitle?.(i.name); const w = wears()[id], u = safeUrl(i.link), dates = S.diary.filter((d) => d.itemIds.includes(id) && d.status === 'worn').sort((a, b) => b.date.localeCompare(a.date)), of = S.outfits.filter((o) => o.itemIds.includes(id)), r = (k, x) => x && h`<div><dt>${k}</dt><dd>${x}</dd></div>`;
      return h`<div class="hero">${i.photos.length ? i.photos.map((p) => h`<span class="pic">${U.ph(p, i.name, true)}</span>`) : h`<span class="pic">${U.pic(i)}</span>`}</div>
      <div class="row wrap">${i.status === 'wish' ? h`<button class="btn" data-a="bought">Gekauft</button>` : h`<button class="btn" data-a="idea">Outfits damit</button>`}<button class="btn soft" data-a="edit">Bearbeiten</button><button class="ibtn ${i.fav ? 'fav' : ''}" data-a="fav" aria-label="Favorit" aria-pressed="${i.fav ? 'true' : 'false'}">${ic('heart', i.fav)}</button></div>
      ${i.status !== 'wish' && h`<div class="kpis"><div><b>${w.n}×</b><span>getragen</span></div><div><b>${i.price ? euro(i.price / Math.max(1, w.n)) : '–'}</b><span>pro Tragen</span></div><div><b>${w.last ? fmt(w.last, { day: 'numeric', month: 'short', year: '2-digit' }) : '–'}</b><span>zuletzt</span></div></div>`}
      <dl class="card">${r('Kategorie', [catName(i), i.type].filter(Boolean).join(', '))}${r('Farben', i.colors.join(', '))}${r('Muster', i.pattern)}${r('Marke', i.brand)}${r('Größe', i.size)}${r('Passform', i.fit)}${r('Preis', i.price && euro(i.price))}${r('Gekauft', i.bought && fmt(i.bought, { day: 'numeric', month: 'long', year: 'numeric' }))}${r('Material', i.material)}${r('Pflege', i.care)}${r('Zustand', i.condition)}${r('Wärme', R.WARM[i.warmth])}${r('Anlässe', i.occasions.join(', '))}${r('Jahreszeit', i.seasons.join(', '))}${r('Schlagwörter', i.tags.join(', '))}${r('Notizen', i.notes)}${u && r('Shop', h`<a href="${u}" target="_blank" rel="noopener noreferrer">${new URL(u).hostname}</a>`)}</dl>
      ${of.length > 0 && h`<p class="muted">In ${plural(of.length, 'gespeichertem Outfit', 'gespeicherten Outfits')}</p>`}${dates.length > 0 && h`<h4>Zuletzt getragen</h4><p class="muted">${dates.slice(0, 8).map((d) => fmt(d.date)).join(' · ')}</p>`}
      ${i.status !== 'wish' && h`<h4>Aussortieren</h4>${chips('status', [['active', 'Behalten'], ['sell', 'Verkaufen'], ['donate', 'Spenden']], i.status)}<div class="row wrap">${i.status === 'sell' && h`<button class="btn soft" data-a="vinted">Vinted-Text erstellen</button>`}${['sell', 'donate'].includes(i.status) && h`<button class="btn soft" data-a="gone">Ist weg</button>`}</div>`}<button class="btn ghost dangert" data-a="del">Löschen</button>`;
    },
    on: { edit: () => editItem(item(id)), fav: () => upd({ fav: !item(id).fav }), idea: () => ideasFor(id), chip: (d) => upd({ status: d.v, kept: d.v === 'active' ? iso() : item(id).kept }), vinted: () => vintedPage(id),
      gone: async () => { await upd({ status: item(id).status === 'sell' ? 'sold' : 'donated', goneAt: iso() }); v.close(); toast('Aus dem Schrank genommen. Die Statistik bleibt erhalten.'); }, bought: async () => { await upd({ status: 'active', bought: item(id).bought || iso(), created: iso() }); toast('Willkommen im Schrank!'); },
      del: async () => { if (await ask('Endgültig löschen?', 'Das Teil und seine Fotos verschwinden auch aus Outfits und Kalender.', 'Löschen', { danger: true })) { await removeItem(id); v.close(); } } } });
  const upd = async (p) => { await put('items', { ...item(id), ...p }); v.root?.isConnected && U.refresh(); }; return v;
}

// ---------- Wunschliste ----------
export function wishPage() {
  const v = page({ title: 'Wunschliste', draw() { const l = S.items.filter((i) => i.status === 'wish'), sum = l.reduce((a, i) => a + (i.price || 0), 0); return h`${l.length ? h`<p class="muted">${plural(l.length, 'Wunsch', 'Wünsche')}${sum ? `, zusammen ${euro(sum)}` : ''}. Schlaf am besten eine Nacht drüber.</p><div class="grid">${l.map((i) => tile(i, 'open', i.price ? euro(i.price) : i.brand))}</div>` : U.empty('Noch keine Wünsche', 'Merke dir hier, was dir gefällt, bevor du es kaufst.')}`; }, foot: () => h`<button class="btn" data-a="add">Wunsch hinzufügen</button>`, on: { add: () => addSheet('wish'), open: (d) => itemPage(d.id) } }); return v;
}
