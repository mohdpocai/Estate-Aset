/* The monthly checklist form (used by the app and by the QR page).
   One list per asset/unit: Kelengkapan (Baik / Rosak-Ganti / Tiada) and Kerosakan (Baik / Rosak).
   Saving: stores this month's semakan on the unit/asset, and every NEW "Rosak" becomes a Kerosakan record. */
import { fb } from './db.js';
import { itemsOf, typeOf } from './types.js';
import { esc, today, thisMonth, monthName, fmtDate, compressImage, pickPhoto, toast, confirmBox } from './util.js';
import { addPhoto, uploadNow, driveReady } from './photos.js';

const LBL = { ok: 'Baik', rosak: 'Rosak', tiada: 'Tiada' };

export function renderInspect(el, { asset, target, mode = 'app', by = '', siteName = '', defects = [], onSaved }) {
  const doc = target.doc;
  const items = itemsOf(asset.type);
  const open = doc.open || {};
  const prev = (doc.semak && doc.semak.month === thisMonth()) ? doc.semak.items || {} : {};
  let who = by;
  const st = {};       // key -> {s, note}
  const blobs = {};    // key -> [Blob]
  for (const it of items) {
    if (open[it.key]) st[it.key] = { s: 'rosak', locked: true };
    else if (prev[it.key]) st[it.key] = { s: prev[it.key].s, note: '' , was: true };
  }
  const openInfo = k => defects.find(d => d.id === open[k]);

  const row = it => {
    const v = st[it.key] || {};
    const opts = it.kind === 'kel' ? ['ok', 'rosak', 'tiada'] : ['ok', 'rosak'];
    const od = v.locked ? openInfo(it.key) : null;
    return `<div class="chk ${v.s ? 'is-' + v.s : ''}" data-k="${it.key}">
      <div class="chk-top"><div class="chk-l">${esc(it.label)}</div>
        <div class="seg">${opts.map(o => `<button type="button" class="seg-b ${v.s === o ? 'on ' + o : ''}" data-s="${o}" ${v.locked ? 'disabled' : ''}>${o === 'ok' ? '✓' : o === 'rosak' ? '✕' : '–'} ${it.kind === 'kel' && o === 'rosak' ? 'Rosak/Ganti' : LBL[o]}</button>`).join('')}</div></div>
      ${v.locked ? `<div class="chk-note open">⚠️ Sudah dilaporkan${od ? ' ' + fmtDate(od.tarikh) + ' · ' + (od.status === 'tindakan' ? 'Dalam tindakan' : 'Baru') : ''}</div>` : ''}
      ${!v.locked && v.s === 'rosak' ? `<div class="chk-more">
        <input class="inp" data-note placeholder="Catatan (pilihan): apa yang rosak?" value="${esc(v.note || '')}">
        <div class="pics">${(blobs[it.key] || []).map((b, i) => `<span class="thumb"><img src="${URL.createObjectURL(b)}"><button type="button" class="x" data-rm="${i}">✕</button></span>`).join('')}
        ${(blobs[it.key] || []).length < 3 ? '<button type="button" class="btn sm" data-pic>📷 Gambar</button>' : ''}</div></div>` : ''}
    </div>`;
  };

  const kel = items.filter(i => i.kind === 'kel'), ker = items.filter(i => i.kind === 'ker');
  function draw() {
    const done = items.filter(i => st[i.key]).length;
    el.innerHTML = `
      <div class="insp-head"><div><b>Semakan ${monthName(thisMonth())}</b>
        <div class="mut">${done} / ${items.length} item ditanda${doc.semak && doc.semak.month === thisMonth() ? ' · disemak ' + fmtDate(doc.semak.at) : ''}</div></div>
        <button type="button" class="btn sm" data-allok>✓ Baki semua Baik</button></div>
      ${mode === 'qr' ? `<label class="lbl">Nama anda</label><input class="inp" data-by placeholder="Nama anda" value="${esc(who)}">` : ''}
      ${kel.length ? `<h4 class="sec-t">🛏️ Kelengkapan</h4>${kel.map(row).join('')}` : ''}
      ${ker.length ? `<h4 class="sec-t bad">⚠️ Semakan Kerosakan</h4>${ker.map(row).join('')}` : ''}
      <button type="button" class="btn primary block big" data-save>💾 Simpan semakan</button>`;
  }
  draw();

  el.addEventListener('click', async e => {
    const c = e.target.closest('.chk'), k = c && c.dataset.k;
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.s && k) { const n = el.querySelector(`.chk[data-k="${k}"] [data-note]`); st[k] = { s: b.dataset.s, note: n ? n.value : (st[k] || {}).note }; draw(); }
    else if (b.hasAttribute('data-pic') && k) {
      const f = await pickPhoto(); if (!f) return;
      saveNote(k); (blobs[k] ||= []).push(await compressImage(f)); draw();
    } else if (b.dataset.rm && k) { saveNote(k); blobs[k].splice(+b.dataset.rm, 1); draw(); }
    else if (b.hasAttribute('data-allok')) { items.forEach(i => { if (!st[i.key]) st[i.key] = { s: 'ok' }; }); draw(); }
    else if (b.hasAttribute('data-save')) save(b);
  });
  el.addEventListener('input', e => { if (e.target.matches('[data-by]')) who = e.target.value;
    if (e.target.matches('[data-note]')) saveNote(e.target.closest('.chk').dataset.k); });
  function saveNote(k) { const n = el.querySelector(`.chk[data-k="${k}"] [data-note]`); if (n && st[k]) st[k].note = n.value; }

  async function save(btn) {
    const left = items.filter(i => !st[i.key]).length;
    const nameIn = el.querySelector('[data-by]');
    who = (nameIn ? nameIn.value : who).trim();
    if (mode === 'qr' && !who) { toast('Sila isi nama anda', 'bad'); nameIn.focus(); return; }
    if (nameIn) localStorage.setItem('estateAsetQrName', who);
    if (!Object.keys(st).length) { toast('Tiada item ditanda', 'bad'); return; }
    if (left && !(await confirmBox(`${left} item belum ditanda. Simpan juga?`, 'Simpan'))) return;
    if (mode === 'qr' && !navigator.onLine) { toast('Tiada internet. Cuba lagi bila ada liputan.', 'bad'); return; }
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    try {
      const path = (target.kind === 'unit' ? 'units/' : 'assets/') + doc.id;
      const semakItems = {}, ops = [], newDefs = [], files = [];
      const targetUpd = {};
      for (const it of items) {
        const v = st[it.key]; if (!v) continue;
        semakItems[it.key] = { s: v.s, ...(v.note ? { note: v.note } : {}) };
        if (v.s !== 'rosak' || v.locked) continue;
        const id = fb.newId('defects');
        const photos = [];
        for (const [i, bl] of (blobs[it.key] || []).entries()) {
          if (mode === 'qr' && driveReady()) photos.push(await uploadNow(bl, `${id}_${i}.jpg`));
          else photos.push(await addPhoto(bl, { path: 'defects/' + id, field: 'photos', mode: 'array' }));
          files.push(new File([bl], `${it.raw}_${i + 1}.jpg`, { type: 'image/jpeg' }));
        }
        const d = {
          siteId: asset.siteId, assetId: asset.id, unitId: target.kind === 'unit' ? doc.id : null,
          assetName: asset.name || typeOf(asset).label, unitName: target.kind === 'unit' ? doc.name : '',
          type: asset.type, itemKey: it.key, item: (it.kind === 'kel' ? 'Ganti/Rosak: ' : '') + it.label,
          catatan: v.note || '', photos, status: 'baru', tarikh: today(), by: who, source: mode
        };
        ops.push({ op: 'set', path: 'defects/' + id, data: d });
        targetUpd['open.' + it.key] = id;
        newDefs.push(d);
      }
      targetUpd.semak = { month: thisMonth(), at: today(), by: who, items: semakItems };
      ops.push({ op: 'update', path, data: targetUpd });
      const p = fb.write(ops);
      if (mode === 'qr') await p; else p.catch(err => toast('Gagal simpan: ' + (err.code || err.message), 'bad'));
      toast(navigator.onLine ? 'Disimpan ✓' : 'Disimpan di telefon — akan dihantar bila ada internet', 'ok');
      onSaved && onSaved({ text: report(asset, target, items, st, newDefs, who, siteName), files, newDefs });
    } catch (e) {
      console.error(e); toast('Gagal: ' + (e.code || e.message), 'bad');
      btn.disabled = false; btn.textContent = '💾 Simpan semakan';
    }
  }
}

