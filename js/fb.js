/* Firebase (Auth + Firestore with offline cache). All database access goes through this small API,
   so js/demo.js can provide the same functions for Mod Demo (no Firebase, data kept on this phone). */
import { firebaseConfig } from './config.js';

const V = '10.14.1';
const base = `https://www.gstatic.com/firebasejs/${V}/`;
const [{ initializeApp }, A, F] = await Promise.all([
  import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')
]);

export const DEL = '__DELETE__';
export const isDemo = false;

const app = initializeApp(firebaseConfig);
const auth = A.getAuth(app);
let db;
try {
  db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
} catch (e) {
  db = F.getFirestore(app);
}

/* ---------- auth ---------- */
export function onUser(cb) { return A.onAuthStateChanged(auth, u => cb(u ? { email: u.email || '', anon: u.isAnonymous, uid: u.uid } : null)); }
export function login(email, pw) { return A.signInWithEmailAndPassword(auth, email, pw); }
export function loginAnon() { return A.signInAnonymously(auth); }
export function logout() { return A.signOut(auth); }

/* ---------- reads ---------- */
const snapList = s => s.docs.map(d => ({ id: d.id, ...d.data() }));

export function watchColl(name, cb, siteId) {
  const q = siteId ? F.query(F.collection(db, name), F.where('siteId', '==', siteId)) : F.collection(db, name);
  return F.onSnapshot(q, { includeMetadataChanges: false }, s => cb(snapList(s)), e => console.warn(name, e));
}
export function watchDoc(path, cb) {
  return F.onSnapshot(F.doc(db, path), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), e => console.warn(path, e));
}
export async function getOne(path) {
  const s = await F.getDoc(F.doc(db, path));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}

/* one-off query: getWhere('inspections', [['siteId','==',x],['month','==','2026-12']]) */
export async function getWhere(name, conds) {
  const q = F.query(F.collection(db, name), ...conds.map(([f, op, v]) => F.where(f, op, v)));
  return snapList(await F.getDocs(q));
}

/* ---------- writes ---------- */
export function newId(coll) { return F.doc(F.collection(db, coll)).id; }

function clean(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) out[k] = v === DEL ? F.deleteField() : v;
  return out;
}

/* ops: [{op:'set'|'update'|'delete', path:'assets/abc', data:{...}, merge?:true}]
   Returns a promise that settles when the SERVER confirms. Offline, the change is already
   applied locally (and shown on screen) — do not wait for it before moving on. */
export function write(ops) {
  const chunks = [];
  for (let i = 0; i < ops.length; i += 450) chunks.push(ops.slice(i, i + 450));
  return Promise.all(chunks.map(ch => {
    const b = F.writeBatch(db);
    for (const o of ch) {
      const ref = F.doc(db, o.path);
      if (o.op === 'set') b.set(ref, clean(o.data), o.merge ? { merge: true } : {});
      else if (o.op === 'update') b.update(ref, clean(o.data));
      else if (o.op === 'delete') b.delete(ref);
    }
    return b.commit();
  }));
}
