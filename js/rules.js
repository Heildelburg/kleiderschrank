// Regeln für Kleidung, Vorschläge, Wetter, Schminktipps. Kein DOM, kein Netz.
export const DEFAULT_CATS = [['top', 'Oberteile', 'top'], ['bottom', 'Hosen & Röcke', 'bottom'], ['dress', 'Kleider', 'dress'], ['outer', 'Jacken & Mäntel', 'outer'], ['shoes', 'Schuhe', 'shoes'], ['bag', 'Taschen', 'bag'], ['jewelry', 'Schmuck', 'jewelry'], ['acc', 'Accessoires', 'acc'], ['swim', 'Bademode', 'swim']].map(([id, name, role]) => ({ id, name, role }));
export const ROLES = { top: 'Oberteil', bottom: 'Unterteil', dress: 'Kleid', outer: 'Jacke', shoes: 'Schuhe', bag: 'Tasche', jewelry: 'Schmuck', acc: 'Accessoire', swim: 'Bademode' };
export const OCC = ['Arbeit', 'Freizeit', 'Sport', 'Feiern', 'Sommerurlaub'];
export const MOODS = ['Egal', 'Gemütlich', 'Selbstbewusst', 'Energiegeladen', 'Ruhig', 'Verspielt'];
export const SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
export const WARM = ['luftig', 'leicht', 'mittel', 'warm', 'sehr warm'];
export const FITS = ['Eng', 'Normal', 'Locker', 'Oversized'];
export const PATTERNS = ['Uni', 'Gestreift', 'Kariert', 'Geblümt', 'Gepunktet', 'Print', 'Anderes Muster'];
export const CONDITIONS = ['Neu mit Etikett', 'Neu ohne Etikett', 'Sehr gut', 'Gut', 'Zufriedenstellend'];
const A = 'Arbeit', F = 'Freizeit', S = 'Sport', P = 'Feiern', U = 'Sommerurlaub';
// Art: [Rolle, Wärme 0–4, Anlässe, Suchwörter]; „mid" = wird über einem Oberteil getragen
export const TYPES = {
  'T-Shirt': ['top', 1, [A, F, U], /t-?shirt|\btee\b/i], 'Top': ['top', 0, [F, P, U], /\btop\b|tanktop|trägertop|camisole/i], 'Bluse': ['top', 1, [A, P], /bluse|blouse/i], 'Hemd': ['top', 1, [A, F], /hemd|\bshirt\b/i], 'Langarmshirt': ['top', 2, [A, F], /langarm|longsleeve|rollkragen/i],
  'Pullover': ['top', 3, [A, F], /pullover|pulli|sweater|strickpull/i, 'mid'], 'Hoodie': ['top', 3, [F, S], /hoodie|sweatshirt|kapuzenpull/i, 'mid'], 'Strickjacke': ['top', 3, [A, F], /strickjacke|cardigan/i, 'mid'], 'Sport-Oberteil': ['top', 1, [S], /sport-?(top|shirt|bh)|funktionsshirt|lauf-?shirt/i],
  'Jeans': ['bottom', 2, [A, F, P], /jeans|denim/i], 'Stoffhose': ['bottom', 2, [A, F, P], /stoffhose|chino|anzughose|hose|trousers|pants/i], 'Leggings': ['bottom', 2, [F, S], /leggings?|tights/i], 'Jogginghose': ['bottom', 2, [F, S], /jogging|jogger|sweatpants|trainingshose/i], 'Shorts': ['bottom', 0, [F, U], /shorts|kurze hose|bermuda/i], 'Rock': ['bottom', 1, [A, F, P, U], /\brock\b|\w+rock\b|skirt/i], 'Sportshorts': ['bottom', 0, [S], /sport-?shorts|laufshorts/i],
  'Kleid': ['dress', 1, [A, F, P], /kleid|dress/i], 'Sommerkleid': ['dress', 0, [F, P, U], /sommerkleid|strandkleid|sundress/i], 'Jumpsuit': ['dress', 1, [F, P], /jumpsuit|overall|playsuit/i],
  'Leichte Jacke': ['outer', 2, [A, F, P], /jacke|jacket|blouson|bomber/i], 'Jeansjacke': ['outer', 2, [F, P], /jeansjacke/i], 'Blazer': ['outer', 2, [A, P], /blazer|sakko/i], 'Regenjacke': ['outer', 2, [A, F, S], /regenjacke|regenmantel|raincoat|windbreaker/i], 'Mantel': ['outer', 4, [A, F, P], /mantel|coat|parka/i], 'Winterjacke': ['outer', 4, [A, F], /winterjacke|daunen|steppjacke|puffer/i], 'Sportjacke': ['outer', 2, [S], /sportjacke|laufjacke|trainingsjacke/i],
  'Sneaker': ['shoes', 1, [A, F, P], /sneaker|turnschuh/i], 'Sportschuhe': ['shoes', 1, [S], /sportschuh|laufschuh|running/i], 'Halbschuhe': ['shoes', 1, [A, F], /halbschuh|loafer|ballerina|slipper|schnürschuh/i], 'Absatzschuhe': ['shoes', 1, [A, P], /pumps|heels|absatz|high heel/i], 'Sandalen': ['shoes', 0, [F, P, U], /sandal/i], 'Badeschuhe': ['shoes', 0, [U], /flip.?flop|badeschuh|badelatsch/i], 'Stiefeletten': ['shoes', 3, [A, F, P], /stiefelette|boots?|chelsea/i], 'Stiefel': ['shoes', 4, [A, F], /stiefel/i],
  'Handtasche': ['bag', 1, [A, F, P], /handtasche|umhängetasche|clutch|bag|tasche/i], 'Rucksack': ['bag', 1, [A, F, S, U], /rucksack|backpack/i], 'Shopper': ['bag', 1, [A, F, U], /shopper|tote|strandtasche/i], 'Sporttasche': ['bag', 1, [S], /sporttasche|gym bag/i],
  'Kette': ['jewelry', 1, [A, F, P], /kette|necklace|collier/i], 'Ohrringe': ['jewelry', 1, [A, F, P], /ohrring|creolen|ohrstecker|earring/i], 'Armband': ['jewelry', 1, [A, F, P], /armband|armreif|bracelet/i], 'Ring': ['jewelry', 1, [A, F, P], /\bring\b/i], 'Uhr': ['jewelry', 1, [A, F, P], /\buhr\b|armbanduhr|watch/i],
  'Schal': ['acc', 3, [A, F], /schal|scarf|tuch/i], 'Mütze': ['acc', 3, [F, S], /mütze|beanie/i], 'Sonnenhut': ['acc', 0, [F, U], /\bhut\b|sonnenhut|\bcap\b|kappe/i], 'Gürtel': ['acc', 1, [A, F, P], /gürtel|belt/i], 'Sonnenbrille': ['acc', 0, [F, U], /sonnenbrille|sunglasses/i],
  'Bikini': ['swim', 0, [U], /bikini/i], 'Badeanzug': ['swim', 0, [U], /badeanzug|swimsuit|badehose|badeshorts/i],
};
export const roleOf = (it, cats) => cats.find((c) => c.id === it.cat)?.role || 'acc';
export const typesFor = (role) => Object.keys(TYPES).filter((t) => TYPES[t][0] === role);
export const isMid = (it) => TYPES[it.type]?.[4] === 'mid';
export const seasonsFor = (w) => [['Sommer'], ['Frühling', 'Sommer', 'Herbst'], ['Frühling', 'Herbst'], ['Herbst', 'Winter'], ['Winter']][w ?? 1];
export function applyType(it, type, cats) { const t = TYPES[type]; if (!t) return it; it.type = type; if (roleOf(it, cats) !== t[0] || !it.cat) it.cat = (cats.find((c) => c.id === t[0]) || cats.find((c) => c.role === t[0]) || cats[0]).id; it.warmth = t[1]; it.occasions = [...t[2]]; it.seasons = [...seasonsFor(t[1])]; return it; }
// Text aus Etikett oder Shop-Link auswerten
const COLWORDS = { Schwarz: /schwarz|black/i, Weiß: /weiß|weiss|white|ecru|creme/i, Grau: /grau|gr[ea]y/i, Beige: /beige|camel|sand\b/i, Braun: /braun|brown|cognac/i, Dunkelblau: /dunkelblau|marine|navy/i, Hellblau: /hellblau|light.?blue/i, Blau: /(?<!hell|dunkel)blau|(?<!light.?)\bblue/i, Türkis: /türkis|turquoise|petrol/i, Oliv: /oliv|khaki/i, Grün: /grün|gruen|green/i, Gelb: /gelb|yellow/i, Orange: /orange/i, Bordeaux: /bordeaux|weinrot|burgundy/i, Rot: /(?<!wein)\brot\b|\bred\b/i, Rosa: /rosa|rose\b/i, Pink: /pink/i, Lila: /lila|purple|violett/i, Gold: /gold/i, Silber: /silber|silver/i };
const FIB = 'Baumwolle|Cotton|Polyester|Elasthan|Elastane?|Spandex|Viskose|Viscose|Wolle|Wool|Leinen|Linen|Seide|Silk|Polyamid|Polyamide|Nylon|Acryl|Acrylic|Kaschmir|Cashmere|Lyocell|Modal|Leder|Leather|Mohair|Alpaka|Alpaca|Merino\\w*|Polyacryl|Polyurethan|Polyurethane';
const DEFIB = { Cotton: 'Baumwolle', Elastane: 'Elasthan', Elastan: 'Elasthan', Spandex: 'Elasthan', Viscose: 'Viskose', Wool: 'Wolle', Linen: 'Leinen', Silk: 'Seide', Polyamide: 'Polyamid', Acrylic: 'Acryl', Cashmere: 'Kaschmir', Leather: 'Leder', Alpaca: 'Alpaka', Polyurethane: 'Polyurethan' };
export function typeFromText(t) { let best = null, len = 0; for (const [n, d] of Object.entries(TYPES)) { const m = t.match(d[3]); if (m && (m[0].length > len)) { best = n; len = m[0].length; } } return best; }
export const colorsFromText = (t) => Object.entries(COLWORDS).filter(([, r]) => r.test(t)).map(([n]) => n).slice(0, 3);
export function parseLabel(t) {
  const o = {}, m = new Map(), cap = (s) => s[0].toUpperCase() + s.slice(1).toLowerCase(), add = (p, f) => { const n = DEFIB[cap(f)] || cap(f); if (+p <= 100 && !m.has(n)) m.set(n, +p); };
  for (const x of t.matchAll(new RegExp(`(\\d{1,3})\\s*%\\s*(?:bio-?|organic\\s+|recyceltes?\\s+|recycled\\s+)?(${FIB})`, 'gi'))) add(x[1], x[2]);
  if (!m.size) for (const x of t.matchAll(new RegExp(`(${FIB})\\s*:?\\s*(\\d{1,3})\\s*%`, 'gi'))) add(x[2], x[1]);
  if (m.size) o.material = [...m].map(([n, p]) => `${p} % ${n}`).join(', ');
  const care = []; const w = t.match(/\b(30|40|60|90|95)\s*°/); if (w) care.push(`${w[1]} °C waschen`); if (/handwäsche|hand wash/i.test(t)) care.push('Handwäsche'); if (/nicht (im )?trockner|do not tumble/i.test(t)) care.push('nicht in den Trockner'); if (/nicht bügeln|do not iron/i.test(t)) care.push('nicht bügeln'); if (/nicht waschen|do not wash/i.test(t)) care.push('nicht waschen'); if (care.length) o.care = care.join(', ');
  const z = t.match(/(?:gr(?:öße|\.)?|size|eur?|de|d)\s*[:.]?\s*(XXS|XS|S|M|L|XL|XXL|3XL|[2-5]\d)\b/i) || t.match(/(?:^|\s)(XXS|XS|S|M|L|XL|XXL|3[2-9]|4[0-8])(?=\s|$)(?!\s*%)/m); if (z) o.size = z[1].toUpperCase();
  return o;
}
export function parseLink(u) {
  let x; try { x = new URL(u); } catch { return null; } if (!/^https?:$/.test(x.protocol)) return null;
  const host = x.hostname.replace(/^www\d?\./, ''), shop = host.split('.').slice(-2)[0], segs = decodeURIComponent(x.pathname).split('/').filter((s) => /[a-zäöü]{3}/i.test(s));
  const slug = (segs.filter((s) => !/^(product|item|artikel|index)/i.test(s)).sort((a, b) => b.length - a.length)[0] || '').replace(/\.html?$/i, '').replace(/[-_+]+/g, ' ').replace(/\b[a-z]*\d[\w]*\b/gi, '').replace(/\s+/g, ' ').trim();
  const B = { zara: 'Zara', hm: 'H&M', mango: 'Mango', uniqlo: 'Uniqlo', esprit: 'Esprit', cos: 'COS', arket: 'Arket', nike: 'Nike', adidas: 'adidas', levi: 'Levi’s', bershka: 'Bershka', only: 'ONLY', 'vero-moda': 'Vero Moda', 's-oliver': 's.Oliver', soliver: 's.Oliver', 'tom-tailor': 'Tom Tailor', 'marc-o-polo': 'Marc O’Polo', weekday: 'Weekday', stories: '& Other Stories' };
  const hit = Object.entries(B).find(([k]) => shop === k || (k.length > 3 && slug.toLowerCase().replace(/ /g, '-').includes(k)));
  return { link: x.href, shop, name: slug ? slug[0].toUpperCase() + slug.slice(1, 60) : '', brand: hit?.[1] || '', type: typeFromText(slug), colors: colorsFromText(slug) };
}

