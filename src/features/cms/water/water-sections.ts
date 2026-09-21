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
    { label: 'Hero', sectionKey: 'HERO', sectionType: 'HERO' },
    { label: 'Benefits', sectionKey: 'BENEFITS', sectionType: 'FEATURES' },
    { label: 'About Preview', sectionKey: 'HOME_ABOUT_PREVIEW', sectionType: 'CUSTOM' },
    { label: 'Featured Products', sectionKey: 'FEATURED_PRODUCTS', sectionType: 'CARDS' },
    { label: 'How It Works', sectionKey: 'HOW_IT_WORKS', sectionType: 'FEATURES' },
    { label: 'Impact Stats', sectionKey: 'IMPACT_STATS', sectionType: 'STATS' },
    { label: 'Testimonials', sectionKey: 'TESTIMONIALS', sectionType: 'CUSTOM' },
    { label: 'Partners', sectionKey: 'PARTNERS_LOGOS', sectionType: 'CUSTOM' },
    { label: 'FAQ', sectionKey: 'FAQ', sectionType: 'FAQ' },
    { label: 'Vending Locator', sectionKey: 'VENDING_LOCATOR', sectionType: 'CUSTOM' },
    { label: 'Home CTA', sectionKey: 'HOME_CTA', sectionType: 'CTA' },
  ],
  // 9-section restructure (approved plan) — no real saved data existed
  // under the previous 5-section shape (confirmed via DB audit), so this
  // is a direct structural replacement, not a data-preserving migration.
  About: [
    { label: 'Hero', sectionKey: 'ABOUT_HERO', sectionType: 'HERO' },
    { label: 'Who We Are', sectionKey: 'ABOUT_WHO_WE_ARE', sectionType: 'ABOUT' },
    { label: 'Purpose', sectionKey: 'ABOUT_PURPOSE', sectionType: 'CUSTOM' },
    { label: 'Mission & Vision', sectionKey: 'ABOUT_MISSION_VISION', sectionType: 'CUSTOM' },
    { label: 'Core Value', sectionKey: 'ABOUT_CORE_VALUE', sectionType: 'CARDS' },
    { label: 'Solution', sectionKey: 'ABOUT_SOLUTION', sectionType: 'CARDS' },
    { label: 'Gallery', sectionKey: 'ABOUT_GALLERY', sectionType: 'CUSTOM' },
    { label: 'Partner', sectionKey: 'ABOUT_PARTNER', sectionType: 'CUSTOM' },
    { label: 'CTA', sectionKey: 'ABOUT_CTA', sectionType: 'CTA' },
  ],
  // 4-section restructure (approved plan) — same "no real data to
  // preserve" basis as About above.
  Contact: [
    { label: 'Hero', sectionKey: 'CONTACT_HERO', sectionType: 'HERO' },
    { label: 'Information', sectionKey: 'CONTACT_INFO', sectionType: 'CONTACT' },
    { label: 'Location', sectionKey: 'CONTACT_LOCATION', sectionType: 'CONTACT' },
    { label: 'CTA', sectionKey: 'CONTACT_CTA', sectionType: 'CTA' },
  ],
  // High-level structure only, per the task: enough for a Solutions page to
  // exist and be manageable via a Hero intro plus one overview-cards
  // section per solution area. The deeper, brand-specific content-type
  // editors for each of these areas are a separate follow-up task.
  Solutions: [
    { label: 'Hero', sectionKey: 'SOLUTIONS_HERO', sectionType: 'HERO' },
    {
      label: 'Household Filters',
      sectionKey: 'SOLUTIONS_HOUSEHOLD_FILTERS',
      sectionType: 'CARDS',
    },
    { label: 'Water Vending', sectionKey: 'SOLUTIONS_VENDING', sectionType: 'CARDS' },
    { label: 'Business Solutions', sectionKey: 'SOLUTIONS_BUSINESS', sectionType: 'CARDS' },
    {
      label: 'Replacement Filters',
      sectionKey: 'SOLUTIONS_REPLACEMENT_FILTERS',
      sectionType: 'CARDS',
    },
    {
      label: 'Installation & Education',
      sectionKey: 'SOLUTIONS_INSTALLATION_EDUCATION',
      sectionType: 'CARDS',
    },
  ],
};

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
