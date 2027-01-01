import { createEmptyWorkspaceState, createSampleWorkspaceState } from './seed.js';
import {
  loadSidebarCollapsed,
  loadThemePreference,
  loadWorkspaceState,
  saveSidebarCollapsed,
  saveThemePreference,
  saveWorkspaceState,
} from './storage.js';
import { sanitizeUrl } from './analytics.js';

function createId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

class DashboardStore {
  constructor() {
    this.workspace = loadWorkspaceState();
    this.theme = loadThemePreference();
    this.sidebarCollapsed = loadSidebarCollapsed(
      this.workspace.settings.defaultCollapsed,
    );
    this.mobileNavOpen = false;
    this.notificationsOpen = false;
    this.commandPaletteOpen = false;
    this.toasts = [];
    this.listeners = new Set();

    // Active UI filters persisted in session memory for smooth cross-page links
    this.ui = {
      overviewRange: '30d',
      overviewMetric: 'revenue',
      analyticsRange: '30d',
      analyticsMetric: 'revenue',
      analyticsChartType: 'line',
      analyticsChannel: 'all',
      analyticsSearch: '',
      analyticsSortKey: 'date',
      analyticsSortDir: 'desc',
      analyticsPage: 1,
      projectsView: 'table',
      projectsStatus: 'all',
      projectsPriority: 'all',
      projectsSearch: '',
      projectsSortKey: 'updatedAt',
      projectsSortDir: 'desc',
      selectedProjectId: null,
      activityCategory: 'all',
      activitySeverity: 'all',
      activitySearch: '',
      expandedActivityId: null,
    };

    this.applyTheme();
    this.applyDensity();
    this.setupMediaListener();
  }

