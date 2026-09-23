import { describe, expect, it } from 'vitest';

import {
  findWaterSectionByKey,
  getWaterSectionsForPage,
  isWaterPageKey,
  resolveCanonicalWaterSectionKey,
  WATER_PAGE_OPTIONS,
  WATER_SECTION_KEY_ALIASES,
  WATER_SECTIONS,
} from './water-sections';
import { WASH_SECTIONS, WASH_PAGE_OPTIONS } from '../wash/wash-sections';

// All WATER sectionKeys are lowercase-kebab, matching WASH's own convention
// exactly. 8 of these also match the literal string saatwater-fe's existing
// Home components already call indexHomeSections(sections).get('...') with.
const EXPECTED_HOME_SECTION_KEYS = [
  'home-hero',
  'home-benefits',
  'home-about',
  'home-featured-products',
  'home-how-it-works',
  'home-impact',
  'home-testimonials',
  'home-partners',
  'home-faq',
  'home-water-vending-map',
  'home-cta',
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
      'home-hero': 'HERO',
      'home-benefits': 'FEATURES',
      'home-about': 'CUSTOM',
      'home-featured-products': 'CARDS',
      'home-how-it-works': 'FEATURES',
      'home-impact': 'STATS',
      'home-testimonials': 'CUSTOM',
      'home-partners': 'CUSTOM',
      'home-faq': 'FAQ',
      'home-water-vending-map': 'CUSTOM',
      'home-cta': 'CTA',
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
      'about-hero': 'HERO',
      'about-who-we-are': 'ABOUT',
      'about-purpose': 'CUSTOM',
      'about-mission-vision': 'CUSTOM',
      'about-core-value': 'CARDS',
      'about-solution': 'CARDS',
      'about-gallery': 'CUSTOM',
      'about-partner': 'CUSTOM',
      'about-cta': 'CTA',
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
      'about-hero',
      'about-who-we-are',
      'about-purpose',
      'about-mission-vision',
      'about-core-value',
      'about-solution',
      'about-gallery',
      'about-partner',
      'about-cta',
    ]);
  });

  it('the old 5-section About keys no longer exist', () => {
    for (const oldKey of ['ABOUT_MISSION', 'ABOUT_VISION', 'ABOUT_WHY_CHOOSE']) {
      expect(findWaterSectionByKey('About', oldKey)).toBeUndefined();
    }
  });

  it('WATER Contact contains the 4-section restructure (hero, information, location, cta)', () => {
    const expectedTypes: Record<string, string> = {
      'contact-hero': 'HERO',
      'contact-info': 'CONTACT',
      'contact-location': 'CONTACT',
      'contact-cta': 'CTA',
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
      'solutions-hero': 'HERO',
      'solutions-household-filters': 'CARDS',
      'solutions-vending': 'CARDS',
      'solutions-business': 'CARDS',
      'solutions-replacement-filters': 'CARDS',
      'solutions-installation-education': 'CARDS',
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

  it("WATER Home's renamed sectionKeys that happen to match a WASH string are deliberate, not a leak — rows are isolated by project in the database and dispatch is isolated by slug in the admin UI", () => {
    // Of the 8 renamed keys, these 5 happen to coincide with a pre-existing
    // WASH Home key (both frontends independently converged on the same
    // "home-hero"/"home-benefits"/etc. convention); the other 3
    // (home-impact, home-testimonials, home-water-vending-map) are strings
    // WASH's own Home never used at all.
    const washHomeKeys = new Set(WASH_SECTIONS.Home.map((s) => s.sectionKey));
    const coincidentallyShared = [
      'home-hero',
      'home-benefits',
      'home-about',
      'home-how-it-works',
      'home-cta',
    ];

    for (const key of coincidentallyShared) {
      expect(washHomeKeys.has(key), `expected WASH to also have "${key}"`).toBe(true);
      expect(
        WATER_SECTIONS.Home.some((s) => s.sectionKey === key),
        `expected WATER Home to also have "${key}"`,
      ).toBe(true);
    }

    for (const key of ['home-impact', 'home-testimonials', 'home-water-vending-map']) {
      expect(washHomeKeys.has(key), `expected WASH to NOT have "${key}"`).toBe(false);
      expect(
        WATER_SECTIONS.Home.some((s) => s.sectionKey === key),
        `expected WATER Home to have "${key}"`,
      ).toBe(true);
    }
  });

  it("WATER's About/Contact sectionKeys now also coincidentally match WASH's own key strings (same lowercase-kebab convention, independently authored) — isolation comes from project scoping, not from unique strings", () => {
    // Both projects independently converged on "about-hero"/"about-who-we-are"
    // and "contact-hero"/"contact-info" for their respective Hero/first
    // sections. This is safe because CMS rows are isolated by the `project`
    // column and every dispatch/validation path scopes by project (slug)
    // before matching sectionKey — see the "cross-project isolation" tests
    // in structured-content-editor.test.tsx and cms-section-registry.spec.ts
    // (backend) for the actual isolation proof.
    const washAboutKeys = new Set(WASH_SECTIONS.About.map((s) => s.sectionKey));
    const washContactKeys = new Set(WASH_SECTIONS.Contact.map((s) => s.sectionKey));

    for (const key of ['about-hero', 'about-who-we-are']) {
      expect(washAboutKeys.has(key), `expected WASH About to also have "${key}"`).toBe(true);
      expect(
        WATER_SECTIONS.About.some((s) => s.sectionKey === key),
        `expected WATER About to also have "${key}"`,
      ).toBe(true);
    }

    for (const key of ['contact-hero', 'contact-info']) {
      expect(washContactKeys.has(key), `expected WASH Contact to also have "${key}"`).toBe(true);
      expect(
        WATER_SECTIONS.Contact.some((s) => s.sectionKey === key),
        `expected WATER Contact to also have "${key}"`,
      ).toBe(true);
    }
  });

  it('no WATER sectionKey collides with a WASH sectionKey outside the known coincidentally-shared keys', () => {
    const washKeys = new Set([
      ...WASH_SECTIONS.Home.map((s) => s.sectionKey),
      ...WASH_SECTIONS.About.map((s) => s.sectionKey),
      ...WASH_SECTIONS.Contact.map((s) => s.sectionKey),
    ]);
    const coincidentallySharedByPage: Record<string, Set<string>> = {
      Home: new Set([
        'home-hero',
        'home-benefits',
        'home-about',
        'home-how-it-works',
        'home-faq',
        'home-cta',
      ]),
      About: new Set(['about-hero', 'about-who-we-are']),
      Contact: new Set(['contact-hero', 'contact-info']),
    };

    for (const [pageKey, page] of Object.entries(WATER_SECTIONS)) {
      for (const section of page) {
        if (coincidentallySharedByPage[pageKey]?.has(section.sectionKey)) continue;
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

  it("does not mutate or duplicate WASH's own mapping structure", () => {
    // WASH's own page/section counts and array are untouched by the WATER
    // config change — WATER's Home now happens to reuse 8 of the same
    // sectionKey strings (see the dedicated "deliberately shared" test
    // above), but that's WATER's registry entry pointing at the same
    // string, not a mutation of WASH_SECTIONS itself.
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
  });

  describe('resolveCanonicalWaterSectionKey / WATER_SECTION_KEY_ALIASES (regression: Codex finding — duplicate prevention comparing exact keys only)', () => {
    it('resolves every one of the 30 renamed WATER sectionKeys to its new canonical key', () => {
      for (const [oldKey, newKey] of Object.entries(WATER_SECTION_KEY_ALIASES)) {
        expect(resolveCanonicalWaterSectionKey(oldKey)).toBe(newKey);
      }
    });

    it('every alias target is a real, currently-registered WATER sectionKey', () => {
      const allCurrentKeys = new Set(
        Object.values(WATER_SECTIONS).flatMap((page) => page.map((s) => s.sectionKey)),
      );
      for (const newKey of Object.values(WATER_SECTION_KEY_ALIASES)) {
        expect(allCurrentKeys.has(newKey), `expected "${newKey}" to be a real WATER key`).toBe(
          true,
        );
      }
    });

    it('leaves an already-canonical or unrelated key untouched', () => {
      expect(resolveCanonicalWaterSectionKey('home-hero')).toBe('home-hero');
      expect(resolveCanonicalWaterSectionKey('home-featured-products')).toBe(
        'home-featured-products',
      );
      expect(resolveCanonicalWaterSectionKey('not-a-real-key')).toBe('not-a-real-key');
    });
  });
});
