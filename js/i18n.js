/* Languages: ms = Bahasa Melayu, en = English, tl = Tagalog.
   t('key', {vars}) gives the text in the language chosen on this phone.
   Checklist items you add yourself (Lagi → Senarai semak) show as typed in every language. */
import { DEFAULT_LANG } from './config.js';

export const LANGS = { ms: 'Bahasa Melayu', en: 'English', tl: 'Tagalog' };
export let lang = (() => { const l = localStorage.getItem('estateAsetLang') || DEFAULT_LANG; return LANGS[l] ? l : 'ms'; })();
document.documentElement.lang = lang === 'tl' ? 'fil' : lang;

const D = { ms: {}, en: {}, tl: {} };
/* add('key', ms, en, tl) */
function add(k, ms, en, tl) { D.ms[k] = ms; D.en[k] = en; D.tl[k] = tl; }

/* ---------- general ---------- */
add('app.loading', 'Memuatkan…', 'Loading…', 'Naglo-load…');
add('loading.data', 'Memuatkan data…', 'Loading data…', 'Naglo-load ang data…');
add('btn.add', 'Tambah', 'Add', 'Idagdag');
add('btn.save', 'Simpan', 'Save', 'I-save');
add('btn.cancel', 'Batal', 'Cancel', 'Kanselahin');
add('btn.close', 'Tutup', 'Close', 'Isara');
add('btn.yes', 'Ya', 'Yes', 'Oo');
add('btn.delete', 'Padam', 'Delete', 'Burahin');
add('btn.edit', 'Edit', 'Edit', 'I-edit');
add('btn.print', 'Cetak', 'Print', 'I-print');
add('saved', 'Disimpan', 'Saved', 'Na-save');
add('deleted', 'Dipadam', 'Deleted', 'Nabura');
add('saveFail', 'Gagal simpan: {e}', 'Could not save: {e}', 'Hindi na-save: {e}');
add('none', 'Tiada rekod.', 'No records.', 'Walang rekord.');
add('days', '{n} hari', '{n} days', '{n} araw');
add('lang', 'Bahasa', 'Language', 'Wika');

/* ---------- navigation & header ---------- */
add('nav.utama', 'Utama', 'Dashboard', 'Dashboard');
add('nav.aset', 'Aset', 'Assets', 'Mga Asset');
add('nav.pelan', 'Pelan', 'Map', 'Mapa');
add('nav.kerosakan', 'Kerosakan', 'Defects', 'Mga Sira');
add('nav.lagi', 'Lagi', 'More', 'Iba pa');
add('net.online', 'Dalam talian', 'Online', 'Online');
add('net.offline', 'Luar talian', 'Offline', 'Offline');
add('net.photos', '{n} gambar menunggu', '{n} photos waiting', '{n} larawang naghihintay');
add('net.demo', 'Demo', 'Demo', 'Demo');
add('net.tipOn', 'Semua perubahan disegerakkan', 'All changes are synced', 'Naka-sync ang lahat ng pagbabago');
add('net.tipOff', 'Luar talian: kerja disimpan di telefon dan dihantar kemudian', 'Offline: your work is saved on this phone and sent later', 'Offline: naka-save ang trabaho sa telepono at ipapadala mamaya');

/* ---------- login ---------- */
add('login.title', 'Log masuk kakitangan', 'Staff sign in', 'Pag-sign in ng staff');
add('login.email', 'E-mel', 'Email', 'Email');
add('login.pw', 'Kata laluan', 'Password', 'Password');
add('login.btn', 'Log masuk', 'Sign in', 'Mag-sign in');
add('login.wait', 'Sedang log masuk…', 'Signing in…', 'Nagsa-sign in…');
add('login.fail', 'Gagal log masuk: {e}', 'Sign-in failed: {e}', 'Hindi naka-sign in: {e}');
add('login.noFb', 'Firebase belum disambung (isi js/config.js). Sementara itu boleh cuba Mod Demo.', 'Firebase is not connected yet (fill in js/config.js). Meanwhile you can try Demo mode.', 'Hindi pa konektado ang Firebase (punan ang js/config.js). Habang hinihintay, subukan ang Demo mode.');
add('login.demo', 'Cuba Mod Demo (data di telefon ini sahaja)', 'Try Demo mode (data on this phone only)', 'Subukan ang Demo mode (sa teleponong ito lang ang data)');
add('login.exitDemo', 'Keluar Mod Demo', 'Exit Demo mode', 'Lumabas sa Demo mode');

/* ---------- sites ---------- */
add('site.title', 'Lokasi / Ladang', 'Location / Estate', 'Lokasyon / Estate');
add('site.new', 'Nama lokasi baru, cth LP2', 'New location name, e.g. LP2', 'Pangalan ng bagong lokasyon, hal. LP2');
add('site.added', 'Lokasi ditambah', 'Location added', 'Naidagdag ang lokasyon');
add('site.none', 'Tiada lokasi', 'No location', 'Walang lokasyon');
add('welcome.title', 'Selamat datang', 'Welcome', 'Maligayang pagdating');
add('welcome.text', 'Mula dengan menambah lokasi pertama (cth LP2), atau import data dari Estate-Perumahan di Lagi → Import.', 'Start by adding your first location (e.g. LP2), or import data from Estate-Perumahan under More → Import.', 'Magsimula sa pagdagdag ng unang lokasyon (hal. LP2), o mag-import mula sa Estate-Perumahan sa Iba pa → Import.');
add('welcome.more', 'Lagi (import, tetapan)', 'More (import, settings)', 'Iba pa (import, settings)');

