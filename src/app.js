import {
  aggregateMetricsByChannel,
  computeAlerts,
  downloadTextFile,
  escapeHtml,
  filterMetricsByRange,
  getDataMode,
  parseCsvMetrics,
  sanitizeUrl,
  toCsv,
  validateWorkspaceJson,
} from './analytics.js';
import { bindChartTooltips } from './charts.js';
import {
  dataModeBadge,
  renderCommandPalette,
  renderToasts,
} from './components.js';
import { icon } from './icons.js';
import {
  renderActivityModal,
  renderConfirmModal,
  renderMetricModal,
  renderProjectModal,
} from './modals.js';
import { renderActivityPage } from './pages/activity.js';
import { renderAnalyticsPage } from './pages/analytics.js';
import { renderOverviewPage } from './pages/overview.js';
import { renderProjectDrawer, renderProjectsPage } from './pages/projects.js';
import { renderSettingsPage } from './pages/settings.js';
import { store } from './store.js';

const ROUTES = [
  { path: 'overview', label: 'Overview', icon: 'overview' },
  { path: 'analytics', label: 'Analytics', icon: 'analytics' },
  { path: 'activity', label: 'Activity', icon: 'activity' },
  { path: 'projects', label: 'Projects', icon: 'projects' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
];

let activeModal = null; // { type: 'project'|'metric'|'activity'|'confirm', payload?: any }
let cmdQuery = '';

function getCurrentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  return ROUTES.some((r) => r.path === raw) ? raw : 'overview';
}

