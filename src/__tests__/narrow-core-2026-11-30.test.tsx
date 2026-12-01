// Product narrowed to the core on 2026-11-30 (founder decision) [F4].
// Log, save points and restore commands: docs/ARCHIVE-2026-11-30-NARROW-CORE.md.
//
// Guards: every removed URL redirects to a kept page (no dead pages), removed
// pages are not advertised, Docs Studio is admin-only and absent from every
// public or customer nav, Content Studio is frozen, the public API is 410 Gone.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';

const auth = { isAuthenticated: false, isLoading: false };
const admin = { isAdmin: false, isLoading: false };
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ ...auth, user: auth.isAuthenticated ? { email: 'a@example.com' } : null }) }));
vi.mock('@/hooks/useAdmin', () => ({ useAdmin: () => admin }));
vi.mock('@/lib/flags', () => ({ isEnabled: () => true }));

import { REMOVED_ROUTES, SIGNED_OUT_APP_REDIRECT, ADMIN_DOCS_STUDIO_PATH } from '@/config/removed-routes';
import { SignedInAppGate, LegacyDocsRedirect } from '@/components/auth/NarrowCoreRedirects';
import { ADMIN_NAV } from '@/components/admin/AdminLayout';
import { heroDecisionRoute } from '@/lib/hero-routing';

const read = (p: string) => readFileSync(p, 'utf8');
const APP = read('src/App.tsx');

/** Pages that must stay reachable (the KEEP list). */
const KEPT_TARGETS = new Set(['/', '/pricing', '/app', '/can-i-afford-to-hire']);

function Probe({ label }: { label: string }) {
  return <p>{label}</p>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Probe label="page:/" />} />
        <Route path="/pricing" element={<Probe label="page:/pricing" />} />
        <Route path="/can-i-afford-to-hire" element={<Probe label="page:/can-i-afford-to-hire" />} />
        <Route path="/app" element={<SignedInAppGate><Probe label="page:/app" /></SignedInAppGate>} />
        <Route path="/docs" element={<LegacyDocsRedirect />} />
        <Route path={ADMIN_DOCS_STUDIO_PATH} element={<Probe label="page:docs-studio" />} />
        {REMOVED_ROUTES.map((r) => (
          <Route key={r.path} path={r.path} element={<Navigate to={r.to} replace />} />
        ))}
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  auth.isAuthenticated = false;
  auth.isLoading = false;
  admin.isAdmin = false;
  admin.isLoading = false;
});

describe('removed routes redirect to a kept page', () => {
  it('lists QuoteGen, invoices, the API key page and the idea-test funnels', () => {
    const paths = REMOVED_ROUTES.map((r) => r.path);
    for (const p of ['/quote', '/quote/new', '/quote/:id', '/quote/:id/result', '/app/invoices', '/settings/api-keys', '/app/start', '/app/new-decision']) {
      expect(paths, p).toContain(p);
    }
    for (const r of REMOVED_ROUTES) expect(KEPT_TARGETS.has(r.to), `${r.path} -> ${r.to}`).toBe(true);
  });

  it.each([
    ['/quote', 'page:/'],
    ['/quote/new', 'page:/'],
    ['/quote/abc-123', 'page:/'],
    ['/quote/abc-123/result', 'page:/'],
    ['/app/invoices', 'page:/'],
    ['/settings/api-keys', 'page:/pricing'],
  ])('%s lands on %s', (path, page) => {
    renderAt(path);
    expect(screen.getByText(page)).toBeTruthy();
  });

  it('the idea-test funnels send a signed-in user to /app', () => {
    auth.isAuthenticated = true;
    for (const path of ['/app/start', '/app/new-decision']) {
      const { unmount } = renderAt(path);
      expect(screen.getByText('page:/app')).toBeTruthy();
      unmount();
    }
  });

  it('App.tsx builds a <Navigate> for every removed route and no longer imports the removed pages', () => {
    expect(APP).toContain('REMOVED_ROUTES.map((r) => (');
    expect(APP).toContain('<Route key={r.path} path={r.path} element={<Navigate to={r.to} replace />} />');
    for (const page of ['pages/quote/', 'pages/InvoiceManager', 'pages/settings/ApiKeys', 'pages/FirstDecisionExperience', 'pages/NewDecision', 'pages/admin/QocMonitor']) {
      expect(APP, page).not.toContain(page);
    }
    expect(APP).toContain('<Route path="qoc" element={<Navigate to="/admin" replace />} />');
  });

  it('the removed page files are gone (restore from archive/pre-narrow-2026-11-30)', () => {
    for (const f of ['src/pages/quote/QuoteIndex.tsx', 'src/pages/InvoiceManager.tsx', 'src/pages/settings/ApiKeys.tsx', 'src/pages/admin/QocMonitor.tsx', 'src/components/landing/ReportFirstHero.tsx']) {
      expect(existsSync(f), f).toBe(false);
    }
  });
});