/* ---------- status ---------- */
add('st.rosak', 'Ada kerosakan', 'Defect reported', 'May sira');
add('st.belum', 'Belum disemak', 'Not inspected', 'Hindi pa nasusuri');
add('st.ok', 'Baik', 'Good', 'Maayos');
add('ds.baru', 'Baru', 'New', 'Bago');
add('ds.tindakan', 'Dalam tindakan', 'In progress', 'Inaayos');
add('ds.selesai', 'Selesai', 'Completed', 'Tapos na');

/* ---------- dashboard ---------- */
add('dash.open', 'Kerosakan terbuka', 'Open defects', 'Bukas na sira');
add('dash.old', '{n} melebihi 14 hari', '{n} older than 14 days', '{n} lampas 14 araw');
add('dash.noOld', 'Tiada yang tertunggak', 'None overdue', 'Walang overdue');
add('dash.inspect', 'Semakan bulan ini', 'Inspected this month', 'Nasuri ngayong buwan');
add('dash.inspectSub', '{a} daripada {b} disemak', '{a} of {b} inspected', '{a} sa {b} ang nasuri');
add('dash.fixed', 'Siap dibaiki ({m})', 'Completed ({m})', 'Naayos ({m})');
add('dash.fixedSub', 'kerosakan selesai', 'defects closed', 'sirang natapos');
add('dash.people', 'Penghuni', 'Occupants', 'Mga nakatira');
add('dash.peopleSub', '{u} unit · {k} kosong', '{u} units · {k} vacant', '{u} unit · {k} bakante');
add('dash.attn', 'Perlu perhatian', 'Needs attention', 'Kailangang asikasuhin');
add('dash.attnSub', 'paling lama dahulu', 'oldest first', 'pinakaluma muna');
add('dash.seeAllDef', 'Lihat semua {n} kerosakan', 'View all {n} defects', 'Tingnan lahat ng {n} sira');
add('dash.expiry', 'Tamat tempoh dalam 30 hari', 'Expiring within 30 days', 'Mag-e-expire sa loob ng 30 araw');
add('dash.expired', 'Tamat {n} hari lalu', 'Expired {n} days ago', 'Nag-expire {n} araw na');
add('dash.left', '{n} hari lagi', '{n} days left', '{n} araw na lang');
add('dash.notDone', 'Belum disemak bulan ini', 'Not inspected this month', 'Hindi pa nasusuri ngayong buwan');
add('dash.unitsLeft', '{a} daripada {b} unit belum', '{a} of {b} units pending', '{a} sa {b} unit ang hindi pa');
add('dash.allDone', 'Semua aset sudah disemak bulan ini', 'All assets inspected this month', 'Nasuri na ang lahat ng asset ngayong buwan');
add('dash.seeAll', 'Lihat semua ({n})', 'View all ({n})', 'Tingnan lahat ({n})');
add('dash.byType', 'Mengikut jenis aset', 'By asset type', 'Ayon sa uri ng asset');
add('dash.noAssets', 'Belum ada aset. Tambah di tab Aset.', 'No assets yet. Add them in the Assets tab.', 'Wala pang asset. Magdagdag sa tab na Mga Asset.');

/* ---------- assets ---------- */
add('aset.search', 'Cari nama, penghuni, no. pendaftaran…', 'Search name, occupant, registration no.…', 'Hanapin ang pangalan, nakatira, plate no.…');
add('aset.all', 'Semua', 'All', 'Lahat');
add('aset.fRosak', 'Ada kerosakan', 'With defects', 'May sira');
add('aset.fBelum', 'Belum disemak', 'Not inspected', 'Hindi pa nasuri');
add('aset.none', 'Tiada aset dijumpai.', 'No assets found.', 'Walang nakitang asset.');
add('aset.add', 'Tambah aset', 'Add asset', 'Magdagdag ng asset');
add('aset.people', '{n} orang', '{n} people', '{n} tao');
add('aset.name', 'Nama', 'Name', 'Pangalan');
add('aset.namePh', 'cth Blok A, Pejabat Ladang, Lori BKA 1234', 'e.g. Block A, Estate Office, Lorry BKA 1234', 'hal. Block A, Opisina ng Estate, Lorry BKA 1234');
add('aset.units', 'Bilangan unit / pintu', 'Number of units', 'Bilang ng unit');
add('aset.added', 'Aset ditambah', 'Asset added', 'Naidagdag ang asset');
add('aset.semak', 'Semak sekarang', 'Inspect now', 'Suriin ngayon');
add('aset.qr', 'Kod QR', 'QR code', 'QR code');
add('aset.checked', 'Disemak {d} oleh {by}', 'Inspected {d} by {by}', 'Nasuri noong {d} ni {by}');
add('aset.history', 'Rekod kerosakan ({n})', 'Defect records ({n})', 'Mga rekord ng sira ({n})');
add('aset.onMap', 'Lihat di pelan', 'View on map', 'Tingnan sa mapa');
add('aset.putMap', 'Letak di pelan', 'Place on map', 'Ilagay sa mapa');
add('aset.delAsk', 'Padam "{n}"? Rekod kerosakan tetap disimpan.', 'Delete "{n}"? Defect records are kept.', 'Burahin ang "{n}"? Mananatili ang mga rekord ng sira.');
add('aset.delAskUnits', 'Padam "{n}" dan semua unitnya? Rekod kerosakan tetap disimpan.', 'Delete "{n}" and all its units? Defect records are kept.', 'Burahin ang "{n}" at lahat ng unit nito? Mananatili ang mga rekord ng sira.');
add('aset.editT', 'Edit maklumat', 'Edit details', 'I-edit ang detalye');
add('aset.expired', 'tamat', 'expired', 'expired');
add('aset.vacant', 'Kosong', 'Vacant', 'Bakante');
add('aset.ppl', 'orang', 'ppl', 'tao');
add('aset.unitsN', '{n} unit', '{n} units', '{n} unit');
add('aset.unitsHdr', 'Unit ({n})', 'Units ({n})', 'Mga unit ({n})');
add('unit.default', 'Pintu {n}', 'Unit {n}', 'Unit {n}');
add('unit.name', 'Nama unit', 'Unit name', 'Pangalan ng unit');
add('unit.bil', 'Bil. penghuni', 'No. of occupants', 'Bilang ng nakatira');
add('unit.penghuni', 'Penghuni (nama)', 'Occupant (name)', 'Nakatira (pangalan)');
add('unit.semakSum', 'Semakan {m} · {d} · {by}', 'Inspection {m} · {d} · {by}', 'Pagsusuri {m} · {d} · {by}');
add('unit.del', 'Padam unit ini', 'Delete this unit', 'Burahin ang unit na ito');
add('unit.delAsk', 'Padam {n}? Rekod kerosakan tetap disimpan.', 'Delete {n}? Defect records are kept.', 'Burahin ang {n}? Mananatili ang mga rekord ng sira.');