function navigate(route) {
  store.setMobileNavOpen(false);
  store.setNotificationsOpen(false);
  const nextHash = `#/${route}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    render();
  }
}

function renderActivePage(route) {
  switch (route) {
    case 'analytics':
      return renderAnalyticsPage(store);
    case 'activity':
      return renderActivityPage(store);
    case 'projects':
      return renderProjectsPage(store);
    case 'settings':
      return renderSettingsPage(store);
    default:
      return renderOverviewPage(store);
  }
}

function renderModal() {
  if (!activeModal) return '';
  if (activeModal.type === 'project') {
    return renderProjectModal(
      activeModal.payload || null,
      store.workspace.settings.ownerName,
    );
  }
  if (activeModal.type === 'metric') {
    return renderMetricModal(activeModal.payload || null);
  }
  if (activeModal.type === 'activity') {
    return renderActivityModal();
  }
  if (activeModal.type === 'confirm') {
    return renderConfirmModal(activeModal.payload);
  }
  return '';
}

function renderShell(route) {
  const { workspace } = store;
  const alerts = computeAlerts(workspace.projects);
  const mode = getDataMode(workspace);
  const isDark = store.isDarkMode();
  const routeInfo = ROUTES.find((r) => r.path === route) || ROUTES[0];

  const shellCls = [
    'app-shell',
    store.sidebarCollapsed ? 'sidebar-collapsed' : '',
    store.mobileNavOpen ? 'mobile-nav-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="${shellCls}">
      <div class="sidebar-backdrop" data-action="close-mobile-nav"></div>
      <aside class="sidebar" aria-label="Primary navigation">
        <div class="sidebar-brand">
          <a href="#/overview" class="brand-link" title="${escapeHtml(workspace.settings.workspaceName)}">
            <span class="brand-mark">${icon('brand', 17)}</span>
            <span class="brand-text">
              <span class="brand-name">${escapeHtml(workspace.settings.workspaceName)}</span>
              <span class="brand-sub">Analytics Workspace</span>
            </span>
          </a>
          <button type="button" class="btn btn-ghost btn-icon btn-sm mobile-menu-btn" data-action="close-mobile-nav" aria-label="Close navigation">
            ${icon('x', 16)}
          </button>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-section-title">Workspace</div>
          ${ROUTES.map((item) => {
            let countHtml = '';
            if (item.path === 'projects') {
              countHtml = `<span class="nav-count">${workspace.projects.length}</span>`;
            } else if (item.path === 'activity') {
              countHtml = `<span class="nav-count">${workspace.activities.length}</span>`;
            }
            return `
              <a href="#/${item.path}" class="nav-item ${route === item.path ? 'active' : ''}" data-action="nav-link" data-route="${item.path}" title="${item.label}" ${route === item.path ? 'aria-current="page"' : ''}>
                ${icon(item.icon, 18)}
                <span class="nav-label">${item.label}</span>
                ${countHtml}
              </a>
            `;
          }).join('')}
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-meta">
            <div class="sidebar-meta-title">
              <span>Data Source</span>
              ${dataModeBadge(mode)}
            </div>
            <div class="sidebar-meta-desc">
              Stored locally in browser. Zero external tracking active.
            </div>
          </div>
          <button type="button" class="collapse-btn" data-action="toggle-sidebar" aria-label="${store.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}">
            ${icon(store.sidebarCollapsed ? 'chevronRight' : 'chevronLeft', 15)}
            <span class="nav-label">${store.sidebarCollapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </div>
      </aside>

      <div class="main-column">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="btn btn-ghost btn-icon mobile-menu-btn" data-action="open-mobile-nav" aria-label="Open navigation menu">
              ${icon('menu', 18)}
            </button>
            <div class="topbar-title-wrap">
              <h1 class="topbar-title">${escapeHtml(routeInfo.label)}</h1>
            </div>
          </div>

          <div class="topbar-right">
            <button type="button" class="cmd-trigger" data-action="open-cmd" aria-label="Open command palette">
              <span class="cmd-trigger-left">
                ${icon('search', 14)}
                <span class="cmd-text">Search or jump...</span>
              </span>
              <span class="kbd">Ctrl K</span>
            </button>

            <div class="popover-wrap">
              <button type="button" class="btn btn-icon" data-action="toggle-notifications" aria-label="Workspace alerts" aria-expanded="${store.notificationsOpen}">
                ${icon('bell', 16)}
                ${alerts.length > 0 ? `<span class="notif-dot">${alerts.length}</span>` : ''}
              </button>
              ${
                store.notificationsOpen
                  ? `<div class="popover" data-stop-prop="true" role="region" aria-label="Active alerts">
                      <div class="popover-head">
                        <span>Alerts (${alerts.length})</span>
                        <button type="button" class="link-btn" data-action="close-notifications">Close</button>
                      </div>
                      <div class="popover-list">
                        ${
                          alerts.length === 0
                            ? `<div class="pad-popover text-sm text-muted">No projects currently flagged At Risk or over 90% budget.</div>`
                            : alerts
                                .map(
                                  (a) => `
                                    <button type="button" class="popover-item" data-action="open-project-detail" data-id="${escapeHtml(a.projectId)}">
                                      <span class="text-sm font-semibold">${escapeHtml(a.title)}</span>
                                      <span class="text-xs ${a.severity === 'danger' ? 'text-danger' : 'text-warning'}">${escapeHtml(a.message)}</span>
                                    </button>
                                  `,
                                )
                                .join('')
                        }
                      </div>
                    </div>`
                  : ''
              }
            </div>

            <button type="button" class="btn btn-icon" data-action="toggle-theme" aria-label="${isDark ? 'Switch to light mode' : 'Switch to dark mode'}" title="${isDark ? 'Light mode' : 'Dark mode'}">
              ${icon(isDark ? 'sun' : 'moon', 16)}
            </button>
          </div>
        </header>

        <main id="main-content" class="main-content" tabindex="-1">
          ${renderActivePage(route)}
        </main>
      </div>
    </div>

    ${renderProjectDrawer(store)}
    ${renderModal()}
    ${renderCommandPalette(store.commandPaletteOpen, cmdQuery)}
    ${renderToasts(store.toasts)}
  `;
}

