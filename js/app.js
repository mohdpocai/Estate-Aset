import { fb, configured, useDemo } from './db.js';
import { APP_NAME } from './config.js';
import { S, start, onChange, site, setSite, addSite, openDefects } from './store.js';
import { $, $$, esc, openSheet, toast, closeAllSheets } from './util.js';
import { onQueue, flush } from './photos.js';
import * as V from './views.js';
import { renderPelan } from './pelan.js';
import { renderLagi } from './lagi.js';

document.title = APP_NAME + (fb.isDemo ? ' (Demo)' : '');
$('#appTitle').textContent = APP_NAME;

const VIEWS = { utama: V.renderUtama, aset: V.renderAset, pelan: renderPelan, kerosakan: V.renderKerosakan, lagi: renderLagi };
let cur = (location.hash.slice(1) in VIEWS) ? location.hash.slice(1) : 'utama';
let started = false;

export function go(v, opts) {
  if (!(v in VIEWS)) return;
  cur = v; history.replaceState(null, '', '#' + v);
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  closeAllSheets();
  render(opts);
}
window.go = go;
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v in VIEWS && v !== cur) go(v); });

function render(opts) {
  $('#siteName').textContent = site() ? site().name : (S.sites.length ? '—' : 'Tiada lokasi');
  const n = openDefects().length;
  $('#badge').textContent = n ? (n > 99 ? '99+' : n) : '';
  const view = $('#view');
  if (!S.sites.length && cur !== 'lagi') { V.renderNoSite(view); return; }
  VIEWS[cur](view, opts);
}
onChange(() => { if (started) { render(); V.refreshSheets(); } });

$$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.v));

$('#siteBtn').onclick = () => {
  const s = openSheet(`<h3>Lokasi / Ladang</h3>
    <div class="list">${S.sites.map(x => `<button class="li ${x.id === S.siteId ? 'on' : ''}" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <div class="row-in"><input class="inp" id="newSite" placeholder="Nama lokasi baru, cth LP2"><button class="btn primary" id="addSite">Tambah</button></div>`);
  s.el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { setSite(b.dataset.id); s.close(); });
  s.el.querySelector('#addSite').onclick = () => {
    const n = s.el.querySelector('#newSite').value.trim(); if (!n) return;
    addSite(n); s.close(); toast('Lokasi ditambah');
  };
};

/* online / offline + photos waiting */
let waiting = 0;
function net() {
  const el = $('#net');
  if (fb.isDemo) { el.textContent = '🧪 Demo'; el.className = 'pill demo'; return; }
  el.textContent = navigator.onLine ? (waiting ? `⏳ ${waiting} gambar` : '● Dalam talian') : '○ Luar talian';
  el.className = 'pill ' + (navigator.onLine ? (waiting ? 'warn' : 'ok') : 'off');
}
addEventListener('online', net); addEventListener('offline', net);
onQueue(n => { waiting = n; net(); });
$('#net').onclick = () => { flush(); toast(navigator.onLine ? 'Semua perubahan disegerakkan bila talian ada' : 'Luar talian: kerja anda disimpan di telefon dan dihantar kemudian'); };

/* login */
if (!configured) {
  $('#loginMsg').innerHTML = '⚙️ Firebase belum disambung — isi <code>js/config.js</code>. Sementara itu boleh cuba Mod Demo.';
  $('#demoBtn').hidden = false;
}
if (fb.isDemo && configured) { $('#demoBtn').hidden = false; $('#demoBtn').textContent = '↩ Keluar Mod Demo'; }
$('#demoBtn').onclick = () => { if (fb.isDemo && configured) useDemo(false); else if (fb.isDemo) fb.login('demo@estate'); else useDemo(true); };

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  if (fb.isDemo && !configured) { fb.login($('#email').value); return; }
  $('#loginMsg').textContent = 'Sedang log masuk…';
  try { await fb.login($('#email').value.trim(), $('#pw').value); }
  catch (err) { $('#loginMsg').textContent = 'Gagal: ' + (err.code || err.message).replace('auth/', ''); }
};

fb.onUser(u => {
  if (u && u.anon) { fb.logout(); return; }  // a QR (anonymous) session never opens the main app
  S.user = u;
  $('#login').hidden = !!u;
  document.body.classList.toggle('authed', !!u);
  if (u && !started) { started = true; start(); go(cur); }
  if (!u && started) location.reload();
});
net();

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
