/* ============================================================
   ESTATE-ASET — TETAPAN (edit this file only)
   ============================================================ */

/* 1. Firebase: Firebase console → Project settings → Your apps → Web app → Config.
      Paste the values here (a NEW project, not the old estate-perumahan one). */
export const firebaseConfig = {
  apiKey: 'PASTE_API_KEY',
  authDomain: 'PASTE_PROJECT.firebaseapp.com',
  projectId: 'PASTE_PROJECT',
  storageBucket: 'PASTE_PROJECT.appspot.com',
  messagingSenderId: 'PASTE',
  appId: 'PASTE_APP_ID'
};

/* 2. Gambar ke Google Drive: the Apps Script Web App URL (ends with /exec)
      and the same secret key you typed in apps-script/Code.gs. */
export const PHOTO_URL = '';
export const PHOTO_KEY = 'tukar-kunci-ini';

/* 3. WhatsApp penyelia for the QR page report. '' = person picks the chat each time.
      e.g. '0123456789' or '60123456789'. */
export const WA_NUMBER = '';

/* 4. Company branding (login screen, header, QR stickers, printed reports). */
export const APP_NAME = 'Estate Aset';            // name of the system
export const COMPANY_NAME = '';                   // e.g. 'Syarikat Ladang ABC Sdn. Bhd.' ('' = not shown)
export const LOGO = '';                           // e.g. 'logo.png' (upload the file to the repo) ('' = built-in mark)
export const BRAND_COLOR = '#0f5132';             // main colour (company colour, hex)

/* 5. Languages: 'ms' Bahasa Melayu, 'en' English, 'tl' Tagalog.
      DEFAULT_LANG = first language a phone sees (each person can switch).
      REPORT_LANG  = language of the WhatsApp report sent to the supervisor from the QR page. */
export const DEFAULT_LANG = 'ms';
export const REPORT_LANG = 'ms';
