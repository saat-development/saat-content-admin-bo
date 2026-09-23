export type WaterPageKey = 'Home' | 'About' | 'Contact' | 'Solutions';

export type WaterSectionDefinition = {
  label: string;
  sectionKey: string;
  sectionType: string;
};

export const WATER_PAGE_OPTIONS: Record<WaterPageKey, string> = {
  Home: 'Home',
  About: 'About',
  Contact: 'Contact',
  Solutions: 'Water Solutions',
};

export const WATER_SECTIONS: Record<WaterPageKey, WaterSectionDefinition[]> = {
  Home: [
    { label: 'Hero', sectionKey: 'home-hero', sectionType: 'HERO' },
    { label: 'Benefits', sectionKey: 'home-benefits', sectionType: 'FEATURES' },
    { label: 'About Preview', sectionKey: 'home-about', sectionType: 'CUSTOM' },
    { label: 'Featured Products', sectionKey: 'home-featured-products', sectionType: 'CARDS' },
    { label: 'How It Works', sectionKey: 'home-how-it-works', sectionType: 'FEATURES' },
    { label: 'Impact Stats', sectionKey: 'home-impact', sectionType: 'STATS' },
    { label: 'Testimonials', sectionKey: 'home-testimonials', sectionType: 'CUSTOM' },
    { label: 'Partners', sectionKey: 'home-partners', sectionType: 'CUSTOM' },
    { label: 'FAQ', sectionKey: 'home-faq', sectionType: 'FAQ' },
    { label: 'Vending Locator', sectionKey: 'home-water-vending-map', sectionType: 'CUSTOM' },
    { label: 'Home CTA', sectionKey: 'home-cta', sectionType: 'CTA' },
  ],

  About: [
    { label: 'Hero', sectionKey: 'about-hero', sectionType: 'HERO' },
    { label: 'Who We Are', sectionKey: 'about-who-we-are', sectionType: 'ABOUT' },
    { label: 'Purpose', sectionKey: 'about-purpose', sectionType: 'CUSTOM' },
    { label: 'Mission & Vision', sectionKey: 'about-mission-vision', sectionType: 'CUSTOM' },
    { label: 'Core Value', sectionKey: 'about-core-value', sectionType: 'CARDS' },
    { label: 'Solution', sectionKey: 'about-solution', sectionType: 'CARDS' },
    { label: 'Gallery', sectionKey: 'about-gallery', sectionType: 'CUSTOM' },
    { label: 'Partner', sectionKey: 'about-partner', sectionType: 'CUSTOM' },
    { label: 'CTA', sectionKey: 'about-cta', sectionType: 'CTA' },
  ],

  Contact: [
    { label: 'Hero', sectionKey: 'contact-hero', sectionType: 'HERO' },
    { label: 'Information', sectionKey: 'contact-info', sectionType: 'CONTACT' },
    { label: 'Location', sectionKey: 'contact-location', sectionType: 'CONTACT' },
    { label: 'CTA', sectionKey: 'contact-cta', sectionType: 'CTA' },
  ],

  Solutions: [
    { label: 'Hero', sectionKey: 'solutions-hero', sectionType: 'HERO' },
    {
      label: 'Household Filters',
      sectionKey: 'solutions-household-filters',
      sectionType: 'CARDS',
    },
    { label: 'Water Vending', sectionKey: 'solutions-vending', sectionType: 'CARDS' },
    { label: 'Business Solutions', sectionKey: 'solutions-business', sectionType: 'CARDS' },
    {
      label: 'Replacement Filters',
      sectionKey: 'solutions-replacement-filters',
      sectionType: 'CARDS',
    },
    {
      label: 'Installation & Education',
      sectionKey: 'solutions-installation-education',
      sectionType: 'CARDS',
    },
  ],
};

/**
 * Every WATER sectionKey was renamed from UPPER_SNAKE to lowercase-kebab,
 * matching WASH's own convention (and, for the 8 Home keys, saatwater-fe's
 * hardcoded lookups). A backend data migration renames any existing row
 * accordingly, but until that migration has actually run in a given
 * environment, a row saved under an old key is a recognized alias of its
 * new-key counterpart here — used only to keep the create-form's duplicate
 * check from letting an admin create a "home-featured-products" section
 * while real content still sits under "FEATURED_PRODUCTS", etc. New
 * content is always created under the new key; this map exists purely for
 * that transitional read-side safeguard.
 */
export const WATER_SECTION_KEY_ALIASES: Readonly<Record<string, string>> = {
  // Home (8, original rename)
  HERO: 'home-hero',
  BENEFITS: 'home-benefits',
  HOME_ABOUT_PREVIEW: 'home-about',
  HOW_IT_WORKS: 'home-how-it-works',
  IMPACT_STATS: 'home-impact',
  TESTIMONIALS: 'home-testimonials',
  VENDING_LOCATOR: 'home-water-vending-map',
  HOME_CTA: 'home-cta',
  // Home (3 more)
  FEATURED_PRODUCTS: 'home-featured-products',
  PARTNERS_LOGOS: 'home-partners',
  FAQ: 'home-faq',
  // About (9)
  ABOUT_HERO: 'about-hero',
  ABOUT_WHO_WE_ARE: 'about-who-we-are',
  ABOUT_PURPOSE: 'about-purpose',
  ABOUT_MISSION_VISION: 'about-mission-vision',
  ABOUT_CORE_VALUE: 'about-core-value',
  ABOUT_SOLUTION: 'about-solution',
  ABOUT_GALLERY: 'about-gallery',
  ABOUT_PARTNER: 'about-partner',
  ABOUT_CTA: 'about-cta',
  // Contact (4)
  CONTACT_HERO: 'contact-hero',
  CONTACT_INFO: 'contact-info',
  CONTACT_LOCATION: 'contact-location',
  CONTACT_CTA: 'contact-cta',
  // Solutions (6)
  SOLUTIONS_HERO: 'solutions-hero',
  SOLUTIONS_HOUSEHOLD_FILTERS: 'solutions-household-filters',
  SOLUTIONS_VENDING: 'solutions-vending',
  SOLUTIONS_BUSINESS: 'solutions-business',
  SOLUTIONS_REPLACEMENT_FILTERS: 'solutions-replacement-filters',
  SOLUTIONS_INSTALLATION_EDUCATION: 'solutions-installation-education',
};

/** Resolves a possibly-legacy sectionKey to its canonical (current) form; returns the input unchanged if it isn't a known alias. */
export function resolveCanonicalWaterSectionKey(sectionKey: string): string {
  return WATER_SECTION_KEY_ALIASES[sectionKey] ?? sectionKey;
}

export function isWaterPageKey(page: string): page is WaterPageKey {
  return page === 'Home' || page === 'About' || page === 'Contact' || page === 'Solutions';
}

export function getWaterSectionsForPage(page: string): WaterSectionDefinition[] {
  return isWaterPageKey(page) ? WATER_SECTIONS[page] : [];
}

export function findWaterSectionByKey(
  page: string,
  sectionKey: string,
): WaterSectionDefinition | undefined {
  return getWaterSectionsForPage(page).find((section) => section.sectionKey === sectionKey);
}
