import {
  ALLOWED_CHANNELS,
  PROJECT_CATEGORIES,
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  escapeHtml,
} from './analytics.js';
import { icon } from './icons.js';

export function renderProjectModal(editingProject = null, defaultOwner = '') {
  const isEdit = Boolean(editingProject);
  const p = editingProject || {
    name: '',
    owner: defaultOwner,
    category: 'Product',
    status: 'Planning',
    priority: 'Medium',
    progress: 0,
    budget: 10000,
    spent: 0,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    description: '',
    tags: [],
    url: '',
  };

  return `
    <div class="overlay" data-action="close-modal" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Edit project' : 'New project'}">
      <div class="modal" data-stop-prop="true">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">${isEdit ? 'Edit Project' : 'New Project'}</h3>
            <p class="card-desc">Track scope, status, owner, budget, and delivery date.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-modal" aria-label="Close modal">${icon('x', 16)}</button>
        </div>
        <form id="project-modal-form" data-edit-id="${escapeHtml(editingProject?.id || '')}">
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-field full">
                <label class="form-label" for="pm-name">Project Name *</label>
                <input id="pm-name" name="name" class="input" type="text" required maxlength="120" value="${escapeHtml(p.name)}" placeholder="e.g. Q1 Checkout Latency Pass" />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-owner">Owner *</label>
                <input id="pm-owner" name="owner" class="input" type="text" required maxlength="80" value="${escapeHtml(p.owner)}" />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-category">Category</label>
                <select id="pm-category" name="category" class="select">
                  ${PROJECT_CATEGORIES.map(
                    (c) => `<option value="${escapeHtml(c)}" ${p.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`,
                  ).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-status">Status</label>
                <select id="pm-status" name="status" class="select">
                  ${PROJECT_STATUSES.map(
                    (s) => `<option value="${escapeHtml(s)}" ${p.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`,
                  ).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-priority">Priority</label>
                <select id="pm-priority" name="priority" class="select">
                  ${PROJECT_PRIORITIES.map(
                    (pr) => `<option value="${escapeHtml(pr)}" ${p.priority === pr ? 'selected' : ''}>${escapeHtml(pr)}</option>`,
                  ).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-budget">Budget</label>
                <input id="pm-budget" name="budget" class="input tabular" type="number" min="0" step="100" value="${p.budget}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-spent">Spent</label>
                <input id="pm-spent" name="spent" class="input tabular" type="number" min="0" step="100" value="${p.spent}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-progress">Progress (0–100%)</label>
                <input id="pm-progress" name="progress" class="input tabular" type="number" min="0" max="100" value="${p.progress}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-due">Due Date</label>
                <input id="pm-due" name="dueDate" class="input tabular" type="date" value="${escapeHtml(p.dueDate)}" required />
              </div>
              <div class="form-field full">
                <label class="form-label" for="pm-desc">Description</label>
                <textarea id="pm-desc" name="description" class="textarea" maxlength="800" placeholder="Key objectives, scope, or risks...">${escapeHtml(p.description || '')}</textarea>
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-tags">Tags (comma-separated)</label>
                <input id="pm-tags" name="tags" class="input" type="text" value="${escapeHtml((p.tags || []).join(', '))}" placeholder="api, q1, ux" />
              </div>
              <div class="form-field">
                <label class="form-label" for="pm-url">Reference URL (optional)</label>
                <input id="pm-url" name="url" class="input" type="url" value="${escapeHtml(p.url || '')}" placeholder="https://..." />
              </div>
            </div>
            <div id="modal-form-error" class="form-error mt-10"></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save changes' : 'Create project'}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderMetricModal(editingMetric = null) {
  const isEdit = Boolean(editingMetric);
  const m = editingMetric || {
    date: new Date().toISOString().slice(0, 10),
    channel: 'Direct',
    revenue: 0,
    cost: 0,
    activeUsers: 0,
    conversions: 0,
    notes: '',
  };

  return `
    <div class="overlay" data-action="close-modal" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Edit metric entry' : 'Log metric entry'}">
      <div class="modal" data-stop-prop="true">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">${isEdit ? 'Edit Metric Entry' : 'Log Metric Entry'}</h3>
            <p class="card-desc">Entries are saved locally and immediately update KPIs and charts.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-modal" aria-label="Close modal">${icon('x', 16)}</button>
        </div>
        <form id="metric-modal-form" data-edit-id="${escapeHtml(editingMetric?.id || '')}">
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-field">
                <label class="form-label" for="mm-date">Date *</label>
                <input id="mm-date" name="date" class="input tabular" type="date" value="${escapeHtml(m.date)}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="mm-channel">Channel *</label>
                <select id="mm-channel" name="channel" class="select">
                  ${ALLOWED_CHANNELS.map(
                    (c) => `<option value="${escapeHtml(c)}" ${m.channel === c ? 'selected' : ''}>${escapeHtml(c)}</option>`,
                  ).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="mm-revenue">Revenue *</label>
                <input id="mm-revenue" name="revenue" class="input tabular" type="number" min="0" step="1" value="${m.revenue}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="mm-cost">Cost</label>
                <input id="mm-cost" name="cost" class="input tabular" type="number" min="0" step="1" value="${m.cost}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="mm-users">Active Users</label>
                <input id="mm-users" name="activeUsers" class="input tabular" type="number" min="0" step="1" value="${m.activeUsers}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="mm-conv">Conversions</label>
                <input id="mm-conv" name="conversions" class="input tabular" type="number" min="0" step="1" value="${m.conversions}" required />
              </div>
              <div class="form-field full">
                <label class="form-label" for="mm-notes">Notes (optional)</label>
                <input id="mm-notes" name="notes" class="input" type="text" maxlength="240" value="${escapeHtml(m.notes || '')}" placeholder="Campaign context or data source reference" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save entry' : 'Add entry'}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderActivityModal() {
  return `
    <div class="overlay" data-action="close-modal" role="dialog" aria-modal="true" aria-label="Add activity note">
      <div class="modal modal-sm" data-stop-prop="true">
        <div class="modal-header">
          <div>
            <h3 class="modal-title">Add Activity Note</h3>
            <p class="card-desc">Record an operational update, decision, or incident in the audit log.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-modal" aria-label="Close modal">${icon('x', 16)}</button>
        </div>
        <form id="activity-modal-form">
          <div class="modal-body stack">
            <div class="form-field">
              <label class="form-label" for="am-title">Summary *</label>
              <input id="am-title" name="title" class="input" type="text" required maxlength="140" placeholder="e.g. Verified Q4 billing export" />
            </div>
            <div class="form-grid">
              <div class="form-field">
                <label class="form-label" for="am-category">Category</label>
                <select id="am-category" name="category" class="select">
                  <option value="system">System</option>
                  <option value="project">Project</option>
                  <option value="analytics">Analytics</option>
                  <option value="data">Data</option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="am-severity">Severity</label>
                <select id="am-severity" name="severity" class="select">
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="error">Error</option>
                </select>
              </div>
            </div>
            <div class="form-field">
              <label class="form-label" for="am-detail">Details</label>
              <textarea id="am-detail" name="detail" class="textarea" maxlength="400" placeholder="Additional context..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">Record event</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderConfirmModal({ title, message, confirmLabel = 'Confirm', danger = true }) {
  return `
    <div class="overlay" data-action="close-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal modal-sm" data-stop-prop="true">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-modal" aria-label="Close modal">${icon('x', 16)}</button>
        </div>
        <div class="modal-body">
          <p class="text-sm text-secondary m-0">${escapeHtml(message)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" data-action="close-modal">Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm-modal-accept">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>
  `;
}