/* ---------- inspection ---------- */
add('in.title', 'Semakan {m}', 'Inspection {m}', 'Pagsusuri {m}');
add('in.count', '{a} daripada {b} item ditanda', '{a} of {b} items marked', '{a} sa {b} item ang namarkahan');
add('in.checkedOn', 'disemak {d}', 'inspected {d}', 'nasuri {d}');
add('in.allOk', 'Baki semua Baik', 'Mark rest Good', 'Natitira ay Maayos');
add('in.name', 'Nama anda', 'Your name', 'Iyong pangalan');
add('in.kel', 'Kelengkapan', 'Furniture & fittings', 'Mga kagamitan');
add('in.ker', 'Semakan kerosakan', 'Damage check', 'Pagsusuri ng sira');
add('in.ok', 'Baik', 'Good', 'Maayos');
add('in.rosak', 'Rosak', 'Damaged', 'Sira');
add('in.rosakGanti', 'Rosak / Ganti', 'Damaged / Replace', 'Sira / Palitan');
add('in.tiada', 'Tiada', 'None', 'Wala');
add('in.reported', 'Sudah dilaporkan', 'Already reported', 'Naiulat na');
add('in.note', 'Catatan (pilihan): apa yang rosak?', 'Note (optional): what is damaged?', 'Tala (opsyonal): ano ang sira?');
add('in.photo', 'Gambar', 'Photo', 'Larawan');
add('in.save', 'Simpan semakan', 'Save inspection', 'I-save ang pagsusuri');
add('in.saving', 'Menyimpan…', 'Saving…', 'Sine-save…');
add('in.needName', 'Sila isi nama anda', 'Please enter your name', 'Pakilagay ang iyong pangalan');
add('in.noneMarked', 'Tiada item ditanda', 'No items marked', 'Walang namarkahang item');
add('in.leftAsk', '{n} item belum ditanda. Simpan juga?', '{n} items are not marked. Save anyway?', '{n} item ang hindi namarkahan. I-save pa rin?');
add('in.noNet', 'Tiada internet. Cuba lagi bila ada liputan.', 'No internet. Try again when you have signal.', 'Walang internet. Subukan ulit kapag may signal.');
add('in.savedOff', 'Disimpan di telefon, akan dihantar bila ada internet', 'Saved on this phone, will be sent when online', 'Na-save sa telepono, ipapadala kapag may internet');
add('in.fail', 'Gagal: {e}', 'Failed: {e}', 'Nabigo: {e}');
add('in.doneT', 'Semakan disimpan', 'Inspection saved', 'Na-save ang pagsusuri');
add('in.newDefs', '{n} kerosakan baru direkod.', '{n} new defects recorded.', '{n} bagong sira ang naitala.');
add('in.noNew', 'Tiada kerosakan baru.', 'No new defects.', 'Walang bagong sira.');
add('in.wa', 'Hantar ke WhatsApp', 'Send to WhatsApp', 'Ipadala sa WhatsApp');
add('kel.prefix', 'Ganti/Rosak: ', 'Replace/Damaged: ', 'Palitan/Sira: ');

/* ---------- WhatsApp report ---------- */
add('wa.inspection', 'SEMAKAN', 'INSPECTION', 'PAGSUSURI');
add('wa.defect', 'KEROSAKAN', 'DEFECT', 'SIRA');
add('wa.damaged', 'Rosak / Perlu Ganti', 'Damaged / Needs replacing', 'Sira / Kailangang palitan');
add('wa.new', 'BARU', 'NEW', 'BAGO');
add('wa.already', 'sudah dilaporkan', 'already reported', 'naiulat na');
add('wa.note', 'Catatan', 'Note', 'Tala');
add('wa.allGood', 'Semua baik', 'All good', 'Lahat maayos');
add('wa.checked', 'Item disemak: {a}/{b}', 'Items checked: {a}/{b}', 'Mga item na nasuri: {a}/{b}');

