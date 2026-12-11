import { fb, configured, useDemo } from './db.js';
import { PHOTO_URL } from './config.js';
import { S, site, renameSite, targets, unitsOf, nameOf, assetById, checkedThisMonth } from './store.js';
import { types, typeOf, TYPE_ORDER, DEFAULT_TYPES, keyFromLabel, itemsOf } from './types.js';
import { esc, today, thisMonth, monthName, fmtDate, openSheet, confirmBox, toast, downloadCSV } from './util.js';
import { driveReady, pendingCount, flush, addPhoto } from './photos.js';
import { printLabels } from './qrprint.js';

let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

export async function renderLagi(el) {
  const waiting = await pendingCount();
  el.innerHTML = `<div class="page">
    <div class="card static"><span class="c-ico">👤</span><span class="c-main"><b>${esc(S.user ? S.user.email : '')}</b>
      <span class="mut">${fb.isDemo ? '🧪 Mod Demo — data di telefon ini sahaja' : 'Firebase disambung'}</span></span>
      <button class="btn sm" id="out">Log keluar</button></div>

    <div class="card static"><span class="c-ico">🖼️</span><span class="c-main"><b>Gambar</b>
      <span class="mut">${driveReady() ? 'Disimpan ke Google Drive' : fb.isDemo ? 'Disimpan di telefon (demo)' : '⚠️ PHOTO_URL belum diisi: gambar kekal di telefon ini sahaja'}${waiting ? ' · ⏳ ' + waiting + ' menunggu muat naik' : ''}</span></span>
      ${waiting ? '<button class="btn sm" id="flush">Muat naik</button>' : ''}</div>

    <h3 class="sec">Lokasi: ${esc(site() ? site().name : '-')}</h3>
    <div class="menu">
      <button data-a="rename">✏️ Tukar nama lokasi</button>
      <button data-a="qr">📱 Cetak kod QR (A4)</button>
      <button data-a="csvAset">⬇️ Excel: Aset & penghuni</button>
      <button data-a="csvSemak">⬇️ Excel: Semakan ${monthName(thisMonth())}</button>
    </div>
    <h3 class="sec">Tetapan</h3>
    <div class="menu">
      <button data-a="types">📋 Senarai semak (item checklist)</button>
      <button data-a="import">📥 Import dari Estate-Perumahan</button>
      ${installEvt ? '<button data-a="install">📲 Pasang app di telefon</button>' : ''}
      ${fb.isDemo ? `<button data-a="resetDemo">🧹 Kosongkan data demo</button>${configured ? '<button data-a="exitDemo">↩ Keluar Mod Demo</button>' : ''}` : ''}
    </div>
    <p class="mut small center">Estate Aset · berfungsi tanpa internet: perubahan disimpan di telefon dan dihantar bila ada liputan.</p>
  </div>`;
  el.querySelector('#out').onclick = () => fb.logout();
  const fl = el.querySelector('#flush'); if (fl) fl.onclick = () => { flush(); toast(navigator.onLine ? 'Memuat naik…' : 'Tiada internet'); };
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => ACT[b.dataset.a]());
}