function report(asset, target, items, st, newDefs, who, siteName) {
  const where = (asset.name || typeOf(asset).label) + (target.kind === 'unit' ? ' • ' + target.doc.name : '');
  const pen = target.kind === 'unit' && target.doc.penghuni ? ` (${target.doc.penghuni})` : '';
  const rosak = items.filter(i => (st[i.key] || {}).s === 'rosak');
  const pic = d => d.photos.filter(p => !String(p).startsWith('local:')).map(p => '\n   📷 https://drive.google.com/file/d/' + p + '/view').join('');
  const lines = rosak.map(i => {
    const d = newDefs.find(x => x.itemKey === i.key);
    return '• ' + i.label + (d ? ' — BARU' + (d.catatan ? '\n   Catatan: ' + d.catatan : '') + pic(d) : ' — sudah dilaporkan');
  });
  return [`*SEMAKAN ${typeOf(asset).label.toUpperCase()}* — ${siteName}`, `📍 *${where}*${pen}`, `📅 ${fmtDate(today())}  👤 ${who}`, '',
    rosak.length ? '⚠️ *Rosak / Perlu Ganti*\n' + lines.join('\n') : '✅ Semua baik',
    '', `Item disemak: ${items.filter(i => st[i.key]).length}/${items.length}`].join('\n');
}

/* WhatsApp with real pictures where the phone can share files, else a wa.me link */
export async function shareReport({ text, files }) {
  const { openWhatsApp } = await import('./util.js');
  if (files && files.length && navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ text, files }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  openWhatsApp(text);
}
