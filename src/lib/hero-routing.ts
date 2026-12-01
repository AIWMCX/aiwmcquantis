import { isHiringDecision, isLocationDecision, isPriceDecision } from '@/lib/location-input';

/**
 * Homepage hero routing since 2026-11-30 (docs/ARCHIVE-2026-11-30-NARROW-CORE.md).
 *
 * The hero used to run a general "test any business idea" analysis for any
 * text. That flow was removed: the hero now sends a decision to one of the
 * three decision models and, for anything else, shows a hint instead of a
 * dead end. Kept free of React so it is unit-testable on its own.
 */
export function heroDecisionRoute(text: string): string | null {
  if (isHiringDecision(text)) return '/demo/hiring-decision?from=hero';
  if (isPriceDecision(text)) return '/demo/price-change?from=hero';
  if (isLocationDecision(text)) return '/demo/second-location?from=hero';
  return null;
}

export const HERO_UNSUPPORTED_HINT =
  'Quantis answers three decisions right now: a hire, a price change or a second location. Tap an example below to start.';
