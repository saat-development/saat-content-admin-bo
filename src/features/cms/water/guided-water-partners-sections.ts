export const GUIDED_PARTNERS_SECTION_KEYS: ReadonlySet<string> = new Set([
  'home-partners',
  'about-partner',
]);

export function isGuidedPartnersSection(sectionKey: string): boolean {
  return GUIDED_PARTNERS_SECTION_KEYS.has(sectionKey);
}