describe('the general "test any business idea" flow is not public', () => {
  it('a signed-out visitor to /app goes to the hire calculator', () => {
    expect(SIGNED_OUT_APP_REDIRECT).toBe('/can-i-afford-to-hire');
    renderAt('/app');
    expect(screen.getByText('page:/can-i-afford-to-hire')).toBeTruthy();
  });

  it('a signed-in user keeps /app (login, checkout return and subscriptions land there)', () => {
    auth.isAuthenticated = true;
    renderAt('/app');
    expect(screen.getByText('page:/app')).toBeTruthy();
    expect(APP).toContain('<Route path="/app" element={<SignedInAppGate>');
  });

  it('the homepage hero routes only to the three decision models', () => {
    expect(heroDecisionRoute('Hire a second technician at $5,500/month')).toBe('/demo/hiring-decision?from=hero');
    expect(heroDecisionRoute('Raise prices 10% on my 40 clients')).toBe('/demo/price-change?from=hero');
    expect(heroDecisionRoute('Second location in Denver, CO, $80K build-out')).toBe('/demo/second-location?from=hero');
    expect(heroDecisionRoute('Mobile dog-grooming van in Columbus, OH')).toBeNull();
    const hero = read('src/components/landing/sadewa/SdwHero.tsx');
    expect(hero).not.toContain('submitHeroIdea');
    expect(read('src/pages/Landing.tsx')).not.toContain('ReportFirstHero />');
  });

  it('/app is not advertised: not in the sitemap, the prerender list, seo.routes or llms.txt', () => {
    expect(read('public/sitemap.xml')).not.toContain('aiwmcquantis.com/app<');
    expect(read('public/prerender-urls.txt').split(/\r?\n/)).not.toContain('/app');
    expect(read('scripts/generate-sitemap.ts')).not.toContain("path: '/app'");
    expect(read('scripts/seo.routes.mjs')).not.toMatch(/path: "\/app",/);
    expect(read('public/llms.txt')).not.toContain('](/app)');
  });
});

describe('removed pages are not advertised', () => {
  const SITEMAP = read('public/sitemap.xml');
  const PRERENDER = read('public/prerender-urls.txt');
  const LLMS = read('public/llms.txt');
  it.each(['/docs', '/quote', '/app/invoices', '/settings/api-keys', '/admin/qoc', '/app/new-decision', '/app/start'])('%s is in no sitemap, prerender list or llms.txt', (p) => {
    expect(SITEMAP).not.toContain(`aiwmcquantis.com${p}<`);
    expect(PRERENDER.split(/\r?\n/)).not.toContain(p);
    expect(LLMS).not.toContain(`](${p})`);
  });

  it('pricing copy no longer lists Document Studio, team seats, API access or invoices', () => {
    const pricing = read('src/components/landing/PricingSection.tsx');
    for (const s of ['Document Studio', 'Team Access', "name: 'API access'", "name: 'Team seats'", 'Invoice & Capacity']) {
      expect(pricing, s).not.toContain(s);
    }
  });
});

