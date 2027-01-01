import { createSampleWorkspaceState, SCHEMA_VERSION } from './seed.js';
import { validateWorkspaceJson } from './analytics.js';

const STATE_KEY = 'meridian.workspace.v1';
const THEME_KEY = 'meridian.theme';
const SIDEBAR_KEY = 'meridian.sidebarCollapsed';

export function loadWorkspaceState() {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) {
      const seeded = createSampleWorkspaceState();
      saveWorkspaceState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    const { state } = validateWorkspaceJson(parsed);
    if (state) {
      state.version = SCHEMA_VERSION;
      return state;
    }
  } catch {
    // Corrupted storage falls back cleanly to fresh sample dataset.
  }
  return createSampleWorkspaceState();
}

export function saveWorkspaceState(state) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Browser storage quota exceeded. Export and remove older entries.'
          : 'Unable to persist data in browser storage.',
    };
  }
}

export function getStorageStats() {
  try {
    const raw = window.localStorage.getItem(STATE_KEY) || '';
    const bytes = new Blob([raw]).size;
    return {
      available: true,
      bytes,
      kb: (bytes / 1024).toFixed(1),
    };
  } catch {
    return { available: false, bytes: 0, kb: '0.0' };
  }
}

export function loadThemePreference() {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' || val === 'system' ? val : 'system';
  } catch {
    return 'system';
  }
}

export function saveThemePreference(pref) {
  try {
    window.localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Ignore restricted storage errors.
  }
}

export function loadSidebarCollapsed(fallback = false) {
  try {
    const val = window.localStorage.getItem(SIDEBAR_KEY);
    if (val === 'true') return true;
    if (val === 'false') return false;
  } catch {
    // Ignore restricted storage errors.
  }
  return Boolean(fallback);
}

export function saveSidebarCollapsed(collapsed) {
  try {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? 'true' : 'false');
  } catch {
    // Ignore restricted storage errors.
  }
}
