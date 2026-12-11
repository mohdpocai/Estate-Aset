/* The monthly checklist form (used by the app and by the QR page).
   One list per asset/unit: Kelengkapan (Good / Damaged-Replace / None) and Damage check (Good / Damaged).
   Saving stores this month's inspection on the unit/asset; every NEW "Damaged" becomes a defect record.
   Records keep the Malay item name (company record); screens show it in the reader's language. */
import { fb } from './db.js';
import { REPORT_LANG } from './config.js';
import { itemsOf } from './types.js';
import { t, tr, typeLabel, monthName } from './i18n.js';
import { icon } from './icons.js';
import { esc, today, thisMonth, fmtDate, compressImage, pickPhoto, toast, confirmBox } from './util.js';
import { addPhoto, uploadNow, driveReady } from './photos.js';

export function renderInspect(el, { asset, target, mode = 'app', by = '', siteName = '', defects = [], onSaved }) {
  const doc = target.doc;
  const items = itemsOf(asset.type);
  const open = doc.open || {};
  const prev = (doc.semak && doc.semak.month === thisMonth()) ? doc.semak.items || {} : {};
  let who = by;
  const st = {};       // key -> {s, note, locked}
  const blobs = {};    // key -> [Blob]
  for (const it of items) {
    if (open[it.key]) st[it.key] = { s: 'rosak', locked: true };
    else if (prev[it.key]) st[it.key] = { s: prev[it.key].s, note: '' };
  }
  const openInfo = k => defects.find(d => d.id === open[k]);
  const LBL = { ok: t('in.ok'), rosak: t('in.rosak'), tiada: t('in.tiada') };
  const ICO = { ok: 'check', rosak: 'x', tiada: 'minus' };

  const row = it => {
    const v = st[it.key] || {};
    const opts = it.kind === 'kel' ? ['ok', 'rosak', 'tiada'] : ['ok', 'rosak'];
    const od = v.locked ? openInfo(it.key) : null;
    return `<div class="chk ${v.s ? 'is-' + v.s : ''}" data-k="${it.key}">
      <div class="chk-top"><div class="chk-l">${esc(it.label)}</div>
        <div class="seg">${opts.map(o => `<button type="button" class="seg-b ${v.s === o ? 'on ' + o : ''}" data-s="${o}" ${v.locked ? 'disabled' : ''}>${icon(ICO[o], 15)}<span>${it.kind === 'kel' && o === 'rosak' ? t('in.rosakGanti') : LBL[o]}</span></button>`).join('')}</div></div>
      ${v.locked ? `<div class="chk-note">${icon('alert', 14)} ${t('in.reported')}${od ? ' · ' + fmtDate(od.tarikh) + ' · ' + t('ds.' + od.status) : ''}</div>` : ''}
      ${!v.locked && v.s === 'rosak' ? `<div class="chk-more">
        <input class="inp" data-note placeholder="${esc(t('in.note'))}" value="${esc(v.note || '')}">
        <div class="pics">${(blobs[it.key] || []).map((b, i) => `<span class="thumb"><img src="${URL.createObjectURL(b)}" alt=""><button type="button" class="x" data-rm="${i}" aria-label="${t('btn.delete')}">${icon('x', 12)}</button></span>`).join('')}
        ${(blobs[it.key] || []).length < 3 ? `<button type="button" class="btn sm" data-pic>${icon('camera', 16)} ${t('in.photo')}</button>` : ''}</div></div>` : ''}
    </div>`;
  };

  const kel = items.filter(i => i.kind === 'kel'), ker = items.filter(i => i.kind === 'ker');
  function draw() {
    const done = items.filter(i => st[i.key]).length;
    el.innerHTML = `
      <div class="insp-head"><div class="grow"><b>${t('in.title', { m: monthName(thisMonth()) })}</b>
        <div class="mut small">${t('in.count', { a: done, b: items.length })}${doc.semak && doc.semak.month === thisMonth() ? ' · ' + t('in.checkedOn', { d: fmtDate(doc.semak.at) }) : ''}</div>
        <div class="bar"><i style="width:${items.length ? done / items.length * 100 : 0}%"></i></div></div>
        <button type="button" class="btn sm" data-allok>${icon('check', 16)} ${t('in.allOk')}</button></div>
      ${mode === 'qr' ? `<label class="lbl">${t('in.name')}</label><input class="inp" data-by autocomplete="name" value="${esc(who)}">` : ''}
      ${kel.length ? `<h4 class="sec-t">${icon('bed', 16)} ${t('in.kel')}</h4>${kel.map(row).join('')}` : ''}
      ${ker.length ? `<h4 class="sec-t">${icon('alert', 16)} ${t('in.ker')}</h4>${ker.map(row).join('')}` : ''}
      <button type="button" class="btn primary block big" data-save>${icon('check', 18)} ${t('in.save')}</button>`;
  }
  draw();

  el.addEventListener('click', async e => {
    const c = e.target.closest('.chk'), k = c && c.dataset.k;
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.s && k) { saveNote(k); st[k] = { s: b.dataset.s, note: (st[k] || {}).note }; draw(); }
    else if (b.hasAttribute('data-pic') && k) {
      const f = await pickPhoto(); if (!f) return;
      saveNote(k); (blobs[k] ||= []).push(await compressImage(f)); draw();
    } else if (b.dataset.rm && k) { saveNote(k); blobs[k].splice(+b.dataset.rm, 1); draw(); }
    else if (b.hasAttribute('data-allok')) { items.forEach(i => { if (!st[i.key]) st[i.key] = { s: 'ok' }; }); draw(); }
    else if (b.hasAttribute('data-save')) save(b);
  });
  el.addEventListener('input', e => {
    if (e.target.matches('[data-by]')) who = e.target.value;
    if (e.target.matches('[data-note]')) saveNote(e.target.closest('.chk').dataset.k);
  });
  function saveNote(k) { const n = el.querySelector(`.chk[data-k="${k}"] [data-note]`); if (n && st[k]) st[k].note = n.value; }

  async function save(btn) {
    const left = items.filter(i => !st[i.key]).length;
    const nameIn = el.querySelector('[data-by]');
    who = (nameIn ? nameIn.value : who).trim();
    if (mode === 'qr' && !who) { toast(t('in.needName'), 'bad'); nameIn.focus(); return; }
    if (nameIn) localStorage.setItem('estateAsetQrName', who);
    if (!Object.keys(st).length) { toast(t('in.noneMarked'), 'bad'); return; }
    if (left && !(await confirmBox(t('in.leftAsk', { n: left }), t('btn.save')))) return;
    if (mode === 'qr' && !navigator.onLine) { toast(t('in.noNet'), 'bad'); return; }
    btn.disabled = true; btn.textContent = t('in.saving');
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
          assetName: asset.name || typeLabel(asset.type, 'ms'), unitName: target.kind === 'unit' ? doc.name : '',
          type: asset.type, itemKey: it.key, item: (it.kind === 'kel' ? tr('ms', 'kel.prefix') : '') + it.base,
          catatan: v.note || '', photos, status: 'baru', tarikh: today(), by: who, source: mode
        };
        ops.push({ op: 'set', path: 'defects/' + id, data: d });
        targetUpd['open.' + it.key] = id;
        newDefs.push(d);
      }
      targetUpd.semak = { month: thisMonth(), at: today(), by: who, items: semakItems };
      ops.push({ op: 'update', path, data: targetUpd });
      // permanent inspection history (for monthly reports and audit)
      ops.push({ op: 'set', path: 'inspections/' + fb.newId('inspections'), data: {
        siteId: asset.siteId, assetId: asset.id, unitId: target.kind === 'unit' ? doc.id : null, month: thisMonth(), at: today(),
        by: who, source: mode, items: semakItems, newDefects: newDefs.length } });
      const p = fb.write(ops);
      if (mode === 'qr') await p; else p.catch(err => toast(t('saveFail', { e: err.code || err.message }), 'bad'));
      toast(navigator.onLine ? t('saved') : t('in.savedOff'), 'ok');
      onSaved && onSaved({ text: report(asset, target, st, newDefs, who, siteName), files, newDefs });
    } catch (e) {
      console.error(e); toast(t('in.fail', { e: e.code || e.message }), 'bad');
      btn.disabled = false; btn.innerHTML = icon('check', 18) + ' ' + t('in.save');
    }
  }
}

