// Einzige Netzverbindung der App: Open-Meteo. Übertragen wird nur ein auf ca. 10 km gerundeter Ort.
import { iso } from './util.js';
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('Das Wetter ist gerade nicht erreichbar.'); return r.json(); };
export async function findPlace(q) { const r = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=de`); return (r.results || []).map((p) => ({ name: p.name, sub: [p.admin1, p.country].filter(Boolean).join(', '), lat: +p.latitude.toFixed(1), lon: +p.longitude.toFixed(1) })); }
export function here() { return new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok({ name: 'Mein Standort', sub: '', lat: +p.coords.latitude.toFixed(1), lon: +p.coords.longitude.toFixed(1) }), () => no(new Error('Der Standort ist nicht freigegeben. Gib stattdessen einen Ort ein.')), { timeout: 9e3 }) : no(new Error('Kein Standort verfügbar.'))); }
const mem = new Map();
export async function forecast(p) {
  if (!p) return null; const k = `wx:${p.lat},${p.lon}`; if (mem.has(k) && Date.now() - mem.get(k).at < 36e5) return mem.get(k).days;
  try { const { daily: d } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max&timezone=auto&forecast_days=14`);
    const days = {}; d.time.forEach((t, i) => { const pr = d.precipitation_probability_max[i] ?? 0, c = d.weather_code[i]; days[t] = { max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), feel: Math.round(d.apparent_temperature_max[i] * 0.65 + d.apparent_temperature_min[i] * 0.35), pr, code: c, rain: pr >= 50 || c >= 61 }; });
    const o = { at: Date.now(), days }; mem.set(k, o); try { localStorage.setItem(k, JSON.stringify(o)); } catch {} return days;
  } catch (e) { const o = JSON.parse(localStorage.getItem(k) || 'null'); if (o?.days?.[iso()]) return o.days; throw e; }
}
