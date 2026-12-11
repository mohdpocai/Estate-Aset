/* Page opened by a QR sticker. No login (anonymous sign-in), shows ONE unit/asset only:
   the monthly checklist + report damage, then send to WhatsApp. Nothing else can be reached from here. */
import { fb } from './db.js';
import { APP_NAME } from './config.js';
import { applyTypeOverrides, typeOf } from './types.js';
import { esc, $ } from './util.js';
import { renderInspect, shareReport } from './inspect.js';

const P = new URLSearchParams(location.search);
const aId = P.get('a'), uId = P.get('u');
const view = $('#view');
const fail = msg => { view.innerHTML = `<div class="empty"><div class="big-ico">🔍</div><h2>${esc(msg)}</h2><p class="mut">Sila hubungi penyelia.</p></div>`; };

if (!aId) fail('Kod QR tidak lengkap');
else {
  let started = false;
  fb.onUser(async u => {
    if (!u) { fb.loginAnon().catch(e => fail('Tidak dapat sambung: ' + (e.code || e.message))); return; }
    if (started) return; started = true;
    try {
      const [cfg, asset, unit] = await Promise.all([fb.getOne('config/types'), fb.getOne('assets/' + aId), uId ? fb.getOne('units/' + uId) : null]);
      applyTypeOverrides(cfg && cfg.types);
      if (!asset) return fail('Aset ini sudah tiada');
      if (uId && !unit) return fail('Pintu / unit ini sudah tiada');
      const site = await fb.getOne('sites/' + asset.siteId).catch(() => null);
      const t = typeOf(asset);
      const target = unit ? { kind: 'unit', doc: unit } : { kind: 'asset', doc: asset };
      document.title = (unit ? unit.name + ' · ' : '') + (asset.name || t.label);
      $('#hdr').textContent = `${t.icon} ${site ? site.name : APP_NAME}`;
      view.innerHTML = `<div class="det-h"><span class="c-ico big" style="--tc:${t.color}">${t.icon}</span><div>
        <h3>${esc(unit ? unit.name : asset.name || t.label)}</h3><span class="mut">${esc(unit ? (asset.name || t.label) + (unit.penghuni ? ' · ' + unit.penghuni : '') : t.label)}</span></div></div>
        <div id="insp"></div>`;
      renderInspect($('#insp'), {
        asset, target, mode: 'qr', by: localStorage.getItem('estateAsetQrName') || (u.email || ''), siteName: site ? site.name : '',
        onSaved: res => {
          view.innerHTML = `<div class="done-box"><div class="big-ico">${res.newDefs.length ? '⚠️' : '✅'}</div><h2>Terima kasih!</h2>
            <p class="mut">Semakan disimpan.${res.newDefs.length ? ' ' + res.newDefs.length + ' kerosakan dilaporkan.' : ''}</p>
            <button class="btn wa block big" id="wa">📤 Hantar ke WhatsApp penyelia</button>
            <button class="btn block" onclick="location.reload()">Isi semula</button></div>`;
          $('#wa').onclick = () => shareReport(res);
        }
      });
    } catch (e) { console.error(e); fail(e.code === 'permission-denied' ? 'Tiada kebenaran (semak Firestore rules)' : 'Ralat: ' + (e.code || e.message)); }
  });
}
