import { describe, expect, it } from 'vitest';

import {
  GUIDED_WATER_HERO_SECTION_KEYS,
  isGuidedWaterHeroSection,
} from './guided-water-hero-sections';

describe('isGuidedWaterHeroSection', () => {
  it.each(['home-hero', 'about-hero', 'contact-hero', 'solutions-hero'])(
    'returns true for %s',
    (sectionKey) => {
      expect(isGuidedWaterHeroSection(sectionKey)).toBe(true);
    },
  );

  it("returns false for a section that is not one of WATER's four Hero sections", () => {
    expect(isGuidedWaterHeroSection('about-core-value')).toBe(false);
  });

  it('exposes exactly the four WATER Hero sectionKeys', () => {
    expect(GUIDED_WATER_HERO_SECTION_KEYS).toEqual(
      new Set(['home-hero', 'about-hero', 'contact-hero', 'solutions-hero']),
    );
  });
});
