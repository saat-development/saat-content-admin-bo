export const GUIDED_FAQ_SECTION_KEYS: ReadonlySet<string> = new Set(['home-faq']);

export function isGuidedFaqSection(sectionKey: string): boolean {
  return GUIDED_FAQ_SECTION_KEYS.has(sectionKey);
}
