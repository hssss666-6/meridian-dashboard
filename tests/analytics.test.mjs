import test from 'node:test';
import assert from 'node:assert/strict';

import {
  aggregateMetricsByChannel,
  aggregateMetricsByDate,
  computeAlerts,
  computeDeltaPct,
  computeMetricTotals,
  escapeCsvCell,
  escapeHtml,
  filterMetricsByRange,
  filterMetricsPreviousPeriod,
  getDataMode,
  parseCsvMetrics,
  sanitizeUrl,
  summarizeProjects,
  toCsv,
  validateWorkspaceJson,
} from '../src/analytics.js';
import {
  createEmptyWorkspaceState,
  createSampleWorkspaceState,
} from '../src/seed.js';

const SAMPLE_METRICS = [
  { id: '1', date: '2026-12-01', channel: 'Direct', revenue: 1000, cost: 200, activeUsers: 100, conversions: 5 },
  { id: '2', date: '2026-12-01', channel: 'Organic Search', revenue: 500, cost: 100, activeUsers: 50, conversions: 5 },
  { id: '3', date: '2026-12-05', channel: 'Direct', revenue: 800, cost: 400, activeUsers: 80, conversions: 4 },
  { id: '4', date: '2026-12-10', channel: 'Paid Media', revenue: 1200, cost: 900, activeUsers: 200, conversions: 6 },
];

test('computeMetricTotals computes revenue, net, margin, and conversion rate accurately', () => {
  const totals = computeMetricTotals(SAMPLE_METRICS);
  assert.equal(totals.revenue, 3500);
  assert.equal(totals.cost, 1600);
  assert.equal(totals.net, 1900);
  assert.equal(totals.activeUsers, 430);
  assert.equal(totals.conversions, 20);
  assert.ok(Math.abs(totals.marginPct - (1900 / 3500) * 100) < 0.001);
  assert.ok(Math.abs(totals.conversionRatePct - (20 / 430) * 100) < 0.001);
});

test('computeDeltaPct handles zero baseline safely', () => {
  assert.equal(computeDeltaPct(150, 100), 50);
  assert.equal(computeDeltaPct(80, 100), -20);
  assert.equal(computeDeltaPct(100, 0), null);
});

test('filterMetricsByRange and previous period partition cleanly', () => {
  const cur = filterMetricsByRange(SAMPLE_METRICS, '7d', '2026-12-10');
  assert.deepEqual(
    cur.map((m) => m.id),
    ['3', '4'],
  );
  const prev = filterMetricsPreviousPeriod(SAMPLE_METRICS, '7d', '2026-12-10');
  assert.deepEqual(
    prev.map((m) => m.id),
    ['1', '2'],
  );
});

test('aggregateMetricsByDate groups duplicate dates and sorts chronologically', () => {
  const series = aggregateMetricsByDate(SAMPLE_METRICS);
  assert.equal(series.length, 3);
  assert.equal(series[0].date, '2026-12-01');
  assert.equal(series[0].revenue, 1500);
  assert.equal(series[0].cost, 300);
  assert.equal(series[0].net, 1200);
  assert.equal(series[2].date, '2026-12-10');
});

test('aggregateMetricsByChannel sorts descending by revenue with share percentages', () => {
  const channels = aggregateMetricsByChannel(SAMPLE_METRICS);
  assert.equal(channels[0].channel, 'Direct');
  assert.equal(channels[0].revenue, 1800);
  const totalShare = channels.reduce((sum, c) => sum + c.sharePct, 0);
  assert.ok(Math.abs(totalShare - 100) < 0.001);
});

test('escapeCsvCell neutralizes CSV formula injection and quotes commas', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  assert.equal(escapeCsvCell('hello, "world"'), '"hello, ""world"""');
  const csv = toCsv(['a', 'b'], [['=1+1', 'ok']]);
  assert.equal(csv, "a,b\n'=1+1,ok");
});

test('escapeHtml neutralizes XSS characters', () => {
  assert.equal(
    escapeHtml('<script>alert("x")</script>'),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
  );
});

test('sanitizeUrl allows only http/https protocols', () => {
  assert.equal(sanitizeUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(sanitizeUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeUrl('data:text/html,<script>'), undefined);
  assert.equal(sanitizeUrl('not-a-url'), undefined);
});

test('parseCsvMetrics parses valid quoted rows and reports bad rows', () => {
  const csv = [
    'date,channel,revenue,cost,activeUsers,conversions,notes',
    '2026-12-20,Organic Search,2500,500,400,20,"Peak launch, day 1"',
    'bad-date,Direct,100,10,5,1,invalid',
    '2026-12-21,Unknown Channel,-50,10,5,1,negative',
  ].join('\n');

  const res = parseCsvMetrics(csv);
  assert.equal(res.entries.length, 1);
  assert.equal(res.entries[0].channel, 'Organic Search');
  assert.equal(res.entries[0].notes, 'Peak launch, day 1');
  assert.equal(res.entries[0].isSample, false);
  assert.equal(res.errors.length, 2);
});

test('validateWorkspaceJson sanitizes invalid URLs and clamps progress', () => {
  const { state } = validateWorkspaceJson({
    projects: [
      {
        id: 'p1',
        name: 'Test',
        status: 'Active',
        progress: 140,
        budget: 1000,
        spent: 500,
        url: 'javascript:alert(1)',
      },
    ],
    metrics: [
      {
        id: 'm1',
        date: '2026-12-22',
        channel: 'Direct',
        revenue: 900,
        cost: 100,
        activeUsers: 40,
        conversions: 2,
      },
    ],
  });
  assert.ok(state);
  assert.equal(state.projects[0].progress, 100);
  assert.equal(state.projects[0].url, undefined);
  assert.equal(state.metrics.length, 1);
});

test('getDataMode accurately distinguishes sample, empty, mixed, and custom states', () => {
  const sample = createSampleWorkspaceState();
  assert.equal(getDataMode(sample), 'sample');

  const empty = createEmptyWorkspaceState();
  empty.activities = [];
  assert.equal(getDataMode(empty), 'empty');

  const custom = createEmptyWorkspaceState();
  custom.projects = [{ id: 'c1', name: 'Real', status: 'Active', budget: 100, spent: 20, progress: 10, isSample: false }];
  assert.equal(getDataMode(custom), 'custom');
});

test('summarizeProjects and computeAlerts flag at-risk and >=90% utilization projects', () => {
  const projects = [
    { id: '1', name: 'Alpha', status: 'At Risk', progress: 30, budget: 1000, spent: 400 },
    { id: '2', name: 'Beta', status: 'Active', progress: 80, budget: 1000, spent: 950 },
    { id: '3', name: 'Gamma', status: 'Completed', progress: 100, budget: 1000, spent: 980 },
  ];
  const summary = summarizeProjects(projects);
  assert.equal(summary.total, 3);
  assert.equal(summary.atRisk, 1);
  assert.equal(summary.completed, 1);
  assert.equal(summary.totalBudget, 3000);
  assert.equal(summary.totalSpent, 2330);

  const alerts = computeAlerts(projects);
  assert.equal(alerts.length, 2);
  assert.deepEqual(
    alerts.map((a) => a.projectId),
    ['1', '2'],
  );
});
