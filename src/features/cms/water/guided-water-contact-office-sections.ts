export const GUIDED_WATER_CONTACT_OFFICE_SECTION_KEYS: ReadonlySet<string> = new Set([
  'CONTACT_LOCATION',
]);

export function isGuidedWaterContactOfficeSection(sectionKey: string): boolean {
  return GUIDED_WATER_CONTACT_OFFICE_SECTION_KEYS.has(sectionKey);
}
