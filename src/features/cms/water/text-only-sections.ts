export const WATER_TEXT_ONLY_SECTION_KEYS: ReadonlySet<string> = new Set([
  'ABOUT_WHO_WE_ARE',
  'CONTACT_HERO',
  'SOLUTIONS_HERO',
]);

export function isWaterTextOnlySection(sectionKey: string): boolean {
  return WATER_TEXT_ONLY_SECTION_KEYS.has(sectionKey);
}
