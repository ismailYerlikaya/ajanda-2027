import { init, sync, uid, get, status } from './store.js';
import { isDate, weekStart } from './lib.js';
import { $, h, toast, closeSheet } from './ui.js';
import { today, quick } from './forms.js';
import { dayView, calView, workView, notesView, noteView } from './views.js';
import { lifeView, settingsView } from './life.js';
import { tick } from './timer.js';
const I = { gun: 'M4 12l5 5L20 6', takvim: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', calis: 'M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 10v4l2.500 2M9.500 2.500h5', not: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', yasam: 'M3 12h4l3-7 4 14 3-7h4' };
$('#nav').append(...[['gun', 'Bugün'], ['calis', 'Çalış'], ['not', 'Notlar'], ['takvim', 'Takvim'], ['yasam', 'Yaşam']].map(([k, l]) => h('a', { href: '#/' + k, 'data-n': k }, h('svg:svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('svg:path', { d: I[k] })), l)));
const main = $('#main');
let shown = '', day = today(), pending = false;
const parts = () => location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return ''; } });
function view([a, b, c]) {
  switch (a) {
    case 'takvim': return calView(['hafta', 'tarihler'].includes(b) ? b : 'yil', b === 'hafta' ? (isDate(c || '') ? weekStart(c) : null) : c);
    case 'calis': return workView(['raporlar', 'takip', 'bounty', 'basvuru'].includes(b) ? b : 'sayac');
    case 'not': return b === 'ac' ? noteView(c) : notesView();
    case 'yasam': return lifeView(b, b === 'kalori' ? (isDate(c || '') ? c : null) : c);
    case 'ayarlar': return settingsView();
    default: return dayView(isDate(b || '') ? b : today());
  }
}
const flush = () => { for (const e of main.querySelectorAll('textarea, input')) if (e._flush) { e._flush(); if (e.classList.contains('ntitle')) break; } };
function render() {
  pending = false;
  const p = parts(), same = shown === location.hash, y = scrollY, k = main.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  let els;
  if (p[0] === 'not' && p[1] === 'yeni') { // yeni not: adres kalıcı kimliğe çevrilir ki yenilemede kaybolmasın
    const id = uid(); history.replaceState(null, '', '#/not/ac/' + id); els = noteView(id, true);
  } else els = view(p);
  main.replaceChildren(...els.flat(3).filter(Boolean));
  if (!main.querySelector('h1')) main.prepend(h('h1', { class: 'sr' }, { takvim: 'Takvim', calis: 'Çalış', not: 'Notlar', yasam: 'Yaşam' }[p[0]] || 'Ajanda'));
  shown = location.hash;
  for (const a of document.querySelectorAll('#nav a')) a.toggleAttribute('data-on', a.dataset.n === (p[0] || 'gun')), a.dataset.n === (p[0] || 'gun') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('#fab').hidden = p[0] === 'ayarlar' || (p[0] === 'not' && /^(ac|yeni)/.test(p[1] || ''));
  main.classList.toggle('enter', !same);
  if (same) { scrollTo(0, y); if (k) main.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  else { scrollTo(0, 0); if (els.length && p[0] === 'takvim' && innerWidth < 720) main.querySelector('.now')?.closest('.month').scrollIntoView({ block: 'center' }); if (p[1] === 'yeni') main.querySelector('.ntext')?.focus(); }
  tick();
}
const editing = () => main.contains(document.activeElement) && /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && document.activeElement.value !== '';
// Başka cihazdan gelen değişiklik, yazarken ekranı yenilemesin. Açık not hiç yenilenmez.
const remote = () => { if (editing() || $('.ntext')) pending = true; else render(); };
const badge = s => { const b = $('#sync'); b.dataset.s = s.state; b.textContent = s.text; if (parts()[0] === 'ayarlar' && !editing() && ['ok', 'error', 'idle'].includes(s.state)) render(); };
setInterval(() => { tick(); if (day !== today()) { day = today(); remote(); } }, 1000);
window.addEventListener('ajanda', () => { if (!$('.ntext')) { flush(); render(); } });
window.addEventListener('ajanda-arka', () => remote());
window.addEventListener('hashchange', () => { flush(); if ($('#sheet').open) closeSheet(); render(); });
main.addEventListener('focusout', () => setTimeout(() => { if (pending && !editing() && !$('.ntext')) render(); }, 200));
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (!editing() && !$('.ntext')) render(); sync(); });
setInterval(() => { if (!document.hidden && $('.wcard') && !editing()) render(); }, 3e5); // hava ekranda açıkken de tazelensin
window.addEventListener('pagehide', flush);
window.addEventListener('online', () => sync());
$('#sync').addEventListener('click', () => { status.state === 'off' || status.state === 'error' ? location.hash = '#/ayarlar' : sync(); });
$('#fab').addEventListener('click', () => { flush(); const p = parts(); quick(p[0] === 'gun' && isDate(p[1] || '') ? p[1] : today()); });
$('#sheet').addEventListener('close', () => document.body.append($('#toast')));
$('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget && !e.currentTarget.querySelector('form')) closeSheet(); });
try { await init(remote, badge); badge(status); render(); } catch (e) { console.error(e); main.replaceChildren(h('p', { class: 'empty' }, 'Ajanda açılamadı. Gizli sekmede değil, normal pencerede açmayı dene.')); }
if ('serviceWorker' in navigator) {
  const r = await navigator.serviceWorker.register('sw.js').catch(() => null), had = !!navigator.serviceWorker.controller; let re = false;
  const offer = w => w && had && toast('Yeni sürüm hazır', 'Yenile', () => { flush(); w.postMessage('skip'); });
  if (r) { offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => w.state === 'installed' && offer(w)); }); }
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !re) { re = true; location.reload(); } });
}
