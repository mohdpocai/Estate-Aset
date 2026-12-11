/* Company look: colour, logo, names (all set in js/config.js). */
import { APP_NAME, COMPANY_NAME, LOGO, BRAND_COLOR } from './config.js';
import { esc } from './util.js';

export function applyBrand() {
  document.documentElement.style.setProperty('--brand', BRAND_COLOR);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = BRAND_COLOR;
}
const initials = s => String(s).split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'EA';

/* logo image if configured, else a neat initials mark in the brand colour */
export function logoHTML(size = 36, onDark = false) {
  if (LOGO) return `<img class="logo-img" src="${esc(LOGO)}" alt="${esc(COMPANY_NAME || APP_NAME)}" style="height:${size}px">`;
  return `<span class="logo-mark ${onDark ? 'on-dark' : ''}" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px">${esc(initials(COMPANY_NAME || APP_NAME))}</span>`;
}
/* absolute logo URL for printed pages (opened in a new window) */
export function logoAbs() { return LOGO ? new URL(LOGO, location.href).href : ''; }
export { APP_NAME, COMPANY_NAME, BRAND_COLOR };
