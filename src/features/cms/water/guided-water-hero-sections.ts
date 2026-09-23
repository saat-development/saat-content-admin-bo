export const GUIDED_WATER_HERO_SECTION_KEYS: ReadonlySet<string> = new Set(['home-hero']);

export function isGuidedWaterHeroSection(sectionKey: string): boolean {
  return GUIDED_WATER_HERO_SECTION_KEYS.has(sectionKey);
}
