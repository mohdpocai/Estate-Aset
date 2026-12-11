import { fb, configured, useDemo } from './db.js';
import { S, site, renameSite, targets, unitsOf, nameOf, checkedThisMonth, assetById } from './store.js';
import { types, typeOf, TYPE_ORDER, DEFAULT_TYPES, keyFromLabel, itemsOf } from './types.js';
import { t, typeLabel, fieldLabel, monthName, langSwitch, bindLangSwitch } from './i18n.js';
import { icon } from './icons.js';
import { esc, today, thisMonth, fmtDate, daysSince, openSheet, confirmBox, toast, downloadCSV } from './util.js';
import { driveReady, pendingCount, flush, addPhoto } from './photos.js';
import { printLabels } from './qrprint.js';
import { printReport, refNo } from './report.js';
import { defectTable } from './views.js';

let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

const item = (a, ic, label, sub = '') => `<button data-a="${a}">${icon(ic, 20)}<span class="m-l">${label}${sub ? `<small>${sub}</small>` : ''}</span>${icon('right', 18, 'chev')}</button>`;

export async function renderLagi(el) {
  const waiting = await pendingCount();
  const sn = site() ? site().name : '-';
  el.innerHTML = `<div class="page narrow">
    <div class="card static"><span class="c-ico">${icon('user', 20)}</span><span class="c-main"><b>${esc(S.user ? S.user.email : '')}</b>
      <span class="mut">${fb.isDemo ? t('lagi.demoInfo') : t('lagi.fbOk')}</span></span>
      <button class="btn sm" id="out">${icon('logout', 16)} ${t('lagi.logout')}</button></div>
    <div class="card static"><span class="c-ico">${icon('image', 20)}</span><span class="c-main"><b>${t('lagi.photos')}</b>
      <span class="mut">${driveReady() ? t('lagi.drive') : fb.isDemo ? t('lagi.local') : t('lagi.noDrive')}${waiting ? ' · ' + t('lagi.waiting', { n: waiting }) : ''}</span></span>
      ${waiting ? `<button class="btn sm" id="flush">${icon('upload', 16)} ${t('lagi.upload')}</button>` : ''}</div>

    <h3 class="sec">${t('lagi.reports')} · ${esc(sn)}</h3>
    <div class="menu">
      ${item('monthly', 'report', t('lagi.monthly'))}
      ${item('qr', 'qr', t('lagi.qr'))}
      ${item('csvAset', 'download', t('lagi.csvAset'))}
      ${item('csvSemak', 'download', t('lagi.csvSemak', { m: monthName(thisMonth()) }))}
    </div>
    <h3 class="sec">${t('lagi.settings')}</h3>
    <div class="menu">
      <div class="menu-row">${icon('globe', 20)}<span class="m-l">${t('lang')}</span>${langSwitch()}</div>
      ${item('rename', 'edit', t('lagi.rename'), esc(sn))}
      ${item('types', 'list', t('lagi.types'))}
      ${item('import', 'upload', t('lagi.import'))}
      ${installEvt ? item('install', 'phone', t('lagi.install')) : ''}
      ${fb.isDemo ? item('resetDemo', 'trash', t('lagi.resetDemo')) + (configured ? item('exitDemo', 'left', t('login.exitDemo')) : '') : ''}
    </div>
    <p class="mut small center foot-note">${t('lagi.footer')}</p>
  </div>`;
  bindLangSwitch(el);
  el.querySelector('#out').onclick = () => fb.logout();
  const fl = el.querySelector('#flush'); if (fl) fl.onclick = () => { flush(); toast(navigator.onLine ? t('lagi.uploading') : t('lagi.noNet')); };
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => ACT[b.dataset.a]());
}

