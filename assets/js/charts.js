// Tiny dependency-free SVG charts. Each chart is a <figure> with a caption and a screen-reader data table.
import { esc, t, getLang, u } from './i18n.js';

const fmt = (v, decimals = 0) =>
  new Intl.NumberFormat(getLang() === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0, maximumFractionDigits: decimals,
  }).format(v);

function srTable(rows) {
  return `<table class="sr-only"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
}

function bar(c) {
  const unit = c.unit ?? '';
  const max = c.max ?? Math.max(...c.data.map((d) => d.value + (d.err ?? 0))) * 1.08;
  const best = c.lowerIsBetter ? Math.min(...c.data.map((d) => d.value)) : Math.max(...c.data.map((d) => d.value));
  // HTML bars (not SVG) so labels keep a readable size on small screens.
  const pct = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const rows = c.data.map((d, i) => {
    const val = `${fmt(d.value, c.decimals)}${d.err ? ` ± ${fmt(d.err, c.decimals)}` : ''}${unit}`;
    const err = d.err ? `<span class="err" style="left:${pct(d.value - d.err)};width:calc(${pct(d.value + d.err)} - ${pct(d.value - d.err)})"></span>` : '';
    return `
      <div class="bar-row">
        <span class="lbl">${esc(t(d.label))}</span>
        <span class="bar-track">
          <span class="bar${d.value === best ? ' best' : ''}" style="width:max(4px, ${pct(d.value)});--i:${i}"></span>${err}
        </span>
        <span class="val">${esc(val)}</span>
      </div>`;
  }).join('');
  const note = u(c.lowerIsBetter ? 'chart.lower' : 'chart.higher');
  return `
    <figure class="chart">
      <figcaption>${esc(t(c.title))} <span class="muted small">· ${esc(note)}</span></figcaption>
      <div class="bars" aria-hidden="true">${rows}</div>
      ${srTable(c.data.map((d) => [t(d.label), `${fmt(d.value, c.decimals)}${d.err ? ` ± ${fmt(d.err, c.decimals)}` : ''}${unit}`]))}
    </figure>`;
}

function gauge(c) {
  const r = 44, C = 2 * Math.PI * r, frac = Math.min(1, c.value / (c.max ?? 100));
  const val = `${fmt(c.value, c.decimals)}${c.unit === '%' ? (getLang() === 'fr' ? ' %' : '%') : c.unit ?? ''}`;
  return `
    <figure class="chart gauge">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="track" cx="60" cy="60" r="${r}"/>
        <circle class="arc" cx="60" cy="60" r="${r}" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 60 60)"/>
        <text x="60" y="66" text-anchor="middle">${esc(val)}</text>
      </svg>
      <figcaption>${esc(t(c.title))}</figcaption>
      ${srTable([[t(c.title), val]])}
    </figure>`;
}

export function renderChart(c) {
  if (c.type === 'bar') return bar(c);
  if (c.type === 'gauge') return gauge(c);
  return '';
}
