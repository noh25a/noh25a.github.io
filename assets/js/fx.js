// Decides between the 3D world and the light (static) version, and exposes an on/off switch.
// Light version when: visitor turned 3D off, prefers reduced motion, Save-Data, no WebGL,
// a weak device, or the 3D runs below ~24 fps during its first seconds.
let world = null;
let loading = null;
const listeners = new Set();

const pref = () => { try { return localStorage.getItem('fx'); } catch { return null; } };
const savePref = (v) => { try { localStorage.setItem('fx', v); } catch { /* private mode */ } };

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export function autoReason() {
  if (!hasWebGL()) return 'nowebgl';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'motion';
  if (navigator.connection?.saveData) return 'savedata';
  if ((navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return 'weak';
  return null;
}

const isLow = () => matchMedia('(max-width: 820px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

export function isOn() { return !!world; }
export function onChange(fn) { listeners.add(fn); }
const emit = () => listeners.forEach((fn) => fn(isOn()));

export async function enable(save = true) {
  if (save) savePref('on');
  if (world || loading) return;
  if (!hasWebGL()) return;
  loading = import('./world.js').then(({ createWorld }) => {
    world = createWorld({ theme: document.documentElement.dataset.theme, low: isLow() });
    world.onSlow = () => { disable(false); document.documentElement.dataset.fxAuto = 'slow'; emit(); };
    document.documentElement.classList.add('has-3d');
  }).catch((e) => console.warn('3D world unavailable:', e)).finally(() => { loading = null; emit(); });
  return loading;
}

export function disable(save = true) {
  if (save) savePref('off');
  world?.destroy();
  world = null;
  document.documentElement.classList.remove('has-3d');
  emit();
}

export function init() {
  document.addEventListener('themechange', (e) => world?.setTheme(e.detail));
  const p = pref();
  if (p === 'off') return emit();
  if (p !== 'on' && autoReason()) { document.documentElement.dataset.fxAuto = autoReason(); return emit(); }
  // Load after the page is shown, so content is never delayed by the 3D.
  const go = () => enable(false);
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
}
