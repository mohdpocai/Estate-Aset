/* Page opened by a QR sticker. No login (anonymous sign-in), shows ONE unit/asset only:
   the monthly checklist + report damage, then send to WhatsApp. Language switch at the top. */
import { fb } from './db.js';
import { applyTypeOverrides, typeOf } from './types.js';
import { t, typeLabel, langSwitch, bindLangSwitch } from './i18n.js';
import { icon } from './icons.js';
import { esc, $ } from './util.js';
import { applyBrand, logoHTML, APP_NAME, COMPANY_NAME } from './brand.js';
import { renderInspect, shareReport } from './inspect.js';

applyBrand();
const P = new URLSearchParams(location.search);
const aId = P.get('a'), uId = P.get('u');
const view = $('#view');
$('#brand').innerHTML = `${logoHTML(30, true)}<span class="qr-co"><b>${esc(COMPANY_NAME || APP_NAME)}</b><span id="siteN"></span></span>`;
$('#lang').innerHTML = langSwitch('on-dark');
bindLangSwitch($('#lang'));
const fail = msg => { view.innerHTML = `<div class="empty"><div class="empty-ico bad">${icon('alert', 34)}</div><h2>${esc(msg)}</h2><p class="mut">${t('qr.contact')}</p></div>`; };

if (!aId) fail(t('qr.bad'));
else {
  let started = false;
  fb.onUser(async u => {
    if (!u) { fb.loginAnon().catch(e => fail(t('qr.noConn', { e: e.code || e.message }))); return; }
    if (started) return; started = true;
    try {
      const [cfg, asset, unit] = await Promise.all([fb.getOne('config/types'), fb.getOne('assets/' + aId), uId ? fb.getOne('units/' + uId) : null]);
      applyTypeOverrides(cfg && cfg.types);
      if (!asset) return fail(t('qr.gone'));
      if (uId && !unit) return fail(t('qr.unitGone'));
      const site = await fb.getOne('sites/' + asset.siteId).catch(() => null);
      const T = typeOf(asset);
      const target = unit ? { kind: 'unit', doc: unit } : { kind: 'asset', doc: asset };
      document.title = (unit ? unit.name + ' · ' : '') + (asset.name || typeLabel(asset.type));
      $('#siteN').textContent = site ? site.name : '';
      view.innerHTML = `<div class="det-h"><span class="c-ico big" style="--tc:${T.color}">${icon(T.icon, 26)}</span><div>
        <h3>${esc(unit ? unit.name : asset.name || typeLabel(asset.type))}</h3><span class="mut">${esc(unit ? (asset.name || typeLabel(asset.type)) + (unit.penghuni ? ' · ' + unit.penghuni : '') : typeLabel(asset.type))}</span></div></div>
        <div id="insp"></div>`;
      renderInspect($('#insp'), {
        asset, target, mode: 'qr', by: localStorage.getItem('estateAsetQrName') || (u.email || ''), siteName: site ? site.name : '',
        onSaved: res => {
          view.innerHTML = `<div class="done-box"><div class="empty-ico ${res.newDefs.length ? 'bad' : 'good'}">${icon(res.newDefs.length ? 'alert' : 'ok', 34)}</div><h2>${t('qr.thanks')}</h2>
            <p class="mut">${t('qr.saved')}${res.newDefs.length ? ' ' + t('qr.reportedN', { n: res.newDefs.length }) : ''}</p>
            <button class="btn wa block big" id="wa">${icon('chat', 18)} ${t('qr.wa')}</button>
            <button class="btn block" onclick="location.reload()">${icon('undo', 17)} ${t('qr.again')}</button></div>`;
          $('#wa').onclick = () => shareReport(res);
        }
      });
    } catch (e) { console.error(e); fail(e.code === 'permission-denied' ? t('qr.denied') : t('qr.err', { e: e.code || e.message })); }
  });
}
