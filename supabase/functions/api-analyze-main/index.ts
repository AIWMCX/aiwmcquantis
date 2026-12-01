/**
 * api-analyze-main: RETIRED 2026-11-30 (product narrowed to the core) [F4]
 *
 * This was the public API entry point (POST with a Pro API key, per-key daily
 * and hourly caps, forwarded to analyze-business). The public API was removed
 * from the product by the founder's decision on 2026-11-30
 * (docs/ARCHIVE-2026-11-30-NARROW-CORE.md). Every request except the deploy
 * health probe now gets 410 Gone with a short JSON message.
 *
 * The api_keys and api_request_logs tables are left untouched. The full
 * implementation is kept in git history. Restore with:
 *   git checkout archive/pre-narrow-2026-11-30 -- supabase/functions/api-analyze-main/index.ts
 */

import { corsHeadersFor } from '../_shared/cors.ts';
import { maybeHealthResponse } from '../_shared/health.ts';

const FUNCTION_NAME = 'api-analyze-main';
const FUNCTION_VERSION = '2.0.0-retired';

export const GONE_BODY = {
  error: 'Gone',
  code: 'API_RETIRED',
  message: 'The Quantis public API was retired on 2026-11-30. Use the app at https://www.aiwmcquantis.com instead.',
} as const;

Deno.serve((req: Request) => {
  const health = maybeHealthResponse(req, FUNCTION_NAME, FUNCTION_VERSION);
  if (health) return health;
  const corsHeaders = corsHeadersFor(req);
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  return new Response(JSON.stringify(GONE_BODY), {
    status: 410,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
