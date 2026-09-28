export const WATER_TEXT_ONLY_SECTION_KEYS: ReadonlySet<string> = new Set([]);

export function isWaterTextOnlySection(sectionKey: string): boolean {
  return WATER_TEXT_ONLY_SECTION_KEYS.has(sectionKey);
}