const ACT = {
  rename() {
    const s = openSheet(`<h3>${t('lagi.rename')}</h3><input class="inp" id="n" value="${esc(site() ? site().name : '')}"><button class="btn primary block big" id="ok">${icon('check', 18)} ${t('btn.save')}</button>`);
    s.el.querySelector('#ok').onclick = () => { const n = s.el.querySelector('#n').value.trim(); if (n && site()) renameSite(site().id, n); s.close(); };
  },
  qr() {
    const present = TYPE_ORDER.filter(ty => ty !== 'jalan' && S.assets.some(a => a.type === ty));
    const s = openSheet(`<h3>${t('lagi.qr')}</h3><p class="mut">${t('lagi.qrInfo')}</p>
      ${present.map(ty => `<label class="ck"><input type="checkbox" value="${ty}" checked> ${esc(typeLabel(ty))} (${S.assets.filter(a => a.type === ty).flatMap(targets).length})</label>`).join('')}
      <button class="btn primary block big" id="ok">${icon('printer', 18)} ${t('btn.print')}</button>`);
    s.el.querySelector('#ok').onclick = () => {
      const want = [...s.el.querySelectorAll('input:checked')].map(i => i.value);
      const list = S.assets.filter(a => want.includes(a.type)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }))
        .flatMap(a => typeOf(a).units ? unitsOf(a.id).map(u => ({ asset: a, unit: u })) : [{ asset: a, unit: null }]);
      if (!list.length) return toast(t('lagi.noLabels'), 'bad');
      printLabels(list); s.close();
    };
  },
  monthly() {
    const s = openSheet(`<h3>${t('lagi.monthly')}</h3><label class="lbl">${t('rep.pick')}</label>
      <input class="inp" type="month" id="m" value="${thisMonth()}" max="${thisMonth()}">
      <button class="btn primary block big" id="ok">${icon('report', 18)} ${t('rep.make')}</button>`);
    s.el.querySelector('#ok').onclick = async () => { const m = s.el.querySelector('#m').value || thisMonth(); s.close(); monthlyReport(m); };
  },
  csvAset() {
    const rows = [[t('csv.type'), t('csv.asset'), t('csv.unit'), t('csv.occupant'), t('csv.bil'), t('csv.info'), t('csv.openDef'), t('csv.checked')]];
    for (const a of S.assets) {
      const info = typeOf(a).fields.map(([k, l]) => a.info && a.info[k] ? `${fieldLabel(a.type, k, l)}: ${a.info[k]}` : '').filter(Boolean).join('; ');
      for (const x of targets(a)) rows.push([typeLabel(a.type), nameOf(a), x.kind === 'unit' ? x.doc.name : '', x.doc.penghuni || '', x.doc.bil || '', info,
        Object.keys(x.doc.open || {}).length, checkedThisMonth(x.doc) ? fmtDate(x.doc.semak.at) : t('csv.notChecked')]);
    }
    downloadCSV(`${t('lagi.csvAset').replace(/[^\w\- ]+/g, '').trim()}-${site() ? site().name : ''}-${today()}.csv`, rows);
  },
  csvSemak() {
    const rows = [[t('csv.asset'), t('csv.unit'), t('csv.date'), t('csv.by'), t('csv.item'), t('csv.result'), t('csv.note')]];
    const L = { ok: t('in.ok'), rosak: t('in.rosak'), tiada: t('in.tiada') };
    for (const a of S.assets) for (const x of targets(a)) {
      if (!checkedThisMonth(x.doc)) { rows.push([nameOf(a), x.kind === 'unit' ? x.doc.name : '', '', '', t('csv.notInspected'), '', '']); continue; }
      const sm = x.doc.semak;
      for (const it of itemsOf(a.type)) if (sm.items[it.key]) rows.push([nameOf(a), x.kind === 'unit' ? x.doc.name : '', sm.at, sm.by, it.label, L[sm.items[it.key].s], sm.items[it.key].note || '']);
    }
    downloadCSV(`Semakan-${site() ? site().name : ''}-${thisMonth()}.csv`, rows);
  },
  types() { editTypes(); },
  import() { importSheet(); },
  install() { installEvt && installEvt.prompt(); },
  async resetDemo() { if (await confirmBox(t('lagi.resetAsk'), t('btn.delete'), true)) { fb.resetDemo(); location.reload(); } },
  exitDemo() { useDemo(false); }
};

