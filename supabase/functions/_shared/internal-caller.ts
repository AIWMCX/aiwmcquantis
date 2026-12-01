/**
 * INTERNAL-CALLER GUARD
 * =====================
 * For Edge Functions that are deployed with verify_jwt = false but must only be
 * called by other Quantis backend code (cron jobs, Stripe webhook, QOC), never
 * by the public internet.
 *
 * Accepted callers:
 *   1. `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`: what
 *      `supabase.functions.invoke` sends from a service-role client, and what
 *      check-lifecycle-emails / qoc-orchestrate send by hand.
 *   2. `x-cron-secret: <CRON_SECRET>`: the pg_cron / scheduler path.
 *
 * Comparison is exact and constant-time (no substring match). Fails closed:
 * if neither secret is configured, every request is rejected.
 */

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  // Length is not secret here (keys have fixed public formats); still compare
  // every byte of the longer input so timing does not reveal the match prefix.
  const len = Math.max(x.length, y.length);
  let diff = x.length ^ y.length;
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export interface InternalCallerEnv {
  serviceRoleKey?: string | null;
  cronSecret?: string | null;
}

export function isInternalCaller(
  headers: Headers,
  env: InternalCallerEnv = {
    serviceRoleKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    cronSecret: Deno.env.get('CRON_SECRET'),
  },
): boolean {
  const service = (env.serviceRoleKey ?? '').trim();
  const cron = (env.cronSecret ?? '').trim();

  const auth = (headers.get('authorization') ?? '').trim();
  if (service.length >= 20 && auth.toLowerCase().startsWith('bearer ')) {
    if (timingSafeEqual(auth.slice(7).trim(), service)) return true;
  }

  const providedCron = (headers.get('x-cron-secret') ?? '').trim();
  if (cron.length >= 10 && providedCron.length > 0 && timingSafeEqual(providedCron, cron)) return true;

  return false;
}

/** Returns a 401 Response for outside callers, or null when the caller is internal. */
export function rejectUnlessInternal(req: Request, corsHeaders: Record<string, string>): Response | null {
  if (isInternalCaller(req.headers)) return null;
  return new Response(JSON.stringify({ error: 'Unauthorized' }), {
    status: 401,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
