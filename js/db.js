/* Picks the data backend: real Firebase, or Mod Demo when Firebase isn't set up yet / demo was chosen. */
import { firebaseConfig } from './config.js';

export const configured = !String(firebaseConfig.apiKey).startsWith('PASTE');
const wantDemo = new URLSearchParams(location.search).has('demo') || localStorage.getItem('estateAsetMode') === 'demo';

export const fb = (configured && !wantDemo) ? await import('./fb.js') : await import('./demo.js');

export function useDemo(on) {
  if (on) localStorage.setItem('estateAsetMode', 'demo'); else localStorage.removeItem('estateAsetMode');
  location.href = location.pathname;
}
