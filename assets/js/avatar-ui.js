// Avatar dock: loads the 3D avatar, shows one speech bubble per section, hide/show switch (remembered).
import { u, onLangChange } from './i18n.js';

const $ = (s) => document.querySelector(s);
let avatar = null, section = 'home', quietTimer = 0;

const pref = () => { try { return localStorage.getItem('avatar'); } catch { return null; } };
const save = (v) => { try { localStorage.setItem('avatar', v); } catch { /* private mode */ } };
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

function say() {
  const bubble = $('#avatar-bubble');
  bubble.textContent = u(`avatar.${section}`);
  bubble.classList.remove('quiet');
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => bubble.classList.add('quiet'), 7000);
  avatar?.react();
}

function labels() {
  $('#avatar-hide').setAttribute('aria-label', u('avatar.hide'));
  $('#avatar-hide').title = u('avatar.hide');
  $('#avatar-show-label').textContent = u('avatar.show');
}

async function show(saveIt) {
  if (saveIt) save('on');
  $('#avatar-show').hidden = true;
  $('#avatar-dock').hidden = false;
  if (!avatar) {
    const { createAvatar } = await import('./avatar.js');
    avatar = createAvatar({
      canvas: $('#avatar-canvas'),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  } else avatar.start();
  say();
}

function hide() {
  save('off');
  avatar?.stop();
  $('#avatar-dock').hidden = true;
  $('#avatar-show').hidden = false;
  $('#avatar-show').focus();
}

export function initAvatar() {
  if (!webgl()) return;
  labels();
  $('#avatar-hide').addEventListener('click', hide);
  $('#avatar-show').addEventListener('click', () => show(true));
  $('#avatar-canvas').addEventListener('click', say);
  onLangChange(() => { labels(); if (!$('#avatar-dock').hidden) say(); });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting || en.target.id === section) return;
      section = en.target.id;
      if (!$('#avatar-dock').hidden) say();
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));

  if (pref() === 'off') { $('#avatar-show').hidden = false; return; }
  const go = () => show(false).catch((e) => console.warn('Avatar unavailable:', e));
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 500);
}
