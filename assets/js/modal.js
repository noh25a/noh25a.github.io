// Project detail window. Uses the native <dialog> (modal focus, Escape to close, background made inert).
import { esc, h, u, todoText, DEV } from './i18n.js';
import { renderChart } from './charts.js';

let dialog, current = null, opener = null;
let categories = {};

function ensureDialog() {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'project-dialog';
  dialog.setAttribute('aria-labelledby', 'pd-title');
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();               // click on the backdrop
    if (e.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
    current = null;
    opener?.focus();
  });
  return dialog;
}

const section = (titleKey, body) => body ? `<section class="pd-block"><h3>${esc(u(titleKey))}</h3>${body}</section>` : '';
const tags = (list) => `<div class="tags">${list.map((x) => `<span>${h(x)}</span>`).join('')}</div>`;

function content(p) {
  const d = p.details ?? {};
  const links = [
    p.github && `<a class="btn btn-ghost" href="${esc(p.github)}" target="_blank" rel="noopener">${esc(u('project.code'))} ↗</a>`,
    p.demo && `<a class="btn btn-ghost" href="${esc(p.demo)}" target="_blank" rel="noopener">${esc(u('project.demo'))} ↗</a>`,
    p.report && `<a class="btn btn-ghost" href="${esc(p.report)}" target="_blank" rel="noopener">${esc(u('project.report'))} ↗</a>`,
  ].filter(Boolean);

  const roleText = d.role ? h(d.role) : '';
  const role = [d.team && `<span class="chip">${h(d.team)}</span>`, roleText && `<span>${roleText}</span>`].filter(Boolean).join(' ');
  const arch = d.architecture?.length
    ? `<ol class="flow">${d.architecture.map((s) => `<li>${h(s)}</li>`).join('')}</ol>` : '';
  const results = [
    p.metrics?.length ? `<ul class="metrics">${p.metrics.map((m) => `<li>${h(m)}</li>`).join('')}</ul>` : '',
    d.results?.length ? `<ul class="pd-list">${d.results.map((r) => `<li>${h(r)}</li>`).join('')}</ul>` : '',
    d.charts?.length ? `<div class="charts">${d.charts.map(renderChart).join('')}</div>` : '',
  ].join('');

  return `
    <div class="pd-inner">
      <header class="pd-head">
        <div>
          <p class="card-cat">${p.category.map((c) => h(categories[c] ?? c)).join(' · ')}</p>
          <h2 id="pd-title">${h(p.title)}</h2>
          <p class="card-sub">${h(p.subtitle)}</p>
        </div>
        <button type="button" class="icon-btn pd-close" data-close aria-label="${esc(u('modal.close'))}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="pd-body">
        ${section('modal.context', d.context ? `<p>${h(d.context)}</p><p class="muted">${h(p.summary)}</p>` : `<p>${h(p.summary)}</p>`)}
        ${section('modal.role', role)}
        ${section('modal.stack', tags(p.stack))}
        ${section('modal.architecture', arch)}
        ${section('modal.results', results)}
        ${section('modal.links', links.length ? `<div class="cta">${links.join('')}</div>`
          : DEV ? `<p><span class="todo">${esc(todoText(u('modal.linksMissing')))}</span></p>` : '')}
      </div>
    </div>`;
}

export function setCategories(c) { categories = c; }

export function openProject(p, trigger) {
  ensureDialog();
  current = p;
  opener = trigger ?? document.activeElement;
  dialog.innerHTML = content(p);
  document.documentElement.classList.add('modal-open');
  dialog.showModal();
  dialog.querySelector('.pd-inner').scrollTop = 0;
  dialog.querySelector('[data-close]').focus();
}

/** Re-render the open window after a language change. */
export function refreshProject(find) {
  if (!current || !dialog?.open) return;
  const p = find(current.id);
  if (p) { current = p; dialog.innerHTML = content(p); dialog.querySelector('[data-close]').focus(); }
}
