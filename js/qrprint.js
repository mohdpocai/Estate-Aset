/* QR codes: one per unit (pintu) or per asset. Each code holds a fixed id, so renaming or adding
   doors never moves a sticker to the wrong room. */
import { APP_NAME } from './config.js';
import { esc, openSheet, toast } from './util.js';
import { typeOf } from './types.js';
import { site, nameOf } from './store.js';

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

export function showQR(asset, unit) {
  const link = qrLink(asset, unit);
  const s = openSheet(`<div class="qr-box"><h3>${esc(title(asset, unit))}</h3>
    <div class="qr-img">${qrSVG(link, 240)}</div>
    <p class="mut">Imbas untuk isi semakan & lapor kerosakan. Tidak perlu log masuk.</p>
    <div class="row-btns"><button class="btn" data-print>🖨️ Cetak</button><button class="btn" data-png>⬇️ Simpan gambar</button><button class="btn" data-copy>🔗 Salin pautan</button></div>
    <a class="mut small" href="${esc(link)}" target="_blank" rel="noopener">Buka halaman QR</a></div>`);
  s.el.querySelector('[data-print]').onclick = () => printLabels([{ asset, unit }]);
  s.el.querySelector('[data-copy]').onclick = () => navigator.clipboard.writeText(link).then(() => toast('Pautan disalin'));
  s.el.querySelector('[data-png]').onclick = () => savePNG(asset, unit, link);
}

async function savePNG(asset, unit, link) {
  const W = 800, H = 980, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSVG(link, 680));
  await img.decode();
  g.drawImage(img, 60, 150, 680, 680);
  g.fillStyle = '#111'; g.textAlign = 'center';
  g.font = 'bold 48px system-ui'; g.fillText(title(asset, unit), W / 2, 90, W - 40);
  g.font = '30px system-ui'; g.fillText((site() ? site().name + ' · ' : '') + 'Imbas untuk semakan / aduan', W / 2, 890, W - 40);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png'); a.download = `QR-${title(asset, unit).replace(/[^\w\- ]+/g, '').trim()}.png`; a.click();
}

/* A4 sheet of sticker labels: 3 across */
export function printLabels(list) {
  const w = window.open('', '_blank');
  if (!w) { toast('Benarkan pop-up untuk cetak', 'bad'); return; }
  w.document.write(`<html><head><title>Kod QR</title><style>
    @page{size:A4;margin:8mm}body{margin:0;font-family:system-ui}
    .g{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
    .l{border:1px dashed #999;border-radius:3mm;padding:3mm;text-align:center;break-inside:avoid}
    .l b{display:block;font-size:13pt;margin-bottom:1mm}.l svg{width:45mm;height:45mm}
    .l small{display:block;font-size:8pt;color:#444}.top{font-size:8pt;color:#666}</style></head><body><div class="g">
    ${list.map(({ asset, unit }) => `<div class="l"><div class="top">${esc(APP_NAME)}${site() ? ' · ' + esc(site().name) : ''} · ${typeOf(asset).icon}</div>
      <b>${esc(title(asset, unit))}</b>${qrSVG(qrLink(asset, unit))}<small>Imbas untuk semakan &amp; aduan kerosakan</small></div>`).join('')}
    </div><script>setTimeout(()=>print(),500)<\/script></body></html>`);
  w.document.close();
}
