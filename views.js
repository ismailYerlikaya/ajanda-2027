import { put, remove, get, all, uid } from './store.js';
import { addDays, weekStart, parse, dur, sum, norm, md, occurs, nextDate, streak, sleepLen, safeUrl } from './lib.js';
import { h, btn, card, head, empty, stats, stat, row, meter, bars, toast } from './ui.js';
import { today, settings, visible, studyName, edit, until, sleepText, SEV, money } from './forms.js';
import { weatherCard } from './life.js';
import { timerCard } from './timer.js';
import { quote } from './quotes.js';
const go = p => { location.hash = p; };
const refresh = () => window.dispatchEvent(new Event('ajanda'));
export const longDate = d => parse(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
export const shortDate = d => parse(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: d.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
export const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.u - a.u);
export const seg = (items, cur, base) => h('div', { class: 'seg' }, items.filter(Boolean).map(([k, l]) => h('a', { href: `#/${base}/${k}`, 'aria-current': k === cur ? 'page' : null }, l)));
const check = (on, label, fn, sub, more) => h('div', { class: 'ck' + (on ? ' on' : '') }, h('label', {}, h('input', { type: 'checkbox', checked: on, 'data-k': 'c' + label, onchange: fn }), h('span', {}, label, sub && h('small', {}, sub))), more);
const pen = (fn, l) => btn('⋯', fn, 'ib sm', { 'aria-label': `${l}: düzenle` });

/* Bugün -------------------------------------------------------------- */
export function dayView(d) {
  const s = settings(), t = today(), isToday = d === t, rec = get('day:' + d), on = k => all(k).filter(r => r.date === d);
  const tasks = all('task').filter(r => r.rule ? occurs(r, d) : r.date === d || (isToday && r.date < d && !r.done));
  const doneKey = r => 'rdone:' + d + ':' + r.id, isDone = r => r.rule ? !!get(doneKey(r))?.on : !!r.done;
  const toggle = r => { r.rule ? put({ id: doneKey(r), t: 'rdone', date: d, on: !isDone(r) }) : put({ ...r, done: r.done ? '' : d }); refresh(); };
  const study = sum(on('study'), r => r.min), sl = get('sleep:' + d), ev = all('event').filter(e => nextDate(e, d) === d);
  const soon = all('event').map(e => ({ e, at: nextDate(e, d) })).filter(x => x.at > d && x.at <= addDays(d, 14)).sort((a, b) => (a.at < b.at ? -1 : 1)).slice(0, 4);
  const jobs = all('job').filter(j => j.interview && j.interview >= d && j.interview <= addDays(d, 14));
  const quickTask = h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); const i = e.target.elements.x, v = i.value.trim(); if (!v) return; i.value = ''; put({ id: uid(), t: 'task', text: v, date: d }); refresh(); } }, h('input', { name: 'x', 'data-k': 'qt', 'aria-label': 'Yeni görev', placeholder: 'Görev ekle ve Enter’a bas', autocomplete: 'off' }), h('button', { class: 'btn' }, 'Ekle'));
  let tm; const area = h('textarea', { rows: 4, 'data-k': 'dn', 'aria-label': 'Günlük not', placeholder: 'Bugün nasıl geçti?', value: rec?.text || '', oninput: () => { clearTimeout(tm); tm = setTimeout(save, 500); }, onblur: () => save() });
  const save = () => { clearTimeout(tm); if (area.value !== (get('day:' + d)?.text || '')) put({ ...get('day:' + d), id: 'day:' + d, t: 'day', date: d, text: area.value }); };
  area._flush = save;
  const mood = m => { put({ ...get('day:' + d), id: 'day:' + d, t: 'day', date: d, text: area.value, mood: get('day:' + d)?.mood === m ? 0 : m }); refresh(); };
  const [num_, month, , wd] = longDate(d).split(' '), coming = [...ev.map(e => row(() => edit('event', e), 'bugün', e.name, e.kind)), ...[...soon.map(x => ({ at: x.at, el: row(() => edit('event', x.e), until(x.at, d), x.e.name, `${x.e.kind} · ${shortDate(x.at)}`) })), ...jobs.map(x => ({ at: x.interview, el: row(() => edit('job', x), until(x.interview, d), 'Mülakat: ' + x.company, shortDate(x.interview)) }))].sort((a, b) => (a.at < b.at ? -1 : 1)).map(x => x.el)], log = dayLog(d);
  return [
    h('header', { class: 'hero' }, h('a', { class: 'ib', href: '#/gun/' + addDays(d, -1), 'aria-label': 'Önceki gün' }, '‹'),
      h('h1', { class: 'date' }, h('span', { class: 'dn' }, num_), h('span', { class: 'dm' }, h('b', {}, month), ' ', h('span', {}, isToday ? `Bugün, ${wd}` : wd))),
      h('a', { class: 'ib', href: '#/gun/' + addDays(d, 1), 'aria-label': 'Sonraki gün' }, '›'),
      isToday ? saying(quote(d, s.quotes)) : h('a', { class: 'link', href: '#/gun' }, 'Bugüne dön')),
    h('div', { class: 'cols' }, h('div', {},
      isToday ? timerCard() : h('section', { class: 'card' }, head('Çalışma', btn('Süre ekle', () => edit('study', null, { date: d }))), h('p', { class: 'bigv' }, study ? dur(study) : 'Kayıt yok')),
      isToday && visible('hava') && weatherCard()),
    h('div', {},
      card('Görevler', tasks.length ? h('div', { class: 'tasks' }, tasks.sort((a, b) => isDone(a) - isDone(b) || a.u - b.u).map(r => check(isDone(r), r.text, () => toggle(r), r.rule ? '↻ ' + (r.rule === 'ay' ? 'her ay' : r.rule === 'gün' ? 'her gün' : r.rule === 'hafta' ? 'her hafta' : r.rule) : r.date < d ? 'gecikti · ' + shortDate(r.date) : '', pen(() => edit('task', r), r.text)))) : null, quickTask),
      coming.length ? card('Yaklaşanlar', coming) : null,
      s.habits.length ? card('Alışkanlıklar', h('div', { class: 'habits' }, s.habits.map(b => { const id = x => `hab:${x}:${b.id}`, yes = !!get(id(d))?.on, n = streak(x => !!get(id(x))?.on, d); return btn([h('span', {}, b.name), h('small', {}, n > 1 ? `${n} gün seri` : yes ? 'tamam' : 'yapılmadı')], () => { put({ id: id(d), t: 'hab', date: d, hid: b.id, on: !get(id(d))?.on }); refresh(); }, 'habit', { 'aria-pressed': String(yes), 'data-k': 'hb' + b.id }); }))) : null,
      card('Günün notu', area, h('div', { class: 'mood', role: 'group', 'aria-label': 'Günün nasıldı?' }, ['Kötü', 'Eh', 'İyi', 'Harika'].map((l, i) => btn(l, () => mood(i + 1), 'chip', { 'aria-pressed': String(rec?.mood === i + 1), 'data-k': 'm' + i })))),
      log.length ? card('Günün kayıtları', log) : null)),
  ];
}
const saying = q => h('figure', { class: 'quote' }, h('blockquote', {}, q.text), q.who && h('figcaption', {}, h('b', {}, q.who), q.src && ', ' + q.src));
function dayLog(d) {
  const f = { study: r => [dur(r.min), studyName(r), r.note], report: r => ['Rapor', r.title, r.read ? 'okundu' : 'okunacak'], move: r => [r.km ? r.km.toLocaleString('tr-TR') + ' km' : dur(r.min), r.kind, dur(r.min)], sleep: r => ['Uyku', sleepText(r), `kalite ${r.q}/5`], meal: r => [Math.round(r.kcal) + ' kcal', r.name, r.slot], money: r => [money(r.amount), r.cat.slice(1), r.note], bounty: r => [r.sev, `${r.program}: ${r.title}`, r.status], job: r => ['Başvuru', r.company, r.status] };
  const out = Object.keys(f).flatMap(t => all(t).filter(r => (t === 'report' && r.done || r.date) === d).map(r => row(() => edit(t, r), ...f[t](r))));
  return out;
}

