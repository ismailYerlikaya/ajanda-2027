// Pomodoro ve kronometre. Durum localStorage'da durur: sekme kapansa da süre doğru kalır.
import { put, all, uid } from './store.js';
import { elapsed, capAt, splitByDay, hms, sum, dur, iso } from './lib.js';
import { h, btn, toast, sheet, closeSheet, form } from './ui.js';
import { settings, today, saveSet, edit } from './forms.js';
const KEY = 'sayac2', refresh = () => window.dispatchEvent(new Event('ajanda'));
const background = () => window.dispatchEvent(new Event('ajanda-arka'));
const fresh = p => ({ id: uid(), mode: 'pomo', phase: 'work', round: 1, segs: [], label: '', ...p });
export const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Array.isArray(s.segs) ? s : fresh(); } catch { return fresh(); } };
const store = s => { localStorage.setItem(KEY, JSON.stringify(s)); return s; };
const running = s => s.segs.length > 0 && s.segs.at(-1)[1] == null;
const lenOf = s => { const p = settings().pomo; return 6e4 * (s.phase === 'work' ? p.work : s.phase === 'long' ? p.long : p.rest); };
export const todayMs = () => { const s = load(), d = today(), now = Date.now(); return sum(all('study').filter(r => r.date === d), r => r.min) * 6e4 + (s.phase === 'work' && s.segs.length ? splitByDay(s.segs.map(([a, b]) => [a, b ?? now]))[d] || 0 : 0); };

let audio;
function beep() { try { [0, .22, .44].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t; o.frequency.value = [660, 880, 1175][i]; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.25, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .2); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .22); }); } catch { /* ses izni yoksa sessiz kal */ } }
async function notify(text) { if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return; (await navigator.serviceWorker?.getRegistration())?.showNotification('Ajanda', { body: text, icon: 'icons/192.png', tag: 'sayac' }); }
function record(s, segs) { // kimlik oturuma bağlı: iki sekme aynı anda kaydetse de tek kayıt olur
  let last; if (elapsed(segs, 0) < 3e4) return null;
  for (const [date, ms] of Object.entries(splitByDay(segs))) if (ms >= 1000) last = { id: `s:${s.id}:${date}`, t: 'study', date, title: s.label.trim(), min: Math.round(ms / 600) / 100 }, put(last);
  return last;
}
function start() { const s = load(); try { audio ??= new AudioContext(); audio.resume(); } catch { /* ses yok */ } if (!running(s)) s.segs.push([Date.now(), null]); store(s); refresh(); }
function pause() { const s = load(); if (running(s)) s.segs.at(-1)[1] = Date.now(); store(s); refresh(); }
function finish() {
  const s = load(), now = Date.now(), segs = s.segs.map(([a, b]) => [a, b ?? now]);
  if (s.phase === 'work') { const r = record(s, segs); r ? toast(`${dur(r.min)} kaydedildi`, 'Düzenle', () => edit('study', r)) : toast('30 saniyeden kısa, kaydedilmedi'); }
  store(fresh({ mode: s.mode, label: s.label, round: s.round })); refresh();
}
export function check() { // pomodoro süresi doldu mu?
  const s = load(); if (s.mode !== 'pomo' || !s.segs.length) return;
  const c = capAt(s.segs, lenOf(s), Date.now()); if (!c) return;
  const late = Date.now() - c.end > 6e4;
  if (s.phase === 'work') { record(s, c.segs); const long = s.round % 4 === 0; store(fresh({ mode: 'pomo', label: s.label, round: s.round, phase: long ? 'long' : 'rest', segs: late ? [] : [[c.end, null]] })); say(`${dur(lenOf(s) / 6e4)} tamamlandı. Mola zamanı.`); }
  else { store(fresh({ mode: 'pomo', label: s.label, round: s.round % 4 + 1 })); say('Mola bitti. Hazırsan başla.'); }
  background();
}
function say(t) { beep(); toast(t); notify(t); }

