export const GUIDED_HOW_IT_WORKS_SECTION_KEYS: ReadonlySet<string> = new Set(['home-how-it-works']);

export function isGuidedHowItWorksSection(sectionKey: string): boolean {
  return GUIDED_HOW_IT_WORKS_SECTION_KEYS.has(sectionKey);
}
