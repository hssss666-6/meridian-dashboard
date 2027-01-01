import { escapeHtml } from './analytics.js';
import { icon } from './icons.js';

export function statusBadge(status) {
  const map = {
    Active: 'badge-accent',
    Completed: 'badge-success',
    'At Risk': 'badge-danger',
    Planning: 'badge-info',
    Paused: 'badge-neutral',
  };
  const cls = map[status] || 'badge-neutral';
  return `<span class="badge ${cls}"><span class="badge-dot"></span>${escapeHtml(status)}</span>`;
}

export function priorityBadge(priority) {
  const map = {
    High: 'badge-warning',
    Medium: 'badge-neutral',
    Low: 'badge-neutral',
  };
  return `<span class="badge ${map[priority] || 'badge-neutral'}">${escapeHtml(priority)}</span>`;
}

export function severityBadge(severity) {
  const map = {
    success: 'badge-success',
    warning: 'badge-warning',
    error: 'badge-danger',
    info: 'badge-info',
  };
  return `<span class="badge ${map[severity] || 'badge-neutral'}">${escapeHtml(severity)}</span>`;
}

export function dataModeBadge(mode) {
  if (mode === 'sample') {
    return '<span class="badge badge-warning"><span class="badge-dot"></span>Sample Data</span>';
  }
  if (mode === 'mixed') {
    return '<span class="badge badge-info"><span class="badge-dot"></span>Sample + Local</span>';
  }
  if (mode === 'custom') {
    return '<span class="badge badge-success"><span class="badge-dot"></span>Local Data</span>';
  }
  return '<span class="badge badge-neutral">Empty</span>';
}

export function renderProgressBar(pct, tone = 'accent', compact = false) {
  const clamped = Math.min(100, Math.max(0, Number(pct) || 0));
  const toneClass =
    tone === 'danger'
      ? 'progress-bar-danger'
      : tone === 'success'
        ? 'progress-bar-success'
        : tone === 'info'
          ? 'progress-bar-info'
          : tone === 'muted'
            ? 'progress-bar-muted'
            : 'progress-bar-accent';
  return `<svg class="progress-svg ${compact ? 'progress-svg-sm' : ''}" viewBox="0 0 100 7" preserveAspectRatio="none" aria-hidden="true"><rect class="progress-bg" x="0" y="0" width="100" height="7" rx="3.5" />${clamped > 0 ? `<rect class="${toneClass}" x="0" y="0" width="${clamped.toFixed(1)}" height="7" rx="3.5" />` : ''}</svg>`;
}

export function renderDataNotice(mode) {
  if (mode === 'custom') {
    return '';
  }
  if (mode === 'empty') {
    return `
      <div class="data-notice">
        <div class="data-notice-left">
          ${dataModeBadge(mode)}
          <span>Workspace is empty. Add your own projects/metrics or import a CSV/JSON file in Settings.</span>
        </div>
        <div class="row-gap">
          <button type="button" class="btn btn-sm" data-action="load-sample">Load sample dataset</button>
          <a href="#/settings" class="btn btn-sm">Import data</a>
        </div>
      </div>
    `;
  }
  const message =
    mode === 'sample'
      ? 'Displaying a local demonstration dataset (not live external metrics). Edit, clear, or import real data anytime.'
      : 'This workspace currently mixes sample records with entries you created locally.';
  return `
    <div class="data-notice" role="status">
      <div class="data-notice-left">
        ${dataModeBadge(mode)}
        <span>${escapeHtml(message)}</span>
      </div>
      <div class="row-gap">
        <a href="#/settings" class="link-btn">Manage data</a>
      </div>
    </div>
  `;
}

export function renderKpiCard({ label, value, iconName, deltaPct, subtext, positiveIsGood = true }) {
  let deltaHtml = '';
  if (deltaPct !== null && deltaPct !== undefined && Number.isFinite(deltaPct)) {
    const isZero = Math.abs(deltaPct) < 0.05;
    const good = positiveIsGood ? deltaPct >= 0 : deltaPct <= 0;
    const cls = isZero ? 'delta-flat' : good ? 'delta-pos' : 'delta-neg';
    const sign = deltaPct > 0 ? '+' : '';
    deltaHtml = `<span class="${cls} tabular">${sign}${deltaPct.toFixed(1)}%</span>`;
  }

  return `
    <article class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">${escapeHtml(label)}</span>
        <span class="kpi-icon">${icon(iconName, 15)}</span>
      </div>
      <div class="kpi-value">${escapeHtml(value)}</div>
      <div class="kpi-foot">
        ${deltaHtml}
        <span>${escapeHtml(subtext || '')}</span>
      </div>
    </article>
  `;
}

