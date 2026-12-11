/* QR codes: one per unit or per asset. Each code holds a fixed id, so renaming or adding
   units never moves a sticker to the wrong room. Stickers carry the hint in all three languages. */
import { esc, openSheet, toast } from './util.js';
import { t, tr } from './i18n.js';
import { icon } from './icons.js';
import { site, nameOf } from './store.js';
import { APP_NAME, COMPANY_NAME, BRAND_COLOR, logoAbs } from './brand.js';

export function qrLink(asset, unit) {
  return new URL(`qr.html?a=${encodeURIComponent(asset.id)}${unit ? '&u=' + encodeURIComponent(unit.id) : ''}`, location.href).href;
}

export function qrSVG(text, px = 220) {
  const qr = window.makeQr(text, 'M'), n = qr.getModuleCount(), m = 2, size = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

const title = (a, u) => u ? `${nameOf(a)} • ${u.name}` : nameOf(a);
const hints3 = () => ['ms', 'en', 'tl'].map(L => tr(L, 'qr.hint'));

export function showQR(asset, unit) {
  const link = qrLink(asset, unit);
  const s = openSheet(`<div class="qr-box"><h3>${esc(title(asset, unit))}</h3>
    <div class="qr-img">${qrSVG(link, 240)}</div>
    <p class="mut">${t('qr.hint')}. ${t('qr.noLogin')}</p>
    <div class="row-btns"><button class="btn" data-print>${icon('printer', 17)} ${t('btn.print')}</button><button class="btn" data-png>${icon('download', 17)} ${t('qr.save')}</button><button class="btn" data-copy>${icon('link', 17)} ${t('qr.copy')}</button></div>
    <a class="small" href="${esc(link)}" target="_blank" rel="noopener">${t('qr.open')}</a></div>`);
  s.el.querySelector('[data-print]').onclick = () => printLabels([{ asset, unit }]);
  s.el.querySelector('[data-copy]').onclick = () => navigator.clipboard.writeText(link).then(() => toast(t('qr.copied'), 'ok'));
  s.el.querySelector('[data-png]').onclick = () => savePNG(asset, unit, link);
}

async function savePNG(asset, unit, link) {
  const W = 800, H = 1060, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = BRAND_COLOR; g.fillRect(0, 0, W, 70);
  g.fillStyle = '#fff'; g.font = 'bold 30px system-ui'; g.textAlign = 'center';
  g.fillText((COMPANY_NAME || APP_NAME) + (site() ? '  ·  ' + site().name : ''), W / 2, 46, W - 40);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSVG(link, 620));
  await img.decode();
  g.drawImage(img, 90, 190, 620, 620);
  g.fillStyle = '#111'; g.font = 'bold 50px system-ui'; g.fillText(title(asset, unit), W / 2, 150, W - 40);
  g.font = '28px system-ui'; g.fillStyle = '#333';
  hints3().forEach((h, i) => g.fillText(h, W / 2, 880 + i * 44, W - 40));
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png'); a.download = `QR-${title(asset, unit).replace(/[^\w\- ]+/g, '').trim()}.png`; a.click();
}

/* A4 sheet of sticker labels: 3 across */
export function printLabels(list) {
  const w = window.open('', '_blank');
  if (!w) { toast(t('qr.popup'), 'bad'); return; }
  const logo = logoAbs(), co = COMPANY_NAME || APP_NAME;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>QR</title><style>
    @page{size:A4;margin:8mm}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
    .g{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
    .l{border:1px solid #cfd6d2;border-radius:3mm;overflow:hidden;text-align:center;break-inside:avoid}
    .hd{background:${BRAND_COLOR};color:#fff;font-size:7.5pt;font-weight:700;padding:1.6mm 2mm;display:flex;align-items:center;justify-content:center;gap:2mm}
    .hd img{height:4.5mm;background:#fff;border-radius:1mm;padding:.3mm}
    .l b{display:block;font-size:12.5pt;margin:2mm 2mm 0}.l svg{width:42mm;height:42mm;display:block;margin:1mm auto}
    .l small{display:block;font-size:6.6pt;color:#333;line-height:1.35;padding:0 2mm 2.2mm}</style></head><body><div class="g">
    ${list.map(({ asset, unit }) => `<div class="l"><div class="hd">${logo ? `<img src="${esc(logo)}" alt="">` : ''}${esc(co)}${site() ? ' · ' + esc(site().name) : ''}</div>
      <b>${esc(title(asset, unit))}</b>${qrSVG(qrLink(asset, unit))}<small>${hints3().map(esc).join('<br>')}</small></div>`).join('')}
    </div><script>window.onload=()=>setTimeout(()=>print(),500)<\/script></body></html>`);
  w.document.close();
}
