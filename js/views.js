import { fb } from './db.js';
import { S, site, assetById, unitById, unitsOf, nameOf, openDefects, defectsOf, targets, checkedThisMonth, openCount,
  assetStatus, expiries, createAsset, addUnit, updateDoc, deleteAsset, deleteUnit, startAction, finish, reopen, removeDefect, addSite } from './store.js';
import { types, typeOf, TYPE_ORDER, itemsOf } from './types.js';
import { esc, today, thisMonth, monthName, fmtDate, daysSince, openSheet, confirmBox, toast, downloadCSV, compressImage, pickPhoto, openWhatsApp } from './util.js';
import { hydrate, thumbs, addPhoto } from './photos.js';
import { renderInspect, shareReport } from './inspect.js';
import { showQR } from './qrprint.js';

const STATUS = {
  rosak: { l: 'Ada kerosakan', i: '⚠️', c: 'bad' },
  belum: { l: 'Belum disemak', i: '⏳', c: 'warn' },
  ok: { l: 'Baik', i: '✅', c: 'good' }
};
const DSTAT = { baru: { l: 'Baru', c: 'bad', i: '🔴' }, tindakan: { l: 'Dalam tindakan', c: 'warn', i: '🛠️' }, selesai: { l: 'Selesai', c: 'good', i: '✅' } };
const pill = s => `<span class="pill ${STATUS[s].c}">${STATUS[s].i} ${STATUS[s].l}</span>`;
const dpill = d => `<span class="pill ${DSTAT[d.status].c}">${DSTAT[d.status].i} ${DSTAT[d.status].l}</span>`;

