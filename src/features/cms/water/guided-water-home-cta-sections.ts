export const GUIDED_HOME_CTA_SECTION_KEYS: ReadonlySet<string> = new Set([
  'home-cta',
  'about-cta',
  'contact-cta',
]);

export function isGuidedHomeCtaSection(sectionKey: string): boolean {
  return GUIDED_HOME_CTA_SECTION_KEYS.has(sectionKey);
}
