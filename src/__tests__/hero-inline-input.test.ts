// The homepage hero keeps its one-line decision input. Since 2026-11-30 it no
// longer hands free text to a general idea analysis (ReportFirstHero was
// removed, docs/ARCHIVE-2026-11-30-NARROW-CORE.md): it routes each decision to
// the hire, price-change or second-location model, and shows a hint otherwise.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { HERO_UNSUPPORTED_HINT, heroDecisionRoute } from '@/lib/hero-routing';
import { isLocationDecision } from '@/lib/location-input';

describe('hero inline decision input', () => {
  it('the hero renders the input and routes through heroDecisionRoute', () => {
    const hero = readFileSync('src/components/landing/sadewa/SdwHero.tsx', 'utf8');
    expect(hero).toContain('id="sdw-hero-idea"');
    expect(hero).toContain('const to = heroDecisionRoute(text);');
    expect(hero).toContain('setHint(HERO_UNSUPPORTED_HINT);');
    expect(hero).not.toContain('submitHeroIdea');
    expect(existsSync('src/components/landing/ReportFirstHero.tsx')).toBe(false);
  });

  it('a hire, a price change and a second location each open their model', () => {
    expect(heroDecisionRoute('Hire a 2nd technician at $5,500/mo')).toBe('/demo/hiring-decision?from=hero');
    expect(heroDecisionRoute('Should we raise our rates by 10%')).toBe('/demo/price-change?from=hero');
    expect(heroDecisionRoute('Open a second coffee shop in Denver, CO')).toBe('/demo/second-location?from=hero');
    expect(heroDecisionRoute('Expand to Austin, TX next spring')).toBe('/demo/second-location?from=hero');
  });

  it('anything else gets a hint, never a general idea analysis', () => {
    expect(heroDecisionRoute('A subscription box for dog treats')).toBeNull();
    expect(HERO_UNSUPPORTED_HINT).toContain('a hire, a price change or a second location');
  });

  it('location detection does not fire on ordinary sentences', () => {
    expect(isLocationDecision('New bakery idea')).toBe(false);
    expect(isLocationDecision('Another store in Phoenix, AZ')).toBe(true);
  });
});