const ACT = {
  rename() {
    const s = openSheet(`<h3>Nama lokasi</h3><input class="inp" id="n" value="${esc(site() ? site().name : '')}"><button class="btn primary block big" id="ok">Simpan</button>`);
    s.el.querySelector('#ok').onclick = () => { const n = s.el.querySelector('#n').value.trim(); if (n && site()) renameSite(site().id, n); s.close(); };
  },
  qr() {
    const present = TYPE_ORDER.filter(t => S.assets.some(a => a.type === t && t !== 'jalan'));
    const s = openSheet(`<h3>Cetak kod QR</h3><p class="mut">Satu label untuk setiap pintu (Rumah Pekerja) atau setiap aset. Buka app dari alamat GitHub Pages sebelum cetak.</p>
      ${present.map(t => `<label class="ck"><input type="checkbox" value="${t}" checked> ${types()[t].icon} ${esc(types()[t].label)} (${S.assets.filter(a => a.type === t).flatMap(targets).length})</label>`).join('')}
      <button class="btn primary block big" id="ok">🖨️ Cetak</button>`);
    s.el.querySelector('#ok').onclick = () => {
      const want = [...s.el.querySelectorAll('input:checked')].map(i => i.value);
      const list = S.assets.filter(a => want.includes(a.type)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }))
        .flatMap(a => typeOf(a).units ? unitsOf(a.id).map(u => ({ asset: a, unit: u })) : [{ asset: a, unit: null }]);
      if (!list.length) return toast('Tiada label', 'bad');
      printLabels(list); s.close();
    };
  },
  csvAset() {
    const rows = [['Jenis', 'Aset', 'Pintu', 'Penghuni', 'Bil', 'Maklumat', 'Kerosakan terbuka', 'Disemak bulan ini']];
    for (const a of S.assets) {
      const info = typeOf(a).fields.map(([k, l]) => a.info && a.info[k] ? `${l}: ${a.info[k]}` : '').filter(Boolean).join('; ');
      for (const t of targets(a)) rows.push([typeOf(a).label, nameOf(a), t.kind === 'unit' ? t.doc.name : '', t.doc.penghuni || '', t.doc.bil || '', info,
        Object.keys(t.doc.open || {}).length, checkedThisMonth(t.doc) ? fmtDate(t.doc.semak.at) : 'Belum']);
    }
    downloadCSV(`Aset-${site() ? site().name : ''}-${today()}.csv`, rows);
  },
  csvSemak() {
    const rows = [['Aset', 'Pintu', 'Tarikh', 'Oleh', 'Item', 'Keputusan', 'Catatan']];
    const L = { ok: 'Baik', rosak: 'Rosak', tiada: 'Tiada' };
    for (const a of S.assets) for (const t of targets(a)) {
      if (!checkedThisMonth(t.doc)) { rows.push([nameOf(a), t.kind === 'unit' ? t.doc.name : '', '', '', '(belum disemak)', '', '']); continue; }
      const sm = t.doc.semak;
      for (const it of itemsOf(a.type)) if (sm.items[it.key]) rows.push([nameOf(a), t.kind === 'unit' ? t.doc.name : '', sm.at, sm.by, it.label, L[sm.items[it.key].s], sm.items[it.key].note || '']);
    }
    downloadCSV(`Semakan-${site() ? site().name : ''}-${thisMonth()}.csv`, rows);
  },
  types() { editTypes(); },
  import() { importSheet(); },
  install() { installEvt && installEvt.prompt(); },
  async resetDemo() { if (await confirmBox('Padam semua data demo di telefon ini?', 'Padam', true)) { fb.resetDemo(); location.reload(); } },
  exitDemo() { useDemo(false); }
};

/* ---------- checklist editor ---------- */
function editTypes() {
  let t = 'rumah';
  const s = openSheet('', { full: true });
  const draw = () => {
    const T = types()[t];
    s.set(`<h3>Senarai semak</h3><p class="mut">Satu item satu baris. Item yang dibuang tidak menjejaskan rekod lama.</p>
      <div class="chips">${TYPE_ORDER.map(k => `<button class="chip ${k === t ? 'on' : ''}" data-t="${k}">${types()[k].icon} ${esc(types()[k].label)}</button>`).join('')}</div>
      <label class="lbl">🛏️ Kelengkapan (Baik / Rosak-Ganti / Tiada)</label><textarea class="inp" rows="7" id="kel">${esc(T.kel.map(x => x[1]).join('\n'))}</textarea>
      <label class="lbl">⚠️ Semakan kerosakan (Baik / Rosak)</label><textarea class="inp" rows="9" id="ker">${esc(T.ker.map(x => x[1]).join('\n'))}</textarea>
      <div class="row-btns"><button class="btn" id="def">Asal</button><button class="btn primary" id="ok">Simpan</button></div>`);
    s.el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { t = b.dataset.t; draw(); });
    s.el.querySelector('#def').onclick = () => {
      s.el.querySelector('#kel').value = DEFAULT_TYPES[t].kel.map(x => x[1]).join('\n');
      s.el.querySelector('#ker').value = DEFAULT_TYPES[t].ker.map(x => x[1]).join('\n');
    };
    s.el.querySelector('#ok').onclick = () => {
      const T2 = types()[t];
      const conv = (txt, old) => {
        const byLabel = new Map([...old, ...DEFAULT_TYPES[t].kel, ...DEFAULT_TYPES[t].ker].map(([k, l]) => [l.toLowerCase(), k]));
        const seen = new Set();
        return txt.split('\n').map(x => x.trim()).filter(Boolean).map(l => {
          let k = byLabel.get(l.toLowerCase()) || keyFromLabel(l);
          while (seen.has(k)) k += '2';
          seen.add(k); return { k, l };
        });
      };
      const all = {};
      for (const k of TYPE_ORDER) all[k] = { kel: types()[k].kel.map(([a, b]) => ({ k: a, l: b })), ker: types()[k].ker.map(([a, b]) => ({ k: a, l: b })) };
      all[t] = { kel: conv(s.el.querySelector('#kel').value, T2.kel), ker: conv(s.el.querySelector('#ker').value, T2.ker) };
      fb.write([{ op: 'set', path: 'config/types', data: { types: all, at: today() } }]).catch(e => toast('Gagal: ' + e.message, 'bad'));
      toast('Senarai semak disimpan'); s.close();
    };
  };
  draw();
}

