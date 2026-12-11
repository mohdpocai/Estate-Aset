/* Live data for the chosen lokasi (site) + the actions that change it. */
import { fb, } from './db.js';
import { applyTypeOverrides, types, typeOf } from './types.js';
import { thisMonth, today, daysSince } from './util.js';
import { t, typeLabel, fieldLabel } from './i18n.js';
import { deleteRemote } from './photos.js';

export const S = {
  user: null, sites: [], siteId: localStorage.getItem('estateAsetSite') || '',
  assets: [], units: [], defects: [], loaded: { assets: false, units: false, defects: false }
};
const subs = new Set();
export function onChange(cb) { subs.add(cb); return () => subs.delete(cb); }
let raf = 0;
function changed() { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => subs.forEach(cb => cb())); }

let unsub = [];
export function start() {
  fb.watchColl('sites', list => {
    S.sites = list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    if (!S.sites.find(s => s.id === S.siteId) && S.sites.length) setSite(S.sites[0].id);
    changed();
  });
  fb.watchDoc('config/types', d => { applyTypeOverrides(d && d.types); changed(); });
  if (S.siteId) listenSite();
}
export function setSite(id) {
  S.siteId = id; localStorage.setItem('estateAsetSite', id);
  listenSite(); changed();
}
function listenSite() {
  unsub.forEach(f => f()); unsub = [];
  S.assets = []; S.units = []; S.defects = []; S.loaded = { assets: false, units: false, defects: false };
  const w = (name, key) => fb.watchColl(name, list => { S[key] = list; S.loaded[key] = true; changed(); }, S.siteId);
  unsub = [w('assets', 'assets'), w('units', 'units'), w('defects', 'defects')];
}
export const site = () => S.sites.find(s => s.id === S.siteId);

/* ---------- lookups ---------- */
export const assetById = id => S.assets.find(a => a.id === id);
export const unitById = id => S.units.find(u => u.id === id);
export const unitsOf = aid => S.units.filter(u => u.assetId === aid).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
export const nameOf = a => (a && (a.name || '').trim()) || (a ? typeLabel(a.type) : '');
export const isOpen = d => d.status !== 'selesai';
export const openDefects = () => S.defects.filter(isOpen);
export const defectsOf = (assetId, unitId) => S.defects.filter(d => d.assetId === assetId && (unitId === undefined || (d.unitId || null) === (unitId || null)));

/* Inspection targets: each unit of a unit-type (rumah), otherwise the asset itself */
export function targets(asset) {
  return typeOf(asset).units ? unitsOf(asset.id).map(u => ({ kind: 'unit', doc: u, asset })) : [{ kind: 'asset', doc: asset, asset }];
}
export const checkedThisMonth = doc => !!(doc && doc.semak && doc.semak.month === thisMonth());
export const openCount = doc => Object.keys((doc && doc.open) || {}).length;

/* 'rosak' (open defect) > 'belum' (not inspected this month) > 'ok' */
export function assetStatus(asset) {
  const ts = targets(asset);
  if (openCount(asset) || ts.some(t => openCount(t.doc))) return 'rosak';
  if (!ts.length || ts.some(t => !checkedThisMonth(t.doc))) return 'belum';
  return 'ok';
}
export function expiries(withinDays = 30) {
  const out = [];
  for (const a of S.assets) {
    for (const [key, label0, kind] of typeOf(a).fields) {
      const label = fieldLabel(a.type, key, label0);
      if (kind !== 'date' || !a.info || !a.info[key]) continue;
      const left = -daysSince(a.info[key]);
      if (left <= withinDays) out.push({ asset: a, label, date: a.info[key], left });
    }
  }
  return out.sort((x, y) => x.left - y.left);
}

