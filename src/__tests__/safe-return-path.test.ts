// Red team 2026-12-01 F3: post-login redirect must stay on this site.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { safeReturnPath } from '@/lib/safe-return-path';

describe('safeReturnPath', () => {
  it('keeps same-site paths', () => {
    expect(safeReturnPath('/app')).toBe('/app');
    expect(safeReturnPath(encodeURIComponent('/pricing?plan=plus'))).toBe('/pricing?plan=plus');
  });
  it('rejects other hosts and junk', () => {
    expect(safeReturnPath('//evil.example')).toBe('/app');
    expect(safeReturnPath(encodeURIComponent('//evil.example'))).toBe('/app');
    expect(safeReturnPath('/\\evil.example')).toBe('/app');
    expect(safeReturnPath('https://evil.example')).toBe('/app');
    expect(safeReturnPath('javascript:alert(1)')).toBe('/app');
    expect(safeReturnPath('%E0%A4%A')).toBe('/app');
    expect(safeReturnPath('')).toBe('/app');
    expect(safeReturnPath(null, '/')).toBe('/');
  });
  it('LoginForm uses it', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/auth/LoginForm.tsx'), 'utf8');
    expect(src).toContain('safeReturnPath(returnUrl');
    expect(src).not.toContain('navigate(decodeURIComponent(');
  });
});

describe('create-checkout-session return origin', () => {
  const src = readFileSync(resolve(process.cwd(), 'supabase/functions/create-checkout-session/index.ts'), 'utf8');
  it('builds Stripe return URLs only from the CORS allowlist decision', () => {
    expect(src).not.toMatch(/returnOrigin = origin \|\|/);
    expect(src).toContain('corsHeaders["Access-Control-Allow-Origin"]');
  });
  it('matches preview hosts by suffix, not substring', () => {
    expect(src).not.toMatch(/origin\?\.includes\("\.lovable/);
    expect(src).toMatch(/host\.endsWith\(s\)/);
  });
});