/* ---------- import from the old Estate-Perumahan (Realtime Database JSON export) ---------- */
function importSheet() {
  const s = openSheet(`<h3>Import dari Estate-Perumahan</h3>
    <ol class="steps"><li>Buka <b>Firebase console</b> projek <b>estate-perumahan</b> → Realtime Database → Data.</li>
    <li>Tekan ⋮ (atas kanan) → <b>Export JSON</b>. Fail .json akan dimuat turun.</li>
    <li>Pilih fail itu di bawah.</li></ol>
    <p class="mut">Diimport: lokasi (LP2…), bangunan & jalan di pelan, pintu + penghuni, rekod kerosakan (termasuk yang selesai) dan gambarnya. Import semula akan menulis ganti data yang sama (tiada pendua).</p>
    <input type="file" accept=".json,application/json" id="f" class="inp"><div id="out"></div>`);
  s.el.querySelector('#f').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const out = s.el.querySelector('#out');
    out.innerHTML = '<p>Membaca fail…</p>';
    try {
      const plan = planImport(JSON.parse(await file.text()));
      out.innerHTML = `<div class="ok-box">${plan.summary.map(esc).join('<br>')}</div><button class="btn primary block big" id="go">📥 Import sekarang</button>`;
      out.querySelector('#go').onclick = async () => {
        out.innerHTML = '<p>Mengimport… jangan tutup.</p>';
        for (const p of plan.photos) {
          const blob = await (await fetch(p.dataUrl)).blob();
          const ref = await addPhoto(blob, { path: p.path, field: p.field, mode: 'array' });
          const op = plan.ops.find(o => o.path === p.path);
          op.data[p.field] = (op.data[p.field] || []).map(x => x === p.oldId ? ref : x);
        }
        for (const o of plan.ops) for (const f of ['photos', 'gambarTindakan']) if (o.data[f]) o.data[f] = o.data[f].filter(x => String(x).startsWith('local:'));
        await Promise.race([fb.write(plan.ops), new Promise(r => setTimeout(r, 8000))]);
        out.innerHTML = `<div class="ok-box">✅ Selesai. ${plan.ops.length} rekod${plan.photos.length ? ', ' + plan.photos.length + ' gambar sedang dimuat naik ke Drive' : ''}.</div>`;
        toast('Import selesai', 'ok');
      };
    } catch (err) { console.error(err); out.innerHTML = `<p class="bad-t">Fail tidak dikenali: ${esc(err.message)}</p>`; }
  };
}

const CAT = { pekerja: ['rumah'], jalan: ['jalan'], office: ['bangunan', 'Pejabat'], kedai: ['bangunan', 'Kedai / Mart'],
  dewan: ['bangunan', 'Dewan Serbaguna'], store: ['bangunan', 'Store / Depo'], surau: ['bangunan', 'Surau'] };
