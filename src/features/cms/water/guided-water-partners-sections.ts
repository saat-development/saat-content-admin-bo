export const GUIDED_PARTNERS_SECTION_KEYS: ReadonlySet<string> = new Set([
  'PARTNERS_LOGOS',
  'ABOUT_PARTNER',
]);

export function isGuidedPartnersSection(sectionKey: string): boolean {
  return GUIDED_PARTNERS_SECTION_KEYS.has(sectionKey);
}