const C = 100, T = Array.from({ length: 60 }, (_, i) => i);
export function timerCard() {
  const s = load(), on = running(s), active = s.segs.length > 0, p = settings().pomo, work = s.phase === 'work';
  const mode = m => btn(m === 'pomo' ? 'Pomodoro' : 'Kronometre', () => { store(fresh({ mode: m, label: load().label })); refresh(); }, '', { 'aria-pressed': String(s.mode === m), disabled: active, 'data-k': 'tm' + m });
  const label = h('input', { class: 'what', value: s.label, 'data-k': 'tl', maxlength: 120, 'aria-label': 'Ne çalışıyorsun?', placeholder: 'Ne çalışıyorsun?', oninput: e => { const x = load(); x.label = e.target.value; store(x); } });
  const ask = 'Notification' in window && Notification.permission === 'default' && s.mode === 'pomo' && btn('Bitince bildir', async () => { await Notification.requestPermission(); refresh(); }, 'link');
  const el = h('section', { class: 'dialcard' + (on ? ' on' : '') + (work ? '' : ' rest'), 'aria-label': 'Çalışma sayacı' },
    h('div', { class: 'modes', role: 'group', 'aria-label': 'Sayaç türü' }, mode('pomo'), mode('serbest')),
    h('div', { class: 'dial' }, h('svg:svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' },
      T.map(i => h('svg:line', { x1: C, x2: C, y1: i % 5 ? 9 : 5, y2: i % 5 ? 17 : 20, class: i % 5 ? 'tk' : 'tk big', transform: `rotate(${i * 6} 100 100)` })),
      h('svg:g', { class: 'hand' }, h('svg:path', { d: 'M100 2 L103.500 24 L100 31 L96.500 24Z' }))),
      h('div', { class: 'face' }, h('span', { class: 'ph' }, s.mode === 'pomo' ? (work ? `${s.round}. tur` : s.phase === 'long' ? 'Uzun mola' : 'Mola') : 'Kronometre'), h('output', { class: 'time', 'aria-live': 'off' }), h('span', { class: 'tot' }, 'Bugün ', h('b')))),
    work && label,
    h('div', { class: 'ctl' }, on ? btn('Duraklat', pause, 'btn pri big', { 'data-k': 'go' }) : btn(active ? 'Devam et' : work ? 'Başlat' : 'Molayı başlat', start, 'btn pri big', { 'data-k': 'go' }), (active || !work) && btn(work ? 'Bitir' : 'Molayı geç', () => { if (!work) { store(fresh({ mode: 'pomo', label: s.label, round: s.round % 4 + 1 })); refresh(); } else finish(); }, 'btn big', { 'data-k': 'end' })),
    h('div', { class: 'under' }, s.mode === 'pomo' && btn(`${p.work} dk çalış, ${p.rest} dk mola`, lengths, 'link', { disabled: active }), btn('Elle süre ekle', () => edit('study'), 'link'), ask));
  paint(el); return el;
}
function lengths() { const p = settings().pomo; sheet('Pomodoro süreleri', form([{ n: 'work', l: 'Çalışma (dk)', type: 'number', req: true, min: 1, max: 180, half: true }, { n: 'rest', l: 'Mola (dk)', type: 'number', req: true, min: 1, max: 60, half: true }, { n: 'long', l: '4 turda bir uzun mola (dk)', type: 'number', req: true, min: 1, max: 120 }], p, v => { saveSet({ pomo: v }); closeSheet(); })); }
let turn = 0;
function paint(el) {
  const s = load(), ms = elapsed(s.segs, Date.now()), len = lenOf(s), pomo = s.mode === 'pomo', left = Math.max(0, len - ms), sec = Math.floor(ms / 1000);
  el.querySelector('.time').textContent = pomo ? hms(Math.ceil(left / 1000) * 1000) : hms(ms);
  el.querySelector('.tot b').textContent = hms(todayMs());
  const lit = pomo ? Math.ceil(left / len * 60) : sec % 60;
  el.querySelectorAll('.tk').forEach((t, i) => t.classList.toggle('lit', i < lit));
  turn = sec * 6; el.querySelector('.hand').style.setProperty('--r', turn + 'deg');
}
export function tick() { check(); for (const e of document.querySelectorAll('.dialcard')) paint(e); const s = load(), on = running(s); document.title = on ? `${s.mode === 'pomo' ? hms(Math.max(0, lenOf(s) - elapsed(s.segs, Date.now()))) : hms(elapsed(s.segs, Date.now()))} · ${s.phase === 'work' ? s.label || 'Çalışma' : 'Mola'}` : 'Ajanda 2027'; }
window.addEventListener('storage', e => e.key === KEY && background());
