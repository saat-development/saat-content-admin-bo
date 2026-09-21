export const GUIDED_CTA_SECTION_KEYS: ReadonlySet<string> = new Set(['home-cta']);

export function isGuidedCtaSection(sectionKey: string): boolean {
  return GUIDED_CTA_SECTION_KEYS.has(sectionKey);
}