export function renderRangeControl(activeRange, actionName) {
  const ranges = [
    { key: '7d', label: '7D' },
    { key: '30d', label: '30D' },
    { key: '90d', label: '90D' },
    { key: 'all', label: 'All' },
  ];
  return `
    <div class="segmented" role="group" aria-label="Date range">
      ${ranges
        .map(
          (r) =>
            `<button type="button" class="${activeRange === r.key ? 'active' : ''}" data-action="${escapeHtml(actionName)}" data-range="${r.key}" aria-pressed="${activeRange === r.key}">${r.label}</button>`,
        )
        .join('')}
    </div>
  `;
}

export function renderEmptyState({ iconName = 'database', title, description, ctaHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon(iconName, 20)}</div>
      <h3 class="empty-title">${escapeHtml(title)}</h3>
      <p class="empty-desc">${escapeHtml(description)}</p>
      ${ctaHtml ? `<div class="row-gap mt-6">${ctaHtml}</div>` : ''}
    </div>
  `;
}

export function renderToasts(toasts) {
  if (!toasts || toasts.length === 0) return '';
  return `
    <div class="toast-container" aria-live="polite">
      ${toasts
        .map(
          (t) => `
            <div class="toast tone-${escapeHtml(t.tone)}" role="status">
              <div>
                <div class="toast-title">${escapeHtml(t.title)}</div>
                ${t.description ? `<div class="toast-desc">${escapeHtml(t.description)}</div>` : ''}
              </div>
              <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="dismiss-toast" data-id="${escapeHtml(t.id)}" aria-label="Dismiss notification">
                ${icon('x', 14)}
              </button>
            </div>
          `,
        )
        .join('')}
    </div>
  `;
}

export function renderCommandPalette(open, query = '') {
  if (!open) return '';
  const items = [
    { id: 'nav-overview', group: 'Navigate', label: 'Go to Overview', icon: 'overview' },
    { id: 'nav-analytics', group: 'Navigate', label: 'Go to Analytics', icon: 'analytics' },
    { id: 'nav-activity', group: 'Navigate', label: 'Go to Activity', icon: 'activity' },
    { id: 'nav-projects', group: 'Navigate', label: 'Go to Projects', icon: 'projects' },
    { id: 'nav-settings', group: 'Navigate', label: 'Go to Settings', icon: 'settings' },
    { id: 'new-project', group: 'Actions', label: 'Create new project', icon: 'plus' },
    { id: 'new-metric', group: 'Actions', label: 'Log analytics metric', icon: 'plus' },
    { id: 'new-activity', group: 'Actions', label: 'Record activity note', icon: 'plus' },
    { id: 'toggle-theme', group: 'Preferences', label: 'Toggle dark / light mode', icon: 'moon' },
    { id: 'export-workspace', group: 'Data', label: 'Export workspace JSON backup', icon: 'download' },
  ];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q),
      )
    : items;

  return `
    <div class="overlay" data-action="close-cmd-overlay" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="cmd-modal" data-stop-prop="true">
        <div class="cmd-input-row">
          ${icon('search', 16)}
          <input id="cmd-palette-input" class="cmd-input" type="text" placeholder="Type a command or page..." value="${escapeHtml(query)}" autocomplete="off" />
          <span class="kbd">ESC</span>
        </div>
        <div class="cmd-list" id="cmd-palette-list">
          ${
            filtered.length
              ? filtered
                  .map(
                    (item, idx) => `
                      <button type="button" class="cmd-item ${idx === 0 ? 'selected' : ''}" data-action="cmd-run" data-cmd="${item.id}">
                        <span class="cmd-item-left">${icon(item.icon, 15)}<span>${escapeHtml(item.label)}</span></span>
                        <span class="cmd-group">${escapeHtml(item.group)}</span>
                      </button>
                    `,
                  )
                  .join('')
              : `<div class="empty-state pad-cmd-empty"><p class="empty-desc">No matching commands.</p></div>`
          }
        </div>
      </div>
    </div>
  `;
}

export function activityIconClass(severity) {
  if (severity === 'success') return 'activity-icon-success';
  if (severity === 'warning') return 'activity-icon-warning';
  if (severity === 'error') return 'activity-icon-error';
  return 'activity-icon-info';
}
