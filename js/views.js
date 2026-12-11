import { S, site, assetById, unitById, unitsOf, nameOf, openDefects, defectsOf, targets, checkedThisMonth, openCount,
  assetStatus, expiries, createAsset, addUnit, updateDoc, deleteAsset, deleteUnit, startAction, finish, reopen, removeDefect, addSite } from './store.js';
import { types, typeOf, TYPE_ORDER, itemsOf } from './types.js';
import { t, tr, typeLabel, fieldLabel, defectTitle, monthName } from './i18n.js';
import { icon } from './icons.js';
import { esc, today, thisMonth, fmtDate, daysSince, openSheet, confirmBox, toast, downloadCSV, compressImage, pickPhoto, openWhatsApp } from './util.js';
import { hydrate, thumbs, addPhoto } from './photos.js';
import { renderInspect, shareReport } from './inspect.js';
import { showQR } from './qrprint.js';
import { printReport, refNo } from './report.js';
import { REPORT_LANG } from './config.js';

const STATUS = { rosak: { i: 'alert', c: 'bad' }, belum: { i: 'clock', c: 'warn' }, ok: { i: 'ok', c: 'good' } };
const DSTAT = { baru: { c: 'bad', i: 'alert' }, tindakan: { c: 'warn', i: 'wrench' }, selesai: { c: 'good', i: 'ok' } };
export const pill = s => `<span class="pill ${STATUS[s].c}">${icon(STATUS[s].i, 14)}${t('st.' + s)}</span>`;
export const dpill = d => `<span class="pill ${DSTAT[d.status].c}">${icon(DSTAT[d.status].i, 14)}${t('ds.' + d.status)}</span>`;
export const tIco = (type, big = false) => { const T = types()[type] || types().bangunan; return `<span class="c-ico ${big ? 'big' : ''}" style="--tc:${T.color}">${icon(T.icon, big ? 26 : 20)}</span>`; };

