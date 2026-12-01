import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import LoadingFallback from '@/components/layout/LoadingFallback';
import { ADMIN_DOCS_STUDIO_PATH, SIGNED_OUT_APP_REDIRECT } from '@/config/removed-routes';

/**
 * /app since 2026-11-30 (docs/ARCHIVE-2026-11-30-NARROW-CORE.md).
 *
 * The general "test any business idea" wizard is no longer public: a
 * signed-out visitor is sent to the hire calculator. Signed-in users keep
 * /app because login lands there, checkout returns there
 * (/app?checkout=success) and Plus/Pro subscriptions are delivered there.
 */
export function SignedInAppGate({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoadingFallback />;
  if (!isAuthenticated) return <Navigate to={SIGNED_OUT_APP_REDIRECT} replace />;
  return <>{children}</>;
}

/**
 * Old public Docs Studio URL (/docs). Docs Studio is admin-only now: admins
 * are taken to its new home with the query string kept, everyone else goes
 * to the home page.
 */
export function LegacyDocsRedirect() {
  const location = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useAdmin();
  if (authLoading || (isAuthenticated && adminLoading)) return <LoadingFallback />;
  if (isAuthenticated && isAdmin) {
    return <Navigate to={{ pathname: ADMIN_DOCS_STUDIO_PATH, search: location.search }} replace />;
  }
  return <Navigate to="/" replace />;
}
