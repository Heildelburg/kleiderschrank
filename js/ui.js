import { h, uid } from './util.js';
import { S, url } from './db.js';
import { PALETTE } from './image.js';
export { h };
const P = { back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z', today: 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z', hanger: 'M12 9V8a2 2 0 1 0-2-2M12 9l8.6 6.2c.9.7.5 2.3-.8 2.3H4.2c-1.3 0-1.7-1.6-.8-2.3z', outfit: 'M9 4l-5 3 1.5 4L8 10v10h8V10l2.500 1L20 7l-5-3a3 3 0 0 1-6 0z', cal: 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4', more: 'M5 7h14M5 12h14M5 17h14', close: 'M6 6l12 12M18 6L6 18', share: 'M12 15V4M8 7.500L12 4l4 3.500M6 11v8h12v-8', shuffle: 'M4 7h3c5 0 5 10 10 10h3M4 17h3c5 0 5-10 10-10h3M18 4.500L20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500', next: 'M9 5l7 7-7 7', check: 'M5 12.500l4.500 4.500L19 7.500', cam: 'M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 10.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z' };
export const ic = (n, fill) => h`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}" ${fill ? h`fill="currentColor"` : ''}/></svg>`;
export const $ = (s, r = document) => r.querySelector(s);
export function hydrate(root) { for (const i of root.querySelectorAll('img[data-ph]')) { const id = i.dataset.ph; url(id, i.dataset.full != null).then((u) => { if (u && i.dataset.ph === id) i.src = u; }); } }
export const ph = (id, alt = '', full) => id ? h`<img alt="${alt}" data-ph="${id}" ${full ? h`data-full` : ''} draggable="false">` : h`<span class="noimg">${ic('hanger')}</span>`;
export const pic = (it, full) => ph(it?.photos?.[0], it?.name || it?.type || '', full);

/* Ansicht: { draw(): Raw, on: { aktion(dataset, el) }, field(name, wert, el) } */
export function mount(root, v) {
  v.root = root; v.redraw = () => { const y = root.scrollTop; root.innerHTML = v.draw().s; hydrate(root); root.scrollTop = y; v.after?.(root); };
  root.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b || !root.contains(b) || b.disabled) return; run(() => v.on?.[b.dataset.a]?.(b.dataset, b, e)); };
  root.onchange = (e) => { const t = e.target; if (t.type === 'file') { const f = [...t.files]; t.value = ''; if (f.length) run(() => v.files?.(t.dataset.f, f)); return; } if (t.dataset.f) run(() => v.field?.(t.dataset.f, t.type === 'checkbox' ? t.checked : t.value, t, true)); };
  root.oninput = (e) => { const t = e.target; if (t.dataset.f && !['file', 'checkbox', 'date'].includes(t.type) && t.tagName !== 'SELECT') run(() => v.field?.(t.dataset.f, t.value, t, false)); };
  v.redraw(); return v;
}
export async function run(f) { try { await f(); } catch (e) { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Der Speicher ist voll. Bitte lösche etwas oder sichere ein Backup.' : e?.message || 'Das hat nicht geklappt.'); } }
const stack = [];
export function page(v) {
  const el = document.createElement('section'); el.className = 'page'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', v.title);
  el.innerHTML = h`<header class="bar"><button class="ibtn" aria-label="Zurück">${ic('back')}</button><h2>${v.title}</h2><span class="barx"></span></header><div class="scroll"></div>${v.foot ? h`<footer class="foot"></footer>` : ''}`.s;
  document.body.append(el); stack.push(v); v.el = el;
  v.close = () => { const i = stack.indexOf(v); if (i < 0) return; stack.splice(i, 1); el.remove(); v.onClose?.(); refresh(); };
  $('.ibtn', el).onclick = () => run(async () => { if (!v.leave || await v.leave()) v.close(); });
  if (v.foot) { const f = $('.foot', el); f.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) run(() => v.on[b.dataset.a](b.dataset, b, e)); }; v.after = ((o) => (r) => { f.innerHTML = v.foot().s; o?.(r); })(v.after); }
  mount($('.scroll', el), v); v.setTitle = (t) => { $('h2', el).textContent = t; }; $('.ibtn', el).focus({ preventScroll: true }); return v;
}
let base; export const setBase = (f) => { base = f; };
export function refresh() { base?.(); for (const v of stack) if (!v.keep) v.redraw(); }
export const closeAll = () => { while (stack.length) { const v = stack.pop(); v.el.remove(); } base?.(); };
let tt; export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }
export function ask(title, text, yes = 'Ja', { danger, choices } = {}) {
  return new Promise((ok) => { const d = document.createElement('dialog'), opts = choices || [[yes, true]]; d.innerHTML = h`<h3>${title}</h3>${text && h`<p>${text}</p>`}<div class="dlg">${opts.map(([l], i) => h`<button class="btn ${danger ? 'danger' : choices ? 'soft' : ''}" data-i="${i}">${l}</button>`)}<button class="btn ghost">Abbrechen</button></div>`.s; let r = false; d.onclick = (e) => { const b = e.target.closest('button'); if (e.target === d) d.close(); if (b) { if (b.dataset.i) r = opts[b.dataset.i][1]; d.close(); } }; d.onclose = () => { d.remove(); ok(r); }; document.body.append(d); d.showModal(); });
}
// Formularbausteine
export const chips = (f, opts, val, { lab, show } = {}) => h`<div class="chips" ${lab ? h`role="group" aria-label="${lab}"` : ''}>${show && h`<span class="lab">${lab}</span>`}${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o], on = Array.isArray(val) ? val.includes(v) : val === v; return h`<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on ? 'true' : 'false'}" data-a="chip" data-k="${f}" data-v="${v}">${l}</button>`; })}</div>`;
export const swatches = (f, val) => h`<div class="chips sw">${Object.entries(PALETTE).map(([n, c]) => h`<button type="button" class="chip ${val.includes(n) ? 'on' : ''}" aria-pressed="${val.includes(n) ? 'true' : 'false'}" data-a="chip" data-k="${f}" data-v="${n}"><i style="background:${c}"></i>${n}</button>`)}</div>`;
export const toggle = (a, v, max = 99) => a.includes(v) ? a.filter((x) => x !== v) : [...a, v].slice(-max);
export const inp = (f, l, v, { type = 'text', ph = '', mode, list, area } = {}) => h`<label class="fld"><span>${l}</span>${area ? h`<textarea data-f="${f}" rows="${area}" placeholder="${ph}">${v ?? ''}</textarea>` : h`<input data-f="${f}" type="${type}" value="${v ?? ''}" placeholder="${ph}" ${mode ? h`inputmode="${mode}"` : ''} ${list ? h`list="${list}"` : ''} autocomplete="off">`}</label>`;
export const sel = (f, l, v, opts) => h`<label class="fld"><span>${l}</span><select data-f="${f}">${opts.map((o) => { const [k, n] = Array.isArray(o) ? o : [o, o]; return h`<option value="${k}" ${k === (v ?? '') ? h`selected` : ''}>${n}</option>`; })}</select></label>`;
export const filebtn = (f, l, { multi, cam, cls = 'btn soft', accept = 'image/*' } = {}) => h`<label class="${cls}">${l}<input class="vh" type="file" data-f="${f}" accept="${accept}" ${multi ? h`multiple` : ''} ${cam ? h`capture="environment"` : ''}></label>`;
export const empty = (t, s, b) => h`<div class="empty">${ic('hanger')}<h3>${t}</h3><p>${s}</p>${b || ''}</div>`;
export const tile = (it, a = 'open', sub) => h`<button class="tile" data-a="${a}" data-id="${it.id}"><span class="hook"></span><span class="pic">${pic(it)}</span><b>${it.name || it.type || 'Ohne Namen'}</b>${sub && h`<small>${sub}</small>`}</button>`;
export function pickItems({ title = 'Teile auswählen', chosen = [], single, filter = (i) => i.status === 'active', ok = 'Übernehmen' }) {
  return new Promise((res) => { let l = [...chosen], cat = '', r = null; const v = page({ title, keep: true, onClose: () => res(r), foot: () => h`<button class="btn" data-a="done">${single ? 'Abbrechen' : `${ok} (${l.length})`}</button>`,
    draw() { const all = S.items.filter(filter), cs = S.cfg.cats.filter((c) => all.some((i) => i.cat === c.id)); return h`${chips('cat', [['', 'Alle'], ...cs.map((c) => [c.id, c.name])], cat)}<div class="grid pick">${all.filter((i) => !cat || i.cat === cat).map((i) => h`<button class="tile ${l.includes(i.id) ? 'sel' : ''}" aria-pressed="${l.includes(i.id) ? 'true' : 'false'}" data-a="t" data-id="${i.id}"><span class="pic">${pic(i)}</span><b>${i.name || i.type}</b></button>`)}</div>${!all.length && empty('Noch nichts da', 'Füge zuerst Kleidung hinzu.')}`; },
    on: { chip: (d) => { cat = d.v; v.redraw(); }, t: (d) => { if (single) { r = [d.id]; v.close(); } else { l = toggle(l, d.id); v.redraw(); } }, done: () => { if (!single) r = l; v.close(); } } }); });
}
export async function shareFiles(files, title) {
  if (navigator.canShare?.({ files })) { try { await navigator.share({ files, title }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } return true;
}
export async function copy(t) { await navigator.clipboard.writeText(t); toast('Kopiert.'); }
