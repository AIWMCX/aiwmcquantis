// Security regression (2026-11-30): send-lifecycle-email and ai-narrator run
// with verify_jwt = false. Before this fix anyone on the internet could make
// Quantis email any address (sender-reputation abuse) or run the paid LLM.
// They must now accept only backend callers (service-role bearer or cron secret).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isInternalCaller } from '../../supabase/functions/_shared/internal-caller';

const SERVICE = 'sb_secret_test_service_role_key_0123456789';
const CRON = 'cron_secret_test_value_123';
const env = { serviceRoleKey: SERVICE, cronSecret: CRON };
const h = (o: Record<string, string>) => new Headers(o);

describe('isInternalCaller', () => {
  it('accepts the exact service-role bearer', () => {
    expect(isInternalCaller(h({ authorization: `Bearer ${SERVICE}` }), env)).toBe(true);
  });
  it('accepts the exact cron secret header', () => {
    expect(isInternalCaller(h({ 'x-cron-secret': CRON }), env)).toBe(true);
  });
  it('rejects no auth, the anon key, and partial or padded keys', () => {
    expect(isInternalCaller(h({}), env)).toBe(false);
    expect(isInternalCaller(h({ authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.anon.key' }), env)).toBe(false);
    expect(isInternalCaller(h({ authorization: `Bearer ${SERVICE.slice(0, -1)}` }), env)).toBe(false);
    expect(isInternalCaller(h({ authorization: `Bearer x${SERVICE}` }), env)).toBe(false);
    expect(isInternalCaller(h({ authorization: SERVICE }), env)).toBe(false);
    expect(isInternalCaller(h({ 'x-cron-secret': CRON + 'x' }), env)).toBe(false);
  });
  it('fails closed when no secrets are configured', () => {
    const none = { serviceRoleKey: '', cronSecret: '' };
    expect(isInternalCaller(h({ authorization: 'Bearer ' }), none)).toBe(false);
    expect(isInternalCaller(h({ 'x-cron-secret': '' }), none)).toBe(false);
  });
});

describe('exposed functions check the caller before reading the request', () => {
  for (const fn of ['send-lifecycle-email', 'ai-narrator']) {
    it(fn, () => {
      const src = readFileSync(resolve(process.cwd(), `supabase/functions/${fn}/index.ts`), 'utf8');
      const guard = src.indexOf('rejectUnlessInternal(req');
      const body = src.indexOf('await req.json()');
      expect(guard).toBeGreaterThan(0);
      expect(body).toBeGreaterThan(guard);
    });
  }
});