/* ---------- QR page / QR codes ---------- */
add('qr.thanks', 'Terima kasih!', 'Thank you!', 'Salamat!');
add('qr.saved', 'Semakan disimpan.', 'Inspection saved.', 'Na-save ang pagsusuri.');
add('qr.reportedN', '{n} kerosakan dilaporkan.', '{n} defects reported.', '{n} sira ang naiulat.');
add('qr.wa', 'Hantar ke WhatsApp penyelia', 'Send to supervisor on WhatsApp', 'Ipadala sa supervisor sa WhatsApp');
add('qr.again', 'Isi semula', 'Fill in again', 'Punan ulit');
add('qr.bad', 'Kod QR tidak lengkap', 'Incomplete QR code', 'Kulang ang QR code');
add('qr.gone', 'Aset ini sudah tiada', 'This asset no longer exists', 'Wala na ang asset na ito');
add('qr.unitGone', 'Unit ini sudah tiada', 'This unit no longer exists', 'Wala na ang unit na ito');
add('qr.contact', 'Sila hubungi penyelia.', 'Please contact your supervisor.', 'Pakikontak ang iyong supervisor.');
add('qr.noConn', 'Tidak dapat sambung: {e}', 'Cannot connect: {e}', 'Hindi makakonekta: {e}');
add('qr.denied', 'Tiada kebenaran (semak Firestore rules)', 'No permission (check Firestore rules)', 'Walang pahintulot (tingnan ang Firestore rules)');
add('qr.err', 'Ralat: {e}', 'Error: {e}', 'Error: {e}');
add('qr.hint', 'Imbas untuk semakan & aduan kerosakan', 'Scan to inspect & report damage', 'I-scan para magsuri at mag-ulat ng sira');
add('qr.noLogin', 'Tidak perlu log masuk.', 'No sign-in needed.', 'Hindi kailangang mag-sign in.');
add('qr.save', 'Simpan gambar', 'Save image', 'I-save ang larawan');
add('qr.copy', 'Salin pautan', 'Copy link', 'Kopyahin ang link');
add('qr.copied', 'Pautan disalin', 'Link copied', 'Nakopya ang link');
add('qr.open', 'Buka halaman QR', 'Open QR page', 'Buksan ang QR page');
add('qr.popup', 'Benarkan pop-up untuk cetak', 'Allow pop-ups to print', 'Payagan ang pop-up para mag-print');

/* ---------- defects ---------- */
add('ker.open', 'Terbuka', 'Open', 'Bukas');
add('ker.baru', 'Baru', 'New', 'Bago');
add('ker.tindakan', 'Tindakan', 'In progress', 'Inaayos');
add('ker.selesai', 'Selesai', 'Completed', 'Tapos');
add('ker.all', 'Semua', 'All', 'Lahat');
add('ker.search', 'Cari kerosakan…', 'Search defects…', 'Maghanap ng sira…');
add('ker.allTypes', 'Semua jenis', 'All types', 'Lahat ng uri');
add('ker.csv', 'Excel (CSV)', 'Excel (CSV)', 'Excel (CSV)');
add('ker.pdf', 'Laporan PDF', 'PDF report', 'Ulat na PDF');
add('d.reported', 'Dilaporkan', 'Reported', 'Naiulat');
add('d.action', 'Tindakan', 'Action', 'Aksyon');
add('d.done', 'Selesai', 'Completed', 'Natapos');
add('d.ago', '{n} hari lalu', '{n} days ago', '{n} araw na');
add('d.start', 'Mula tindakan', 'Start action', 'Simulan ang aksyon');
add('d.finish', 'Tanda selesai', 'Mark completed', 'Markahan na tapos');
add('d.reopen', 'Buka semula', 'Reopen', 'Buksan muli');
add('d.goto', 'Lihat aset', 'View asset', 'Tingnan ang asset');
add('d.del', 'Padam rekod', 'Delete record', 'Burahin ang rekord');
add('d.delAsk', 'Padam rekod ini selamanya (termasuk gambar)?', 'Delete this record permanently (including photos)?', 'Burahin nang tuluyan ang rekord na ito (kasama ang mga larawan)?');
add('d.pihak', 'Pihak / kontraktor', 'Party / contractor', 'Partido / kontratista');
add('d.nota', 'Nota', 'Note', 'Tala');
add('d.notaT', 'Nota tindakan', 'Action note', 'Tala ng aksyon');
add('d.started', 'Status: Dalam tindakan', 'Status: In progress', 'Status: Inaayos');
add('d.reopened', 'Dibuka semula', 'Reopened', 'Nabuksan muli');
add('d.dateDone', 'Tarikh siap', 'Completion date', 'Petsa ng pagkatapos');
add('d.proof', 'Gambar bukti tindakan', 'Proof photos', 'Mga larawang patunay');
add('d.addPhoto', 'Tambah gambar', 'Add photo', 'Magdagdag ng larawan');
add('d.badDate', 'Tarikh tidak sah', 'Invalid date', 'Hindi wastong petsa');
add('d.removed', 'Rekod dipadam', 'Record deleted', 'Nabura ang rekord');
add('d.assetGone', 'Aset sudah dipadam', 'The asset was deleted', 'Nabura na ang asset');
add('pic.wait', 'gambar belum dimuat naik', 'photo not uploaded yet', 'hindi pa na-upload ang larawan');

