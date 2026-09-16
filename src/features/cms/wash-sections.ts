export type WashPageKey = 'Home' | 'About' | 'Contact';

export type WashSectionDefinition = {
  label: string;
  sectionKey: string;
  sectionType: string;
};

export const WASH_PAGE_OPTIONS: Record<WashPageKey, string> = {
  Home: 'Home',
  About: 'About',
  Contact: 'Contact',
};

export const WASH_SECTIONS: Record<WashPageKey, WashSectionDefinition[]> = {
  Home: [
    { label: 'Hero', sectionKey: 'home-hero', sectionType: 'Hero' },
    { label: 'Benefits', sectionKey: 'home-benefits', sectionType: 'Cards' },
    { label: 'Services', sectionKey: 'home-services', sectionType: 'Cards' },
    { label: 'How It Works', sectionKey: 'home-how-it-works', sectionType: 'Cards' },
    { label: 'About', sectionKey: 'home-about', sectionType: 'Cards' },
    { label: 'FAQ', sectionKey: 'home-faq', sectionType: 'FAQ' },
    { label: 'CTA', sectionKey: 'home-cta', sectionType: 'CTA' },
  ],
  About: [
    { label: 'Hero', sectionKey: 'about-hero', sectionType: 'Hero' },
    { label: 'Who We Are', sectionKey: 'about-who-we-are', sectionType: 'About' },
    { label: 'Mission', sectionKey: 'about-mission', sectionType: 'About' },
    { label: 'Vision', sectionKey: 'about-vision', sectionType: 'About' },
    { label: 'Why Choose Us', sectionKey: 'about-why-choose', sectionType: 'Cards' },
    { label: 'Eco / Sustainability', sectionKey: 'about-eco', sectionType: 'Cards' },
  ],
  Contact: [
    { label: 'Hero', sectionKey: 'contact-hero', sectionType: 'Hero' },
    { label: 'Contact Info', sectionKey: 'contact-info', sectionType: 'Contact' },
    { label: 'Office Details', sectionKey: 'contact-office', sectionType: 'Contact' },
    { label: 'Help / Inquiry', sectionKey: 'contact-help', sectionType: 'Contact' },
  ],
};

export function isWashPageKey(page: string): page is WashPageKey {
  return page === 'Home' || page === 'About' || page === 'Contact';
}

export function getWashSectionsForPage(page: string): WashSectionDefinition[] {
  return isWashPageKey(page) ? WASH_SECTIONS[page] : [];
}

export function findWashSectionByKey(
  page: string,
  sectionKey: string,
): WashSectionDefinition | undefined {
  return getWashSectionsForPage(page).find((section) => section.sectionKey === sectionKey);
}
