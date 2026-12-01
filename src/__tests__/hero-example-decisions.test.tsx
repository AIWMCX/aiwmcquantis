import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// The motion primitives (animejs) are not under test here; plain stand-ins keep
// this test independent of the animation library.
vi.mock('@/components/sadewa/primitives', () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  const Text = ({ text, as: Tag = 'p', id }: { text: string; as?: keyof JSX.IntrinsicElements; id?: string }) => <Tag id={id}>{text}</Tag>;
  return {
    CharReveal: Text,
    WordStagger: Text,
    Img3D: () => null,
    InView: Pass,
    Marquee: Pass,
    RollingNumber: ({ value }: { value: number }) => <span>{value}</span>,
    SegmentRule: () => null,
    SplitButton: ({ children, onClick }: { children?: React.ReactNode; onClick?: () => void }) => <button type="button" onClick={onClick}>{children}</button>,
    usePrefersReducedMotion: () => true,
  };
});

import { EXAMPLE_DECISIONS, SdwHero } from '@/components/landing/sadewa/SdwHero';
import { heroDecisionRoute } from '@/lib/hero-routing';

// Since 2026-11-30 the hero routes only to the three decision models
// (docs/ARCHIVE-2026-11-30-NARROW-CORE.md), so there is one example for each.
function renderHero() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<SdwHero onWatchFilm={() => {}} />} />
        <Route path="/demo/hiring-decision" element={<p>hiring model</p>} />
        <Route path="/demo/price-change" element={<p>price model</p>} />
        <Route path="/demo/second-location" element={<p>location model</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('hero example decisions', () => {
  it('one example for each decision model, each long enough to run', () => {
    expect(EXAMPLE_DECISIONS).toHaveLength(3);
    for (const ex of EXAMPLE_DECISIONS) expect(ex.trim().length).toBeGreaterThanOrEqual(10);
    expect(EXAMPLE_DECISIONS.map(heroDecisionRoute)).toEqual([
      '/demo/hiring-decision?from=hero',
      '/demo/price-change?from=hero',
      '/demo/second-location?from=hero',
    ]);
  });

  it('one tap on the location example opens the second-location model', () => {
    renderHero();
    fireEvent.click(screen.getByRole('button', { name: EXAMPLE_DECISIONS[2] }));
    expect(screen.getByText('location model')).toBeTruthy();
  });

  it('a hiring decision goes to the hiring model', () => {
    renderHero();
    fireEvent.change(screen.getByLabelText('What are you deciding?'), { target: { value: 'Hire a 2nd technician at $5,500/mo' } });
    fireEvent.click(screen.getByRole('button', { name: /Test it free/ }));
    expect(screen.getByText('hiring model')).toBeTruthy();
  });

  it('a general business idea gets a hint instead of an analysis', () => {
    renderHero();
    fireEvent.change(screen.getByLabelText('What are you deciding?'), { target: { value: 'Mobile dog-grooming van in Columbus, OH' } });
    fireEvent.click(screen.getByRole('button', { name: /Test it free/ }));
    expect(screen.getByRole('alert').textContent).toContain('a hire, a price change or a second location');
  });
});