/* ---------- sites ---------- */
export function addSite(name) {
  const id = fb.newId('sites');
  fb.write([{ op: 'set', path: 'sites/' + id, data: { name, createdAt: today() } }]).catch(err);
  setSite(id);
}
export function renameSite(id, name) { fb.write([{ op: 'update', path: 'sites/' + id, data: { name } }]).catch(err); }

/* ---------- assets & units ---------- */
export function createAsset(type, name, unitCount = 0, pos) {
  const T = types()[type];
  const id = fb.newId('assets');
  const data = { siteId: S.siteId, type, name: name || typeLabel(type), info: {}, open: {}, createdAt: today() };
  if (pos) Object.assign(data, { x: pos.x, y: pos.y, w: T.w, h: T.h, rot: 0 });
  const ops = [{ op: 'set', path: 'assets/' + id, data }];
  if (T.units) for (let i = 0; i < unitCount; i++) ops.push(unitOp(id, i, t('unit.default', { n: i + 1 })));
  fb.write(ops).catch(err);
  return id;
}
function unitOp(assetId, order, name) {
  return { op: 'set', path: 'units/' + fb.newId('units'), data: { siteId: S.siteId, assetId, order, name, penghuni: '', bil: '', open: {} } };
}
export function addUnit(assetId) {
  const us = unitsOf(assetId);
  fb.write([unitOp(assetId, us.length ? Math.max(...us.map(u => u.order ?? 0)) + 1 : 0, t('unit.default', { n: us.length + 1 }))]).catch(err);
}
export function updateDoc(path, data) { return fb.write([{ op: 'update', path, data }]).catch(err); }
export function deleteAsset(id) {
  const ops = [{ op: 'delete', path: 'assets/' + id }, ...unitsOf(id).map(u => ({ op: 'delete', path: 'units/' + u.id }))];
  fb.write(ops).catch(err); // kerosakan records stay (they keep the names)
}
export function deleteUnit(id) { fb.write([{ op: 'delete', path: 'units/' + id }]).catch(err); }

/* ---------- kerosakan ---------- */
const targetPath = d => d.unitId ? 'units/' + d.unitId : 'assets/' + d.assetId;
function clearOpen(d) {
  const t = d.unitId ? unitById(d.unitId) : assetById(d.assetId);
  if (t && t.open && t.open[d.itemKey] === d.id) return [{ op: 'update', path: targetPath(d), data: { ['open.' + d.itemKey]: fb.DEL } }];
  return [];
}
export function startAction(d, pihak, nota) {
  fb.write([{ op: 'update', path: 'defects/' + d.id, data: { status: 'tindakan', pihak: pihak || '', notaTindakan: nota || '', tarikhTindakan: today(), by2: S.user?.email || '' } }]).catch(err);
}
export function finish(d, date, nota, photos) {
  fb.write([{ op: 'update', path: 'defects/' + d.id, data: { status: 'selesai', tarikhSelesai: date, notaTindakan: nota ?? d.notaTindakan ?? '', gambarTindakan: photos || [], tarikhTindakan: d.tarikhTindakan || date } },
    ...clearOpen(d)]).catch(err);
}
export function reopen(d) {
  const t = d.unitId ? unitById(d.unitId) : assetById(d.assetId);
  const ops = [{ op: 'update', path: 'defects/' + d.id, data: { status: d.tarikhTindakan ? 'tindakan' : 'baru', tarikhSelesai: fb.DEL } }];
  if (t && !(t.open || {})[d.itemKey]) ops.push({ op: 'update', path: targetPath(d), data: { ['open.' + d.itemKey]: d.id } });
  fb.write(ops).catch(err);
}
export function removeDefect(d) {
  [...(d.photos || []), ...(d.gambarTindakan || [])].forEach(deleteRemote);
  fb.write([{ op: 'delete', path: 'defects/' + d.id }, ...clearOpen(d)]).catch(err);
}

function err(e) { console.error(e); import('./util.js').then(u => u.toast(t('saveFail', { e: e.code || e.message }), 'bad')); }