/* Takvim ------------------------------------------------------------- */
export function calView(tab, arg) {
  const T = seg([['yil', 'Yıl'], ['hafta', 'Hafta'], ['tarihler', 'Önemli tarihler']], tab, 'takvim');
  if (tab === 'hafta') return [T, ...week(arg || weekStart(today()))];
  if (tab === 'tarihler') {
    const t = today(), L = all('event').map(e => ({ e, at: nextDate(e, t) })).sort((a, b) => (a.at < b.at ? -1 : 1)), r = x => row(() => edit('event', x.e), until(x.at, t), x.e.name, `${x.e.kind} · ${longDate(x.at)}`), past = L.filter(x => x.at < t).reverse();
    return [T, h('section', { class: 'card' }, head('Geri sayım', btn('Ekle', () => edit('event'), 'btn')), L.some(x => x.at >= t) ? L.filter(x => x.at >= t).map(r) : empty('Sınav, teslim ya da doğum günü ekle; kaç gün kaldığını burada gör.')), past.length ? card('Geçmiş', past.map(r)) : null];
  }
  const y = /^\d{4}$/.test(arg) ? +arg : Math.max(2027, +today().slice(0, 4)), seen = new Map(), add = (d, k) => { if (d?.startsWith(y)) { if (!seen.has(d)) seen.set(d, new Set()); seen.get(d).add(k); } };
  for (const k of ['study', 'move', 'sleep', 'meal', 'money']) for (const r of all(k)) add(r.date, k);
  for (const r of all('day')) if (r.text || r.mood) add(r.date, 'day');
  for (const k of ['hab', 'rdone']) for (const r of all(k)) if (r.on) add(r.date, k);
  for (const r of all('task')) if (r.done) add(r.done, 'rdone');
  const ev = new Set(all('event').flatMap(e => e.yearly ? [nextDate(e, y + '-01-01')] : [e.date])), t = today();
  return [T, h('div', { class: 'dayhead' }, h('a', { class: 'ib', href: `#/takvim/yil/${y - 1}`, 'aria-label': 'Önceki yıl' }, '‹'), h('div', {}, h('h1', {}, y), h('p', { class: 'muted' }, `${seen.size} dolu gün`)), h('a', { class: 'ib', href: `#/takvim/yil/${y + 1}`, 'aria-label': 'Sonraki yıl' }, '›')),
    h('div', { class: 'year' }, Array.from({ length: 12 }, (_, m) => {
      const first = `${y}-${String(m + 1).padStart(2, '0')}-01`, n = new Date(y, m + 1, 0).getDate(), off = (parse(first).getDay() + 6) % 7;
      return h('section', { class: 'month' }, h('h2', {}, parse(first).toLocaleDateString('tr-TR', { month: 'long' })), h('div', { class: 'grid' }, ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'].map(x => h('i', { 'aria-hidden': 'true' }, x)), Array.from({ length: n }, (_, i) => {
        const d = addDays(first, i), c = seen.get(d)?.size || 0;
        return h('a', { href: '#/gun/' + d, 'data-l': c ? Math.min(4, Math.ceil(c / 1.5)) : 0, class: (d === t ? 'now ' : '') + (ev.has(d) ? 'ev' : ''), 'aria-label': `${longDate(d)}, ${c} alan dolu${ev.has(d) ? ', önemli tarih' : ''}`, vars: i ? null : { 'grid-column-start': off + 1 } }, i + 1);
      })));
    })), h('p', { class: 'muted legend' }, 'Az ', [0, 1, 2, 3, 4].map(l => h('i', { 'data-l': l })), ' Çok · alttaki nokta: önemli tarih')];
}
function week(w) {
  const s = settings(), end = addDays(w, 6), inW = r => r.date >= w && r.date <= end, get_ = k => all(k).filter(inW), sl = get_('sleep'), st = sum(get_('study'), r => r.min), km = sum(get_('move'), r => r.km), id = 'week:' + w, rec = get(id) || { goals: [] }, prev = get('week:' + addDays(w, -7));
  const upd = p => put({ ...(get(id) || { goals: [] }), ...p, id, t: 'week', date: w });
  const goal = i => { const g = rec.goals[i] || { text: '' }, set = p => { const G = [0, 1, 2].map(j => ({ text: '', done: false, ...((get(id)?.goals || [])[j]) })); G[i] = { ...G[i], ...p }; upd({ goals: G }); };
    return h('div', { class: 'goalrow' }, h('input', { type: 'checkbox', checked: !!g.done, 'aria-label': `${i + 1}. hedef tamam`, onchange: e => set({ done: e.target.checked }) }), h('input', { type: 'text', value: g.text, 'data-k': 'g' + i, 'aria-label': `${i + 1}. hedef`, placeholder: `${i + 1}. hedef`, onchange: e => set({ text: e.target.value.trim() }) })); };
  return [h('div', { class: 'dayhead' }, h('a', { class: 'ib', href: `#/takvim/hafta/${addDays(w, -7)}`, 'aria-label': 'Önceki hafta' }, '‹'), h('div', {}, h('h1', {}, 'Haftam'), h('p', { class: 'muted' }, `${shortDate(w)} – ${shortDate(end)}`)), h('a', { class: 'ib', href: `#/takvim/hafta/${addDays(w, 7)}`, 'aria-label': 'Sonraki hafta' }, '›')),
    stats(stat(dur(st), 'çalışma'), stat(km.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' km', 'hareket'), stat(sl.length ? dur(sum(sl, r => sleepLen(r.bed, r.wake)) / sl.length) : '–', 'ort. uyku'), stat(money(sum(get_('money').filter(r => r.cat[0] === '-'), r => r.amount)), 'harcama')),
    h('div', { class: 'cols' }, card('Haftanın 3 hedefi', [0, 1, 2].map(goal), prev?.goals?.some(g => g.text && !g.done) ? h('p', { class: 'muted' }, 'Geçen haftadan kalan: ' + prev.goals.filter(g => g.text && !g.done).map(g => g.text).join(', ')) : null),
      card('Değerlendirme', h('textarea', { rows: 5, 'data-k': 'wr', 'aria-label': 'Haftalık değerlendirme', placeholder: 'Ne iyi gitti? Neyi değiştireceksin?', value: rec.text || '', onchange: e => upd({ text: e.target.value }) })),
      card('Haftalık hedefler', h('p', {}, `Çalışma: ${dur(st)} / ${dur(s.goals.day * 7)}`), meter(st, s.goals.day * 7, 'Çalışma hedefi'), h('p', {}, `Hareket: ${km.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} / ${s.goals.km} km`), meter(km, s.goals.km, 'Hareket hedefi')))];
}

