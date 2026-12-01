/**
 * Red team 2026-12-01 (F3): a post-login `returnUrl` may only point inside this
 * site. Accepts "/path?query"; rejects "//host", "/\host", absolute URLs and
 * anything undecodable, falling back to `fallback`.
 */
export function safeReturnPath(raw: string | null | undefined, fallback = '/app'): string {
  if (!raw) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  return /^\/(?![/\\])/.test(decoded) ? decoded : fallback;
}
