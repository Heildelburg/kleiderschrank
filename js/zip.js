// Minimaler ZIP-Schreiber/-Leser ohne Kompression (Fotos sind bereits komprimiert).
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export class ZipWriter {
  parts = []; dir = []; pos = 0; n = 0;
  add(name, buf) { const u = new Uint8Array(buf), nm = new TextEncoder().encode(name), c = crc(u), H = (sig, len) => { const d = new DataView(new ArrayBuffer(len)); d.setUint32(0, sig, true); return d; };
    const l = H(0x04034b50, 30); l.setUint16(4, 20, true); l.setUint16(6, 0x800, true); l.setUint16(12, 0x21, true); l.setUint32(14, c, true); l.setUint32(18, u.length, true); l.setUint32(22, u.length, true); l.setUint16(26, nm.length, true);
    const e = H(0x02014b50, 46); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(14, 0x21, true); e.setUint32(16, c, true); e.setUint32(20, u.length, true); e.setUint32(24, u.length, true); e.setUint16(28, nm.length, true); e.setUint32(42, this.pos, true);
    this.parts.push(new Blob([l.buffer, nm, u])); this.dir.push(e.buffer, nm); this.pos += 30 + nm.length + u.length; this.n++; }
  blob() { const d = new Blob(this.dir), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, this.n, true); e.setUint16(10, this.n, true); e.setUint32(12, d.size, true); e.setUint32(16, this.pos, true); return new Blob([...this.parts, d, e.buffer], { type: 'application/zip' }); }
}
export async function readZip(f) {
  const bad = () => { throw new Error('Diese Datei ist kein gültiges Backup.'); }, tail = new DataView(await f.slice(Math.max(0, f.size - 70000)).arrayBuffer()); let p = tail.byteLength - 22; while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--; if (p < 0) bad();
  const n = tail.getUint16(p + 10, true), sz = tail.getUint32(p + 12, true), off = tail.getUint32(p + 16, true), d = new DataView(await f.slice(off, off + sz).arrayBuffer()), m = new Map(); let o = 0;
  for (let i = 0; i < n; i++) { if (d.getUint32(o, true) !== 0x02014b50 || d.getUint16(o + 10, true) !== 0) bad(); const len = d.getUint32(o + 24, true), nl = d.getUint16(o + 28, true), x = d.getUint16(o + 30, true) + d.getUint16(o + 32, true), at = d.getUint32(o + 42, true); m.set(new TextDecoder().decode(new Uint8Array(d.buffer, o + 46, nl)), { at, len, c: d.getUint32(o + 16, true) }); o += 46 + nl + x; }
  return { names: [...m.keys()], async get(name) { const e = m.get(name); if (!e) return null; const h = new DataView(await f.slice(e.at, e.at + 30).arrayBuffer()), s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = await f.slice(s, s + e.len).arrayBuffer(); if (crc(new Uint8Array(b)) !== e.c) throw new Error('Das Backup ist beschädigt. Deine jetzigen Daten bleiben unverändert.'); return b; } };
}