/* Çalış ---------------------------------------------------------------- */
let shownAll = false;
export function workView(tab) {
  const T = seg([['sayac', 'Sayaç'], ['raporlar', 'Raporlar'], ['takip', 'Takiplerim'], visible('bounty') && ['bounty', 'Bug bounty'], visible('basvuru') && ['basvuru', 'Başvurular']], tab, 'calis');
  if (tab === 'raporlar') return [T, ...reports()];
  if (tab === 'takip') {
    const L = all('track').sort((a, b) => (a.name < b.name ? -1 : 1)), step = (r, k) => { put({ ...get(r.id), n: Math.max(0, (get(r.id).n || 0) + k) }); refresh(); };
    return [T, h('section', { class: 'card' }, head('Takiplerim', btn('Yeni takip', () => edit('track'), 'btn pri')), L.length ? L.map(r => h('div', { class: 'lab' }, h('div', {}, btn(r.name, () => edit('track', r), 'plain', { 'aria-label': r.name + ': düzenle' }), r.goal ? meter(r.n, r.goal, r.name) : null), btn('−', () => step(r, -1), 'ib sm', { 'aria-label': r.name + ': bir azalt', 'data-k': 't-' + r.id, disabled: !r.n }), h('span', { class: 'count' }, r.goal ? `${r.n}/${r.goal}` : r.n), btn('+', () => step(r, 1), 'ib sm', { 'aria-label': r.name + ': bir artır', 'data-k': 't+' + r.id }))) : empty('Saymak istediğin her şeyi kendin ekle: çözdüğün lab, izlediğin ders, okuduğun sayfa.'))];
  }
  if (tab === 'bounty') {
    const L = all('bounty').sort(byDate), ok = L.filter(b => ['Kabul edildi', 'Ödendi'].includes(b.status)), paid = {}; for (const b of L) if (b.status === 'Ödendi' && b.reward) paid[b.cur] = (paid[b.cur] || 0) + b.reward;
    return [T, stats(stat(L.filter(b => b.status !== 'Taslak').length, 'gönderilen'), stat(ok.length, 'kabul'), stat(Object.entries(paid).map(([c, v]) => money(v, c)).join(' + ') || '–', 'ödenen')), h('section', { class: 'card' }, head('Raporlarım', btn('Ekle', () => edit('bounty'))), L.length ? L.map(b => row(() => edit('bounty', b), h('span', { class: 'sev s' + SEV.indexOf(b.sev) }, b.sev), `${b.program}: ${b.title}`, `${b.status} · ${shortDate(b.date)}`, b.reward ? money(b.reward, b.cur) : '')) : empty('Gönderdiğin raporları buradan izle.'))];
  }
  if (tab === 'basvuru') { const L = all('job').sort(byDate); return [T, h('section', { class: 'card' }, head('İş başvurularım', btn('Ekle', () => edit('job'))), L.length ? L.map(j => row(() => edit('job', j), shortDate(j.date), j.company + (j.role ? ' · ' + j.role : ''), j.interview ? 'Mülakat: ' + shortDate(j.interview) : j.note, j.status)) : empty('Başvurduğun şirketleri ve mülakat günlerini ekle.'))]; }
  const s = settings(), t = today(), L = all('study').sort(byDate), day = d => sum(L.filter(r => r.date === d), r => r.min), w = weekStart(t), wk = sum(L.filter(r => r.date >= w && r.date <= t), r => r.min), mo = sum(L.filter(r => r.date.startsWith(t.slice(0, 7))), r => r.min), has = new Set(L.map(r => r.date));
  const N = shownAll ? L : L.slice(0, 10);
  return [T, h('div', { class: 'cols' }, h('div', {}, timerCard()), h('div', {},
    stats(stat(dur(wk), 'bu hafta'), stat(dur(mo), 'bu ay'), stat(streak(d => has.has(d), t) + ' gün', 'seri')),
    h('section', { class: 'card' }, head('Son 7 gün', h('span', { class: 'muted' }, `Günlük hedef ${dur(s.goals.day)}`)), bars(Array.from({ length: 7 }, (_, i) => { const d = addDays(t, i - 6); return { l: parse(d).toLocaleDateString('tr-TR', { weekday: 'short' }), v: day(d) }; }), dur, s.goals.day)),
    h('section', { class: 'card' }, head('Çalışmalarım', btn('Elle ekle', () => edit('study'))), N.length ? N.map(r => row(() => edit('study', r), shortDate(r.date), studyName(r), r.note, dur(r.min))) : empty('Sayacı başlat ya da süreni elle ekle.'), L.length > N.length ? btn(`Hepsini göster (${L.length})`, () => { shownAll = true; refresh(); }, 'link') : null)))];
}
function reports() {
  const t = today(), L = all('report'), wait = L.filter(r => !r.read).sort((a, b) => a.u - b.u), done = L.filter(r => r.read).sort((a, b) => ((a.done || a.date) < (b.done || b.date) ? 1 : -1)), w = weekStart(t);
  const link = r => safeUrl(r.url) && h('a', { class: 'btn', href: safeUrl(r.url), target: '_blank', rel: 'noopener noreferrer', 'aria-label': r.title + ': raporu aç' }, 'Aç ↗');
  const add = h('form', { class: 'inline', onsubmit: e => { e.preventDefault(); const i = e.target.elements.x, v = i.value.trim(); if (!v) return; const u = safeUrl(v); let name = v; if (u) { const x = new URL(u); name = decodeURIComponent(x.pathname.split('/').filter(Boolean).pop() || '').replace(/[-_]+/g, ' ').slice(0, 90) || x.hostname; name = /^\d+$/.test(name) ? `${x.hostname} #${name}` : name; } i.value = ''; put({ id: uid(), t: 'report', date: t, title: name, url: u, learned: '', read: false, done: '' }); refresh(); } }, h('input', { name: 'x', 'data-k': 'rx', 'aria-label': 'Rapor adı ya da bağlantısı', placeholder: 'Rapor adı ya da bağlantısı', autocomplete: 'off' }), h('button', { class: 'btn pri' }, 'Ekle'));
  return [stats(stat(done.filter(r => r.done === t).length, 'bugün okunan'), stat(done.filter(r => (r.done || '') >= w).length, 'bu hafta'), stat(done.length, 'toplam')),
    h('div', { class: 'cols' }, h('section', { class: 'card' }, h('h2', {}, 'Okunacaklar'), add, wait.length ? wait.map(r => h('div', { class: 'rep' }, btn(r.title, () => edit('report', r), 'plain', { 'aria-label': r.title + ': düzenle' }), h('div', { class: 'acts' }, link(r), btn('Okudum', () => edit('report', { ...r, read: true }), 'btn')))) : empty('Okumak istediğin raporun bağlantısını yapıştır.')),
      h('section', { class: 'card' }, h('h2', {}, 'Okuduklarım'), done.length ? done.map(r => h('div', { class: 'rep' }, btn(r.title, () => edit('report', r), 'plain', { 'aria-label': r.title + ': düzenle' }), r.learned ? h('p', {}, r.learned) : null, h('div', { class: 'acts' }, h('small', { class: 'muted' }, shortDate(r.done || r.date)), link(r)))) : empty('Okuduğun raporlar ve çıkardığın dersler burada birikir.')))];
}

