export const ALLOWED_CHANNELS = [
  'Direct',
  'Organic Search',
  'Partner',
  'Product Referral',
  'Paid Media',
];

export const PROJECT_STATUSES = [
  'Active',
  'At Risk',
  'Planning',
  'Completed',
  'Paused',
];

export const PROJECT_PRIORITIES = ['High', 'Medium', 'Low'];

export const PROJECT_CATEGORIES = [
  'Product',
  'Infrastructure',
  'Data',
  'Security',
  'Finance',
  'Support',
  'Operations',
];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getDataMode(state) {
  const records = [
    ...(state.projects || []),
    ...(state.metrics || []),
    ...(state.activities || []),
  ];
  if (records.length === 0) return 'empty';
  const sampleCount = records.filter((item) => Boolean(item.isSample)).length;
  if (sampleCount === 0) return 'custom';
  if (sampleCount === records.length) return 'sample';
  return 'mixed';
}

export function formatCurrency(amount, currency = 'USD', compact = false) {
  const localeMap = {
    USD: 'en-US',
    THB: 'th-TH',
    EUR: 'de-DE',
    GBP: 'en-GB',
  };
  const safeCurrency = localeMap[currency] ? currency : 'USD';
  return new Intl.NumberFormat(localeMap[safeCurrency], {
    style: 'currency',
    currency: safeCurrency,
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(value, compact = false) {
  return new Intl.NumberFormat('en-US', {
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatPercent(value, decimals = 1) {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
}

export function formatDate(isoOrDate, preference = 'iso') {
  if (!isoOrDate) return '—';
  const d =
    isoOrDate.length === 10
      ? new Date(`${isoOrDate}T12:00:00Z`)
      : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  if (preference === 'iso') return d.toISOString().slice(0, 10);
  const locale = preference === 'dmy' ? 'en-GB' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(d);
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || '');
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatRelativeTime(iso, nowMs = Date.now()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMin = Math.floor((nowMs - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return d.toISOString().slice(0, 10);
}

export function sanitizeUrl(raw) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function rangeToDays(range) {
  if (range === '7d') return 7;
  if (range === '30d') return 30;
  if (range === '90d') return 90;
  return null;
}

export function filterMetricsByRange(metrics, range, anchorDateStr) {
  const days = rangeToDays(range);
  if (days === null || metrics.length === 0) return [...metrics];
  const anchor = anchorDateStr
    ? new Date(`${anchorDateStr}T23:59:59Z`).getTime()
    : Date.now();
  const cutoff = anchor - (days - 1) * 86400000;
  return metrics.filter((m) => {
    const t = new Date(`${m.date}T12:00:00Z`).getTime();
    return Number.isFinite(t) && t >= cutoff && t <= anchor;
  });
}

export function filterMetricsPreviousPeriod(metrics, range, anchorDateStr) {
  const days = rangeToDays(range);
  if (days === null || metrics.length === 0) return [];
  const anchor = anchorDateStr
    ? new Date(`${anchorDateStr}T23:59:59Z`).getTime()
    : Date.now();
  const currentStart = anchor - (days - 1) * 86400000;
  const prevEnd = currentStart - 1;
  const prevStart = currentStart - days * 86400000;
  return metrics.filter((m) => {
    const t = new Date(`${m.date}T12:00:00Z`).getTime();
    return Number.isFinite(t) && t >= prevStart && t <= prevEnd;
  });
}

export function computeMetricTotals(metrics) {
  let revenue = 0;
  let cost = 0;
  let activeUsers = 0;
  let conversions = 0;
  for (const m of metrics) {
    revenue += Number(m.revenue) || 0;
    cost += Number(m.cost) || 0;
    activeUsers += Number(m.activeUsers) || 0;
    conversions += Number(m.conversions) || 0;
  }
  const net = revenue - cost;
  const marginPct = revenue > 0 ? (net / revenue) * 100 : 0;
  const conversionRatePct =
    activeUsers > 0 ? (conversions / activeUsers) * 100 : 0;
  return {
    revenue,
    cost,
    net,
    marginPct,
    activeUsers,
    conversions,
    conversionRatePct,
    count: metrics.length,
  };
}

export function computeDeltaPct(current, previous) {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function aggregateMetricsByDate(metrics) {
  const map = new Map();
  for (const m of metrics) {
    const prev = map.get(m.date);
    if (prev) {
      prev.revenue += Number(m.revenue) || 0;
      prev.cost += Number(m.cost) || 0;
      prev.activeUsers += Number(m.activeUsers) || 0;
      prev.conversions += Number(m.conversions) || 0;
    } else {
      map.set(m.date, {
        revenue: Number(m.revenue) || 0,
        cost: Number(m.cost) || 0,
        activeUsers: Number(m.activeUsers) || 0,
        conversions: Number(m.conversions) || 0,
      });
    }
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, agg]) => ({
      date,
      label: date.slice(5),
      revenue: agg.revenue,
      cost: agg.cost,
      net: agg.revenue - agg.cost,
      activeUsers: agg.activeUsers,
      conversions: agg.conversions,
      conversionRatePct:
        agg.activeUsers > 0
          ? Number(((agg.conversions / agg.activeUsers) * 100).toFixed(2))
          : 0,
    }));
}

export function aggregateMetricsByChannel(metrics) {
  const map = new Map();
  let totalRevenue = 0;
  for (const m of metrics) {
    const rev = Number(m.revenue) || 0;
    totalRevenue += rev;
    const prev = map.get(m.channel);
    if (prev) {
      prev.revenue += rev;
      prev.cost += Number(m.cost) || 0;
      prev.activeUsers += Number(m.activeUsers) || 0;
      prev.conversions += Number(m.conversions) || 0;
    } else {
      map.set(m.channel, {
        revenue: rev,
        cost: Number(m.cost) || 0,
        activeUsers: Number(m.activeUsers) || 0,
        conversions: Number(m.conversions) || 0,
      });
    }
  }
  return Array.from(map.entries())
    .map(([channel, agg]) => ({
      channel,
      revenue: agg.revenue,
      cost: agg.cost,
      net: agg.revenue - agg.cost,
      activeUsers: agg.activeUsers,
      conversions: agg.conversions,
      conversionRatePct:
        agg.activeUsers > 0 ? (agg.conversions / agg.activeUsers) * 100 : 0,
      sharePct: totalRevenue > 0 ? (agg.revenue / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function summarizeProjects(projects) {
  const summary = {
    total: projects.length,
    active: 0,
    atRisk: 0,
    planning: 0,
    completed: 0,
    paused: 0,
    avgProgress: 0,
    totalBudget: 0,
    totalSpent: 0,
    utilizationPct: 0,
  };
  let progressSum = 0;
  for (const p of projects) {
    if (p.status === 'Active') summary.active += 1;
    else if (p.status === 'At Risk') summary.atRisk += 1;
    else if (p.status === 'Planning') summary.planning += 1;
    else if (p.status === 'Completed') summary.completed += 1;
    else if (p.status === 'Paused') summary.paused += 1;
    progressSum += Number(p.progress) || 0;
    summary.totalBudget += Number(p.budget) || 0;
    summary.totalSpent += Number(p.spent) || 0;
  }
  summary.avgProgress = projects.length > 0 ? progressSum / projects.length : 0;
  summary.utilizationPct =
    summary.totalBudget > 0
      ? (summary.totalSpent / summary.totalBudget) * 100
      : 0;
  return summary;
}

export function computeAlerts(projects) {
  const alerts = [];
  for (const p of projects) {
    const util = p.budget > 0 ? (p.spent / p.budget) * 100 : 0;
    if (p.status === 'At Risk') {
      alerts.push({
        id: `alert-risk-${p.id}`,
        projectId: p.id,
        severity: 'warning',
        title: p.name,
        message: `Marked At Risk · ${p.progress}% complete`,
      });
    } else if (util >= 90 && p.status !== 'Completed') {
      alerts.push({
        id: `alert-budget-${p.id}`,
        projectId: p.id,
        severity: util >= 100 ? 'danger' : 'warning',
        title: p.name,
        message: `Budget utilization at ${util.toFixed(1)}%`,
      });
    }
  }
  return alerts;
}

// Neutralize CSV formula injection (=, +, -, @, tab, CR)
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\n');
}

export function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsvMetrics(csvText) {
  const errors = [];
  const entries = [];
  const lines = String(csvText || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      entries,
      errors: ['CSV must include a header row and at least one data row.'],
    };
  }

  const splitRow = (line) => {
    const out = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"' && inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const idx = (names) => headers.findIndex((h) => names.includes(h));

  const dateIdx = idx(['date']);
  const channelIdx = idx(['channel', 'source']);
  const revIdx = idx(['revenue', 'income']);
  const costIdx = idx(['cost', 'spend', 'expense']);
  const usersIdx = idx(['activeusers', 'active_users', 'users']);
  const convIdx = idx(['conversions', 'conversion']);
  const notesIdx = idx(['notes', 'note']);

  if (dateIdx === -1 || revIdx === -1) {
    return {
      entries,
      errors: [
        'Missing required columns: date, revenue (optional: channel, cost, activeUsers, conversions, notes).',
      ],
    };
  }

  const maxRows = 2000;
  const limit = Math.min(lines.length, maxRows + 1);
  if (lines.length > maxRows + 1) {
    errors.push(`Import capped at ${maxRows} rows.`);
  }

  for (let i = 1; i < limit; i += 1) {
    const cols = splitRow(lines[i]);
    const date = (cols[dateIdx] || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errors.push(`Row ${i + 1}: invalid date "${date}" (expected YYYY-MM-DD).`);
      continue;
    }
    const revenue = Number(cols[revIdx]);
    const cost = costIdx >= 0 && cols[costIdx] !== '' ? Number(cols[costIdx]) : 0;
    const activeUsers =
      usersIdx >= 0 && cols[usersIdx] !== '' ? Number(cols[usersIdx]) : 0;
    const conversions =
      convIdx >= 0 && cols[convIdx] !== '' ? Number(cols[convIdx]) : 0;

    if (
      !Number.isFinite(revenue) ||
      revenue < 0 ||
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isFinite(activeUsers) ||
      activeUsers < 0 ||
      !Number.isFinite(conversions) ||
      conversions < 0
    ) {
      errors.push(`Row ${i + 1}: numeric values must be non-negative.`);
      continue;
    }

    const rawChannel = channelIdx >= 0 ? cols[channelIdx] || 'Direct' : 'Direct';
    const matchedChannel =
      ALLOWED_CHANNELS.find(
        (c) => c.toLowerCase() === rawChannel.toLowerCase(),
      ) || 'Direct';

    entries.push({
      id: `met-imp-${Date.now()}-${i}`,
      date,
      channel: matchedChannel,
      revenue: Math.round(revenue),
      cost: Math.round(cost),
      activeUsers: Math.round(activeUsers),
      conversions: Math.round(conversions),
      notes:
        notesIdx >= 0 && cols[notesIdx]
          ? cols[notesIdx].slice(0, 240)
          : undefined,
      isSample: false,
    });
  }

  return { entries, errors };
}

export function validateWorkspaceJson(raw) {
  if (!raw || typeof raw !== 'object') {
    return { state: null, error: 'JSON root must be an object.' };
  }
  if (!Array.isArray(raw.projects) || !Array.isArray(raw.metrics)) {
    return {
      state: null,
      error: 'Expected JSON containing "projects" and "metrics" arrays.',
    };
  }

  const projects = raw.projects
    .filter(
      (p) =>
        p &&
        typeof p === 'object' &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        PROJECT_STATUSES.includes(p.status),
    )
    .map((p) => ({
      id: p.id.slice(0, 80),
      name: p.name.trim().slice(0, 120),
      owner: typeof p.owner === 'string' ? p.owner.trim().slice(0, 80) : 'Unassigned',
      category:
        typeof p.category === 'string' && p.category.trim()
          ? p.category.trim().slice(0, 40)
          : 'Operations',
      status: p.status,
      priority: PROJECT_PRIORITIES.includes(p.priority) ? p.priority : 'Medium',
      progress: Math.min(100, Math.max(0, Math.round(Number(p.progress) || 0))),
      budget: Math.max(0, Number(p.budget) || 0),
      spent: Math.max(0, Number(p.spent) || 0),
      dueDate:
        typeof p.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.dueDate)
          ? p.dueDate
          : new Date().toISOString().slice(0, 10),
      description:
        typeof p.description === 'string' ? p.description.slice(0, 800) : '',
      tags: Array.isArray(p.tags)
        ? p.tags.filter((t) => typeof t === 'string').slice(0, 6)
        : [],
      url: sanitizeUrl(p.url),
      updatedAt:
        typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
      isSample: Boolean(p.isSample),
    }));

  const metrics = raw.metrics
    .filter(
      (m) =>
        m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        typeof m.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(m.date) &&
        Number.isFinite(Number(m.revenue)) &&
        Number(m.revenue) >= 0,
    )
    .map((m) => ({
      id: m.id.slice(0, 80),
      date: m.date,
      channel: ALLOWED_CHANNELS.includes(m.channel) ? m.channel : 'Direct',
      revenue: Math.round(Math.max(0, Number(m.revenue) || 0)),
      cost: Math.round(Math.max(0, Number(m.cost) || 0)),
      activeUsers: Math.round(Math.max(0, Number(m.activeUsers) || 0)),
      conversions: Math.round(Math.max(0, Number(m.conversions) || 0)),
      notes: typeof m.notes === 'string' ? m.notes.slice(0, 240) : undefined,
      isSample: Boolean(m.isSample),
    }));

  const activities = Array.isArray(raw.activities)
    ? raw.activities
        .filter(
          (a) =>
            a &&
            typeof a === 'object' &&
            typeof a.id === 'string' &&
            typeof a.timestamp === 'string' &&
            typeof a.title === 'string',
        )
        .slice(0, 500)
        .map((a) => ({
          id: a.id.slice(0, 80),
          timestamp: a.timestamp,
          category: ['project', 'analytics', 'data', 'system'].includes(a.category)
            ? a.category
            : 'system',
          severity: ['info', 'success', 'warning', 'error'].includes(a.severity)
            ? a.severity
            : 'info',
          actor: typeof a.actor === 'string' ? a.actor.slice(0, 80) : 'User',
          title: a.title.slice(0, 140),
          detail: typeof a.detail === 'string' ? a.detail.slice(0, 400) : '',
          entityRef: typeof a.entityRef === 'string' ? a.entityRef : undefined,
          metadata:
            a.metadata && typeof a.metadata === 'object' ? a.metadata : undefined,
          isSample: Boolean(a.isSample),
        }))
    : [];

  const sr =
    raw.settings && typeof raw.settings === 'object' ? raw.settings : {};

  return {
    state: {
      version: 1,
      hasSeededOnce: true,
      projects,
      metrics,
      activities,
      settings: {
        workspaceName:
          typeof sr.workspaceName === 'string' && sr.workspaceName.trim()
            ? sr.workspaceName.trim().slice(0, 60)
            : 'Meridian',
        ownerName:
          typeof sr.ownerName === 'string' && sr.ownerName.trim()
            ? sr.ownerName.trim().slice(0, 60)
            : 'Workspace Owner',
        currency: ['USD', 'THB', 'EUR', 'GBP'].includes(sr.currency)
          ? sr.currency
          : 'USD',
        dateFormat: ['iso', 'mdy', 'dmy'].includes(sr.dateFormat)
          ? sr.dateFormat
          : 'iso',
        density: sr.density === 'compact' ? 'compact' : 'comfortable',
        defaultCollapsed: Boolean(sr.defaultCollapsed),
      },
      lastUpdatedAt: new Date().toISOString(),
    },
  };
}
