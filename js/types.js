/* Asset types and their checklists.
   kel = Kelengkapan (things that should be there: Baik / Rosak-Ganti / Tiada)
   ker = Semakan kerosakan (Baik / Rosak)
   Any item marked Rosak becomes a permanent Kerosakan record.
   Keys match the old Estate-Perumahan app so imported data lines up.
   Lists can be changed in the app: Lagi → Senarai Semak (saved in config/types). */

export const DEFAULT_TYPES = {
  rumah: {
    label: 'Rumah Pekerja', icon: 'home', color: '#3b82f6', units: true, unitLabel: 'Pintu', onMap: true,
    w: 140, h: 80,
    fields: [],
    kel: [
      ['katilSingle', 'Katil Single'], ['tilamSingle', 'Tilam Single'], ['katilQueen', 'Katil Queen'],
      ['tilamQueen', 'Tilam Queen'], ['dapurGas', 'Dapur Gas'], ['almari', 'Almari'], ['meatSafe', 'Meat Safe']
    ],
    ker: [
      ['bumbungBocor', 'Bumbung Bocor'], ['paipRosak', 'Paip Bocor / Rosak'], ['wayarTerdedah', 'Wayar Elektrik Terdedah'],
      ['tingkapRosak', 'Tingkap Pecah / Rosak'], ['pintuRosak', 'Pintu / Kunci Rosak'], ['lantaiRosak', 'Lantai Retak / Rosak'],
      ['dindingRetak', 'Dinding Retak'], ['longkangTersumbat', 'Longkang Tersumbat']
    ]
  },
  bangunan: {
    label: 'Pejabat / Stor / Bangunan', icon: 'building', color: '#8b5cf6', units: false, onMap: true,
    w: 160, h: 100,
    fields: [['jenis', 'Jenis (Pejabat, Stor, Bengkel...)', 'text'], ['pic', 'Pegawai bertanggungjawab', 'text'],
      ['tamatPemadam', 'Pemadam api tamat tempoh', 'date']],
    kel: [['pemadamApi', 'Alat Pemadam Api'], ['petolongCemas', 'Peti Pertolongan Cemas'], ['kipas', 'Kipas'],
      ['lampu', 'Lampu'], ['aircond', 'Penghawa Dingin']],
    ker: [
      ['bumbungBocor', 'Bumbung Bocor'], ['paipRosak', 'Paip Bocor / Rosak'], ['wayarTerdedah', 'Wayar Elektrik Terdedah'],
      ['tingkapRosak', 'Tingkap Pecah / Rosak'], ['pintuRosak', 'Pintu / Kunci Rosak'], ['lantaiRosak', 'Lantai Retak / Rosak'],
      ['dindingRetak', 'Dinding Retak'], ['tandasRosak', 'Tandas Rosak'], ['longkangTersumbat', 'Longkang Tersumbat']
    ]
  },
  kenderaan: {
    label: 'Kenderaan / Jentera', icon: 'truck', color: '#f59e0b', units: false, onMap: false,
    w: 80, h: 50,
    fields: [['noDaftar', 'No. Pendaftaran', 'text'], ['model', 'Model', 'text'], ['pemandu', 'Pemandu / Operator', 'text'],
      ['odometer', 'Odometer / Jam enjin', 'number'], ['tamatCukai', 'Cukai jalan tamat', 'date'],
      ['tamatInsurans', 'Insurans tamat', 'date'], ['servis', 'Servis seterusnya', 'date']],
    kel: [['pemadamApi', 'Alat Pemadam Api'], ['petolongCemas', 'Peti Pertolongan Cemas'], ['tayarGanti', 'Tayar Ganti'],
      ['jek', 'Jek & Spanar']],
    ker: [
      ['tayar', 'Tayar Haus / Bocor'], ['brek', 'Brek'], ['lampu', 'Lampu / Signal'], ['hon', 'Hon'],
      ['minyakEnjin', 'Minyak Enjin'], ['radiator', 'Air Radiator'], ['wiper', 'Cermin / Wiper'],
      ['bocorMinyak', 'Kebocoran Minyak'], ['talipinggang', 'Tali Pinggang Keledar'], ['hidraulik', 'Hidraulik (jentera)']
    ]
  },
  kemudahan: {
    label: 'Kemudahan', icon: 'tank', color: '#14b8a6', units: false, onMap: true,
    w: 100, h: 70,
    fields: [['jenis', 'Jenis (Tangki air, Pam, Genset, Surau, Balai...)', 'text'], ['servis', 'Servis seterusnya', 'date']],
    kel: [],
    ker: [
      ['bocor', 'Bocor'], ['strukturRosak', 'Struktur Berkarat / Rosak'], ['motorRosak', 'Pam / Motor Tidak Berfungsi'],
      ['wayarTerdedah', 'Wayar Elektrik Terdedah'], ['lampuRosak', 'Lampu Rosak'], ['pagarRosak', 'Pagar / Penutup Rosak'],
      ['kebersihan', 'Kotor / Perlu Dibersihkan']
    ]
  },
  jalan: {
    label: 'Jalan', icon: 'road', color: '#64748b', units: false, onMap: true,
    w: 300, h: 40,
    fields: [],
    kel: [],
    ker: [
      ['lubangJalan', 'Lubang / Jalan Berlubang'], ['lampuJalan', 'Lampu Jalan Rosak'], ['paritTersumbat', 'Parit Tersumbat'],
      ['jalanRetak', 'Permukaan Jalan Retak / Runtuh'], ['papanTanda', 'Papan Tanda Rosak'], ['bahuJalan', 'Bahu Jalan Terhakis']
    ]
  }
};

import { itemLabel } from './i18n.js';

export const TYPE_ORDER = ['rumah', 'bangunan', 'kenderaan', 'kemudahan', 'jalan'];

let current = structuredClone(DEFAULT_TYPES);

/* override = { rumah: { kel: [[key,label]...], ker: [...] }, ... } from Firestore config/types */
export function applyTypeOverrides(override) {
  current = structuredClone(DEFAULT_TYPES);
  if (!override) return;
  for (const t of TYPE_ORDER) {
    const o = override[t];
    if (!o) continue;
    if (Array.isArray(o.kel)) current[t].kel = o.kel.map(x => [x.k, x.l]);
    if (Array.isArray(o.ker)) current[t].ker = o.ker.map(x => [x.k, x.l]);
  }
}

export function types() { return current; }
export function typeOf(asset) { return current[asset && asset.type] || current.bangunan; }

/* All checklist items of a type, flattened: {key, label, kind:'kel'|'ker'} */
export function itemsOf(type, L) {
  const t = current[type] || current.bangunan;
  return [
    ...t.kel.map(([key, label]) => ({ key: 'kel_' + key, raw: key, label: itemLabel(key, label, L), base: label, kind: 'kel' })),
    ...t.ker.map(([key, label]) => ({ key, raw: key, label: itemLabel(key, label, L), base: label, kind: 'ker' }))
  ];
}

/* make a key from a typed label: "Kipas Siling" -> "kipasSiling" */
export function keyFromLabel(label) {
  const w = String(label).normalize('NFKD').replace(/[^\w\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  return w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()).join('') || 'item' + Date.now();
}
