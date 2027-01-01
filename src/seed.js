export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = {
  workspaceName: 'Meridian',
  ownerName: 'Workspace Owner',
  currency: 'USD',
  dateFormat: 'iso',
  density: 'comfortable',
  defaultCollapsed: false,
};

function daysAgoIso(days, hourOffset = 10) {
  const date = new Date();
  date.setUTCHours(hourOffset, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

function daysFromNowDate(days) {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Deterministic pseudo-random helper so the sample dataset is reproducible.
function seededNoise(index) {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createSampleProjects() {
  return [
    {
      id: 'prj-sample-1',
      name: 'Core API Latency Reduction',
      owner: 'Narin S.',
      category: 'Infrastructure',
      status: 'Active',
      priority: 'High',
      progress: 72,
      budget: 24000,
      spent: 16200,
      dueDate: daysFromNowDate(18),
      description:
        'Move hot read queries behind regional caching and remove redundant payload serialization on primary endpoints.',
      tags: ['api', 'performance'],
      url: 'https://example.com/specs/api-latency',
      updatedAt: daysAgoIso(1, 9),
      isSample: true,
    },
    {
      id: 'prj-sample-2',
      name: 'Self-Serve Onboarding Flow',
      owner: 'Elena K.',
      category: 'Product',
      status: 'Active',
      priority: 'High',
      progress: 84,
      budget: 18500,
      spent: 14100,
      dueDate: daysFromNowDate(9),
      description:
        'Streamline first-run workspace setup from six steps to three with guided CSV import and clear empty states.',
      tags: ['growth', 'ux'],
      updatedAt: daysAgoIso(0, 14),
      isSample: true,
    },
    {
      id: 'prj-sample-3',
      name: 'Warehouse Cost Governance',
      owner: 'Daniel R.',
      category: 'Data',
      status: 'At Risk',
      priority: 'High',
      progress: 41,
      budget: 15000,
      spent: 14150,
      dueDate: daysFromNowDate(12),
      description:
        'Partition historical event tables and introduce automated query spend alerts before quarter close.',
      tags: ['finops', 'sql'],
      updatedAt: daysAgoIso(2, 16),
      isSample: true,
    },
    {
      id: 'prj-sample-4',
      name: 'Billing Ledger Reconciliation',
      owner: 'Pimchanok T.',
      category: 'Finance',
      status: 'Completed',
      priority: 'Medium',
      progress: 100,
      budget: 22000,
      spent: 19840,
      dueDate: daysFromNowDate(-6),
      description:
        'Automated daily matching between invoice exports and settled payouts with variance flagging.',
      tags: ['billing', 'automation'],
      updatedAt: daysAgoIso(6, 11),
      isSample: true,
    },
    {
      id: 'prj-sample-5',
      name: 'Customer Help Center Taxonomy',
      owner: 'Marcus L.',
      category: 'Support',
      status: 'Planning',
      priority: 'Low',
      progress: 18,
      budget: 8000,
      spent: 1200,
      dueDate: daysFromNowDate(34),
      description:
        'Reorganize troubleshooting documentation by workflow stage and audit outdated reference guides.',
      tags: ['docs', 'support'],
      updatedAt: daysAgoIso(4, 15),
      isSample: true,
    },
    {
      id: 'prj-sample-6',
      name: 'SOC 2 Evidence Automation',
      owner: 'Hannah W.',
      category: 'Security',
      status: 'At Risk',
      priority: 'High',
      progress: 56,
      budget: 30000,
      spent: 27400,
      dueDate: daysFromNowDate(14),
      description:
        'Consolidate quarterly access reviews, dependency audits, and incident drills into repeatable checklists.',
      tags: ['security', 'compliance'],
      updatedAt: daysAgoIso(1, 17),
      isSample: true,
    },
    {
      id: 'prj-sample-7',
      name: 'Mobile Web Accessibility Pass',
      owner: 'Kaito M.',
      category: 'Product',
      status: 'Active',
      priority: 'Medium',
      progress: 63,
      budget: 12000,
      spent: 6900,
      dueDate: daysFromNowDate(21),
      description:
        'Resolve contrast ratios, keyboard focus traps, and screen reader landmarks across core data views.',
      tags: ['a11y', 'frontend'],
      updatedAt: daysAgoIso(3, 8),
      isSample: true,
    },
    {
      id: 'prj-sample-8',
      name: 'Legacy Webhook Deprecation',
      owner: 'Narin S.',
      category: 'Infrastructure',
      status: 'Paused',
      priority: 'Low',
      progress: 29,
      budget: 9500,
      spent: 3100,
      dueDate: daysFromNowDate(52),
      description:
        'Migrate remaining partner integrations from unsigned payloads to HMAC-verified webhook deliveries.',
      tags: ['webhooks', 'migration'],
      updatedAt: daysAgoIso(8, 13),
      isSample: true,
    },
  ];
}

const CHANNEL_WEIGHTS = [
  {
    channel: 'Organic Search',
    revBase: 1420,
    costRatio: 0.24,
    userBase: 320,
    convRate: 0.048,
  },
  {
    channel: 'Direct',
    revBase: 1180,
    costRatio: 0.16,
    userBase: 245,
    convRate: 0.056,
  },
  {
    channel: 'Product Referral',
    revBase: 890,
    costRatio: 0.19,
    userBase: 165,
    convRate: 0.062,
  },
  {
    channel: 'Partner',
    revBase: 760,
    costRatio: 0.34,
    userBase: 112,
    convRate: 0.041,
  },
  {
    channel: 'Paid Media',
    revBase: 950,
    costRatio: 0.62,
    userBase: 270,
    convRate: 0.029,
  },
];

export function createSampleMetrics() {
  const entries = [];
  let counter = 1;
  for (let d = 89; d >= 0; d -= 1) {
    const date = daysFromNowDate(-d);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const weekendFactor = weekday === 0 || weekday === 6 ? 0.78 : 1.05;
    const trendFactor = 0.88 + ((89 - d) / 89) * 0.28;
    const rowsToday = d < 14 ? 2 : 1;

    for (let r = 0; r < rowsToday; r += 1) {
      const ch = CHANNEL_WEIGHTS[(d + r * 2) % CHANNEL_WEIGHTS.length];
      const n1 = 0.84 + seededNoise(counter) * 0.34;
      const n2 = 0.88 + seededNoise(counter + 77) * 0.24;
      const revenue = Math.round(ch.revBase * trendFactor * weekendFactor * n1);
      const cost = Math.round(revenue * ch.costRatio * n2);
      const activeUsers = Math.max(
        25,
        Math.round(ch.userBase * trendFactor * weekendFactor * n1),
      );
      const conversions = Math.max(
        2,
        Math.round(activeUsers * ch.convRate * n2),
      );

      entries.push({
        id: `met-sample-${counter}`,
        date,
        channel: ch.channel,
        revenue,
        cost,
        activeUsers,
        conversions,
        notes:
          d === 0 ? 'Sample snapshot (local demonstration data)' : undefined,
        isSample: true,
      });
      counter += 1;
    }
  }
  return entries;
}

export function createSampleActivities() {
  return [
    {
      id: 'act-sample-1',
      timestamp: daysAgoIso(0, 14),
      category: 'project',
      severity: 'info',
      actor: 'Elena K.',
      title: 'Updated progress on Self-Serve Onboarding Flow',
      detail: 'Sample event: milestone progress moved from 76% to 84%.',
      entityRef: 'prj-sample-2',
      metadata: { previousProgress: 76, nextProgress: 84, source: 'sample' },
      isSample: true,
    },
    {
      id: 'act-sample-2',
      timestamp: daysAgoIso(1, 17),
      category: 'project',
      severity: 'warning',
      actor: 'Hannah W.',
      title: 'Budget threshold crossed on SOC 2 Evidence Automation',
      detail: 'Sample event: spend reached 91.3% of allocated budget.',
      entityRef: 'prj-sample-6',
      metadata: { budgetUtilizationPct: 91.3, source: 'sample' },
      isSample: true,
    },
    {
      id: 'act-sample-3',
      timestamp: daysAgoIso(1, 9),
      category: 'analytics',
      severity: 'info',
      actor: 'Workspace Preview',
      title: 'Initialized 90-day local sample dataset',
      detail:
        'Demonstration metrics were loaded locally in this browser. Clear or replace them anytime in Settings.',
      metadata: { rows: 104, storage: 'localStorage', source: 'sample' },
      isSample: true,
    },
    {
      id: 'act-sample-4',
      timestamp: daysAgoIso(2, 16),
      category: 'project',
      severity: 'warning',
      actor: 'Daniel R.',
      title: 'Flagged Warehouse Cost Governance as At Risk',
      detail: 'Sample event: query spend exceeded monthly forecast.',
      entityRef: 'prj-sample-3',
      metadata: { status: 'At Risk', source: 'sample' },
      isSample: true,
    },
    {
      id: 'act-sample-5',
      timestamp: daysAgoIso(6, 11),
      category: 'project',
      severity: 'success',
      actor: 'Pimchanok T.',
      title: 'Completed Billing Ledger Reconciliation',
      detail: 'Sample event: final delivery accepted under budget.',
      entityRef: 'prj-sample-4',
      metadata: { budgetVariance: -2160, source: 'sample' },
      isSample: true,
    },
    {
      id: 'act-sample-6',
      timestamp: daysAgoIso(8, 13),
      category: 'system',
      severity: 'info',
      actor: 'Workspace',
      title: 'Local-first storage enabled',
      detail:
        'No remote backend is connected; changes are persisted only in your browser.',
      metadata: { backend: 'none', storage: 'localStorage' },
      isSample: true,
    },
  ];
}

export function createSampleWorkspaceState() {
  return {
    version: SCHEMA_VERSION,
    hasSeededOnce: true,
    projects: createSampleProjects(),
    metrics: createSampleMetrics(),
    activities: createSampleActivities(),
    settings: { ...DEFAULT_SETTINGS },
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function createEmptyWorkspaceState(existingSettings) {
  return {
    version: SCHEMA_VERSION,
    hasSeededOnce: true,
    projects: [],
    metrics: [],
    activities: [
      {
        id: `act-${Date.now()}`,
        timestamp: new Date().toISOString(),
        category: 'data',
        severity: 'info',
        actor: existingSettings?.ownerName || DEFAULT_SETTINGS.ownerName,
        title: 'Workspace cleared to empty state',
        detail:
          'All sample and local records were removed. Add real records or import CSV/JSON to begin tracking.',
      },
    ],
    settings: existingSettings
      ? { ...existingSettings }
      : { ...DEFAULT_SETTINGS },
    lastUpdatedAt: new Date().toISOString(),
  };
}
