// Saf fonksiyonlar: DOM ve ağ yok, tests/lib.test.mjs ile sınanır.
export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekStart = s => addDays(s, -((parse(s).getDay() + 6) % 7));
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && iso(parse(s)) === s;
export const dur = m => { m = Math.round(m); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa${m % 60 ? ` ${m % 60} dk` : ''}`; };
export const pace = (min, km) => { if (!(km > 0) || !(min > 0)) return ''; const s = Math.round(min * 60 / km); return `${Math.floor(s / 60)}:${pad(s % 60)} /km`; };
export const sum = (a, f = x => x) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
export const norm = s => String(s ?? '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

/* Eşitleme: kayıt bazında en yeni değişiklik kazanır; silinenler iz bırakır ki geri gelmesin. */
export function newer(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.u !== b.u) return a.u > b.u ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}
export function merge(...lists) {
  const m = new Map();
  for (const l of lists) for (const r of l) m.set(r.id, newer(m.get(r.id), r));
  return [...m.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}
export const validRecord = r => !!r && typeof r === 'object' && typeof r.id === 'string' && typeof r.t === 'string' && Number.isFinite(r.u);

/* Uyku: tarih = uyanılan gün. Yatış uyanıştan geç görünüyorsa önceki gecedir. */
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const clock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
export function sleepLen(bed, wake) { return (mins(wake) - mins(bed) + 1440) % 1440; }
export function sleepStats(list) {
  if (!list.length) return null;
  const lens = list.map(s => sleepLen(s.bed, s.wake));
  // Saatler daireseldir: 23:50 ile 00:10'un ortası 12:00 değil 00:00.
  const circ = v => {
    const a = v.map(x => x / 1440 * 2 * Math.PI);
    const c = sum(a, Math.cos) / a.length, s = sum(a, Math.sin) / a.length;
    const r = Math.min(1, Math.hypot(c, s));
    return { mean: Math.atan2(s, c) / (2 * Math.PI) * 1440, sd: r > 0 ? Math.sqrt(-2 * Math.log(r)) / (2 * Math.PI) * 1440 : 720 };
  };
  return {
    n: list.length, avg: sum(lens) / lens.length, quality: sum(list, s => s.q) / list.length,
    bed: clock(circ(list.map(s => mins(s.bed))).mean), wake: clock(circ(list.map(s => mins(s.wake))).mean),
    drift: Math.round(circ(list.map((s, i) => mins(s.bed) + lens[i] / 2)).sd),
  };
}

/* Enerji: Mifflin–St Jeor (1990) + MET. Hepsi tahmindir. */
export function bmr({ kg, cm, birth, formula }, year) {
  if (!(kg > 0) || !(cm > 0) || !(birth > 0)) return null;
  return 10 * kg + 6.25 * cm - 5 * (year - birth) + (formula === 'k' ? -161 : 5);
}
const MET = { bisiklet: 7, 'ağırlık': 5, 'diğer': 4 };
export function burn(kind, min, km, kg) {
  if (!(min > 0) || !(kg > 0)) return 0;
  const v = km > 0 ? km / (min / 60) : 0;
  let met = MET[kind] ?? 4;
  if (kind === 'koşu') met = v ? Math.min(Math.max(v, 5), 20) : 8;            // ≈ 1 kcal/kg/km
  if (kind === 'yürüyüş') met = v ? Math.min(Math.max(3 + (v - 4) * 0.95, 2), 8) : 3.5; // 4 km/s ≈ 3, 5,9 km/s ≈ 4,8 MET
  return Math.round((met - 1) * kg * min / 60); // dinlenme payı zaten günlük ihtiyaçta
}

/* GPX */
export function distance(p, q) {
  const r = Math.PI / 180, a = Math.sin((q.lat - p.lat) * r / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin((q.lon - p.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}
export function gpxSummary(segments) {
  const pts = segments.flat();
  if (pts.length < 2) throw new Error('Dosyada rota noktası yok');
  let km = 0, up = 0;
  for (const s of segments) {
    let ref = s[0]?.ele;
    for (let i = 1; i < s.length; i++) {
      km += distance(s[i - 1], s[i]);
      if (Number.isFinite(s[i].ele)) { if (!Number.isFinite(ref)) ref = s[i].ele; if (s[i].ele - ref >= 3) { up += s[i].ele - ref; ref = s[i].ele; } else if (s[i].ele < ref) ref = s[i].ele; }
    }
  }
  const t = pts.map(p => p.time).filter(Number.isFinite);
  const step = Math.max(1, Math.ceil(pts.length / 200));
  return {
    km: Math.round(km * 100) / 100, up: Math.round(up),
    min: t.length > 1 ? Math.round((t[t.length - 1] - t[0]) / 6000) / 10 : 0,
    date: t.length ? iso(new Date(t[0])) : null,
    path: pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map(p => [+p.lat.toFixed(5), +p.lon.toFixed(5)]),
  };
}

/* Küçük, güvenli Markdown: önce her şey kaçırılır, yalnızca bilinen etiketler eklenir. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function inline(s) {
  return s.split(/(`[^`]+`)/).map((part, i) => i % 2 ? `<code>${esc(part.slice(1, -1))}</code>` :
    part.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/).map((x, j) => {
      if (j % 2) { const m = x.match(/^\[([^\]]+)\]\((.+)\)$/); return `<a href="${esc(m[2])}" target="_blank" rel="noopener noreferrer">${esc(m[1])}</a>`; }
      return esc(x).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    }).join('')).join('');
}
export function md(src) {
  const out = []; let list = null, para = [];
  const flush = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; if (list) out.push(`</${list}>`); list = null; };
  const lines = String(src ?? '').replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let m;
    if (/^```/.test(l)) { flush(); const code = []; while (++i < lines.length && !/^```/.test(lines[i])) code.push(lines[i]); out.push(`<pre tabindex="0"><code>${esc(code.join('\n'))}</code></pre>`); }
    else if ((m = l.match(/^(#{1,3})\s+(.+)/))) { flush(); out.push(`<h${m[1].length + 2}>${inline(m[2])}</h${m[1].length + 2}>`); }
    else if ((m = l.match(/^\s*(?:([-*])|\d+\.)\s+(.+)/))) { const k = m[1] ? 'ul' : 'ol'; if (list !== k) { flush(); out.push(`<${k}>`); list = k; } const c = m[2].match(/^\[([ xX])\]\s+(.*)/); out.push(c ? `<li class="ck"><label><input type="checkbox" data-line="${i}"${c[1] === ' ' ? '' : ' checked'}><span>${inline(c[2])}</span></label></li>` : `<li>${inline(m[2])}</li>`); }
    else if ((m = l.match(/^>\s?(.*)/))) { flush(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
    else if (!l.trim()) flush();
    else { if (list) flush(); para.push(l); }
  }
  flush();
  return out.join('');
}

/* Uçtan uca şifreleme: PBKDF2-SHA256 → AES-256-GCM, önce gzip */
export const ITER = 600000;
export const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const pipe = async (u8, s) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
export async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(data, key, saltB64) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('gzip'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  return JSON.stringify({ v: 1, salt: saltB64, iv: b64(iv), data: b64(ct) });
}
export async function open(box, key) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data));
  return JSON.parse(new TextDecoder().decode(await pipe(new Uint8Array(plain), new DecompressionStream('gzip'))));
}

/* Her güne bir takvim hatırlatması (sunucusuz bildirim) */
export function ics(time, from) {
  const d = from.replace(/-/g, ''), t = time.replace(':', '') + '00';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ajanda 2027//TR', 'BEGIN:VEVENT', 'UID:ajanda-2027-gunluk', `DTSTAMP:${d}T000000Z`,
    `DTSTART:${d}T${t}`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY;UNTIL=20271231T235959', 'SUMMARY:Ajandanı doldur', 'BEGIN:VALARM', 'ACTION:DISPLAY',
    'DESCRIPTION:Ajandanı doldur', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

/* Tekrarlayan görev o güne düşüyor mu? */
export function occurs(r, date) {
  if (date < r.date || (r.until && date > r.until)) return false;
  const d = parse(date), s = parse(r.date);
  if (r.rule === 'gün') return true;
  if (r.rule === 'hafta') return d.getDay() === s.getDay();
  if (r.rule === 'hafta içi') return d.getDay() % 6 !== 0;
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(s.getDate(), last); // ayın 31'i, kısa aylarda son güne düşer
}
/* Yıllık günlerin (doğum günü) bir sonraki tarihi */
export function nextDate(e, today) {
  if (!e.yearly) return e.date;
  const y = +today.slice(0, 4), md = e.date.slice(5);
  const at = Y => isDate(`${Y}-${md}`) ? `${Y}-${md}` : `${Y}-02-28`;
  return at(y) >= today ? at(y) : at(y + 1);
}
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const num = s => { const t = String(s ?? '').trim(); if (!t) return null; const n = Number(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
export function streak(has, today) { let n = 0, d = has(today) ? today : addDays(today, -1); while (has(d)) { n++; d = addDays(d, -1); } return n; }

/* Sayaç: süre [başlangıç, bitiş] parçalarından hesaplanır; duraklatma yeni parça açar. */
export const elapsed = (segs, now) => sum(segs, ([a, b]) => Math.max(0, (b ?? now) - a));
export function capAt(segs, len, now) { // süre dolduysa kapanmış parçaları ve bitiş anını verir
  let left = len; const out = [];
  for (const [a, b] of segs) { const d = Math.max(0, (b ?? now) - a); if (d >= left) return { segs: [...out, [a, a + left]], end: a + left }; left -= d; out.push([a, b ?? now]); }
  return null;
}
export function splitByDay(segs) { // gece yarısını geçen çalışma iki güne bölünür
  const m = {};
  for (let [a, b] of segs) while (a < b) { const d = new Date(a), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(), e = Math.min(b, next); m[iso(d)] = (m[iso(d)] || 0) + e - a; a = e; }
  return m;
}
export const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)), H = Math.floor(s / 3600); return `${H ? H + ':' : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
export const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
