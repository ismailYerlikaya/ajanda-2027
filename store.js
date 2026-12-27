// Cihazdaki veri (IndexedDB) + gizli GitHub deposuyla şifreli eşitleme.
import { merge, newer, validRecord, deriveKey, seal, open as unseal, b64, unb64 } from './lib.js';

export const db = new Map();
const FILE = 'ajanda.enc.json';
const API = 'https://api.github.com';
let idb, onChange = () => {}, onStatus = () => {}, timer, running = null, version = 0;
export let status = { state: 'off', text: 'Yalnızca bu cihazda' };
const setStatus = (state, text) => { status = { state, text }; onStatus(status); };

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error); });
export const meta = {
  get: k => req(idb.transaction('meta').objectStore('meta').get(k)),
  set: (k, v) => { const tx = idb.transaction('meta', 'readwrite'); tx.objectStore('meta').put(v, k); return done(tx); },
  del: k => { const tx = idb.transaction('meta', 'readwrite'); tx.objectStore('meta').delete(k); return done(tx); },
};
export async function init(change, stat) {
  onChange = change; onStatus = stat;
  const r = indexedDB.open('ajanda-2027', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('rec', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  idb = await req(r);
  for (const x of await req(idb.transaction('rec').objectStore('rec').getAll())) db.set(x.id, x);
  if (await meta.get('sync')) { setStatus('idle', 'Eşitleme açık'); sync(); }
}
async function write(list) {
  const tx = idb.transaction('rec', 'readwrite');
  for (const r of list) tx.objectStore('rec').put(r);
  await done(tx);
}
export const uid = () => crypto.randomUUID();
export function put(rec) {
  const old = db.get(rec.id);
  const r = { ...rec, u: Math.max(Date.now(), (old?.u ?? 0) + 1) };
  db.set(r.id, r); version++;
  navigator.storage?.persist?.();
  const p = write([r]).then(() => meta.set('dirty', 1));
  p.catch(() => setStatus('error', 'Cihaza kaydedilemedi: depolama dolu olabilir'));
  clearTimeout(timer); timer = setTimeout(sync, 8000);
  return p;
}
export const remove = id => { const r = db.get(id); if (r) return put({ id, t: r.t, d: 1 }); };
export const all = t => [...db.values()].filter(r => r.t === t && !r.d);
export const get = id => { const r = db.get(id); return r && !r.d ? r : null; };

export async function absorb(list) {
  const now = Date.now();
  const fresh = list.filter(validRecord).map(r => (r.u > now + 864e5 ? { ...r, u: now } : r))
    .filter(r => { const o = db.get(r.id); return newer(o, r) === r && JSON.stringify(o) !== JSON.stringify(r); });
  if (!fresh.length) return 0;
  await write(fresh);
  for (const r of fresh) db.set(r.id, newer(db.get(r.id), r));
  onChange();
  return fresh.length;
}

/* GitHub -------------------------------------------------------------- */
class SyncError extends Error {}
async function gh(cfg, path, opt = {}) {
  let r;
  try {
    r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  } catch { throw new SyncError('offline'); }
  if (r.status === 401) throw new SyncError('GitHub anahtarı geçersiz ya da süresi dolmuş');
  if (r.status === 403 || r.status === 429) throw new SyncError('GitHub izin vermedi: anahtarın Contents iznini kontrol et');
  return r;
}
async function pull(cfg) {
  const r = await gh(cfg, `/repos/${cfg.repo}/contents/${FILE}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new SyncError(`GitHub hatası (${r.status})`);
  const { sha } = await r.json();
  const b = await gh(cfg, `/repos/${cfg.repo}/git/blobs/${sha}`); // 1 MB üstünde contents içeriği boş döner
  if (!b.ok) throw new SyncError(`GitHub hatası (${b.status})`);
  return { sha, box: JSON.parse(new TextDecoder().decode(unb64((await b.json()).content))) };
}
export async function connect(repo, token, pass) {
  const cfg = { repo, token };
  const r = await gh(cfg, `/repos/${repo}`);
  if (r.status === 404) throw new SyncError('Depo bulunamadı ya da anahtarın bu depoya erişimi yok');
  if (!r.ok) throw new SyncError(`GitHub hatası (${r.status})`);
  if (!(await r.json()).private) throw new SyncError('Bu depo herkese açık. Veri deposu gizli (private) olmalı');
  const remote = await pull(cfg);
  cfg.salt = remote ? remote.box.salt : b64(crypto.getRandomValues(new Uint8Array(16)));
  cfg.key = await deriveKey(pass, unb64(cfg.salt));
  if (remote) { try { await unseal(remote.box, cfg.key); } catch { throw new SyncError('Parola yanlış: depodaki veri açılamadı'); } }
  await meta.set('sync', cfg);
  await meta.set('dirty', 1);
  await sync();
  if (status.state === 'error') throw new SyncError(status.text);
}
export async function disconnect() { clearTimeout(timer); await meta.del('sync'); setStatus('off', 'Yalnızca bu cihazda'); }
export function sync() { return running ??= run().finally(() => { running = null; }); }
async function run() {
  const cfg = await meta.get('sync');
  if (!cfg) return;
  clearTimeout(timer);
  setStatus('busy', 'Eşitleniyor…');
  try {
    for (let attempt = 0; ; attempt++) {
      const remote = await pull(cfg);
      let theirs = [];
      if (remote) {
        if (remote.box.salt !== cfg.salt) throw new SyncError('Depodaki parola değişmiş: eşitlemeyi yeniden kur');
        try { theirs = await unseal(remote.box, cfg.key); } catch { throw new SyncError('Depodaki veri açılamadı; üzerine yazılmadı'); }
        await absorb(theirs);
      }
      const at = version;
      const mine = merge([...db.values()]);
      if (remote && JSON.stringify(mine) === JSON.stringify(merge(theirs))) { if (at === version) await meta.set('dirty', 0); break; }
      const body = { message: 'Ajanda eşitleme', content: b64(new TextEncoder().encode(await seal(mine, cfg.key, cfg.salt))) };
      if (remote) body.sha = remote.sha;
      const r = await gh(cfg, `/repos/${cfg.repo}/contents/${FILE}`, { method: 'PUT', body: JSON.stringify(body) });
      if (r.ok) { if (at === version) await meta.set('dirty', 0); else timer = setTimeout(sync, 8000); break; }
      // Aynı anda başka cihaz yazdıysa: tekrar çek, birleştir, dene.
      if ((r.status === 409 || r.status === 422) && attempt < 3) continue;
      throw new SyncError(`GitHub'a yazılamadı (${r.status})`);
    }
    setStatus('ok', `Eşitlendi ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`);
  } catch (e) {
    if (e.message === 'offline') setStatus('idle', 'Çevrimdışı: bağlantı gelince eşitlenecek');
    else setStatus('error', e instanceof SyncError ? e.message : 'Eşitleme başarısız');
  }
}