const vals = o => Array.isArray(o) ? o.filter(Boolean) : Object.values(o || {});
const sid = s => String(s).replace(/[\/.#$\[\]\s]+/g, '_');

export function planImport(j) {
  const layouts = j.layouts || (Object.values(j).some(v => v && v.elements) ? j : null);
  if (!layouts) throw new Error('tiada "layouts" dalam fail');
  const names = j.layoutNames || {};
  const photoData = j.photos || {};
  const ops = [], photos = [], summary = [];
  const KEL = Object.fromEntries(DEFAULT_TYPES.rumah.kel);
  const ST = { baru: 'baru', proses: 'tindakan', selesai: 'selesai' };
  for (const [lid, L] of Object.entries(layouts)) {
    if (!L || !L.elements) continue;
    const siteId = 'lp_' + sid(lid);
    const nm = typeof names[lid] === 'string' ? names[lid] : (names[lid] && names[lid].name) || lid.toUpperCase();
    ops.push({ op: 'set', path: 'sites/' + siteId, data: { name: nm, createdAt: today(), importedFrom: 'Estate-Perumahan' } });
    const opens = {}; // targetPath -> {itemKey: defectId}
    const assetIds = {};
    let nA = 0, nU = 0, nD = 0, nP = 0;
    const addDefect = (id, d, gambar, gambarTindakan) => {
      const path = 'defects/' + id;
      d.photos = gambar ? [gambar] : []; d.gambarTindakan = gambarTindakan ? [gambarTindakan] : [];
      ops.push({ op: 'set', path, data: d }); nD++;
      for (const [f, g] of [['photos', gambar], ['gambarTindakan', gambarTindakan]]) {
        if (g && typeof photoData[g] === 'string' && photoData[g].startsWith('data:')) { photos.push({ path, field: f, oldId: g, dataUrl: photoData[g] }); nP++; }
      }
      if (d.status !== 'selesai') { const tp = d.unitId ? 'units/' + d.unitId : 'assets/' + d.assetId; (opens[tp] ||= {})[d.itemKey] = id.replace('defects/', ''); }
    };
    for (const el of vals(L.elements)) {
      if (!el || !el.id) continue;
      const [type, jenis] = CAT[el.category] || ['bangunan', el.category || ''];
      const aid = 'i_' + sid(lid) + '_' + sid(el.id);
      assetIds[el.id] = { aid, type, name: el.name || DEFAULT_TYPES[type].label };
      ops.push({ op: 'set', path: 'assets/' + aid, data: { siteId, type, name: el.name || DEFAULT_TYPES[type].label, info: jenis ? { jenis } : {},
        x: +el.x || 0, y: +el.y || 0, w: +el.w || DEFAULT_TYPES[type].w, h: +el.h || DEFAULT_TYPES[type].h, rot: +el.rotation || 0, open: {}, createdAt: today() } });
      nA++;
      vals(el.doors).forEach((door, i) => {
        const uidd = aid + '_' + i;
        ops.push({ op: 'set', path: 'units/' + uidd, data: { siteId, assetId: aid, order: i, name: (door.label || '').trim() || 'Pintu ' + (i + 1),
          penghuni: (door.nama || '').trim(), bil: door.nama ? String(door.jumlah || '') : '', open: {} } });
        nU++;
        // kelengkapan marked "Perlu Diganti / Rosak" → open defect
        for (const [k, e] of Object.entries(door.checklist || {})) {
          if (!e || !e.status || !e.keadaan) continue;
          addDefect('i_' + sid(lid) + '_kel_' + i + '_' + sid(el.id) + '_' + k, { siteId, assetId: aid, unitId: uidd, assetName: el.name || '', unitName: (door.label || '').trim() || 'Pintu ' + (i + 1),
            type, itemKey: 'kel_' + k, item: 'Ganti/Rosak: ' + (KEL[k] || k), catatan: '', status: 'baru', tarikh: e.tarikh || today(), by: 'Import', source: 'import' }, e.gambar);
        }
      });
    }
    const log = vals(L.defectLog);
    for (const r of log) {
      const A = assetIds[r.itemId]; if (!r || !r.id) continue;
      const aid = A ? A.aid : 'i_' + sid(lid) + '_' + sid(r.itemId || 'x');
      const unitId = r.di >= 0 && A ? aid + '_' + r.di : null;
      addDefect('i_' + sid(lid) + '_' + sid(r.id), { siteId, assetId: aid, unitId, assetName: r.building || (A && A.name) || '', unitName: r.door || '', penghuni: r.penghuni || '',
        type: A ? A.type : (CAT[r.category] || ['bangunan'])[0], itemKey: r.key, item: r.label || r.key, catatan: r.catatan || '',
        status: ST[r.tindakan] || 'baru', tarikh: r.tarikh || (r.dicipta || '').slice(0, 10) || today(), pihak: r.pihak || '', notaTindakan: r.catatanTindakan || '',
        tarikhTindakan: r.tarikhTindakan || '', ...(r.tarikhSelesai ? { tarikhSelesai: r.tarikhSelesai } : {}), by: 'Import', source: 'import' }, r.gambar, r.gambarTindakan);
    }
    for (const [tp, o] of Object.entries(opens)) { const op = ops.find(x => x.path === tp); if (op) op.data.open = o; }
    summary.push(`📍 ${nm}: ${nA} aset, ${nU} pintu, ${nD} rekod kerosakan${nP ? ', ' + nP + ' gambar' : ''}`);
  }
  if (!summary.length) throw new Error('tiada data layout');
  return { ops, photos, summary };
}
