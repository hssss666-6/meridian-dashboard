import {
  aggregateMetricsByDate,
  computeDeltaPct,
  computeMetricTotals,
  escapeHtml,
  filterMetricsByRange,
  filterMetricsPreviousPeriod,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  getDataMode,
  summarizeProjects,
} from '../analytics.js';
import { renderTimeSeriesChart } from '../charts.js';
import {
  activityIconClass,
  renderDataNotice,
  renderEmptyState,
  renderKpiCard,
  renderProgressBar,
  renderRangeControl,
  statusBadge,
} from '../components.js';
import { icon } from '../icons.js';

export function renderOverviewPage(store) {
  const { workspace, ui } = store;
  const { currency } = workspace.settings;
  const mode = getDataMode(workspace);
  const range = ui.overviewRange || '30d';
  const metric = ui.overviewMetric || 'revenue';

  const currentMetrics = filterMetricsByRange(workspace.metrics, range);
  const prevMetrics = filterMetricsPreviousPeriod(workspace.metrics, range);
  const totals = computeMetricTotals(currentMetrics);
  const prevTotals = computeMetricTotals(prevMetrics);
  const projectSummary = summarizeProjects(workspace.projects);
  const series = aggregateMetricsByDate(currentMetrics);

  // Only show period-over-period delta when prior baseline has sufficient coverage
  const hasComparableBaseline =
    range !== 'all' &&
    currentMetrics.length > 0 &&
    prevMetrics.length >= Math.max(3, Math.floor(currentMetrics.length * 0.4));

  const rangeLabel = hasComparableBaseline
    ? `vs prior ${range.toUpperCase()}`
    : range === 'all'
      ? 'all recorded entries'
      : `${range.toUpperCase()} window`;

  const chartConfig =
    metric === 'users'
      ? {
          primaryKey: 'activeUsers',
          primaryLabel: 'Active Users',
          secondaryKey: null,
          secondaryLabel: '',
          kind: 'number',
        }
      : metric === 'conversion'
        ? {
            primaryKey: 'conversionRatePct',
            primaryLabel: 'Conversion Rate',
            secondaryKey: null,
            secondaryLabel: '',
            kind: 'percent',
          }
        : {
            primaryKey: 'revenue',
            primaryLabel: 'Revenue',
            secondaryKey: 'cost',
            secondaryLabel: 'Cost',
            kind: 'currency',
          };

  const healthRows = [
    { status: 'Active', count: projectSummary.active, tone: 'accent' },
    { status: 'At Risk', count: projectSummary.atRisk, tone: 'danger' },
    { status: 'Planning', count: projectSummary.planning, tone: 'info' },
    { status: 'Completed', count: projectSummary.completed, tone: 'success' },
    { status: 'Paused', count: projectSummary.paused, tone: 'muted' },
  ];

  const recentActivities = workspace.activities.slice(0, 6);
  const attentionProjects = workspace.projects
    .filter((p) => p.status === 'At Risk' || (p.budget > 0 && p.spent / p.budget >= 0.85 && p.status !== 'Completed'))
    .slice(0, 4);

  return `
    <div class="page-header">
      <div>
        <h2 class="page-heading">Overview</h2>
        <p class="page-subtitle">Unified operational snapshot derived directly from your workspace records.</p>
      </div>
      <div class="header-actions">
        ${renderRangeControl(range, 'overview-range')}
        <button type="button" class="btn" data-action="open-metric-modal">
          ${icon('plus', 15)} Log metric
        </button>
        <button type="button" class="btn btn-primary" data-action="open-project-modal">
          ${icon('plus', 15)} New project
        </button>
      </div>
    </div>

    ${renderDataNotice(mode)}

    <section class="kpi-grid" aria-label="Key metrics">
      ${renderKpiCard({
        label: 'Total Revenue',
        value: formatCurrency(totals.revenue, currency),
        iconName: 'dollar',
        deltaPct: hasComparableBaseline
          ? computeDeltaPct(totals.revenue, prevTotals.revenue)
          : null,
        subtext: `${formatPercent(totals.marginPct)} net margin · ${rangeLabel}`,
      })}
      ${renderKpiCard({
        label: 'Active Users',
        value: formatNumber(totals.activeUsers),
        iconName: 'users',
        deltaPct: hasComparableBaseline
          ? computeDeltaPct(totals.activeUsers, prevTotals.activeUsers)
          : null,
        subtext: `${formatNumber(totals.conversions)} conversions (${formatPercent(totals.conversionRatePct)})`,
      })}
      ${renderKpiCard({
        label: 'Portfolio Progress',
        value: formatPercent(projectSummary.avgProgress),
        iconName: 'layers',
        deltaPct: null,
        subtext: `${projectSummary.active} active · ${projectSummary.atRisk} at risk · ${projectSummary.completed} completed`,
      })}
      ${renderKpiCard({
        label: 'Budget Utilization',
        value: formatPercent(projectSummary.utilizationPct),
        iconName: 'analytics',
        deltaPct: null,
        subtext: `${formatCurrency(projectSummary.totalSpent, currency, true)} of ${formatCurrency(projectSummary.totalBudget, currency, true)} allocated`,
      })}
    </section>

    <section class="grid-main">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Performance Trend</h3>
            <p class="card-desc">Daily aggregated values across ${totals.count} metric row(s)</p>
          </div>
          <div class="segmented" role="group" aria-label="Trend metric">
            <button type="button" class="${metric === 'revenue' ? 'active' : ''}" data-action="overview-metric" data-metric="revenue">Revenue vs Cost</button>
            <button type="button" class="${metric === 'users' ? 'active' : ''}" data-action="overview-metric" data-metric="users">Users</button>
            <button type="button" class="${metric === 'conversion' ? 'active' : ''}" data-action="overview-metric" data-metric="conversion">Conversion</button>
          </div>
        </div>
        ${renderTimeSeriesChart({
          id: 'overview-trend',
          points: series,
          ...chartConfig,
          currency,
          mode: 'line',
        })}
        <div class="row-between row-wrap mt-12">
          <div class="chart-legend">
            <span class="legend-item">
              <span class="legend-swatch swatch-1"></span>
              ${escapeHtml(chartConfig.primaryLabel)}
            </span>
            ${
              chartConfig.secondaryKey
                ? `<span class="legend-item"><span class="legend-swatch swatch-2"></span>${escapeHtml(chartConfig.secondaryLabel)}</span>`
                : ''
            }
          </div>
          <a href="#/analytics" class="link-btn">Open detailed analytics →</a>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Project Health</h3>
            <p class="card-desc">${projectSummary.total} total project(s) tracked</p>
          </div>
          <a href="#/projects" class="link-btn">View all</a>
        </div>
        ${
          projectSummary.total === 0
            ? renderEmptyState({
                iconName: 'projects',
                title: 'No projects yet',
                description: 'Create your first project to track status, budget, and milestones.',
                ctaHtml: `<button type="button" class="btn btn-sm btn-primary" data-action="open-project-modal">${icon('plus', 14)} New project</button>`,
              })
            : `<div class="dist-list">
                ${healthRows
                  .map((row) => {
                    const pct =
                      projectSummary.total > 0
                        ? (row.count / projectSummary.total) * 100
                        : 0;
                    return `
                      <button type="button" class="dist-item" data-action="jump-project-status" data-status="${escapeHtml(row.status)}">
                        <div class="dist-row">
                          <span class="font-medium">${escapeHtml(row.status)}</span>
                          <span class="tabular text-secondary">${row.count} <span class="text-muted">(${pct.toFixed(0)}%)</span></span>
                        </div>
                        ${renderProgressBar(pct, row.tone)}
                      </button>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    </section>

    <section class="grid-2">
      <div class="card card-flush">
        <div class="card-header">
          <div>
            <h3 class="card-title">Needs Attention</h3>
            <p class="card-desc">At-risk projects or spend ≥ 85% of allocated budget</p>
          </div>
          <a href="#/projects" class="link-btn">Manage portfolio</a>
        </div>
        ${
          attentionProjects.length === 0
            ? renderEmptyState({
                iconName: 'check',
                title: 'All clear',
                description: 'No projects are currently flagged At Risk or approaching budget limits.',
              })
            : `<div class="table-scroll">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Status</th>
                      <th class="num">Progress</th>
                      <th class="num">Budget Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${attentionProjects
                      .map((p) => {
                        const util = p.budget > 0 ? (p.spent / p.budget) * 100 : 0;
                        return `
                          <tr class="clickable" data-action="open-project-detail" data-id="${escapeHtml(p.id)}">
                            <td>
                              <div class="font-medium">${escapeHtml(p.name)}</div>
                              <div class="text-xs text-muted">${escapeHtml(p.owner)} · ${escapeHtml(p.category)}</div>
                            </td>
                            <td>${statusBadge(p.status)}</td>
                            <td class="num">${p.progress}%</td>
                            <td class="num ${util >= 90 ? 'text-danger font-semibold' : ''}">${util.toFixed(0)}%</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Activity</h3>
            <p class="card-desc">Latest audit events across projects, metrics, and data</p>
          </div>
          <a href="#/activity" class="link-btn">Full log</a>
        </div>
        ${
          recentActivities.length === 0
            ? renderEmptyState({
                iconName: 'activity',
                title: 'No activity recorded',
                description: 'Actions taken in the workspace will appear here chronologically.',
              })
            : `<div class="activity-list">
                ${recentActivities
                  .map(
                    (a) => `
                      <div class="activity-item">
                        <span class="activity-icon ${activityIconClass(a.severity)}">
                          ${icon(a.category === 'project' ? 'projects' : a.category === 'analytics' ? 'analytics' : a.category === 'data' ? 'database' : 'info', 13)}
                        </span>
                        <div class="activity-body">
                          <div class="activity-title">${escapeHtml(a.title)}</div>
                          <div class="activity-meta">
                            <span>${escapeHtml(a.actor)}</span>
                            <span>·</span>
                            <span class="tabular">${escapeHtml(formatRelativeTime(a.timestamp))}</span>
                            ${a.isSample ? '<span class="badge badge-neutral badge-inline-flush">Sample</span>' : ''}
                          </div>
                        </div>
                      </div>
                    `,
                  )
                  .join('')}
              </div>`
        }
      </div>
    </section>
  `;
}
