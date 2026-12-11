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

/* 4. Name shown at the top of the app and on QR labels. */
export const APP_NAME = 'Estate Aset';