/* ---------- map ---------- */
add('map.edit', 'Edit pelan', 'Edit map', 'I-edit ang mapa');
add('map.add', 'Tambah aset', 'Add asset', 'Magdagdag ng asset');
add('map.rot', 'Putar', 'Rotate', 'Paikutin');
add('map.off', 'Buang dari pelan', 'Remove from map', 'Alisin sa mapa');
add('map.fit', 'Muat skrin', 'Fit to screen', 'Ipagkasya sa screen');
add('map.editOn', 'Mod edit dihidupkan', 'Edit mode on', 'Naka-on ang edit mode');
add('map.editOff', 'Mod edit ditutup', 'Edit mode off', 'Naka-off ang edit mode');
add('map.hint', 'Mod edit: seret untuk alih · bucu untuk ubah saiz', 'Edit mode: drag to move · corner to resize', 'Edit mode: i-drag para ilipat · sulok para baguhin ang laki');
add('map.empty', 'Belum ada aset di pelan. Tekan Edit kemudian Tambah, atau buka aset → Letak di pelan.', 'No assets on the map yet. Tap Edit then Add, or open an asset → Place on map.', 'Wala pang asset sa mapa. Pindutin ang Edit at Idagdag, o buksan ang asset → Ilagay sa mapa.');

/* ---------- more / settings ---------- */
add('lagi.demoInfo', 'Mod Demo: data di telefon ini sahaja', 'Demo mode: data on this phone only', 'Demo mode: sa teleponong ito lang ang data');
add('lagi.fbOk', 'Disambung ke pangkalan data syarikat', 'Connected to the company database', 'Konektado sa database ng kumpanya');
add('lagi.logout', 'Log keluar', 'Sign out', 'Mag-sign out');
add('lagi.photos', 'Gambar', 'Photos', 'Mga larawan');
add('lagi.drive', 'Disimpan ke Google Drive', 'Stored in Google Drive', 'Naka-save sa Google Drive');
add('lagi.local', 'Disimpan di telefon (demo)', 'Stored on this phone (demo)', 'Naka-save sa telepono (demo)');
add('lagi.noDrive', 'PHOTO_URL belum diisi: gambar kekal di telefon ini', 'PHOTO_URL not set: photos stay on this phone', 'Walang PHOTO_URL: mananatili ang mga larawan sa teleponong ito');
add('lagi.waiting', '{n} menunggu muat naik', '{n} waiting to upload', '{n} naghihintay ma-upload');
add('lagi.upload', 'Muat naik', 'Upload', 'I-upload');
add('lagi.uploading', 'Memuat naik…', 'Uploading…', 'Nag-a-upload…');
add('lagi.noNet', 'Tiada internet', 'No internet', 'Walang internet');
add('lagi.reports', 'Laporan', 'Reports', 'Mga ulat');
add('lagi.site', 'Lokasi: {n}', 'Location: {n}', 'Lokasyon: {n}');
add('lagi.rename', 'Tukar nama lokasi', 'Rename location', 'Palitan ang pangalan ng lokasyon');
add('lagi.qr', 'Cetak kod QR (A4)', 'Print QR codes (A4)', 'I-print ang mga QR code (A4)');
add('lagi.monthly', 'Laporan bulanan (PDF)', 'Monthly report (PDF)', 'Buwanang ulat (PDF)');
add('lagi.csvAset', 'Excel: Aset & penghuni', 'Excel: Assets & occupants', 'Excel: Mga asset at nakatira');
add('lagi.csvSemak', 'Excel: Semakan {m}', 'Excel: Inspections {m}', 'Excel: Mga pagsusuri {m}');
add('lagi.settings', 'Tetapan', 'Settings', 'Settings');
add('lagi.types', 'Senarai semak (item checklist)', 'Checklists', 'Mga checklist');
add('lagi.import', 'Import dari Estate-Perumahan', 'Import from Estate-Perumahan', 'Mag-import mula sa Estate-Perumahan');
add('lagi.install', 'Pasang app di telefon', 'Install app on phone', 'I-install ang app sa telepono');
add('lagi.resetDemo', 'Kosongkan data demo', 'Clear demo data', 'Burahin ang demo data');
add('lagi.resetAsk', 'Padam semua data demo di telefon ini?', 'Delete all demo data on this phone?', 'Burahin ang lahat ng demo data sa teleponong ito?');
add('lagi.footer', 'Berfungsi tanpa internet: perubahan disimpan di telefon dan dihantar bila ada liputan.', 'Works offline: changes are saved on the phone and sent when there is signal.', 'Gumagana kahit offline: naka-save ang mga pagbabago sa telepono at ipapadala kapag may signal.');
add('lagi.qrInfo', 'Satu label untuk setiap unit (Rumah Pekerja) atau setiap aset. Buka app dari alamat GitHub Pages sebelum cetak.', 'One label per unit (worker housing) or per asset. Open the app from its GitHub Pages address before printing.', 'Isang label bawat unit (pabahay) o bawat asset. Buksan ang app mula sa GitHub Pages address bago mag-print.');
add('lagi.noLabels', 'Tiada label', 'No labels', 'Walang label');
add('lagi.typesInfo', 'Satu item satu baris. Item yang dibuang tidak menjejaskan rekod lama. Item baru dipapar seperti ditaip dalam semua bahasa.', 'One item per line. Removing an item does not affect old records. New items show as typed in every language.', 'Isang item bawat linya. Hindi maaapektuhan ang lumang rekord kapag nag-alis ng item. Ang bagong item ay ipapakita kung paano itinype sa lahat ng wika.');
add('lagi.typesKel', 'Kelengkapan (Baik / Rosak-Ganti / Tiada)', 'Furniture & fittings (Good / Damaged-Replace / None)', 'Mga kagamitan (Maayos / Sira-Palitan / Wala)');
add('lagi.typesKer', 'Semakan kerosakan (Baik / Rosak)', 'Damage check (Good / Damaged)', 'Pagsusuri ng sira (Maayos / Sira)');
add('lagi.default', 'Asal', 'Default', 'Default');
add('lagi.typesSaved', 'Senarai semak disimpan', 'Checklists saved', 'Na-save ang mga checklist');
add('imp.s1', 'Buka Firebase console projek estate-perumahan → Realtime Database → Data.', 'Open the Firebase console for project estate-perumahan → Realtime Database → Data.', 'Buksan ang Firebase console ng project na estate-perumahan → Realtime Database → Data.');
add('imp.s2', 'Tekan ⋮ (atas kanan) → Export JSON. Fail .json akan dimuat turun.', 'Tap ⋮ (top right) → Export JSON. A .json file downloads.', 'Pindutin ang ⋮ (kanang itaas) → Export JSON. Mada-download ang .json file.');
add('imp.s3', 'Pilih fail itu di bawah.', 'Choose that file below.', 'Piliin ang file na iyon sa ibaba.');
add('imp.info', 'Diimport: lokasi, bangunan & jalan di pelan, unit + penghuni, rekod kerosakan (termasuk yang selesai) dan gambarnya. Import semula menulis ganti data yang sama (tiada pendua).', 'Imported: locations, buildings & roads on the map, units + occupants, defect records (including completed) and their photos. Importing again overwrites the same data (no duplicates).', 'Ini-import: mga lokasyon, gusali at kalsada sa mapa, mga unit at nakatira, mga rekord ng sira (kasama ang tapos na) at mga larawan. Ang muling pag-import ay papalitan ang parehong data (walang doble).');
add('imp.reading', 'Membaca fail…', 'Reading file…', 'Binabasa ang file…');
add('imp.go', 'Import sekarang', 'Import now', 'Mag-import ngayon');
add('imp.running', 'Mengimport… jangan tutup.', 'Importing… do not close.', 'Nag-i-import… huwag isara.');
add('imp.done', 'Selesai. {n} rekod diimport.', 'Done. {n} records imported.', 'Tapos. {n} rekord ang na-import.');
add('imp.donePhotos', '{n} gambar sedang dimuat naik ke Drive.', '{n} photos are uploading to Drive.', '{n} larawan ang ina-upload sa Drive.');
add('imp.bad', 'Fail tidak dikenali: {e}', 'File not recognised: {e}', 'Hindi kilala ang file: {e}');
add('imp.summary', '{s}: {a} aset, {u} unit, {d} rekod kerosakan', '{s}: {a} assets, {u} units, {d} defect records', '{s}: {a} asset, {u} unit, {d} rekord ng sira');
add('imp.photosN', ', {n} gambar', ', {n} photos', ', {n} larawan');
add('imp.finished', 'Import selesai', 'Import finished', 'Tapos ang import');

