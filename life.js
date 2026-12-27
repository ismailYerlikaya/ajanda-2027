import { put, get, all, uid, connect, disconnect, sync, absorb, db, status, meta } from './store.js';
import { addDays, weekStart, dur, pace, sum, sleepLen, sleepStats, bmr, burn, streak, ics, num, merge, validRecord } from './lib.js';
import { h, btn, card, head, empty, stats, stat, row, meter, bars, route, toast, sheet, closeSheet, form, download, $ } from './ui.js';
import { today, settings, saveSet, visible, edit, sleepText, money, OUT } from './forms.js';
import { seg, shortDate, longDate, byDate } from './views.js';
const refresh = () => window.dispatchEvent(new Event('ajanda'));
const n1 = v => Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 });

/* Hava ---------------------------------------------------------------- */
const WX = c => c === 0 ? ['Açık', 'g'] : c <= 2 ? ['Az bulutlu', 'gb'] : c === 3 ? ['Kapalı', 'b'] : c <= 48 ? ['Sisli', 'b'] : c <= 57 ? ['Çisenti', 'by'] : c <= 67 ? ['Yağmurlu', 'by'] : c <= 77 ? ['Karlı', 'bk'] : c <= 82 ? ['Sağanak', 'by'] : c <= 86 ? ['Kar sağanağı', 'bk'] : ['Fırtına', 'bs'];
const P = { g: ['sun', 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'], b: ['cl', 'M7 17h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.300 9.200 4 4 0 0 0 7 17'], y: ['dr', 'M9 19.500l-.7 2M13 19.500l-.7 2M17 19.500l-.7 2'], k: ['dr', 'M8.500 20.500h.01M12.500 21.500h.01M16.500 20.500h.01'], s: ['sun', 'M13 14l-3 4h4l-2 4'] };
const wicon = k => h('svg:svg', { viewBox: '0 0 24 24', class: 'wi', 'aria-hidden': 'true' }, (k === 'gb' ? ['b'] : [...k]).map(x => h('svg:path', { d: P[x][1], class: P[x][0] })), k === 'gb' && h('svg:path', { class: 'sun', d: 'M16 3v1.500M20.500 6.500l-1 .8M11.800 5.200l1 1' }));
let wbusy = false;
export function weatherCard() {
  const loc = settings().loc, key = `${loc.lat},${loc.lon}`, box = h('section', { class: 'card wcard', 'aria-label': 'Hava durumu' });
  let c; try { c = JSON.parse(localStorage.getItem('hava2')); } catch { /* bozuk önbellek */ } if (c?.key !== key) c = null;
  const draw = (x, err) => {
    const w = x.w, now = w.current, hr = `${today()}T${String(new Date().getHours()).padStart(2, '0')}`, at = Math.max(0, w.hourly.time.findIndex(t => t.startsWith(hr))), d = Math.max(0, w.daily.time.indexOf(today())), [name, ic] = WX(now.weather_code);
    box.replaceChildren(h('div', { class: 'wtop' }, wicon(ic), h('b', { class: 'deg' }, `${Math.round(now.temperature_2m)}°`), h('div', {}, h('strong', {}, name), h('small', {}, `En yüksek ${Math.round(w.daily.temperature_2m_max[d])}°, en düşük ${Math.round(w.daily.temperature_2m_min[d])}°`)), btn(loc.name, place, 'link', { 'aria-label': `Şehir: ${loc.name}, değiştir` })),
      h('div', { class: 'whours' }, [1, 3, 5, 7, 9].map(k => at + k).filter(i => i < w.hourly.time.length).map(i => h('div', {}, h('span', {}, w.hourly.time[i].slice(11, 16)), wicon(WX(w.hourly.weather_code[i])[1]), h('b', {}, `${Math.round(w.hourly.temperature_2m[i])}°`), h('small', {}, `%${w.hourly.precipitation_probability[i] ?? 0}`)))),
      h('small', { class: 'muted' }, `${err ? 'Güncellenemedi, son veri: ' : 'Güncellendi: '}${new Date(x.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} · yüzdeler yağış ihtimali · `, h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener noreferrer' }, 'Open-Meteo')));
  };
  if (c) draw(c); else box.replaceChildren(empty('Hava durumu yükleniyor…'));
  if ((!c || Date.now() - c.at > 9e5) && !wbusy) {
    wbusy = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto&forecast_days=2`, { cache: 'no-store', signal: AbortSignal.timeout(12000) })
      .then(r => { if (!r.ok) throw 0; return r.json(); }).then(w => { localStorage.setItem('hava2', JSON.stringify({ at: Date.now(), key, w })); wbusy = false; document.querySelector('.wcard')?.replaceWith(weatherCard()); })
      .catch(() => { setTimeout(() => { wbusy = false; }, 6e4); const el = document.querySelector('.wcard'); if (!el) return; if (c) { draw(c, true); el.replaceWith(box); } else el.replaceChildren(h('div', { class: 'ch' }, h('span', { class: 'muted' }, 'Hava durumu alınamadı.'), btn(loc.name, place, 'link'))); });
  }
  return box;
}
function place() {
  const out = h('div', { class: 'list' });
  sheet('Şehir seç', form([{ n: 'q', l: 'Şehir ya da ilçe', req: true }], {}, async v => {
    out.replaceChildren(empty('Aranıyor…'));
    try { const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v.q)}&count=6&language=tr`)).json();
      out.replaceChildren(...(r.results?.length ? r.results.map(x => row(() => { saveSet({ loc: { name: x.name, lat: +x.latitude.toFixed(3), lon: +x.longitude.toFixed(3) } }); closeSheet(); }, null, x.name, [x.admin1, x.country].filter(Boolean).join(', '))) : [empty('Bulunamadı.')]));
    } catch { out.replaceChildren(empty('Arama yapılamadı.')); }
  }), btn('Bulunduğum yeri kullan', () => navigator.geolocation?.getCurrentPosition(p => { saveSet({ loc: { name: 'Konumum', lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) } }); closeSheet(); }, () => toast('Konum alınamadı')), 'link'), out);
  $('#sheet .btn.pri').textContent = 'Ara';
}