/* detail sheets that redraw themselves when data changes */
const live = new Set();
export function refreshSheets() { live.forEach(f => f()); }
function liveSheet(drawFn, opts = {}) {
  const s = openSheet('', { ...opts, onClose: () => live.delete(redraw) });
  function redraw() {
    const ae = document.activeElement;
    if (ae && s.el.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return; // don't wipe what is being typed
    const html = drawFn(s);
    if (html === null) { s.close(); return; }
    s.set(html); hydrate(s.el);
  }
  live.add(redraw); redraw();
  return s;
}

export function renderNoSite(el) {
  el.innerHTML = `<div class="page narrow"><div class="empty"><div class="empty-ico">${icon('pin', 34)}</div><h2>${t('welcome.title')}</h2>
    <p class="mut">${t('welcome.text')}</p>
    <div class="row-in"><input class="inp" id="ns" placeholder="${esc(t('site.new'))}"><button class="btn primary" id="nsb">${icon('plus', 18)} ${t('btn.add')}</button></div>
    <button class="btn block" onclick="go('lagi')">${icon('settings', 18)} ${t('welcome.more')}</button></div></div>`;
  el.querySelector('#nsb').onclick = () => { const n = el.querySelector('#ns').value.trim(); if (n) addSite(n); };
}

/* ======================= UTAMA (dashboard) ======================= */
export function renderUtama(el) {
  const m = thisMonth();
  const allT = S.assets.flatMap(targets);
  const done = allT.filter(x => checkedThisMonth(x.doc)).length;
  const pct = allT.length ? Math.round(done / allT.length * 100) : 0;
  const open = openDefects().sort((a, b) => (a.tarikh || '').localeCompare(b.tarikh || ''));
  const old = open.filter(d => daysSince(d.tarikh) > 14).length;
  const fixed = S.defects.filter(d => d.status === 'selesai' && (d.tarikhSelesai || '').startsWith(m)).length;
  const rumahUnits = S.units.filter(u => (assetById(u.assetId) || {}).type === 'rumah');
  const people = rumahUnits.reduce((a, u) => a + (parseInt(u.bil) || 0), 0);
  const kosong = rumahUnits.filter(u => !String(u.penghuni || '').trim()).length;
  const exp = expiries(30);
  const notDone = S.assets.map(a => ({ a, left: targets(a).filter(x => !checkedThisMonth(x.doc)).length, all: targets(a).length }))
    .filter(x => x.left).sort((x, y) => y.left - x.left);
  const loading = !S.loaded.assets || !S.loaded.defects;

  el.innerHTML = `<div class="page wide">
    <div class="hello"><div><div class="eyebrow">${esc(monthName(m, undefined, true))}</div><h2>${esc(site() ? site().name : '')}</h2></div></div>
    ${loading ? `<div class="loading">${t('loading.data')}</div>` : ''}
    <div class="tiles">
      <button class="tile" onclick="go('kerosakan')"><span class="t-l">${icon('alert', 16)} ${t('dash.open')}</span><span class="t-v">${open.length}</span>
        <span class="t-s ${old ? 'bad-t' : ''}">${old ? t('dash.old', { n: old }) : t('dash.noOld')}</span></button>
      <button class="tile" data-go="belum"><span class="t-l">${icon('clipboard', 16)} ${t('dash.inspect')}</span><span class="t-v">${pct}%</span>
        <span class="bar"><i style="width:${pct}%"></i></span><span class="t-s">${t('dash.inspectSub', { a: done, b: allT.length })}</span></button>
      <div class="tile"><span class="t-l">${icon('ok', 16)} ${t('dash.fixed', { m: monthName(m) })}</span><span class="t-v">${fixed}</span><span class="t-s">${t('dash.fixedSub')}</span></div>
      <div class="tile"><span class="t-l">${icon('users', 16)} ${t('dash.people')}</span><span class="t-v">${people}</span><span class="t-s">${t('dash.peopleSub', { u: rumahUnits.length, k: kosong })}</span></div>
    </div>
    <div class="dash-cols"><div>
    ${open.length ? `<section class="panel"><h3 class="sec">${t('dash.attn')} <span class="mut">· ${t('dash.attnSub')}</span></h3>
      <div class="cards">${open.slice(0, 6).map(defectCard).join('')}</div>
      ${open.length > 6 ? `<button class="btn ghost block" onclick="go('kerosakan')">${t('dash.seeAllDef', { n: open.length })} ${icon('right', 16)}</button>` : ''}</section>` : ''}
    <section class="panel"><h3 class="sec" id="belum">${t('dash.notDone')}</h3>
      <div class="cards">${notDone.length ? notDone.slice(0, 10).map(x => `
        <button class="card" data-asset="${x.a.id}">${tIco(x.a.type)}
        <span class="c-main"><b>${esc(nameOf(x.a))}</b><span class="mut">${typeOf(x.a).units ? t('dash.unitsLeft', { a: x.left, b: x.all }) : esc(typeLabel(x.a.type))}</span></span>
        ${pill('belum')}</button>`).join('') : `<div class="ok-box">${icon('ok', 18)} ${t('dash.allDone')}</div>`}</div>
      ${notDone.length > 10 ? `<button class="btn ghost block" onclick="go('aset',{f:'belum'})">${t('dash.seeAll', { n: notDone.length })} ${icon('right', 16)}</button>` : ''}</section>
    </div><div>
    ${exp.length ? `<section class="panel"><h3 class="sec">${t('dash.expiry')}</h3><div class="cards">${exp.map(x => `
      <button class="card" data-asset="${x.asset.id}">${tIco(x.asset.type)}
      <span class="c-main"><b>${esc(nameOf(x.asset))}</b><span class="mut">${esc(x.label)} · ${fmtDate(x.date)}</span></span>
      <span class="pill ${x.left < 0 ? 'bad' : 'warn'}">${icon('calendar', 14)}${x.left < 0 ? t('dash.expired', { n: -x.left }) : t('dash.left', { n: x.left })}</span></button>`).join('')}</div></section>` : ''}
    <section class="panel"><h3 class="sec">${t('dash.byType')}</h3>
    <div class="type-rows">${TYPE_ORDER.map(ty => {
      const as = S.assets.filter(a => a.type === ty); if (!as.length) return '';
      const c = { ok: 0, belum: 0, rosak: 0 }; as.forEach(a => c[assetStatus(a)]++);
      return `<button class="type-row" data-type="${ty}">${tIco(ty)}<span class="tr-m"><b>${esc(typeLabel(ty))}</b>
        <span class="mini"><span class="good-t">${icon('ok', 13)} ${c.ok}</span><span class="warn-t">${icon('clock', 13)} ${c.belum}</span><span class="bad-t">${icon('alert', 13)} ${c.rosak}</span></span></span>
        <b class="tr-n">${as.length}</b></button>`;
    }).join('') || `<p class="mut">${t('dash.noAssets')}</p>`}</div></section>
    </div></div>
  </div>`;
  el.querySelectorAll('[data-asset]').forEach(b => b.onclick = () => openAsset(b.dataset.asset));
  el.querySelectorAll('[data-defect]').forEach(b => b.onclick = () => openDefect(b.dataset.defect));
  el.querySelectorAll('[data-type]').forEach(b => b.onclick = () => window.go('aset', { f: b.dataset.type }));
  const bt = el.querySelector('[data-go="belum"]'); if (bt) bt.onclick = () => el.querySelector('#belum').scrollIntoView({ behavior: 'smooth' });
  hydrate(el);
}

export function defectCard(d) {
  const age = daysSince(d.tarikh);
  return `<button class="card" data-defect="${d.id}">${tIco(d.type)}
    <span class="c-main"><b>${esc(defectTitle(d))}</b><span class="mut">${esc(d.assetName)}${d.unitName ? ' · ' + esc(d.unitName) : ''} · ${fmtDate(d.tarikh)}</span></span>
    <span class="c-r">${dpill(d)}${d.status !== 'selesai' ? `<span class="age ${age > 14 ? 'bad-t' : ''}">${t('days', { n: age })}</span>` : ''}</span></button>`;
}

/* ======================= ASET (list) ======================= */
let aF = 'semua', aQ = '';
export function renderAset(el, opts) {
  if (opts && opts.f) aF = opts.f;
  const hadFocus = document.activeElement && document.activeElement.id === 'aq';
  const chips = [['semua', t('aset.all')], ['rosak', t('aset.fRosak')], ['belum', t('aset.fBelum')], ...TYPE_ORDER.filter(ty => S.assets.some(a => a.type === ty)).map(ty => [ty, typeLabel(ty)])];
  const q = aQ.toLowerCase();
  const list = S.assets.filter(a => {
    if (['rosak', 'belum'].includes(aF) ? assetStatus(a) !== aF : (aF !== 'semua' && a.type !== aF)) return false;
    if (!q) return true;
    const hay = [nameOf(a), typeLabel(a.type), ...Object.values(a.info || {}), ...unitsOf(a.id).flatMap(u => [u.name, u.penghuni])].join(' ').toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }));

  el.innerHTML = `<div class="page wide">
    <div class="toolbar"><label class="search-box">${icon('search', 18)}<input class="inp" id="aq" type="search" placeholder="${esc(t('aset.search'))}" value="${esc(aQ)}"></label>
      <button class="btn primary hide-m" id="addA2">${icon('plus', 18)} ${t('aset.add')}</button></div>
    <div class="chips">${chips.map(([k, l]) => `<button class="chip ${aF === k ? 'on' : ''}" data-f="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="cards grid-d">${list.map(a => {
      const T = typeOf(a), us = unitsOf(a.id);
      const sub = T.units ? `${t('aset.unitsN', { n: us.length })} · ${t('aset.people', { n: us.reduce((x, u) => x + (parseInt(u.bil) || 0), 0) })}`
        : [a.info && (a.info.noDaftar || a.info.jenis), typeLabel(a.type)].filter(Boolean).join(' · ');
      return `<button class="card" data-asset="${a.id}">${tIco(a.type)}
        <span class="c-main"><b>${esc(nameOf(a))}</b><span class="mut">${esc(sub)}</span></span>${pill(assetStatus(a))}</button>`;
    }).join('') || `<div class="empty-s">${t('aset.none')}</div>`}</div>
    <button class="fab" id="addA" aria-label="${t('aset.add')}">${icon('plus', 22)}<span>${t('aset.add')}</span></button></div>`;
  const qi = el.querySelector('#aq');
  qi.oninput = () => { aQ = qi.value; renderAset(el); };
  if (hadFocus) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { aF = b.dataset.f; renderAset(el); });
  el.querySelectorAll('[data-asset]').forEach(b => b.onclick = () => openAsset(b.dataset.asset));
  el.querySelector('#addA').onclick = el.querySelector('#addA2').onclick = () => newAssetSheet();
}

export function newAssetSheet(pos, preType) {
  const s = openSheet(`<h3>${t('aset.add')}</h3>
    <div class="type-pick">${TYPE_ORDER.map(ty => `<button class="tp ${ty === (preType || 'rumah') ? 'on' : ''}" data-t="${ty}">${tIco(ty)}<span>${esc(typeLabel(ty))}</span></button>`).join('')}</div>
    <label class="lbl">${t('aset.name')}</label><input class="inp" id="nn" placeholder="${esc(t('aset.namePh'))}">
    <div id="uc"><label class="lbl">${t('aset.units')}</label><input class="inp" id="nu" type="number" min="0" max="60" value="6"></div>
    <button class="btn primary block big" id="ok">${icon('plus', 18)} ${t('btn.add')}</button>`);
  let ty = preType || 'rumah';
  const sync = () => { s.el.querySelector('#uc').hidden = !types()[ty].units; s.el.querySelectorAll('.tp').forEach(b => b.classList.toggle('on', b.dataset.t === ty)); };
  s.el.querySelectorAll('.tp').forEach(b => b.onclick = () => { ty = b.dataset.t; sync(); });
  sync();
  s.el.querySelector('#ok').onclick = () => {
    const n = s.el.querySelector('#nn').value.trim();
    const u = Math.max(0, Math.min(60, parseInt(s.el.querySelector('#nu').value) || 0));
    const place = pos || (types()[ty].onMap ? nextSpot() : null);
    const id = createAsset(ty, n, types()[ty].units ? u : 0, place);
    s.close(); toast(t('aset.added'), 'ok'); setTimeout(() => openAsset(id), 250);
  };
}
function nextSpot() {
  const placed = S.assets.filter(a => a.x != null);
  const maxY = placed.length ? Math.max(...placed.map(a => a.y + (a.h || 80))) : 0;
  return { x: 40, y: maxY + 40 };
}

/* ======================= ASSET detail ======================= */
export function openAsset(id) {
  const s = liveSheet(() => {
    const a = assetById(id); if (!a) return null;
    const T = typeOf(a), st = assetStatus(a);
    const hist = defectsOf(a.id).sort((x, y) => (y.tarikh || '').localeCompare(x.tarikh || ''));
    const us = unitsOf(a.id);
    const kv = T.fields.map(([k, l, kind]) => {
      const v = (a.info || {})[k]; if (!v) return '';
      const left = kind === 'date' ? -daysSince(v) : null;
      return `<div><span>${esc(fieldLabel(a.type, k, l))}</span><b>${kind === 'date' ? fmtDate(v) + (left <= 30 ? ` <span class="${left < 0 ? 'bad-t' : 'warn-t'}">(${left < 0 ? t('aset.expired') : t('days', { n: left })})</span>` : '') : esc(v)}</b></div>`;
    }).join('');
    return `<div class="det-h">${tIco(a.type, true)}<div><h3>${esc(nameOf(a))}</h3><span class="mut">${esc(typeLabel(a.type))}</span></div>${pill(st)}</div>
      ${kv ? `<div class="kv">${kv}</div>` : ''}
      ${T.units ? `<h4 class="sec-t">${t('aset.unitsHdr', { n: us.length })}</h4>
        <div class="units">${us.map(u => {
          const s2 = openCount(u) ? 'rosak' : checkedThisMonth(u) ? 'ok' : 'belum';
          return `<button class="unit ${STATUS[s2].c}" data-unit="${u.id}"><b>${esc(u.name)}</b><span>${esc(u.penghuni || t('aset.vacant'))}${u.bil ? ' · ' + esc(u.bil) + ' ' + t('aset.ppl') : ''}</span><i>${icon(STATUS[s2].i, 15)}</i></button>`;
        }).join('')}<button class="unit add" data-addunit>${icon('plus', 18)} ${t('btn.add')}</button></div>`
        : `<div class="row-btns"><button class="btn primary big" data-semak>${icon('clipboard', 18)} ${t('aset.semak')}</button><button class="btn" data-qr>${icon('qr', 18)} ${t('aset.qr')}</button></div>
          ${checkedThisMonth(a) ? `<p class="mut small">${t('aset.checked', { d: fmtDate(a.semak.at), by: esc(a.semak.by || '-') })}</p>` : ''}`}
      <h4 class="sec-t">${t('aset.history', { n: hist.length })}</h4>
      <div class="cards">${hist.slice(0, 20).map(defectCard).join('') || `<div class="empty-s">${t('none')}</div>`}</div>
      <div class="row-btns foot"><button class="btn" data-edit>${icon('edit', 17)} ${t('btn.edit')}</button>
        ${T.onMap ? `<button class="btn" data-map>${icon('map', 17)} ${a.x != null ? t('aset.onMap') : t('aset.putMap')}</button>` : ''}
        <button class="btn danger" data-del>${icon('trash', 17)} ${t('btn.delete')}</button></div>`;
  }, { full: true });
  s.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const a = assetById(id); if (!a) return;
    if (b.dataset.unit) openUnit(b.dataset.unit);
    else if (b.dataset.defect) openDefect(b.dataset.defect);
    else if (b.hasAttribute('data-addunit')) addUnit(id);
    else if (b.hasAttribute('data-semak')) openInspect(a, { kind: 'asset', doc: a });
    else if (b.hasAttribute('data-qr')) showQR(a, null);
    else if (b.hasAttribute('data-edit')) editAsset(a);
    else if (b.hasAttribute('data-map')) {
      if (a.x == null) { const p = nextSpot(); updateDoc('assets/' + a.id, { x: p.x, y: p.y, w: typeOf(a).w, h: typeOf(a).h, rot: 0 }); }
      window.go('pelan', { focus: a.id });
    } else if (b.hasAttribute('data-del')) confirmBox(t(unitsOf(id).length ? 'aset.delAskUnits' : 'aset.delAsk', { n: nameOf(a) }), t('btn.delete'), true)
      .then(ok => { if (ok) { deleteAsset(id); toast(t('deleted')); } });
  });
}

function editAsset(a) {
  const T = typeOf(a);
  const s = openSheet(`<h3>${t('aset.editT')}</h3>
    <label class="lbl">${t('aset.name')}</label><input class="inp" id="en" value="${esc(a.name || '')}">
    ${T.fields.map(([k, l, kind]) => `<label class="lbl">${esc(fieldLabel(a.type, k, l))}</label><input class="inp" data-k="${k}" type="${kind}" value="${esc((a.info || {})[k] || '')}">`).join('')}
    <button class="btn primary block big" id="sv">${icon('check', 18)} ${t('btn.save')}</button>`);
  s.el.querySelector('#sv').onclick = () => {
    const info = {}; s.el.querySelectorAll('[data-k]').forEach(i => info[i.dataset.k] = i.value.trim());
    updateDoc('assets/' + a.id, { name: s.el.querySelector('#en').value.trim(), info });
    s.close(); toast(t('saved'), 'ok');
  };
}

/* ======================= UNIT ======================= */
export function openUnit(id) {
  const us = liveSheet(() => {
    const u = unitById(id); if (!u) return null;
    const a = assetById(u.assetId); if (!a) return null;
    const hist = defectsOf(a.id, u.id).sort((x, y) => (y.tarikh || '').localeCompare(x.tarikh || ''));
    const s2 = openCount(u) ? 'rosak' : checkedThisMonth(u) ? 'ok' : 'belum';
    const sm = checkedThisMonth(u) ? u.semak : null;
    const items = itemsOf(a.type);
    const SI = { ok: 'check', rosak: 'x', tiada: 'minus' };
    return `<div class="det-h">${tIco(a.type, true)}<div><h3>${esc(u.name)}</h3><span class="mut">${esc(nameOf(a))}</span></div>${pill(s2)}</div>
      <div class="grid2"><div><label class="lbl">${t('unit.name')}</label><input class="inp" data-f="name" value="${esc(u.name)}"></div>
        <div><label class="lbl">${t('unit.bil')}</label><input class="inp" data-f="bil" type="number" min="0" value="${esc(u.bil || '')}"></div></div>
      <label class="lbl">${t('unit.penghuni')}</label><input class="inp" data-f="penghuni" value="${esc(u.penghuni || '')}" placeholder="${esc(t('aset.vacant'))}">
      <div class="row-btns"><button class="btn primary big" data-semak>${icon('clipboard', 18)} ${t('aset.semak')}</button><button class="btn" data-qr>${icon('qr', 18)} ${t('aset.qr')}</button></div>
      ${sm ? `<div class="semak-sum"><b>${t('unit.semakSum', { m: monthName(sm.month), d: fmtDate(sm.at), by: esc(sm.by || '-') })}</b>
        <div class="sum-items">${items.filter(i => sm.items && sm.items[i.key]).map(i => `<span class="si ${sm.items[i.key].s}">${icon(SI[sm.items[i.key].s], 12)} ${esc(i.label)}</span>`).join('')}</div></div>` : ''}
      <h4 class="sec-t">${t('aset.history', { n: hist.length })}</h4>
      <div class="cards">${hist.slice(0, 20).map(defectCard).join('') || `<div class="empty-s">${t('none')}</div>`}</div>
      <button class="btn danger block" data-del>${icon('trash', 17)} ${t('unit.del')}</button>`;
  }, { full: true });
  us.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const u = unitById(id), a = u && assetById(u.assetId); if (!a) return;
    if (b.dataset.defect) openDefect(b.dataset.defect);
    else if (b.hasAttribute('data-semak')) openInspect(a, { kind: 'unit', doc: u });
    else if (b.hasAttribute('data-qr')) showQR(a, u);
    else if (b.hasAttribute('data-del')) confirmBox(t('unit.delAsk', { n: u.name }), t('btn.delete'), true).then(ok => { if (ok) { deleteUnit(id); toast(t('deleted')); } });
  });
  us.el.addEventListener('change', e => {   // fields save when you leave them (no Save button needed)
    const f = e.target.dataset.f; if (!f) return;
    updateDoc('units/' + id, { [f]: e.target.value.trim() }); toast(t('saved'), 'ok');
  });
}

/* ======================= Inspection sheet ======================= */
export function openInspect(asset, target) {
  const s = openSheet(`<div class="det-h">${tIco(asset.type, true)}<div><h3>${esc(target.kind === 'unit' ? target.doc.name : nameOf(asset))}</h3>
    <span class="mut">${esc(target.kind === 'unit' ? nameOf(asset) : typeLabel(asset.type))}</span></div></div><div id="insp"></div>`, { full: true });
  renderInspect(s.el.querySelector('#insp'), {
    asset, target, mode: 'app', by: S.user ? S.user.email : '', siteName: site() ? site().name : '', defects: S.defects,
    onSaved: res => {
      s.set(`<div class="done-box"><div class="empty-ico ${res.newDefs.length ? 'bad' : 'good'}">${icon(res.newDefs.length ? 'alert' : 'ok', 34)}</div><h3>${t('in.doneT')}</h3>
        <p class="mut">${res.newDefs.length ? t('in.newDefs', { n: res.newDefs.length }) : t('in.noNew')}</p>
        <button class="btn wa block big" data-wa>${icon('chat', 18)} ${t('in.wa')}</button><button class="btn block" data-close>${t('btn.close')}</button></div>`);
      s.el.querySelector('[data-wa]').onclick = () => shareReport(res);
      s.el.querySelector('[data-close]').onclick = () => s.close();
    }
  });
}

/* ======================= KEROSAKAN ======================= */
let kTab = 'terbuka', kQ = '', kType = '';
export function renderKerosakan(el) {
  const hadFocus = document.activeElement && document.activeElement.id === 'kq';
  const cnt = { terbuka: 0, baru: 0, tindakan: 0, selesai: 0, semua: S.defects.length };
  S.defects.forEach(d => { cnt[d.status]++; if (d.status !== 'selesai') cnt.terbuka++; });
  const q = kQ.toLowerCase();
  const list = S.defects.filter(d => (kTab === 'semua' || d.status === kTab || (kTab === 'terbuka' && d.status !== 'selesai'))
    && (!kType || d.type === kType) && (!q || [defectTitle(d), d.item, d.assetName, d.unitName, d.catatan, d.pihak].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => kTab === 'selesai' ? (b.tarikhSelesai || '').localeCompare(a.tarikhSelesai || '') : (a.tarikh || '').localeCompare(b.tarikh || ''));
  const tabs = [['terbuka', t('ker.open')], ['baru', t('ker.baru')], ['tindakan', t('ker.tindakan')], ['selesai', t('ker.selesai')], ['semua', t('ker.all')]];
  el.innerHTML = `<div class="page wide">
    <div class="seg-tabs">${tabs.map(([k, l]) => `<button class="${kTab === k ? 'on' : ''}" data-t="${k}">${l}<b>${cnt[k]}</b></button>`).join('')}</div>
    <div class="toolbar"><label class="search-box">${icon('search', 18)}<input class="inp" id="kq" type="search" placeholder="${esc(t('ker.search'))}" value="${esc(kQ)}"></label>
      <select class="inp sel" id="kt"><option value="">${t('ker.allTypes')}</option>${TYPE_ORDER.map(ty => `<option value="${ty}" ${kType === ty ? 'selected' : ''}>${esc(typeLabel(ty))}</option>`).join('')}</select></div>
    <div class="row-btns tight"><button class="btn sm" id="csv">${icon('download', 16)} ${t('ker.csv')}</button><button class="btn sm" id="prt">${icon('printer', 16)} ${t('ker.pdf')}</button></div>
    <div class="cards grid-d">${list.map(defectCard).join('') || `<div class="empty-s">${t('none')}</div>`}</div></div>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { kTab = b.dataset.t; renderKerosakan(el); });
  const qi = el.querySelector('#kq');
  qi.oninput = () => { kQ = qi.value; renderKerosakan(el); };
  if (hadFocus) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  el.querySelector('#kt').onchange = e => { kType = e.target.value; renderKerosakan(el); };
  el.querySelectorAll('[data-defect]').forEach(b => b.onclick = () => openDefect(b.dataset.defect));
  el.querySelector('#csv').onclick = () => downloadCSV(`${t('rep.defects')}-${site() ? site().name : ''}-${today()}.csv`, [
    [t('csv.reported'), t('csv.type'), t('csv.asset'), t('csv.unit'), t('csv.item'), t('csv.note'), t('csv.status'), t('csv.party'), t('csv.actionDate'), t('csv.doneDate'), t('csv.actionNote'), t('rep.daysOpen'), t('csv.reportedBy')],
    ...list.map(d => [d.tarikh, typeLabel(d.type), d.assetName, d.unitName, defectTitle(d), d.catatan, t('ds.' + d.status), d.pihak, d.tarikhTindakan, d.tarikhSelesai, d.notaTindakan,
      d.status === 'selesai' ? '' : daysSince(d.tarikh), d.by])]);
  el.querySelector('#prt').onclick = () => {
    const filt = [tabs.find(x => x[0] === kTab)[1], kType ? typeLabel(kType) : '', kQ].filter(Boolean).join(' · ');
    printReport({
      title: t('rep.defects'), by: S.user && S.user.email,
      meta: [[t('rep.ref'), refNo(site() && site().name, 'K')], [t('rep.site'), site() ? site().name : '-'], [t('rep.filter'), filt], [t('rep.summary'), t('rep.records', { n: list.length })]],
      body: defectTable(list, true)
    });
  };
}

