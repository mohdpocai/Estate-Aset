/* Pelan: estate map. Colour = status (⚠️ rosak, ⏳ belum semak, ✅ baik). Tap a block to open it.
   ✏️ Edit mode: drag to move, corner handle to resize, ⟳ to rotate. Pinch / wheel to zoom, drag to pan. */
import { S, assetStatus, nameOf, unitsOf, updateDoc } from './store.js';
import { typeOf } from './types.js';
import { esc, toast } from './util.js';
import { t } from './i18n.js';
import { icon } from './icons.js';
import { openAsset, newAssetSheet } from './views.js';

const ST = { rosak: '#dc2626', belum: '#d97706', ok: '#16a34a' };
const GLY = { rosak: '!', belum: '…', ok: '✓' };
let vb = JSON.parse(localStorage.getItem('estateAsetVB') || 'null');
let edit = false, sel = null, drag = null, focusId = null;
const GRID = 10, snap = v => Math.round(v / GRID) * GRID;

export function renderPelan(el, opts) {
  if (opts && opts.focus) focusId = opts.focus;
  if (!el.querySelector('#map')) mount(el);
  if (!drag) draw(el);
}

function mount(el) {
  el.innerHTML = `<div class="map-wrap">
    <svg id="map" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M20 0H0V20" fill="none" stroke="var(--grid)" stroke-width="1"/></pattern></defs>
      <rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#grid)" class="bg"/><g id="items"></g></svg>
    <div class="map-tools">
      <button class="mt" id="mEdit" title="${t('map.edit')}" aria-label="${t('map.edit')}">${icon('edit', 20)}</button>
      <button class="mt" id="mAdd" title="${t('map.add')}" aria-label="${t('map.add')}" hidden>${icon('plus', 20)}</button>
      <button class="mt" id="mRot" title="${t('map.rot')}" aria-label="${t('map.rot')}" hidden>${icon('rotate', 20)}</button>
      <button class="mt" id="mOff" title="${t('map.off')}" aria-label="${t('map.off')}" hidden>${icon('removeMap', 20)}</button>
      <button class="mt" id="mFit" title="${t('map.fit')}" aria-label="${t('map.fit')}">${icon('fit', 20)}</button>
    </div>
    <div class="legend"><span><i style="background:${ST.rosak}"></i>${t('st.rosak')}</span><span><i style="background:${ST.belum}"></i>${t('st.belum')}</span><span><i style="background:${ST.ok}"></i>${t('st.ok')}</span></div>
    <div class="edit-hint" hidden>${t('map.hint')}</div>
  </div>`;
  const svg = el.querySelector('#map');
  el.querySelector('#mEdit').onclick = () => { edit = !edit; sel = null; tools(el); draw(el); toast(edit ? t('map.editOn') : t('map.editOff')); };
  el.querySelector('#mFit').onclick = () => { fit(svg); applyVB(svg); };
  el.querySelector('#mAdd').onclick = () => { const r = svg.getBoundingClientRect(); const p = toWorld(svg, r.left + r.width / 2, r.top + r.height / 2); newAssetSheet({ x: snap(p.x - 70), y: snap(p.y - 40) }); };
  el.querySelector('#mRot').onclick = () => { const a = S.assets.find(x => x.id === sel); if (a) updateDoc('assets/' + a.id, { rot: ((a.rot || 0) + 90) % 360 }); };
  el.querySelector('#mOff').onclick = () => { const a = S.assets.find(x => x.id === sel); if (a) { updateDoc('assets/' + a.id, { x: null, y: null }); sel = null; tools(el); } };
  tools(el);
  if (!vb) fit(svg);
  applyVB(svg);
  gestures(el, svg);
}
function tools(el) {
  el.querySelector('#mEdit').classList.toggle('on', edit);
  el.querySelector('#mAdd').hidden = !edit;
  el.querySelector('#mRot').hidden = el.querySelector('#mOff').hidden = !(edit && sel);
  el.querySelector('.edit-hint').hidden = !edit;
}