  setupMediaListener() {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (this.theme === 'system') this.applyTheme();
    };
    if (mq.addEventListener) mq.addEventListener('change', handler);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn();
  }

  applyTheme() {
    if (typeof document === 'undefined') return;
    const prefersDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark =
      this.theme === 'dark' || (this.theme === 'system' && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
  }

  applyDensity() {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.density =
      this.workspace.settings.density || 'comfortable';
  }

  isDarkMode() {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  }

  persistAndEmit() {
    this.workspace.lastUpdatedAt = new Date().toISOString();
    const res = saveWorkspaceState(this.workspace);
    if (!res.ok) {
      this.pushToast('Storage warning', res.error, 'warning');
    }
    this.emit();
  }

  pushToast(title, description = '', tone = 'info') {
    const id = createId('toast');
    this.toasts = [...this.toasts, { id, title, description, tone }].slice(-4);
    this.emit();
    window.setTimeout(() => {
      this.dismissToast(id);
    }, 4200);
  }

  dismissToast(id) {
    const next = this.toasts.filter((t) => t.id !== id);
    if (next.length !== this.toasts.length) {
      this.toasts = next;
      this.emit();
    }
  }

  logActivity({ category, severity = 'info', title, detail, entityRef, metadata }) {
    const event = {
      id: createId('act'),
      timestamp: new Date().toISOString(),
      category,
      severity,
      actor: this.workspace.settings.ownerName || 'Workspace Owner',
      title,
      detail,
      entityRef,
      metadata,
      isSample: false,
    };
    this.workspace.activities = [event, ...this.workspace.activities].slice(0, 500);
  }

  // UI controls
  setUi(patch) {
    Object.assign(this.ui, patch);
    this.emit();
  }

  setTheme(pref) {
    this.theme = pref;
    saveThemePreference(pref);
    this.applyTheme();
    this.emit();
  }

  toggleTheme() {
    this.setTheme(this.isDarkMode() ? 'light' : 'dark');
  }

  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    saveSidebarCollapsed(this.sidebarCollapsed);
    this.emit();
  }

  setMobileNavOpen(open) {
    this.mobileNavOpen = open;
    this.emit();
  }

  setNotificationsOpen(open) {
    this.notificationsOpen = open;
    this.emit();
  }

  setCommandPaletteOpen(open) {
    this.commandPaletteOpen = open;
    this.emit();
  }

  // Project CRUD
  createProject(data) {
    const project = {
      id: createId('prj'),
      name: data.name.trim(),
      owner: data.owner.trim() || this.workspace.settings.ownerName,
      category: data.category || 'Operations',
      status: data.status || 'Planning',
      priority: data.priority || 'Medium',
      progress: Math.min(100, Math.max(0, Math.round(Number(data.progress) || 0))),
      budget: Math.max(0, Number(data.budget) || 0),
      spent: Math.max(0, Number(data.spent) || 0),
      dueDate: data.dueDate || new Date().toISOString().slice(0, 10),
      description: (data.description || '').trim(),
      tags: Array.isArray(data.tags) ? data.tags.slice(0, 6) : [],
      url: sanitizeUrl(data.url),
      updatedAt: new Date().toISOString(),
      isSample: false,
    };
    this.workspace.projects = [project, ...this.workspace.projects];
    this.logActivity({
      category: 'project',
      severity: project.status === 'At Risk' ? 'warning' : 'success',
      title: `Created project "${project.name}"`,
      detail: `Owner: ${project.owner} · Status: ${project.status} · Budget: ${project.budget}`,
      entityRef: project.id,
      metadata: { category: project.category, priority: project.priority },
    });
    this.persistAndEmit();
    this.pushToast('Project created', project.name, 'success');
    return project;
  }

  updateProject(id, patch) {
    const idx = this.workspace.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const prev = this.workspace.projects[idx];
    const next = {
      ...prev,
      ...patch,
      url: patch.url !== undefined ? sanitizeUrl(patch.url) : prev.url,
      progress:
        patch.progress !== undefined
          ? Math.min(100, Math.max(0, Math.round(Number(patch.progress) || 0)))
          : prev.progress,
      budget:
        patch.budget !== undefined
          ? Math.max(0, Number(patch.budget) || 0)
          : prev.budget,
      spent:
        patch.spent !== undefined
          ? Math.max(0, Number(patch.spent) || 0)
          : prev.spent,
      updatedAt: new Date().toISOString(),
      isSample: false,
    };
    this.workspace.projects = [
      ...this.workspace.projects.slice(0, idx),
      next,
      ...this.workspace.projects.slice(idx + 1),
    ];
    this.logActivity({
      category: 'project',
      severity:
        next.status === 'At Risk'
          ? 'warning'
          : next.status === 'Completed'
            ? 'success'
            : 'info',
      title: `Updated "${next.name}"`,
      detail:
        prev.status !== next.status
          ? `Status changed from ${prev.status} to ${next.status} (${next.progress}% complete).`
          : `Progress ${next.progress}% · Spend ${next.spent} / ${next.budget}.`,
      entityRef: next.id,
      metadata: {
        previousStatus: prev.status,
        nextStatus: next.status,
        progress: next.progress,
      },
    });
    this.persistAndEmit();
    this.pushToast('Project updated', next.name, 'success');
    return next;
  }

  deleteProject(id) {
    const target = this.workspace.projects.find((p) => p.id === id);
    if (!target) return;
    this.workspace.projects = this.workspace.projects.filter((p) => p.id !== id);
    if (this.ui.selectedProjectId === id) {
      this.ui.selectedProjectId = null;
    }
    this.logActivity({
      category: 'project',
      severity: 'warning',
      title: `Deleted project "${target.name}"`,
      detail: `Removed from workspace portfolio.`,
      metadata: { deletedId: target.id, status: target.status },
    });
    this.persistAndEmit();
    this.pushToast('Project deleted', target.name, 'info');
  }

  // Metric CRUD
  createMetric(data) {
    const entry = {
      id: createId('met'),
      date: data.date,
      channel: data.channel,
      revenue: Math.max(0, Math.round(Number(data.revenue) || 0)),
      cost: Math.max(0, Math.round(Number(data.cost) || 0)),
      activeUsers: Math.max(0, Math.round(Number(data.activeUsers) || 0)),
      conversions: Math.max(0, Math.round(Number(data.conversions) || 0)),
      notes: data.notes ? String(data.notes).trim().slice(0, 240) : undefined,
      isSample: false,
    };
    this.workspace.metrics = [entry, ...this.workspace.metrics];
    this.logActivity({
      category: 'analytics',
      severity: 'success',
      title: `Logged metric entry (${entry.channel})`,
      detail: `${entry.date} · Revenue ${entry.revenue}, Cost ${entry.cost}, Users ${entry.activeUsers}.`,
      entityRef: entry.id,
      metadata: { date: entry.date, channel: entry.channel },
    });
    this.persistAndEmit();
    this.pushToast('Metric logged', `${entry.date} · ${entry.channel}`, 'success');
    return entry;
  }

  updateMetric(id, patch) {
    const idx = this.workspace.metrics.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    const prev = this.workspace.metrics[idx];
    const next = {
      ...prev,
      ...patch,
      revenue: Math.max(0, Math.round(Number(patch.revenue ?? prev.revenue) || 0)),
      cost: Math.max(0, Math.round(Number(patch.cost ?? prev.cost) || 0)),
      activeUsers: Math.max(
        0,
        Math.round(Number(patch.activeUsers ?? prev.activeUsers) || 0),
      ),
      conversions: Math.max(
        0,
        Math.round(Number(patch.conversions ?? prev.conversions) || 0),
      ),
      notes:
        patch.notes !== undefined
          ? String(patch.notes).trim().slice(0, 240) || undefined
          : prev.notes,
      isSample: false,
    };
    this.workspace.metrics = [
      ...this.workspace.metrics.slice(0, idx),
      next,
      ...this.workspace.metrics.slice(idx + 1),
    ];
    this.logActivity({
      category: 'analytics',
      severity: 'info',
      title: `Updated metric entry (${next.channel})`,
      detail: `${next.date} · Revenue ${next.revenue}, Cost ${next.cost}.`,
      entityRef: next.id,
    });
    this.persistAndEmit();
    this.pushToast('Metric updated', `${next.date} · ${next.channel}`, 'success');
    return next;
  }

  deleteMetric(id) {
    const target = this.workspace.metrics.find((m) => m.id === id);
    if (!target) return;
    this.workspace.metrics = this.workspace.metrics.filter((m) => m.id !== id);
    this.logActivity({
      category: 'analytics',
      severity: 'warning',
      title: `Removed metric entry (${target.channel})`,
      detail: `Deleted snapshot dated ${target.date}.`,
    });
    this.persistAndEmit();
    this.pushToast('Metric deleted', `${target.date} · ${target.channel}`, 'info');
  }

  importMetricEntries(entries, replace = false) {
    this.workspace.metrics = replace
      ? [...entries]
      : [...entries, ...this.workspace.metrics];
    this.logActivity({
      category: 'data',
      severity: 'success',
      title: `Imported ${entries.length} metric rows from CSV`,
      detail: replace
        ? 'Replaced existing metric dataset.'
        : 'Appended imported rows to current metric dataset.',
      metadata: { count: entries.length, mode: replace ? 'replace' : 'append' },
    });
    this.persistAndEmit();
    this.pushToast(
      'CSV import complete',
      `${entries.length} row(s) ${replace ? 'loaded' : 'appended'}.`,
      'success',
    );
  }

  // Activity controls
  addManualActivity({ title, detail, severity, category }) {
    this.logActivity({
      category: category || 'system',
      severity: severity || 'info',
      title: title.trim(),
      detail: (detail || '').trim(),
      metadata: { manual: true },
    });
    this.persistAndEmit();
    this.pushToast('Activity logged', title.trim(), 'success');
  }

  clearActivities() {
    this.workspace.activities = [];
    this.persistAndEmit();
    this.pushToast('Activity log cleared', '', 'info');
  }

  // Settings & Workspace Data controls
  updateSettings(patch) {
    this.workspace.settings = {
      ...this.workspace.settings,
      ...patch,
    };
    this.applyDensity();
    this.logActivity({
      category: 'system',
      severity: 'info',
      title: 'Updated workspace settings',
      detail: `Name: ${this.workspace.settings.workspaceName} · Currency: ${this.workspace.settings.currency} · Density: ${this.workspace.settings.density}.`,
    });
    this.persistAndEmit();
    this.pushToast('Settings saved', 'Preferences updated immediately.', 'success');
  }

  replaceWorkspace(nextState, label = 'Workspace imported') {
    this.workspace = nextState;
    this.ui.selectedProjectId = null;
    this.ui.analyticsPage = 1;
    this.applyDensity();
    this.logActivity({
      category: 'data',
      severity: 'success',
      title: label,
      detail: `Loaded ${nextState.projects.length} project(s) and ${nextState.metrics.length} metric row(s).`,
    });
    this.persistAndEmit();
    this.pushToast(label, 'All charts and tables recalculated.', 'success');
  }

  loadSampleData() {
    const settings = { ...this.workspace.settings };
    const sample = createSampleWorkspaceState();
    sample.settings = settings;
    this.workspace = sample;
    this.ui.selectedProjectId = null;
    this.ui.analyticsChannel = 'all';
    this.ui.analyticsPage = 1;
    this.persistAndEmit();
    this.pushToast(
      'Sample dataset loaded',
      'Records are clearly tagged as local demonstration data.',
      'info',
    );
  }

  clearAllData() {
    this.workspace = createEmptyWorkspaceState(this.workspace.settings);
    this.ui.selectedProjectId = null;
    this.ui.analyticsChannel = 'all';
    this.ui.analyticsPage = 1;
    this.persistAndEmit();
    this.pushToast(
      'Workspace cleared',
      'Ready for your own records or CSV/JSON import.',
      'info',
    );
  }
}

export const store = new DashboardStore();
