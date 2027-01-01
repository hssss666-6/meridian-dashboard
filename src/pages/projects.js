import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  escapeHtml,
  formatCurrency,
  formatDate,
  getDataMode,
  summarizeProjects,
} from '../analytics.js';
import {
  priorityBadge,
  renderDataNotice,
  renderEmptyState,
  renderProgressBar,
  statusBadge,
} from '../components.js';
import { icon } from '../icons.js';

export function renderProjectsPage(store) {
  const { workspace, ui } = store;
  const { currency, dateFormat } = workspace.settings;
  const mode = getDataMode(workspace);
  const summary = summarizeProjects(workspace.projects);

  const view = ui.projectsView || 'table';
  const statusFilter = ui.projectsStatus || 'all';
  const priorityFilter = ui.projectsPriority || 'all';
  const search = (ui.projectsSearch || '').trim().toLowerCase();
  const sortKey = ui.projectsSortKey || 'updatedAt';
  const sortDir = ui.projectsSortDir || 'desc';

  const filtered = workspace.projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false;
    if (search) {
      const hay = `${p.name} ${p.owner} ${p.category} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'name' || sortKey === 'status' || sortKey === 'dueDate' || sortKey === 'updatedAt') {
      return String(a[sortKey] || '').localeCompare(String(b[sortKey] || '')) * dir;
    }
    return ((Number(a[sortKey]) || 0) - (Number(b[sortKey]) || 0)) * dir;
  });

  const sortHeader = (key, label, isNum = false) => `
    <th class="${isNum ? 'num' : ''}">
      <button type="button" class="sort-btn" data-action="projects-sort" data-sort="${key}">
        ${escapeHtml(label)} ${sortKey === key ? (sortDir === 'asc' ? '↑' : '↓') : ''}
      </button>
    </th>
  `;

  return `
    <div class="page-header">
      <div>
        <h2 class="page-heading">Projects</h2>
        <p class="page-subtitle">Manage initiatives, delivery progress, budget burn, and ownership in one portfolio.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn" data-action="export-projects-csv" ${filtered.length === 0 ? 'disabled' : ''}>
          ${icon('download', 15)} Export CSV
        </button>
        <button type="button" class="btn btn-primary" data-action="open-project-modal">
          ${icon('plus', 15)} New project
        </button>
      </div>
    </div>

    ${renderDataNotice(mode)}

    <section class="info-kv" aria-label="Portfolio summary">
      <div class="kv-box">
        <div class="kv-label">Total Projects</div>
        <div class="kv-value">${summary.total}</div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Active / At Risk</div>
        <div class="kv-value">${summary.active} <span class="text-muted font-normal">/</span> <span class="${summary.atRisk > 0 ? 'text-danger' : ''}">${summary.atRisk}</span></div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Average Progress</div>
        <div class="kv-value">${summary.avgProgress.toFixed(1)}%</div>
      </div>
      <div class="kv-box">
        <div class="kv-label">Budget Committed</div>
        <div class="kv-value">${escapeHtml(formatCurrency(summary.totalSpent, currency, true))} <span class="text-muted text-xs font-normal">/ ${escapeHtml(formatCurrency(summary.totalBudget, currency, true))}</span></div>
      </div>
    </section>

    <section class="card card-flush">
      <div class="table-toolbar">
        <div class="toolbar-group">
          <div class="search-box">
            ${icon('search', 15)}
            <input type="text" class="input" data-action="projects-search" placeholder="Search projects or tags..." value="${escapeHtml(ui.projectsSearch || '')}" aria-label="Search projects" />
          </div>
          <select class="select" data-action="projects-status" aria-label="Filter by status">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All statuses</option>
            ${PROJECT_STATUSES.map(
              (s) =>
                `<option value="${escapeHtml(s)}" ${statusFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`,
            ).join('')}
          </select>
          <select class="select" data-action="projects-priority" aria-label="Filter by priority">
            <option value="all" ${priorityFilter === 'all' ? 'selected' : ''}>All priorities</option>
            ${PROJECT_PRIORITIES.map(
              (pr) =>
                `<option value="${escapeHtml(pr)}" ${priorityFilter === pr ? 'selected' : ''}>${escapeHtml(pr)}</option>`,
            ).join('')}
          </select>
        </div>
        <div class="segmented" role="group" aria-label="Projects view mode">
          <button type="button" class="${view === 'table' ? 'active' : ''}" data-action="projects-view" data-view="table">${icon('table', 13)} Table</button>
          <button type="button" class="${view === 'grid' ? 'active' : ''}" data-action="projects-view" data-view="grid">${icon('grid', 13)} Cards</button>
        </div>
      </div>

      ${
        sorted.length === 0
          ? renderEmptyState({
              iconName: 'projects',
              title: 'No projects match your filter',
              description: 'Reset your filters or create a new project to start tracking work.',
              ctaHtml: `<button type="button" class="btn btn-sm btn-primary" data-action="open-project-modal">${icon('plus', 14)} New project</button>`,
            })
          : view === 'grid'
            ? `<div class="pad-panel">
                <div class="grid-3">
                  ${sorted
                    .map((p) => {
                      const util = p.budget > 0 ? Math.min(100, (p.spent / p.budget) * 100) : 0;
                      return `
                        <article class="project-card" data-action="open-project-detail" data-id="${escapeHtml(p.id)}" tabindex="0" role="button">
                          <div class="project-card-top">
                            <div>
                              <h3 class="project-card-title">${escapeHtml(p.name)}</h3>
                              <div class="text-xs text-muted">${escapeHtml(p.category)} · ${escapeHtml(p.owner)}</div>
                            </div>
                            ${priorityBadge(p.priority)}
                          </div>
                          <p class="project-card-desc">${escapeHtml(p.description || 'No description provided.')}</p>
                          <div class="row-between">
                            ${statusBadge(p.status)}
                            <span class="text-xs text-muted tabular">Due ${escapeHtml(formatDate(p.dueDate, dateFormat))}</span>
                          </div>
                          <div>
                            <div class="row-between text-xs mb-4">
                              <span class="text-secondary">Progress</span>
                              <span class="tabular font-semibold">${p.progress}%</span>
                            </div>
                            ${renderProgressBar(p.progress, p.status === 'At Risk' ? 'danger' : 'accent')}
                          </div>
                          <div class="row-between text-xs text-muted tabular">
                            <span>${escapeHtml(formatCurrency(p.spent, currency))} / ${escapeHtml(formatCurrency(p.budget, currency))}</span>
                            <span>${util.toFixed(0)}% spent</span>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>
              </div>`
            : `<div class="table-scroll">
                <table class="data-table">
                  <thead>
                    <tr>
                      ${sortHeader('name', 'Project')}
                      ${sortHeader('status', 'Status')}
                      <th>Priority</th>
                      ${sortHeader('progress', 'Progress', true)}
                      ${sortHeader('spent', 'Spent / Budget', true)}
                      ${sortHeader('dueDate', 'Due Date')}
                    </tr>
                  </thead>
                  <tbody>
                    ${sorted
                      .map((p) => {
                        const util = p.budget > 0 ? (p.spent / p.budget) * 100 : 0;
                        return `
                          <tr class="clickable" data-action="open-project-detail" data-id="${escapeHtml(p.id)}">
                            <td>
                              <div class="font-medium">
                                ${escapeHtml(p.name)}
                                ${p.isSample ? '<span class="badge badge-neutral badge-inline">Sample</span>' : ''}
                              </div>
                              <div class="text-xs text-muted">${escapeHtml(p.owner)} · ${escapeHtml(p.category)}</div>
                            </td>
                            <td>${statusBadge(p.status)}</td>
                            <td>${priorityBadge(p.priority)}</td>
                            <td class="num">
                              <div class="inline-progress">
                                ${renderProgressBar(p.progress, p.status === 'At Risk' ? 'danger' : 'accent', true)}
                                <span class="min-w-34">${p.progress}%</span>
                              </div>
                            </td>
                            <td class="num">
                              <div>${escapeHtml(formatCurrency(p.spent, currency))} <span class="text-muted">/ ${escapeHtml(formatCurrency(p.budget, currency))}</span></div>
                              <div class="text-xs ${util >= 90 && p.status !== 'Completed' ? 'text-danger' : 'text-muted'}">${util.toFixed(0)}% used</div>
                            </td>
                            <td class="tabular text-secondary">${escapeHtml(formatDate(p.dueDate, dateFormat))}</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
      }
    </section>
  `;
}

export function renderProjectDrawer(store) {
  const project = store.workspace.projects.find(
    (p) => p.id === store.ui.selectedProjectId,
  );
  if (!project) return '';
  const { currency, dateFormat } = store.workspace.settings;
  const util = project.budget > 0 ? (project.spent / project.budget) * 100 : 0;
  const overBudgetWarn = util >= 90 && project.status !== 'Completed';
  const related = store.workspace.activities
    .filter((a) => a.entityRef === project.id)
    .slice(0, 5);

  return `
    <div class="overlay drawer-overlay" data-action="close-drawer" role="dialog" aria-modal="true" aria-label="Project details">
      <aside class="drawer" data-stop-prop="true">
        <div class="drawer-header">
          <div>
            <div class="row-gap mb-6">
              ${statusBadge(project.status)}
              ${priorityBadge(project.priority)}
              ${project.isSample ? '<span class="badge badge-neutral">Sample</span>' : ''}
            </div>
            <h3 class="modal-title">${escapeHtml(project.name)}</h3>
            <div class="text-xs text-muted mt-3">${escapeHtml(project.category)} · Owned by ${escapeHtml(project.owner)}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-drawer" aria-label="Close drawer">${icon('x', 16)}</button>
        </div>
        <div class="drawer-body stack">
          <div>
            <div class="form-label mb-4">Description</div>
            <p class="text-sm text-secondary m-0">${escapeHtml(project.description || 'No description added yet.')}</p>
          </div>

          <div class="info-kv">
            <div class="kv-box">
              <div class="kv-label">Due Date</div>
              <div class="kv-value">${escapeHtml(formatDate(project.dueDate, dateFormat))}</div>
            </div>
            <div class="kv-box">
              <div class="kv-label">Budget Used</div>
              <div class="kv-value ${overBudgetWarn ? 'text-danger' : ''}">${util.toFixed(1)}%</div>
            </div>
          </div>

          <div>
            <div class="row-between text-sm mb-6">
              <span class="font-medium">Spend</span>
              <span class="tabular">${escapeHtml(formatCurrency(project.spent, currency))} / ${escapeHtml(formatCurrency(project.budget, currency))}</span>
            </div>
            ${renderProgressBar(util, overBudgetWarn ? 'danger' : 'muted')}
          </div>

          <hr class="divider divider-tight" />

          <div class="form-field">
            <label class="form-label" for="drawer-status-select">Quick status update</label>
            <select id="drawer-status-select" class="select" data-action="drawer-update-status" data-id="${escapeHtml(project.id)}">
              ${PROJECT_STATUSES.map(
                (s) =>
                  `<option value="${escapeHtml(s)}" ${project.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`,
              ).join('')}
            </select>
          </div>

          <div class="form-field">
            <div class="row-between">
              <label class="form-label" for="drawer-progress-range">Progress</label>
              <span class="text-sm font-semibold tabular">${project.progress}%</span>
            </div>
            <input id="drawer-progress-range" class="range-input" type="range" min="0" max="100" step="1" value="${project.progress}" data-action="drawer-update-progress" data-id="${escapeHtml(project.id)}" />
          </div>

          ${
            project.tags && project.tags.length
              ? `<div>
                  <div class="form-label mb-6">Tags</div>
                  <div class="tag-row">${project.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
                </div>`
              : ''
          }

          ${
            project.url
              ? `<div>
                  <a class="btn btn-sm" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">
                    ${icon('external', 14)} Open reference link
                  </a>
                </div>`
              : ''
          }

          <hr class="divider divider-tight" />

          <div>
            <div class="form-label mb-8">Recent Project Activity</div>
            ${
              related.length === 0
                ? '<p class="text-xs text-muted m-0">No activity events linked to this project yet.</p>'
                : `<div class="stack stack-sm">
                    ${related
                      .map(
                        (a) => `
                          <div class="activity-mini-card">
                            <div class="text-sm font-medium">${escapeHtml(a.title)}</div>
                            <div class="text-xs text-muted mt-2">${escapeHtml(a.actor)} · ${escapeHtml(formatDate(a.timestamp, dateFormat))}</div>
                          </div>
                        `,
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
        <div class="drawer-footer drawer-footer-between">
          <button type="button" class="btn btn-sm btn-danger-outline" data-action="confirm-delete-project" data-id="${escapeHtml(project.id)}">
            ${icon('trash', 14)} Delete
          </button>
          <div class="row-gap">
            <button type="button" class="btn btn-sm" data-action="edit-project" data-id="${escapeHtml(project.id)}">${icon('edit', 14)} Edit</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="close-drawer">Done</button>
          </div>
        </div>
      </aside>
    </div>
  `;
}