/* detail sheets that redraw themselves when data changes */
const live = new Set();
export function refreshSheets() { live.forEach(f => f()); }
function liveSheet(drawFn, opts = {}) {
  const s = openSheet('', { ...opts, onClose: () => live.delete(redraw) });
  function redraw() {
    const ae = document.activeElement;
    if (ae && s.el.contains(ae) && /INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return; // don't wipe what is being typed
    const html = drawFn(s); if (html === null) { s.close(); return; } s.set(html); hydrate(s.el); }
  live.add(redraw); redraw();
  return s;
}

export function renderNoSite(el) {
  el.innerHTML = `<div class="empty"><div class="big-ico">🌴</div><h2>Selamat datang</h2>
    <p class="mut">Mula dengan menambah lokasi pertama (cth LP2). Atau import data dari app Estate-Perumahan di <b>Lagi → Import</b>.</p>
    <div class="row-in"><input class="inp" id="ns" placeholder="Nama lokasi, cth LP2"><button class="btn primary" id="nsb">Tambah</button></div>
    <button class="btn block" onclick="go('lagi')">☰ Lagi (Import, tetapan)</button></div>`;
  el.querySelector('#nsb').onclick = () => { const n = el.querySelector('#ns').value.trim(); if (n) addSite(n); };
}

/* ======================= UTAMA (dashboard) ======================= */
export function renderUtama(el) {
  const m = thisMonth();
  const allT = S.assets.flatMap(targets);
  const done = allT.filter(t => checkedThisMonth(t.doc)).length;
  const pct = allT.length ? Math.round(done / allT.length * 100) : 0;
  const open = openDefects().sort((a, b) => (a.tarikh || '').localeCompare(b.tarikh || ''));
  const old = open.filter(d => daysSince(d.tarikh) > 14).length;
  const fixed = S.defects.filter(d => d.status === 'selesai' && (d.tarikhSelesai || '').startsWith(m)).length;
  const rumahUnits = S.units.filter(u => (assetById(u.assetId) || {}).type === 'rumah');
  const people = rumahUnits.reduce((a, u) => a + (parseInt(u.bil) || 0), 0);
  const kosong = rumahUnits.filter(u => !String(u.penghuni || '').trim()).length;
  const exp = expiries(30);
  const notDone = S.assets.map(a => ({ a, left: targets(a).filter(t => !checkedThisMonth(t.doc)).length, all: targets(a).length }))
    .filter(x => x.left).sort((x, y) => y.left - x.left);
  const loading = !S.loaded.assets || !S.loaded.defects;

  el.innerHTML = `<div class="page">
    <div class="hello"><h2>${esc(site() ? site().name : '')}</h2><span class="mut">${monthName(m)}</span></div>
    ${loading ? '<div class="loading">Memuatkan data…</div>' : ''}
    <div class="tiles">
      <button class="tile" onclick="go('kerosakan')"><span class="t-l">Kerosakan terbuka</span><span class="t-v">${open.length}</span>
        <span class="t-s ${old ? 'bad-t' : ''}">${old ? '⚠️ ' + old + ' lebih 14 hari' : 'Tiada yang lama'}</span></button>
      <button class="tile" data-go="belum"><span class="t-l">Semakan bulan ini</span><span class="t-v">${pct}%</span>
        <span class="bar"><i style="width:${pct}%"></i></span><span class="t-s">${done} / ${allT.length} disemak</span></button>
      <div class="tile"><span class="t-l">Siap dibaiki (${monthName(m)})</span><span class="t-v">${fixed}</span><span class="t-s">kerosakan selesai</span></div>
      <div class="tile"><span class="t-l">Penghuni</span><span class="t-v">${people}</span><span class="t-s">${rumahUnits.length} pintu · ${kosong} kosong</span></div>
    </div>

    ${open.length ? `<h3 class="sec">Perlu perhatian <span class="mut">(paling lama dahulu)</span></h3>
    <div class="cards">${open.slice(0, 6).map(defectCard).join('')}</div>
    ${open.length > 6 ? `<button class="btn block" onclick="go('kerosakan')">Lihat semua ${open.length} kerosakan →</button>` : ''}` : ''}

    ${exp.length ? `<h3 class="sec">Tamat tempoh ≤ 30 hari</h3><div class="cards">${exp.map(x => `
      <button class="card" data-asset="${x.asset.id}"><span class="c-ico">${typeOf(x.asset).icon}</span>
      <span class="c-main"><b>${esc(nameOf(x.asset))}</b><span class="mut">${esc(x.label)} · ${fmtDate(x.date)}</span></span>
      <span class="pill ${x.left < 0 ? 'bad' : 'warn'}">${x.left < 0 ? '⛔ Tamat ' + (-x.left) + ' hari' : '⏰ ' + x.left + ' hari lagi'}</span></button>`).join('')}</div>` : ''}

    <h3 class="sec" id="belum">Belum disemak bulan ini</h3>
    <div class="cards">${notDone.length ? notDone.slice(0, 12).map(x => `
      <button class="card" data-asset="${x.a.id}"><span class="c-ico">${typeOf(x.a).icon}</span>
      <span class="c-main"><b>${esc(nameOf(x.a))}</b><span class="mut">${typeOf(x.a).units ? x.left + ' / ' + x.all + ' ' + typeOf(x.a).unitLabel.toLowerCase() + ' belum' : typeOf(x.a).label}</span></span>
      <span class="pill warn">⏳ Belum</span></button>`).join('') : `<div class="ok-box">✅ Semua aset sudah disemak bulan ini</div>`}</div>
    ${notDone.length > 12 ? `<button class="btn block" onclick="go('aset',{f:'belum'})">Lihat semua ${notDone.length} →</button>` : ''}

    <h3 class="sec">Ikut jenis aset</h3>
    <div class="type-rows">${TYPE_ORDER.map(t => {
      const as = S.assets.filter(a => a.type === t); if (!as.length) return '';
      const c = { ok: 0, belum: 0, rosak: 0 }; as.forEach(a => c[assetStatus(a)]++);
      return `<button class="type-row" data-type="${t}"><span>${types()[t].icon} ${esc(types()[t].label)}</span><b>${as.length}</b>
        <span class="mini"><span class="good-t">✅ ${c.ok}</span><span class="warn-t">⏳ ${c.belum}</span><span class="bad-t">⚠️ ${c.rosak}</span></span></button>`;
    }).join('') || '<p class="mut">Belum ada aset. Pergi ke tab Aset untuk tambah.</p>'}</div>
  </div>`;
  el.querySelectorAll('[data-asset]').forEach(b => b.onclick = () => openAsset(b.dataset.asset));
  el.querySelectorAll('[data-defect]').forEach(b => b.onclick = () => openDefect(b.dataset.defect));
  el.querySelectorAll('[data-type]').forEach(b => b.onclick = () => window.go('aset', { f: b.dataset.type }));
  const bt = el.querySelector('[data-go="belum"]'); if (bt) bt.onclick = () => el.querySelector('#belum').scrollIntoView({ behavior: 'smooth' });
  hydrate(el);
}

function defectCard(d) {
  const age = daysSince(d.tarikh);
  return `<button class="card" data-defect="${d.id}"><span class="c-ico">${(types()[d.type] || {}).icon || '⚠️'}</span>
    <span class="c-main"><b>${esc(d.item)}</b><span class="mut">${esc(d.assetName)}${d.unitName ? ' · ' + esc(d.unitName) : ''} · ${fmtDate(d.tarikh)}</span></span>
    <span class="c-r">${dpill(d)}${d.status !== 'selesai' ? `<span class="age ${age > 14 ? 'bad-t' : ''}">${age} hari</span>` : ''}</span></button>`;
}

/* ======================= ASET (list) ======================= */
let aF = 'semua', aQ = '';
export function renderAset(el, opts) {
  if (opts && opts.f) aF = opts.f;
  const hadFocus = document.activeElement && document.activeElement.id === 'aq';
  const chips = [['semua', 'Semua'], ['rosak', '⚠️ Rosak'], ['belum', '⏳ Belum semak'], ...TYPE_ORDER.filter(t => S.assets.some(a => a.type === t)).map(t => [t, types()[t].icon + ' ' + types()[t].label])];
  const q = aQ.toLowerCase();
  const list = S.assets.filter(a => {
    if (['rosak', 'belum'].includes(aF) ? assetStatus(a) !== aF : (aF !== 'semua' && a.type !== aF)) return false;
    if (!q) return true;
    const hay = [nameOf(a), typeOf(a).label, ...Object.values(a.info || {}), ...unitsOf(a.id).flatMap(u => [u.name, u.penghuni])].join(' ').toLowerCase();
    return hay.includes(q);
  }).sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }));

  el.innerHTML = `<div class="page">
    <input class="inp search" id="aq" type="search" placeholder="🔍 Cari nama, penghuni, no. pendaftaran…" value="${esc(aQ)}">
    <div class="chips">${chips.map(([k, l]) => `<button class="chip ${aF === k ? 'on' : ''}" data-f="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="cards">${list.map(a => {
      const t = typeOf(a), us = unitsOf(a.id);
      const sub = t.units ? `${us.length} ${t.unitLabel.toLowerCase()} · ${us.reduce((x, u) => x + (parseInt(u.bil) || 0), 0)} orang`
        : [a.info && (a.info.noDaftar || a.info.jenis), t.label].filter(Boolean).join(' · ');
      return `<button class="card" data-asset="${a.id}"><span class="c-ico" style="--tc:${t.color}">${t.icon}</span>
        <span class="c-main"><b>${esc(nameOf(a))}</b><span class="mut">${esc(sub)}</span></span>${pill(assetStatus(a))}</button>`;
    }).join('') || '<div class="empty-s">Tiada aset dijumpai.</div>'}</div>
    <button class="fab" id="addA">＋ Tambah aset</button></div>`;
  const qi = el.querySelector('#aq');
  qi.oninput = () => { aQ = qi.value; renderAset(el); };
  if (hadFocus) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { aF = b.dataset.f; renderAset(el); });
  el.querySelectorAll('[data-asset]').forEach(b => b.onclick = () => openAsset(b.dataset.asset));
  el.querySelector('#addA').onclick = () => newAssetSheet();
}

export function newAssetSheet(pos, preType) {
  const s = openSheet(`<h3>Tambah aset</h3>
    <div class="type-pick">${TYPE_ORDER.map(t => `<button class="tp ${t === (preType || 'rumah') ? 'on' : ''}" data-t="${t}"><span>${types()[t].icon}</span>${esc(types()[t].label)}</button>`).join('')}</div>
    <label class="lbl">Nama</label><input class="inp" id="nn" placeholder="cth Blok A, Pejabat Ladang, Lori BKA 1234">
    <div id="uc"><label class="lbl">Bilangan pintu / unit</label><input class="inp" id="nu" type="number" min="0" max="60" value="6"></div>
    <button class="btn primary block big" id="ok">Tambah</button>`);
  let t = preType || 'rumah';
  const sync = () => { s.el.querySelector('#uc').hidden = !types()[t].units; s.el.querySelectorAll('.tp').forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
  s.el.querySelectorAll('.tp').forEach(b => b.onclick = () => { t = b.dataset.t; sync(); });
  sync();
  s.el.querySelector('#ok').onclick = () => {
    const n = s.el.querySelector('#nn').value.trim();
    const u = Math.max(0, Math.min(60, parseInt(s.el.querySelector('#nu').value) || 0));
    const place = pos || (types()[t].onMap ? nextSpot() : null);
    const id = createAsset(t, n, types()[t].units ? u : 0, place);
    s.close(); toast('Aset ditambah'); setTimeout(() => openAsset(id), 250);
  };
}
function nextSpot() {
  const placed = S.assets.filter(a => a.x != null);
  const maxY = placed.length ? Math.max(...placed.map(a => a.y + (a.h || 80))) : 0;
  return { x: 40, y: maxY + 40 };
}

/* ======================= ASSET detail ======================= */
export function openAsset(id) {
  liveSheet(() => {
    const a = assetById(id); if (!a) return null;
    const t = typeOf(a), st = assetStatus(a);
    const hist = defectsOf(a.id).sort((x, y) => (y.tarikh || '').localeCompare(x.tarikh || ''));
    const us = unitsOf(a.id);
    return `<div class="det-h"><span class="c-ico big" style="--tc:${t.color}">${t.icon}</span>
        <div><h3>${esc(nameOf(a))}</h3><span class="mut">${esc(t.label)}</span></div>${pill(st)}</div>
      ${t.fields.length ? `<div class="kv">${t.fields.map(([k, l, kind]) => {
        const v = (a.info || {})[k]; if (!v) return '';
        const left = kind === 'date' ? -daysSince(v) : null;
        return `<div><span>${esc(l)}</span><b>${kind === 'date' ? fmtDate(v) + (left <= 30 ? ` <span class="${left < 0 ? 'bad-t' : 'warn-t'}">(${left < 0 ? 'tamat' : left + ' hari'})</span>` : '') : esc(v)}</b></div>`;
      }).join('')}</div>` : ''}
      ${t.units ? `<h4 class="sec-t">${esc(t.unitLabel)} (${us.length})</h4>
        <div class="units">${us.map(u => {
          const s2 = openCount(u) ? 'rosak' : checkedThisMonth(u) ? 'ok' : 'belum';
          return `<button class="unit ${STATUS[s2].c}" data-unit="${u.id}"><b>${esc(u.name)}</b><span>${esc(u.penghuni || 'Kosong')}${u.bil ? ' · ' + esc(u.bil) + ' org' : ''}</span><i>${STATUS[s2].i}</i></button>`;
        }).join('')}<button class="unit add" data-addunit>＋ Tambah</button></div>`
        : `<div class="row-btns"><button class="btn primary big" data-semak>📝 Semak sekarang</button><button class="btn" data-qr>📱 Kod QR</button></div>
          ${checkedThisMonth(a) ? `<p class="mut">Disemak ${fmtDate(a.semak.at)} oleh ${esc(a.semak.by || '-')}</p>` : ''}`}
      <h4 class="sec-t">Rekod kerosakan (${hist.length})</h4>
      <div class="cards">${hist.slice(0, 20).map(defectCard).join('') || '<div class="empty-s">Tiada rekod.</div>'}</div>
      <div class="row-btns"><button class="btn" data-edit>✏️ Edit</button>
        ${t.onMap ? `<button class="btn" data-map>🗺️ ${a.x != null ? 'Lihat di pelan' : 'Letak di pelan'}</button>` : ''}
        <button class="btn danger" data-del>🗑️ Padam</button></div>`;
  }, { full: true }).el.addEventListener('click', e => {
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
    } else if (b.hasAttribute('data-del')) confirmBox(`Padam "${nameOf(a)}"${unitsOf(id).length ? ' dan semua pintunya' : ''}? Rekod kerosakan tetap disimpan.`, 'Padam', true)
      .then(ok => { if (ok) { deleteAsset(id); toast('Dipadam'); } });
  });
}

function editAsset(a) {
  const t = typeOf(a);
  const s = openSheet(`<h3>Edit ${esc(t.label)}</h3>
    <label class="lbl">Nama</label><input class="inp" id="en" value="${esc(a.name || '')}">
    ${t.fields.map(([k, l, kind]) => `<label class="lbl">${esc(l)}</label><input class="inp" data-k="${k}" type="${kind}" value="${esc((a.info || {})[k] || '')}">`).join('')}
    <button class="btn primary block big" id="sv">Simpan</button>`);
  s.el.querySelector('#sv').onclick = () => {
    const info = {}; s.el.querySelectorAll('[data-k]').forEach(i => info[i.dataset.k] = i.value.trim());
    updateDoc('assets/' + a.id, { name: s.el.querySelector('#en').value.trim(), info });
    s.close(); toast('Disimpan');
  };
}

/* ======================= UNIT (pintu) ======================= */
export function openUnit(id) {
  const us = liveSheet(() => {
    const u = unitById(id); if (!u) return null;
    const a = assetById(u.assetId); if (!a) return null;
    const hist = defectsOf(a.id, u.id).sort((x, y) => (y.tarikh || '').localeCompare(x.tarikh || ''));
    const s2 = openCount(u) ? 'rosak' : checkedThisMonth(u) ? 'ok' : 'belum';
    const sm = checkedThisMonth(u) ? u.semak : null;
    const items = itemsOf(a.type);
    return `<div class="det-h"><span class="c-ico big">${typeOf(a).icon}</span><div><h3>${esc(u.name)}</h3><span class="mut">${esc(nameOf(a))}</span></div>${pill(s2)}</div>
      <div class="grid2"><div><label class="lbl">Nama pintu</label><input class="inp" data-f="name" value="${esc(u.name)}"></div>
        <div><label class="lbl">Bil. penghuni</label><input class="inp" data-f="bil" type="number" min="0" value="${esc(u.bil || '')}"></div></div>
      <label class="lbl">Penghuni (nama)</label><input class="inp" data-f="penghuni" value="${esc(u.penghuni || '')}" placeholder="Kosong">
      <div class="row-btns"><button class="btn primary big" data-semak>📝 Semak sekarang</button><button class="btn" data-qr>📱 Kod QR</button></div>
      ${sm ? `<div class="semak-sum"><b>Semakan ${monthName(sm.month)}</b> · ${fmtDate(sm.at)} · ${esc(sm.by || '-')}
        <div class="sum-items">${items.filter(i => sm.items && sm.items[i.key]).map(i => `<span class="si ${sm.items[i.key].s}">${sm.items[i.key].s === 'ok' ? '✓' : sm.items[i.key].s === 'rosak' ? '✕' : '–'} ${esc(i.label)}</span>`).join('')}</div></div>` : ''}
      <h4 class="sec-t">Rekod kerosakan (${hist.length})</h4>
      <div class="cards">${hist.slice(0, 20).map(defectCard).join('') || '<div class="empty-s">Tiada rekod.</div>'}</div>
      <button class="btn danger block" data-del>🗑️ Padam pintu ini</button>`;
  }, { full: true });
  us.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const u = unitById(id), a = u && assetById(u.assetId); if (!a) return;
    if (b.dataset.defect) openDefect(b.dataset.defect);
    else if (b.hasAttribute('data-semak')) openInspect(a, { kind: 'unit', doc: u });
    else if (b.hasAttribute('data-qr')) showQR(a, u);
    else if (b.hasAttribute('data-del')) confirmBox(`Padam ${u.name}? Rekod kerosakan tetap disimpan.`, 'Padam', true).then(ok => { if (ok) { deleteUnit(id); toast('Dipadam'); } });
  });
  // inputs save when you leave the field (no Save button needed)
  us.el.addEventListener('change', e => {
    const f = e.target.dataset.f; if (!f) return;
    updateDoc('units/' + id, { [f]: e.target.value.trim() }); toast('Disimpan');
  });
}

/* ======================= Inspection sheet ======================= */
export function openInspect(asset, target) {
  const s = openSheet(`<div class="det-h"><span class="c-ico big">${typeOf(asset).icon}</span><div><h3>${esc(target.kind === 'unit' ? target.doc.name : nameOf(asset))}</h3>
    <span class="mut">${esc(target.kind === 'unit' ? nameOf(asset) : typeOf(asset).label)}</span></div></div><div id="insp"></div>`, { full: true });
  renderInspect(s.el.querySelector('#insp'), {
    asset, target, mode: 'app', by: S.user ? S.user.email : '', siteName: site() ? site().name : '', defects: S.defects,
    onSaved: res => {
      s.set(`<div class="done-box"><div class="big-ico">${res.newDefs.length ? '⚠️' : '✅'}</div><h3>Semakan disimpan</h3>
        <p class="mut">${res.newDefs.length ? res.newDefs.length + ' kerosakan baru direkod.' : 'Tiada kerosakan baru.'}</p>
        <button class="btn wa block big" data-wa>📤 Hantar ke WhatsApp</button><button class="btn block" data-close>Tutup</button></div>`);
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
    && (!kType || d.type === kType) && (!q || [d.item, d.assetName, d.unitName, d.catatan, d.pihak].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => kTab === 'selesai' ? (b.tarikhSelesai || '').localeCompare(a.tarikhSelesai || '') : (a.tarikh || '').localeCompare(b.tarikh || ''));
  const tabs = [['terbuka', 'Terbuka'], ['baru', 'Baru'], ['tindakan', 'Tindakan'], ['selesai', 'Selesai'], ['semua', 'Semua']];
  el.innerHTML = `<div class="page">
    <div class="chips">${tabs.map(([k, l]) => `<button class="chip ${kTab === k ? 'on' : ''}" data-t="${k}">${l} <b>${cnt[k]}</b></button>`).join('')}</div>
    <div class="row-in"><input class="inp search" id="kq" type="search" placeholder="🔍 Cari…" value="${esc(kQ)}">
      <select class="inp" id="kt" style="max-width:40%"><option value="">Semua jenis</option>${TYPE_ORDER.map(t => `<option value="${t}" ${kType === t ? 'selected' : ''}>${types()[t].icon} ${esc(types()[t].label)}</option>`).join('')}</select></div>
    <div class="cards">${list.map(defectCard).join('') || '<div class="empty-s">Tiada rekod.</div>'}</div>
    <div class="row-btns"><button class="btn" id="csv">⬇️ Excel (CSV)</button><button class="btn" id="prt">🖨️ Cetak / PDF</button></div></div>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { kTab = b.dataset.t; renderKerosakan(el); });
  const qi = el.querySelector('#kq');
  qi.oninput = () => { kQ = qi.value; renderKerosakan(el); };
  if (hadFocus) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
  el.querySelector('#kt').onchange = e => { kType = e.target.value; renderKerosakan(el); };
  el.querySelectorAll('[data-defect]').forEach(b => b.onclick = () => openDefect(b.dataset.defect));
  el.querySelector('#csv').onclick = () => downloadCSV(`Kerosakan-${site() ? site().name : ''}-${today()}.csv`, [
    ['Tarikh lapor', 'Jenis', 'Aset', 'Pintu', 'Item', 'Catatan', 'Status', 'Pihak', 'Tarikh tindakan', 'Tarikh selesai', 'Nota tindakan', 'Hari terbuka', 'Dilapor oleh'],
    ...list.map(d => [d.tarikh, (types()[d.type] || {}).label, d.assetName, d.unitName, d.item, d.catatan, DSTAT[d.status].l, d.pihak, d.tarikhTindakan, d.tarikhSelesai, d.notaTindakan,
      d.status === 'selesai' ? '' : daysSince(d.tarikh), d.by])]);
  el.querySelector('#prt').onclick = () => printDefects(list);
}

