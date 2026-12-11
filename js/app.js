import { fb, configured, useDemo } from './db.js';
import { S, start, onChange, site, setSite, addSite, openDefects } from './store.js';
import { $, $$, esc, openSheet, toast, closeAllSheets } from './util.js';
import { t, lang, LANGS, langSwitch, bindLangSwitch } from './i18n.js';
import { icon } from './icons.js';
import { applyBrand, logoHTML, APP_NAME, COMPANY_NAME } from './brand.js';
import { onQueue, flush } from './photos.js';
import * as V from './views.js';
import { renderPelan } from './pelan.js';
import { renderLagi } from './lagi.js';

applyBrand();
document.title = APP_NAME + (fb.isDemo ? ' (Demo)' : '');

const VIEWS = { utama: V.renderUtama, aset: V.renderAset, pelan: renderPelan, kerosakan: V.renderKerosakan, lagi: renderLagi };
const NAV = [['utama', 'grid'], ['aset', 'layers'], ['pelan', 'map'], ['kerosakan', 'wrench'], ['lagi', 'menu']];
let cur = (location.hash.slice(1) in VIEWS) ? location.hash.slice(1) : 'utama';
let started = false;

/* ---------- static text, icons, branding ---------- */
$('#tabs').innerHTML = `<div class="side-brand">${logoHTML(38, true)}<div><b>${esc(APP_NAME)}</b>${COMPANY_NAME ? `<span>${esc(COMPANY_NAME)}</span>` : ''}</div></div>` +
  NAV.map(([v, ic]) => `<button data-v="${v}">${icon(ic, 22)}<span>${t('nav.' + v)}</span>${v === 'kerosakan' ? '<b id="badge"></b>' : ''}</button>`).join('');
$('#brandM').innerHTML = logoHTML(30, true);
$('#siteChev').innerHTML = icon('down', 16);
$('#langBtn').innerHTML = `${icon('globe', 17)}<span>${lang.toUpperCase() === 'MS' ? 'BM' : lang.toUpperCase()}</span>`;
$('#langBtn').title = t('lang');
$('#loginLogo').innerHTML = logoHTML(54);
$('#loginLang').innerHTML = langSwitch();
bindLangSwitch($('#loginLang'));
$('#loginCo').textContent = COMPANY_NAME;
$('#appTitle').textContent = APP_NAME;
$('#loginSub').textContent = t('login.title');
$('#email').placeholder = t('login.email');
$('#pw').placeholder = t('login.pw');
$('#loginBtn').textContent = t('login.btn');

export function go(v, opts) {
  if (!(v in VIEWS)) return;
  cur = v; history.replaceState(null, '', '#' + v);
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  closeAllSheets();
  render(opts);
  window.scrollTo(0, 0);
}
window.go = go;
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v in VIEWS && v !== cur) go(v); });

function render(opts) {
  $('#siteName').textContent = site() ? site().name : (S.sites.length ? '—' : t('site.none'));
  const n = openDefects().length;
  $('#badge').textContent = n ? (n > 99 ? '99+' : n) : '';
  document.body.dataset.view = cur;
  const view = $('#view');
  if (!S.sites.length && cur !== 'lagi') { V.renderNoSite(view); return; }
  VIEWS[cur](view, opts);
}
onChange(() => { if (started) { render(); V.refreshSheets(); } });

$$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.v));

$('#siteBtn').onclick = () => {
  const s = openSheet(`<h3>${t('site.title')}</h3>
    <div class="list">${S.sites.map(x => `<button class="li ${x.id === S.siteId ? 'on' : ''}" data-id="${x.id}">${icon('pin', 18)} ${esc(x.name)}${x.id === S.siteId ? icon('check', 18, 'r') : ''}</button>`).join('')}</div>
    <div class="row-in"><input class="inp" id="newSite" placeholder="${esc(t('site.new'))}"><button class="btn primary" id="addSite">${icon('plus', 18)} ${t('btn.add')}</button></div>`);
  s.el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { setSite(b.dataset.id); s.close(); });
  s.el.querySelector('#addSite').onclick = () => {
    const n = s.el.querySelector('#newSite').value.trim(); if (!n) return;
    addSite(n); s.close(); toast(t('site.added'), 'ok');
  };
};
$('#langBtn').onclick = () => {
  const s = openSheet(`<h3>${t('lang')}</h3><div class="list">${Object.entries(LANGS).map(([k, n]) =>
    `<button class="li ${k === lang ? 'on' : ''}" data-lang="${k}">${icon('globe', 18)} ${n}${k === lang ? icon('check', 18, 'r') : ''}</button>`).join('')}</div>`);
  bindLangSwitch(s.el);
};

/* online / offline + photos waiting */
let waiting = 0;
function net() {
  const el = $('#net');
  if (fb.isDemo) { el.innerHTML = icon('flask', 15) + `<span>${t('net.demo')}</span>`; el.className = 'pill demo'; return; }
  const on = navigator.onLine;
  el.innerHTML = icon(on ? (waiting ? 'cloud' : 'wifi') : 'wifiOff', 15) + `<span>${on ? (waiting ? t('net.photos', { n: waiting }) : t('net.online')) : t('net.offline')}</span>`;
  el.className = 'pill ' + (on ? (waiting ? 'warn' : 'ok') : 'off');
}
addEventListener('online', net); addEventListener('offline', net);
onQueue(n => { waiting = n; net(); });
$('#net').onclick = () => { flush(); toast(navigator.onLine ? t('net.tipOn') : t('net.tipOff')); };

/* login */
if (!configured) { $('#loginMsg').textContent = t('login.noFb'); $('#demoBtn').hidden = false; $('#demoBtn').innerHTML = icon('flask', 18) + ' ' + t('login.demo'); }
if (fb.isDemo && configured) { $('#demoBtn').hidden = false; $('#demoBtn').innerHTML = icon('left', 18) + ' ' + t('login.exitDemo'); }
$('#demoBtn').onclick = () => { if (fb.isDemo && configured) useDemo(false); else if (fb.isDemo) fb.login('demo@estate'); else useDemo(true); };

$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  if (fb.isDemo && !configured) { fb.login($('#email').value); return; }
  $('#loginMsg').textContent = t('login.wait');
  try { await fb.login($('#email').value.trim(), $('#pw').value); }
  catch (err) { $('#loginMsg').textContent = t('login.fail', { e: (err.code || err.message).replace('auth/', '') }); }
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
