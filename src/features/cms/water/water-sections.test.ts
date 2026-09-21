import { describe, expect, it } from 'vitest';

import {
  findWaterSectionByKey,
  getWaterSectionsForPage,
  isWaterPageKey,
  WATER_PAGE_OPTIONS,
  WATER_SECTIONS,
} from './water-sections';
import { WASH_SECTIONS, WASH_PAGE_OPTIONS } from '../wash/wash-sections';

const EXPECTED_HOME_SECTION_KEYS = [
  'HERO',
  'BENEFITS',
  'HOME_ABOUT_PREVIEW',
  'FEATURED_PRODUCTS',
  'HOW_IT_WORKS',
  'IMPACT_STATS',
  'TESTIMONIALS',
  'PARTNERS_LOGOS',
  'FAQ',
  'VENDING_LOCATOR',
  'HOME_CTA',
];

describe('WATER Home CMS mapping', () => {
  it('WATER Home exists and is reachable via getWaterSectionsForPage', () => {
    const sections = getWaterSectionsForPage('Home');
    expect(sections).toBeDefined();
    expect(sections.length).toBeGreaterThan(0);
  });

  it('WATER Home contains exactly 11 sections', () => {
    expect(WATER_SECTIONS.Home).toHaveLength(11);
  });

  it('WATER Home sections are in the exact required order', () => {
    const actualOrder = WATER_SECTIONS.Home.map((section) => section.sectionKey);
    expect(actualOrder).toEqual(EXPECTED_HOME_SECTION_KEYS);
  });

  it('all 11 expected sectionKeys exist with their proposed sectionType', () => {
    const expectedTypes: Record<string, string> = {
      HERO: 'HERO',
      BENEFITS: 'FEATURES',
      HOME_ABOUT_PREVIEW: 'CUSTOM',
      FEATURED_PRODUCTS: 'CARDS',
      HOW_IT_WORKS: 'FEATURES',
      IMPACT_STATS: 'STATS',
      TESTIMONIALS: 'CUSTOM',
      PARTNERS_LOGOS: 'CUSTOM',
      FAQ: 'FAQ',
      VENDING_LOCATOR: 'CUSTOM',
      HOME_CTA: 'CTA',
    };

    for (const [sectionKey, sectionType] of Object.entries(expectedTypes)) {
      const match = findWaterSectionByKey('Home', sectionKey);
      expect(match, `expected to find sectionKey "${sectionKey}"`).toBeDefined();
      expect(match?.sectionType).toBe(sectionType);
    }
  });

  it('"Products" is absent from the WATER Home mapping', () => {
    const labels = WATER_SECTIONS.Home.map((section) => section.label.toLowerCase());
    const sectionKeys = WATER_SECTIONS.Home.map((section) => section.sectionKey.toLowerCase());

    expect(labels).not.toContain('products');
    expect(labels.some((label) => label.includes('product detail'))).toBe(false);
    expect(sectionKeys).not.toContain('products');
    expect(sectionKeys).not.toContain('product_detail');
  });

  it('WATER About, Contact and Solutions now declare real section mappings', () => {
    expect(WATER_PAGE_OPTIONS.About).toBe('About');
    expect(WATER_PAGE_OPTIONS.Contact).toBe('Contact');
    expect(WATER_PAGE_OPTIONS.Solutions).toBe('Water Solutions');
    expect(WATER_SECTIONS.About.length).toBeGreaterThan(0);
    expect(WATER_SECTIONS.Contact.length).toBeGreaterThan(0);
    expect(WATER_SECTIONS.Solutions.length).toBeGreaterThan(0);
  });

  it('WATER About contains the 9-section restructure with the expected sectionType per key', () => {
    const expectedTypes: Record<string, string> = {
      ABOUT_HERO: 'HERO',
      ABOUT_WHO_WE_ARE: 'ABOUT',
      ABOUT_PURPOSE: 'CUSTOM',
      ABOUT_MISSION_VISION: 'CUSTOM',
      ABOUT_CORE_VALUE: 'CARDS',
      ABOUT_SOLUTION: 'CARDS',
      ABOUT_GALLERY: 'CUSTOM',
      ABOUT_PARTNER: 'CUSTOM',
      ABOUT_CTA: 'CTA',
    };

    expect(WATER_SECTIONS.About).toHaveLength(Object.keys(expectedTypes).length);
    for (const [sectionKey, sectionType] of Object.entries(expectedTypes)) {
      const match = findWaterSectionByKey('About', sectionKey);
      expect(match, `expected to find sectionKey "${sectionKey}"`).toBeDefined();
      expect(match?.sectionType).toBe(sectionType);
    }
  });

  it('WATER About sections are in the exact required order', () => {
    const actualOrder = WATER_SECTIONS.About.map((section) => section.sectionKey);
    expect(actualOrder).toEqual([
      'ABOUT_HERO',
      'ABOUT_WHO_WE_ARE',
      'ABOUT_PURPOSE',
      'ABOUT_MISSION_VISION',
      'ABOUT_CORE_VALUE',
      'ABOUT_SOLUTION',
      'ABOUT_GALLERY',
      'ABOUT_PARTNER',
      'ABOUT_CTA',
    ]);
  });

  it('the old 5-section About keys no longer exist', () => {
    for (const oldKey of ['ABOUT_MISSION', 'ABOUT_VISION', 'ABOUT_WHY_CHOOSE']) {
      expect(findWaterSectionByKey('About', oldKey)).toBeUndefined();
    }
  });

  it('WATER Contact contains the 4-section restructure (hero, information, location, cta)', () => {
    const expectedTypes: Record<string, string> = {
      CONTACT_HERO: 'HERO',
      CONTACT_INFO: 'CONTACT',
      CONTACT_LOCATION: 'CONTACT',
      CONTACT_CTA: 'CTA',
    };

    expect(WATER_SECTIONS.Contact).toHaveLength(Object.keys(expectedTypes).length);
    for (const [sectionKey, sectionType] of Object.entries(expectedTypes)) {
      const match = findWaterSectionByKey('Contact', sectionKey);
      expect(match, `expected to find sectionKey "${sectionKey}"`).toBeDefined();
      expect(match?.sectionType).toBe(sectionType);
    }
  });

  it('the old CONTACT_OFFICE/CONTACT_HELP keys no longer exist', () => {
    for (const oldKey of ['CONTACT_OFFICE', 'CONTACT_HELP']) {
      expect(findWaterSectionByKey('Contact', oldKey)).toBeUndefined();
    }
  });

  it('WATER Solutions contains a Hero plus one cards section per solution area', () => {
    const expectedTypes: Record<string, string> = {
      SOLUTIONS_HERO: 'HERO',
      SOLUTIONS_HOUSEHOLD_FILTERS: 'CARDS',
      SOLUTIONS_VENDING: 'CARDS',
      SOLUTIONS_BUSINESS: 'CARDS',
      SOLUTIONS_REPLACEMENT_FILTERS: 'CARDS',
      SOLUTIONS_INSTALLATION_EDUCATION: 'CARDS',
    };

    expect(WATER_SECTIONS.Solutions).toHaveLength(Object.keys(expectedTypes).length);
    for (const [sectionKey, sectionType] of Object.entries(expectedTypes)) {
      const match = findWaterSectionByKey('Solutions', sectionKey);
      expect(match, `expected to find sectionKey "${sectionKey}"`).toBeDefined();
      expect(match?.sectionType).toBe(sectionType);
    }
  });

  it('"Solutions" is a recognized WATER page key', () => {
    expect(isWaterPageKey('Solutions')).toBe(true);
  });

  it('no new WATER sectionKey collides with a WASH sectionKey, across every page', () => {
    const washKeys = new Set([
      ...WASH_SECTIONS.Home.map((s) => s.sectionKey),
      ...WASH_SECTIONS.About.map((s) => s.sectionKey),
      ...WASH_SECTIONS.Contact.map((s) => s.sectionKey),
    ]);

    for (const page of Object.values(WATER_SECTIONS)) {
      for (const section of page) {
        expect(washKeys.has(section.sectionKey)).toBe(false);
      }
    }
  });

  it('an unknown WATER page safely falls back to an empty section list (no crash)', () => {
    expect(getWaterSectionsForPage('Checkout')).toEqual([]);
    expect(getWaterSectionsForPage('')).toEqual([]);
    expect(isWaterPageKey('Checkout')).toBe(false);
  });

  it('an unknown WATER sectionKey on Home safely returns undefined (fallback editor behavior)', () => {
    expect(findWaterSectionByKey('Home', 'NOT_A_REAL_SECTION')).toBeUndefined();
  });

  it('does not mutate or duplicate WASH mappings', () => {
    // WASH keeps its own lowercase-hyphen sectionKey convention and its own
    // page/section counts, completely independent of the new WATER config.
    expect(WASH_PAGE_OPTIONS).toEqual({ Home: 'Home', About: 'About', Contact: 'Contact' });
    expect(WASH_SECTIONS.Home.map((s) => s.sectionKey)).toEqual([
      'home-hero',
      'home-benefits',
      'home-services',
      'home-how-it-works',
      'home-about',
      'home-faq',
      'home-cta',
    ]);
    expect(WASH_SECTIONS.Home).toHaveLength(7);

    // No WATER sectionKey collides with a WASH sectionKey.
    const washKeys = new Set(WASH_SECTIONS.Home.map((s) => s.sectionKey));
    for (const section of WATER_SECTIONS.Home) {
      expect(washKeys.has(section.sectionKey)).toBe(false);
    }
  });
});