function printDefects(list) {
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>Kerosakan ${esc(site() ? site().name : '')}</title><style>
    body{font:12px system-ui;margin:16px}h2{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:10px}
    th,td{border:1px solid #ccc;padding:5px;text-align:left;vertical-align:top}th{background:#eef3ef}img{width:70px;height:70px;object-fit:cover;margin:1px}</style></head><body>
    <h2>Senarai Kerosakan — ${esc(site() ? site().name : '')}</h2><div>Dicetak ${fmtDate(today())} · ${list.length} rekod</div>
    <table><tr><th>#</th><th>Tarikh</th><th>Lokasi</th><th>Item / Catatan</th><th>Status</th><th>Gambar</th></tr>
    ${list.map((d, i) => `<tr><td>${i + 1}</td><td>${fmtDate(d.tarikh)}</td><td>${esc(d.assetName)}${d.unitName ? '<br>' + esc(d.unitName) : ''}</td>
      <td><b>${esc(d.item)}</b>${d.catatan ? '<br>' + esc(d.catatan) : ''}${d.pihak ? '<br>Pihak: ' + esc(d.pihak) : ''}</td>
      <td>${DSTAT[d.status].l}${d.tarikhSelesai ? '<br>' + fmtDate(d.tarikhSelesai) : ''}</td>
      <td>${[...(d.photos || []), ...(d.gambarTindakan || [])].filter(p => !String(p).startsWith('local:')).map(p => `<img src="https://drive.google.com/thumbnail?id=${p}&sz=w200">`).join('')}</td></tr>`).join('')}
    </table><script>setTimeout(()=>print(),1200)<\/script></body></html>`);
  w.document.close();
}

/* ======================= Defect detail ======================= */
export function openDefect(id) {
  const s = liveSheet(() => {
    const d = S.defects.find(x => x.id === id); if (!d) return null;
    const age = daysSince(d.tarikh);
    return `<div class="det-h"><span class="c-ico big">${(types()[d.type] || {}).icon || '⚠️'}</span><div><h3>${esc(d.item)}</h3>
        <span class="mut">${esc(d.assetName)}${d.unitName ? ' · ' + esc(d.unitName) : ''}</span></div>${dpill(d)}</div>
      ${d.catatan ? `<p class="note">${esc(d.catatan)}</p>` : ''}
      <div class="pics">${thumbs(d.photos)}</div>
      <ol class="tl">
        <li class="on"><b>Dilaporkan</b> ${fmtDate(d.tarikh)} · ${esc(d.by || '-')}${d.source === 'qr' ? ' (QR)' : ''}${d.status !== 'selesai' ? ` · <span class="${age > 14 ? 'bad-t' : ''}">${age} hari lalu</span>` : ''}</li>
        <li class="${d.tarikhTindakan ? 'on' : ''}"><b>Tindakan</b> ${d.tarikhTindakan ? fmtDate(d.tarikhTindakan) : '—'}${d.pihak ? ' · ' + esc(d.pihak) : ''}${d.notaTindakan ? '<br>' + esc(d.notaTindakan) : ''}</li>
        <li class="${d.status === 'selesai' ? 'on' : ''}"><b>Selesai</b> ${d.tarikhSelesai ? fmtDate(d.tarikhSelesai) : '—'}<div class="pics">${thumbs(d.gambarTindakan)}</div></li>
      </ol>
      <div class="row-btns">
        ${d.status === 'baru' ? '<button class="btn primary" data-start>🛠️ Mula tindakan</button>' : ''}
        ${d.status !== 'selesai' ? '<button class="btn good" data-done>✅ Selesai</button>' : '<button class="btn" data-reopen>↩ Buka semula</button>'}
        <button class="btn wa" data-wa>📤 WhatsApp</button>
        <button class="btn" data-goto>📍 Aset</button>
        <button class="btn danger" data-del>🗑️ Padam rekod</button></div>`;
  }, { full: false });
  s.el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = S.defects.find(x => x.id === id); if (!d) return;
    if (b.hasAttribute('data-start')) {
      const f = openSheet(`<h3>Mula tindakan</h3><label class="lbl">Pihak / kontraktor</label><input class="inp" id="p" value="${esc(d.pihak || '')}">
        <label class="lbl">Nota</label><input class="inp" id="n"><button class="btn primary block big" id="ok">Simpan</button>`);
      f.el.querySelector('#ok').onclick = () => { startAction(d, f.el.querySelector('#p').value.trim(), f.el.querySelector('#n').value.trim()); f.close(); toast('Status: Dalam tindakan'); };
    } else if (b.hasAttribute('data-done')) doneSheet(d);
    else if (b.hasAttribute('data-reopen')) { reopen(d); toast('Dibuka semula'); }
    else if (b.hasAttribute('data-wa')) openWhatsApp(`*KEROSAKAN* — ${site() ? site().name : ''}\n📍 ${d.assetName}${d.unitName ? ' • ' + d.unitName : ''}\n⚠️ ${d.item}${d.catatan ? '\nCatatan: ' + d.catatan : ''}\n📅 ${fmtDate(d.tarikh)} · ${DSTAT[d.status].l}` +
      (d.photos || []).filter(p => !String(p).startsWith('local:')).map(p => '\n📷 https://drive.google.com/file/d/' + p + '/view').join(''));
    else if (b.hasAttribute('data-goto')) { s.close(); setTimeout(() => d.unitId && unitById(d.unitId) ? openUnit(d.unitId) : assetById(d.assetId) ? openAsset(d.assetId) : toast('Aset sudah dipadam'), 220); }
    else if (b.hasAttribute('data-del') && await confirmBox('Padam rekod ini selamanya (termasuk gambar)?', 'Padam', true)) { removeDefect(d); toast('Rekod dipadam'); }
  });
}

function doneSheet(d) {
  const blobs = [];
  const f = openSheet(`<h3>Tandakan selesai</h3><label class="lbl">Tarikh siap</label>
    <input class="inp" type="date" id="dt" value="${today()}" min="${d.tarikh || ''}" max="${today()}">
    <label class="lbl">Nota tindakan</label><input class="inp" id="n" value="${esc(d.notaTindakan || '')}">
    <label class="lbl">Gambar bukti tindakan</label><div class="pics" id="pp"></div><button class="btn sm" id="pic">📷 Tambah gambar</button>
    <button class="btn good block big" id="ok">✅ Selesai</button>`);
  f.el.querySelector('#pic').onclick = async () => {
    const file = await pickPhoto(); if (!file) return;
    blobs.push(await compressImage(file));
    f.el.querySelector('#pp').innerHTML = blobs.map(b => `<span class="thumb"><img src="${URL.createObjectURL(b)}"></span>`).join('');
  };
  f.el.querySelector('#ok').onclick = async () => {
    const dt = f.el.querySelector('#dt').value || today();
    if (dt > today() || (d.tarikh && dt < d.tarikh)) { toast('Tarikh tidak sah', 'bad'); return; }
    const refs = [];
    for (const b of blobs) refs.push(await addPhoto(b, { path: 'defects/' + d.id, field: 'gambarTindakan', mode: 'array' }));
    finish(d, dt, f.el.querySelector('#n').value.trim(), [...(d.gambarTindakan || []), ...refs]);
    f.close(); toast('Selesai ✓', 'ok');
  };
}
