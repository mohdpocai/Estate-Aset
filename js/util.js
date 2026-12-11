import { WA_NUMBER } from './config.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const pad = n => String(n).padStart(2, '0');
/* local dates as YYYY-MM-DD (Malaysia time on the phone) */
export function today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function thisMonth() { return today().slice(0, 7); }
export function fmtDate(s) {
  if (!s) return '';
  const [y, m, d] = String(s).slice(0, 10).split('-');
  return d ? `${d}/${m}/${y}` : s;
}
export function monthName(ym) {
  const B = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const [y, m] = ym.split('-');
  return B[+m - 1] + ' ' + y;
}
export function daysSince(s) {
  if (!s) return 0;
  const a = new Date(String(s).slice(0, 10) + 'T00:00:00'), b = new Date(today() + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}
export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

/* ---------- toast ---------- */
let toastTimer;
export function toast(msg, kind = '') {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.className = 'show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 2600);
}

/* ---------- bottom sheet ---------- */
const stack = [];
export function openSheet(html, { full = false, onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet ${full ? 'full' : ''}" role="dialog" aria-modal="true">
    <div class="sheet-grip"></div><button class="sheet-x" aria-label="Tutup">✕</button>
    <div class="sheet-body">${html}</div></div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  const api = {
    el: wrap.querySelector('.sheet-body'),
    close() {
      const i = stack.indexOf(api);
      if (i >= 0) stack.splice(i, 1);
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 200);
      onClose && onClose();
    },
    set(html2) { api.el.innerHTML = html2; }
  };
  wrap.addEventListener('click', e => { if (e.target === wrap) api.close(); });
  wrap.querySelector('.sheet-x').onclick = () => api.close();
  stack.push(api);
  history.pushState({ sheet: stack.length }, '');
  return api;
}
/* phone back button closes the top sheet instead of leaving the app */
window.addEventListener('popstate', () => { const top = stack[stack.length - 1]; if (top) top.close(); });
export function closeAllSheets() { while (stack.length) stack[stack.length - 1].close(); }

export function confirmBox(msg, okLabel = 'Ya', danger = false) {
  return new Promise(res => {
    const s = openSheet(`<p class="confirm-msg">${esc(msg)}</p>
      <div class="row-btns"><button class="btn" data-no>Batal</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div>`, { onClose: () => res(false) });
    s.el.querySelector('[data-no]').onclick = () => s.close();
    s.el.querySelector('[data-ok]').onclick = () => { res(true); s.close(); };
  });
}

/* ---------- photos: shrink before storing ---------- */
export async function compressImage(file, max = 1280, q = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
  } finally { URL.revokeObjectURL(url); }
}

export function pickPhoto() {
  return new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
    i.onchange = () => res(i.files[0] || null);
    i.click();
  });
}

/* ---------- WhatsApp ---------- */
export function waNumber() {
  let n = String(WA_NUMBER || '').replace(/\D/g, '');
  if (n.startsWith('0')) n = '60' + n.slice(1);
  return n;
}
export function openWhatsApp(text) {
  window.open('https://wa.me/' + waNumber() + '?text=' + encodeURIComponent(text.slice(0, 3500)), '_blank');
}

/* ---------- CSV ---------- */
export function downloadCSV(name, rows) {
  const csv = rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
