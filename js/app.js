import { h, possessive } from './util.js';
import { S, open, saveCfg, cleanPhotos } from './db.js';
import * as U from './ui.js';
import { closet, addSheet } from './items.js';
import { today, outfits, loadWeather, placePage } from './outfits.js';
import { calendar } from './planner.js';
import { more, backupPage } from './more.js';
import { loadDemo } from './demo.js';
const { $, ic } = U, TABS = [['today', 'Heute', 'today', today], ['closet', 'Schrank', 'hanger', closet], ['outfits', 'Outfits', 'outfit', outfits], ['calendar', 'Kalender', 'cal', calendar], ['more', 'Mehr', 'more', more]];
let tab = 'today';
function show(t) { tab = t; const v = TABS.find((x) => x[0] === t)[3], m = $('#main'); m.scrollTop = 0; m.className = `scroll tab-${t}`; U.mount(m, v); $('#tabs').innerHTML = h`${TABS.map(([k, l, i]) => h`<button data-t="${k}" ${k === t ? h`aria-current="page"` : ''}>${ic(i)}<span>${l}</span></button>`)}`.s; }
$('#tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.t); };
U.setBase(() => TABS.find((x) => x[0] === tab)[3].redraw?.());

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
function install() { // Safari und Home-Bildschirm-App haben getrennte Speicher, deshalb erst installieren, dann füllen
  document.body.classList.add('intro'); $('#main').innerHTML = h`<div class="welcome">${ic('hanger')}<h1>Dein Kleiderschrank fürs iPhone</h1><p>Lege die App zuerst auf den Home-Bildschirm. Erst dort werden deine Fotos dauerhaft gespeichert.</p><ol class="steps"><li>Tippe in Safari auf <b>Teilen</b> ${ic('share')}. Manchmal steckt es hinter dem Menü mit den drei Punkten.</li><li>Wähle <b>Zum Home-Bildschirm</b>.</li><li>Ändere den Namen, wenn du magst, zum Beispiel in „Mein Kleiderschrank“, und tippe auf <b>Hinzufügen</b>.</li><li>Öffne die App über das neue Symbol.</li></ol><button class="btn ghost" id="skip">Hier nur kurz ansehen</button></div>`.s; $('#skip').onclick = start;
}
function onboard() {
  let name = ''; document.body.classList.add('intro');
  U.mount($('#main'), { draw: () => h`<div class="welcome">${ic('hanger')}<h1 id="wt">Willkommen in deinem Kleiderschrank</h1><p>Alles, was du trägst, an einem Ort. Deine Fotos bleiben auf diesem Gerät.</p>${U.inp('name', 'Wie heißt du?', name, { ph: 'Vorname' })}<button class="btn big" data-a="go">Los geht’s</button><button class="btn soft big" data-a="demo">Erst mit Beispielkleidung ausprobieren</button><button class="btn ghost" data-a="imp">Backup wiederherstellen</button></div>`,
    field: (k, v) => { name = v.trim(); $('#wt').textContent = name ? `${possessive(name)} Kleiderschrank` : 'Willkommen in deinem Kleiderschrank'; },
    on: { go: async () => { await saveCfg({ name, ready: true }); start(); addSheet(); }, demo: async () => { U.toast('Beispiele werden angelegt …'); await saveCfg({ name, ready: true }); await loadDemo(); start(); }, imp: () => backupPage() } });
  U.setBase(() => { if (S.cfg.ready) start(); });
}
function start() { if (!S.cfg.ready) return onboard(); document.body.classList.remove('intro'); U.setBase(() => TABS.find((x) => x[0] === tab)[3].redraw?.()); show('today'); loadWeather(); }

(async () => {
  try { await open(); } catch (e) { console.error(e); $('#main').innerHTML = h`${U.empty('Der Speicher ist nicht verfügbar', 'Bitte öffne die App nicht im privaten Modus.')}`.s; return; }
  await cleanPhotos().catch(console.error);
  if (ios && !standalone && !S.cfg.ready) install(); else start();
  let dayNow = new Date().toDateString(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; loadWeather(); if (new Date().toDateString() !== dayNow) { dayNow = new Date().toDateString(); if (tab === 'today' && S.cfg.ready) today.redraw(); } });
  if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
