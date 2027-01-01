import {
  escapeHtml,
  formatDateTime,
  formatRelativeTime,
  getDataMode,
} from '../analytics.js';
import {
  activityIconClass,
  renderDataNotice,
  renderEmptyState,
  severityBadge,
} from '../components.js';
import { icon } from '../icons.js';

export function renderActivityPage(store) {
  const { workspace, ui } = store;
  const mode = getDataMode(workspace);
  const category = ui.activityCategory || 'all';
  const severity = ui.activitySeverity || 'all';
  const search = (ui.activitySearch || '').trim().toLowerCase();
  const expandedId = ui.expandedActivityId;

  const filtered = workspace.activities.filter((a) => {
    if (category !== 'all' && a.category !== category) return false;
    if (severity !== 'all' && a.severity !== severity) return false;
    if (search) {
      const hay = `${a.title} ${a.detail} ${a.actor} ${a.category}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'project', label: 'Projects' },
    { key: 'analytics', label: 'Analytics' },
    { key: 'data', label: 'Data' },
    { key: 'system', label: 'System' },
  ];

  return `
    <div class="page-header">
      <div>
        <h2 class="page-heading">Activity</h2>
        <p class="page-subtitle">Chronological audit log of workspace edits, data imports, and system notices.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn" data-action="export-activity-json" ${workspace.activities.length === 0 ? 'disabled' : ''}>
          ${icon('download', 15)} Export JSON
        </button>
        <button type="button" class="btn" data-action="confirm-clear-activity" ${workspace.activities.length === 0 ? 'disabled' : ''}>
          ${icon('trash', 15)} Clear log
        </button>
        <button type="button" class="btn btn-primary" data-action="open-activity-modal">
          ${icon('plus', 15)} Add note
        </button>
      </div>
    </div>

    ${renderDataNotice(mode)}

    <section class="card card-flush">
      <div class="table-toolbar">
        <div class="toolbar-group">
          <div class="segmented" role="group" aria-label="Filter by category">
            ${categories
              .map(
                (c) =>
                  `<button type="button" class="${category === c.key ? 'active' : ''}" data-action="activity-category" data-category="${c.key}">${c.label}</button>`,
              )
              .join('')}
          </div>
          <select class="select" data-action="activity-severity" aria-label="Filter by severity">
            <option value="all" ${severity === 'all' ? 'selected' : ''}>All severities</option>
            <option value="info" ${severity === 'info' ? 'selected' : ''}>Info</option>
            <option value="success" ${severity === 'success' ? 'selected' : ''}>Success</option>
            <option value="warning" ${severity === 'warning' ? 'selected' : ''}>Warning</option>
            <option value="error" ${severity === 'error' ? 'selected' : ''}>Error</option>
          </select>
        </div>
        <div class="search-box">
          ${icon('search', 15)}
          <input type="text" class="input" data-action="activity-search" placeholder="Search events or actors..." value="${escapeHtml(ui.activitySearch || '')}" aria-label="Search activity log" />
        </div>
      </div>

      <div class="pad-panel">
        ${
          filtered.length === 0
            ? renderEmptyState({
                iconName: 'activity',
                title: 'No matching activity events',
                description: 'Adjust filters or add a manual note to record operational milestones.',
                ctaHtml: `<button type="button" class="btn btn-sm btn-primary" data-action="open-activity-modal">${icon('plus', 14)} Add note</button>`,
              })
            : `<div class="activity-list">
                ${filtered
                  .map((a) => {
                    const isExpanded = expandedId === a.id;
                    const linkedProject = a.entityRef
                      ? workspace.projects.find((p) => p.id === a.entityRef)
                      : null;
                    return `
                      <article class="activity-item">
                        <span class="activity-icon ${activityIconClass(a.severity)}">
                          ${icon(a.category === 'project' ? 'projects' : a.category === 'analytics' ? 'analytics' : a.category === 'data' ? 'database' : 'info', 14)}
                        </span>
                        <div class="activity-body">
                          <div class="row-between row-start row-wrap">
                            <div>
                              <div class="activity-title">${escapeHtml(a.title)}</div>
                              ${a.detail ? `<div class="activity-detail">${escapeHtml(a.detail)}</div>` : ''}
                            </div>
                            <div class="row-gap">
                              ${severityBadge(a.severity)}
                              ${a.isSample ? '<span class="badge badge-neutral">Sample</span>' : ''}
                            </div>
                          </div>
                          <div class="activity-meta">
                            <span>${escapeHtml(a.actor)}</span>
                            <span>·</span>
                            <span class="capitalize">${escapeHtml(a.category)}</span>
                            <span>·</span>
                            <span class="tabular" title="${escapeHtml(formatDateTime(a.timestamp))}">${escapeHtml(formatRelativeTime(a.timestamp))} (${escapeHtml(formatDateTime(a.timestamp))})</span>
                            ${
                              linkedProject
                                ? `<span>·</span><button type="button" class="link-btn" data-action="open-project-detail" data-id="${escapeHtml(linkedProject.id)}">Open project</button>`
                                : ''
                            }
                            ${
                              a.metadata
                                ? `<span>·</span><button type="button" class="link-btn" data-action="toggle-activity-meta" data-id="${escapeHtml(a.id)}">${isExpanded ? 'Hide metadata' : 'Inspect metadata'}</button>`
                                : ''
                            }
                          </div>
                          ${
                            isExpanded && a.metadata
                              ? `<pre class="metadata-panel">${escapeHtml(JSON.stringify(a.metadata, null, 2))}</pre>`
                              : ''
                          }
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    </section>
  `;
}
