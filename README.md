# Estate Aset

Phone-first app for estate assets: **Rumah Pekerja** (blocks + pintu + penghuni), **Pejabat / Stor / Bangunan**, **Kenderaan / Jentera**, **Kemudahan** and **Jalan**.
The next version of Estate-Perumahan: same Pelan + Senarai + room QR + Kerosakan records, rebuilt to be simpler, faster and usable with no signal.

Plain HTML + JavaScript modules, no build step. Host on GitHub Pages.

## What is better than Estate-Perumahan

| | Estate-Perumahan | Estate Aset |
|---|---|---|
| Home screen | List / map | **Dashboard**: open defects (and how old), % inspected this month, completed this month, penghuni, roadtax/insurance/service due in 30 days, what is not yet inspected |
| Phone | Dropdown menu | **Bottom tab bar** (Utama · Aset · Pelan · Kerosakan · Lagi), large buttons, bottom sheets, phone Back closes the sheet |
| No signal | Needs internet | **Works offline**: checklists, defects and photos are saved on the phone and sent automatically when the signal returns (pill at top right shows status) |
| Photos | Inside the database (fills the free 1 GB) | **Google Drive** (15 GB free), one folder per month; the database keeps only text |
| Checklist | Two lists, ticks cleared by a monthly job | **One list per month**: every item Baik / Rosak (and Tiada for kelengkapan). A new month simply starts empty, no clearing job. Any Rosak becomes a permanent Kerosakan record |
| QR stickers | Door by position (removing a door could move a sticker) | **Fixed id per pintu/asset**: renaming or adding doors never moves a sticker |
| Assets | Buildings + roads | + **vehicles & machinery** (no. pendaftaran, cukai jalan, insurans, servis), **facilities** (tangki, pam, genset…), editable checklists |
| Code | `index.html` 2,600 lines + copies in `shared.js` | Small modules, each piece in one place |

## Company look & languages

- **Branding** (`js/config.js`): `COMPANY_NAME`, `LOGO` (upload e.g. `logo.png` to the repo), `BRAND_COLOR`. Used on the login screen, header/side menu, QR stickers and every printed report.
- **Languages**: Bahasa Melayu, English, Tagalog. Each phone picks its own (globe button at the top, Lagi → Bahasa, or BM/EN/TL on the login and QR pages). Default: `DEFAULT_LANG`.
  Checklist items, asset types and field names are translated; items you add yourself show as typed.
  Records are stored with the Malay item name; each screen shows them in the reader's language.
  WhatsApp reports to the supervisor use `REPORT_LANG` (default Malay). QR stickers print the hint in all three languages.
- **Laptop**: side menu, dashboard in columns, details open as a side panel.
- **Reports** (Kerosakan → Laporan PDF, Lagi → Laporan bulanan): letterhead with logo, reference number (e.g. `LP2/B/20261211-1043`), location and period, summary figures, tables, three sign-off boxes (Disediakan / Disemak / Diluluskan oleh), "Confidential" footer and page numbers. Choose **Save as PDF** in the print window.
- **Inspection history**: every saved inspection is also kept in `inspections/` (who, when, results), so monthly reports for past months stay correct.

## Files

| File | What it is |
|---|---|
| `index.html` | The staff app (login) |
| `qr.html` | Page a QR sticker opens: one pintu/asset, checklist + report damage + WhatsApp. No login, nothing else reachable |
| `js/config.js` | **The only file you edit**: Firebase config, Drive photo URL, WhatsApp number, app name |
| `js/types.js` | Asset types and default checklists (lists can also be edited in the app: Lagi → Senarai semak) |
| `js/views.js` | Utama, Aset, Kerosakan screens and the detail sheets |
| `js/pelan.js` | Map |
| `js/inspect.js` | Monthly checklist form (used by app and QR page) |
| `js/lagi.js` | Settings, QR printing, Excel export, monthly report, **import from Estate-Perumahan** |
| `js/i18n.js` | All text in Malay, English and Tagalog |
| `js/icons.js`, `js/brand.js`, `js/report.js` | Line icons, company branding, printed report layout |
| `js/photos.js` | Photos: offline queue + upload to Drive |
| `js/store.js`, `js/fb.js`, `js/db.js` | Data. `js/demo.js` = Mod Demo (data only on this phone) |
| `sw.js`, `manifest.json` | Offline + "Add to Home screen" |
| `firestore.rules` | Database security rules |
| `apps-script/Code.gs` | Google Drive photo upload (Apps Script) |

