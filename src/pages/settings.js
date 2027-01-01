import { escapeHtml, formatDateTime, getDataMode } from '../analytics.js';
import { dataModeBadge } from '../components.js';
import { icon } from '../icons.js';
import { getStorageStats } from '../storage.js';

export function renderSettingsPage(store) {
  const { workspace, theme } = store;
  const { settings } = workspace;
  const mode = getDataMode(workspace);
  const storage = getStorageStats();

  return `
    <div class="page-header">
      <div>
        <h2 class="page-heading">Settings</h2>
        <p class="page-subtitle">Configure workspace preferences, appearance, local data management, and runtime details.</p>
      </div>
    </div>

    <div class="settings-grid">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Workspace Profile</h3>
            <p class="card-desc">Changes apply immediately across navigation, charts, tables, and audit entries.</p>
          </div>
        </div>
        <form id="settings-profile-form" class="form-grid">
          <div class="form-field">
            <label class="form-label" for="setting-workspace-name">Workspace Name</label>
            <input id="setting-workspace-name" name="workspaceName" class="input" type="text" maxlength="60" value="${escapeHtml(settings.workspaceName)}" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="setting-owner-name">Display Actor Name</label>
            <input id="setting-owner-name" name="ownerName" class="input" type="text" maxlength="60" value="${escapeHtml(settings.ownerName)}" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="setting-currency">Currency</label>
            <select id="setting-currency" name="currency" class="select">
              <option value="USD" ${settings.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
              <option value="THB" ${settings.currency === 'THB' ? 'selected' : ''}>THB (฿)</option>
              <option value="EUR" ${settings.currency === 'EUR' ? 'selected' : ''}>EUR (€)</option>
              <option value="GBP" ${settings.currency === 'GBP' ? 'selected' : ''}>GBP (£)</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="setting-date-format">Date Format</label>
            <select id="setting-date-format" name="dateFormat" class="select">
              <option value="iso" ${settings.dateFormat === 'iso' ? 'selected' : ''}>ISO (YYYY-MM-DD)</option>
              <option value="mdy" ${settings.dateFormat === 'mdy' ? 'selected' : ''}>US (Mon DD, YYYY)</option>
              <option value="dmy" ${settings.dateFormat === 'dmy' ? 'selected' : ''}>International (DD Mon YYYY)</option>
            </select>
          </div>
          <div class="form-field full form-actions-row">
            <button type="submit" class="btn btn-primary">${icon('check', 15)} Save profile</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Appearance & Layout</h3>
            <p class="card-desc">Fine-tune theme polarity and table spacing for comfortable reading.</p>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">Color Theme</div>
            <div class="setting-desc">Follow system preference or pin Light / Dark mode.</div>
          </div>
          <div class="segmented" role="group" aria-label="Color theme">
            <button type="button" class="${theme === 'light' ? 'active' : ''}" data-action="set-theme" data-theme="light">Light</button>
            <button type="button" class="${theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-theme="dark">Dark</button>
            <button type="button" class="${theme === 'system' ? 'active' : ''}" data-action="set-theme" data-theme="system">System</button>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">Interface Density</div>
            <div class="setting-desc">Compact reduces row padding for high-volume data tables.</div>
          </div>
          <div class="segmented" role="group" aria-label="Density">
            <button type="button" class="${settings.density === 'comfortable' ? 'active' : ''}" data-action="set-density" data-density="comfortable">Comfortable</button>
            <button type="button" class="${settings.density === 'compact' ? 'active' : ''}" data-action="set-density" data-density="compact">Compact</button>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-title">Sidebar State</div>
            <div class="setting-desc">Toggle collapsed icon-only navigation on desktop screens.</div>
          </div>
          <button type="button" class="btn btn-sm" data-action="toggle-sidebar">
            ${store.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Data Management</h3>
            <p class="card-desc">All data stays in your browser unless you export it. Sample data is never presented as live external telemetry.</p>
          </div>
          ${dataModeBadge(mode)}
        </div>

        <div class="info-kv mb-16">
          <div class="kv-box">
            <div class="kv-label">Projects</div>
            <div class="kv-value">${workspace.projects.length}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Metric Rows</div>
            <div class="kv-value">${workspace.metrics.length}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Activity Events</div>
            <div class="kv-value">${workspace.activities.length}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Storage Used</div>
            <div class="kv-value">${storage.available ? `${storage.kb} KB` : 'Unavailable'}</div>
          </div>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-title">Import Metrics CSV</div>
            <div class="setting-desc">Required columns: <span class="mono">date, revenue</span>. Optional: <span class="mono">channel, cost, activeUsers, conversions, notes</span>.</div>
          </div>
          <div class="row-gap">
            <label class="btn btn-sm" for="import-csv-input">
              ${icon('upload', 14)} Import CSV
            </label>
            <input id="import-csv-input" type="file" accept=".csv,text/csv" class="sr-only" />
            <button type="button" class="btn btn-sm" data-action="download-csv-template">${icon('download', 14)} Template</button>
          </div>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-title">Workspace Backup (JSON)</div>
            <div class="setting-desc">Export or restore all projects, metrics, activity logs, and settings safely with schema validation.</div>
          </div>
          <div class="row-gap">
            <label class="btn btn-sm" for="import-json-input">
              ${icon('upload', 14)} Restore JSON
            </label>
            <input id="import-json-input" type="file" accept=".json,application/json" class="sr-only" />
            <button type="button" class="btn btn-sm" data-action="export-workspace">${icon('download', 14)} Export JSON</button>
          </div>
        </div>

        <div class="setting-row">
          <div>
            <div class="setting-title">Dataset Controls</div>
            <div class="setting-desc">Reload the clearly labeled sample dataset or wipe the workspace clean for real data entry.</div>
          </div>
          <div class="row-gap">
            <button type="button" class="btn btn-sm" data-action="load-sample">${icon('refresh', 14)} Load sample data</button>
            <button type="button" class="btn btn-sm btn-danger-outline" data-action="confirm-clear-all">${icon('trash', 14)} Clear all data</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Runtime & Security Info</h3>
            <p class="card-desc">Read-only deployment characteristics of this client-side build.</p>
          </div>
        </div>
        <div class="info-kv">
          <div class="kv-box">
            <div class="kv-label">Version</div>
            <div class="kv-value mono">1.0.0</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Persistence Layer</div>
            <div class="kv-value">localStorage (Client-Only)</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">External Telemetry</div>
            <div class="kv-value">Not connected</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Last Modified</div>
            <div class="kv-value text-sm">${escapeHtml(formatDateTime(workspace.lastUpdatedAt))}</div>
          </div>
        </div>
      </section>
    </div>
  `;
}