/* ---------- monthly report (PDF) ---------- */
async function monthlyReport(m) {
  const sn = site() ? site().name : '-';
  let insp = [];
  try { insp = await fb.getWhere('inspections', [['siteId', '==', S.siteId], ['month', '==', m]]); } catch (e) { console.warn(e); }
  const isNow = m === thisMonth();
  const doneKey = new Set(insp.map(i => i.unitId || i.assetId));
  if (isNow) S.assets.forEach(a => targets(a).forEach(x => { if (checkedThisMonth(x.doc)) doneKey.add(x.doc.id); }));
  const allT = S.assets.flatMap(targets);
  const done = allT.filter(x => doneKey.has(x.doc.id)).length;
  const pct = allT.length ? Math.round(done / allT.length * 100) : 0;
  const opened = S.defects.filter(d => (d.tarikh || '').startsWith(m)).sort((a, b) => a.tarikh.localeCompare(b.tarikh));
  const closed = S.defects.filter(d => d.status === 'selesai' && (d.tarikhSelesai || '').startsWith(m)).sort((a, b) => a.tarikhSelesai.localeCompare(b.tarikhSelesai));
  const stillOpen = S.defects.filter(d => d.status !== 'selesai').sort((a, b) => (a.tarikh || '').localeCompare(b.tarikh || ''));
  const fixDays = closed.map(d => Math.max(0, Math.round((new Date(d.tarikhSelesai) - new Date(d.tarikh)) / 86400000))).filter(n => !isNaN(n));
  const avg = fixDays.length ? (fixDays.reduce((a, b) => a + b, 0) / fixDays.length).toFixed(1) : '–';

  const rows = S.assets.slice().sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }))
    .map(a => {
      const ts = targets(a), d = ts.filter(x => doneKey.has(x.doc.id)).length, p = ts.length ? Math.round(d / ts.length * 100) : 0;
      const op = S.defects.filter(x => x.assetId === a.id && x.status !== 'selesai').length;
      return `<tr><td>${esc(nameOf(a))}</td><td>${esc(typeLabel(a.type))}</td><td class="num">${d} / ${ts.length}</td>
        <td><div class="bar"><i style="width:${p}%"></i></div></td><td class="num">${p}%</td><td class="num ${op ? 'bad' : ''}">${op}</td></tr>`;
    }).join('');

  printReport({
    title: `${t('rep.monthly')} — ${monthName(m, undefined, true)}`, by: S.user && S.user.email,
    meta: [[t('rep.ref'), refNo(sn, 'B')], [t('rep.site'), sn], [t('rep.period'), monthName(m, undefined, true)]],
    body: `<h2>${t('rep.summary')}</h2>
      <div class="kpis">
        <div class="kpi"><b>${pct}%</b><span>${t('rep.done')} (${done}/${allT.length})</span></div>
        <div class="kpi"><b>${opened.length}</b><span>${t('rep.opened')}</span></div>
        <div class="kpi"><b>${closed.length}</b><span>${t('rep.closed')}</span></div>
        <div class="kpi"><b>${stillOpen.length}</b><span>${t('rep.stillOpen')}</span></div>
      </div>
      <p class="muted">${t('rep.avgDays')}: <b>${avg}</b></p>
      <h2>${t('rep.inspByAsset')}</h2>
      <table><thead><tr><th>${t('rep.asset')}</th><th>${t('rep.type')}</th><th>${t('rep.done')}</th><th></th><th>%</th><th>${t('csv.openDef')}</th></tr></thead><tbody>${rows || `<tr><td colspan="6">${t('rep.nil')}</td></tr>`}</tbody></table>
      <h2>${t('rep.opened')} (${opened.length})</h2>${defectTable(opened, false)}
      <h2>${t('rep.closed')} (${closed.length})</h2>${defectTable(closed, true)}
      <h2>${t('rep.stillOpen')} (${stillOpen.length})</h2>${defectTable(stillOpen, false)}`
  });
}