/* Yaşam --------------------------------------------------------------- */
export function lifeView(tab, arg) {
  const s = settings(), t = today(), A = [['hareket', 'Hareket'], ['uyku', 'Uyku'], ['kalori', 'Kalori'], ['harcama', 'Harcama']].filter(x => visible(x[0]));
  if (!A.length) return [empty('Bu bölümün hepsini gizledin. Ayarlardan açabilirsin.')];
  if (!A.some(x => x[0] === tab)) tab = A[0][0];
  return [seg(A, tab, 'yasam'), ...({ hareket: moves, uyku: sleep, kalori: food, harcama: cash })[tab](s, t, arg)];
}
function moves(s, t) {
  const L = all('move').sort(byDate), w = weekStart(t), wk = L.filter(r => r.date >= w && r.date <= t), km = sum(wk, r => r.km), Y = L.filter(r => r.date.startsWith(t.slice(0, 4))), run = L.filter(r => r.kind === 'koşu' && r.km >= 1), best = [...run].sort((a, b) => a.min / a.km - b.min / b.km)[0], far = [...L].sort((a, b) => (b.km || 0) - (a.km || 0))[0];
  return [stats(stat(n1(km) + ' km', 'bu hafta'), stat(n1(sum(Y, r => r.km)) + ' km', 'bu yıl'), stat(best ? pace(best.min, best.km) : '–', 'en iyi tempo'), stat(far?.km ? n1(far.km) + ' km' : '–', 'en uzun')),
    h('section', { class: 'card' }, head('Haftalık mesafe', btn('Ekle', () => edit('move'))), meter(km, s.goals.km, 'Haftalık km hedefi'), h('p', { class: 'muted' }, `Hedef ${n1(s.goals.km)} km`), bars(Array.from({ length: 8 }, (_, i) => { const a = addDays(w, (i - 7) * 7); return { l: shortDate(a), v: sum(L.filter(r => r.date >= a && r.date <= addDays(a, 6)), r => r.km) }; }), v => n1(v) + ' km', s.goals.km)),
    card('Geçmiş', L.length ? L.slice(0, 200).map(r => h('div', { class: 'mv' }, route(r.path), row(() => edit('move', r), shortDate(r.date), `${r.kind}${r.km ? ' · ' + r.km.toLocaleString('tr-TR') + ' km' : ''}`, [dur(r.min), ['koşu', 'yürüyüş'].includes(r.kind) && pace(r.min, r.km), r.up && `↑ ${r.up} m`, s.profile.kg && `≈ ${burn(r.kind, r.min, r.km, s.profile.kg)} kcal`, r.note].filter(Boolean).join(' · ')))) : empty('İlk koşunu ya da yürüyüşünü ekle. Saatinden aldığın GPX dosyası da olur.'))];
}
function sleep(s, t) {
  const L = all('sleep').sort(byDate), W = L.filter(r => r.date > addDays(t, -7) && r.date <= t), M = L.filter(r => r.date > addDays(t, -30) && r.date <= t), a = sleepStats(W), m = sleepStats(M), ins = [];
  if (a) {
    const diff = a.avg - s.goals.sleep;
    ins.push(diff < -20 ? `Son 7 günde hedefinden gecelik ortalama ${dur(-diff)} az uyudun.` : 'Son 7 günde ortalama uyku hedefine yakın ya da üzerinde.');
    if (a.avg < 420) ins.push('Yetişkinler için genel öneri düzenli olarak en az 7 saat uyku.');
    if (W.length >= 4) ins.push(a.drift > 60 ? `Uyku saatlerin günden güne yaklaşık ${dur(a.drift)} oynuyor. Kalkış saatini sabitlemek düzeni toparlayabilir.` : 'Uyku saatlerin oldukça düzenli.');
    const mv = new Set(all('move').map(r => r.date)), yes = M.filter(r => mv.has(addDays(r.date, -1))), no = M.filter(r => !mv.has(addDays(r.date, -1))), q = x => sum(x, r => r.q) / x.length;
    if (yes.length >= 5 && no.length >= 5 && Math.abs(q(yes) - q(no)) >= .4) ins.push(`Hareket ettiğin günlerin gecesinde uyku kaliten ${n1(q(yes))}/5, diğerlerinde ${n1(q(no))}/5. Bu bir ilişki, kesin neden değil.`);
  }
  return [stats(stat(a ? dur(a.avg) : '–', '7 gün ort.'), stat(a ? n1(a.quality) + '/5' : '–', 'kalite'), stat(m ? m.bed : '–', 'ort. yatış'), stat(m ? m.wake : '–', 'ort. kalkış')),
    h('section', { class: 'card' }, head('Son 14 gece', btn('Ekle', () => { const p = L[0]; edit('sleep', get('sleep:' + t), { bed: p?.bed || '23:30', wake: p?.wake || '07:30' }); })), bars(Array.from({ length: 14 }, (_, i) => { const d = addDays(t, i - 13), r = get('sleep:' + d); return { l: String(+d.slice(8)), v: r ? sleepLen(r.bed, r.wake) : 0 }; }), dur, s.goals.sleep), h('p', { class: 'muted' }, `Çizgi: ${dur(s.goals.sleep)} hedefin`)),
    ins.length ? card('Analiz', h('ul', {}, ins.map(x => h('li', {}, x)))) : null,
    card('Geçmiş', L.length ? L.slice(0, 60).map(r => row(() => edit('sleep', r), shortDate(r.date), sleepText(r), r.note, `${r.q}/5`)) : empty('Sabah kalkınca yattığın ve kalktığın saati gir.')),
    h('p', { class: 'muted' }, 'Bu bölüm bilgi amaçlıdır. Uyku sorunun sürüyorsa bir hekime danış.')];
}
const dateNav = (d, base) => h('div', { class: 'dayhead' }, h('a', { class: 'ib', href: `#/${base}/${addDays(d, -1)}`, 'aria-label': 'Önceki gün' }, '‹'), h('div', {}, h('h1', {}, d === today() ? 'Bugün' : shortDate(d))), h('a', { class: 'ib', href: `#/${base}/${addDays(d, 1)}`, 'aria-label': 'Sonraki gün' }, '›'));
function food(s, t, arg) {
  const d = arg || t, L = all('meal').filter(r => r.date === d), kcal = sum(L, r => r.kcal), b = bmr(s.profile, +t.slice(0, 4)), act = sum(all('move').filter(r => r.date === d), r => burn(r.kind, r.min, r.km, s.profile.kg)), need = b ? Math.round(b * (s.profile.act || 1.375) + act) : 0;
  return [dateNav(d, 'yasam/kalori'), stats(stat(Math.round(kcal).toLocaleString('tr-TR'), 'kcal yenen'), need && stat('≈ ' + need.toLocaleString('tr-TR'), 'kcal günlük ihtiyaç'), stat('≈ ' + act, 'kcal hareket')),
    h('section', { class: 'card' }, head('Öğünler', btn('Ekle', () => edit('meal', null, { date: d }))), need ? meter(kcal, need, 'Yenen / tahmini ihtiyaç') : null, L.length ? ['Kahvaltı', 'Öğle', 'Akşam', 'Ara öğün'].map(k => { const x = L.filter(r => r.slot === k); return x.length ? [h('h3', {}, `${k} · ${Math.round(sum(x, r => r.kcal))} kcal`), x.map(r => row(() => edit('meal', r), null, r.name, r.g ? r.g.toLocaleString('tr-TR') + ' g' : '', Math.round(r.kcal) + ' kcal'))] : null; }) : empty('Bugün ne yedin?')),
    L.length ? card('Besin dağılımı', stats(stat(n1(sum(L, r => r.p)) + ' g', 'protein'), stat(n1(sum(L, r => r.c)) + ' g', 'karbonhidrat'), stat(n1(sum(L, r => r.f)) + ' g', 'yağ'))) : null,
    h('section', { class: 'card' }, head('Vücut bilgilerim', btn(b ? 'Düzenle' : 'Gir', () => sheet('Vücut bilgilerim', form([{ n: 'kg', l: 'Kilo (kg)', type: 'number', req: true, min: 30, max: 300, half: true }, { n: 'cm', l: 'Boy (cm)', type: 'number', req: true, min: 120, max: 230, half: true }, { n: 'birth', l: 'Doğum yılı', type: 'number', req: true, min: +t.slice(0, 4) - 100, max: +t.slice(0, 4) - 18, half: true, hint: 'Formül yetişkinler içindir' }, { n: 'formula', l: 'Formül', type: 'select', half: true, opts: [['e', 'Erkek'], ['k', 'Kadın']] }, { n: 'act', l: 'Spor dışında günün', type: 'select', opts: [[1.2, 'Çoğunlukla oturarak'], [1.375, 'Biraz yürüyerek'], [1.55, 'Ayakta ve hareketli']], v: 1.375 }], s.profile, v => { saveSet({ profile: { ...v, act: +v.act } }); closeSheet(); })))), h('p', { class: 'muted' }, b ? `${n1(s.profile.kg)} kg · ${s.profile.cm} cm. İhtiyaç, kilonu korumak için kaba bir tahmindir; kişiden kişiye değişir.` : 'Günlük ihtiyaç tahmini için boy ve kilonu gir. Yalnızca sende kalır.'))];
}
function cash(s, t, arg) {
  const mo = /^\d{4}-\d\d/.test(arg || '') ? arg.slice(0, 7) : t.slice(0, 7), sh = k => { const [y, m] = mo.split('-').map(Number), d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }, L = all('money').filter(r => r.date.startsWith(mo)).sort(byDate), out = L.filter(r => r.cat[0] === '-'), o = sum(out, r => r.amount), i = sum(L, r => r.amount) - o, B = s.goals.budget;
  const cats = OUT.map(c => ({ c, v: sum(out.filter(r => r.cat === '-' + c), r => r.amount) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  return [h('div', { class: 'dayhead' }, h('a', { class: 'ib', href: `#/yasam/harcama/${sh(-1)}`, 'aria-label': 'Önceki ay' }, '‹'), h('div', {}, h('h1', {}, new Date(mo + '-15T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }))), h('a', { class: 'ib', href: `#/yasam/harcama/${sh(1)}`, 'aria-label': 'Sonraki ay' }, '›')),
    stats(stat(money(o), 'gider'), stat(money(i), 'gelir'), stat(money(i - o), 'fark')),
    B ? card('Aylık bütçe', meter(o, B, 'Bütçe'), h('p', {}, o <= B ? `${money(B - o)} kaldı` : `Bütçeyi ${money(o - B)} aştın`)) : h('p', { class: 'muted' }, 'Ayarlardan aylık bütçe belirleyebilirsin.'),
    cats.length ? card('Nereye gitti?', cats.map(x => h('div', { class: 'cat' }, h('span', {}, x.c), h('b', {}, money(x.v)), meter(x.v, o, x.c)))) : null,
    h('section', { class: 'card' }, head('Kayıtlar', btn('Ekle', () => edit('money'))), L.length ? L.map(r => row(() => edit('money', r), shortDate(r.date), r.cat.slice(1), r.note, (r.cat[0] === '+' ? '+' : '−') + money(r.amount))) : empty('Bu ay kayıt yok.'))];
}

/* Ayarlar -------------------------------------------------------------- */
export function settingsView() {
  const s = settings(), G = s.goals, on = status.state !== 'off';
  const sec = [['hava', 'Hava durumu'], ['hareket', 'Hareket'], ['uyku', 'Uyku'], ['kalori', 'Kalori'], ['harcama', 'Harcama'], ['bounty', 'Bug bounty'], ['basvuru', 'İş başvuruları']];
  const syncBox = on ? [h('p', {}, status.text), h('div', { class: 'acts' }, btn('Şimdi eşitle', () => sync(), 'btn pri'), btn('Bu cihazda kapat', async () => { await disconnect(); refresh(); toast('Eşitleme kapandı, veriler cihazda duruyor'); }))] : [h('p', { class: 'muted' }, 'Telefon ve bilgisayarını eşitlemek için gizli bir GitHub deposu kullanılır. Veriler cihazından şifrelenmiş çıkar; parolayı kaybedersen depodaki veri açılamaz.'),
    form([{ n: 'repo', l: 'Gizli depo', req: true, ph: 'kullanici/ajanda-veri' }, { n: 'token', l: 'GitHub erişim anahtarı', type: 'password', req: true, hint: 'Yalnızca bu depo, yalnızca Contents: Read and write izni' }, { n: 'pass', l: 'Şifreleme parolası', type: 'password', req: true, hint: 'En az 12 karakter. Her cihazda aynı parola.' }], {}, v => {
      if (!/^[\w.-]+\/[\w.-]+$/.test(v.repo)) return 'Depo kullanici/depo biçiminde olmalı.'; if (v.pass.length < 12) return 'Parola en az 12 karakter olmalı.';
      const b = $('#main .syncf .pri'); b.disabled = true; b.textContent = 'Bağlanıyor…';
      connect(v.repo, v.token, v.pass).then(() => { refresh(); toast('Eşitleme açıldı'); }, e => { b.disabled = false; b.textContent = 'Bağlan'; $('#main .syncf .err').textContent = e.message || 'Bağlanılamadı'; });
    })];
  const box = h('section', { class: 'card syncf' }, h('h2', {}, 'Eşitleme'), syncBox); if (!on) box.querySelector('.pri').textContent = 'Bağlan';
  const hin = h('input', { 'data-k': 'hn', 'aria-label': 'Yeni alışkanlık', placeholder: 'Yeni alışkanlık' });
  const rem = h('input', { type: 'time', value: '21:30', 'aria-label': 'Hatırlatma saati' });
  return [h('h1', {}, 'Ayarlar'), h('div', { class: 'cols' }, h('div', {}, box,
    card('Yedek', h('p', { class: 'muted' }, 'Yedek dosyası şifresizdir, güvenli bir yerde sakla.'), h('div', { class: 'acts' }, btn('Yedek indir', () => download(`ajanda-yedek-${today()}.json`, JSON.stringify({ app: 'ajanda-2027', records: merge([...db.values()]) }), 'application/json')), h('label', { class: 'btn' }, 'Yedekten yükle', h('input', { type: 'file', class: 'sr', accept: '.json,application/json', onchange: async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'ajanda-2027' || !Array.isArray(j.records) || !j.records.every(validRecord)) throw 0; toast(`${await absorb(j.records)} kayıt yüklendi`); sync(); } catch { toast('Bu geçerli bir ajanda yedeği değil'); } } })))),
    card('Günlük hatırlatma', h('p', { class: 'muted' }, 'Telefonunun takvimine her güne bir hatırlatma ekler. İndirdiğin dosyayı açıp takvime ekle.'), h('div', { class: 'inline' }, rem, btn('Takvim dosyası', () => rem.value && download('ajanda-hatirlatma.ics', ics(rem.value, today()), 'text/calendar')))),
    card('Görünüm', h('div', { class: 'chips' }, [['dark', 'Koyu'], ['light', 'Açık']].map(([k, l]) => btn(l, () => { localStorage.setItem('tema', k); document.documentElement.dataset.theme = k; refresh(); }, 'chip', { 'aria-pressed': String(document.documentElement.dataset.theme === k) }))))),
  h('div', {}, card('Hedefler', form([{ n: 'day', l: 'Çalışma (saat/gün)', type: 'number', req: true, min: 0.25, max: 16, half: true }, { n: 'km', l: 'Hareket (km/hafta)', type: 'number', req: true, min: 1, max: 500, half: true }, { n: 'sleep', l: 'Uyku (saat/gece)', type: 'number', req: true, min: 5, max: 12, half: true }, { n: 'budget', l: 'Bütçe (₺/ay)', type: 'number', min: 0, max: 1e8, half: true }], { day: G.day / 60, km: G.km, sleep: G.sleep / 60, budget: G.budget ? G.budget / 100 : '' }, v => { saveSet({ goals: { day: v.day * 60, km: v.km, sleep: v.sleep * 60, budget: Math.round((v.budget || 0) * 100) } }); toast('Hedefler kaydedildi'); })),
    card('Alışkanlıklar', s.habits.map(b => h('div', { class: 'ck' }, h('span', { class: 'grow' }, b.name), btn('✕', () => { saveSet({ habits: s.habits.filter(x => x !== b) }); toast('Alışkanlık kaldırıldı', 'Geri al', () => saveSet({ habits: s.habits })); }, 'ib sm', { 'aria-label': b.name + ': kaldır' }))), h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); if (hin.value.trim()) saveSet({ habits: [...s.habits, { id: uid(), name: hin.value.trim() }] }); } }, hin, h('button', { class: 'btn' }, 'Ekle'))),
    card('Günün sözleri', form([{ n: 'q', l: 'Kendi sözlerin', type: 'textarea', hint: 'Her satıra bir söz, istersen “söz | kişi” biçiminde. Boş bırakırsan ünlü kişilerin kaynaklı sözleri gösterilir.' }], { q: s.quotes.join('\n') }, v => { saveSet({ quotes: v.q.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 400) }); toast('Sözler kaydedildi'); })),
    card('Görünen bölümler', sec.map(([k, l]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: visible(k), 'data-k': 'h' + k, onchange: e => { const f = ['bounty', 'basvuru'].includes(k) ? 'show' : 'hidden', add = f === 'show' ? e.target.checked : !e.target.checked; saveSet({ [f]: add ? [...s[f], k] : s[f].filter(x => x !== k) }); } }), l)), h('p', { class: 'muted' }, 'Gizlemek kayıtları silmez.'))))];
}
