export const GUIDED_HOME_CTA_SECTION_KEYS: ReadonlySet<string> = new Set([
  'HOME_CTA',
  'ABOUT_CTA',
  'CONTACT_CTA',
]);

export function isGuidedHomeCtaSection(sectionKey: string): boolean {
  return GUIDED_HOME_CTA_SECTION_KEYS.has(sectionKey);
}
