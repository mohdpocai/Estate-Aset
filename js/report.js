/* Formal printed reports: letterhead, reference number, details table, sign-off boxes, page numbers.
   Opens the browser print window: choose "Save as PDF" to keep a PDF. */
import { t } from './i18n.js';
import { esc, fmtDate, today, toast } from './util.js';
import { APP_NAME, COMPANY_NAME, BRAND_COLOR, logoAbs } from './brand.js';

export function refNo(siteName, code = 'R') {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const s = String(siteName || 'EA').toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 8) || 'EA';
  return `${s}/${code}/${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

export function printReport({ title, meta = [], body, signoff = true, by = '' }) {
  const w = window.open('', '_blank');
  if (!w) { toast(t('qr.popup'), 'bad'); return; }
  const logo = logoAbs();
  const company = COMPANY_NAME || APP_NAME;
  w.document.write(`<!DOCTYPE html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  @page{size:A4;margin:16mm 14mm 18mm;
    @bottom-left{content:"${esc(company)} · ${esc(t('rep.internal'))}";font:8pt system-ui;color:#666}
    @bottom-right{content:"${esc(t('rep.page'))} " counter(page) " ${esc(t('rep.of'))} " counter(pages);font:8pt system-ui;color:#666}}
  *{box-sizing:border-box}body{margin:0;font:10pt/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1b1f1d}
  .lh{display:flex;align-items:center;gap:12px;border-bottom:3px solid ${BRAND_COLOR};padding-bottom:10px;margin-bottom:14px}
  .lh img{height:46px}.mark{width:46px;height:46px;border-radius:10px;background:${BRAND_COLOR};color:#fff;display:grid;place-items:center;font-weight:800;font-size:17pt}
  .lh .co{font-size:13pt;font-weight:800}.lh .sys{color:#555;font-size:9pt}.lh .r{margin-left:auto;text-align:right;font-size:9pt;color:#444}
  h1{font-size:16pt;margin:0 0 8px;color:${BRAND_COLOR}}h2{font-size:11.5pt;margin:18px 0 6px;padding-bottom:3px;border-bottom:1px solid #ccd}
  table{width:100%;border-collapse:collapse}th,td{border:1px solid #c9d0cc;padding:5px 6px;text-align:left;vertical-align:top}
  th{background:#eef2ef;font-weight:700}tr{break-inside:avoid}thead{display:table-header-group}
  .meta{width:auto;margin-bottom:8px}.meta td{border:0;padding:2px 14px 2px 0}.meta td:first-child{color:#555}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0}.kpi{border:1px solid #c9d0cc;border-radius:6px;padding:8px}
  .kpi b{display:block;font-size:17pt}.kpi span{font-size:8.5pt;color:#555}
  .num{text-align:right;font-variant-numeric:tabular-nums}.muted{color:#666}.bad{color:#b91c1c;font-weight:700}.good{color:#15803d;font-weight:700}
  img.ph{width:64px;height:64px;object-fit:cover;margin:1px;border-radius:3px}
  .sig{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:28px;break-inside:avoid}
  .sig>div{border:1px solid #c9d0cc;border-radius:6px;padding:8px 10px;min-height:130px;display:flex;flex-direction:column}
  .sig b{font-size:9pt}.sig span.line:first-of-type{margin-top:40px}.sig .line{display:block;margin-top:auto;border-top:1px solid #999;padding-top:3px;font-size:8.5pt;color:#555}
  .bar{height:7px;background:#e4e8e5;border-radius:9px;overflow:hidden;min-width:60px}.bar i{display:block;height:100%;background:${BRAND_COLOR}}
  @media screen{body{max-width:820px;margin:20px auto;padding:0 16px}}
  </style></head><body>
  <div class="lh">${logo ? `<img src="${esc(logo)}" alt="">` : `<div class="mark">${esc(company.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</div>`}
    <div><div class="co">${esc(company)}</div>${COMPANY_NAME ? `<div class="sys">${esc(APP_NAME)}</div>` : ''}</div>
    <div class="r">${esc(t('rep.printed'))}: ${fmtDate(today())}<br>${by ? esc(t('rep.by')) + ': ' + esc(by) : ''}</div></div>
  <h1>${esc(title)}</h1>
  <table class="meta">${meta.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>
  ${body}
  ${signoff ? `<div class="sig">${['rep.prepared', 'rep.checked', 'rep.approved'].map(k => `<div><b>${esc(t(k))}</b>
    <span class="line">${esc(t('rep.sign'))}</span><span class="line" style="margin-top:18px">${esc(t('rep.name'))}</span><span class="line" style="margin-top:18px">${esc(t('rep.date'))}</span></div>`).join('')}</div>` : ''}
  <script>window.onload=()=>setTimeout(()=>print(),700)<\/script></body></html>`);
  w.document.close();
}