export function defectTable(list, withPhotos) {
  if (!list.length) return `<p class="muted">${t('rep.nil')}</p>`;
  const ph = d => [...(d.photos || []), ...(d.gambarTindakan || [])].filter(p => !String(p).startsWith('local:'))
    .map(p => `<img class="ph" src="https://drive.google.com/thumbnail?id=${encodeURIComponent(p)}&sz=w200" alt="">`).join('');
  return `<table><thead><tr><th>${t('rep.no')}</th><th>${t('csv.reported')}</th><th>${t('rep.site')}</th><th>${t('rep.item')}</th><th>${t('rep.status')}</th>${withPhotos ? `<th>${t('rep.photos')}</th>` : ''}</tr></thead><tbody>
    ${list.map((d, i) => `<tr><td class="num">${i + 1}</td><td>${fmtDate(d.tarikh)}</td><td>${esc(d.assetName)}${d.unitName ? '<br><span class="muted">' + esc(d.unitName) + '</span>' : ''}</td>
      <td><b>${esc(defectTitle(d))}</b>${d.catatan ? '<br>' + esc(d.catatan) : ''}${d.pihak ? `<br><span class="muted">${t('csv.party')}: ${esc(d.pihak)}</span>` : ''}</td>
      <td class="${d.status === 'selesai' ? 'good' : d.status === 'baru' ? 'bad' : ''}">${t('ds.' + d.status)}${d.tarikhSelesai ? '<br>' + fmtDate(d.tarikhSelesai) : d.status !== 'selesai' ? '<br><span class="muted">' + t('days', { n: daysSince(d.tarikh) }) + '</span>' : ''}</td>
      ${withPhotos ? `<td>${ph(d)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}

/* ======================= Defect detail ======================= */
export function openDefect(id) {
  const s = liveSheet(() => {
    const d = S.defects.find(x => x.id === id); if (!d) return null;
    const age = daysSince(d.tarikh);
    return `<div class="det-h">${tIco(d.type, true)}<div><h3>${esc(defectTitle(d))}</h3>
        <span class="mut">${esc(d.assetName)}${d.unitName ? ' · ' + esc(d.unitName) : ''}</span></div>${dpill(d)}</div>
      ${d.catatan ? `<p class="note">${esc(d.catatan)}</p>` : ''}
      <div class="pics">${thumbs(d.photos)}</div>
      <ol class="tl">
        <li class="on"><b>${t('d.reported')}</b> ${fmtDate(d.tarikh)} · ${esc(d.by || '-')}${d.source === 'qr' ? ' (QR)' : ''}${d.status !== 'selesai' ? ` · <span class="${age > 14 ? 'bad-t' : ''}">${t('d.ago', { n: age })}</span>` : ''}</li>
        <li class="${d.tarikhTindakan ? 'on' : ''}"><b>${t('d.action')}</b> ${d.tarikhTindakan ? fmtDate(d.tarikhTindakan) : '—'}${d.pihak ? ' · ' + esc(d.pihak) : ''}${d.notaTindakan ? '<br>' + esc(d.notaTindakan) : ''}</li>
        <li class="${d.status === 'selesai' ? 'on' : ''}"><b>${t('d.done')}</b> ${d.tarikhSelesai ? fmtDate(d.tarikhSelesai) : '—'}<div class="pics">${thumbs(d.gambarTindakan)}</div></li>
      </ol>
      <div class="row-btns">
        ${d.status === 'baru' ? `<button class="btn primary" data-start>${icon('wrench', 17)} ${t('d.start')}</button>` : ''}
        ${d.status !== 'selesai' ? `<button class="btn good" data-done>${icon('ok', 17)} ${t('d.finish')}</button>` : `<button class="btn" data-reopen>${icon('undo', 17)} ${t('d.reopen')}</button>`}
        <button class="btn wa" data-wa>${icon('chat', 17)} WhatsApp</button>
        <button class="btn" data-goto>${icon('pin', 17)} ${t('d.goto')}</button>
        <button class="btn danger" data-del>${icon('trash', 17)} ${t('d.del')}</button></div>`;
  });
  s.el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = S.defects.find(x => x.id === id); if (!d) return;
    if (b.hasAttribute('data-start')) {
      const f = openSheet(`<h3>${t('d.start')}</h3><label class="lbl">${t('d.pihak')}</label><input class="inp" id="p" value="${esc(d.pihak || '')}">
        <label class="lbl">${t('d.nota')}</label><input class="inp" id="n"><button class="btn primary block big" id="ok">${icon('check', 18)} ${t('btn.save')}</button>`);
      f.el.querySelector('#ok').onclick = () => { startAction(d, f.el.querySelector('#p').value.trim(), f.el.querySelector('#n').value.trim()); f.close(); toast(t('d.started'), 'ok'); };
    } else if (b.hasAttribute('data-done')) doneSheet(d);
    else if (b.hasAttribute('data-reopen')) { reopen(d); toast(t('d.reopened')); }
    else if (b.hasAttribute('data-wa')) {
      const L = REPORT_LANG;
      openWhatsApp(`*${tr(L, 'wa.defect')}* — ${site() ? site().name : ''}\n📍 ${d.assetName}${d.unitName ? ' • ' + d.unitName : ''}\n⚠️ ${defectTitle(d, L)}${d.catatan ? '\n' + tr(L, 'wa.note') + ': ' + d.catatan : ''}\n📅 ${fmtDate(d.tarikh)} · ${tr(L, 'ds.' + d.status)}` +
        (d.photos || []).filter(p => !String(p).startsWith('local:')).map(p => '\nhttps://drive.google.com/file/d/' + p + '/view').join(''));
    }
    else if (b.hasAttribute('data-goto')) { s.close(); setTimeout(() => d.unitId && unitById(d.unitId) ? openUnit(d.unitId) : assetById(d.assetId) ? openAsset(d.assetId) : toast(t('d.assetGone')), 220); }
    else if (b.hasAttribute('data-del') && await confirmBox(t('d.delAsk'), t('btn.delete'), true)) { removeDefect(d); toast(t('d.removed')); }
  });
}

function doneSheet(d) {
  const blobs = [];
  const f = openSheet(`<h3>${t('d.finish')}</h3><label class="lbl">${t('d.dateDone')}</label>
    <input class="inp" type="date" id="dt" value="${today()}" min="${d.tarikh || ''}" max="${today()}">
    <label class="lbl">${t('d.notaT')}</label><input class="inp" id="n" value="${esc(d.notaTindakan || '')}">
    <label class="lbl">${t('d.proof')}</label><div class="pics" id="pp"></div><button class="btn sm" id="pic">${icon('camera', 16)} ${t('d.addPhoto')}</button>
    <button class="btn good block big" id="ok">${icon('ok', 18)} ${t('d.finish')}</button>`);
  f.el.querySelector('#pic').onclick = async () => {
    const file = await pickPhoto(); if (!file) return;
    blobs.push(await compressImage(file));
    f.el.querySelector('#pp').innerHTML = blobs.map(b => `<span class="thumb"><img src="${URL.createObjectURL(b)}" alt=""></span>`).join('');
  };
  f.el.querySelector('#ok').onclick = async () => {
    const dt = f.el.querySelector('#dt').value || today();
    if (dt > today() || (d.tarikh && dt < d.tarikh)) { toast(t('d.badDate'), 'bad'); return; }
    const refs = [];
    for (const b of blobs) refs.push(await addPhoto(b, { path: 'defects/' + d.id, field: 'gambarTindakan', mode: 'array' }));
    finish(d, dt, f.el.querySelector('#n').value.trim(), [...(d.gambarTindakan || []), ...refs]);
    f.close(); toast(t('ds.selesai'), 'ok');
  };
}