/* ---------- printed reports & CSV ---------- */
add('rep.monthly', 'Laporan Bulanan Aset', 'Monthly Asset Report', 'Buwanang Ulat ng Asset');
add('rep.defects', 'Laporan Kerosakan', 'Defect Report', 'Ulat ng mga Sira');
add('rep.ref', 'No. rujukan', 'Reference no.', 'Reference no.');
add('rep.site', 'Lokasi', 'Location', 'Lokasyon');
add('rep.period', 'Tempoh', 'Period', 'Panahon');
add('rep.printed', 'Dicetak', 'Printed', 'Na-print');
add('rep.by', 'Oleh', 'By', 'Ni');
add('rep.filter', 'Penapis', 'Filter', 'Filter');
add('rep.summary', 'Ringkasan', 'Summary', 'Buod');
add('rep.prepared', 'Disediakan oleh', 'Prepared by', 'Inihanda ni');
add('rep.checked', 'Disemak oleh', 'Checked by', 'Sinuri ni');
add('rep.approved', 'Diluluskan oleh', 'Approved by', 'Inaprubahan ni');
add('rep.sign', 'Tandatangan', 'Signature', 'Lagda');
add('rep.name', 'Nama', 'Name', 'Pangalan');
add('rep.date', 'Tarikh', 'Date', 'Petsa');
add('rep.page', 'Muka surat', 'Page', 'Pahina');
add('rep.of', 'daripada', 'of', 'ng');
add('rep.records', '{n} rekod', '{n} records', '{n} rekord');
add('rep.no', 'Bil.', 'No.', 'Blg.');
add('rep.item', 'Item / Catatan', 'Item / Note', 'Item / Tala');
add('rep.status', 'Status', 'Status', 'Status');
add('rep.photos', 'Gambar', 'Photos', 'Mga larawan');
add('rep.inspByAsset', 'Semakan mengikut aset', 'Inspection by asset', 'Pagsusuri ayon sa asset');
add('rep.opened', 'Kerosakan dilaporkan dalam tempoh', 'Defects reported in period', 'Mga sirang naiulat sa panahon');
add('rep.closed', 'Kerosakan selesai dalam tempoh', 'Defects completed in period', 'Mga sirang natapos sa panahon');
add('rep.stillOpen', 'Kerosakan masih terbuka', 'Defects still open', 'Mga sirang bukas pa');
add('rep.asset', 'Aset', 'Asset', 'Asset');
add('rep.type', 'Jenis', 'Type', 'Uri');
add('rep.done', 'Disemak', 'Inspected', 'Nasuri');
add('rep.daysOpen', 'Hari terbuka', 'Days open', 'Araw na bukas');
add('rep.internal', 'Sulit: untuk kegunaan dalaman', 'Confidential: internal use only', 'Kumpidensyal: para sa panloob na gamit lamang');
add('rep.pick', 'Pilih bulan', 'Choose month', 'Pumili ng buwan');
add('rep.make', 'Jana laporan', 'Generate report', 'Gumawa ng ulat');
add('rep.avgDays', 'Purata hari untuk dibaiki', 'Average days to fix', 'Average na araw bago maayos');
add('rep.nil', 'Tiada.', 'None.', 'Wala.');
add('csv.type', 'Jenis', 'Type', 'Uri');
add('csv.asset', 'Aset', 'Asset', 'Asset');
add('csv.unit', 'Unit', 'Unit', 'Unit');
add('csv.occupant', 'Penghuni', 'Occupant', 'Nakatira');
add('csv.bil', 'Bil.', 'No.', 'Blg.');
add('csv.info', 'Maklumat', 'Details', 'Detalye');
add('csv.openDef', 'Kerosakan terbuka', 'Open defects', 'Bukas na sira');
add('csv.checked', 'Disemak bulan ini', 'Inspected this month', 'Nasuri ngayong buwan');
add('csv.notChecked', 'Belum', 'Not yet', 'Hindi pa');
add('csv.date', 'Tarikh', 'Date', 'Petsa');
add('csv.by', 'Oleh', 'By', 'Ni');
add('csv.item', 'Item', 'Item', 'Item');
add('csv.result', 'Keputusan', 'Result', 'Resulta');
add('csv.note', 'Catatan', 'Note', 'Tala');
add('csv.reported', 'Tarikh lapor', 'Date reported', 'Petsa ng ulat');
add('csv.status', 'Status', 'Status', 'Status');
add('csv.party', 'Pihak', 'Party', 'Partido');
add('csv.actionDate', 'Tarikh tindakan', 'Action date', 'Petsa ng aksyon');
add('csv.doneDate', 'Tarikh selesai', 'Completion date', 'Petsa ng pagkatapos');
add('csv.actionNote', 'Nota tindakan', 'Action note', 'Tala ng aksyon');
add('csv.reportedBy', 'Dilapor oleh', 'Reported by', 'Iniulat ni');
add('csv.notInspected', '(belum disemak)', '(not inspected)', '(hindi pa nasuri)');