## Try it first (no setup)

Open the GitHub Pages link → **🧪 Cuba Mod Demo**. Everything works but the data stays on that phone.

## Setup (about 20 minutes, once)

### 1. Firebase (new project; records only)
1. <https://console.firebase.google.com> → **Add project** → name e.g. `estate-aset` (Google Analytics not needed).
2. **Build → Authentication → Get started** → Sign-in method: enable **Email/Password** and **Anonymous**.
   Users tab → **Add user** for each staff member (e-mail + password).
3. **Build → Firestore Database → Create database** → location **asia-southeast1 (Singapore)** → production mode.
   Rules tab → paste `firestore.rules` → **Publish**.
4. Project settings (⚙️) → Your apps → **Web (</>)** → register → copy the `firebaseConfig` values into `js/config.js`.
5. Authentication → Settings → **Authorized domains** → add `mohdpocai.github.io`.

### 2. Google Drive (photos)
1. In Google Drive make a folder **Estate-Aset Gambar**; copy its id (after `/folders/` in the address).
2. <https://script.google.com> → New project → paste `apps-script/Code.gs` → fill `FOLDER_ID` and change `KEY`.
3. **Deploy → New deployment** → Web app → Execute as **Me**, Who has access **Anyone** → Deploy → allow.
4. Copy the URL (ends `/exec`) into `js/config.js` → `PHOTO_URL`, and the same key into `PHOTO_KEY`.

### 3. WhatsApp + publish
1. `js/config.js` → `WA_NUMBER` (supervisor, e.g. `0123456789`; empty = choose chat each time).
2. GitHub repo → Settings → Pages → Branch `main` / root → Save. Open `https://mohdpocai.github.io/Estate-Aset/`.
3. On the phone: browser menu → **Add to Home screen** (or Lagi → Pasang app).

### 4. Bring over LP2 from Estate-Perumahan
1. Old Firebase console (`estate-perumahan`) → Realtime Database → ⋮ → **Export JSON**.
2. New app → **Lagi → Import dari Estate-Perumahan** → choose the file → Import.
   Brings: layouts → lokasi, buildings/roads with their map positions, pintu + penghuni, every defect record (open and finished) with photos (uploaded to Drive), and kelengkapan marked "Perlu Diganti" as open defects.
   Importing again overwrites the same records (no duplicates). The old app is untouched.
3. Print new QR stickers: **Lagi → Cetak kod QR** (old stickers point to the old app).

## How it works

- **Monthly inspection**: open a pintu/asset → 📝 Semak sekarang → tap Baik / Rosak for each item (✓ Baki semua Baik fills the rest) → Simpan → optional 📤 WhatsApp. Rosak items get a note + up to 3 photos and become Kerosakan records. An item already reported stays "Sudah dilaporkan" until it is fixed, so nothing is reported twice.
- **Kerosakan**: Baru → 🛠️ Mula tindakan (contractor, note) → ✅ Selesai (date, note, proof photos). Buka semula if needed. Records are kept until **Padam rekod**. Excel (CSV) and Cetak/PDF from the list.
- **Offline**: work as normal. The top-right pill shows ○ Luar talian / ⏳ photos waiting; everything is sent by itself when the signal returns. The QR page needs internet to submit.
- **Pelan**: colour = status (⚠️ rosak, ⏳ belum semak, ✅ baik). ✏️ = edit mode: drag to move, corner ◢ to resize, ⟳ rotate, ＋ add. Vehicles are not on the map by default.

## Data (Firestore)

```
sites/{id}          lokasi (LP2…)
assets/{id}         siteId, type, name, info{…}, x/y/w/h/rot, semak{month,at,by,items}, open{itemKey: defectId}
units/{id}          siteId, assetId, order, name, penghuni, bil, semak{…}, open{…}
inspections/{id}    siteId, assetId, unitId, month, at, by, items (history of every inspection)
defects/{id}        siteId, assetId, unitId, item, catatan, photos[], status baru|tindakan|selesai, tarikh, pihak, tarikhTindakan, tarikhSelesai, gambarTindakan[]
config/types        edited checklists
```
Photos are Drive file ids (`local:…` while still waiting on a phone).

Free-plan limits (Firestore Spark): 1 GB of text (years of records), 50,000 reads/day (one app opening reads each lokasi's records once, about 300–600 for LP2).

## Updating the code
After changing files, bump `CACHE` in `sw.js` (e.g. `estate-aset-v2`) so phones pick up the new version.