function captureFocus() {
  const el = document.activeElement;
  if (!el || !(el instanceof HTMLElement)) return null;
  const tag = el.tagName;
  if (tag !== 'INPUT' && tag !== 'TEXTAREA') return null;
  return {
    id: el.id || null,
    action: el.getAttribute('data-action') || null,
    start: el.selectionStart,
    end: el.selectionEnd,
  };
}

function restoreFocus(snap) {
  if (!snap) return;
  let target = null;
  if (snap.id) target = document.getElementById(snap.id);
  else if (snap.action) {
    target = document.querySelector(`[data-action="${snap.action}"]`);
  }
  if (target && typeof target.focus === 'function') {
    target.focus();
    if (
      typeof snap.start === 'number' &&
      typeof target.setSelectionRange === 'function' &&
      target.type !== 'number' &&
      target.type !== 'date'
    ) {
      target.setSelectionRange(snap.start, snap.end ?? snap.start);
    }
  }
}

function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const route = getCurrentRoute();
  const focusSnap = captureFocus();

  document.title = `${store.workspace.settings.workspaceName} — ${route.charAt(0).toUpperCase() + route.slice(1)}`;
  app.innerHTML = renderShell(route);
  bindChartTooltips(app);

  if (store.commandPaletteOpen && focusSnap?.id !== 'cmd-palette-input') {
    const cmdInput = document.getElementById('cmd-palette-input');
    if (cmdInput) cmdInput.focus();
  } else {
    restoreFocus(focusSnap);
  }
}

// Actions helper
function exportWorkspaceJson() {
  const payload = JSON.stringify(store.workspace, null, 2);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(`meridian-workspace-${stamp}.json`, payload, 'application/json');
  store.pushToast('Exported JSON backup', `meridian-workspace-${stamp}.json`, 'success');
}