/* ---------- checklist editor ---------- */
function editTypes() {
  let ty = 'rumah';
  const s = openSheet('', { full: true });
  const draw = () => {
    const T = types()[ty];
    s.set(`<h3>${t('lagi.types')}</h3><p class="mut small">${t('lagi.typesInfo')}</p>
      <div class="chips">${TYPE_ORDER.map(k => `<button class="chip ${k === ty ? 'on' : ''}" data-t="${k}">${esc(typeLabel(k))}</button>`).join('')}</div>
      <label class="lbl">${t('lagi.typesKel')}</label><textarea class="inp" rows="7" id="kel">${esc(T.kel.map(x => x[1]).join('\n'))}</textarea>
      <label class="lbl">${t('lagi.typesKer')}</label><textarea class="inp" rows="9" id="ker">${esc(T.ker.map(x => x[1]).join('\n'))}</textarea>
      <div class="row-btns"><button class="btn" id="def">${icon('undo', 17)} ${t('lagi.default')}</button><button class="btn primary" id="ok">${icon('check', 17)} ${t('btn.save')}</button></div>`);
    s.el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { ty = b.dataset.t; draw(); });
    s.el.querySelector('#def').onclick = () => {
      s.el.querySelector('#kel').value = DEFAULT_TYPES[ty].kel.map(x => x[1]).join('\n');
      s.el.querySelector('#ker').value = DEFAULT_TYPES[ty].ker.map(x => x[1]).join('\n');
    };
    s.el.querySelector('#ok').onclick = () => {
      const T2 = types()[ty];
      const conv = (txt, old) => {
        const byLabel = new Map([...old, ...DEFAULT_TYPES[ty].kel, ...DEFAULT_TYPES[ty].ker].map(([k, l]) => [l.toLowerCase(), k]));
        const seen = new Set();
        return txt.split('\n').map(x => x.trim()).filter(Boolean).map(l => {
          let k = byLabel.get(l.toLowerCase()) || keyFromLabel(l);
          while (seen.has(k)) k += '2';
          seen.add(k); return { k, l };
        });
      };
      const all = {};
      for (const k of TYPE_ORDER) all[k] = { kel: types()[k].kel.map(([a, b]) => ({ k: a, l: b })), ker: types()[k].ker.map(([a, b]) => ({ k: a, l: b })) };
      all[ty] = { kel: conv(s.el.querySelector('#kel').value, T2.kel), ker: conv(s.el.querySelector('#ker').value, T2.ker) };
      fb.write([{ op: 'set', path: 'config/types', data: { types: all, at: today() } }]).catch(e => toast(t('saveFail', { e: e.message }), 'bad'));
      toast(t('lagi.typesSaved'), 'ok'); s.close();
    };
  };
  draw();
}

/* ---------- import from the old Estate-Perumahan (Realtime Database JSON export) ---------- */
function importSheet() {
  const s = openSheet(`<h3>${t('lagi.import')}</h3>
    <ol class="steps"><li>${t('imp.s1')}</li><li>${t('imp.s2')}</li><li>${t('imp.s3')}</li></ol>
    <p class="mut small">${t('imp.info')}</p>
    <input type="file" accept=".json,application/json" id="f" class="inp"><div id="out"></div>`);
  s.el.querySelector('#f').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const out = s.el.querySelector('#out');
    out.innerHTML = `<p>${t('imp.reading')}</p>`;
    try {
      const plan = planImport(JSON.parse(await file.text()));
      out.innerHTML = `<div class="ok-box">${plan.summary.map(esc).join('<br>')}</div><button class="btn primary block big" id="go">${icon('upload', 18)} ${t('imp.go')}</button>`;
      out.querySelector('#go').onclick = async () => {
        out.innerHTML = `<p>${t('imp.running')}</p>`;
        for (const p of plan.photos) {
          const blob = await (await fetch(p.dataUrl)).blob();
          const ref = await addPhoto(blob, { path: p.path, field: p.field, mode: 'array' });
          const op = plan.ops.find(o => o.path === p.path);
          op.data[p.field] = (op.data[p.field] || []).map(x => x === p.oldId ? ref : x);
        }
        for (const o of plan.ops) for (const f of ['photos', 'gambarTindakan']) if (o.data[f]) o.data[f] = o.data[f].filter(x => String(x).startsWith('local:'));
        await Promise.race([fb.write(plan.ops), new Promise(r => setTimeout(r, 8000))]);
        out.innerHTML = `<div class="ok-box">${icon('ok', 18)} ${t('imp.done', { n: plan.ops.length })}${plan.photos.length ? ' ' + t('imp.donePhotos', { n: plan.photos.length }) : ''}</div>`;
        toast(t('imp.finished'), 'ok');
      };
    } catch (err) { console.error(err); out.innerHTML = `<p class="bad-t">${esc(t('imp.bad', { e: err.message }))}</p>`; }
  };
}

