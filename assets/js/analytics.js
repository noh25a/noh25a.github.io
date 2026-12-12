// Cookieless visit statistics with GoatCounter (only on the published site, only if configured in
// data/site.json "analytics.goatcounter", and never if the visitor opted out in the privacy notice).
import { DEV } from './i18n.js';

const KEY = 'stats-optout';
export const optedOut = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setOptOut(v) { try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch { /* private mode */ } }
export const configured = (site) => !!site.analytics?.goatcounter;

export function initAnalytics(site) {
  const endpoint = site.analytics?.goatcounter;
  if (!endpoint || DEV || optedOut()) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = endpoint;
  document.head.append(s);
}

/** Count a CV download as an event (no-op if statistics are off). */
export function countEvent(path, title) {
  if (DEV || optedOut()) return;
  window.goatcounter?.count?.({ path, title, event: true });
}
