import {
  ALLOWED_CHANNELS,
  aggregateMetricsByChannel,
  aggregateMetricsByDate,
  computeMetricTotals,
  escapeHtml,
  filterMetricsByRange,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  getDataMode,
} from '../analytics.js';
import { renderHorizontalBarChart, renderTimeSeriesChart } from '../charts.js';
import {
  renderDataNotice,
  renderEmptyState,
  renderKpiCard,
  renderRangeControl,
} from '../components.js';
import { icon } from '../icons.js';

const PAGE_SIZE = 10;

export function renderAnalyticsPage(store) {
  const { workspace, ui } = store;
  const { currency, dateFormat } = workspace.settings;
  const mode = getDataMode(workspace);

  const range = ui.analyticsRange || '30d';
  const metric = ui.analyticsMetric || 'revenue';
  const chartType = ui.analyticsChartType || 'line';
  const selectedChannel = ui.analyticsChannel || 'all';
  const search = (ui.analyticsSearch || '').trim().toLowerCase();
  const sortKey = ui.analyticsSortKey || 'date';
  const sortDir = ui.analyticsSortDir || 'desc';

  const ranged = filterMetricsByRange(workspace.metrics, range);
  const channelSummary = aggregateMetricsByChannel(ranged);

  const filtered = ranged.filter((m) => {
    if (selectedChannel !== 'all' && m.channel !== selectedChannel) return false;
    if (search) {
      const hay = `${m.date} ${m.channel} ${m.notes || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const totals = computeMetricTotals(filtered);
  const series = aggregateMetricsByDate(filtered);

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'date' || sortKey === 'channel') {
      return String(a[sortKey]).localeCompare(String(b[sortKey])) * dir;
    }
    if (sortKey === 'net') {
      return (a.revenue - a.cost - (b.revenue - b.cost)) * dir;
    }
    return ((Number(a[sortKey]) || 0) - (Number(b[sortKey]) || 0)) * dir;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, ui.analyticsPage || 1), totalPages);
  const pageRows = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const metricCfg =
    metric === 'users'
      ? { primaryKey: 'activeUsers', primaryLabel: 'Active Users', secondaryKey: null, secondaryLabel: '', kind: 'number' }
      : metric === 'net'
        ? { primaryKey: 'net', primaryLabel: 'Net Revenue', secondaryKey: null, secondaryLabel: '', kind: 'currency' }
        : metric === 'conversion'
          ? { primaryKey: 'conversionRatePct', primaryLabel: 'Conversion Rate', secondaryKey: null, secondaryLabel: '', kind: 'percent' }
          : { primaryKey: 'revenue', primaryLabel: 'Revenue', secondaryKey: 'cost', secondaryLabel: 'Cost', kind: 'currency' };

  const sortHeader = (key, label, isNum = false) => `
    <th class="${isNum ? 'num' : ''}">
      <button type="button" class="sort-btn" data-action="analytics-sort" data-sort="${key}">
        ${escapeHtml(label)} ${sortKey === key ? (sortDir === 'asc' ? '↑' : '↓') : ''}
      </button>
    </th>
  `;

  return `
    <div class="page-header">
      <div>
        <h2 class="page-heading">Analytics</h2>
        <p class="page-subtitle">Explore trends, channel contribution, efficiency ratios, and raw metric records.</p>
      </div>
      <div class="header-actions">
        ${renderRangeControl(range, 'analytics-range')}
        <button type="button" class="btn" data-action="export-metrics-csv" ${filtered.length === 0 ? 'disabled' : ''}>
          ${icon('download', 15)} Export CSV
        </button>
        <button type="button" class="btn btn-primary" data-action="open-metric-modal">
          ${icon('plus', 15)} Add entry
        </button>
      </div>
    </div>

    ${renderDataNotice(mode)}

    <section class="kpi-grid" aria-label="Analytics summary">
      ${renderKpiCard({
        label: 'Revenue',
        value: formatCurrency(totals.revenue, currency),
        iconName: 'dollar',
        subtext: `${totals.count} row(s) matching filter`,
      })}
      ${renderKpiCard({
        label: 'Net Margin',
        value: formatPercent(totals.marginPct),
        iconName: 'analytics',
        subtext: `${formatCurrency(totals.net, currency)} net after ${formatCurrency(totals.cost, currency, true)} cost`,
      })}
      ${renderKpiCard({
        label: 'Active Users',
        value: formatNumber(totals.activeUsers),
        iconName: 'users',
        subtext: selectedChannel === 'all' ? 'All channels' : `Channel: ${selectedChannel}`,
      })}
      ${renderKpiCard({
        label: 'Conversion Rate',
        value: formatPercent(totals.conversionRatePct, 2),
        iconName: 'check',
        subtext: `${formatNumber(totals.conversions)} total conversions`,
      })}
    </section>

    <section class="grid-main">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Time-Series Breakdown</h3>
            <p class="card-desc">Hover points for exact values${selectedChannel !== 'all' ? ` · Filtered by ${escapeHtml(selectedChannel)}` : ''}</p>
          </div>
          <div class="row-gap">
            <select class="select" data-action="analytics-metric" aria-label="Metric series">
              <option value="revenue" ${metric === 'revenue' ? 'selected' : ''}>Revenue vs Cost</option>
              <option value="net" ${metric === 'net' ? 'selected' : ''}>Net Revenue</option>
              <option value="users" ${metric === 'users' ? 'selected' : ''}>Active Users</option>
              <option value="conversion" ${metric === 'conversion' ? 'selected' : ''}>Conversion Rate</option>
            </select>
            <div class="segmented" role="group" aria-label="Chart type">
              <button type="button" class="${chartType === 'line' ? 'active' : ''}" data-action="analytics-chart-type" data-type="line">Line</button>
              <button type="button" class="${chartType === 'bar' ? 'active' : ''}" data-action="analytics-chart-type" data-type="bar">Bar</button>
            </div>
          </div>
        </div>
        ${renderTimeSeriesChart({
          id: 'analytics-main-chart',
          points: series,
          ...metricCfg,
          currency,
          mode: chartType,
        })}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Channel Contribution</h3>
            <p class="card-desc">Click any channel to filter trend & table</p>
          </div>
          ${
            selectedChannel !== 'all'
              ? `<button type="button" class="link-btn" data-action="filter-channel" data-channel="all">Reset filter</button>`
              : ''
          }
        </div>
        ${renderHorizontalBarChart({
          items: channelSummary,
          currency,
          selectedChannel,
        })}
      </div>
    </section>

    <section class="card card-flush">
      <div class="table-toolbar">
        <div class="toolbar-group">
          <div class="search-box">
            ${icon('search', 15)}
            <input type="text" class="input" data-action="analytics-search" placeholder="Search date, channel, notes..." value="${escapeHtml(ui.analyticsSearch || '')}" aria-label="Search metric entries" />
          </div>
          <select class="select" data-action="analytics-channel-select" aria-label="Filter by channel">
            <option value="all" ${selectedChannel === 'all' ? 'selected' : ''}>All channels</option>
            ${ALLOWED_CHANNELS.map(
              (ch) =>
                `<option value="${escapeHtml(ch)}" ${selectedChannel === ch ? 'selected' : ''}>${escapeHtml(ch)}</option>`,
            ).join('')}
          </select>
        </div>
        <div class="text-xs text-muted tabular">
          Showing ${pageRows.length} of ${sorted.length} entries
        </div>
      </div>

      ${
        sorted.length === 0
          ? renderEmptyState({
              iconName: 'analytics',
              title: 'No matching metric entries',
              description: 'Try changing filters, switching date range, or adding a new metric row.',
              ctaHtml: `<button type="button" class="btn btn-sm btn-primary" data-action="open-metric-modal">${icon('plus', 14)} Add entry</button>`,
            })
          : `
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    ${sortHeader('date', 'Date')}
                    ${sortHeader('channel', 'Channel')}
                    ${sortHeader('revenue', 'Revenue', true)}
                    ${sortHeader('cost', 'Cost', true)}
                    ${sortHeader('net', 'Net', true)}
                    ${sortHeader('activeUsers', 'Users', true)}
                    ${sortHeader('conversions', 'Conv.', true)}
                    <th>Notes</th>
                    <th class="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${pageRows
                    .map((m) => {
                      const net = m.revenue - m.cost;
                      return `
                        <tr>
                          <td class="tabular">
                            ${escapeHtml(formatDate(m.date, dateFormat))}
                            ${m.isSample ? '<span class="badge badge-neutral badge-inline">Sample</span>' : ''}
                          </td>
                          <td>${escapeHtml(m.channel)}</td>
                          <td class="num">${escapeHtml(formatCurrency(m.revenue, currency))}</td>
                          <td class="num text-secondary">${escapeHtml(formatCurrency(m.cost, currency))}</td>
                          <td class="num font-medium ${net >= 0 ? 'text-success' : 'text-danger'}">${escapeHtml(formatCurrency(net, currency))}</td>
                          <td class="num">${formatNumber(m.activeUsers)}</td>
                          <td class="num">${formatNumber(m.conversions)}</td>
                          <td class="text-muted text-sm truncate-cell">${escapeHtml(m.notes || '—')}</td>
                          <td class="num">
                            <div class="row-gap row-end row-nowrap">
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="edit-metric" data-id="${escapeHtml(m.id)}" aria-label="Edit entry">${icon('edit', 14)}</button>
                              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="delete-metric" data-id="${escapeHtml(m.id)}" aria-label="Delete entry">${icon('trash', 14)}</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            <div class="table-footer">
              <span class="tabular">Page ${currentPage} of ${totalPages}</span>
              <div class="row-gap">
                <button type="button" class="btn btn-sm" data-action="analytics-page" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''}>${icon('chevronLeft', 14)} Prev</button>
                <button type="button" class="btn btn-sm" data-action="analytics-page" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''}>Next ${icon('chevronRight', 14)}</button>
              </div>
            </div>
          `
      }
    </section>
  `;
}
