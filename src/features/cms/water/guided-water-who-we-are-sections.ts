export const GUIDED_WHO_WE_ARE_SECTION_KEYS: ReadonlySet<string> = new Set(['about-who-we-are']);

export function isGuidedWhoWeAreSection(sectionKey: string): boolean {
  return GUIDED_WHO_WE_ARE_SECTION_KEYS.has(sectionKey);
}