// Farben
const NEUTRAL = new Set(['Schwarz', 'Weiß', 'Grau', 'Beige', 'Braun', 'Dunkelblau', 'Gold', 'Silber']);
const HUE = { Blau: 215, Hellblau: 210, Türkis: 178, Grün: 135, Oliv: 75, Gelb: 48, Orange: 26, Rot: 0, Bordeaux: 345, Rosa: 345, Pink: 330, Lila: 275 };
export function harmony(its) {
  const cs = its.map((i) => i.colors?.[0]).filter(Boolean), hot = [...new Set(cs.filter((c) => !NEUTRAL.has(c)))]; let s = 0;
  const denim = its.filter((i) => /jeans/i.test(i.type)).length; if (denim > 1) s -= 2;
  const real = hot.filter((c) => !(denim && /blau/i.test(c) && its.some((i) => /jeans/i.test(i.type) && i.colors?.[0] === c)));
  if (!real.length) s += 1.5; else if (real.length === 1) s += 2.5; else { for (let a = 0; a < real.length; a++) for (let b = a + 1; b < real.length; b++) { if (real[a] === 'Bunt' || real[b] === 'Bunt') { s -= 2; continue; } let d = Math.abs(HUE[real[a]] - HUE[real[b]]); d = Math.min(d, 360 - d); s += d < 35 ? 1 : d > 150 && d < 210 ? 0 : -2.5; } if (real.length > 2) s -= 2; }
  if (its.filter((i) => (i.pattern && i.pattern !== 'Uni') || i.colors?.includes('Bunt')).length > 1) s -= 3; return s;
}
// Wetter → was ist nötig? t = gefühlte Tagestemperatur
export function needs(t) { return { outer: t < 17, outerMin: t < 4 ? 4 : t < 17 ? 2 : 9, outerMax: t < 9 ? 4 : t < 17 ? 3 : -1, mid: t < 12 ? 'ja' : t < 20 ? 'gern' : 'nein', topMax: t >= 24 ? 1 : t >= 18 ? 2 : 4, botMin: t < 18 ? 2 : t < 22 ? 1 : 0, botMax: t >= 24 ? 1 : 4, dressMin: t >= 22 ? 0 : 1, shoeMin: t < 19 ? 1 : 0, shoeMax: t >= 22 ? 1 : t >= 15 ? 3 : 4 }; }
export function suggest({ items, cats, occ, mood = 'Egal', temp = 18, rain = false, wears = {}, blocks = [], n = 5, must = null, today, seed = Math.random() }) {
  const q = needs(temp), notes = [], R = (i) => roleOf(i, cats), act = items.filter((i) => i.status === 'active'), rnd = (() => { let a = Math.floor(seed * 2 ** 31) || 1; return () => ((a = (a * 48271) % 2147483647) / 2147483647); })();
  const w = (i, d = 1) => i.warmth ?? d;
  const fits = { base: (i) => R(i) === 'top' && !isMid(i) && w(i) <= q.topMax, mid: (i) => R(i) === 'top' && isMid(i), bottom: (i) => R(i) === 'bottom' && w(i, 2) >= q.botMin && w(i, 2) <= q.botMax, dress: (i) => R(i) === 'dress' && w(i) >= q.dressMin && temp >= 12, outer: (i) => R(i) === 'outer' && w(i, 2) >= q.outerMin && w(i, 2) <= q.outerMax, shoes: (i) => R(i) === 'shoes' && w(i) >= Math.max(q.shoeMin, rain ? 1 : 0) && w(i) <= q.shoeMax, bag: (i) => R(i) === 'bag', jewelry: (i) => R(i) === 'jewelry', swim: (i) => R(i) === 'swim', acc: (i) => R(i) === 'acc' && (i.type === 'Schal' || i.type === 'Mütze' ? temp < 8 : /Sonne/.test(i.type) ? temp >= 20 && !rain : false) };
  const pool = {}; for (const [k, f] of Object.entries(fits)) { const all = act.filter(f), ok = all.filter((i) => i.occasions?.includes(occ)); pool[k] = ok; if (!ok.length && all.length && ['base', 'bottom', 'shoes', 'outer'].includes(k)) { pool[k] = all; notes.push({ base: 'Oberteil', bottom: 'Unterteil', shoes: 'Schuhe', outer: 'Jacke' }[k]); } }
  const M = must && items.find((i) => i.id === must); if (M) { const k = R(M) === 'top' ? (isMid(M) ? 'mid' : 'base') : R(M); if (k in pool) pool[k] = [M]; }
  const mk = M && R(M), canPants = pool.base.length + pool.mid.length && pool.bottom.length && mk !== 'dress' && mk !== 'swim', canDress = pool.dress.length && !['bottom', 'top'].includes(mk) && occ !== 'Sport', beach = occ === 'Sommerurlaub' && temp >= 24 && pool.swim.length;
  const miss = []; if (!canPants && !canDress) { if (!(pool.base.length + pool.mid.length)) miss.push('ein Oberteil'); if (!pool.bottom.length) miss.push('eine Hose oder einen Rock'); }
  if (miss.length) return { list: [], miss, notes: [] };
  const pick = (a) => a[Math.floor(rnd() * a.length)], blocked = (ids) => blocks.some((b) => b.every((x) => ids.includes(x))), seen = new Map();
  const score = (l) => { let s = harmony(l) + rnd() * 1.2; for (const i of l) { const x = wears[i.id]; if (i.fav) s += 0.6; if (i.occasions?.includes(occ)) s += 0.8; if (!x?.last) s += 0.5; else { const d = Math.round((new Date(today) - new Date(x.last)) / 864e5); s += d < 3 ? (R(i) === 'shoes' || R(i) === 'bag' || R(i) === 'outer' ? -0.2 : -2) : d < 8 ? -0.7 : Math.min(0.8, d / 60); } if (i.type === 'Regenjacke') s += rain ? 2 : -1; if (/Sneaker|Jeans|Hoodie|T-Shirt|Leichte|Blazer|Leggings/.test(i.type)) s += 0.3;
      const c = i.colors || [], soft = c.some((k) => ['Beige', 'Weiß', 'Grau', 'Hellblau', 'Rosa', 'Oliv'].includes(k)), loud = c.some((k) => ['Rot', 'Pink', 'Gelb', 'Orange', 'Türkis', 'Bunt', 'Grün', 'Blau'].includes(k));
      if (mood === 'Gemütlich') s += (/Locker|Oversized/.test(i.fit) ? 1 : 0) + (/Hoodie|Pullover|Strick|Jogging|Leggings|Sneaker/.test(i.type) ? 1 : 0) - (/Absatz|Blazer/.test(i.type) ? 1.5 : 0);
      if (mood === 'Selbstbewusst') s += (/Blazer|Absatz|Stiefel|Bluse|Mantel/.test(i.type) ? 1.2 : 0) + (c.some((k) => /Schwarz|Rot|Bordeaux/.test(k)) ? 0.7 : 0); if (mood === 'Energiegeladen') s += (loud ? 1.1 : 0) + (/Sneaker|Sport/.test(i.type) ? 0.5 : 0); if (mood === 'Ruhig') s += (soft ? 0.8 : 0) - (loud ? 1 : 0) - (i.pattern && i.pattern !== 'Uni' ? 0.8 : 0); if (mood === 'Verspielt') s += (i.pattern && i.pattern !== 'Uni' ? 1.2 : 0) + (/Rock|leid|Ohrringe/.test(i.type) ? 0.8 : 0) + (c.some((k) => /Rosa|Pink|Lila|Gelb/.test(k)) ? 0.5 : 0); } return s; };
  for (let k = 0; k < 500; k++) {
    const l = []; const dress = canDress && (!canPants || rnd() < 0.35);
    if (dress) l.push(pick(pool.dress)); else { if (pool.base.length) l.push(pick(pool.base)); l.push(pick(pool.bottom)); }
    const mustMid = mk === 'top' && isMid(M); if (pool.mid.length && (mustMid || !pool.base.length || q.mid === 'ja' || (q.mid === 'gern' && rnd() < 0.55))) l.push(pick(pool.mid));
    if (pool.outer.length && (q.outer || mk === 'outer')) l.push(pick(pool.outer)); if (pool.shoes.length) l.push(pick(pool.shoes)); if (pool.bag.length && (mk === 'bag' || rnd() < 0.8)) l.push(pick(pool.bag)); if (pool.jewelry.length && occ !== 'Sport' && (mk === 'jewelry' || rnd() < 0.5)) l.push(pick(pool.jewelry)); if (pool.acc.length && (mk === 'acc' || rnd() < 0.7)) l.push(pick(pool.acc)); if (beach) l.push(pick(pool.swim));
    if (M && !l.includes(M)) l.push(M);
    const ids = l.map((i) => i.id), key = [...ids].sort().join(); if (seen.has(key) || blocked(ids)) continue; seen.set(key, { ids, s: score(l) / Math.sqrt(l.length) });
  }
  const list = []; for (const o of [...seen.values()].sort((a, b) => b.s - a.s)) { const strict = list.every((p) => o.ids.filter((i) => !p.ids.includes(i)).length >= 2); if (strict) list.push(o); if (list.length >= n) break; }
  if (list.length < n) for (const o of [...seen.values()].sort((a, b) => b.s - a.s)) { if (!list.includes(o)) list.push(o); if (list.length >= n) break; }
  const hints = []; if (q.outer && !pool.outer.length) hints.push('Eine passende Jacke fehlt noch in deinem Schrank.'); if (!pool.shoes.length) hints.push('Passende Schuhe fehlen noch.'); if (q.mid === 'ja' && !pool.mid.length) hints.push('Ein Pullover zum Drüberziehen fehlt noch.');
  return { list: list.map((o) => o.ids), miss: [], notes, hints };
}
export const WX = (c) => c === 0 ? ['Sonnig', '☀️'] : c <= 2 ? ['Leicht bewölkt', '🌤️'] : c === 3 ? ['Bewölkt', '☁️'] : c <= 48 ? ['Neblig', '🌫️'] : c <= 57 ? ['Nieselregen', '🌦️'] : c <= 67 ? ['Regen', '🌧️'] : c <= 77 ? ['Schnee', '🌨️'] : c <= 82 ? ['Schauer', '🌧️'] : c <= 86 ? ['Schneeschauer', '🌨️'] : ['Gewitter', '⛈️'];
export function makeup({ occ, mood, items, temp, rain }) {
  const cs = items.flatMap((i) => (i.colors || []).slice(0, 1)), has = (...x) => x.some((c) => cs.includes(c)), gold = has('Beige', 'Braun', 'Oliv', 'Orange', 'Gelb', 'Gold', 'Bordeaux');
  if (occ === 'Sport') return 'Weniger ist mehr: Sonnenschutz, wasserfeste Mascara und ein pflegender Lippenbalsam reichen.'; if (occ === 'Sommerurlaub') return 'Getönte Tagescreme mit Lichtschutz, wasserfeste Mascara und Lippenbalsam mit UV-Schutz.';
  let t = occ === 'Feiern' ? (has('Rot', 'Pink', 'Bunt') ? 'Die Kleidung ist schon kräftig: feiner Lidstrich, viel Mascara und Lippen in Nude.' : has('Schwarz') ? 'Zu Schwarz passt ein Akzent: rote Lippen oder leicht rauchige Augen, am besten nur eins von beidem.' : gold ? 'Bronze- oder Kupfertöne auf dem Lid und ein warmer Beerenton auf den Lippen.' : 'Schimmernder Lidschatten in Taupe oder Rosé und ein Lippenton in Beere.') : mood === 'Selbstbewusst' ? 'Klarer Look: betonte Brauen, Mascara und ein satter Lippenton wie Beere oder Rosenholz.' : gold ? 'Warme Töne greifen die Farben auf: Pfirsich auf den Wangen, etwas Bronze auf dem Lid.' : has('Rosa', 'Pink', 'Lila') ? 'Rosige Wangen und ein transparenter Lipgloss nehmen die Farbe sanft auf.' : has('Blau', 'Hellblau', 'Dunkelblau') ? 'Zu Blau wirkt ein warmer Kontrast: Pfirsich-Rouge und ein brauner Lidstrich.' : 'Natürlich und frisch: Mascara, etwas Cremerouge und ein rosiger Lippenton.';
  if (rain) t += ' Bei Regen lieber wasserfeste Mascara.'; else if (temp >= 26) t += ' Bei Hitze hält leichte Textur besser als dickes Make-up.'; else if (temp < 3) t += ' Bei Kälte vorher reichhaltig eincremen.'; return t;
}
export function vinted(it, cats, x = {}) {
  const role = ROLES[roleOf(it, cats)], what = it.type || role, col = (it.colors || []).join('/'), title = [it.brand, what, col, it.size && `Gr. ${it.size}`].filter(Boolean).join(' · ').slice(0, 80), L = [];
  L.push(`Ich verkaufe ${it.name && it.name !== what ? `„${it.name}“` : 'dieses Teil'}: ${[what, it.brand && `von ${it.brand}`, col && `in ${col}`].filter(Boolean).join(' ')}.`, ''); const row = (k, v) => v && L.push(`• ${k}: ${v}`);
  row('Größe', it.size); row('Passform', it.fit); row('Material', it.material); row('Muster', it.pattern !== 'Uni' && it.pattern); row('Pflege', it.care); row('Zustand', it.condition); row('Maße (flach gemessen)', x.measure); row('Mängel', x.flaws || (x.noFlaws ? 'keine bekannt' : ''));
  if (x.extra) L.push('', x.extra); L.push('', 'Privatverkauf, daher keine Garantie, Gewährleistung oder Rücknahme.'); return { title, text: L.join('\n') };
}
export const BASICS = (n, occ) => [`${n + 1}× Unterwäsche`, `${occ.includes('Sommerurlaub') ? Math.ceil(n / 2) : n + 1}× Socken`, 'Schlafsachen', 'Kulturbeutel', 'Schminksachen', 'Ladekabel', 'Ausweis und Geldbeutel', 'Medikamente', ...(occ.includes('Sommerurlaub') ? ['Sonnencreme', 'Badetuch', 'After-Sun'] : []), ...(occ.includes('Sport') ? ['Sporthandtuch', 'Trinkflasche'] : [])];
