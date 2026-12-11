/* Mod Demo: same API as fb.js, but data lives only in this browser (localStorage).
   Lets you try the app before Firebase is set up. Nothing is shared with other phones. */
export const DEL = '__DELETE__';
export const isDemo = true;

const KEY = 'estateAsetDemo_v1';
let data = JSON.parse(localStorage.getItem(KEY) || '{}');
const listeners = new Set();
const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); listeners.forEach(f => f()); };
const coll = n => (data[n] ||= {});

let user = JSON.parse(sessionStorage.getItem(KEY + '_user') || 'null');
const userCbs = new Set();
const setUser = u => { user = u; sessionStorage.setItem(KEY + '_user', JSON.stringify(u)); userCbs.forEach(cb => cb(u)); };

export function onUser(cb) { userCbs.add(cb); setTimeout(() => cb(user)); return () => userCbs.delete(cb); }
export async function login(email) { setUser({ email: email || 'demo@estate', anon: false, uid: 'demo' }); }
export async function loginAnon() { setUser({ email: '', anon: true, uid: 'anon' }); }
export async function logout() { setUser(null); }

function list(name, siteId) {
  return Object.entries(coll(name)).map(([id, v]) => ({ id, ...structuredClone(v) })).filter(d => !siteId || d.siteId === siteId);
}
export function watchColl(name, cb, siteId) {
  const f = () => cb(list(name, siteId));
  listeners.add(f); setTimeout(f);
  return () => listeners.delete(f);
}
export function watchDoc(path, cb) {
  const f = () => getOne(path).then(cb);
  listeners.add(f); setTimeout(f);
  return () => listeners.delete(f);
}
export async function getOne(path) {
  const [c, id] = path.split('/');
  const v = coll(c)[id];
  return v ? { id, ...structuredClone(v) } : null;
}
export async function getWhere(name, conds) {
  return list(name).filter(d => conds.every(([f, op, v]) => op === '==' ? d[f] === v : true));
}
export function newId() { return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function setPath(obj, dotted, v) {
  const parts = dotted.split('.');
  let o = obj;
  for (const p of parts.slice(0, -1)) o = (o[p] && typeof o[p] === 'object') ? o[p] : (o[p] = {});
  const last = parts[parts.length - 1];
  if (v === DEL) delete o[last]; else o[last] = structuredClone(v);
}
function deepMerge(t, s) {
  for (const [k, v] of Object.entries(s)) {
    if (v === DEL) delete t[k];
    else if (v && typeof v === 'object' && !Array.isArray(v)) { t[k] = (t[k] && typeof t[k] === 'object') ? t[k] : {}; deepMerge(t[k], v); }
    else t[k] = structuredClone(v);
  }
}
export async function write(ops) {
  for (const o of ops) {
    const [c, id] = o.path.split('/');
    const C = coll(c);
    if (o.op === 'delete') delete C[id];
    else if (o.op === 'set') { if (o.merge && C[id]) deepMerge(C[id], o.data); else { C[id] = {}; deepMerge(C[id], o.data); } }
    else if (o.op === 'update') { if (!C[id]) throw new Error('Tiada rekod ' + o.path); for (const [k, v] of Object.entries(o.data)) setPath(C[id], k, v); }
  }
  save();
}
export function resetDemo() { data = {}; save(); }
