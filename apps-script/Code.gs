/* Estate-Aset — photo storage in Google Drive.
   1. Google Drive: make a folder "Estate-Aset Gambar", open it, copy the id from the address bar
      (the part after /folders/) into FOLDER_ID below.
   2. Change KEY to any secret words; put the SAME words in js/config.js → PHOTO_KEY.
   3. Deploy → New deployment → type Web app → Execute as: Me → Who has access: Anyone → Deploy.
      Allow the permissions, copy the Web app URL (ends with /exec) into js/config.js → PHOTO_URL. */
const FOLDER_ID = 'PASTE_FOLDER_ID';
const KEY = 'tukar-kunci-ini';

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.key !== KEY) return out({ ok: false, error: 'kunci salah' });
    if (b.action === 'delete') {
      DriveApp.getFileById(b.id).setTrashed(true);
      return out({ ok: true });
    }
    const root = DriveApp.getFolderById(FOLDER_ID);
    const folder = sub(root, String(b.month || 'lain').replace(/[^\d-]/g, '') || 'lain');   // one folder per month
    const blob = Utilities.newBlob(Utilities.base64Decode(b.data), b.mime || 'image/jpeg', b.name || 'gambar.jpg');
    const f = folder.createFile(blob);
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);  // so the app and WhatsApp links can show it
    return out({ ok: true, id: f.getId() });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
function doGet() { return out({ ok: true, app: 'Estate-Aset gambar' }); }
function sub(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
