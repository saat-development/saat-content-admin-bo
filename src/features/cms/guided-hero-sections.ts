export const GUIDED_HERO_SECTION_KEYS: ReadonlySet<string> = new Set(['home-hero']);

export function isGuidedHeroSection(sectionKey: string): boolean {
  return GUIDED_HERO_SECTION_KEYS.has(sectionKey);
}
