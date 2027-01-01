# Meridian — Analytics Dashboard

A minimalist, local-first operations and analytics dashboard designed with Swiss-editorial clarity, responsive layouts, Light/Dark mode, and zero runtime package dependencies.

## Features

- **Overview** — Dynamic KPI cards (revenue, net margin, active users, conversion rate, portfolio progress, budget utilization), date-range switcher (`7D`, `30D`, `90D`, `All`), interactive trend chart (`Revenue vs Cost`, `Users`, `Conversion`), project health breakdown, attention table, and recent activity feed.
- **Analytics** — Line/Bar time-series chart toggle, interactive channel contribution cross-filtering, KPI summary strip, searchable/sortable/paginated metric table with full CRUD and CSV export.
- **Activity** — Automatic audit trail recorded on workspace actions (projects, metrics, data imports, settings), category & severity filters, search, expandable JSON metadata panel, manual note logging, export, and clear.
- **Projects** — Full CRUD portfolio manager with **Table** and **Cards** views, status/priority filters, sorting, search, slide-over Detail Drawer with quick status/progress controls, linked project activity, and CSV export.
- **Settings** — Workspace profile (name, actor, currency `USD`/`THB`/`EUR`/`GBP`, date format), Light/Dark/System theme toggle, Comfortable/Compact density, CSV import + template download, JSON workspace backup/restore with schema validation, and sample/clear dataset controls.
- **Global Controls** — Collapsible desktop sidebar, mobile navigation drawer, keyboard-accessible Command Palette (`Ctrl/Cmd + K`), live Alerts popover computed from project status/budget thresholds, and toast feedback.

## Honest Data Policy

Meridian never presents demonstration data as live external telemetry. On first launch, a reproducible 90-day **Sample Dataset** is initialized locally and clearly badged (`Sample Data`) across views. Users can edit, clear to an empty workspace, log real entries, or import CSV/JSON files anytime. All state is stored solely in `localStorage`.

## Tech Stack

- Vanilla ES Modules (`type="module"`) — zero external runtime dependencies
- Custom CSS custom-properties design system (Light & Dark tokens, responsive breakpoints)
- Custom accessible inline SVG charts & icons with viewport-clamped hover tooltips
- Node.js 22 native test runner (`node --test`) and syntax checker
- GitHub Actions CI & GitHub Pages deployment + Vercel static configuration (`vercel.json`)

## Development & Verification

```bash
npm run dev      # Start local server with production CSP headers at http://localhost:4173
npm run check    # Syntax-check all JS/MJS modules
npm run test     # Run unit tests with node --test
npm run build    # Produce production static bundle in dist/
npm run verify   # Run check + test + build
```

## Security

- Strict Content Security Policy (`script-src 'self'`, zero inline scripts or inline event handlers)
- `escapeHtml()` applied to all dynamic template values
- CSV formula-injection neutralization (`=`, `+`, `-`, `@`) on export
- URL protocol sanitization (`http:` / `https:` only) for external project links
- Schema validation and file size caps on CSV/JSON imports
- `vercel.json` includes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`

## Deployment

### GitHub Pages
Configured to serve static files directly from the `main` branch root (`/`) with `.nojekyll` enabled (zero build step required).

### Vercel
Import the repository into Vercel. `vercel.json` is preconfigured with `buildCommand: "npm run verify"`, `outputDirectory: "dist"`, and strict security headers. See `.env.example` for optional public configuration documentation.