/* Notlar ------------------------------------------------------------- */
let q = '';
export function notesView() {
  const N = all('note'), list = h('div', { class: 'notes' });
  const show = () => { const k = norm(q).split(/\s+/).filter(Boolean), L = N.filter(n => k.every(x => norm(`${n.title} ${n.text}`).includes(x))).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.u - a.u);
    list.replaceChildren(...(L.length ? L.map(n => { const ls = n.text.split('\n'), clean = x => x.replace(/^- \[ \] /, '☐ ').replace(/^- \[[xX]\] /, '☑ ').replace(/^#+ |[`*]/g, ''); return h('a', { class: 'note' + (n.pin ? ' pin' : ''), href: '#/not/ac/' + n.id }, h('strong', {}, n.title || clean(ls[0]).slice(0, 90) || 'Boş not'), h('p', {}, (n.title ? ls : ls.slice(1)).map(clean).join('\n').trim().slice(0, 260)), h('small', {}, (n.pin ? 'Sabit · ' : '') + new Date(n.u).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }))); }) : [empty(q ? 'Eşleşen not yok.' : 'İlk notunu yukarıya yaz.')])); };
  const box = h('textarea', { rows: 3, 'data-k': 'nn', 'aria-label': 'Yeni not', placeholder: 'Aklındakini yaz…', value: draft.get(), oninput: e => { draft.set(e.target.value); } });
  const save = () => { const v = box.value.trim(); if (!v) return box.focus(); draft.set(''); put({ id: uid(), t: 'note', title: '', text: v, date: today() }); refresh(); toast('Not kaydedildi'); };
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save(); });
  show();
  return [h('h1', {}, 'Notlar'), h('section', { class: 'card compose' }, box, h('div', { class: 'acts' }, btn('Kaydet', save, 'btn pri'), h('a', { class: 'btn', href: '#/not/yeni' }, 'Tam ekran yaz'))),
    N.length > 3 || q ? h('input', { type: 'search', value: q, 'data-k': 'nq', 'aria-label': 'Notlarda ara', placeholder: 'Notlarda ara', oninput: e => { q = e.target.value; show(); } }) : null, list];
}
const draft = { get: () => localStorage.getItem('taslak') || '', set: v => (v ? localStorage.setItem('taslak', v) : localStorage.removeItem('taslak')) };
export function noteView(id, isNew) {
  let n = isNew ? { id, t: 'note', title: '', text: '', date: today() } : get(id);
  if (!n) return [empty('Bu not bulunamadı.'), h('a', { class: 'link', href: '#/not' }, 'Notlara dön')];
  const title = h('input', { class: 'ntitle', value: n.title, 'data-k': 'nt', 'aria-label': 'Başlık', placeholder: 'Başlık' }), text = h('textarea', { class: 'ntext', value: n.text, 'data-k': 'nx', 'aria-label': 'Not', placeholder: 'Yazmaya başla…' });
  let tm, saved = !isNew; const state = h('span', { class: 'muted' }, saved ? 'Kaydedildi' : '');
  const save = (p = {}) => { clearTimeout(tm); const cur = get(id); if (saved && !cur) return; const v = { ...n, ...cur, title: title.value.trim(), text: text.value, ...p }; if (!saved && !v.title && !v.text.trim()) return; if (saved && cur.title === v.title && cur.text === v.text && !Object.keys(p).length) return; n = v; saved = true; put(v); state.textContent = 'Kaydedildi'; };
  const later = () => { state.textContent = 'Yazılıyor…'; clearTimeout(tm); tm = setTimeout(save, 500); };
  for (const e of [title, text]) { e.addEventListener('input', later); e._flush = save; }
  const view = h('div', { class: 'prose ncard', hidden: true, onchange: e => { const i = e.target.dataset.line; if (i == null) return; const L = text.value.split('\n'); L[i] = L[i].replace(/\[[ xX]\]/, e.target.checked ? '[x]' : '[ ]'); text.value = L.join('\n'); save(); } });
  const eye = btn('Oku', () => mode(!text.hidden));
  const mode = p => { view.hidden = !p; text.hidden = p; if (p) view.innerHTML = md(text.value) || '<p>Boş not</p>'; eye.textContent = p ? 'Düzenle' : 'Oku'; };
  const pin = btn(n.pin ? 'Sabiti kaldır' : 'Sabitle', () => { save({ pin: !n.pin }); pin.textContent = n.pin ? 'Sabiti kaldır' : 'Sabitle'; });
  const list = btn('Yapılacak ekle', () => { mode(false); const a = text.selectionStart, pre = text.value.slice(0, a), s = (pre && !pre.endsWith('\n') ? '\n' : '') + '- [ ] '; text.setRangeText(s, a, text.selectionEnd, 'end'); text.focus(); later(); });
  text.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; const a = text.selectionStart, m = text.value.slice(text.value.lastIndexOf('\n', a - 1) + 1, a).match(/^- (\[[ xX]\] )?(.*)$/); if (!m) return; e.preventDefault(); if (!m[2].trim()) text.setRangeText('', a - m[0].length, a, 'end'); else text.setRangeText('\n- ' + (m[1] ? '[ ] ' : ''), a, a, 'end'); later(); });
  if (!isNew && /^- \[[ xX]\] /m.test(n.text)) mode(true);
  const back = '#/not';
  return [h('div', { class: 'nbar' }, h('a', { class: 'btn', href: back }, '‹ Notlar'), state), title, text, view, h('div', { class: 'acts' }, eye, list, pin, btn('Sil', () => { save(); const old = get(id); saved = true; remove(id); go(back); if (old) toast('Not silindi', 'Geri al', () => { put(old); refresh(); }); }, 'btn danger'))];
}
