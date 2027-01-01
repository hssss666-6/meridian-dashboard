import { escapeHtml, formatCurrency, formatNumber, formatPercent } from './analytics.js';

function niceMax(value) {
  if (!Number.isFinite(value) || value <= 0) return 100;
  const exp = Math.floor(Math.log10(value));
  const frac = value / 10 ** exp;
  let niceFrac = 10;
  if (frac <= 1) niceFrac = 1;
  else if (frac <= 2) niceFrac = 2;
  else if (frac <= 2.5) niceFrac = 2.5;
  else if (frac <= 5) niceFrac = 5;
  return niceFrac * 10 ** exp;
}

function formatAxisVal(value, kind, currency) {
  if (kind === 'currency') return formatCurrency(value, currency, true);
  if (kind === 'percent') return `${value.toFixed(1)}%`;
  return formatNumber(value, true);
}

export function formatChartValue(value, kind, currency) {
  if (kind === 'currency') return formatCurrency(value, currency, false);
  if (kind === 'percent') return formatPercent(value, 2);
  return formatNumber(value, false);
}

export function renderTimeSeriesChart({
  id,
  points,
  primaryKey,
  primaryLabel,
  secondaryKey = null,
  secondaryLabel = '',
  kind = 'currency',
  currency = 'USD',
  mode = 'line',
}) {
  if (!points || points.length === 0) {
    return `<div class="empty-state empty-chart-tall">
      <p class="empty-title">No metric data in selected range</p>
      <p class="empty-desc">Adjust the date range or log a metric entry to visualize trends.</p>
    </div>`;
  }

  const width = 760;
  const height = 250;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const values = [];
  for (const p of points) {
    values.push(Number(p[primaryKey]) || 0);
    if (secondaryKey) values.push(Number(p[secondaryKey]) || 0);
  }
  const maxVal = niceMax(Math.max(...values, 1));
  const yTicks = 4;

  const xAt = (i) =>
    points.length === 1
      ? padL + plotW / 2
      : padL + (i / (points.length - 1)) * plotW;
  const yAt = (v) => padT + plotH - (Math.max(0, v) / maxVal) * plotH;

  const gridSvg = Array.from({ length: yTicks + 1 }, (_, i) => {
    const val = (maxVal / yTicks) * i;
    const y = yAt(val).toFixed(1);
    return `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${padL - 10}" y="${Number(y) + 4}" text-anchor="end" fill="var(--chart-axis)" font-size="11" class="tabular">${escapeHtml(formatAxisVal(val, kind, currency))}</text>
    `;
  }).join('');

  const xStep = Math.max(1, Math.ceil(points.length / 7));
  const xLabelsSvg = points
    .map((p, i) => {
      if (i % xStep !== 0 && i !== points.length - 1) return '';
      const x = xAt(i).toFixed(1);
      return `<text x="${x}" y="${height - 10}" text-anchor="middle" fill="var(--chart-axis)" font-size="11" class="tabular">${escapeHtml(p.label)}</text>`;
    })
    .join('');

  let seriesSvg = '';
  if (mode === 'bar') {
    const slotW = plotW / points.length;
    const barW = Math.max(
      3,
      Math.min(28, secondaryKey ? slotW * 0.34 : slotW * 0.62),
    );
    seriesSvg = points
      .map((p, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const v1 = Number(p[primaryKey]) || 0;
        const y1 = yAt(v1);
        const h1 = Math.max(0, padT + plotH - y1);
        const b1 = `<rect x="${(secondaryKey ? cx - barW - 1 : cx - barW / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${barW.toFixed(1)}" height="${h1.toFixed(1)}" rx="2" fill="var(--chart-1)" opacity="0.92" />`;
        let b2 = '';
        if (secondaryKey) {
          const v2 = Number(p[secondaryKey]) || 0;
          const y2 = yAt(v2);
          const h2 = Math.max(0, padT + plotH - y2);
          b2 = `<rect x="${(cx + 1).toFixed(1)}" y="${y2.toFixed(1)}" width="${barW.toFixed(1)}" height="${h2.toFixed(1)}" rx="2" fill="var(--chart-2)" opacity="0.72" />`;
        }
        return b1 + b2;
      })
      .join('');
  } else {
    const primaryPath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(Number(p[primaryKey]) || 0).toFixed(1)}`)
      .join(' ');
    const areaPath =
      `${primaryPath} L${xAt(points.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} ` +
      `L${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

    const secondaryPath = secondaryKey
      ? points
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(Number(p[secondaryKey]) || 0).toFixed(1)}`)
          .join(' ')
      : '';

    seriesSvg = `
      <path d="${areaPath}" fill="var(--chart-1)" opacity="0.08" />
      <path d="${primaryPath}" fill="none" stroke="var(--chart-1)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />
      ${
        secondaryPath
          ? `<path d="${secondaryPath}" fill="none" stroke="var(--chart-2)" stroke-width="1.8" stroke-dasharray="4 3" stroke-linejoin="round" stroke-linecap="round" />`
          : ''
      }
      ${
        points.length <= 24
          ? points
              .map(
                (p, i) =>
                  `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(Number(p[primaryKey]) || 0).toFixed(1)}" r="3" fill="var(--bg-surface)" stroke="var(--chart-1)" stroke-width="1.8" />`,
              )
              .join('')
          : ''
      }
    `;
  }

  // Invisible hit strips for crisp hover tooltips across every point
  const hitW = plotW / Math.max(points.length, 1);
  const hitSvg = points
    .map((p, i) => {
      const cx = mode === 'bar' ? padL + i * hitW + hitW / 2 : xAt(i);
      const x = mode === 'bar' ? padL + i * hitW : cx - hitW / 2;
      const tipPayload = escapeHtml(
        JSON.stringify({
          title: p.date,
          rows: [
            {
              label: primaryLabel,
              value: formatChartValue(Number(p[primaryKey]) || 0, kind, currency),
              color: 'var(--chart-1)',
            },
            ...(secondaryKey
              ? [
                  {
                    label: secondaryLabel,
                    value: formatChartValue(
                      Number(p[secondaryKey]) || 0,
                      kind,
                      currency,
                    ),
                    swatch: 'swatch-2',
                  },
                ]
              : []),
          ],
        }),
      );
      return `<rect class="chart-hit" x="${Math.max(padL, x).toFixed(1)}" y="${padT}" width="${Math.max(8, hitW).toFixed(1)}" height="${plotH}" fill="transparent" data-tip="${tipPayload}" />`;
    })
    .join('');

  return `
    <div class="chart-wrap" data-chart-id="${escapeHtml(id)}">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(primaryLabel)} trend chart">
        ${gridSvg}
        ${seriesSvg}
        ${xLabelsSvg}
        ${hitSvg}
      </svg>
    </div>
  `;
}

export function renderHorizontalBarChart({
  items,
  currency = 'USD',
  selectedChannel = 'all',
  clickAction = 'filter-channel',
}) {
  if (!items || items.length === 0) {
    return `<div class="empty-state empty-chart-short">
      <p class="empty-title">No channel breakdown yet</p>
      <p class="empty-desc">Add or import metric entries to compare channel performance.</p>
    </div>`;
  }
  const maxRev = Math.max(...items.map((x) => x.revenue), 1);

  return `
    <div class="dist-list">
      ${items
        .map((item) => {
          const widthPct = Math.max(2, (item.revenue / maxRev) * 100);
          const isSelected = selectedChannel === item.channel;
          return `
            <button type="button" class="dist-item ${isSelected ? 'dist-item-selected' : ''}" data-action="${escapeHtml(clickAction)}" data-channel="${escapeHtml(item.channel)}">
              <div class="dist-row">
                <span class="font-medium">${escapeHtml(item.channel)}</span>
                <span class="tabular font-semibold">${escapeHtml(formatCurrency(item.revenue, currency))}</span>
              </div>
              <svg class="progress-svg" viewBox="0 0 100 7" preserveAspectRatio="none" aria-hidden="true">
                <rect class="progress-bg" x="0" y="0" width="100" height="7" rx="3.5" />
                <rect class="progress-bar-accent" x="0" y="0" width="${widthPct.toFixed(1)}" height="7" rx="3.5" />
              </svg>
              <div class="dist-row text-xs text-muted tabular">
                <span>${item.sharePct.toFixed(1)}% share · ${formatNumber(item.activeUsers)} users</span>
                <span>Conv. ${item.conversionRatePct.toFixed(2)}%</span>
              </div>
            </button>
          `;
        })
        .join('')}
    </div>
  `;
}

export function bindChartTooltips(root) {
  let tooltipEl = document.getElementById('global-chart-tooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'global-chart-tooltip';
    tooltipEl.className = 'chart-tooltip';
    tooltipEl.hidden = true;
    document.body.appendChild(tooltipEl);
  }

  const hits = root.querySelectorAll('.chart-hit');
  hits.forEach((el) => {
    el.addEventListener('mouseenter', (ev) => {
      try {
        const payload = JSON.parse(el.getAttribute('data-tip') || '{}');
        tooltipEl.innerHTML = `
          <div class="chart-tooltip-title tabular">${escapeHtml(payload.title || '')}</div>
          ${(payload.rows || [])
            .map(
              (r) => `
                <div class="chart-tooltip-row">
                  <span class="legend-item">
                    <span class="legend-swatch ${r.swatch === 'swatch-2' ? 'swatch-2' : 'swatch-1'}"></span>
                    ${escapeHtml(r.label)}
                  </span>
                  <span class="font-semibold">${escapeHtml(r.value)}</span>
                </div>
              `,
            )
            .join('')}
        `;
        tooltipEl.hidden = false;
        positionTooltip(tooltipEl, ev);
      } catch {
        // Ignore invalid tooltip JSON.
      }
    });
    el.addEventListener('mousemove', (ev) => positionTooltip(tooltipEl, ev));
    el.addEventListener('mouseleave', () => {
      tooltipEl.hidden = true;
    });
  });
}

function positionTooltip(el, ev) {
  const pad = 14;
  const rect = el.getBoundingClientRect();
  let left = ev.clientX + pad;
  let top = ev.clientY - rect.height / 2;
  if (left + rect.width > window.innerWidth - 12) {
    left = ev.clientX - rect.width - pad;
  }
  if (top < 12) top = 12;
  if (top + rect.height > window.innerHeight - 12) {
    top = window.innerHeight - rect.height - 12;
  }
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}
