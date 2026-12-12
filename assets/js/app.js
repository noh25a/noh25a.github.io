// Entry point: loads data/*.json, renders every section, wires theme, language and navigation.
import { esc, h, u, todoText, DEV, setUI, getLang, setLang, onLangChange } from './i18n.js';
import { openProject, refreshProject, setCategories } from './modal.js';
import * as fx from './fx.js';
import { initAvatar } from './avatar-ui.js';
import { initAnalytics, countEvent, configured, optedOut, setOptOut } from './analytics.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

async function loadJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

const state = { site: null, content: null, projects: null, filter: 'all', cvAvailable: {} };

/* ---------- Rendering ---------- */

function renderStaticStrings() {
  $$('[data-i18n]').forEach((el) => { el.textContent = u(el.dataset.i18n); });
  $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', u(el.dataset.i18nAria)));
  $$('[data-k]').forEach((el) => { el.innerHTML = h(get(state.content, el.dataset.k)); });
  document.title = u('meta.title');
  $('meta[name="description"]').setAttribute('content', u('meta.description'));

  const other = getLang() === 'en' ? 'fr' : 'en';
  $('#lang-label').textContent = other.toUpperCase();
  $('#lang-btn').setAttribute('aria-label', u('lang.switch'));
  $('#lang-btn').setAttribute('lang', other);
  updateThemeButton();
  $('#burger').setAttribute('aria-label', u('nav.open'));
}

function renderHero() {
  $('#hero-name').textContent = state.site.name;
  $('#initials').textContent = state.site.initials;
}

function renderEducation() {
  $('#education-list').innerHTML = state.content.education.map((e) => `
    <article class="glass edu-item reveal">
      <p class="date">${h(e.dates)}</p>
      <h3>${h(e.degree)}</h3>
      <p class="org">${h(e.school)}</p>
      <p>${h(e.details)}</p>
    </article>`).join('');
}

const tags = (list) => `<div class="tags">${list.map((x) => `<span>${h(x)}</span>`).join('')}</div>`;

function renderExperience() {
  $('#experience-list').innerHTML = state.content.experience.map((x) => `
    <li class="glass reveal">
      <div class="tl-head"><h3>${h(x.title)}</h3><span class="date">${h(x.dates)}</span></div>
      <p class="org">${h(x.org)}</p>
      <p>${h(x.text)}</p>
      ${x.impact ? `<p class="impact">${h(x.impact)}</p>` : ''}
      ${tags(x.tags)}
    </li>`).join('');
}

function renderFilters() {
  const { categories, projects } = state.projects;
  const used = [...new Set(projects.flatMap((p) => p.category))];
  const keys = ['all', ...used];
  const el = $('#filters');
  el.setAttribute('aria-label', u('filters.label'));
  el.innerHTML = keys.map((k) => `
    <button type="button" data-f="${esc(k)}" aria-pressed="${k === state.filter}">
      ${k === 'all' ? esc(u('filters.all')) : h(categories[k] ?? k)}
    </button>`).join('');
}

function projectCard(p) {
  const { categories } = state.projects;
  const links = [
    p.github && `<a href="${esc(p.github)}" target="_blank" rel="noopener">${esc(u('project.code'))} →</a>`,
    p.demo && `<a href="${esc(p.demo)}" target="_blank" rel="noopener">${esc(u('project.demo'))} →</a>`,
    p.report && `<a href="${esc(p.report)}" target="_blank" rel="noopener">${esc(u('project.report'))} →</a>`,
  ].filter(Boolean);
  return `
    <article class="card glass${p.featured ? ' featured' : ''}" data-id="${esc(p.id)}">
      <p class="card-cat">${p.category.map((c) => h(categories[c] ?? c)).join(' · ')}</p>
      <h3>${h(p.title)}</h3>
      <p class="card-sub">${h(p.subtitle)}</p>
      <p class="card-sum">${h(p.summary)}</p>
      ${p.metrics?.length ? `<ul class="metrics">${p.metrics.map((m) => `<li>${h(m)}</li>`).join('')}</ul>` : ''}
      ${tags(p.stack)}
      <div class="card-links">
        <button type="button" class="link-btn card-open" data-open="${esc(p.id)}" aria-haspopup="dialog">${esc(u('project.details'))} →</button>
        ${links.join('')}
      </div>
    </article>`;
}

function renderProjects() {
  const list = state.projects.projects.filter((p) => state.filter === 'all' || p.category.includes(state.filter));
  $('#projects-grid').innerHTML = list.map(projectCard).join('');
}

function renderSkills() {
  $('#skills-list').innerHTML = state.content.skills.map((s) => `
    <div class="glass skill-card reveal"><h3>${h(s.title)}</h3><p>${h(s.items)}</p></div>`).join('');
}

