import { num, pad } from './lib.js';
export const $ = (s, c = document) => c.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
export function h(tag, props, ...kids) {
  const el = tag.startsWith('svg:') ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'html') el.innerHTML = v; // yalnızca lib.md() çıktısı
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '').map(x => x instanceof Node ? x : String(x)));
  return el;
}
export const btn = (label, onclick, cls = 'btn', extra = {}) => h('button', { type: 'button', class: cls, onclick, ...extra }, label);
export const card = (title, ...kids) => h('section', { class: 'card' }, title && h('h2', {}, title), ...kids);
export const head = (title, action) => h('div', { class: 'ch' }, h('h2', {}, title), action);
export const empty = t => h('p', { class: 'empty' }, t);
export const stat = (v, l) => h('div', { class: 'stat' }, h('b', {}, v), h('span', {}, l));
export const stats = (...x) => h('div', { class: 'stats' }, x);
export const row = (onclick, side, title, sub, end) => h('button', { type: 'button', class: 'row', onclick }, side && h('span', { class: 'side' }, side), h('span', { class: 'mid' }, h('strong', {}, title), sub && h('small', {}, sub)), end && h('span', { class: 'end' }, end));
export const meter = (v, max, label) => { const p = max > 0 ? Math.min(100, Math.round(v / max * 100)) : 0; return h('div', { class: 'meter', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p, vars: { '--p': p + '%' } }, h('i')); };
export function bars(items, fmt, goal) {
  const max = Math.max(goal || 0, ...items.map(i => i.v), 1);
  return h('div', { class: 'bars', role: 'img', 'aria-label': items.map(i => `${i.l}: ${fmt(i.v)}`).join(', '), vars: { '--g': goal ? goal / max : -1 } }, goal ? h('i', { class: 'goal' }) : null,
    items.map(i => h('div', { class: 'bar' + (goal && i.v >= goal ? ' hit' : ''), title: `${i.l}: ${fmt(i.v)}`, vars: { '--v': i.v / max } }, h('i'), h('span', {}, i.l))));
}
export function route(path) {
  if (!path?.length) return null;
  const lat0 = Math.cos(path[0][0] * Math.PI / 180), P = path.map(([a, o]) => [o * lat0, -a]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, H = Math.max(...ys) - y0, s = Math.max(w, H) || 1;
  const pts = P.map(([x, y]) => `${(4 + (x - x0 + (s - w) / 2) / s * 92).toFixed(1)},${(4 + (y - y0 + (s - H) / 2) / s * 92).toFixed(1)}`).join(' ');
  return h('svg:svg', { viewBox: '0 0 100 100', class: 'route', role: 'img', 'aria-label': 'Rota çizimi' }, h('svg:polyline', { points: pts }));
}
let tt;
export function toast(text, action, fn) {
  const t = $('#toast'); clearTimeout(tt);
  // Açık bir pencere varken bildirim onun içinde görünmeli.
  const d = $('#sheet'); (d.open ? d : document.body).append(t);
  t.replaceChildren(text, ...(action ? [btn(action, () => { t.classList.remove('on'); fn(); }, 'link')] : []));
  t.classList.add('on'); tt = setTimeout(() => t.classList.remove('on'), action ? 6000 : 2600);
}
export function closeSheet() { const d = $('#sheet'); document.body.append($('#toast')); d.close(); }
export function sheet(title, ...body) {
  const d = $('#sheet');
  if (d.contains($('#toast'))) document.body.append($('#toast'));
  d.replaceChildren(h('div', { class: 'sh' }, h('h2', { id: 'sht' }, title), btn('✕', closeSheet, 'ib', { 'aria-label': 'Kapat' })), ...body.filter(Boolean));
  d.setAttribute('aria-labelledby', 'sht');
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
/* Alan: { n: ad, l: etiket, type, opts, req, min, max, ph, hint } */
export function form(fields, values, save, del) {
  const err = h('p', { class: 'err', role: 'alert' });
  const f = h('form', { novalidate: true, onsubmit: e => {
    e.preventDefault(); const out = {};
    for (const x of fields) {
      const el = f.elements[x.n]; let v = x.type === 'check' ? el.checked : el.value.trim(), bad = '';
      if (x.type === 'number') { v = num(v); if (Number.isNaN(v)) bad = 'sayı olmalı'; else if (v != null && ((x.min != null && v < x.min) || (x.max != null && v > x.max))) bad = `${x.min ?? '…'} ile ${x.max ?? '…'} arasında olmalı`; }
      if (x.req && (v === '' || v == null)) bad = 'boş bırakılamaz';
      if (bad) { err.textContent = `${x.l}: ${bad}.`; el.setAttribute('aria-invalid', 'true'); el.focus(); return; }
      el.removeAttribute('aria-invalid'); out[x.n] = v;
    }
    const problem = save(out); if (typeof problem === 'string') err.textContent = problem;
  } }, fields.map(x => {
    const v = values[x.n] ?? x.v ?? '', a = { name: x.n, id: 'f-' + x.n, placeholder: x.ph, autocomplete: 'off' };
    if (x.type === 'check') return h('label', { class: 'check' }, h('input', { ...a, type: 'checkbox', checked: !!v }), x.l);
    const el = x.type === 'select' ? h('select', a, x.opts.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return h('option', { value: k, selected: String(k) === String(v) }, l); }))
      : x.type === 'textarea' ? h('textarea', { ...a, rows: 3, value: v })
      : h('input', { ...a, type: x.type === 'number' ? 'text' : x.type || 'text', inputmode: x.type === 'number' ? 'decimal' : null, value: x.type === 'number' ? String(v).replace('.', ',') : v });
    return h('div', { class: 'field' + (x.half ? ' half' : '') }, h('label', { for: 'f-' + x.n }, x.l), el, x.hint && h('small', {}, x.hint));
  }), err, h('div', { class: 'acts' }, h('button', { class: 'btn pri' }, 'Kaydet'), del && btn('Sil', del, 'btn danger')));
  return f;
}
export function download(name, text, type) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