describe('Docs Studio is admin-only', () => {
  it('lives under the admin shell and in the admin nav', () => {
    expect(APP).toContain('<Route path="docs-studio" element={<DocsStudio />} />');
    expect(ADMIN_NAV.flatMap((g) => g.items).some((i) => i.to === ADMIN_DOCS_STUDIO_PATH)).toBe(true);
  });

  it('is in no public or customer nav', () => {
    const navs = [
      'src/components/layout/AppSidebar.tsx',
      'src/components/layout/MobileNav.tsx',
      'src/components/layout/Footer.tsx',
      'src/components/layout/PublicPageShell.tsx',
      'src/components/landing/RmgHeader.tsx',
      'src/hooks/useKeyboardShortcuts.ts',
    ];
    for (const f of navs) {
      const src = read(f);
      expect(src, f).not.toMatch(/['"`]\/docs(['"`?])/);
      expect(src, f).not.toContain('docs-studio');
    }
    for (const f of ['src/components/analysis/AccuracyTransparentResults.tsx', 'src/components/analysis/ResultsAccordionSections.tsx', 'src/pages/AppDashboard.tsx']) {
      expect(read(f), f).not.toMatch(/['"`]\/docs(['"`?])/);
    }
  });

  it('the old /docs URL sends visitors home and admins to the new page', () => {
    renderAt('/docs');
    expect(screen.getByText('page:/')).toBeTruthy();
  });

  it('an admin following an old /docs link lands on /admin/docs-studio', () => {
    auth.isAuthenticated = true;
    admin.isAdmin = true;
    renderAt('/docs?view=templates');
    expect(screen.getByText('page:docs-studio')).toBeTruthy();
  });
});

describe('QOC is gone from the admin', () => {
  it('has no admin nav item', () => {
    expect(ADMIN_NAV.flatMap((g) => g.items).some((i) => i.to === '/admin/qoc')).toBe(false);
  });
});

describe('Content Studio is frozen', () => {
  const studio = read('src/pages/admin/ContentStudio.tsx');
  it('shows a visible Frozen 2026-11-30 banner and disables generation', () => {
    expect(studio).toContain("export const CONTENT_STUDIO_FROZEN = true;");
    expect(studio).toContain("export const CONTENT_STUDIO_FROZEN_SINCE = '2026-11-30';");
    expect(studio).toContain('data-testid="content-studio-frozen-banner"');
    expect(studio).toContain('disabled={generating || CONTENT_STUDIO_FROZEN}');
    const gen = studio.indexOf('async function generate()');
    const guard = studio.indexOf('if (CONTENT_STUDIO_FROZEN)', gen);
    const invoke = studio.indexOf("supabase.functions.invoke('content-studio-generate'", gen);
    expect(guard).toBeGreaterThan(gen);
    expect(invoke).toBeGreaterThan(guard);
  });

  it('stays admin-only and no cron or scheduled job calls content-studio-generate', () => {
    expect(APP).toContain('<Route path="content-studio" element={<ContentStudio />} />');
    const workflows = ['.github/workflows/production-deploy.yml'];
    for (const w of workflows) expect(read(w)).not.toMatch(/cron[^\n]*content-studio-generate/);
  });
});

describe('the public API is retired (410 Gone)', () => {
  it.each(['api-analyze', 'api-analyze-main'])('%s returns 410 with a JSON message and keeps the health probe', (fn) => {
    const src = read(`supabase/functions/${fn}/index.ts`);
    expect(src).toContain('status: 410');
    expect(src).toContain("code: 'API_RETIRED'");
    expect(src).toContain('maybeHealthResponse(req, FUNCTION_NAME, FUNCTION_VERSION)');
    expect(src).toContain("const FUNCTION_VERSION = '2.0.0-retired';");
    // Serves nobody: no database client, no forwarding, no secrets read.
    expect(src).not.toContain('createClient');
    expect(src).not.toContain('fetch(');
    expect(src).not.toContain('Deno.env.get');
  });
});