/* ---------- asset types, fields and default checklist items ---------- */
add('type.rumah', 'Rumah Pekerja', 'Worker Housing', 'Pabahay ng Manggagawa');
add('type.bangunan', 'Pejabat / Stor / Bangunan', 'Office / Store / Building', 'Opisina / Bodega / Gusali');
add('type.kenderaan', 'Kenderaan / Jentera', 'Vehicles / Machinery', 'Sasakyan / Makinarya');
add('type.kemudahan', 'Kemudahan', 'Facilities', 'Mga Pasilidad');
add('type.jalan', 'Jalan', 'Roads', 'Kalsada');
add('f.bangunan.jenis', 'Jenis (Pejabat, Stor, Bengkel…)', 'Type (office, store, workshop…)', 'Uri (opisina, bodega, talyer…)');
add('f.bangunan.pic', 'Pegawai bertanggungjawab', 'Person in charge', 'Taong namamahala');
add('f.bangunan.tamatPemadam', 'Pemadam api tamat tempoh', 'Fire extinguisher expiry', 'Pag-expire ng fire extinguisher');
add('f.kenderaan.noDaftar', 'No. pendaftaran', 'Registration no.', 'Plate no.');
add('f.kenderaan.model', 'Model', 'Model', 'Modelo');
add('f.kenderaan.pemandu', 'Pemandu / operator', 'Driver / operator', 'Drayber / operator');
add('f.kenderaan.odometer', 'Odometer / jam enjin', 'Odometer / engine hours', 'Odometer / oras ng makina');
add('f.kenderaan.tamatCukai', 'Cukai jalan tamat', 'Road tax expiry', 'Pag-expire ng road tax');
add('f.kenderaan.tamatInsurans', 'Insurans tamat', 'Insurance expiry', 'Pag-expire ng insurance');
add('f.kenderaan.servis', 'Servis seterusnya', 'Next service', 'Susunod na serbisyo');
add('f.kemudahan.jenis', 'Jenis (tangki air, pam, genset, surau, balai…)', 'Type (water tank, pump, genset, prayer room, hall…)', 'Uri (tangke ng tubig, bomba, genset, surau, bulwagan…)');
add('f.kemudahan.servis', 'Servis seterusnya', 'Next service', 'Susunod na serbisyo');

