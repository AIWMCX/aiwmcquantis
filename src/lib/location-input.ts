/**
 * Location and intent helpers for the free-run inputs.
 *
 * Found live 2026-10-25: the location box was pre-filled with "Global", so a
 * visitor typing "Columbus, OH" sent "GlobalColumbus, OH" and lost city
 * calibration; the one-line hero sent no location at all; and a hiring
 * decision ("Hire a 2nd technician…") was analysed as a new B2B SaaS company.
 */

export const DEFAULT_LOCATION = 'Global';

/** Trim, drop a "Global" glued to the front by the old pre-filled field, default when empty. */
export function normalizeLocation(raw: string | null | undefined): string {
  let v = (raw ?? '').trim();
  if (/^global(?=[A-Za-z])/i.test(v) && v.length > 6) v = v.slice(6).trim();
  return v.length >= 2 ? v : DEFAULT_LOCATION;
}

/** The value to show in the location box: empty instead of the internal default. */
export function locationInputValue(location: string): string {
  return location === DEFAULT_LOCATION ? '' : location;
}

/** "… in Columbus, OH …" → "Columbus, OH". Only US-style "City, ST" is trusted. */
export function extractLocationFromText(text: string): string | null {
  const m = /\b(?:in|at|near|for)\s+((?:[A-Z][A-Za-z.'-]*\s?){1,4},\s?[A-Z]{2})\b/.exec(text);
  return m ? m[1].replace(/\s+,/, ',').trim() : null;
}

/** A hire is a decision about an existing business, not a new business idea. */
export function isHiringDecision(text: string): boolean {
  return /^\s*(should (i|we) )?(hire|hiring|add|bring on|onboard)\b[^.]{0,40}\b(employee|technician|tech|staff|person|people|hire|salesperson|sales rep|rep|assistant|manager|engineer|developer|worker|crew|groomer|stylist|barista|driver)s?\b/i.test(text);
}

/**
 * Homepage hero routing: "second coffee shop in Denver", "open another location",
 * "expand to Austin". Added 2026-11-30 when the general idea analysis left the
 * homepage: the hero now routes only to the three decision models.
 */
export function isLocationDecision(text: string): boolean {
  return /\b(second|another|new|2nd|third|3rd|additional)\s+(location|shop|store|site|branch|office|restaurant|clinic|studio|outlet|cafe|coffee shop|salon|gym|warehouse)s?\b|\bexpand(ing)?\s+(to|into)\b/i.test(text);
}

/** Homepage hero routing: "should I raise my prices", "increase our rates by 10%"… */
export function isPriceDecision(text: string): boolean {
  return /^\s*(should (i|we) )?(raise|increase|lift|hike|cut|lower|drop|reduce|change)\b[^.]{0,40}\b(price|prices|pricing|rate|rates|fee|fees)\b/i.test(text);
}