/* WhatsApp text, in the report language set in config (the supervisor's language) */
function report(asset, target, st, newDefs, who, siteName) {
  const L = REPORT_LANG;
  const items = itemsOf(asset.type, L);
  const where = (asset.name || typeLabel(asset.type, L)) + (target.kind === 'unit' ? ' • ' + target.doc.name : '');
  const pen = target.kind === 'unit' && target.doc.penghuni ? ` (${target.doc.penghuni})` : '';
  const rosak = items.filter(i => (st[i.key] || {}).s === 'rosak');
  const pic = d => d.photos.filter(p => !String(p).startsWith('local:')).map(p => '\n   https://drive.google.com/file/d/' + p + '/view').join('');
  const lines = rosak.map(i => {
    const d = newDefs.find(x => x.itemKey === i.key);
    return '• ' + i.label + (d ? ' — ' + tr(L, 'wa.new') + (d.catatan ? '\n   ' + tr(L, 'wa.note') + ': ' + d.catatan : '') + pic(d) : ' — ' + tr(L, 'wa.already'));
  });
  return [`*${tr(L, 'wa.inspection')} ${typeLabel(asset.type, L).toUpperCase()}* — ${siteName}`, `📍 *${where}*${pen}`, `📅 ${fmtDate(today())}  👤 ${who}`, '',
    rosak.length ? '⚠️ *' + tr(L, 'wa.damaged') + '*\n' + lines.join('\n') : '✅ ' + tr(L, 'wa.allGood'),
    '', tr(L, 'wa.checked', { a: items.filter(i => st[i.key]).length, b: items.length })].join('\n');
}

/* WhatsApp with real pictures where the phone can share files, else a wa.me link */
export async function shareReport({ text, files }) {
  const { openWhatsApp } = await import('./util.js');
  if (files && files.length && navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ text, files }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  openWhatsApp(text);
}