function exportMetricsCsv() {
  const ranged = filterMetricsByRange(
    store.workspace.metrics,
    store.ui.analyticsRange,
  );
  const ch = store.ui.analyticsChannel;
  const q = (store.ui.analyticsSearch || '').trim().toLowerCase();
  const rows = ranged.filter((m) => {
    if (ch !== 'all' && m.channel !== ch) return false;
    if (q && !`${m.date} ${m.channel} ${m.notes || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const csv = toCsv(
    ['date', 'channel', 'revenue', 'cost', 'net', 'activeUsers', 'conversions', 'notes', 'isSample'],
    rows.map((m) => [
      m.date,
      m.channel,
      m.revenue,
      m.cost,
      m.revenue - m.cost,
      m.activeUsers,
      m.conversions,
      m.notes || '',
      Boolean(m.isSample),
    ]),
  );
  const stamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(`meridian-metrics-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  store.pushToast('Exported metrics CSV', `${rows.length} row(s)`, 'success');
}

function exportProjectsCsv() {
  const csv = toCsv(
    ['name', 'owner', 'category', 'status', 'priority', 'progress', 'budget', 'spent', 'dueDate', 'tags', 'url', 'isSample'],
    store.workspace.projects.map((p) => [
      p.name,
      p.owner,
      p.category,
      p.status,
      p.priority,
      p.progress,
      p.budget,
      p.spent,
      p.dueDate,
      (p.tags || []).join(';'),
      p.url || '',
      Boolean(p.isSample),
    ]),
  );
  const stamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(`meridian-projects-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  store.pushToast('Exported projects CSV', `${store.workspace.projects.length} project(s)`, 'success');
}

function exportActivityJson() {
  const stamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(
    `meridian-activity-${stamp}.json`,
    JSON.stringify(store.workspace.activities, null, 2),
    'application/json',
  );
  store.pushToast('Exported activity log', `${store.workspace.activities.length} event(s)`, 'success');
}

function runCommand(cmd) {
  store.setCommandPaletteOpen(false);
  cmdQuery = '';
  if (cmd.startsWith('nav-')) {
    navigate(cmd.replace('nav-', ''));
  } else if (cmd === 'new-project') {
    activeModal = { type: 'project', payload: null };
    render();
  } else if (cmd === 'new-metric') {
    activeModal = { type: 'metric', payload: null };
    render();
  } else if (cmd === 'new-activity') {
    activeModal = { type: 'activity' };
    render();
  } else if (cmd === 'toggle-theme') {
    store.toggleTheme();
  } else if (cmd === 'export-workspace') {
    exportWorkspaceJson();
  }
}

// Delegated event listeners (strict CSP — zero inline scripts/handlers)
document.addEventListener('click', (ev) => {
  const target = ev.target;
  if (!(target instanceof Element)) return;

  // Close open notifications popover when clicking outside
  if (store.notificationsOpen && !target.closest('.popover-wrap')) {
    store.setNotificationsOpen(false);
  }

  const actionEl = target.closest('[data-action]');
  if (!actionEl) return;

  // Ignore clicks inside modal/drawer content unless the clicked target itself is an explicit close button
  if (
    actionEl.classList.contains('overlay') &&
    target !== actionEl
  ) {
    return;
  }

  const action = actionEl.getAttribute('data-action');
  const id = actionEl.getAttribute('data-id');

  switch (action) {
    case 'nav-link':
      ev.preventDefault();
      navigate(actionEl.getAttribute('data-route'));
      break;
    case 'open-mobile-nav':
      store.setMobileNavOpen(true);
      break;
    case 'close-mobile-nav':
      store.setMobileNavOpen(false);
      break;
    case 'toggle-sidebar':
      store.toggleSidebar();
      break;
    case 'toggle-theme':
      store.toggleTheme();
      break;
    case 'set-theme':
      store.setTheme(actionEl.getAttribute('data-theme'));
      break;
    case 'set-density':
      store.updateSettings({ density: actionEl.getAttribute('data-density') });
      break;
    case 'toggle-notifications':
      store.setNotificationsOpen(!store.notificationsOpen);
      break;
    case 'close-notifications':
      store.setNotificationsOpen(false);
      break;
    case 'open-cmd':
      cmdQuery = '';
      store.setCommandPaletteOpen(true);
      break;
    case 'close-cmd-overlay':
      store.setCommandPaletteOpen(false);
      break;
    case 'cmd-run':
      runCommand(actionEl.getAttribute('data-cmd'));
      break;
    case 'dismiss-toast':
      store.dismissToast(id);
      break;

    // Overview actions
    case 'overview-range':
      store.setUi({ overviewRange: actionEl.getAttribute('data-range') });
      break;
    case 'overview-metric':
      store.setUi({ overviewMetric: actionEl.getAttribute('data-metric') });
      break;
    case 'jump-project-status':
      store.setUi({ projectsStatus: actionEl.getAttribute('data-status') || 'all' });
      navigate('projects');
      break;

    // Analytics actions
    case 'analytics-range':
      store.setUi({
        analyticsRange: actionEl.getAttribute('data-range'),
        analyticsPage: 1,
      });
      break;
    case 'analytics-chart-type':
      store.setUi({ analyticsChartType: actionEl.getAttribute('data-type') });
      break;
    case 'filter-channel': {
      const ch = actionEl.getAttribute('data-channel');
      const next = store.ui.analyticsChannel === ch && ch !== 'all' ? 'all' : ch;
      store.setUi({ analyticsChannel: next, analyticsPage: 1 });
      break;
    }
    case 'analytics-sort': {
      const key = actionEl.getAttribute('data-sort');
      const nextDir =
        store.ui.analyticsSortKey === key && store.ui.analyticsSortDir === 'desc'
          ? 'asc'
          : 'desc';
      store.setUi({ analyticsSortKey: key, analyticsSortDir: nextDir, analyticsPage: 1 });
      break;
    }
    case 'analytics-page':
      store.setUi({ analyticsPage: Number(actionEl.getAttribute('data-page')) || 1 });
      break;
    case 'open-metric-modal':
      activeModal = { type: 'metric', payload: null };
      render();
      break;
    case 'edit-metric': {
      const entry = store.workspace.metrics.find((m) => m.id === id);
      if (entry) {
        activeModal = { type: 'metric', payload: entry };
        render();
      }
      break;
    }
    case 'delete-metric':
      activeModal = {
        type: 'confirm',
        payload: {
          title: 'Delete metric entry?',
          message: 'This row will be removed and all charts will recalculate.',
          confirmLabel: 'Delete',
          onConfirm: () => store.deleteMetric(id),
        },
      };
      render();
      break;
    case 'export-metrics-csv':
      exportMetricsCsv();
      break;

    // Projects actions
    case 'projects-view':
      store.setUi({ projectsView: actionEl.getAttribute('data-view') });
      break;
    case 'projects-sort': {
      const key = actionEl.getAttribute('data-sort');
      const nextDir =
        store.ui.projectsSortKey === key && store.ui.projectsSortDir === 'desc'
          ? 'asc'
          : 'desc';
      store.setUi({ projectsSortKey: key, projectsSortDir: nextDir });
      break;
    }
    case 'open-project-modal':
      activeModal = { type: 'project', payload: null };
      render();
      break;
    case 'edit-project': {
      const p = store.workspace.projects.find((item) => item.id === id);
      if (p) {
        activeModal = { type: 'project', payload: p };
        render();
      }
      break;
    }
    case 'open-project-detail':
      store.setNotificationsOpen(false);
      store.setUi({ selectedProjectId: id });
      break;
    case 'close-drawer':
      store.setUi({ selectedProjectId: null });
      break;
    case 'confirm-delete-project': {
      const target = store.workspace.projects.find((p) => p.id === id);
      activeModal = {
        type: 'confirm',
        payload: {
          title: 'Delete project?',
          message: `Remove "${target?.name || 'this project'}" from your portfolio?`,
          confirmLabel: 'Delete project',
          onConfirm: () => store.deleteProject(id),
        },
      };
      render();
      break;
    }
    case 'export-projects-csv':
      exportProjectsCsv();
      break;

    // Activity actions
    case 'activity-category':
      store.setUi({ activityCategory: actionEl.getAttribute('data-category') });
      break;
    case 'toggle-activity-meta':
      store.setUi({
        expandedActivityId: store.ui.expandedActivityId === id ? null : id,
      });
      break;
    case 'open-activity-modal':
      activeModal = { type: 'activity' };
      render();
      break;
    case 'export-activity-json':
      exportActivityJson();
      break;
    case 'confirm-clear-activity':
      activeModal = {
        type: 'confirm',
        payload: {
          title: 'Clear activity log?',
          message: 'All recorded audit events will be permanently removed from this browser.',
          confirmLabel: 'Clear log',
          onConfirm: () => store.clearActivities(),
        },
      };
      render();
      break;

    // Settings / Data actions
    case 'export-workspace':
      exportWorkspaceJson();
      break;
    case 'download-csv-template': {
      const channels = aggregateMetricsByChannel(store.workspace.metrics);
      const sampleCh = channels[0]?.channel || 'Direct';
      const today = new Date().toISOString().slice(0, 10);
      const template = toCsv(
        ['date', 'channel', 'revenue', 'cost', 'activeUsers', 'conversions', 'notes'],
        [[today, sampleCh, 1250, 320, 210, 11, 'Example row']],
      );
      downloadTextFile('meridian-metrics-template.csv', template, 'text/csv;charset=utf-8');
      store.pushToast('Downloaded CSV template', 'meridian-metrics-template.csv', 'info');
      break;
    }
    case 'load-sample':
      activeModal = {
        type: 'confirm',
        payload: {
          title: 'Load sample dataset?',
          message:
            'This replaces current projects, metrics, and activity with the clearly-labeled local demonstration dataset.',
          confirmLabel: 'Load sample',
          danger: false,
          onConfirm: () => store.loadSampleData(),
        },
      };
      render();
      break;
    case 'confirm-clear-all':
      activeModal = {
        type: 'confirm',
        payload: {
          title: 'Clear entire workspace?',
          message:
            'All projects, metrics, and activity events will be removed so you can start with an empty workspace. Consider exporting a JSON backup first.',
          confirmLabel: 'Clear all data',
          onConfirm: () => store.clearAllData(),
        },
      };
      render();
      break;

    // Modals
    case 'close-modal':
      activeModal = null;
      render();
      break;
    case 'confirm-modal-accept': {
      const fn = activeModal?.payload?.onConfirm;
      activeModal = null;
      if (typeof fn === 'function') fn();
      render();
      break;
    }
    default:
      break;
  }
});

document.addEventListener('input', (ev) => {
  const target = ev.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id === 'cmd-palette-input') {
    cmdQuery = target.value;
    render();
    return;
  }
  const action = target.getAttribute('data-action');
  if (action === 'analytics-search') {
    store.setUi({ analyticsSearch: target.value, analyticsPage: 1 });
  } else if (action === 'projects-search') {
    store.setUi({ projectsSearch: target.value });
  } else if (action === 'activity-search') {
    store.setUi({ activitySearch: target.value });
  }
});

document.addEventListener('change', async (ev) => {
  const target = ev.target;
  if (!(target instanceof HTMLElement)) return;

  // CSV / JSON file imports
  if (target.id === 'import-csv-input' && target instanceof HTMLInputElement) {
    const file = target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      store.pushToast('File too large', 'Please import CSV files under 2 MB.', 'error');
      target.value = '';
      return;
    }
    const text = await file.text();
    const { entries, errors } = parseCsvMetrics(text);
    if (entries.length === 0) {
      store.pushToast('CSV import failed', errors[0] || 'No valid rows found.', 'error');
    } else {
      store.importMetricEntries(entries, false);
      if (errors.length > 0) {
        store.pushToast('Imported with warnings', `${errors.length} row(s) skipped.`, 'warning');
      }
    }
    target.value = '';
    return;
  }

  if (target.id === 'import-json-input' && target instanceof HTMLInputElement) {
    const file = target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      store.pushToast('File too large', 'Please import JSON backups under 5 MB.', 'error');
      target.value = '';
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      const { state, error } = validateWorkspaceJson(parsed);
      if (!state) {
        store.pushToast('Invalid backup', error || 'Schema check failed.', 'error');
      } else {
        store.replaceWorkspace(state, `Restored backup (${file.name})`);
      }
    } catch {
      store.pushToast('Invalid JSON file', 'Could not parse the selected file.', 'error');
    }
    target.value = '';
    return;
  }

  const action = target.getAttribute('data-action');
  if (action === 'analytics-metric' && target instanceof HTMLSelectElement) {
    store.setUi({ analyticsMetric: target.value });
  } else if (action === 'analytics-channel-select' && target instanceof HTMLSelectElement) {
    store.setUi({ analyticsChannel: target.value, analyticsPage: 1 });
  } else if (action === 'projects-status' && target instanceof HTMLSelectElement) {
    store.setUi({ projectsStatus: target.value });
  } else if (action === 'projects-priority' && target instanceof HTMLSelectElement) {
    store.setUi({ projectsPriority: target.value });
  } else if (action === 'activity-severity' && target instanceof HTMLSelectElement) {
    store.setUi({ activitySeverity: target.value });
  } else if (action === 'drawer-update-status' && target instanceof HTMLSelectElement) {
    store.updateProject(target.getAttribute('data-id'), { status: target.value });
  } else if (action === 'drawer-update-progress' && target instanceof HTMLInputElement) {
    const nextProgress = Number(target.value);
    const id = target.getAttribute('data-id');
    const patch = { progress: nextProgress };
    if (nextProgress === 100) patch.status = 'Completed';
    store.updateProject(id, patch);
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target;
  if (!(form instanceof HTMLFormElement)) return;

  if (form.id === 'project-modal-form') {
    ev.preventDefault();
    const fd = new FormData(form);
    const rawUrl = String(fd.get('url') || '').trim();
    if (rawUrl && !sanitizeUrl(rawUrl)) {
      const errEl = document.getElementById('modal-form-error');
      if (errEl) errEl.textContent = 'Reference URL must start with http:// or https://';
      return;
    }
    const payload = {
      name: String(fd.get('name') || ''),
      owner: String(fd.get('owner') || ''),
      category: String(fd.get('category') || 'Operations'),
      status: String(fd.get('status') || 'Planning'),
      priority: String(fd.get('priority') || 'Medium'),
      budget: Number(fd.get('budget') || 0),
      spent: Number(fd.get('spent') || 0),
      progress: Number(fd.get('progress') || 0),
      dueDate: String(fd.get('dueDate') || ''),
      description: String(fd.get('description') || ''),
      tags: String(fd.get('tags') || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      url: rawUrl || undefined,
    };
    const editId = form.getAttribute('data-edit-id');
    activeModal = null;
    if (editId) store.updateProject(editId, payload);
    else store.createProject(payload);
    render();
  } else if (form.id === 'metric-modal-form') {
    ev.preventDefault();
    const fd = new FormData(form);
    const payload = {
      date: String(fd.get('date') || ''),
      channel: String(fd.get('channel') || 'Direct'),
      revenue: Number(fd.get('revenue') || 0),
      cost: Number(fd.get('cost') || 0),
      activeUsers: Number(fd.get('activeUsers') || 0),
      conversions: Number(fd.get('conversions') || 0),
      notes: String(fd.get('notes') || ''),
    };
    const editId = form.getAttribute('data-edit-id');
    activeModal = null;
    if (editId) store.updateMetric(editId, payload);
    else store.createMetric(payload);
    render();
  } else if (form.id === 'activity-modal-form') {
    ev.preventDefault();
    const fd = new FormData(form);
    activeModal = null;
    store.addManualActivity({
      title: String(fd.get('title') || ''),
      category: String(fd.get('category') || 'system'),
      severity: String(fd.get('severity') || 'info'),
      detail: String(fd.get('detail') || ''),
    });
    render();
  } else if (form.id === 'settings-profile-form') {
    ev.preventDefault();
    const fd = new FormData(form);
    store.updateSettings({
      workspaceName: String(fd.get('workspaceName') || '').trim() || 'Meridian',
      ownerName: String(fd.get('ownerName') || '').trim() || 'Workspace Owner',
      currency: String(fd.get('currency') || 'USD'),
      dateFormat: String(fd.get('dateFormat') || 'iso'),
    });
  }
});

// Keyboard shortcuts (Ctrl/Cmd+K, Escape, Enter on project cards)
document.addEventListener('keydown', (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
    ev.preventDefault();
    cmdQuery = '';
    store.setCommandPaletteOpen(!store.commandPaletteOpen);
    return;
  }
  if (ev.key === 'Escape') {
    if (store.commandPaletteOpen) {
      store.setCommandPaletteOpen(false);
    } else if (activeModal) {
      activeModal = null;
      render();
    } else if (store.ui.selectedProjectId) {
      store.setUi({ selectedProjectId: null });
    } else if (store.notificationsOpen) {
      store.setNotificationsOpen(false);
    } else if (store.mobileNavOpen) {
      store.setMobileNavOpen(false);
    }
    return;
  }
  if (
    ev.key === 'Enter' &&
    document.activeElement?.matches('.project-card[data-action="open-project-detail"]')
  ) {
    ev.preventDefault();
    store.setUi({ selectedProjectId: document.activeElement.getAttribute('data-id') });
  }
  if (
    ev.key === 'Enter' &&
    store.commandPaletteOpen &&
    document.activeElement?.id === 'cmd-palette-input'
  ) {
    const first = document.querySelector('#cmd-palette-list .cmd-item');
    if (first) {
      ev.preventDefault();
      runCommand(first.getAttribute('data-cmd'));
    }
  }
});

window.addEventListener('hashchange', render);
store.subscribe(render);

if (!window.location.hash) {
  window.location.replace('#/overview');
}
render();