const CAT = { pekerja: ['rumah'], jalan: ['jalan'], office: ['bangunan', 'Pejabat'], kedai: ['bangunan', 'Kedai / Mart'],
  dewan: ['bangunan', 'Dewan Serbaguna'], store: ['bangunan', 'Store / Depo'], surau: ['bangunan', 'Surau'] };
const vals = o => Array.isArray(o) ? o.filter(Boolean) : Object.values(o || {});
const sid = s => String(s).replace(/[\/.#$\[\]\s]+/g, '_');

export function planImport(j) {
  const layouts = j.layouts || (Object.values(j).some(v => v && v.elements) ? j : null);
  if (!layouts) throw new Error('"layouts"?');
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
    const opens = {};
    const assetIds = {};
    let nA = 0, nU = 0, nD = 0, nP = 0;
    const addDefect = (id, d, gambar, gambarTindakan) => {
      const path = 'defects/' + id;
      d.photos = gambar ? [gambar] : []; d.gambarTindakan = gambarTindakan ? [gambarTindakan] : [];
      ops.push({ op: 'set', path, data: d }); nD++;
      for (const [f, g] of [['photos', gambar], ['gambarTindakan', gambarTindakan]]) {
        if (g && typeof photoData[g] === 'string' && photoData[g].startsWith('data:')) { photos.push({ path, field: f, oldId: g, dataUrl: photoData[g] }); nP++; }
      }
      if (d.status !== 'selesai') { const tp = d.unitId ? 'units/' + d.unitId : 'assets/' + d.assetId; (opens[tp] ||= {})[d.itemKey] = id; }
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
        for (const [k, e] of Object.entries(door.checklist || {})) {
          if (!e || !e.status || !e.keadaan) continue;
          addDefect('i_' + sid(lid) + '_kel_' + i + '_' + sid(el.id) + '_' + k, { siteId, assetId: aid, unitId: uidd, assetName: el.name || '', unitName: (door.label || '').trim() || 'Pintu ' + (i + 1),
            type, itemKey: 'kel_' + k, item: 'Ganti/Rosak: ' + (KEL[k] || k), catatan: '', status: 'baru', tarikh: e.tarikh || today(), by: 'Import', source: 'import' }, e.gambar);
        }
      });
    }
    for (const r of vals(L.defectLog)) {
      if (!r || !r.id) continue;
      const A = assetIds[r.itemId];
      const aid = A ? A.aid : 'i_' + sid(lid) + '_' + sid(r.itemId || 'x');
      const unitId = r.di >= 0 && A ? aid + '_' + r.di : null;
      addDefect('i_' + sid(lid) + '_' + sid(r.id), { siteId, assetId: aid, unitId, assetName: r.building || (A && A.name) || '', unitName: r.door || '', penghuni: r.penghuni || '',
        type: A ? A.type : (CAT[r.category] || ['bangunan'])[0], itemKey: r.key, item: r.label || r.key, catatan: r.catatan || '',
        status: ST[r.tindakan] || 'baru', tarikh: r.tarikh || (r.dicipta || '').slice(0, 10) || today(), pihak: r.pihak || '', notaTindakan: r.catatanTindakan || '',
        tarikhTindakan: r.tarikhTindakan || '', ...(r.tarikhSelesai ? { tarikhSelesai: r.tarikhSelesai } : {}), by: 'Import', source: 'import' }, r.gambar, r.gambarTindakan);
    }
    for (const [tp, o] of Object.entries(opens)) { const op = ops.find(x => x.path === tp); if (op) op.data.open = o; }
    summary.push(t('imp.summary', { s: nm, a: nA, u: nU, d: nD }) + (nP ? t('imp.photosN', { n: nP }) : ''));
  }
  if (!summary.length) throw new Error('layouts');
  return { ops, photos, summary };
}