function renderCertifications() {
  $('#cert-list').innerHTML = state.content.certifications.map((c) => `
    <li class="glass cert reveal">
      <div>
        <h3>${h(c.name)}</h3>
        <p class="org">${h(c.issuer)}${c.topics ? ` · <span class="muted">${h(c.topics)}</span>` : ''}</p>
      </div>
      <div class="cert-side">
        <span class="date">${h(c.date)}</span>
        ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(u('cert.verify'))} →</a>` : ''}
      </div>
    </li>`).join('');
}

function renderCV() {
  // On the published site, the CV section (and its menu entry) only appears once a PDF exists.
  const any = state.cvAvailable.en || state.cvAvailable.fr;
  const hide = !any && !DEV;
  $('#cv').hidden = hide;
  $('#nav-links a[href="#cv"]').parentElement.hidden = hide;
  $$('a[href="#cv"].btn').forEach((a) => { a.hidden = hide; });
  $('#cv-links').innerHTML = ['en', 'fr'].map((l) => {
    const label = esc(u(`cv.${l}`));
    if (!state.cvAvailable[l]) {
      return DEV ? `<span class="btn btn-ghost is-disabled" aria-disabled="true">${label}
        <span class="todo">${esc(todoText(u('cv.missing')))}</span></span>` : '';
    }
    const file = state.site.cv[l];
    return `<a class="btn${l === getLang() ? '' : ' btn-ghost'}" href="${esc(file)}" download
      hreflang="${l}" data-cv="${l}">${label}</a>`;
  }).join('');
}

function renderContact() {
  const { contacts, links } = state.site;
  const item = (label, html) => `<div class="contact-item"><span class="muted small">${esc(label)}</span>${html}</div>`;
  $('#contact-list').innerHTML = [
    item(u('contact.email'), `<a href="mailto:${esc(contacts.email)}">${esc(contacts.email)}</a>`),
    item(u('contact.academic'), `<a href="mailto:${esc(contacts.academic_email)}">${esc(contacts.academic_email)}</a>`),
    item(u('contact.phone'), `<button type="button" class="link-btn" data-phone>${esc(u('contact.showPhone'))}</button>`),
    item('GitHub', `<a href="${esc(links.github)}" target="_blank" rel="noopener">${esc(links.github.replace('https://', ''))}</a>`),
    item('LinkedIn', `<a href="${esc(links.linkedin)}" target="_blank" rel="noopener">LinkedIn →</a>`),
  ].join('');
}

function renderFxSwitch() {
  const on = fx.isOn();
  const btn = $('#fx-btn');
  btn.setAttribute('aria-pressed', String(on));
  $('#fx-label').textContent = u('fx.label');
  const reason = document.documentElement.dataset.fxAuto;
  $('#fx-note').textContent = !on && reason ? `(${u(`fx.auto.${reason}`)})` : '';
  btn.disabled = reason === 'nowebgl';
}

function wireFx() {
  $('#fx-btn').addEventListener('click', () => {
    delete document.documentElement.dataset.fxAuto;
    if (fx.isOn()) fx.disable(); else fx.enable();
  });
  fx.onChange(renderFxSwitch);
  fx.init();
}

function renderAll() {
  renderStaticStrings();
  renderFxSwitch();
  renderHero();
  renderEducation();
  renderExperience();
  renderFilters();
  renderProjects();
  renderSkills();
  renderCertifications();
  renderCV();
  renderContact();
  updateContactLabel();
  observeReveal();
}

/* ---------- Interactions ---------- */

const findProject = (id) => state.projects.projects.find((p) => p.id === id);

function wireProjectDetails() {
  // The whole card opens the window; links inside the card keep their own behaviour.
  $('#projects-grid').addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.card');
    if (!card) return;
    openProject(findProject(card.dataset.id), card.querySelector('[data-open]'));
  });
  onLangChange(() => refreshProject(findProject));
}

function wireFilters() {
  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.filter = b.dataset.f;
    $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderProjects();
  });
}

function wireContactBubble() {
  const btn = $('#contact-btn'), panel = $('#contact-panel'), fab = $('#contact-fab');
  const setOpen = (open, focusBack = true) => {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    fab.classList.toggle('open', open);
    if (open) panel.querySelector('a, button')?.focus();
    else if (focusBack) btn.focus();
  };
  btn.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });
  document.addEventListener('click', (e) => { if (!panel.hidden && !e.composedPath().includes(fab)) setOpen(false, false); });
}

function updateContactLabel() {
  $('#contact-btn').setAttribute('aria-label', u('contact.open'));
}

function renderPrivacy() {
  const on = configured(state.site);
  const p = (k) => `<p>${esc(u(k))}</p>`;
  $('#privacy-body').innerHTML = `
    <section class="pd-block">${p('privacy.cookies')}${on ? p('privacy.stats') : p('privacy.noStats')}
      ${on ? `<label class="check"><input type="checkbox" id="stats-consent" ${optedOut() ? '' : 'checked'}> ${esc(u('privacy.optout'))}</label>
      <p class="muted small">${esc(u('privacy.optoutNote'))}</p>` : ''}</section>
    <section class="pd-block">${p('privacy.storage')}${p('privacy.hosting')}
      <p>${esc(u('privacy.contact'))} <a href="mailto:${esc(state.site.contacts.email)}">${esc(state.site.contacts.email)}</a>.</p></section>`;
}

function wirePrivacy() {
  const dlg = $('#privacy-dialog');
  $('#privacy-btn').addEventListener('click', () => { renderPrivacy(); dlg.showModal(); dlg.querySelector('[data-close-privacy]').focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close-privacy]')) dlg.close(); });
  dlg.addEventListener('close', () => $('#privacy-btn').focus());
  dlg.addEventListener('change', (e) => { if (e.target.id === 'stats-consent') setOptOut(!e.target.checked); });
  // Count CV downloads as events.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-cv]');
    if (a) countEvent(`cv-download-${a.dataset.cv}`, `CV download (${a.dataset.cv.toUpperCase()})`);
  });
}

function wirePhone() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-phone]');
    if (!b) return;
    const num = atob(state.site.contacts.phone_b64);
    const a = document.createElement('a');
    a.href = `tel:${num.replace(/\s/g, '')}`;
    a.textContent = num;
    b.replaceWith(a);
    a.focus();
  });
}

function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#theme-btn').setAttribute('aria-label', u(dark ? 'theme.toLight' : 'theme.toDark'));
}

function wireTheme() {
  $('#theme-btn').addEventListener('click', () => {
    const d = document.documentElement;
    d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', d.dataset.theme); } catch (e) { /* private mode */ }
    updateThemeButton();
    drawStars();
    document.dispatchEvent(new CustomEvent('themechange', { detail: d.dataset.theme }));
  });
}

function wireLang() {
  $('#lang-btn').addEventListener('click', () => setLang(getLang() === 'en' ? 'fr' : 'en'));
  onLangChange(renderAll);
}

function wireNav() {
  const nav = $('#nav');
  const burger = $('#burger');
  const close = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('#nav-links a').forEach((a) => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the menu entry of the section in view.
  const links = new Map($$('#nav-links a').map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.removeAttribute('aria-current'));
      links.get(en.target.id)?.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));
}

let revealIO;
function observeReveal() {
  revealIO ??= new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal:not(.in)').forEach((el) => revealIO.observe(el));
}

/* ---------- Static starfield (fallback background, drawn once per resize/theme) ---------- */

function drawStars() {
  const c = $('#stars');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, hgt = innerHeight;
  c.width = w * dpr; c.height = hgt * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const dark = document.documentElement.dataset.theme === 'dark';
  const n = Math.round((w * hgt) / (dark ? 2600 : 5200));
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const palette = dark ? ['#ffffff', '#e9dcff', '#ffd6ec', '#c9f3ff'] : ['#8b6fd6', '#d46aa8', '#6f8fd6'];
  for (let i = 0; i < n; i++) {
    const r = rnd() < 0.92 ? rnd() * 1.1 + 0.2 : rnd() * 1.6 + 1;
    ctx.globalAlpha = dark ? 0.35 + rnd() * 0.65 : 0.18 + rnd() * 0.35;
    ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * hgt, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- Boot ---------- */

async function cvExists(path) {
  try { return (await fetch(path, { method: 'HEAD', cache: 'no-cache' })).ok; } catch { return false; }
}

async function boot() {
  try {
    const [site, content, projects, ui] = await Promise.all(
      ['site', 'content', 'projects', 'ui'].map((n) => loadJSON(`data/${n}.json`)));
    Object.assign(state, { site, content, projects });
    setUI(ui);
    const [en, fr] = await Promise.all([cvExists(site.cv.en), cvExists(site.cv.fr)]);
    state.cvAvailable = { en, fr };
  } catch (err) {
    console.error(err);
    $('#main').insertAdjacentHTML('afterbegin',
      '<p class="noscript">Content could not be loaded. Open the site through a web server (see README).</p>');
    return;
  }
  setCategories(state.projects.categories);
  renderAll();
  wireProjectDetails();
  wireFilters();
  wirePhone();
  wireContactBubble();
  wirePrivacy();
  initAnalytics(state.site);
  wireTheme();
  wireLang();
  wireNav();
  drawStars();
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawStars, 150); });
  document.documentElement.classList.add('ready');
  wireFx();
  initAvatar();
}

boot();
