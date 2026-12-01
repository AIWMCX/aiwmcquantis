/**
 * Routes removed when the product was narrowed to the core on 2026-11-30
 * (founder decision; full log in docs/ARCHIVE-2026-11-30-NARROW-CORE.md) [F4].
 *
 * Every old URL still resolves: App.tsx turns each entry into a client-side
 * <Navigate replace> to the closest page that is kept, so no visitor or old
 * bookmark lands on a dead page. Nothing here is advertised: these paths are
 * not in the sitemap, RouteSEO, seo.routes.mjs or llms.txt.
 *
 * Restore any removed page with:
 *   git checkout archive/pre-narrow-2026-11-30 -- <path listed in the archive doc>
 *
 * Special cases handled in App.tsx, not here:
 *   - /docs (Docs Studio, public) -> admins go to /admin/docs-studio, everyone else to /
 *   - /app for signed-out visitors -> /can-i-afford-to-hire (the general
 *     "test any business idea" wizard is no longer public)
 *   - /admin/qoc -> /admin (nested inside the admin shell)
 */
export interface RemovedRoute {
  /** React Router path pattern that used to render a page. */
  path: string;
  /** Kept page the old URL now redirects to. */
  to: string;
  /** Which removed feature the route belonged to. */
  feature: 'quotegen' | 'invoices' | 'public-api' | 'idea-flow';
}

export const REMOVED_ROUTES: readonly RemovedRoute[] = [
  // QuoteGen (service job quotes)
  { path: '/quote', to: '/', feature: 'quotegen' },
  { path: '/quote/new', to: '/', feature: 'quotegen' },
  { path: '/quote/:id', to: '/', feature: 'quotegen' },
  { path: '/quote/:id/result', to: '/', feature: 'quotegen' },
  // Invoice manager
  { path: '/app/invoices', to: '/', feature: 'invoices' },
  // Public API key management
  { path: '/settings/api-keys', to: '/pricing', feature: 'public-api' },
  // General "test any business idea" funnels (signed-in onboarding into the idea wizard)
  { path: '/app/start', to: '/app', feature: 'idea-flow' },
  { path: '/app/new-decision', to: '/app', feature: 'idea-flow' },
] as const;

/** Where a signed-out visitor to /app goes now that the idea wizard is not public. */
export const SIGNED_OUT_APP_REDIRECT = '/can-i-afford-to-hire';

/** New home of Docs Studio (admin only). */
export const ADMIN_DOCS_STUDIO_PATH = '/admin/docs-studio';
