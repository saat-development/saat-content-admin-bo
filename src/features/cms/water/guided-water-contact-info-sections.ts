export const GUIDED_WATER_CONTACT_INFO_SECTION_KEYS: ReadonlySet<string> = new Set([
  'CONTACT_INFO',
]);

export function isGuidedWaterContactInfoSection(sectionKey: string): boolean {
  return GUIDED_WATER_CONTACT_INFO_SECTION_KEYS.has(sectionKey);
}