function draw(el) {
  const g = el.querySelector('#items'); if (!g) return;
  const list = S.assets.filter(a => a.x != null);
  if (focusId) {
    const a = list.find(x => x.id === focusId); focusId = null;
    if (a) { const svg = el.querySelector('#map'); vb = { x: a.x + (a.w || 100) / 2 - vb.w / 2, y: a.y + (a.h || 60) / 2 - vb.h / 2, w: vb.w, h: vb.h }; applyVB(svg); sel = a.id; }
  }
  g.innerHTML = list.map(a => {
    const T = typeOf(a), st = assetStatus(a), w = a.w || T.w, h = a.h || T.h, road = a.type === 'jalan';
    const n = unitsOf(a.id).length;
    const fs = Math.max(9, Math.min(16, Math.min(w, h) / 4));
    return `<g class="it ${sel === a.id ? 'sel' : ''}" data-id="${a.id}" transform="translate(${a.x} ${a.y}) rotate(${a.rot || 0} ${w / 2} ${h / 2})">
      <rect width="${w}" height="${h}" rx="${road ? 2 : 8}" fill="${T.color}" fill-opacity="${road ? .35 : .14}" stroke="${road && st === 'ok' ? T.color : ST[st]}"
        stroke-width="${st === 'rosak' ? 4 : 2.5}" ${st === 'belum' ? 'stroke-dasharray="7 4"' : ''}/>
      <text x="${w / 2}" y="${h / 2 - (n ? fs * .3 : -fs * .35)}" text-anchor="middle" font-size="${fs}" font-weight="700" class="lbl-t">${esc(nameOf(a))}</text>
      ${n ? `<text x="${w / 2}" y="${h / 2 + fs * .95}" text-anchor="middle" font-size="${fs * .75}" class="lbl-s">${esc(t('aset.unitsN', { n }))}</text>` : ''}
      ${road ? '' : `<circle cx="${w - 11}" cy="11" r="8" fill="${ST[st]}"/><text x="${w - 11}" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${GLY[st]}</text>`}
      ${edit && sel === a.id ? `<rect class="hdl" x="${w - 14}" y="${h - 14}" width="22" height="22" rx="4"/>` : ''}
    </g>`;
  }).join('');
  if (!list.length && !el.querySelector('.map-empty')) {
    el.querySelector('.map-wrap').insertAdjacentHTML('beforeend', `<div class="map-empty">${t('map.empty')}</div>`);
  } else if (list.length) el.querySelector('.map-empty')?.remove();
}

function fit(svg) {
  const list = S.assets.filter(a => a.x != null);
  const r = svg.getBoundingClientRect(), ar = (r.height || 600) / (r.width || 400);
  if (!list.length) { vb = { x: -20, y: -20, w: 600, h: 600 * ar }; return; }
  const x0 = Math.min(...list.map(a => a.x)) - 40, y0 = Math.min(...list.map(a => a.y)) - 40;
  const x1 = Math.max(...list.map(a => a.x + (a.w || 100))) + 40, y1 = Math.max(...list.map(a => a.y + (a.h || 60))) + 40;
  let w = x1 - x0, h = y1 - y0;
  if (h / w > ar) w = h / ar; else h = w * ar;
  vb = { x: x0, y: y0, w, h };
}
function applyVB(svg) { svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); localStorage.setItem('estateAsetVB', JSON.stringify(vb)); }
function toWorld(svg, cx, cy) { const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse()); return { x: p.x, y: p.y }; }
function zoomAt(svg, cx, cy, f) {
  const p = toWorld(svg, cx, cy);
  const w = Math.min(20000, Math.max(80, vb.w / f)), k = w / vb.w;
  vb = { x: p.x - (p.x - vb.x) * k, y: p.y - (p.y - vb.y) * k, w, h: vb.h * k };
  applyVB(svg);
}

function gestures(el, svg) {
  const pts = new Map();
  let pinch = null;
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(svg, e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      drag = null; return;
    }
    const it = e.target.closest('.it'), id = it && it.dataset.id;
    const a = id && S.assets.find(x => x.id === id);
    const w0 = toWorld(svg, e.clientX, e.clientY);
    if (edit && a && e.target.classList.contains('hdl')) drag = { kind: 'size', a, w0, ow: a.w || typeOf(a).w, oh: a.h || typeOf(a).h, moved: false, sx: e.clientX, sy: e.clientY };
    else if (edit && a) drag = { kind: 'move', a, w0, ox: a.x, oy: a.y, moved: false, sx: e.clientX, sy: e.clientY, node: it };
    else drag = { kind: 'pan', a, vb0: { ...vb }, sx: e.clientX, sy: e.clientY, moved: false };
  });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(svg, pinch.cx, pinch.cy, d / pinch.d); pinch.d = d; return;
    }
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (drag.kind === 'pan') {
      const k = vb.w / svg.getBoundingClientRect().width;
      vb = { ...drag.vb0, x: drag.vb0.x - (e.clientX - drag.sx) * k, y: drag.vb0.y - (e.clientY - drag.sy) * k };
      applyVB(svg);
    } else {
      const p = toWorld(svg, e.clientX, e.clientY), dx = p.x - drag.w0.x, dy = p.y - drag.w0.y;
      if (drag.kind === 'move') { drag.nx = snap(drag.ox + dx); drag.ny = snap(drag.oy + dy); drag.a.x = drag.nx; drag.a.y = drag.ny; }
      else { drag.a.w = Math.max(30, snap(drag.ow + dx)); drag.a.h = Math.max(20, snap(drag.oh + dy)); }
      const d0 = drag; drag = null; draw(el); drag = d0;
    }
  });
  const end = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) {
      if (d.a) { if (edit) { sel = d.a.id; tools(el); draw(el); } else openAsset(d.a.id); }
      else if (edit && sel) { sel = null; tools(el); draw(el); }
      return;
    }
    if (d.kind === 'move') { sel = d.a.id; updateDoc('assets/' + d.a.id, { x: d.a.x, y: d.a.y }); tools(el); }
    if (d.kind === 'size') updateDoc('assets/' + d.a.id, { w: d.a.w, h: d.a.h });
    draw(el);
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}
