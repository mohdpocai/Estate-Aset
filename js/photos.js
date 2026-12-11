/* Photos go to Google Drive (Apps Script web app), not into the database.
   Taken offline? They wait in this phone's storage (IndexedDB) and upload by themselves when the
   signal comes back; the record shows them from the phone meanwhile. */
import { PHOTO_URL, PHOTO_KEY } from './config.js';
import { fb } from './db.js';
import { thisMonth } from './util.js';
import { t } from './i18n.js';

const DBN = 'estateAsetPhotos', ST = 'q';
const idb = new Promise((ok, bad) => {
  const r = indexedDB.open(DBN, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
});
async function tx(mode, fn) {
  const d = await idb;
  return new Promise((ok, bad) => {
    const t = d.transaction(ST, mode), s = t.objectStore(ST);
    const r = fn(s);
    t.oncomplete = () => ok(r && r.result); t.onerror = () => bad(t.error);
  });
}
const idbGet = id => tx('readonly', s => s.get(id));
const idbAll = () => tx('readonly', s => s.getAll());
const idbPut = v => tx('readwrite', s => s.put(v));
const idbDel = id => tx('readwrite', s => s.delete(id));

export const driveReady = () => !!PHOTO_URL && !fb.isDemo;
export const isLocal = ref => String(ref || '').startsWith('local:');

/* Save a photo for a record. target = {path:'defects/abc', field:'photos', mode:'array'|'value'}.
   Returns the ref to store in the record right now ('local:<id>'). */
export async function addPhoto(blob, target) {
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await idbPut({ id, blob, target, at: Date.now(), month: thisMonth() });
  setTimeout(flush, 300);
  return 'local:' + id;
}

/* Upload straight away (QR page). Returns the Drive file id. */
export async function uploadNow(blob, name = 'gambar.jpg') {
  if (!driveReady()) throw new Error('Gambar Drive belum disediakan (PHOTO_URL)');
  const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
  const res = await fetch(PHOTO_URL, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ key: PHOTO_KEY, action: 'upload', name, mime: blob.type || 'image/jpeg', month: thisMonth(), data })
  });
  const j = await res.json();
  if (!j.ok) throw new Error(j.error || 'Muat naik gagal');
  return j.id;
}

export function deleteRemote(ref) {
  if (!ref) return;
  if (isLocal(ref)) { idbDel(ref.slice(6)); return; }
  if (!driveReady()) return;
  fetch(PHOTO_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ key: PHOTO_KEY, action: 'delete', id: ref }) }).catch(() => {});
}

let busy = false;
const subs = new Set();
export function onQueue(cb) { subs.add(cb); pendingCount().then(cb); return () => subs.delete(cb); }
export async function pendingCount() { return (await idbAll()).length; }
async function notify() { const n = await pendingCount(); subs.forEach(cb => cb(n)); }

export async function flush() {
  if (busy || !navigator.onLine || !driveReady()) { notify(); return; }
  busy = true;
  try {
    for (const p of await idbAll()) {
      try {
        const driveId = await uploadNow(p.blob, p.id + '.jpg');
        await swapRef(p.target, 'local:' + p.id, driveId);
        await idbDel(p.id);
      } catch (e) { console.warn('photo upload', e); break; }
    }
  } finally { busy = false; notify(); }
}

async function swapRef(target, from, to) {
  if (!target) return;
  const doc = await fb.getOne(target.path);
  if (!doc) return; // record deleted meanwhile
  const get = (o, dotted) => dotted.split('.').reduce((a, k) => a && a[k], o);
  const cur = get(doc, target.field);
  if (target.mode === 'array') {
    if (!Array.isArray(cur) || !cur.includes(from)) return;
    await fb.write([{ op: 'update', path: target.path, data: { [target.field]: cur.map(x => x === from ? to : x) } }]);
  } else if (cur === from) {
    await fb.write([{ op: 'update', path: target.path, data: { [target.field]: to } }]);
  }
}

/* <img data-ref="..."> → fills src. Local photos only show on the phone that took them. */
const urlCache = new Map();
export async function photoURL(ref, size = 800) {
  if (!ref) return '';
  if (!isLocal(ref)) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(ref)}&sz=w${size}`;
  if (urlCache.has(ref)) return urlCache.get(ref);
  const p = await idbGet(ref.slice(6));
  if (!p) return '';
  const u = URL.createObjectURL(p.blob);
  urlCache.set(ref, u);
  return u;
}
export function viewURL(ref) { return isLocal(ref) ? '' : `https://drive.google.com/file/d/${encodeURIComponent(ref)}/view`; }

export function hydrate(root = document) {
  root.querySelectorAll('img[data-ref]:not([data-done])').forEach(async img => {
    img.dataset.done = '1';
    const u = await photoURL(img.dataset.ref, img.dataset.size || 600);
    if (u) img.src = u; else img.replaceWith(Object.assign(document.createElement('span'), { className: 'pic-wait', textContent: t('pic.wait') }));
  });
}
export function thumbs(refs, size = 300) {
  return (refs || []).filter(Boolean).map(r =>
    `<a class="thumb" ${isLocal(r) ? '' : `href="${viewURL(r)}" target="_blank" rel="noopener"`}><img data-ref="${r}" data-size="${size}" alt="" loading="lazy"></a>`).join('');
}

addEventListener('online', flush);
setInterval(flush, 60000);