const IT = { // key: [English, Tagalog]  (Malay = label in js/types.js)
  katilSingle: ['Single bed', 'Single na kama'], tilamSingle: ['Single mattress', 'Single na kutson'],
  katilQueen: ['Queen bed', 'Queen na kama'], tilamQueen: ['Queen mattress', 'Queen na kutson'],
  dapurGas: ['Gas stove', 'Gas na kalan'], almari: ['Wardrobe', 'Aparador'], meatSafe: ['Food cabinet (meat safe)', 'Paminggalan'],
  bumbungBocor: ['Leaking roof', 'Tumutulong bubong'], paipRosak: ['Leaking / broken pipe', 'Tumutulo / sirang tubo'],
  wayarTerdedah: ['Exposed electrical wiring', 'Nakalantad na kawad ng kuryente'], tingkapRosak: ['Broken window', 'Basag / sirang bintana'],
  pintuRosak: ['Broken door / lock', 'Sirang pinto / kandado'], lantaiRosak: ['Cracked / damaged floor', 'Bitak / sirang sahig'],
  dindingRetak: ['Cracked wall', 'Bitak na pader'], longkangTersumbat: ['Blocked drain', 'Baradong kanal'], tandasRosak: ['Broken toilet', 'Sirang palikuran'],
  pemadamApi: ['Fire extinguisher', 'Pamatay-sunog (fire extinguisher)'], petolongCemas: ['First aid kit', 'First aid kit'],
  kipas: ['Fan', 'Bentilador'], lampu: ['Lights / signals', 'Ilaw / signal'], aircond: ['Air conditioner', 'Aircon'],
  tayarGanti: ['Spare tyre', 'Reserbang gulong'], jek: ['Jack & spanner', 'Jack at liyabe'], tayar: ['Worn / flat tyre', 'Pudpod / flat na gulong'],
  brek: ['Brakes', 'Preno'], hon: ['Horn', 'Busina'], minyakEnjin: ['Engine oil', 'Langis ng makina'], radiator: ['Radiator water', 'Tubig ng radiator'],
  wiper: ['Windscreen / wipers', 'Salamin / wiper'], bocorMinyak: ['Oil leak', 'Tagas ng langis'], talipinggang: ['Seat belt', 'Seat belt'],
  hidraulik: ['Hydraulics (machinery)', 'Hydraulics (makinarya)'], bocor: ['Leaking', 'Tumutulo'],
  strukturRosak: ['Rusty / damaged structure', 'Kalawangin / sirang istruktura'], motorRosak: ['Pump / motor not working', 'Hindi gumagana ang bomba / motor'],
  lampuRosak: ['Broken light', 'Sirang ilaw'], pagarRosak: ['Broken fence / cover', 'Sirang bakod / takip'], kebersihan: ['Dirty / needs cleaning', 'Marumi / kailangang linisin'],
  lubangJalan: ['Potholes', 'Mga lubak'], lampuJalan: ['Street light out', 'Sirang ilaw sa kalsada'], paritTersumbat: ['Blocked roadside drain', 'Baradong kanal sa gilid ng kalsada'],
  jalanRetak: ['Cracked / collapsed road surface', 'Bitak / gumuhong kalsada'], papanTanda: ['Damaged signboard', 'Sirang karatula'], bahuJalan: ['Eroded road shoulder', 'Naagnas na gilid ng kalsada']
};

const MONTHS = {
  ms: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  tl: ['Ene', 'Peb', 'Mar', 'Abr', 'May', 'Hun', 'Hul', 'Ago', 'Set', 'Okt', 'Nob', 'Dis']
};
const MONTHS_LONG = {
  ms: ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  tl: ['Enero', 'Pebrero', 'Marso', 'Abril', 'Mayo', 'Hunyo', 'Hulyo', 'Agosto', 'Setyembre', 'Oktubre', 'Nobyembre', 'Disyembre']
};

const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export function tr(L, k, v = {}) { return fill(D[L]?.[k] ?? D.ms[k] ?? k, v); }
export function t(k, v = {}) { return tr(lang, k, v); }
export function hasKey(k) { return k in D.ms && k in D.en && k in D.tl; }
export function allKeys() { return Object.keys(D.ms); }

export function setLang(l) { if (!LANGS[l]) return; localStorage.setItem('estateAsetLang', l); location.reload(); }

export function monthName(ym, L = lang, long = false) {
  const [y, m] = String(ym).split('-');
  return (long ? MONTHS_LONG : MONTHS)[L][+m - 1] + ' ' + y;
}
/* default items translate by key; items you typed yourself stay as typed */
export function itemLabel(key, msLabel, L = lang) {
  if (L === 'ms' || !IT[key]) return msLabel;
  return IT[key][L === 'en' ? 0 : 1];
}
export function typeLabel(type, L = lang) { return tr(L, 'type.' + type); }
export function fieldLabel(type, key, fallback, L = lang) { const k = `f.${type}.${key}`; return D.ms[k] ? tr(L, k) : fallback; }
/* defect title in a language: from its item key when known, else the stored text */
export function defectTitle(d, L = lang) {
  const k = String(d.itemKey || ''), kel = k.startsWith('kel_'), raw = kel ? k.slice(4) : k;
  if (IT[raw] && L !== 'ms') return (kel ? tr(L, 'kel.prefix') : '') + itemLabel(raw, '', L);
  return d.item || k;
}

/* the 3-button language switch (used in the app sheet and on the QR page) */
export function langSwitch(cls = '') {
  return `<div class="lang-sw ${cls}" role="group" aria-label="${t('lang')}">${Object.entries({ ms: 'BM', en: 'EN', tl: 'TL' })
    .map(([k, s]) => `<button type="button" data-lang="${k}" class="${k === lang ? 'on' : ''}" title="${LANGS[k]}">${s}</button>`).join('')}</div>`;
}
export function bindLangSwitch(root) {
  root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
}
