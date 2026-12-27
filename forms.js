// Tüm kayıt türleri aynı pencereyi kullanır: ekle, düzenle, sil, geri al.
import { put, remove, get, all, db, uid } from './store.js';
import { iso, sleepLen, dur, gpxSummary, norm, num, daysBetween, safeUrl } from './lib.js';
import { h, sheet, closeSheet, form, toast, btn, $ } from './ui.js';
import { FOODS } from './foods.js';
export const today = () => iso(new Date());
export const DEF = { id: 'settings', t: 'settings', goals: { day: 120, km: 15, sleep: 450, budget: 0 }, habits: [{ id: 'siber', name: 'Çalıştım' }, { id: 'hareket', name: 'Hareket ettim' }, { id: 'su', name: 'Yeterince su içtim' }, { id: 'oku', name: 'Okudum' }], profile: {}, loc: { name: 'Karabük', lat: 41.205, lon: 32.628 }, hidden: [], show: [], quotes: [], pomo: { work: 25, rest: 5, long: 15 } };
export const settings = () => { const s = get('settings') || {}; return { ...DEF, ...s, goals: { ...DEF.goals, ...s.goals }, pomo: { ...DEF.pomo, ...s.pomo } }; };
export const saveSet = p => { put({ ...settings(), ...p, id: 'settings', t: 'settings' }); window.dispatchEvent(new Event('ajanda')); };
export const visible = k => ['bounty', 'basvuru'].includes(k) ? settings().show.includes(k) : !settings().hidden.includes(k);
export const studyName = r => r.title || (r.topic ? r.topic.replace(/-/g, ' ') : 'Çalışma');
export const money = (k, cur = 'TRY') => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: cur, maximumFractionDigits: k % 100 ? 2 : 0 }).format(k / 100);
export const OUT = ['Yemek', 'Market', 'Ulaşım', 'Kira/Fatura', 'Eğitim', 'Eğlence', 'Sağlık', 'Giyim', 'Abonelik', 'Diğer'], IN = ['Burs', 'Maaş', 'Bounty', 'Aile', 'Diğer gelir'];
export const SEV = ['Critical', 'High', 'Medium', 'Low', 'Info'], BST = ['Taslak', 'Gönderildi', 'Kabul edildi', 'Ödendi', 'Mükerrer', 'Reddedildi'], JST = ['İlgileniyorum', 'Başvurdum', 'Mülakat', 'Teklif', 'Olumsuz'];
const date = (l = 'Tarih') => ({ n: 'date', l, type: 'date', req: true, half: true });
const T = {
  task: { title: 'Görev', fields: () => [{ n: 'text', l: 'Ne yapılacak?', req: true }, date(), { n: 'rule', l: 'Tekrar', type: 'select', half: true, opts: [['', 'Tekrarlama'], ['gün', 'Her gün'], ['hafta içi', 'Hafta içi her gün'], ['hafta', 'Her hafta aynı gün'], ['ay', 'Her ay aynı gün']] }] },
  event: { title: 'Önemli tarih', fields: () => [{ n: 'name', l: 'Ne var?', req: true, ph: 'Ör. Ağ Güvenliği vize' }, date(), { n: 'kind', l: 'Tür', type: 'select', half: true, opts: ['Sınav', 'Teslim', 'Doğum günü', 'Randevu', 'Diğer'] }, { n: 'yearly', l: 'Her yıl tekrarla', type: 'check' }] },
  study: { title: 'Çalışma süresi', fields: () => [{ n: 'title', l: 'Ne çalıştın?', ph: 'İstediğini yaz' }, { n: 'hr', l: 'Saat', type: 'number', min: 0, max: 24, half: true }, { n: 'mn', l: 'Dakika', type: 'number', min: 0, max: 1440, half: true }, { ...date(), half: false }, { n: 'note', l: 'Not', type: 'textarea' }],
    get: r => ({ ...r, title: r.title ?? (r.topic || '').replace(/-/g, ' '), hr: Math.floor(Math.round(r.min) / 60) || '', mn: Math.round(r.min) % 60 || '' }),
    map: ({ hr, mn, ...v }) => { const min = (hr || 0) * 60 + (mn || 0); return min <= 0 ? 'Kaç saat ya da dakika çalıştığını yaz.' : min > 1440 ? 'Bir güne 24 saatten fazla yazılamaz.' : { ...v, min: Math.round(min * 100) / 100 }; } },
  report: { title: 'Rapor', fields: () => [{ n: 'title', l: 'Rapor adı', req: true }, { n: 'url', l: 'Bağlantı', type: 'url', ph: 'https://…' }, { n: 'learned', l: 'Ne öğrendin?', type: 'textarea' }, { n: 'read', l: 'Okudum', type: 'check' }],
    map: v => { if (v.url && !safeUrl(v.url)) return 'Bağlantı https:// ile başlamalı.'; return v; } },
  track: { title: 'Takip', fields: () => [{ n: 'name', l: 'Neyi takip ediyorsun?', req: true, ph: 'Ör. Kitap sayfası, lab, video' }, { n: 'n', l: 'Şu an', type: 'number', min: 0, max: 1e6, half: true, v: 0 }, { n: 'goal', l: 'Hedef', type: 'number', min: 1, max: 1e6, half: true }], map: v => ({ ...v, n: v.n || 0 }) },
  move: { title: 'Hareket', fields: () => [{ n: 'kind', l: 'Tür', type: 'select', half: true, opts: ['koşu', 'yürüyüş', 'bisiklet', 'ağırlık', 'diğer'] }, date(), { n: 'km', l: 'Mesafe (km)', type: 'number', min: 0, max: 500, half: true }, { n: 'min', l: 'Süre (dk)', type: 'number', req: true, min: 0.1, max: 2880, half: true }, { n: 'note', l: 'Not' }] },
  sleep: { title: 'Uyku', fields: () => [{ ...date('Uyandığın gün'), half: false }, { n: 'bed', l: 'Yattığın saat', type: 'time', req: true, half: true }, { n: 'wake', l: 'Kalktığın saat', type: 'time', req: true, half: true }, { n: 'q', l: 'Nasıl uyudun?', type: 'select', opts: [[5, '5 · Çok iyi'], [4, '4 · İyi'], [3, '3 · Orta'], [2, '2 · Kötü'], [1, '1 · Çok kötü']], v: 4 }, { n: 'note', l: 'Not', ph: 'Kahve, ekran, stres…' }],
    map: v => { if (v.bed === v.wake) return 'Yatış ve kalkış saati aynı olamaz.'; return { ...v, q: +v.q, id: 'sleep:' + v.date }; } },
  money: { title: 'Harcama / gelir', fields: () => [{ n: 'amount', l: 'Tutar (₺)', type: 'number', req: true, min: 0.01, max: 1e8, half: true }, date(), { n: 'cat', l: 'Kategori', type: 'select', opts: [...OUT.map(c => ['-' + c, c]), ...IN.map(c => ['+' + c, 'Gelir: ' + c])] }, { n: 'note', l: 'Açıklama' }],
    get: r => ({ ...r, amount: r.amount / 100 }), map: v => ({ ...v, amount: Math.round(v.amount * 100) }) },
  bounty: { title: 'Bug bounty', note: 'Kapanmamış bir açığın teknik ayrıntısını buraya yazma.', fields: () => [{ n: 'program', l: 'Program', req: true, half: true }, { n: 'title', l: 'Kısa başlık', req: true, half: true, ph: 'Ör. IDOR' }, { n: 'sev', l: 'Önem', type: 'select', half: true, opts: SEV, v: 'Medium' }, { n: 'status', l: 'Durum', type: 'select', half: true, opts: BST, v: 'Gönderildi' }, date(), { n: 'reward', l: 'Ödül', type: 'number', min: 0, max: 1e8, half: true }, { n: 'cur', l: 'Para birimi', type: 'select', half: true, opts: ['TRY', 'USD', 'EUR'] }],
    get: r => ({ ...r, reward: r.reward ? r.reward / 100 : '' }), map: v => ({ ...v, reward: Math.round((v.reward || 0) * 100) }) },
  job: { title: 'İş başvurusu', fields: () => [{ n: 'company', l: 'Şirket', req: true, half: true }, { n: 'role', l: 'Pozisyon', half: true }, date(), { n: 'status', l: 'Durum', type: 'select', half: true, opts: JST, v: 'Başvurdum' }, { n: 'interview', l: 'Mülakat günü', type: 'date', half: true }, { n: 'note', l: 'Not', type: 'textarea' }] },
};
export function del(id) { const old = db.get(id); remove(id); closeSheet(); window.dispatchEvent(new Event('ajanda')); toast('Silindi', 'Geri al', () => { put(old); window.dispatchEvent(new Event('ajanda')); }); }
export function edit(type, rec, preset = {}) {
  if (type === 'meal') return meal(rec, preset);
  const c = T[type], base = rec ? (c.get ? c.get(rec) : rec) : { date: today(), ...preset };
  const save = v => {
    const m = c.map ? c.map(v) : v; if (typeof m === 'string') return m;
    const id = m.id || rec?.id || uid();
    if (type === 'report') m.done = m.read ? rec?.done || today() : '';
    if (rec && id !== rec.id) remove(rec.id);
    put({ ...(rec || preset), ...m, id, t: type }); closeSheet(); window.dispatchEvent(new Event('ajanda')); toast('Kaydedildi');
  };
  sheet(c.title, c.note && h('p', { class: 'warn' }, c.note), type === 'move' && !rec && gpx(), form(c.fields(), base, save, rec && (() => del(rec.id))));
}
function gpx() {
  return h('label', { class: 'file' }, 'GPX dosyasından doldur', h('input', { type: 'file', accept: '.gpx,application/gpx+xml', onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      if (file.size > 3e7) throw new Error('Dosya çok büyük (en fazla 30 MB)');
      const x = new DOMParser().parseFromString(await file.text(), 'application/xml');
      if (x.querySelector('parsererror')) throw new Error('Dosya okunamadı');
      const segs = [...x.getElementsByTagNameNS('*', 'trkseg')].map(s => [...s.getElementsByTagNameNS('*', 'trkpt')].map(p => { const g = n => p.getElementsByTagNameNS('*', n)[0]?.textContent; return { lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon'), ele: g('ele') ? +g('ele') : NaN, time: g('time') ? Date.parse(g('time')) : NaN }; }).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)));
      const g = gpxSummary(segs), speed = g.min ? g.km / (g.min / 60) : 0;
      edit('move', null, { kind: speed && speed < 7 ? 'yürüyüş' : speed > 22 ? 'bisiklet' : 'koşu', km: g.km, min: g.min || '', up: g.up, path: g.path, date: g.date || today() });
      toast('Rota okundu, kontrol edip kaydet');
    } catch (err) { toast(err.message); }
  } }));
}
const SLOTS = ['Kahvaltı', 'Öğle', 'Akşam', 'Ara öğün'];
function meal(rec, preset) {
  const hour = new Date().getHours(), slot = hour < 11 ? 0 : hour < 16 ? 1 : hour < 22 ? 2 : 3;
  if (rec) return mealForm({ ...rec }, rec);
  const list = h('div', { class: 'list' }), q = h('input', { type: 'search', id: 'fq', placeholder: 'Ör. mercimek', autocomplete: 'off', oninput: () => show() });
  const pick = f => mealForm({ date: preset.date || today(), slot: SLOTS[slot], name: f.name, g: f.g || 100, base: { kcal: f.kcal, p: f.p, c: f.c, f: f.f } });
  const item = f => h('button', { type: 'button', class: 'row', onclick: () => pick(f) }, h('span', { class: 'mid' }, h('strong', {}, f.name), h('small', {}, `100 g: ${Math.round(f.kcal)} kcal`)));
  const show = () => {
    const mine = new Map(all('meal').filter(m => m.base).sort((a, b) => b.u - a.u).map(m => [norm(m.name), { name: m.name, g: m.g, ...m.base }]));
    for (const f of FOODS) if (!mine.has(norm(f.name))) mine.set(norm(f.name), f);
    const n = norm(q.value); list.replaceChildren(...[...mine.values()].filter(f => norm(f.name).includes(n)).slice(0, 8).map(item));
  };
  const online = btn('İnternette ara', async e => {
    if (q.value.trim().length < 2) return toast('Önce besin adını yaz');
    const b = e.currentTarget; b.disabled = true; b.textContent = 'Aranıyor…';
    try {
      const ask = async u => { const r = await fetch(u + '&page_size=12&fields=product_name,brands,nutriments', { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw 0; const j = await r.json(); return j.hits || j.products || []; }, term = encodeURIComponent(q.value.trim());
      const found = await ask('https://search.openfoodfacts.org/search?q=' + term).catch(() => ask(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${term}&json=1`));
      const L = found.map(p => ({ name: [p.product_name, String(p.brands?.[0]?.length > 1 ? p.brands[0] : p.brands || '').split(',')[0].replace(/^[a-z]{2}:/, '')].filter(Boolean).join(' · ').slice(0, 80), kcal: +p.nutriments?.['energy-kcal_100g'], p: +p.nutriments?.proteins_100g || 0, c: +p.nutriments?.carbohydrates_100g || 0, f: +p.nutriments?.fat_100g || 0 })).filter(p => p.name && p.kcal > 0 && p.kcal <= 900);
      list.replaceChildren(...(L.length ? L.map(item) : [h('p', { class: 'empty' }, 'Sonuç yok.')]), h('small', { class: 'muted' }, 'Kaynak: Open Food Facts (ODbL)'));
    } catch { toast('Arama yapılamadı, biraz sonra dene'); }
    b.disabled = false; b.textContent = 'İnternette ara';
  });
  sheet('Ne yedin?', h('div', { class: 'field' }, h('label', { for: 'fq' }, 'Besin ara'), q), list, h('div', { class: 'acts' }, online, btn('Elle gir', () => mealForm({ date: preset.date || today(), slot: SLOTS[slot] }))));
  show();
}
function mealForm(v, rec) {
  const F = v.base ? [{ n: 'name', l: 'Besin', req: true }, { n: 'g', l: 'Miktar (g)', type: 'number', req: true, min: 1, max: 5000, half: true }] : [{ n: 'name', l: 'Besin', req: true }, { n: 'kcal', l: 'Kalori (kcal)', type: 'number', req: true, min: 0, max: 10000, half: true }];
  const f = form([...F, { n: 'slot', l: 'Öğün', type: 'select', half: true, opts: SLOTS }, date()], v, o => {
    const k = v.base ? Object.fromEntries(Object.entries(v.base).map(([a, b]) => [a, Math.round(b * o.g) / 100])) : { p: v.p || 0, c: v.c || 0, f: v.f || 0 };
    const r = { ...v, ...k, ...o, id: rec?.id || uid(), t: 'meal' }; if (v.base) r.kcal = Math.round(k.kcal);
    put(r); closeSheet(); window.dispatchEvent(new Event('ajanda')); toast('Kaydedildi');
  }, rec && (() => del(rec.id)));
  sheet('Öğün', f);
  if (v.base) { const out = h('p', { class: 'muted' }), upd = () => { const g = num(f.elements.g.value); out.textContent = g > 0 ? `≈ ${Math.round(v.base.kcal * g / 100)} kcal` : ''; }; f.elements.g.addEventListener('input', upd); f.prepend(out); upd(); }
}
export const LABEL = { task: 'Görev', event: 'Önemli tarih', study: 'Çalışma süresi', report: 'Rapor', move: 'Koşu / hareket', sleep: 'Uyku', meal: 'Öğün', money: 'Harcama / gelir', bounty: 'Bug bounty', job: 'İş başvurusu' };
export function quick(dateFor) {
  const map = { sleep: 'uyku', move: 'hareket', meal: 'kalori', money: 'harcama', bounty: 'bounty', job: 'basvuru' };
  sheet('Hızlı ekle', h('div', { class: 'quick' }, btn('Not', () => { closeSheet(); location.hash = '#/not/yeni'; }, 'tile'), Object.entries(LABEL).filter(([k]) => !map[k] || visible(map[k])).map(([k, l]) => btn(l, () => edit(k, null, { date: dateFor || today() }), 'tile'))));
}
export const until = (d, t) => { const n = daysBetween(t, d); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : n > 0 ? `${n} gün` : `${-n} gün önce`; };
export const sleepText = s => `${s.bed}–${s.wake} · ${dur(sleepLen(s.bed, s.wake))}`;
