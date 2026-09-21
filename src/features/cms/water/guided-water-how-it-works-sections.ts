export const GUIDED_HOW_IT_WORKS_SECTION_KEYS: ReadonlySet<string> = new Set(['HOW_IT_WORKS']);

export function isGuidedHowItWorksSection(sectionKey: string): boolean {
  return GUIDED_HOW_IT_WORKS_SECTION_KEYS.has(sectionKey);
}
